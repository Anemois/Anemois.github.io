import {chamber, newPlayer, offerings, WEAPONS} from "./world.js";

import {weave, OPPOSITE, doorwayLocked, nearby} from "./labyrinth.js";

import {emit, clamp, center, middle, overlaps, startSwing, bladeContact, hurtEnemy} from "./combat.js";
export {weaponBox} from "./combat.js";

export const STEP = 1 / 60;
const GRAVITY = 1580;


export function createRun(seed, count = 1){

    const run = {
        seed: seed >>> 0, phase:"play", time:0, enteredAt:0, kills:0, offers:[],
        players:Array.from({length:count}, (_,slot) => newPlayer(slot)), shots:[], events:[], explored:0
    };
    startWing(run,0);
    return run;

}


function startWing(s, region){

    s.nodes = weave(s.seed,region);
    s.memory = {};
    s.visited = [];
    s.taken = [];
    s.seals = 0;
    s.region = region;
    enter(s,0,null);

}


function enter(s, room, from){

    s.room = room;
    s.enteredAt = s.time;
    s.arrival = (s.arrival || 0) + 1;
    Object.assign(s,chamber(s.seed,s.region,s.nodes[room],s.players.length));
    if(s.memory[room]){

        const remaining = s.memory[room];
        for(const drum of s.drums)
            drum.spent = remaining.drums.includes(drum.id);
        s.enemies = s.enemies.filter(e => remaining.foes[e.id] > 0);
        for(const e of s.enemies)
            e.hp = Math.min(e.maxHp,remaining.foes[e.id]);

    }
    if(!s.visited.includes(room)){

        s.visited.push(room);
        s.explored++;

    }
    const point = s.doors.find(d => d.dir === from) || {x:s.width/2-108,y:465};
    s.shots = [];
    for(const p of s.players){

        p.safeX = p.x = clamp(point.x-p.w/2 + (p.slot ? 19 : -6), 10,s.width-p.w-10);
        p.y = point.y-p.h;
        // A pit returns to solid ground even after entering from the highest landing.
        const ground = s.platforms.find(f => f.kind === "ground" && p.x >= f.x && p.x+p.w <= f.x+f.w);
        p.safeY = (ground?.y || 465)-p.h;
        p.vx = p.vy = p.dash = p.attack = p.buffer = p.coyote = p.stop = p.knock = 0;
        p.chainTime = p.strikeBuffer = p.queuedDash = 0;
        p.vaultRise = false;
        p.grounded = true;
        p.hurt = .65;

    }

}


function interact(s, p){

    const item = nearby(s,p);
    if(!item)
        return;
    if(item.dir){

        if(doorwayLocked(s,item))
            return;
        s.memory[s.room] = {
            foes:Object.fromEntries(s.enemies.map(e => [e.id,e.hp])),
            drums:s.drums.filter(d => d.spent).map(d => d.id)
        };
        enter(s,item.to,OPPOSITE[item.dir]);
        return;

    }
    if(s.enemies.length)
        return;
    s.taken.push(s.room);
    if(item.kind === "spring"){

        for(const hero of s.players)
            hero.hp = Math.min(hero.maxHp,hero.hp+4);
        emit(s,"restore",p);
        return;

    }
    if(item.kind === "seal")
        s.seals++;
    if(item.kind === "boss" && s.region === 2){

        s.phase = "won";
        return;

    }
    for(const hero of s.players)
        hero.hp = Math.min(hero.maxHp,(hero.hp || 2)+1);
    s.phase = "reward";
    s.shots = [];
    s.offers = s.players.map(hero => offerings(s.roomSeed,s.room,hero,item.kind));
    s.choices = s.players.map(() => null);

}


function damage(s, p, amount, face = 0){

    if(!p.hp || p.hurt > 0 || p.dash > 0)
        return;
    p.hp = Math.max(0, p.hp - amount);
    p.hurt = 0.92;
    p.knock = face*235;
    emit(s, "hurt", p, {slot:p.slot,face});

}


function stepHero(s, p, input, dt){

    if(!p.hp)
        return;

    if(input.strike || (input.drop && !p.grounded))
        p.strikeBuffer = .15;
    if(input.jump)
        p.buffer = .15;
    if(input.dash)
        p.queuedDash = .12;
    if(p.stop > 0){

        p.stop -= dt;
        return;

    }
    for(const key of ["attack","dash","hurt","swingCd","dashCd","buffer","coyote","chainTime","strikeBuffer","queuedDash"])
        p[key] = Math.max(0,(p[key] || 0)-dt);
    if(p.style === "vault" && p.attack && !p.grounded && p.vy >= 0)
        p.attack = Math.max(p.attack,.045);
    if(!p.chainTime)
        p.chain = 0;

    if(input.drop && !p.strikeBuffer && p.grounded && s.platforms.some(floor => floor.kind === "ledge" &&
        Math.abs(p.y + p.h - floor.y) < 0.1 && p.x < floor.x + floor.w && p.x + p.w > floor.x)){

        p.y += 2;
        p.grounded = false;
        p.coyote = p.buffer = 0;

    }
    if(p.grounded){

        p.coyote = 0.10;
        p.airUsed = p.vaultRise = false;

    }
    if(input.axis && !p.dash)
        p.face = input.axis;

    if(p.queuedDash && !p.dashCd){

        p.queuedDash = p.attack = 0;
        p.vaultRise = false;
        p.dash = 0.15;
        p.dashCd = 0.84 * p.recovery;
        emit(s, "dash", p);

    }
    if(p.buffer && (p.coyote || (p.airStep && !p.airUsed))){

        p.airUsed = !p.coyote;

        p.vy = -640;
        p.grounded = false;
        p.buffer = p.coyote = 0;
        emit(s, "jump", p);

    }

    if((p.strikeBuffer || input.attack) && !p.swingCd && !p.dash && !(p.attack && p.style === "vault"))
        startSwing(s,p,input.drop || input.down && !p.vaultRise);

    if(!p.vaultRise && input.jumpHeld === false && p.vy < -320)
        p.vy = -320;
    const thrust = p.attack && p.style === "finish" && p.weapon === "sabre" ? 155*p.swingFace : 0;
    p.vx = p.dash ? p.face*720 : (input.axis || 0)*310 + thrust + (p.knock || 0);
    p.knock = (p.knock || 0)*Math.exp(-dt*12);
    p.x = clamp(p.x + p.vx * dt, 0, s.width - p.w);
    const bottom = p.y + p.h;
    p.vy = p.dash ? 0 : p.vy + GRAVITY * dt;
    p.y += p.vy * dt;
    // Check the diving tip before snapping to a ledge or floor.
    if(p.attack && p.style === "vault")
        bladeContact(s,p);
    p.grounded = false;

    for(const floor of s.platforms){

        if(p.vy < 0 || bottom > floor.y + 0.01 || p.y + p.h < floor.y ||
            p.x + p.w <= floor.x || p.x >= floor.x + floor.w)
            continue;

        p.y = floor.y - p.h;
        p.vy = 0;
        p.grounded = true;
        if(p.style === "vault") p.attack = 0;
        if(floor.kind === "ground" && p.x > floor.x + 12 && p.x + p.w < floor.x + floor.w - 12){

            p.safeX = p.x;
            p.safeY = p.y;

        }

    }

    if(p.y > 555){

        p.x = p.safeX;
        p.y = p.safeY;
        p.vy = p.dash = p.hurt = 0;
        damage(s, p, 1);

    }

    // Meeting the blade on its active frames earns an immediate second dash.
    if(p.dash > 0){

        for(const e of s.enemies){

            if(e.hp <= 0 || e.mode !== "strike" || !overlaps(p,e))
                continue;
            e.mode = "recover";
            e.timer = .85;
            e.y = e.floor-e.h-(e.kind === "moth" ? 47 : 0);
            p.dashCd = 0;
            hurtEnemy(s,e,2+p.power,p.face,"counter",p.slot);
            p.stop = .055;
            p.ripostes = (p.ripostes+1)%3;
            if(!p.ripostes && p.hp < p.maxHp){

                p.hp++;
                emit(s,"restore",p);

            }
            emit(s,"counter",p);

        }

    }
    if(p.style !== "vault")
        bladeContact(s,p);

}


function volley(s, e, count){

    const x = center(e), y = middle(e);
    const angle = Math.atan2(e.aimY-y,e.aimX-x);
    for(let i = 0; i < count; i++){

        const a = angle + (i - (count - 1) / 2) * 0.24;
        s.shots.push({x, y, vx:Math.cos(a) * 232, vy:Math.sin(a) * 232, r:7, life:3.6, ember:true, source:e.id});

    }

}


function shockwave(s, e){

    for(const dir of [-1, 1])
        s.shots.push({x:center(e), y:e.floor - 11, vx:dir * 270, vy:0, r:11, life:3.2, wave:true});
    emit(s, "slam", e);

}


const PATTERNS = {
    sexton: ["charge","slam","knell","charge"],
    widow: ["volley","dive","volley","dive"],
    saint: ["cinders","charge","volley","slam"]
};


function startWarning(e, target){

    e.move = e.boss ? PATTERNS[e.kind][e.pattern++ % 4]
        : {moth:"volley", gravedigger:"slam", husk:"lunge"}[e.kind];
    e.mode = "warn";
    e.timer = (e.move === "slam" ? 0.88 : 0.63) * (e.boss && e.hp < e.maxHp / 2 ? 0.8 : 1);
    e.face = center(target) >= center(e) ? 1 : -1;
    e.hitSlots = [];
    e.aimX = e.move === "volley" ? center(target) : clamp(center(target), e.left + e.w / 2, e.right - e.w / 2);
    e.aimY = middle(target);
    e.startX = e.x;
    e.marks = e.move === "cinders" ? [-120, 0, 120].map(offset => e.aimX + offset) : [];

}


function stepEnemy(s, e, alive, dt){

    const target = alive.reduce((a,b) => Math.abs(center(e) - center(a)) < Math.abs(center(e) - center(b)) ? a : b);
    const dx = center(target) - center(e);
    if(e.stop > 0){

        e.stop -= dt;
        return;

    }
    if(Math.abs(e.knock || 0) > 1){

        e.x = clamp(e.x+e.knock*dt,e.left,e.right-e.w);
        e.knock *= Math.exp(-dt*11);

    }
    e.hit = Math.max(0, e.hit - dt);
    e.timer -= dt;
    if(e.boss && !e.enraged && e.hp <= e.maxHp/2){

        e.enraged = true;
        emit(s,"enrage",e);

    }
    if(e.echo > 0){

        e.echo -= dt;
        if(e.echo <= 0)
            shockwave(s, e);

    }

    if(e.mode === "idle"){

        if(Math.abs(dx) > (e.boss ? 720 : 540))
            return;
        e.face = dx >= 0 ? 1 : -1;
        const reach = e.boss ? 345 : e.kind === "moth" ? 245 : e.kind === "gravedigger" ? 155 : 75;
        if(Math.abs(dx) > reach * 0.78)
            e.x += e.face * (e.boss ? 91 : e.kind === "moth" ? 68 : 62) * dt;
        if(e.timer <= 0 && Math.abs(dx) < reach){

            startWarning(e,target);
            emit(s,"warning",e,{move:e.move,boss:e.boss});

        }

    }
    else if(e.mode === "warn"){

        if(e.move === "dive")
            e.y = Math.max(e.floor - e.h - 125, e.y - 255 * dt);
        if(e.timer > 0)
            return;

        e.mode = "strike";
        e.timer = e.move === "charge" ? 0.64 : e.move === "lunge" ? 0.31 : 0.2;
        if(e.move === "dive")
            e.timer = 0.38;
        if(e.move === "cinders"){

            for(const x of e.marks)
                s.shots.push({x, y:120, vx:0, vy:425, r:12, life:0.95, wave:false});

        }
        if(e.move === "knell"){

            shockwave(s, e);
            e.echo = 0.43;

        }
        if(e.move === "volley")
            volley(s, e, e.boss ? (e.hp < e.maxHp / 2 ? 7 : 5) : 1);
        if(e.move === "slam"){

            shockwave(s,e);
            if(e.enraged && e.kind === "sexton")
                e.echo = .39;

        }
        emit(s, "strike", e);

    }
    else if(e.mode === "strike"){

        if(e.move === "charge" || e.move === "lunge")
            e.x += e.face * (e.boss ? 435 : 280) * dt;
        if(e.move === "dive"){

            const t = clamp(1 - e.timer / 0.38, 0, 1);
            e.y = e.floor - e.h - 125 * (1 - t);
            e.x = e.startX + (e.aimX - e.w / 2 - e.startX) * t;

        }
        if(e.timer <= 0){

            if(e.move === "dive" && e.enraged)
                shockwave(s,e);
            e.mode = "recover";
            e.timer = e.boss ? 0.66 : 0.70;

        }

    }
    else if(e.mode === "recover" && e.timer <= 0){

        e.mode = "idle";
        e.timer = e.boss && e.hp < e.maxHp / 2 ? 0.26 : 0.48;

    }

    e.x = clamp(e.x, e.left, e.right - e.w);
    if(e.kind === "moth"){

        const height = clamp(target.y-29,e.floor-e.h-136,e.floor-e.h-23);
        e.y += (height + 13*Math.sin(s.time*3+e.phase) - e.y) * Math.min(1,dt*3);

    }
    if(e.mode !== "strike")
        return;

    const strike = {x:e.x - 9, y:e.y, w:e.w + 18, h:e.h};
    for(const p of alive){

        if(overlaps(p, strike) && !e.hitSlots.includes(p.slot)){

            e.hitSlots.push(p.slot);
            damage(s, p, e.boss ? 2 : 1, Math.sign(center(p)-center(e)) || e.face);

        }

    }

}


export function advanceIfReady(s){

    if(s.phase !== "reward" || s.choices.some(choice => choice === null))
        return;
    s.phase = "play";
    if(s.nodes[s.room].kind === "boss")
        startWing(s,s.region+1);

}


export function choose(s, slot, key, room){

    if(s.phase !== "reward" || room !== s.room || s.choices[slot] !== null || !s.offers[slot]?.includes(key))
        return;
    const p = s.players[slot];
    if(WEAPONS[key])
        p.weapon = key;
    else if(key === "heart"){

        p.maxHp += 2;
        p.hp = p.maxHp;

    }
    else if(key === "step")
        p.airStep = true;
    else if(key === "edge")
        p.power++;
    else if(key === "arc" || key === "coil")
        p[key] = true;
    s.choices[slot] = key;
    advanceIfReady(s);

}


export function step(s, inputs, dt = STEP){

    if(s.phase !== "play")
        return;

    s.time += dt;
    for(const p of s.players)
        stepHero(s, p, inputs[p.slot] || {}, dt);

    const alive = s.players.filter(p => p.hp > 0);
    s.enemies = s.enemies.filter(e => e.hp > 0);
    if(alive.length){

        for(const e of s.enemies)
            stepEnemy(s, e, alive, dt);

    }

    for(const shot of s.shots){

        shot.x += shot.vx * dt;
        shot.y += shot.vy * dt;
        shot.life -= dt;
        if(shot.owner !== undefined){

            const target = s.enemies.find(e => e.hp > 0 && overlaps(e,{x:shot.x-shot.r,y:shot.y-shot.r,w:shot.r*2,h:shot.r*2}));
            if(target){

                hurtEnemy(s,target,shot.wheel ? 3 : 5,Math.sign(shot.vx) || 1,shot.wheel ? "wheel" : "return",shot.owner);
                shot.life = 0;

            }
            continue;

        }
        for(const p of alive){

            if(!p.hp || p.dash || !overlaps({x:shot.x - shot.r, y:shot.y - shot.r, w:shot.r * 2, h:shot.r * 2}, p))
                continue;
            damage(s,p,1,Math.sign(shot.vx));
            shot.life = 0;
            break;

        }

    }
    s.enemies = s.enemies.filter(e => e.hp > 0);
    s.shots = s.shots.filter(b => b.life > 0 && b.x >= 0 && b.x < s.width);

    if(s.players.every(p => !p.hp))
        s.phase = "lost";
    else{

        const actor = alive.find(p => {

            const item = nearby(s,p), input = inputs[p.slot] || {};
            if(!p.hp || !item)
                return false;
            return input.use || (item.dir === "west" && p.x <= 1 && input.axis < 0) ||
                (item.dir === "east" && p.x+p.w >= s.width-1 && input.axis > 0);

        });
        if(actor)
            interact(s,actor);

    }

}
