// One dive: the wing's rooms, who is in them, and every step of the fight.
// The host runs it. A guest is sent copies without the map and the room grid,
// and rebuilds those from the seed (rebuild).
import {weave, OPPOSITE, roll} from "./labyrinth.js";
import {shape} from "./rooms.js";
import {WINGS, WEAPONS, might} from "./world.js";
import {FOES, makeFoe, stepFoe, threat} from "./foes.js";
import {makeKeeper, stepKeeper, keeperBlade} from "./bosses.js";
import {newHero, stepHero, hurtHero} from "./hero.js";
import {stepShots, stepGrates} from "./shots.js";
import {makeProp, stepLoot, dropScrap, reward} from "./loot.js";
import {emit, heal, center, clamp, overlaps} from "./combat.js";
import {CELL} from "./physics.js";
export {weaponBox} from "./combat.js";

export const STEP = 1/60;
export const LAST_WING = WINGS.length-1;
// Which marks each kind of body can start on: ground, air, or a lamp's rock.
const SPOTS = {walk:"g", hop:"g", fly:"a", ghost:"a", mount:"t"};


// divers: one or two from legacy.js makeDiver. wing is where the lift drops them.
export function createRun(seed, divers, wing = 0, tide = 0){

    const s = {
        seed:seed >>> 0, luck:seed >>> 0, tide, start:wing, wing, time:0, phase:"play", kills:0, purse:0, nextId:1,
        arrival:0, enteredAt:0, rooms:0, lifts:wing, after:"", offers:[], choices:[], rewardKind:"",
        players:divers.map((diver,slot) => newHero(slot,diver)),
        enemies:[], shots:[], coins:[], props:[], vents:[], fixture:null, events:[]
    };
    startWing(s,wing);
    return s;

}


function startWing(s, wing){

    s.wing = wing;
    s.nodes = weave(s.seed,wing);
    s.memory = {};
    s.visited = [];
    s.cleared = [];
    s.used = [];
    s.beaten = false;
    for(const p of s.players){

        // A new wing gets the fallen back up, and the medic bay patches everyone.
        if(!p.hp)
            p.hp = Math.round(p.maxHp*.3);
        else if(wing > s.start && p.stats.medic)
            heal(s,p,p.maxHp*p.stats.medic);

    }
    enter(s,0,null);

}


function enter(s, room, from){

    const node = s.nodes[room];
    s.room = room;
    s.arrival++;
    s.enteredAt = s.time;
    s.geo = shape(node.look,node.mirror,node.links);
    s.shots = [];
    const kept = s.memory[room];
    if(kept){

        Object.assign(s,kept);
        // Foes left behind have lost track of the divers.
        for(const e of s.enemies){

            if(!e.boss && e.mode !== "sleep")
                Object.assign(e,{mode:"idle", timer:.8, vx:0, knock:0});

        }

    }
    else
        furnish(s,node);
    if(!s.visited.includes(room)){

        s.visited.push(room);
        s.rooms++;

    }
    const marks = s.geo.marks.x;
    const door = s.geo.doors.find(d => d.dir === from) || (marks.length ? marks[0] : {x:2*CELL, y:s.geo.height-2*CELL});
    for(const p of s.players){

        p.x = clamp(door.x-p.w/2+(p.slot ? 16 : -4),2,s.geo.width-p.w-2);
        p.y = door.y-p.h;
        p.safeX = p.x;
        p.safeY = p.y;
        p.face = from === "east" ? -1 : 1;
        p.vx = p.vy = p.dash = p.attack = p.buffer = p.coyote = p.stop = p.knock = 0;
        p.chain = p.chainTime = p.strikeBuffer = p.diveBuffer = p.queuedDash = p.clashGrace = p.toolBuffer = p.dropping = 0;
        p.vaultRise = false;
        p.grounded = true;
        // A short grace on arrival, so nothing lands a hit through the door.
        p.hurt = Math.max(p.hurt,.6);

    }

}


function shuffle(s, list){

    for(let i = list.length-1; i > 0; i--){

        const j = Math.floor(roll(s)*(i+1));
        [list[i],list[j]] = [list[j],list[i]];

    }
    return list;

}


function furnish(s, node){

    const marks = s.geo.marks;
    s.enemies = [];
    s.props = [];
    s.coins = [];
    s.vents = marks.v.map(m => ({x:m.x, y:m.y, offset:roll(s)*3.4, burned:null}));
    s.fixture = null;
    if(marks.x.length && node.kind !== "passage" && node.kind !== "vault")
        s.fixture = {kind:node.kind === "boss" ? "lift" : node.kind, x:marks.x[0].x, y:marks.x[0].y};
    for(const m of marks.b)
        makeProp(s,roll(s) < .28 ? "drum" : "crate",m.x,m.y);
    for(const m of marks.c){

        const r = roll(s);
        const tier = node.kind === "vault" || r < .12 ? "gold" : r < .4 ? "silver" : "brass";
        // Deeper in, a plain chest is sometimes something else.
        if(tier !== "gold" && s.wing+node.depth >= 3 && roll(s) < .15)
            s.enemies.push(makeFoe(s,"mimic",s.nextId++,m.x,m.y));
        else
            makeProp(s,"chest",m.x,m.y,{tier, sealed:tier === "gold"});

    }
    if(node.kind === "boss"){

        const k = marks.k[0];
        s.enemies.push(makeKeeper(s,WINGS[s.wing].keeper,s.nextId++,k.x,k.y,CELL,s.geo.width-CELL));
        return;

    }
    crew(s,node);

}


// Foes are bought from a budget that grows with the room's distance from the dock and the wing.
function crew(s, node){

    const marks = s.geo.marks;
    const free = {g:shuffle(s,[...marks.g]), a:shuffle(s,[...marks.a]), t:shuffle(s,[...marks.t])};
    if(node.kind === "entry" && s.wing === 0){

        // The first room of the Works holds a single rigger to learn the hook on.
        const m = free.g.pop();
        if(m)
            s.enemies.push(makeFoe(s,"rigger",s.nextId++,m.x,m.y));
        return;

    }
    const weights = WINGS[s.wing].foes;
    let budget = (node.kind === "entry" ? 2 : 3+1.3*node.depth+1.5*s.wing)*(s.players.length > 1 ? 1.3 : 1);
    while(budget >= 1){

        const options = Object.keys(weights).filter(kind => FOES[kind].cost <= budget+.5 && free[SPOTS[FOES[kind].body]].length);
        if(!options.length)
            break;
        let pick = roll(s)*options.reduce((sum,kind) => sum+weights[kind],0);
        const kind = options.find(k => (pick -= weights[k]) <= 0) || options[0];
        const elite = node.depth >= 2 && roll(s) < .05+.05*s.wing;
        s.enemies.push(place(s,kind,free[SPOTS[FOES[kind].body]].pop(),elite));
        budget -= FOES[kind].cost*(elite ? 2.5 : 1);

    }

}


function place(s, kind, m, elite){

    if(kind !== "lamp")
        return makeFoe(s,kind,s.nextId++,m.x,m.y,elite);
    // A lamp hangs on the side of its rock that faces the room.
    const side = m.col < s.geo.cols/2 ? 1 : -1;
    const size = Math.round(FOES.lamp.w*(elite ? 1.18 : 1));
    return makeFoe(s,"lamp",s.nextId++,m.x+side*(CELL+size)/2,m.y-CELL/2+size/2,elite);

}


function leave(s, door){

    s.memory[s.room] = {enemies:s.enemies.filter(e => e.hp > 0), props:s.props, coins:s.coins, vents:s.vents, fixture:s.fixture};
    s.events.push({kind:"travel",dir:door.dir,x:door.x,y:door.y});
    enter(s,door.to,OPPOSITE[door.dir]);

}


// A room is clear when its last foe falls: the fallen get back up, and a keeper's lift wakes.
function clear(s){

    if(!s.cleared.includes(s.room))
        s.cleared.push(s.room);
    const keeper = s.nodes[s.room].kind === "boss";
    if(keeper){

        s.beaten = true;
        s.lifts = Math.max(s.lifts,Math.min(LAST_WING,s.wing+1));

    }
    s.events.push({kind:"clear",keeper,wing:s.wing,x:s.geo.width/2,y:s.geo.height/2});
    const friend = s.players.find(p => p.hp > 0);
    for(const p of s.players){

        if(!p.hp){

            p.hp = Math.round(p.maxHp*.3);
            Object.assign(p,{x:friend.x, y:friend.y, vx:0, vy:0, hurt:1});
            emit(s,"revive",p,{slot:p.slot});

        }
        else if(p.relics.includes("pump"))
            heal(s,p,8);

    }

}


// A keeper hurts by touch, harder with its weapon, and with its whole body when it charges or dives.
function keeperThreat(e, p){

    if(e.mode === "stun")
        return null;
    const blade = e.mode === "strike" && keeperBlade(e);
    const rush = e.mode === "strike" && (e.move === "charge" || e.move === "dive") && overlaps(p,e);
    if(!e.hitSlots.includes(p.slot) && (rush || blade && overlaps(p,blade)))
        return {amount:e.dmg, strike:true};
    if(overlaps(p,{x:e.x+8,y:e.y+8,w:e.w-16,h:e.h-10}))
        return {amount:Math.round(e.dmg*.5), strike:false};
    return null;

}


function touch(s, alive){

    for(const e of s.enemies){

        for(const p of alive){

            const hit = e.hp > 0 && (e.boss ? keeperThreat(e,p) : threat(e,p));
            if(hit && hurtHero(s,p,hit.amount,Math.sign(center(p)-center(e)) || e.face,e) && hit.strike)
                e.hitSlots.push(p.slot);

        }

    }

}


// The door, hatch or fixture a diver is standing at, if any.
export function nearby(s, p){

    const feet = p.y+p.h;
    const hatch = s.geo.doors.find(d => (d.dir === "north" || d.dir === "south") &&
        Math.abs(center(p)-d.x) < 28 && Math.abs(feet-d.y) < 12);
    if(hatch)
        return {hatch};
    const f = s.fixture;
    if(f && f.kind !== "entry" && Math.abs(center(p)-f.x) < 46 && Math.abs(feet-f.y) < 40 && (f.kind !== "lift" || s.beaten))
        return {fixture:f, used:s.used.includes(s.room)};
    return null;

}


function use(s, p){

    const near = nearby(s,p);
    if(!near || near.used)
        return false;
    // Hatches stay open except in a keeper's lock; the room's fixture waits until it is clear.
    const busy = s.enemies.some(e => near.hatch ? e.boss : e.hp > 0);
    if(busy){

        emit(s,"sealed",p,{slot:p.slot});
        return false;

    }
    if(near.hatch){

        leave(s,near.hatch);
        return true;

    }
    const f = near.fixture;
    s.used.push(s.room);
    if(f.kind === "pump"){

        // The bilge pump restores everyone and gets the fallen back up.
        for(const q of s.players){

            if(q.hp)
                heal(s,q,q.maxHp*.4);
            else
                Object.assign(q,{hp:Math.round(q.maxHp*.4), x:p.x, y:p.y, vx:0, vy:0, hurt:1});

        }
        s.events.push({kind:"pump",x:f.x,y:f.y-30});
        return true;

    }
    reward(s,f.kind === "lift" ? "keeper" : f.kind);
    if(f.kind === "lift")
        s.after = "descend";
    return true;

}


export function choose(s, slot, key){

    if(s.phase !== "reward" || s.choices[slot] !== null || !s.offers[slot]?.includes(key))
        return;
    const p = s.players[slot];
    if(WEAPONS[key])
        p.weapon = key;
    else{

        p.relics.push(key);
        if(key === "lung"){

            p.maxHp += 30;
            p.hp = p.maxHp;

        }
        if(key === "sole")
            p.airJumps++;
        if(key === "lode"){

            p.stats.scrap *= 1.2;
            p.stats.magnet *= 1.8;

        }

    }
    s.choices[slot] = key;
    settle(s);

}


// Once every diver has chosen, the dive goes on, or rides the keeper's lift down.
export function settle(s){

    if(s.phase !== "reward" || s.choices.some(choice => choice === null))
        return;
    s.choices.forEach((choice,slot) => {

        if(choice === "scrap")
            dropScrap(s,center(s.players[slot]),s.players[slot].y,120*might(s.wing,s.tide).scrap);

    });
    s.phase = "play";
    if(s.after !== "descend")
        return;
    s.after = "";
    if(s.wing === LAST_WING)
        s.phase = "won";
    else
        startWing(s,s.wing+1);

}


export function step(s, inputs, dt = STEP){

    if(s.phase !== "play")
        return;
    s.time += dt;
    const fighting = s.enemies.some(e => e.hp > 0);
    for(const p of s.players)
        stepHero(s,p,inputs[p.slot] || {},dt);
    s.enemies = s.enemies.filter(e => e.hp > 0);
    const alive = s.players.filter(p => p.hp > 0);
    if(alive.length){

        for(const e of s.enemies)
            (e.boss ? stepKeeper : stepFoe)(s,e,alive,dt);
        touch(s,alive);

    }
    stepShots(s,dt);
    stepGrates(s);
    stepLoot(s,dt);
    s.enemies = s.enemies.filter(e => e.hp > 0);
    if(fighting && !s.enemies.length)
        clear(s);
    if(s.players.every(p => !p.hp)){

        s.phase = "lost";
        return;

    }
    if(s.phase !== "play")
        return;
    // A keeper bars the doors until it falls.
    const barred = s.enemies.some(e => e.boss);
    for(const p of s.players){

        if(!p.hp)
            continue;
        if(barred)
            p.x = clamp(p.x,0,s.geo.width-p.w);
        if((inputs[p.slot] || {}).use && use(s,p))
            return;
        const side = center(p) < 0 ? "west" : center(p) > s.geo.width ? "east" : "";
        const door = side && s.geo.doors.find(d => d.dir === side);
        if(door){

            leave(s,door);
            return;

        }

    }

}


// What the host sends: everything but the map, the room grid and the rooms left behind.
export function snapshot(s){

    const {nodes, memory, geo, events, ...rest} = s;
    return rest;

}


export function rebuild(s, old){

    s.nodes = old?.seed === s.seed && old?.wing === s.wing ? old.nodes : weave(s.seed,s.wing);
    const node = s.nodes[s.room];
    s.geo = old?.geo && old.seed === s.seed && old.arrival === s.arrival ? old.geo : shape(node.look,node.mirror,node.links);
    s.events = [];
    return s;

}
