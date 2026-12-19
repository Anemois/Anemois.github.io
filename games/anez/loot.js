// Scrap and air, and the things in a room a blade can break or open.
// Scrap is the dive's whole point: it goes home to the Workshop whatever happens.
import {moveBody, overlaps, center, middle, clamp} from "./physics.js";
import {roll} from "./labyrinth.js";
import {might, offerings} from "./world.js";
import {emit, heal} from "./combat.js";

const GRAVITY = 1250;
const SIZES = {crate:[30,28], drum:[34,40], chest:[38,30]};
// Scrap in a chest, before the wing's richer scrap is counted.
const HOARD = {brass:22, silver:55, gold:40};


// A shower of bolts. Big amounts come as fewer, heavier pieces.
export function dropScrap(s, x, y, value){

    value = Math.round(value);
    if(value <= 0)
        return;
    const count = clamp(Math.ceil(value/5),1,12);
    for(let i = 0; i < count; i++){

        const amount = Math.floor(value/count)+(i < value%count ? 1 : 0);
        const angle = -Math.PI/2+(roll(s)-.5)*2.3, speed = 170+roll(s)*250;
        s.coins.push({kind:"scrap", value:amount, x:x-5, y:y-5, w:10, h:10, age:0,
            vx:Math.cos(angle)*speed, vy:Math.sin(angle)*speed-90});

    }

}


// An air bubble floats up slowly and restores 15% health to a hurt diver.
export function dropAir(s, x, y){

    s.coins.push({kind:"air", value:0, x:x-9, y:y-9, w:18, h:18, age:0, vx:(roll(s)-.5)*60, vy:-40});

}


export function makeProp(s, kind, x, y, extra = {}){

    const [w,h] = SIZES[kind];
    const prop = {id:s.nextId++, kind, x:x-w/2, y:y-h, w, h, broken:false, ...extra};
    s.props.push(prop);
    return prop;

}


// A crate bursts into scrap. A drum only rings, but a diver can vault off it again and again.
export function breakProp(s, prop, p){

    if(prop.kind === "drum"){

        emit(s,"drum",prop,{slot:p.slot});
        return;

    }
    prop.broken = true;
    emit(s,"crate",prop,{slot:p.slot});
    dropScrap(s,center(prop),middle(prop),(3+roll(s)*6)*might(s.wing,s.tide).scrap);
    if(roll(s) < .1)
        dropAir(s,center(prop),middle(prop));

}


// Gold chests stay shut until the room is clear, and then offer a relic.
export function openChest(s, chest, p){

    if(chest.broken)
        return;
    if(chest.sealed && s.enemies.some(e => e.hp > 0)){

        emit(s,"sealed",chest,{slot:p.slot});
        return;

    }
    chest.broken = true;
    emit(s,"chest",chest,{tier:chest.tier, slot:p.slot});
    dropScrap(s,center(chest),chest.y,HOARD[chest.tier]*might(s.wing,s.tide).scrap);
    if(chest.tier === "silver")
        dropAir(s,center(chest),chest.y-10);
    if(chest.tier === "gold")
        reward(s,"chest");

}


// Every diver gets three things to choose from; the dive waits until all have chosen.
export function reward(s, kind){

    const seed = Math.floor(roll(s)*4294967296);
    s.phase = "reward";
    s.rewardKind = kind;
    s.offers = s.players.map(p => offerings(seed,s.room,p,kind));
    // A diver who already holds every relic takes a pile of scrap instead.
    s.choices = s.offers.map(list => list.length ? null : "scrap");

}


function closest(alive, coin){

    let best = null, distance = Infinity;
    for(const p of alive){

        const d = Math.hypot(center(p)-center(coin),middle(p)-middle(coin));
        if(d < distance){

            best = p;
            distance = d;

        }

    }
    return {p:best, distance};

}


// Scrap bounces where it falls, then flies to a diver close enough to pull it.
// Once a room is clear, every piece flies home on its own.
export function stepLoot(s, dt){

    const alive = s.players.filter(p => p.hp > 0);
    const calm = !s.enemies.some(e => e.hp > 0);
    for(const coin of s.coins){

        coin.age += dt;
        const {p, distance} = closest(alive,coin);
        const air = coin.kind === "air";
        const wants = p && (!air || p.hp < p.maxHp);
        const reach = p && (calm && coin.age > .6 ? Infinity : p.stats.magnet);
        if(wants && coin.age > .35 && distance < reach){

            const speed = Math.min(1100,260+coin.age*500);
            coin.vx = (center(p)-center(coin))/(distance || 1)*speed;
            coin.vy = (middle(p)-middle(coin))/(distance || 1)*speed;
            coin.x += coin.vx*dt;
            coin.y += coin.vy*dt;

        }
        else if(air){

            coin.vy += (-25-coin.vy)*Math.min(1,dt*2);
            coin.vx *= Math.exp(-dt*1.5);
            coin.x += (coin.vx+Math.sin(coin.age*3)*18)*dt;
            coin.y = Math.max(40,coin.y+coin.vy*dt);

        }
        else{

            const fall = coin.vy = Math.min(800,coin.vy+GRAVITY*dt);
            moveBody(s.geo,coin,dt);
            coin.x = clamp(coin.x,0,s.geo.width-coin.w);
            if(coin.grounded && fall > 170)
                coin.vy = -fall*.42;
            if(coin.grounded)
                coin.vx *= Math.exp(-dt*9);
            if(coin.wall)
                coin.vx = -coin.vx*.5;

        }
        if(!wants || coin.age < .2 || !overlaps(p,coin))
            continue;
        coin.taken = true;
        if(air){

            heal(s,p,p.maxHp*.15);
            emit(s,"air",coin,{slot:p.slot});

        }
        else{

            const amount = coin.value*p.stats.scrap;
            s.purse += amount;
            emit(s,"scrap",coin,{amount,slot:p.slot});

        }

    }
    s.coins = s.coins.filter(coin => !coin.taken && coin.y < s.geo.height+80 && (coin.kind !== "air" || coin.age < 12));

}
