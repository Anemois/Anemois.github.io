import {createFx} from "../../lib/fx.js";
import {drawBackdrop, drawPlatform} from "./scenery.js";
import {drawHero, drawEnemy} from "./actors.js";
import {ribbon, drawContact, combatEffects} from "./impact.js";
import {BOSSES} from "./world.js";

import {PLACES, doorwayLocked, nearby} from "./labyrinth.js";
import {drawAtlas} from "./atlas.js";

const W = 960, H = 540;
const warm = "#eee8d6", cold = "#b8c7ac", danger = "#fe6348";
const clamp = (n,min,max) => Math.max(min, Math.min(max,n));


const DIRECTION = {west:"‹",east:"›",north:"⌃",south:"⌄"};


function exitMark(ctx,s,door){

    const locked = doorwayLocked(s,door);
    const destination = s.nodes[door.to];
    const color = locked || destination.hot ? "#ff9163" : destination.kind === "cache" ? "#9cf2da" : "#ded8a9";
    ctx.save();
    ctx.translate(door.x,door.y);
    ctx.fillStyle = "#0c2427";
    ctx.fillRect(-24,-55,48,55);
    ctx.fillStyle = "#54706a";
    ctx.fillRect(-24,-55,6,55);
    ctx.fillRect(18,-55,6,55);
    ctx.fillRect(-24,-58,48,5);
    ctx.fillStyle = color;
    ctx.fillRect(-24,-56,15,3);
    ctx.fillRect(9,-56,15,3);
    ctx.textAlign = "center";
    ctx.font = "bold 32px monospace";
    ctx.fillText(locked ? "×" : DIRECTION[door.dir],0,-12);
    ctx.font = "bold 13px monospace";
    const label = destination.kind === "seal" ? (destination.hot ? "HOT CORE" : "COLD CORE") : PLACES[destination.kind].toUpperCase();
    const w = ctx.measureText(label).width;
    ctx.fillStyle = "#0c2427";
    ctx.fillRect(-w/2-5,-79,w+10,18);
    ctx.fillStyle = color;
    ctx.fillText(label,0,-65);
    ctx.restore();

}


function fixture(ctx,s){

    if(!s.altar)
        return;
    const {x,y,kind} = s.altar;
    const active = !s.taken.includes(s.room);
    ctx.save();
    ctx.translate(x,y);
    ctx.fillStyle = "#091e22";
    ctx.fillRect(-28,-9,56,9);
    ctx.fillRect(-21,-44,42,36);
    ctx.fillStyle = "#52746e";
    ctx.fillRect(-23,-44,46,5);
    ctx.fillRect(-22,-12,44,5);
    ctx.fillRect(-18,-40,4,28);
    ctx.fillStyle = active ? s.enemies.length ? "#c29672" : "#ffe5a5" : "#54716c";
    if(kind === "cache"){

        ctx.fillRect(-14,-46,4,20);
        ctx.fillRect(-18,-30,12,3);
        ctx.fillRect(5,-52,4,27);
        ctx.fillRect(1,-51,12,10);

    }
    else if(kind === "spring"){

        ctx.fillRect(-4,-56,8,21);
        ctx.fillRect(-14,-60,33,5);
        ctx.fillRect(14,-57,5,13);
        ctx.fillStyle = "#77dbc8";
        ctx.fillRect(15,-40+Math.round(s.time*24)%15,3,4);

    }
    else{

        ctx.fillRect(-13,-34,26,15);
        ctx.fillStyle = "#25393a";
        for(let dx = -10; dx < 12; dx += 7) ctx.fillRect(dx,-34,3,16);
        ctx.fillStyle = "#bb8870";
        ctx.fillRect(-14,-58,6,15);
        ctx.fillRect(7,-54,5,11);

    }
    ctx.restore();

}


function drum(ctx,d,time){

    if(d.spent)
        return;
    const {x,y,w,h} = d;
    ctx.fillStyle = "#102225";
    ctx.fillRect(x,y,w,h);
    ctx.fillStyle = "#be5536";
    ctx.fillRect(x+3,y+3,w-6,h-6);
    ctx.fillStyle = "#ebaf72";
    ctx.fillRect(x+1,y+4,w-2,3);
    ctx.fillRect(x+1,y+h-7,w-2,3);
    ctx.fillStyle = Math.sin(time*5+d.id) < .72 ? "#ffdc94" : "#ffffda";
    ctx.beginPath();
    ctx.moveTo(x+16,y+9); ctx.lineTo(x+8,y+19); ctx.lineTo(x+14,y+19);
    ctx.lineTo(x+11,y+26); ctx.lineTo(x+21,y+15); ctx.lineTo(x+15,y+15); ctx.fill();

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
    const marks = [];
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
            combatEffects(fx,sound,e,marks);
            if(e.kind === "counter" || e.kind === "restore"){

                fx.ring(x,y,51,{colour:cold,width:2});
                fx.text(x,y-30,e.kind === "counter" ? "RIPOSTE" : "RESTORED",{colour:cold,size:13});
                sound.play(v => v.tone({freq:390,to:760,time:.14,gain:.18}),{key:"az-ring",gap:.1});

            }
            if(e.kind === "fall"){

                fx.shatter(x,y,e.boss ? 22 : 11,cold,{big:e.boss});
                fx.shake(e.boss ? 9 : 3);
                sound.play(v => v.noise({type:"lowpass",freq:2300,to:180,time:.23,gain:.55})
                    .tone({type:"triangle",freq:93,to:34,time:.19,gain:.37}),{key:"az-fall",gap:.055});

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
            if(e.kind === "dash")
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
            marks.length = 0;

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
        fixture(ctx,s);
        for(const d of s.drums) drum(ctx,d,t);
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
            if(body.dash > .02){

                for(let i = 2; i >= 1; i--){

                    ctx.save();
                    ctx.globalAlpha *= .22/i;
                    ctx.translate(-i*20*body.face,0);
                    drawHero(ctx,body,t);
                    ctx.restore();

                }

            }
            ribbon(ctx,body);
            drawHero(ctx,body,t);
            ctx.restore();

        }
        for(const shot of s.shots){

            const angle = Math.atan2(shot.vy,shot.vx);
            const color = shot.owner !== undefined ? "#70eed9" : "#ff764a";
            ctx.save();
            ctx.translate(shot.x,shot.y);
            ctx.rotate(angle);
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(-shot.r*3,0); ctx.lineTo(0,-shot.r); ctx.lineTo(shot.r,0); ctx.lineTo(0,shot.r); ctx.fill();
            ctx.fillStyle = "#fff0bd";
            ctx.fillRect(-shot.r*.4,-shot.r*.4,shot.r,shot.r*.8);
            ctx.restore();

        }
        fx.draw(ctx);
        for(let i = marks.length-1; i >= 0; i--){

            const mark = marks[i];
            drawContact(ctx,mark);
            mark.life -= dt;
            if(mark.life <= 0) marks.splice(i,1);

        }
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
        if(!s.players[slot]?.hp) prompt = "Fallen · a pump or furnace can revive you";
        else if(item?.dir) prompt = doorwayLocked(s,item) ? "Sealed · ignite either furnace" :
            (item.dir === "east" || item.dir === "west" ? "Walk through" : "Use") + " · " + s.nodes[item.to].name;
        else if(item) prompt = s.enemies.length ? "Clear the furnace crew" :
            "Use · " + {spring:"Prime the pump",cache:"Choose equipment",boss:"Descend",seal:"Ignite furnace"}[item.kind];
        else if(s.nodes[s.room].kind === "entry" && s.region === 0){

            if(!s.kills && s.time-s.enteredAt < 12)
                prompt = "Hold Strike to chain three cuts";
            else if(s.time-s.enteredAt < 22)
                prompt = (s.nodes[s.nodes[0].links.west].hot ? "← Hot core     ·     Tool crib →" : "← Tool crib     ·     Hot core →");

        }
        else if(s.region === 0 && s.time-s.enteredAt < 4 && s.enemies.length)
            prompt = s.enemies.some(e => e.kind === "moth") ? "Cut a flying ember to send it back" : "In the air, press Down to vault off a foe";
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
