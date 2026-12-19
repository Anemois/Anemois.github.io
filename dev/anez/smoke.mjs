// AneZ without a browser, in a few seconds:
//   rooms     every room, mirrored or not, can be crossed door to door and its marks reached,
//             by a normal diver and by a big, slow one (a hulking breaker)
//   graph     each wing's rooms link both ways, and every room can be reached from the dock
//   combat    cuts, no harm from merely touching a foe, clashes, ripostes, vaults, returned embers
//   loot      crates break into scrap that flies home, a gold chest waits for a clear room, relics
//   progress  doors, keepers, the lift down, the last wing, a lost dive, a revived partner, the pump
//   legacy    heirs, the Workshop, divers' stats, banking a dive, the stored save, a partner's diver
//   keepers   how long a plain diver takes to break each keeper, and what standing still costs
//   wire      a snapshot rebuilt on a guest, and its size
//   fuzz      random play through many dives: no crash, no NaN, steps stay fast
//
//   node dev/anez/smoke.mjs [rooms graph combat loot progress legacy keepers wire fuzz]

// node has no localStorage: a plain in-memory one
const storage = new Map();

Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
        getItem: key => storage.has(key) ? storage.get(key) : null,
        setItem: (key, value) => storage.set(key, String(value)),
        removeItem: key => storage.delete(key)
    }
});

import {createRun, step, choose, nearby, snapshot, rebuild, LAST_WING} from "../../games/anez/sim.js";
import {weave, OPPOSITE, randomSource} from "../../games/anez/labyrinth.js";
import {TEMPLATES, shape} from "../../games/anez/rooms.js";
import {moveBody, footing, inSpikes, cell, center, middle, CELL, MAX_FALL, ROCK, LEDGE} from "../../games/anez/physics.js";
import {GRAVITY, JUMP, CUT} from "../../games/anez/hero.js";
import {makeFoe, warn} from "../../games/anez/foes.js";
import {canClash} from "../../games/anez/combat.js";
import {makeProp} from "../../games/anez/loot.js";
import {WINGS} from "../../games/anez/world.js";
import {newLegacy, rollHeirs, makeDiver, buy, bank, price, checkDiver, loadLegacy, storeLegacy, UPGRADES, TOOLS, TRAITS} from "../../games/anez/legacy.js";

const DT = 1/60;
const only = process.argv.slice(2);
let failed = 0;


function check(ok, what, detail = ""){

    console.log(`${ok ? "PASS" : "FAIL"} ${what}${detail ? `  ${detail}` : ""}`);
    if(!ok)
        failed++;

}


function section(name, run){

    if(only.length && !only.includes(name))
        return;
    console.log(`\n== ${name}`);
    const started = performance.now();
    run();
    console.log(`   (${Math.round(performance.now()-started)} ms)`);

}


// A diver from a fresh dock, with any heir fields and Workshop levels changed.
function diver(heir = {}, upgrades = {}){

    const legacy = {...newLegacy(), upgrades};
    return makeDiver(legacy,{name:"Test", cls:"rigger", tool:"wrench", traits:[], bonus:0, ...heir});

}


function dive({seed = 7, wing = 0, tide = 0, divers = [diver()]} = {}){

    return createRun(seed,divers,wing,tide);

}


// Steps the dive n times and returns every event it made. inputs may be a function of the frame.
function tick(s, n = 1, inputs = [{}]){

    const events = [];
    for(let i = 0; i < n && s.phase === "play"; i++){

        step(s,typeof inputs === "function" ? inputs(i) : inputs);
        events.push(...s.events.splice(0));

    }
    return events;

}


const kinds = events => new Set(events.map(e => e.kind));


// The top of the first floor or ledge at or below y, at x.
function floorAt(geo, x, y = 0){

    const col = Math.floor(x/CELL);
    for(let row = Math.max(1,Math.floor(y/CELL)); row < geo.rows; row++){

        const here = cell(geo,col,row);
        if((here === ROCK || here === LEDGE) && cell(geo,col,row-1) !== ROCK)
            return row*CELL;

    }
    return geo.height;

}


// An empty, flat room to fight in: the keeper's arena with nothing in it.
function arena(s){

    s.geo = shape("arena",false,{west:1});
    s.enemies = [];
    s.props = [];
    s.coins = [];
    s.shots = [];
    s.vents = [];
    s.fixture = null;
    const floor = floorAt(s.geo,s.geo.width/2,s.geo.height/2);
    for(const p of s.players){

        Object.assign(p,{x:400+p.slot*40, y:floor-p.h, vx:0, vy:0, face:1, grounded:true, hurt:0});

    }
    return floor;

}


// A foe standing still on the floor until told otherwise.
function foe(s, kind, x, floor, face = -1){

    const e = makeFoe(s,kind,s.nextId++,x,floor);
    Object.assign(e,{face, mode:"idle", timer:99, alert:true});
    s.enemies.push(e);
    return e;

}


// Follows the room graph to a room, placing the diver at each door or hatch in turn.
function goTo(s, room){

    const before = new Map([[s.room,null]]);
    const queue = [s.room];
    while(queue.length){

        const at = queue.shift();
        for(const to of Object.values(s.nodes[at].links)){

            if(!before.has(to)){

                before.set(to,at);
                queue.push(to);

            }

        }

    }
    const path = [];
    for(let at = room; at !== s.room; at = before.get(at))
        path.unshift(at);
    for(const to of path){

        const door = s.geo.doors.find(d => d.to === to);
        const p = s.players.find(q => q.hp > 0);
        const from = s.room;
        if(door.dir === "west" || door.dir === "east")
            Object.assign(p,{x:door.dir === "west" ? -p.w : s.geo.width, y:door.y-p.h, vx:0, vy:0});
        else
            Object.assign(p,{x:door.x-p.w/2, y:door.y-p.h, vx:0, vy:0, grounded:true});
        // A hatch is used; a side door is walked through.
        tick(s,1,[{use:door.dir === "north" || door.dir === "south"},{}]);
        if(s.room !== to)
            return false;
        const back = s.geo.doors.find(d => d.dir === OPPOSITE[door.dir]);
        if(!back || back.to !== from || Math.abs(center(p)-back.x) > 24)
            return false;

    }
    return true;

}


// Breaks every foe with a blow from inside the next step, as in play, so the room notices it is clear.
function killAll(s, slot = 0){

    for(const e of s.enemies)
        s.shots.push({kind:"wheel", x:center(e), y:middle(e), vx:0, vy:0, r:14, life:.3, owner:slot, hit:[], dmg:1e6});

}


// Where a diver standing at "from" can get to with jumps, walks and drops (no dashes),
// moving exactly as hero.js does. body is {w, h, speed}.
function reach(geo, from, body){

    const {w, h, speed} = body;
    const spot = b => Math.floor((b.x+w/2)/CELL) + "," + Math.round((b.y+h)/CELL);
    const seen = new Map();
    const start = {x:from.x-w/2, y:from.y-h};
    seen.set(spot(start),start);
    const queue = [start];
    const inside = b => b.x >= 0 && b.x+b.w <= geo.width;
    function add(b){

        if(!b || !inside(b))
            return;
        const key = spot(b);
        if(!seen.has(key)){

            seen.set(key,{x:b.x, y:b.y});
            queue.push({x:b.x, y:b.y});

        }

    }
    // One try: walk dir, jump on frame "pre" holding jump for "hold" frames, maybe stop steering.
    function fly(at, dir, hold, pre, steer){

        const b = {x:at.x, y:at.y, w, h, vx:0, vy:0, grounded:true};
        let left = false;
        for(let f = 0; f < 150; f++){

            if(hold && f === pre && b.grounded)
                b.vy = -JUMP;
            if(!(hold && f >= pre && f < pre+hold) && b.vy < -CUT)
                b.vy = -CUT;
            b.vx = (steer && f > pre+12 ? 0 : dir)*speed;
            b.vy = Math.min(MAX_FALL,b.vy+GRAVITY*DT);
            moveBody(geo,b,DT);
            if(!b.grounded)
                left = true;
            if(b.y > geo.height+40 || inSpikes(geo,b))
                return null;
            if(left && b.grounded)
                return b;

        }
        return null;

    }
    while(queue.length){

        const at = queue.shift();
        for(const dir of [-1,0,1])
            for(const hold of [0,8,40])
                for(const pre of [0,8])
                    for(const steer of [false,true])
                        add(fly(at,dir,hold,pre,steer));
        // Standing spots along the same floor.
        for(const dir of [-1,1]){

            for(const frames of [3,6,10,16,24]){

                const b = {x:at.x, y:at.y, w, h, vx:dir*speed, vy:0};
                let ok = true;
                for(let f = 0; f < frames && ok; f++){

                    b.vy = Math.min(MAX_FALL,b.vy+GRAVITY*DT);
                    moveBody(geo,b,DT);
                    ok = b.grounded;

                }
                if(ok)
                    add(b);

            }

        }
        // Dropping through a ledge.
        const b = {x:at.x, y:at.y, w, h, vx:0, vy:0};
        if(footing(geo,b) === "ledge"){

            for(let f = 0; f < 120; f++){

                b.vy = Math.min(MAX_FALL,b.vy+GRAVITY*DT);
                moveBody(geo,b,DT,f < 12);
                if(f > 2 && b.grounded){

                    if(!inSpikes(geo,b))
                        add(b);
                    break;

                }

            }

        }

    }
    return [...seen.values()];

}


const reached = (spots, mark, body) => spots.some(b => Math.abs(b.x+body.w/2-mark.x) < CELL*1.2 && Math.abs(b.y+body.h-mark.y) < 4);


section("rooms", () => {

    const big = makeDiver(newLegacy(),{name:"Big", cls:"breaker", tool:"wrench", traits:["hulking"], bonus:0});
    const bodies = {
        normal:{w:28, h:44, speed:310},
        "hulking breaker":{w:Math.round(28*big.stats.scale), h:Math.round(44*big.stats.scale), speed:big.stats.speed}
    };
    for(const [name,body] of Object.entries(bodies)){

        const problems = [];
        for(const key of Object.keys(TEMPLATES)){

            for(const mirror of [false,true]){

                const geo = shape(key,mirror,{west:1, east:2, north:3, south:4});
                for(const door of geo.doors){

                    const spots = reach(geo,door,body);
                    for(const other of geo.doors)
                        if(other !== door && !reached(spots,other,body))
                            problems.push(`${key}${mirror ? "~" : ""} ${door.dir}->${other.dir}`);
                    if(door !== geo.doors[0])
                        continue;
                    for(const [mark,list] of Object.entries(geo.marks))
                        for(const m of list)
                            if("gbcxk".includes(mark) && !reached(spots,m,body))
                                problems.push(`${key}${mirror ? "~" : ""} ${mark}@${m.col},${m.row}`);

                }

            }

        }
        check(!problems.length,`a ${name} diver (${body.w}x${body.h}, ${Math.round(body.speed)} px/s) can cross every room and reach its marks`,
            problems.slice(0,8).join(" | "));

    }

});


section("graph", () => {

    const problems = [];
    let rooms = 0;
    for(let wing = 0; wing < WINGS.length; wing++){

        for(let seed = 1; seed <= 40; seed++){

            const nodes = weave(seed*7919,wing);
            rooms += nodes.length;
            const kinds = nodes.map(n => n.kind);
            if(kinds[0] !== "entry" || kinds.filter(k => k === "boss").length !== 1)
                problems.push(`wing ${wing} seed ${seed}: entry and one keeper`);
            for(const node of nodes){

                for(const [dir,to] of Object.entries(node.links))
                    if(nodes[to]?.links[OPPOSITE[dir]] !== node.id)
                        problems.push(`wing ${wing} seed ${seed}: ${node.id} ${dir} -> ${to} is one way`);
                if(!TEMPLATES[node.look])
                    problems.push(`wing ${wing} seed ${seed}: no room "${node.look}"`);
                // Every link must land on a doorway the room has.
                const geo = shape(node.look,node.mirror,node.links);
                if(geo.doors.length !== Object.keys(node.links).length)
                    problems.push(`wing ${wing} seed ${seed}: room ${node.id} (${node.look}) lost a door`);

            }
            const seen = new Set([0]);
            for(const id of seen)
                for(const to of Object.values(nodes[id].links))
                    seen.add(to);
            if(seen.size !== nodes.length)
                problems.push(`wing ${wing} seed ${seed}: ${nodes.length-seen.size} rooms cut off`);

        }

    }
    check(!problems.length,`120 wings (${rooms} rooms) link both ways, keep their doors and reach every room`,problems.slice(0,6).join(" | "));
    const twice = JSON.stringify(weave(5,1)) === JSON.stringify(weave(5,1));
    check(twice,"the same seed weaves the same wing (a guest rebuilds it)");

});


section("combat", () => {

    let s = dive();
    let floor = arena(s);
    let p = s.players[0];
    let e = foe(s,"rigger",p.x+p.w/2+55,floor);
    let events = tick(s,20,[{strike:true}]);
    const cut = events.find(v => v.kind === "hit");
    check(cut && e.hp < e.maxHp,"a cut lands on a rigger in front",cut ? `${cut.amount} damage` : "no hit");

    s = dive();
    floor = arena(s);
    p = s.players[0];
    e = foe(s,"rigger",center(p),floor);
    events = tick(s,90);
    check(!kinds(events).has("hurt") && p.hp === p.maxHp,"standing inside an idle rigger does no harm");

    s = dive();
    floor = arena(s);
    p = s.players[0];
    e = foe(s,"driver",center(p),floor);
    events = tick(s,90);
    check(!kinds(events).has("hurt"),"nor inside an idle pile driver");

    s = dive();
    floor = arena(s);
    p = s.players[0];
    e = foe(s,"wisp",center(p),floor-40);
    events = tick(s,30);
    check(kinds(events).has("hurt"),"a wisp hurts by touch: its body is its attack");

    s = dive();
    floor = arena(s);
    p = s.players[0];
    e = foe(s,"rigger",center(p)+70,floor);
    warn(s,e,"lunge",.42);
    let frames = 0;
    while(!canClash(e) && frames++ < 60)
        tick(s);
    events = tick(s,24,[{strike:true}]);
    check(kinds(events).has("clash") && e.exposed,"striking as the hook flashes clashes and leaves the rigger open");
    const punish = tick(s,30,i => [{strike:i%10 === 0}]).find(v => v.kind === "hit");
    check(punish?.punish,"the next cut on an open rigger lands harder",punish ? `${punish.amount} damage` : "no hit");

    s = dive();
    floor = arena(s);
    p = s.players[0];
    p.hp = 60;
    p.dashCd = 0;
    e = foe(s,"rigger",center(p)+120,floor);
    warn(s,e,"lunge",.42);
    frames = 0;
    while(e.mode !== "strike" && frames++ < 60)
        tick(s);
    events = tick(s,12,i => [{dash:i === 0, axis:1}]);
    check(kinds(events).has("counter") && !kinds(events).has("hurt") && p.hp > 60,"dashing through a lunge ripostes: no harm, a little health",
        `hp ${p.hp}`);

    s = dive();
    floor = arena(s);
    p = s.players[0];
    e = foe(s,"sludge",center(p),floor);
    Object.assign(p,{y:floor-e.h-p.h-120, vy:120, grounded:false});
    events = tick(s,40,i => [{drop:i === 0, down:true}]);
    check(kinds(events).has("vault"),"diving down onto a foe vaults back up");

    s = dive();
    floor = arena(s);
    p = s.players[0];
    e = foe(s,"moth",center(p)+320,floor-90);
    s.shots.push({kind:"ember", x:center(p)+70, y:middle(p), vx:-260, vy:0, r:7, life:3, dmg:e.dmg, source:e.id});
    events = tick(s,40,i => [{strike:i === 4}]);
    check(kinds(events).has("return"),"a cut sends an ember back at its moth");
    events = tick(s,60);
    check(e.hp < e.maxHp,"and the returned ember hurts the moth");

});


section("loot", () => {

    let s = dive();
    let floor = arena(s);
    let p = s.players[0];
    makeProp(s,"crate",center(p)+45,floor);
    let events = tick(s,20,[{strike:true}]);
    check(kinds(events).has("crate") && s.coins.length > 0,"a cut breaks a crate into scrap",`${s.coins.length} pieces`);
    events = tick(s,150);
    check(s.purse > 0 && !s.coins.length,"in a calm room the scrap flies home",`${s.purse} scrap`);

    s = dive();
    floor = arena(s);
    p = s.players[0];
    const e = foe(s,"rigger",s.geo.width-200,floor);
    makeProp(s,"chest",center(p)+50,floor,{tier:"gold", sealed:true});
    events = tick(s,20,[{strike:true}]);
    check(kinds(events).has("sealed") && s.phase === "play","a gold chest stays shut while a foe is in the room");
    killAll(s);
    events = tick(s,30);
    check(kinds(events).has("clear") && e.hp === 0,"breaking the last foe clears the room");
    tick(s,30,i => [{strike:i === 0}]);
    check(s.phase === "reward" && s.offers[0]?.length > 0,"then the chest opens to a choice",s.offers[0]?.join(", "));
    const pick = s.offers[0][0];
    choose(s,0,pick);
    check(s.phase === "play" && (p.relics.includes(pick) || p.weapon === pick),"choosing takes the reward and the dive goes on");

    s = dive();
    arena(s);
    p = s.players[0];
    Object.assign(s,{phase:"reward", rewardKind:"shrine", offers:[["lung"]], choices:[null]});
    const before = p.maxHp;
    p.hp = 10;
    choose(s,0,"lung");
    check(p.maxHp === before+30 && p.hp === p.maxHp,"the iron lung raises and refills health");

});


section("progress", () => {

    let s = dive({seed:11});
    const boss = s.nodes.findIndex(n => n.kind === "boss");
    check(goTo(s,boss),"every door and hatch on the way to the keeper leads where it says, and back");
    const keeper = s.enemies.find(e => e.boss);
    check(keeper?.kind === WINGS[0].keeper,"the keeper waits in its lock",keeper?.kind);
    check(!s.geo.doors.some(d => d.dir === "west" || d.dir === "east") || s.players[0].x >= 0,"a diver arrives inside the lock");
    let events = tick(s,60);
    check(keeper.mode === "idle","the keeper lets a diver step in before it moves");
    killAll(s);
    events = tick(s,5);
    const clear = events.find(v => v.kind === "clear");
    check(clear?.keeper && s.beaten && s.lifts === 1,"breaking the keeper opens its lift");
    const p = s.players[0];
    Object.assign(p,{x:s.fixture.x-p.w/2, y:s.fixture.y-p.h, vx:0, vy:0, grounded:true});
    check(nearby(s,p)?.fixture?.kind === "lift","the lift can be used");
    tick(s,1,[{use:true}]);
    check(s.phase === "reward" && s.rewardKind === "keeper","the keeper's hoard is a choice");
    choose(s,0,s.offers[0][0]);
    check(s.phase === "play" && s.wing === 1 && s.room === 0,"then the lift goes down to the next wing");

    s = dive({seed:12, wing:LAST_WING});
    goTo(s,s.nodes.findIndex(n => n.kind === "boss"));
    killAll(s);
    tick(s,5);
    Object.assign(s.players[0],{x:s.fixture.x-14, y:s.fixture.y-44, vx:0, vy:0, grounded:true});
    tick(s,1,[{use:true}]);
    choose(s,0,s.offers[0][0]);
    check(s.phase === "won","breaking the last keeper wins the dive");

    s = dive({seed:13});
    arena(s);
    s.players[0].hp = 1;
    s.enemies = [];
    s.shots.push({kind:"ember", x:center(s.players[0]), y:middle(s.players[0]), vx:0, vy:0, r:8, life:1, dmg:50, source:-1});
    tick(s,3);
    check(s.phase === "lost","a dive is lost when every diver is down");

    s = dive({seed:14, divers:[diver(), diver({name:"Two"})]});
    let floor = arena(s);
    const [one,two] = s.players;
    two.hp = 1;
    s.shots.push({kind:"ember", x:center(two), y:middle(two), vx:0, vy:0, r:8, life:1, dmg:50, source:-1});
    tick(s,3);
    check(two.hp === 0 && s.phase === "play","one fallen partner does not end a co-op dive");
    foe(s,"rigger",s.geo.width-200,floor);
    killAll(s);
    events = tick(s,3);
    check(two.hp > 0 && kinds(events).has("revive"),"clearing the room gets the partner back up",`hp ${two.hp}`);
    check(one.hp > 0,"and the other diver is untouched");

    s = dive({seed:15});
    const pump = s.nodes.findIndex(n => n.kind === "pump");
    goTo(s,pump);
    killAll(s);
    tick(s,3);
    const diverHere = s.players[0];
    diverHere.hp = 20;
    Object.assign(diverHere,{x:s.fixture.x-14, y:s.fixture.y-44, vx:0, vy:0, grounded:true});
    events = tick(s,1,[{use:true}]);
    check(diverHere.hp > 20 && kinds(events).has("pump"),"the bilge pump heals",`hp ${diverHere.hp}`);
    const healed = diverHere.hp;
    tick(s,1,[{use:true}]);
    check(diverHere.hp === healed && nearby(s,diverHere)?.used,"but only once");

});


section("legacy", () => {

    const legacy = newLegacy();
    legacy.heirs = rollHeirs(legacy);
    check(legacy.heirs.length === 3 && new Set(legacy.heirs.map(h => h.name)).size === 3,"three divers wait, each named differently");
    check(legacy.heirs.every(h => h.traits.every(t => TRAITS[t]) && TOOLS[h.tool]),"with real traits and tools");
    check(!buy(legacy,"hull"),"nothing is bought without scrap");
    legacy.scrap = 5000;
    check(buy(legacy,"hull") && legacy.upgrades.hull === 1 && legacy.scrap === 5000-45,"buying spends scrap and raises the level");
    check(price(legacy,UPGRADES.find(u => u.id === "hull")) === 80,"the next level costs more");
    check(buy(legacy,"bunks") && legacy.heirs.length === 4,"crew bunks bring a fourth diver at once");
    check(!buy(legacy,"bunks"),"a one-off upgrade can't be bought twice");
    check(buy(legacy,"breaker") && legacy.heirs[0].cls === "breaker","a new class is among the divers at once");

    const plain = makeDiver(newLegacy(),{name:"A", cls:"rigger", tool:"saw", traits:[], bonus:0});
    const built = makeDiver({...newLegacy(), upgrades:{hull:3, edge:2}},{name:"B", cls:"breaker", tool:"saw", traits:["hulking"], bonus:10});
    check(plain.stats.maxHp === 100 && plain.stats.damage === 10,"a plain rigger has 100 health and 10 damage");
    check(built.stats.maxHp === Math.round(130*1.4*1.25) && Math.abs(built.stats.damage-14*1.1) < 1e-9,
        "the Workshop, the class and the traits all count",`${built.stats.maxHp} hp, ${built.stats.damage} damage`);
    check(makeDiver(newLegacy(),{...plain.heir, traits:["tiny"]}).stats.scale < 1,"a tiny diver is smaller");

    const generation = legacy.generation, heirs = JSON.stringify(legacy.heirs);
    bank(legacy,{scrap:120, name:"Moss", lifts:1, wing:0, kills:9, won:false, lost:false});
    check(legacy.generation === generation && JSON.stringify(legacy.heirs) === heirs,"a diver who comes back up waits at the dock again");
    check(legacy.lifts === 1 && legacy.scrap > 120,"and the dive's scrap and lift are kept");
    bank(legacy,{scrap:10, name:"Moss", lifts:0, wing:0, kills:2, won:false, lost:true});
    check(legacy.generation === generation+1 && legacy.names.Moss === 1 && legacy.pick === 0,"a lost diver is remembered, and the next generation waits");
    bank(legacy,{scrap:0, name:"Wren", lifts:9, wing:2, kills:50, won:true, lost:false});
    check(legacy.wins === 1 && legacy.tide === 1 && legacy.lifts === 2,"a win raises the tide; lifts stop at the last wing");

    storeLegacy(legacy);
    const back = loadLegacy();
    check(JSON.stringify(back) === JSON.stringify(legacy),"the stored save comes back unchanged");
    const stored = [...storage.values()].join("");
    check(!stored.includes('"scrap"'),"and can't be read by hand");

    const forged = checkDiver({heir:{...plain.heir, traits:["tiny","nope","grey","far"]}, weapon:"laser",
        stats:{...plain.stats, maxHp:1e9, damage:NaN, speed:-5}});
    check(forged.stats.maxHp === 500 && forged.stats.damage === 4 && forged.stats.speed === 200 && forged.weapon === "sabre",
        "a partner's diver is kept within sane bounds");
    check(forged.heir.traits.length === 2 && !forged.heir.traits.includes("nope"),"with only real traits");
    check(checkDiver({heir:{cls:"wizard", tool:"saw", traits:[]}, stats:{}}) === null,"and refused if its class is unknown");

});


// A plain diver who never dodges: walks in, cuts, and is healed whenever hurt.
function brawl(wing, upgrades = {}){

    const s = dive({seed:101+wing, wing, divers:[diver({}, upgrades)]});
    goTo(s,s.nodes.findIndex(n => n.kind === "boss"));
    const p = s.players[0];
    const keeper = s.enemies.find(e => e.boss);
    let taken = 0, frames = 0;
    while(keeper.hp > 0 && frames++ < 60*240 && s.phase === "play"){

        const gap = center(keeper)-center(p);
        const near = Math.abs(gap) < keeper.w/2+30;
        const before = p.hp;
        step(s,[{axis:near ? 0 : Math.sign(gap), strike:near && frames%6 === 0, attack:near}]);
        s.events.length = 0;
        if(p.face !== Math.sign(gap) && near)
            p.face = Math.sign(gap) || 1;
        taken += Math.max(0,before-p.hp);
        p.hp = p.maxHp;

    }
    return {seconds:frames/60, taken, beaten:keeper.hp <= 0, dps:taken/(frames/60)};

}


section("keepers", () => {

    for(let wing = 0; wing < WINGS.length; wing++){

        const plain = brawl(wing);
        const geared = brawl(wing,{edge:4*wing+2, hull:4*wing+2});
        check(plain.beaten && plain.seconds < 150,`${WINGS[wing].keeper}: a plain diver breaks it in ${plain.seconds.toFixed(0)} s`,
            `took ${Math.round(plain.taken)} (${plain.dps.toFixed(1)}/s) standing in front of it`);
        check(geared.beaten,`  with ${4*wing+2} whetstones it takes ${geared.seconds.toFixed(0)} s`);

    }

});


section("wire", () => {

    const s = dive({seed:21, wing:2, divers:[diver(), diver({name:"Two"})]});
    goTo(s,s.nodes.findIndex((n,i) => i > 0 && n.kind === "passage"));
    tick(s,240,[{axis:1, strike:true},{axis:-1, attack:true}]);
    const text = JSON.stringify(snapshot(s));
    const guest = rebuild(JSON.parse(text),null);
    check(guest.geo.width === s.geo.width && guest.geo.doors.length === s.geo.doors.length && guest.nodes.length === s.nodes.length,
        "a guest rebuilds the room and the wing from a snapshot");
    check(JSON.stringify(nearby(guest,guest.players[1])) === JSON.stringify(nearby(s,s.players[1])),"and sees the same doors and fixtures");
    check(text.length < 30000,`a snapshot stays small: ${(text.length/1024).toFixed(1)} KB with ${s.enemies.length} foes and ${s.shots.length} shots`);

});


section("fuzz", () => {

    const legacy = newLegacy();
    let worst = 0, total = 0, steps = 0, broken = "";
    const endings = {};
    for(let seed = 1; seed <= 30 && !broken; seed++){

        const rand = randomSource(seed*77);
        const heirs = rollHeirs({...legacy, generation:seed});
        const tools = Object.keys(TOOLS);
        const divers = [makeDiver(legacy,{...heirs[0], tool:tools[seed%tools.length]})];
        if(seed%3 === 0)
            divers.push(makeDiver(legacy,{...heirs[1], tool:tools[(seed+1)%tools.length]}));
        const s = createRun(seed*1234567,divers,seed%3,seed%5 === 0 ? 1 : 0);
        let input = {};
        for(let f = 0; f < 5000 && s.phase !== "lost" && s.phase !== "won" && !broken; f++){

            if(f%12 === 0)
                input = {axis:[-1,0,1,1][Math.floor(rand()*4)], jump:rand() < .2, jumpHeld:rand() < .6, strike:rand() < .5,
                    attack:rand() < .3, dash:rand() < .1, drop:rand() < .08, down:rand() < .1, tool:rand() < .1, use:rand() < .2};
            // Keep the divers up, so the walk covers many rooms.
            for(const p of s.players)
                if(p.hp > 0) p.hp = Math.max(p.hp,40);
            const started = performance.now();
            step(s,s.players.map((p,i) => i ? {...input, axis:-input.axis} : input));
            const took = performance.now()-started;
            worst = Math.max(worst,took);
            total += took;
            steps++;
            s.events.length = 0;
            if(s.phase === "reward")
                s.players.forEach((p,slot) => s.choices[slot] === null && choose(s,slot,s.offers[slot][0]));
            if(f%400 === 399 && s.geo.doors.length){

                const door = s.geo.doors[Math.floor(rand()*s.geo.doors.length)];
                const p = s.players.find(q => q.hp > 0);
                p.x = door.dir === "west" ? -p.w : door.dir === "east" ? s.geo.width : door.x-p.w/2;
                p.y = door.y-p.h;
                if(door.dir === "north" || door.dir === "south")
                    step(s,[{use:true},{}]);
                s.events.length = 0;

            }
            for(const b of [...s.players,...s.enemies,...s.shots,...s.coins,...s.props])
                if(!Number.isFinite(b.x) || !Number.isFinite(b.y))
                    broken = `seed ${seed}: ${b.kind || "diver"} at ${b.x},${b.y}`;
            if(!Number.isFinite(s.purse) || s.players.some(p => !Number.isFinite(p.hp)))
                broken = `seed ${seed}: purse or health is not a number`;

        }
        endings[s.phase] = (endings[s.phase] || 0)+1;

    }
    check(!broken,"30 random dives: no crash and no NaN",broken || JSON.stringify(endings));
    check(worst < 8,`steps stay fast: ${(total/steps).toFixed(3)} ms on average, worst ${worst.toFixed(2)} ms`);

});


console.log(failed ? `\n${failed} FAILED` : "\nall passed");
process.exit(failed ? 1 : 0);
