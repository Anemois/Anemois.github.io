// The blade: swings, where a cut lands, what it does to foes, and the clash of two blades.
import {bladeAngle, WEAPONS} from "./world.js";
import {center, middle, clamp, overlaps} from "./physics.js";
import {strikeBox, wake, groundWave} from "./foes.js";
import {keeperBlade, stagger, POISE} from "./bosses.js";
import {dropScrap, dropAir, breakProp, openChest} from "./loot.js";
import {roll} from "./labyrinth.js";

export {center, middle, clamp, overlaps};
const HEAVY = ["finish","cleave","blast","counter","vault","return","wrench","flare","steam"];
const BLADES = ["sweep","tip","finish","cleave"];
// Fire and barbs wear a foe down without pushing it around or breaking its rhythm.
const SOFT = ["burn","barbs"];


export function emit(s, kind, body, extra = {}){

    s.events.push({kind,x:center(body),y:middle(body),...extra});

}


// The parts of a foe that can meet a blade: a keeper's weapon, or a striking foe's hook.
export function foeBlade(e){

    return e.boss ? keeperBlade(e) : e.mode === "warn" || e.mode === "strike" ? strikeBox({...e,mode:"strike",activeAge:0}) : null;

}


export function canClash(e){

    if(!["rigger","driver","hatch"].includes(e.kind) && !e.boss)
        return false;
    return (e.mode === "warn" && e.timer <= .16) || (e.mode === "strike" && e.activeAge < .1);

}


export function weaponBox(p){

    if(p.attack && p.style === "vault")
        return {x:center(p)-29,y:p.y+p.h-7,w:58,h:61};
    const face = p.attack ? p.swingFace : p.face;
    const reach = WEAPONS[p.weapon].reach+(p.attack && p.style === "finish" ? 13 : 0);
    return {x:face > 0 ? center(p)-12 : center(p)-reach,y:middle(p)-reach,w:reach+12,h:2*reach};

}


// Intersect the moving blade with a slightly padded body. Check the last half-step too
// so a thin projectile cannot slip between two consecutive swing angles.
function bladePoint(p, body, hitbox, progress){

    if(!overlaps(hitbox,body)) return null;
    const vault = p.style === "vault";
    const x = center(p)+(vault ? 3 : 9)*p.swingFace;
    const y = vault ? p.y+p.h-7 : middle(p);
    const length = vault ? 63 : WEAPONS[p.weapon].reach-6+(p.style === "finish" ? 8 : 0);
    const pad = vault ? 11 : 8;
    for(const u of [progress,Math.max(0,progress-.05)]){

        const angle = bladeAngle(p,u);
        const dx = Math.cos(angle)*length*p.swingFace, dy = Math.sin(angle)*length;
        let near = 0, far = 1;
        for(const [start,delta,min,max] of [[x,dx,body.x-pad,body.x+body.w+pad],[y,dy,body.y-pad,body.y+body.h+pad]]){

            if(Math.abs(delta) < .001){

                if(start < min || start > max) far = -1;
                continue;

            }
            const a = (min-start)/delta, b = (max-start)/delta;
            near = Math.max(near,Math.min(a,b));
            far = Math.min(far,Math.max(a,b));

        }
        if(near <= far)
            return {x:clamp(x+dx*near,body.x,body.x+body.w),y:clamp(y+dy*near,body.y,body.y+body.h)};

    }
    return null;

}


// One blow from a diver: crits roll here, so every source of damage can crit.
export function blow(s, p, scale){

    const crit = roll(s) < p.stats.crit+(p.relics.includes("lens") ? .12 : 0);
    return {amount:p.stats.damage*scale*(crit ? p.stats.critMult : 1), crit};

}


export function hurtFoe(s, e, hit){

    if(e.hp <= 0)
        return 0;
    const {face, style, slot} = hit;
    if(e.mode === "sleep")
        wake(s,e);
    // A hatchman's shield turns any cut from the front, but a finisher knocks it aside.
    if(e.guard && e.mode !== "stun" && Math.sign(face) === -e.face && BLADES.includes(style)){

        if(style !== "finish" && style !== "cleave"){

            emit(s,"block",e,{x:hit.point?.x ?? center(e)-e.face*e.w/2,face,slot});
            e.knock = face*120;
            return -1;

        }
        e.guard = 0;
        e.mode = "stun";
        e.timer = 1;
        e.exposed = true;
        emit(s,"break",e,{boss:false});

    }
    let amount = hit.amount;
    const punish = e.exposed && hit.slot >= 0;
    if(punish){

        amount *= 1.5;
        if(!e.boss)
            e.exposed = false;

    }
    amount = Math.max(1,Math.round(amount));
    e.hp = Math.max(0,e.hp-amount);
    e.alert = true;
    const heavy = HEAVY.includes(style) || punish;
    const soft = SOFT.includes(style);
    e.hit = heavy || !e.hp ? .2 : soft ? .06 : .12;
    e.hitFace = face;
    if(e.boss && !soft){

        // Heavy blows fill the stagger meter faster than quick cuts.
        e.poise += amount*(heavy ? 1.8 : 1)/(e.maxHp*.2)*POISE;
        if(e.poise >= POISE && e.mode !== "stun" && e.hp)
            stagger(s,e);
        e.knock = face*(heavy ? 120 : 40);

    }
    else if(!soft){

        const braced = e.heavy && (e.mode === "warn" || e.mode === "strike");
        e.knock = face*(heavy ? 420 : 230)*(e.heavy ? .45 : 1)*(braced ? .35 : 1);
        if(e.kind === "lamp")
            e.knock = 0;
        else if(!braced && e.mode !== "stun"){

            // A cut interrupts a light foe's tell; it has to start over.
            e.mode = "recover";
            e.timer = heavy ? .42 : .24;
            e.vx = 0;
            e.again = false;
            if(!e.grounded && FOE_FLIES.includes(e.kind))
                e.vy = -60;

        }
        e.stop = heavy ? .065 : .04;

    }
    const killed = !e.hp;
    const stop = killed ? .1 : soft ? 0 : heavy ? .075 : .05;
    s.events.push({kind:"hit",x:hit.point?.x ?? center(e),y:hit.point?.y ?? middle(e),amount,face,style,slot,
        punish,crit:hit.crit,killed,boss:e.boss,elite:e.elite,stop});
    if(killed)
        fell(s,e,hit);
    return stop;

}
const FOE_FLIES = ["moth","wisp"];


function fell(s, e, hit){

    s.kills++;
    emit(s,"fall",e,{boss:e.boss,elite:e.elite,face:hit.face,slot:hit.slot,foe:e.kind,w:e.w,h:e.h,facing:e.face});
    dropScrap(s,center(e),middle(e),e.scrap);
    if(e.elite || roll(s) < .07)
        dropAir(s,center(e),middle(e));
    const p = s.players[hit.slot];
    if(p?.hp){

        p.gauge = Math.min(p.stats.gauge,p.gauge+12);
        if(p.relics.includes("leech"))
            heal(s,p,4);

    }

}


export function heal(s, p, amount){

    if(!p.hp || p.hp >= p.maxHp)
        return;
    const gained = Math.min(p.maxHp-p.hp,Math.round(amount));
    p.hp += gained;
    emit(s,"heal",p,{amount:gained,slot:p.slot});

}


function clash(s, p, e, point){

    e.mode = "recover";
    e.timer = .85;
    e.exposed = true;
    e.nextMove = "";
    e.echo = 0;
    e.stop = p.stop = .085;
    p.clashed = true;
    p.clashGrace = .16;
    p.swingCd = .075;
    p.knock = -p.swingFace*94;
    p.gauge = Math.min(p.stats.gauge,p.gauge+15);
    if(e.boss){

        e.poise += POISE*.4;
        if(e.poise >= POISE)
            stagger(s,e);

    }
    else
        e.knock = p.swingFace*240;
    emit(s,"clash",e,{...point,face:p.swingFace,slot:p.slot});

}


// A diver dashing straight through a striking blade ripostes: free damage, a fresh dash, a little health.
export function riposte(s, p){

    for(const e of s.enemies){

        const edge = foeBlade(e);
        if(e.hp <= 0 || e.mode !== "strike" || !(overlaps(p,e) || edge && overlaps(p,edge)))
            continue;
        e.mode = "recover";
        e.timer = .85;
        e.exposed = true;
        e.nextMove = "";
        e.echo = 0;
        if(e.boss)
            e.y = e.floor-e.h;
        p.dashCd = 0;
        p.airDash = true;
        p.stop = .055;
        hurtFoe(s,e,{...blow(s,p,1.2),face:p.face,style:"counter",slot:p.slot});
        heal(s,p,p.maxHp*.03*p.stats.riposte);
        emit(s,"counter",p,{slot:p.slot});
        return;

    }

}


export function startSwing(s, p, down){

    const weapon = WEAPONS[p.weapon];
    p.chain = p.chainTime ? p.chain%3+1 : 1;
    p.style = down && !p.grounded ? "vault" : p.chain === 3 ? "finish" : "sweep";
    if(p.style === "vault"){

        p.chain = 0;
        p.vaultRise = false;
        p.vy = Math.max(230,p.vy);

    }
    p.manualSwing = p.strikeBuffer > 0;
    p.clashed = false;
    p.swingFace = p.face;
    p.attack = weapon.window;
    const haste = p.relics.includes("spur") ? .8 : 1;
    p.swingCd = weapon.cooldown*haste+(p.style === "finish" ? .11 : 0);
    p.chainTime = p.swingCd+.48;
    p.struck = [];
    p.strikeBuffer = p.diveBuffer = 0;
    emit(s,"swing",p,{style:p.style,weapon:p.weapon,chain:p.chain,face:p.swingFace,slot:p.slot});
    if(p.style !== "finish")
        return;
    if(p.relics.includes("wheel"))
        s.shots.push({kind:"wheel",x:center(p)+p.face*20,y:middle(p),vx:p.face*540,vy:0,r:12,life:.7,owner:p.slot,hit:[],
            dmg:p.stats.damage*1.2});
    if(p.relics.includes("echo") || p.heir.cls === "breaker")
        groundWave(s,{...p,dmg:p.stats.damage*.9},p.face,380,p.slot);

}


// A diver's vault off a foe or a drum: straight back up, with a fresh dash.
function rebound(s, p){

    p.attack = p.dash = p.dashCd = 0;
    p.airDash = true;
    p.airLeft = p.airJumps;
    p.swingCd = .1;
    p.vy = -745*p.stats.bounce;
    p.grounded = false;
    p.vaultRise = true;
    p.stop = Math.max(p.stop,.065);
    emit(s,"vault",p,{y:p.y+p.h,slot:p.slot});
    if(!p.relics.includes("coil"))
        return;
    emit(s,"shock",p,{slot:p.slot});
    for(const e of s.enemies){

        if(Math.hypot(center(p)-center(e),middle(p)-middle(e)) < 140)
            hurtFoe(s,e,{...blow(s,p,1.2),face:Math.sign(center(e)-center(p)) || p.face,style:"blast",slot:p.slot});

    }

}


export function bladeContact(s, p){

    if(!p.attack || p.clashed)
        return;
    const weapon = WEAPONS[p.weapon];
    const progress = 1-p.attack/weapon.window;
    // Let the tool leave the shoulder before freezing its pose on contact.
    if(p.style !== "vault" && (progress < (p.style === "finish" ? .38 : .25) || progress > .87))
        return;
    const hitbox = weaponBox(p), face = p.swingFace, vault = p.style === "vault";
    let stop = 0, bounce = false;
    if(!vault && p.manualSwing && progress <= .71){

        for(const e of s.enemies){

            if(!e.hp || !canClash(e) || e.face === face || (center(e)-center(p))*face <= 0)
                continue;
            const edge = foeBlade(e);
            const point = edge && bladePoint(p,edge,hitbox,progress);
            if(point){

                clash(s,p,e,point);
                return;

            }

        }

    }
    for(const prop of s.props){

        if(prop.broken || p.struck.includes("p"+prop.id) || !bladePoint(p,prop,hitbox,progress))
            continue;
        p.struck.push("p"+prop.id);
        if(prop.kind === "chest")
            openChest(s,prop,p);
        else
            breakProp(s,prop,p);
        stop = Math.max(stop,prop.kind === "drum" ? .082 : .03);
        bounce ||= vault;

    }
    for(const e of s.enemies){

        if(!e.hp || p.struck.includes(e.id))
            continue;
        const point = bladePoint(p,e,hitbox,progress);
        if(!point) continue;
        p.struck.push(e.id);
        const tip = !vault && p.weapon === "pike" && (center(e)-center(p))*face > weapon.reach*.59;
        const grind = p.relics.includes("grind") ? 1.25 : 1;
        const scale = weapon.power*grind*(p.style === "finish" || tip ? 1.5 : 1);
        const cleave = p.weapon === "cleaver" && p.style === "finish";
        const result = hurtFoe(s,e,{...blow(s,p,scale),face,style:cleave ? "cleave" : tip ? "tip" : p.style,slot:p.slot,point});
        if(result < 0){

            // Turned by a shield: the diver is pushed back instead.
            stop = Math.max(stop,.05);
            p.knock = -face*260;
            continue;

        }
        p.gauge = Math.min(p.stats.gauge,p.gauge+3);
        stop = Math.max(stop,result);
        bounce ||= vault;
        if(cleave && !e.boss && e.mode !== "stun"){

            e.mode = "recover";
            e.timer = .5;

        }

    }
    // An ember turns back toward its shooter. Ground waves and falling columns must be dodged.
    for(const shot of s.shots){

        if(shot.kind !== "ember" || shot.life <= 0 ||
            !bladePoint(p,{x:shot.x-shot.r,y:shot.y-shot.r,w:2*shot.r,h:2*shot.r},hitbox,progress))
            continue;
        const source = s.enemies.find(e => e.id === shot.source && e.hp);
        const angle = source ? Math.atan2(middle(source)-shot.y,center(source)-shot.x) : Math.atan2(-shot.vy,-shot.vx);
        const mirror = p.relics.includes("mirror") ? 3 : 1;
        Object.assign(shot,{kind:"return",vx:Math.cos(angle)*560,vy:Math.sin(angle)*560,owner:p.slot,life:1.3,
            dmg:Math.max(shot.dmg,p.stats.damage)*1.6*mirror,hit:[]});
        s.events.push({kind:"return",x:shot.x,y:shot.y,face,slot:p.slot});
        stop = Math.max(stop,.06);
        bounce ||= vault;

    }
    if(stop){

        p.stop = stop;
        if(!vault)
            p.knock = p.knock || -face*(p.weapon === "pike" ? 74 : stop >= .075 ? 150 : 100);

    }
    if(bounce)
        rebound(s,p);

}
