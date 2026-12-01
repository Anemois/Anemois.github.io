import {WEAPONS} from "./world.js";

export const center = body => body.x + body.w/2;
export const middle = body => body.y + body.h/2;
export const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
export const overlaps = (a,b) => a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;


export function emit(s,kind,body,extra = {}){

    s.events.push({kind,x:center(body),y:middle(body),...extra});

}


export function weaponBox(p){

    if(p.attack && p.style === "vault")
        return {x:center(p)-29,y:p.y+p.h-7,w:58,h:61};
    const face = p.attack ? p.swingFace : p.face;
    const reach = WEAPONS[p.weapon].reach + (p.attack && p.style === "finish" ? 13 : 0);
    return {x:face > 0 ? center(p)-8 : center(p)-reach,y:p.y-13,w:reach+8,h:p.h+26};

}


export function hurtEnemy(s,e,amount,face,style,slot){

    if(e.hp <= 0)
        return;
    const heavy = ["finish","cleave","blast","counter","vault"].includes(style);
    e.hp = Math.max(0,e.hp-amount);
    e.hit = heavy ? .18 : .12;
    e.stop = heavy ? .075 : .042;
    if(!e.boss){

        const braced = e.kind === "gravedigger" && (e.mode === "warn" || e.mode === "strike");
        e.knock = face * (heavy ? 335 : 105) * (braced ? .36 : 1);
        if(!braced || style === "cleave" || style === "blast" || style === "counter"){

            e.mode = "recover";
            e.timer = heavy ? .44 : .19;

        }

    }
    emit(s,"hit",e,{amount,face,style,slot});
    if(!e.hp){

        s.kills++;
        emit(s,"fall",e,{boss:e.boss,face,slot});

    }

}


function discharge(s,p,drum){

    drum.spent = true;
    emit(s,"blast",drum,{slot:p.slot});
    for(const e of s.enemies){

        const dx = center(e)-center(drum);
        if(Math.hypot(dx,middle(e)-middle(drum)) <= 144)
            hurtEnemy(s,e,5+p.power,Math.sign(dx) || p.swingFace,"blast",p.slot);

    }

}


function rebound(s,p){

    p.attack = p.dash = p.dashCd = 0;
    p.swingCd = .10;
    p.vy = -745;
    p.grounded = p.airUsed = false;
    p.vaultRise = true;
    p.stop = .065;
    emit(s,"vault",p,{y:p.y+p.h,slot:p.slot});
    if(!p.coil)
        return;
    emit(s,"shock",p);
    for(const e of s.enemies){

        if(Math.hypot(center(p)-center(e),middle(p)-middle(e)) < 133)
            hurtEnemy(s,e,2+p.power,Math.sign(center(e)-center(p)) || p.face,"blast",p.slot);

    }

}


export function startSwing(s,p,down){

    const weapon = WEAPONS[p.weapon];
    p.chain = p.chainTime ? p.chain%3+1 : 1;
    p.style = down && !p.grounded ? "vault" : p.chain === 3 ? "finish" : "sweep";
    if(p.style === "vault"){

        p.chain = 0;
        p.vaultRise = false;
        p.vy = Math.max(230,p.vy);

    }
    p.swingFace = p.face;
    p.attack = weapon.window;
    p.swingCd = weapon.cooldown*p.haste + (p.style === "finish" ? .11 : 0);
    p.chainTime = p.swingCd+.48;
    p.struck = [];
    p.strikeBuffer = 0;
    emit(s,"swing",p,{style:p.style,weapon:p.weapon,chain:p.chain,face:p.swingFace});
    if(p.style === "finish" && p.arc){

        s.shots.push({x:center(p)+p.face*20,y:middle(p),vx:p.face*520,vy:0,r:12,life:.65,wheel:true,owner:p.slot});

    }

}


export function bladeContact(s,p){

    if(!p.attack)
        return;
    const progress = 1-p.attack/WEAPONS[p.weapon].window;
    // Let the tool leave the shoulder before freezing its pose on contact.
    if(p.style !== "vault" && (progress < (p.style === "finish" ? .38 : .25) || progress > .87))
        return;
    const hitbox = weaponBox(p), face = p.swingFace, vault = p.style === "vault";
    let contact = false;
    for(const drum of s.drums){

        if(drum.spent || !overlaps(hitbox,drum))
            continue;
        discharge(s,p,drum);
        contact = true;

    }
    for(const e of s.enemies){

        if(!e.hp || p.struck.includes(e.id) || !overlaps(hitbox,e))
            continue;
        p.struck.push(e.id);
        const tip = !vault && p.weapon === "pike" && (center(e)-center(p))*face > WEAPONS.pike.reach*.59;
        let amount = WEAPONS[p.weapon].power + p.power + (p.style === "finish" || tip ? 2 : 0) + Number(vault);
        if(e.boss)
            amount = e.mode === "recover" ? amount+2 : Math.max(1,amount-1);
        const cleave = p.weapon === "cleaver" && p.style === "finish";
        hurtEnemy(s,e,amount,face,cleave ? "cleave" : tip ? "tip" : p.style,p.slot);
        contact = true;

    }
    // An ember turns toward its shooter. Ground waves and falling columns must be evaded.
    for(const shot of s.shots){

        if(!shot.ember || shot.owner !== undefined || shot.life <= 0 ||
            !overlaps(hitbox,{x:shot.x-shot.r,y:shot.y-shot.r,w:2*shot.r,h:2*shot.r}))
            continue;
        const source = s.enemies.find(e => e.id === shot.source && e.hp);
        const angle = source ? Math.atan2(middle(source)-shot.y,center(source)-shot.x) : Math.atan2(-shot.vy,-shot.vx);
        Object.assign(shot,{vx:Math.cos(angle)*560,vy:Math.sin(angle)*560,owner:p.slot,life:1.3});
        s.events.push({kind:"return",x:shot.x,y:shot.y,face,slot:p.slot});
        contact = true;

    }
    if(contact){

        p.stop = p.style === "finish" ? .075 : .042;
        if(vault)
            rebound(s,p);

    }

}
