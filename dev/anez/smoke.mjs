// Exercise the generated graph and fixed-step traversal without a browser.
import assert from "node:assert/strict";
import {choose, createRun, step, weaponBox} from "../../games/anez/sim.js";
import {doorwayLocked, OPPOSITE, weave} from "../../games/anez/labyrinth.js";
import {chamber} from "../../games/anez/world.js";

const middle = p => p.x + p.w / 2;


function tick(s,input = {}, slot = 0){

    const inputs = [];
    inputs[slot] = input;
    step(s,inputs);
    s.events.length = 0;

}


function use(s,item,slot = 0){

    const p = s.players[slot];
    p.x = item.x - p.w/2;
    p.y = item.y - p.h;
    p.vy = 0;
    tick(s,{use:true},slot);

}


function findPath(s,end){

    const paths = new Map([[s.room,[]]]);
    for(const [id,path] of paths){

        if(id === end)
            return path;
        for(const to of Object.values(s.nodes[id].links))
            if(!paths.has(to) && (to === end || s.nodes[to].kind !== "boss"))
                paths.set(to,[...path,to]);

    }
    assert.fail("A wing route was blocked");

}


function go(s,id,slot = 0){

    for(const to of findPath(s,id)){

        const door = s.doors.find(d => d.to === to);
        const from = s.room;
        use(s,door,slot);
        assert.equal(s.room,to);
        const back = s.doors.find(d => d.dir === OPPOSITE[door.dir]);
        assert.equal(back.to,from);
        for(const p of s.players){

            assert.ok(Math.abs(middle(p)-back.x) <= 20);
            assert.equal(p.y+p.h,back.y);

        }

    }

}


function jump(s,x,y,allowLedge = false){

    const p = s.players[0];
    for(let frame = 0; frame < 62; frame++){

        const dx = x-middle(p);
        tick(s,{axis:Math.abs(dx)>5 ? Math.sign(dx) : 0,jump:frame === 0,jumpHeld:true});
        if(frame && p.grounded && (p.y+p.h === y || allowLedge && p.y+p.h < y) && Math.abs(x-middle(p)) < 10)
            return;

    }
    assert.fail("Could not land on " + x + ", " + y + " from " + s.layout);

}


function testLayouts(){

    for(const layout of ["span","shaft","stair","vault","arena","shrine","landing"]){

        for(const seed of [6,9,67,72,128,131]){

            const s = createRun(seed);
            const custom = {id:3,layout,kind:"entry",links:{north:2,west:1,east:4,south:5}};
            Object.assign(s,chamber(seed,0,custom,1));
            const p = s.players[0], north = s.doors.find(d => d.dir === "north");
            const rungs = s.platforms.filter(f => f.kind === "ledge" && f.y <= 374).slice(0,3);
            assert.equal(rungs[2].x+rungs[2].w/2,north.x);
            const center = rung => rung.x+rung.w/2;
            p.x = center(rungs[0])-p.w/2;
            const floor = s.platforms.find(f => f.kind === "ground" && f.x <= p.x && f.x+f.w >= p.x + p.w);
            assert.ok(floor,layout + " first ledge must start above safe ground");
            p.y = floor.y-p.h;
            for(let i = 0; i < rungs.length; i++){

                const rung = rungs[i];
                // Align near the edge before jumping. Center-to-center jumps may exceed range.
                if(i){

                    const previous = rungs[i-1];
                    const sign = Math.sign(center(rung)-middle(p));
                    const edge = center(previous) + sign*(previous.w/2-13);
                    while(Math.abs(edge-middle(p)) > 5)
                        tick(s,{axis:sign});

                }
                const landingX = i ? Math.max(rung.x+24,Math.min(rung.x+rung.w-24,middle(p))) : center(rung);
                jump(s,landingX,rung.y);

            }
            tick(s,{drop:true});
            assert.ok(p.y+p.h > north.y);
            if(layout === "span"){

                for(const dir of [-1,1]){

                    p.x = dir > 0 ? 250-p.w/2 : s.width-250-p.w/2;
                    p.y = 465-p.h;
                    p.grounded = true;
                    jump(s,dir > 0 ? 398 : s.width-398,465,true);

                }

            }

        }

    }

}


function testGraph(){

    for(let seed = 0; seed < 128; seed++){

        for(let wing = 0; wing < 3; wing++){

            const nodes = weave(seed,wing);
            assert.deepEqual(nodes,weave(seed,wing));
            assert.equal(nodes.length,12);
            assert.equal(nodes.filter(n => n.kind === "seal").length,2);
            assert.ok(Object.keys(nodes[0].links).length >= 3);
            assert.ok(nodes.reduce((total,n) => total+Object.keys(n.links).length,0) >= nodes.length*2);
            const boss = nodes.find(n => n.kind === "boss");
            const seen = new Set([0]);
            for(const id of seen){

                for(const [dir,to] of Object.entries(nodes[id].links)){

                    assert.equal(nodes[to].links[OPPOSITE[dir]],id);
                    if(to !== boss.id) seen.add(to);

                }

            }
            assert.equal(seen.size,nodes.length-1,"the keeper must not cut off another room");
            for(const node of nodes){

                const room = chamber(seed,wing,node,1);
                for(const door of room.doors)
                    assert.ok(room.platforms.some(f => f.y === door.y && door.x >= f.x+20 && door.x <= f.x+f.w-20));
                if(room.altar)
                    assert.ok(room.platforms.some(f => f.y === room.altar.y && room.altar.x >= f.x+20 && room.altar.x <= f.x+f.w-20));

            }

        }

    }
    assert.notDeepEqual(weave(4,1),weave(17,1));

}


function testProgression(count){

    const s = createRun(15,count);
    const player = s.players[0];
    for(let wing = 0; wing < 3; wing++){

        const boss = s.nodes.find(n => n.kind === "boss");
        const bell = s.nodes.find(n => n.kind === "seal");
        const cache = s.nodes.find(n => n.kind === "cache");
        const path = findPath(s,boss.id);
        if(path.length > 1)
            go(s,path.at(-2));
        const door = s.doors.find(d => d.to === boss.id);
        assert.ok(doorwayLocked(s,door));
        use(s,door);
        assert.notEqual(s.room,boss.id);

        go(s,bell.id);
        assert.ok(s.enemies.length);
        const escape = s.doors.find(d => !doorwayLocked(s,d));
        s.enemies[0].hp = 1;
        const defeated = s.enemies.pop().id;
        use(s,escape);
        go(s,bell.id);
        assert.equal(s.enemies[0].hp,1);
        assert.ok(s.enemies.every(e => e.id !== defeated));

        use(s,s.altar);
        assert.equal(s.phase,"play");
        s.enemies = [];
        if(count === 2)
            s.players[1].hp = 0;
        use(s,s.altar);
        assert.equal(s.seals,1);
        assert.equal(s.phase,"reward");
        choose(s,0,s.offers[0][0],s.room);
        if(count === 2){

            assert.equal(s.choices[1],null);
            choose(s,1,s.offers[1][0],s.room);
            assert.ok(s.players[1].hp > 0);

        }
        assert.equal(s.phase,"play");
        assert.equal(s.room,bell.id);
        use(s,s.altar);
        assert.equal(s.seals,1);

        go(s,cache.id,count-1);
        use(s,s.altar,count-1);
        assert.equal(s.phase,"reward");
        for(const p of s.players)
            choose(s,p.slot,s.offers[p.slot][1],s.room);
        go(s,boss.id,count-1);
        assert.ok(s.enemies[0].boss);
        s.enemies = [];
        use(s,s.altar);
        if(wing < 2){

            for(const p of s.players)
                choose(s,p.slot,s.offers[p.slot][0],s.room);
            assert.equal(s.region,wing+1);
            assert.equal(s.room,0);
            assert.equal(s.seals,0);
            assert.ok(player.weapon);

        }

    }
    assert.equal(s.phase,"won");

}


function testBoss(region,count){

    const s = createRun(13,count);
    Object.assign(s,chamber(13,region,{kind:"boss",layout:"arena",id:3,links:{}},count));
    for(const p of s.players){

        p.x = 260+p.slot*54;
        p.weapon = region ? "cleaver" : "sabre";
        p.power = region;

    }
    const boss = s.enemies[0];
    let counters = 0, enraged = false;
    for(let i = 0; i < 1800 && s.enemies.length && s.phase === "play"; i++){

        const inputs = s.players.map(p => {

            const x = middle(p);
            const dx = middle(boss)-x;
            const dir = Math.sign(dx);
            const threat = s.shots.some(shot => Math.abs(shot.x-x) < 76 &&
                Math.abs(shot.y-p.y-25) < 40 && (shot.x-x)*shot.vx < 0);
            const dive = boss.move === "dive" && boss.mode === "warn" && Math.abs(boss.aimX-x) < 60;
            const counter = boss.mode === "strike" && Math.abs(dx) < 125;
            const chase = Math.abs(dx) > weaponBox(p).w*.85 || p.face !== dir ? dir : 0;
            return {
                axis:dive ? (x > boss.aimX ? 1 : -1) : chase, attack:true,
                dash:counter || threat, jumpHeld:true,
                jump:p.grounded && (boss.y+boss.h < p.y-10 || threat && !counter),
                drop:p.grounded && boss.y > p.y+p.h+12
            };

        });
        step(s,inputs);
        counters += s.events.filter(event => event.kind === "counter").length;
        enraged ||= s.events.some(event => event.kind === "enrage");
        s.events.length = 0;

    }
    assert.equal(s.enemies.length,0,"keeper survived in wing " + region + " with " + count + " players");
    assert.ok(s.players.some(p => p.hp > 0));
    assert.ok(enraged);
    assert.ok(counters);

}


testGraph();
testLayouts();
testProgression(1);
testProgression(2);
for(let wing = 0; wing < 3; wing++){

    testBoss(wing,1);
    testBoss(wing,2);

}
console.log("AneZ passed 384 wing graphs, physical traversal, room persistence, shared rewards and all three solo/co-op keeper fights.");
