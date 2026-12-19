// A diver: running, jumping, dashing, cutting, throwing a tool, and getting hurt.
import {moveBody, footing, inSpikes, cell, center, middle, overlaps, MAX_FALL, CELL, ROCK, LEDGE} from "./physics.js";
import {emit, startSwing, bladeContact, riposte, hurtFoe, blow} from "./combat.js";
import {TOOLS} from "./legacy.js";

// Exported for the smoke test, which walks every room with these numbers.
export const GRAVITY = 1580, JUMP = 640, DASH = 720, CUT = 320;
const TIMERS = ["attack","dash","hurt","swingCd","dashCd","buffer","coyote","chainTime","strikeBuffer","diveBuffer",
    "queuedDash","clashGrace","dropping","toolCd","toolBuffer"];


// diver comes from legacy.js makeDiver: the heir, their stats and their blade.
export function newHero(slot, diver){

    const {stats, heir, weapon} = diver;
    return {
        slot, heir, stats:{...stats}, weapon, relics:[], x:0, y:0, w:Math.round(28*stats.scale), h:Math.round(44*stats.scale),
        vx:0, vy:0, face:1, hp:stats.maxHp, maxHp:stats.maxHp, gauge:stats.gauge,
        airJumps:stats.airJumps, airLeft:stats.airJumps, airDash:true, grounded:false,
        attack:0, style:"", chain:0, chainTime:0, swingCd:0, swingFace:1, struck:[], strikeBuffer:0, diveBuffer:0,
        manualSwing:false, clashed:false, clashGrace:0, knock:0, stop:0, vaultRise:false,
        dash:0, dashCd:0, queuedDash:0, dashHit:[], buffer:0, coyote:0, hurt:0, dropping:0, toolCd:0, toolBuffer:0,
        safeX:0, safeY:0, spareUsed:false
    };

}


export function stepHero(s, p, input, dt){

    if(!p.hp)
        return;
    // A press is remembered for a moment, so it still counts through hit-stop or just before landing.
    if(input.strike || (input.drop && !p.grounded))
        p.strikeBuffer = .15;
    if(input.drop && !p.grounded)
        p.diveBuffer = .16;
    if(input.jump)
        p.buffer = .15;
    if(input.dash)
        p.queuedDash = .12;
    if(input.tool)
        p.toolBuffer = .15;
    if(p.stop > 0){

        p.stop -= dt;
        return;

    }
    for(const key of TIMERS)
        p[key] = Math.max(0,p[key]-dt);
    p.gauge = Math.min(p.stats.gauge,p.gauge+p.stats.regen*dt);
    // A vault keeps its blade out for the whole fall.
    if(p.style === "vault" && p.attack && !p.grounded && p.vy >= 0)
        p.attack = Math.max(p.attack,.045);
    if(!p.chainTime)
        p.chain = 0;
    if(input.drop && p.grounded && footing(s.geo,p) === "ledge"){

        p.dropping = .2;
        p.grounded = false;
        p.coyote = p.buffer = 0;

    }
    if(p.grounded){

        p.coyote = .1;
        p.airLeft = p.airJumps;
        p.airDash = true;
        p.vaultRise = false;

    }
    if(input.axis && !p.dash)
        p.face = input.axis;
    if(p.queuedDash && !p.dashCd && (p.grounded || p.airDash))
        dash(s,p);
    if(p.buffer && (p.coyote || p.airLeft > 0))
        jump(s,p);
    if((p.strikeBuffer || input.attack) && !p.swingCd && !p.dash && !(p.attack && p.style === "vault"))
        startSwing(s,p,p.diveBuffer || input.down && !p.vaultRise);
    if(p.toolBuffer && !p.toolCd && !p.dash)
        useTool(s,p,input.tool);
    // Letting go of jump early cuts the rise short.
    if(!p.vaultRise && !input.jumpHeld && p.vy < -CUT)
        p.vy = -CUT;
    const thrust = p.attack && p.style === "finish" && p.weapon === "sabre" ? 155*p.swingFace : 0;
    p.vx = p.dash ? p.face*DASH : (input.axis || 0)*p.stats.speed+thrust+p.knock;
    p.knock *= Math.exp(-dt*12);
    const fastest = p.stats.gravity < 1 ? MAX_FALL*.55 : MAX_FALL;
    p.vy = p.dash ? 0 : Math.min(fastest,p.vy+GRAVITY*p.stats.gravity*dt);
    // The diving tip strikes before the body lands on whatever it hit.
    if(p.attack && p.style === "vault")
        bladeContact(s,p);
    const falling = p.vy;
    moveBody(s.geo,p,dt,p.dropping > 0);
    if(p.grounded){

        if(p.style === "vault")
            p.attack = 0;
        if(falling > 560)
            emit(s,"land",p,{y:p.y+p.h,slot:p.slot});
        if(steady(s.geo,p)){

            p.safeX = p.x;
            p.safeY = p.y;

        }

    }
    if(inSpikes(s.geo,p) && hurtHero(s,p,Math.max(8,p.maxHp*.12),0,null,"spikes"))
        p.vy = -600;
    if(p.y > s.geo.height+60){

        p.x = p.safeX;
        p.y = p.safeY;
        p.vy = 0;
        hurtHero(s,p,p.maxHp*.1,0,null,"fall");

    }
    if(p.dash > 0)
        dashThrough(s,p);
    if(p.style !== "vault")
        bladeContact(s,p);

}


// Solid floor under both feet and no spikes: a safe place to come back to.
function steady(geo, p){

    const row = Math.round((p.y+p.h)/CELL);
    const solid = x => [ROCK,LEDGE].includes(cell(geo,Math.floor(x/CELL),row));
    return solid(p.x+1) && solid(p.x+p.w-1) && !inSpikes(geo,p);

}


function dash(s, p){

    p.queuedDash = p.attack = 0;
    p.vaultRise = false;
    p.dash = .15;
    p.dashCd = p.stats.dashCd;
    p.dashHit = [];
    if(!p.grounded)
        p.airDash = false;
    emit(s,"dash",p,{slot:p.slot,face:p.face});

}


function jump(s, p){

    const air = !p.coyote;
    if(air)
        p.airLeft--;
    p.vy = -JUMP*(air ? .92 : 1);
    p.grounded = false;
    p.buffer = p.coyote = p.dash = p.dropping = 0;
    emit(s,air ? "airjump" : "jump",p,{slot:p.slot});

}


// Through a striking foe is a riposte. With ghost fins, through any foe is a cut.
function dashThrough(s, p){

    riposte(s,p);
    if(!p.relics.includes("ghost"))
        return;
    for(const e of s.enemies){

        if(e.hp <= 0 || p.dashHit.includes(e.id) || !overlaps(p,e))
            continue;
        p.dashHit.push(e.id);
        hurtFoe(s,e,{...blow(s,p,.8),face:p.face,style:"dash",slot:p.slot});

    }

}


function useTool(s, p, pressed){

    const cost = TOOLS[p.heir.tool].cost*(p.relics.includes("bellows") ? 2/3 : 1);
    p.toolBuffer = 0;
    if(p.gauge < cost){

        if(pressed)
            emit(s,"empty",p,{slot:p.slot});
        return;

    }
    p.gauge -= cost;
    p.toolCd = .32;
    emit(s,"throw",p,{tool:p.heir.tool,face:p.face,slot:p.slot});
    if(p.heir.tool === "steam"){

        steam(s,p);
        return;

    }
    // A tool's damage is rolled when it hits, so it can crit like a blade.
    const kind = p.heir.tool, face = p.face, power = p.stats.tool;
    const shot = {kind, x:center(p)+face*12, y:middle(p)-8, vx:0, vy:0, r:10, life:2, owner:p.slot, hit:[], age:0, face};
    if(kind === "wrench")
        Object.assign(shot,{vx:face*340+p.vx*.25, vy:-600, r:13, life:2.5, scale:1.7*power});
    if(kind === "harpoon")
        Object.assign(shot,{vx:face*940, r:9, life:.8, scale:1.3*power});
    if(kind === "saw")
        Object.assign(shot,{vx:face*660, r:15, life:2.4, scale:.75*power});
    if(kind === "flare")
        Object.assign(shot,{vx:face*400+p.vx*.25, vy:-360, r:9, life:2.2, scale:1.2*power});
    s.shots.push(shot);

}


// A burst of steam hurts and hurls back everything close, and snuffs embers and bombs in the air.
function steam(s, p){

    for(const e of s.enemies){

        if(e.hp > 0 && Math.hypot(center(e)-center(p),middle(e)-middle(p)) < 150)
            hurtFoe(s,e,{...blow(s,p,1.1*p.stats.tool),face:Math.sign(center(e)-center(p)) || p.face,style:"steam",slot:p.slot});

    }
    for(const shot of s.shots){

        if((shot.kind === "ember" || shot.kind === "bomb") && Math.hypot(shot.x-center(p),shot.y-middle(p)) < 150)
            shot.life = 0;

    }

}


// Dashing, a fresh hit and a clash all protect a diver for a moment.
// cause names what hurt the diver when it was not a foe (spikes, a grate, a bomb).
export function hurtHero(s, p, amount, face = 0, source = null, cause = ""){

    if(!p.hp || p.hurt > 0 || p.dash > 0 || p.clashGrace > 0)
        return false;
    const taken = Math.max(1,Math.round(amount*p.stats.taken));
    p.hp = Math.max(0,p.hp-taken);
    if(!p.hp && p.relics.includes("spare") && !p.spareUsed){

        p.spareUsed = true;
        p.hp = Math.round(p.maxHp*.25);
        emit(s,"spare",p,{slot:p.slot});

    }
    p.hurt = .8;
    p.attack = p.chain = p.strikeBuffer = 0;
    p.swingCd = Math.max(p.swingCd,.22);
    p.knock = face*340;
    if(p.grounded)
        p.vy = -240;
    emit(s,"hurt",p,{slot:p.slot,face,amount:taken});
    if(source?.hp > 0 && p.relics.includes("barbs"))
        hurtFoe(s,source,{amount:taken*.4,crit:false,face:-face || 1,style:"barbs",slot:p.slot});
    if(!p.hp){

        p.dash = p.attack = 0;
        p.slainBy = source ? source.kind : cause;
        emit(s,"down",p,{slot:p.slot});

    }
    return true;

}
