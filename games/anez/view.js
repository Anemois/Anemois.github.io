import {createFx} from "../../lib/fx.js";
import {drawBackdrop, drawPlatform, drawHero, drawEnemy} from "./art.js";
import {BOSSES, WEAPONS} from "./world.js";

import {PLACES, SYMBOL, doorwayLocked, nearby} from "./labyrinth.js";
import {drawAtlas} from "./atlas.js";

const W = 960, H = 540;
const warm = "#eee8d6", cold = "#b8c7ac", danger = "#fe6348";
const clamp = (n,min,max) => Math.max(min, Math.min(max,n));


const DIRECTION = {west:"‹",east:"›",north:"⌃",south:"⌄"};


function exitMark(ctx,s,door){

    const locked = doorwayLocked(s,door);
    const destination = s.nodes[door.to];
    const color = locked ? danger : "#e9e8d9";
    ctx.save();
    ctx.translate(door.x,door.y);
    ctx.fillStyle = "#151b1b";
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-17,0);
    ctx.lineTo(-17,-42);
    ctx.lineTo(-9,-53);
    ctx.lineTo(17,-53);
    ctx.lineTo(17,0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.font = "bold 27px monospace";
    ctx.fillText(locked ? "×" : DIRECTION[door.dir],0,-17);
    ctx.font = "bold 11px monospace";
    const label = PLACES[destination.kind].toUpperCase();
    const w = ctx.measureText(label).width;
    ctx.fillStyle = "#161a1a";
    ctx.fillRect(-w/2-4,-73,w+8,15);
    ctx.fillStyle = color;
    ctx.fillText(label,0,-62);
    ctx.restore();

}


function altar(ctx,s){

    if(!s.altar || s.taken.includes(s.room))
        return;
    const {x,y,kind} = s.altar;
    ctx.save();
    ctx.translate(x,y);
    ctx.fillStyle = "#303731";
    ctx.fillRect(-22,-8,44,8);
    ctx.fillRect(-14,-17,28,9);
    ctx.translate(0,-45+Math.sin(s.time*2)*3);
    ctx.rotate(Math.PI/4);
    ctx.fillStyle = "#171e1d";
    ctx.strokeStyle = s.enemies.length ? "#a7aba1" : "#ff7859";
    ctx.lineWidth = 2;
    ctx.fillRect(-14,-14,28,28);
    ctx.strokeRect(-14,-14,28,28);
    ctx.rotate(-Math.PI/4);
    ctx.fillStyle = "#eae9df";
    ctx.textAlign = "center";
    ctx.font = "bold 18px monospace";
    ctx.fillText(SYMBOL[kind],0,6);
    ctx.restore();

}


function warning(ctx, e, time){

    if(e.mode !== "warn")
        return;
    ctx.save();
    const x = e.x + e.w / 2;
    ctx.strokeStyle = danger;
    ctx.fillStyle = "#ff896c22";
    ctx.lineWidth = 2;
    ctx.setLineDash([5,5]);
    if(e.move === "cinders" || e.move === "dive"){

        for(const mark of (e.move === "dive" ? [e.aimX] : e.marks)){

            ctx.fillRect(mark-15, 130, 30, e.floor-130);
            ctx.strokeRect(mark-15, 130, 30, e.floor-130);

        }

    }
    else if(e.move === "volley"){

        ctx.beginPath();
        ctx.moveTo(x,e.y+e.h/2);
        ctx.lineTo(e.aimX,e.aimY);
        ctx.stroke();

    }
    else if(e.move === "charge" || e.move === "lunge"){

        ctx.beginPath();
        ctx.moveTo(x, e.floor-5);
        ctx.lineTo(x + e.face * (e.boss ? 240 : 85), e.floor-5);
        ctx.stroke();

    }
    ctx.setLineDash([]);
    ctx.fillStyle = danger;
    ctx.translate(x, e.y-14);
    ctx.rotate(Math.PI/4);
    const size = 4 + Math.sin(time*19)*1.3;
    ctx.fillRect(-size,-size,size*2,size*2);
    ctx.restore();

}


function swing(ctx, p){

    if(!p.attack)
        return;
    const weapon = WEAPONS[p.weapon];
    const fraction = p.attack / weapon.window;
    ctx.save();
    ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
    ctx.scale(p.face, 1);
    ctx.globalAlpha = Math.min(1, fraction * 2);
    ctx.strokeStyle = "#fff0c9";
    ctx.lineWidth = p.weapon === "cleaver" ? 5 : 2.5;
    ctx.beginPath();
    if(p.weapon === "pike"){

        ctx.moveTo(14,6);
        ctx.lineTo(weapon.reach,-3);
        ctx.lineTo(weapon.reach - 12,1);

    }
    else{

        ctx.ellipse(0,0,weapon.reach,40,0,-1.2 + (1-fraction)*0.7,1.1 - fraction*0.7);

    }
    ctx.stroke();
    ctx.restore();

}


function caption(ctx, text, x, y){

    ctx.font = "bold 15px monospace";
    ctx.textAlign = "center";
    const width = ctx.measureText(text).width + 24;
    ctx.fillStyle = "#0e181ce8";
    ctx.fillRect(x-width/2,y-17,width,24);
    ctx.fillStyle = "#eee9db";
    ctx.fillText(text,x,y);
    ctx.textAlign = "left";

}


export function createView(canvas, sound){

    const ctx = canvas.getContext("2d");
    const fx = createFx({max:300});
    let camera = 0, chamberKey = "";
    let previous = null, lastPacket = 0;
    let previousEnemies = new Map();
    fx.setShake(matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 0.6);

    function snapshot(oldState, next){

        previous = oldState?.seed === next.seed && oldState?.arrival === next.arrival ? oldState : null;
        previousEnemies = new Map(previous?.enemies.map(e => [e.id,e]) || []);
        lastPacket = performance.now();

    }

    function effects(events){

        for(const e of events){

            const {x, y} = e;
            if(Math.abs(x - camera - W/2) > W * 0.65)
                continue;
            if(e.kind === "counter" || e.kind === "restore"){

                fx.ring(x,y,51,{colour:cold,width:2});
                fx.text(x,y-30,e.kind === "counter" ? "RIPOSTE" : "RESTORED",{colour:cold,size:13});
                sound.play(v => v.tone({freq:390,to:760,time:.14,gain:.18}),{key:"az-ring",gap:.1});

            }
            if(e.kind === "hit"){

                fx.impact(x, y, e.face === 1 ? 0 : Math.PI, {colour:warm, big:true});
                fx.text(x,y-18,e.amount,{colour:warm,size:13});
                sound.play(v => v.tone({freq:330,to:115,time:.09,gain:.12}),{key:"az-hit",gap:.032});

            }
            if(e.kind === "fall"){

                fx.shatter(x,y,e.boss ? 22 : 11,cold,{big:e.boss});
                fx.shake(e.boss ? 9 : 2);

            }
            if(e.kind === "dash")
                fx.ghost(x,y,13,{colour:warm,life:.2,strength:.46});
            if(e.kind === "dash" || e.kind === "jump")
                fx.burst(x,y+16,{shape:"spark",colour:cold,count:e.kind === "dash" ? 12 : 5,speed:130});
            if(e.kind === "enrage"){

                fx.ring(x,y,104,{colour:danger,width:3,life:.58});
                fx.shake(5);
                sound.play(v => v.tone({freq:68,to:113,time:.55,gain:.2}),{key:"az-enrage",gap:.2});

            }
            if(e.kind === "hurt" || e.kind === "slam"){

                fx.ring(x,y,e.kind === "slam" ? 81 : 34,{colour:danger});
                fx.shake(e.kind === "slam" ? 6 : 4);
                sound.play(v => v.tone({freq:90,to:33,time:.24,gain:.29}), {key:"az-thud",gap:.08});

            }
            if(e.kind === "swing" || e.kind === "dash")
                sound.play(v => v.noise({type:"bandpass",freq:800,to:2500,time:.105,gain:.35}),{key:"az-swish",gap:.08});

        }

    }

    function draw(s, slot, dt, guest){

        const key = s.seed + "/" + s.arrival;
        const target = s.players[slot]?.hp ? s.players[slot] : s.players.find(p => p.hp) || s.players[0];
        const desired = clamp(target.x - W * 0.39,0,Math.max(0,s.width-W));
        if(key !== chamberKey){

            camera = desired;
            chamberKey = key;
            fx.clear();

        }
        camera += (desired - camera) * (1 - Math.exp(-dt*12));
        const t = s.time;
        const blend = guest && previous ? clamp((performance.now() - lastPacket)/52,0,1) : 1;
        function pose(body, old){

            if(!old || blend === 1 || Math.abs(old.x - body.x) > 110)
                return body;
            return {...body, x:old.x + (body.x-old.x)*blend, y:old.y + (body.y-old.y)*blend};

        }
        fx.update(dt);
        ctx.save();
        drawBackdrop(ctx,s.region,camera,t,W,H,s.roomSeed,s.layout);
        const [qx,qy] = fx.offset();
        ctx.translate(-Math.round(camera) + qx,qy);
        for(const floor of s.platforms){

            if(floor.x < camera + W + 20 && floor.x + floor.w > camera - 20)
                drawPlatform(ctx,floor,s.region);

        }
        for(const door of s.doors)
            exitMark(ctx,s,door);
        altar(ctx,s);
        fx.drawUnder(ctx);
        for(const e of s.enemies){

            if(e.x + e.w < camera - 85 || e.x > camera + W + 85)
                continue;
            const body = pose(e,previousEnemies.get(e.id));
            drawEnemy(ctx,body,t);
            warning(ctx,body,t);
            if(e.mode === "strike"){

                // The red slash marks the active window for a dash riposte.
                const x = body.x + body.w / 2;
                ctx.strokeStyle = danger;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(x-10*e.face,body.y+body.h*.62);
                ctx.lineTo(x+(body.w*.55+8)*e.face,body.y+body.h*.27);
                ctx.stroke();

            }
            if(!e.boss && e.hp < e.maxHp){

                ctx.fillStyle = "#182322";
                ctx.fillRect(body.x,body.y-6,e.w,3);
                ctx.fillStyle = warm;
                ctx.fillRect(body.x,body.y-6,e.w*e.hp/e.maxHp,3);

            }

        }
        for(const p of s.players){

            if(!p.hp)
                continue;
            const body = pose(p,previous?.players[p.slot]);
            ctx.save();
            if(p.hurt > 0 && Math.floor(p.hurt*13)%2)
                ctx.globalAlpha = .55;
            drawHero(ctx,body,t);
            swing(ctx,body);
            ctx.restore();

        }
        for(const shot of s.shots){

            ctx.fillStyle = shot.wave ? "#ecb17c" : "#fa8e74";
            ctx.beginPath();
            ctx.arc(shot.x,shot.y,shot.r,0,Math.PI*2);
            ctx.fill();
            ctx.fillStyle = "#fff2ce";
            ctx.beginPath();
            ctx.arc(shot.x-1,shot.y-1,shot.r*.48,0,Math.PI*2);
            ctx.fill();

        }
        fx.draw(ctx);
        fx.drawText(ctx);
        ctx.restore();
        const boss = s.enemies.find(e => e.boss);
        if(boss){

            caption(ctx,BOSSES[s.region],W/2,H-31);
            ctx.fillStyle = "#302722";
            ctx.fillRect(W/2-130,H-19,260,4);
            ctx.fillStyle = boss.enraged ? danger : "#e4e1d4";
            ctx.fillRect(W/2-130,H-19,260*boss.hp/boss.maxHp,4);
            ctx.fillStyle = "#4e5149";
            ctx.fillRect(W/2-1,H-20,2,6);

        }
        drawAtlas(ctx,s,W/2-65,8,130,60,true);
        const item = nearby(s,target);
        let prompt = "";
        if(!s.players[slot]?.hp) prompt = "Fallen · your partner can revive you at a well or altar";
        else if(item?.dir) prompt = doorwayLocked(s,item) ? "Sealed · ring a bell to enter" :
            "E · Enter " + s.nodes[item.to].name;
        else if(item) prompt = s.enemies.length ? "Silence the guards to use the altar" :
            "E · " + {spring:"Drink from the well",cache:"Open armory",boss:"Descend",seal:"Ring the bell"}[item.kind];
        else if(s.nodes[s.room].kind === "entry" && s.time-s.enteredAt < 7)
            prompt = "Choose a passage · E to enter";
        else if(s.region === 0 && s.time-s.enteredAt < 4 && s.enemies.length)
            prompt = "Dash through an enemy as it strikes to riposte";
        if(prompt)
            caption(ctx,prompt,W/2,boss ? H-63 : H-20);
        const fade = 1-(s.time-s.enteredAt)/.24;
        if(fade > 0){

            ctx.fillStyle = "rgba(25,30,29," + fade*.78 + ")";
            ctx.fillRect(0,0,W,H);

        }

    }

    return {draw, effects, snapshot};

}
