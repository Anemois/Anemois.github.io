// Draws a dive: the backdrop, the room and everything in it, the effects, and the HUD.
import {createFx} from "../../lib/fx.js";
import {drawBackdrop, drawTerrain} from "./scenery.js";
import {drawHero, drawEnemy, drawFallen} from "./actors.js";
import {ribbon, drawContact, combatEffects} from "./impact.js";
import {foeBlade, canClash} from "./combat.js";
import {drawAtlas} from "./atlas.js";
import {drawDoor, drawFixture, drawProp, drawCoin, drawVent, drawShot} from "./props.js";
import {nearby} from "./sim.js";
import {WINGS, KEEPERS, RELICS} from "./world.js";
import {TOOLS, CLASSES} from "./legacy.js";
import {PLACES} from "./labyrinth.js";
import {POISE} from "./bosses.js";

const W = 960, H = 540, ZOOM = 1.38;
const warm = "#ffe39b", cold = "#90dec9", danger = "#d34450", ink = "#302440", cream = "#fff1cd", gold = "#ffd36b";
const clamp = (n, min, max) => Math.max(min,Math.min(max,n));
const center = b => b.x+b.w/2, middle = b => b.y+b.h/2;
const ACTIONS = {crib:"Open the tool crib", pump:"Prime the pump", shrine:"Take a relic", lift:"Ride the lift down"};


// The tell over a foe about to act, and the open guard after a clash or a stagger.
function warning(ctx, e, s, time){

    if(e.exposed){

        ctx.save();
        ctx.translate(center(e),e.y-14);
        ctx.lineJoin = ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-3,-4); ctx.lineTo(-8,-4); ctx.lineTo(-8,1); ctx.lineTo(-4,5);
        ctx.moveTo(3,-4); ctx.lineTo(8,-4); ctx.lineTo(8,1); ctx.lineTo(4,5);
        ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.stroke();
        ctx.strokeStyle = cold; ctx.lineWidth = 2.3; ctx.stroke();
        ctx.restore();

    }
    const edge = foeBlade(e);
    if(edge && canClash(e)){

        // The gold flash: strike now to clash.
        const tip = e.face > 0 ? edge.x+edge.w : edge.x;
        ctx.save();
        ctx.translate(tip,edge.y+edge.h*.45);
        ctx.rotate(.20);
        ctx.beginPath();
        ctx.moveTo(0,-13); ctx.lineTo(3,-3); ctx.lineTo(12,0); ctx.lineTo(3,3);
        ctx.lineTo(0,13); ctx.lineTo(-3,3); ctx.lineTo(-12,0); ctx.lineTo(-3,-3); ctx.closePath();
        ctx.lineWidth = 2; ctx.strokeStyle = ink; ctx.stroke();
        ctx.fillStyle = "#ffe586"; ctx.fill();
        ctx.restore();

    }
    if(e.mode !== "warn")
        return;
    const x = center(e), floor = e.boss ? e.floor : e.y+e.h;
    const left = e.boss ? e.left : 0, right = e.boss ? e.right : s.geo.width;
    ctx.save();
    ctx.strokeStyle = danger;
    ctx.fillStyle = "#ff896c22";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.setLineDash([6,6]);
    if(e.move === "cinders" || e.move === "rivets" || e.move === "dive"){

        for(const mark of (e.move === "dive" ? [e.aimX] : e.marks)){

            ctx.fillRect(mark-15,floor-330,30,330);
            ctx.strokeRect(mark-15,floor-330,30,330);

        }

    }
    else if(e.move === "volley" || e.move === "shot"){

        ctx.beginPath();
        ctx.moveTo(x,middle(e));
        ctx.lineTo(e.aimX,e.aimY);
        ctx.stroke();

    }
    else if(e.move === "lob"){

        ctx.beginPath();
        ctx.arc(e.aimX,e.aimY-4,16,0,Math.PI*2);
        ctx.stroke();

    }
    else if(e.move === "charge" || e.move === "lunge" || e.move === "bash"){

        const reach = e.boss ? 281 : e.move === "lunge" ? 139 : 90;
        ctx.beginPath();
        ctx.moveTo(x,floor-5);
        ctx.lineTo(clamp(x+e.face*reach,left,right),floor-5);
        ctx.stroke();

    }
    else if(e.move === "slam" || e.move === "knell"){

        ctx.beginPath();
        ctx.moveTo(x-125,floor-7); ctx.lineTo(x+125,floor-7);
        ctx.stroke();

    }
    else if(e.move === "halo"){

        ctx.beginPath();
        ctx.arc(x,middle(e),90,0,Math.PI*2);
        ctx.stroke();

    }
    ctx.setLineDash([]);
    ctx.translate(x,e.y-18);
    ctx.beginPath();
    ctx.arc(0,0,14,-Math.PI/2,-Math.PI/2+2*Math.PI*clamp(1-e.timer/e.windup,0,1));
    ctx.lineWidth = 3;
    ctx.strokeStyle = e.following ? "#ff8665" : warm;
    ctx.stroke();
    ctx.rotate(-.14+Math.sin(time*16)*.07);
    ctx.beginPath();
    ctx.roundRect(-4.5,-10,9,12,4);
    ctx.roundRect(-4,4,8,6,3);
    ctx.fillStyle = "#ffb17c";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
    ctx.restore();

}


function caption(ctx, text, x, y, colour = cream, size = 16){

    ctx.save();
    ctx.font = "bold " + size + "px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    const width = ctx.measureText(text).width+26;
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.roundRect(x-width/2,y-size-2,width,size+9,10);
    ctx.fill();
    ctx.fillStyle = colour;
    ctx.fillText(text,x,y);
    ctx.restore();

}


function bar(ctx, x, y, w, h, part, fill, back = "#4a3a55"){

    ctx.fillStyle = ink;
    ctx.fillRect(x-2,y-2,w+4,h+4);
    ctx.fillStyle = back;
    ctx.fillRect(x,y,w,h);
    ctx.fillStyle = fill;
    ctx.fillRect(x,y,w*clamp(part,0,1),h);

}


function nut(ctx, x, y, r){

    ctx.beginPath();
    for(let i = 0; i < 6; i++)
        ctx.lineTo(x+Math.cos(i*Math.PI/3)*r,y+Math.sin(i*Math.PI/3)*r);
    ctx.closePath();
    ctx.fillStyle = gold;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x,y,r*.35,0,Math.PI*2);
    ctx.fillStyle = ink;
    ctx.fill();

}


export function createView(canvas, sound){

    const ctx = canvas.getContext("2d");
    const fx = createFx({max:400,font:"Trebuchet MS, sans-serif"});
    let camera = 0, cameraY = 0, roomKey = "", wingKey = "", slot = 0, worry = false;
    let previous = null, lastPacket = 0, banner = null, enteredAt = 0;
    const marks = [], falls = [];
    let previousEnemies = new Map();
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    fx.setShake(reducedMotion.matches ? 0 : .6);
    reducedMotion.addEventListener?.("change",e => fx.setShake(e.matches ? 0 : .6));

    // A guest blends between the last two snapshots it was sent.
    function snapshot(oldState, next){

        previous = oldState?.seed === next.seed && oldState?.arrival === next.arrival ? oldState : null;
        previousEnemies = new Map(previous?.enemies.map(e => [e.id,e]) || []);
        lastPacket = performance.now();

    }

    function effects(events){

        const zoom = ZOOM;
        for(const e of events){

            const {x, y} = e;
            if(e.kind === "clear"){

                banner = e.keeper ? {text:"KEEPER BROKEN", sub:"Its lift is open", life:3.2, total:3.2, size:34, colour:gold} :
                    {text:"ROOM CLEAR", sub:"", life:1.3, total:1.3, size:22, colour:cold};
                sound.play(v => v.tone({type:"triangle",freq:523,to:523,time:.12,gain:.2}).tone({type:"triangle",freq:784,to:784,time:.25,gain:.2,delay:.1}),
                    {key:"az-clear",gap:.5});
                continue;

            }
            if(e.kind === "travel"){

                sound.play(v => v.noise({type:"lowpass",freq:900,to:200,time:.25,gain:.3}),{key:"az-travel",gap:.2});
                continue;

            }
            if(Math.abs(x-camera-W/(2*zoom)) > W*.7/zoom)
                continue;
            combatEffects(fx,sound,e,marks);
            if(e.kind === "counter"){

                fx.ring(x,y,51,{colour:cold,width:2});
                fx.text(x,y-30,"RIPOSTE",{colour:cold,size:14,pop:true});
                sound.play(v => v.tone({freq:390,to:760,time:.14,gain:.18}),{key:"az-ring",gap:.1});

            }
            if(e.kind === "fall"){

                falls.push({kind:e.foe,w:e.w,h:e.h,x:x-e.w/2,y:y-e.h/2,hp:1,hit:.20,elite:e.elite,
                    face:e.facing,hitFace:e.face,direction:e.face,mode:"recover",life:.17});
                fx.shatter(x,y,e.boss ? 22 : 11,cold,{big:e.boss});
                fx.shake(e.boss ? 9 : 3);
                sound.play(v => v.noise({type:"lowpass",freq:2300,to:180,time:.23,gain:.55})
                    .tone({type:"triangle",freq:93,to:34,time:.19,gain:.37}),{key:"az-fall",gap:.055});

            }
            if(e.kind === "dash"){

                fx.ghost(x,y,13,{colour:warm,life:.2,strength:.46});
                fx.burst(x,y+16,{shape:"spark",colour:cold,count:12,speed:130});
                sound.play(v => v.noise({type:"bandpass",freq:800,to:2500,time:.105,gain:.35}),{key:"az-swish",gap:.08});

            }
            if(e.kind === "jump" || e.kind === "airjump"){

                fx.burst(x,y+16,{shape:"spark",colour:cold,count:5,speed:130});
                if(e.kind === "airjump")
                    fx.ring(x,y+18,18,{colour:cold,width:2,life:.2});

            }
            if(e.kind === "hurt"){

                fx.ring(x,y,34,{colour:danger});
                fx.shake(4);
                const shown = e.slot === slot && worry ? e.amount*10 : e.amount;
                fx.text(x,y-34,"-" + shown,{colour:"#ff7a6b",size:14,life:.7});
                sound.play(v => v.tone({freq:90,to:33,time:.24,gain:.29}),{key:"az-thud",gap:.08});

            }
            if(e.kind === "down"){

                fx.shatter(x,y,16,"#ff9f7a",{big:true});
                fx.text(x,y-40,"DOWN",{colour:"#ff9f7a",size:18,pop:true,life:1.2});
                fx.shake(8);

            }
            if(e.kind === "revive" || e.kind === "pump"){

                fx.ring(x,y,60,{colour:cold,width:3,life:.5});
                fx.burst(x,y,{shape:"dot",colour:cold,count:16,speed:120,life:.6,gravity:-150,glow:true});
                sound.play(v => v.tone({freq:440,to:880,time:.3,gain:.18}),{key:"az-revive",gap:.3});

            }

        }

    }

    function draw(s, me, dt, guest){

        slot = me;
        const mine = s.players[me];
        const traits = mine?.heir?.traits || [];
        worry = traits.includes("worry");
        const zoom = traits.includes("far") ? 1 : ZOOM;
        const visibleW = W/zoom, visibleH = H/zoom;
        const target = mine?.hp ? mine : s.players.find(p => p.hp) || s.players[0];
        const key = s.seed+"/"+s.wing+"/"+s.arrival;
        // A vertical dead zone keeps ordinary jumps from dragging the room up and down.
        const top = target.y-visibleH*.28, bottom = target.y+target.h-visibleH*.78;
        const fitX = s.geo.width <= visibleW, fitY = s.geo.height <= visibleH;
        const desired = fitX ? (s.geo.width-visibleW)/2 : clamp(center(target)+target.face*30-visibleW/2,0,s.geo.width-visibleW);
        let desiredY = clamp(cameraY,bottom,top);
        desiredY = fitY ? (s.geo.height-visibleH)/2 : clamp(desiredY,0,s.geo.height-visibleH);
        if(key !== roomKey){

            camera = desired;
            cameraY = fitY ? desiredY : clamp(target.y-visibleH*.5,0,s.geo.height-visibleH);
            roomKey = key;
            enteredAt = performance.now();
            fx.clear();
            marks.length = falls.length = 0;
            const wing = s.seed+"/"+s.wing;
            const keeper = s.enemies.find(e => e.boss);
            if(keeper)
                banner = {text:KEEPERS[s.wing].toUpperCase(), sub:"Keeper of " + WINGS[s.wing].name, life:2.4, total:2.4, size:34, colour:danger};
            if(wing !== wingKey){

                wingKey = wing;
                banner = {text:WINGS[s.wing].name.toUpperCase(), sub:"Wing " + (s.wing+1) + (s.tide ? " · Tide " + s.tide : ""),
                    life:3, total:3, size:34, colour:warm};

            }

        }
        camera += (desired-camera)*(1-Math.exp(-dt*10));
        cameraY += (desiredY-cameraY)*(1-Math.exp(-dt*8));
        const t = s.time;
        const blend = guest && previous ? clamp((performance.now()-lastPacket)/52,0,1) : 1;
        function pose(body, old){

            if(!old || blend === 1 || Math.abs(old.x-body.x) > 110)
                return body;
            const posed = {...body,x:old.x+(body.x-old.x)*blend,y:old.y+(body.y-old.y)*blend};
            if(body.attack && old.attack && !body.stop && body.chain === old.chain && body.style === old.style)
                posed.attack = old.attack+(body.attack-old.attack)*blend;
            return posed;

        }
        fx.update(dt);
        ctx.save();
        if(traits.includes("vertigo")){

            ctx.translate(0,H);
            ctx.scale(1,-1);

        }
        drawBackdrop(ctx,s.wing,camera,t,W,H,s.seed ^ s.room*977,s.nodes[s.room].look);
        const [qx,qy] = fx.offset();
        let kick = 0;
        if(!reducedMotion.matches){

            for(const mark of marks){

                if(!mark.kick) continue;
                const u = 1-mark.life/mark.duration;
                const pulse = mark.face*mark.kick*Math.cos(u*Math.PI*2)*Math.pow(1-u,2);
                if(Math.abs(pulse) > Math.abs(kick)) kick = pulse;

            }

        }
        ctx.translate(qx+kick,qy);
        ctx.scale(zoom,zoom);
        ctx.translate(-Math.round(camera*zoom)/zoom,-Math.round(cameraY*zoom)/zoom);
        if(fitX || fitY){

            ctx.fillStyle = ink;
            ctx.fillRect(-W,-H,s.geo.width+2*W,H);
            ctx.fillRect(-W,s.geo.height,s.geo.width+2*W,H);
            ctx.fillRect(-W,0,W,s.geo.height);
            ctx.fillRect(s.geo.width,0,W,s.geo.height);

        }
        drawTerrain(ctx,s,key);
        for(const vent of s.vents)
            drawVent(ctx,s,vent);
        const barred = s.enemies.some(e => e.boss);
        for(const door of s.geo.doors)
            drawDoor(ctx,s,door,barred);
        drawFixture(ctx,s);
        for(const prop of s.props)
            if(!prop.broken || prop.kind === "chest") drawProp(ctx,prop,t);
        fx.drawUnder(ctx);
        for(const coin of s.coins)
            drawCoin(ctx,coin,t);
        for(const e of s.enemies){

            if(e.x+e.w < camera-85 || e.x > camera+visibleW+85)
                continue;
            const body = pose(e,previousEnemies.get(e.id));
            if(e.elite){

                // Elites glow gold.
                ctx.save();
                ctx.globalAlpha = .28+.1*Math.sin(t*4+e.id);
                ctx.fillStyle = gold;
                ctx.beginPath();
                ctx.ellipse(center(body),middle(body),body.w*.75,body.h*.68,0,0,Math.PI*2);
                ctx.fill();
                ctx.restore();

            }
            drawEnemy(ctx,body,t);
            warning(ctx,body,s,t);
            if(!e.boss && e.hp < e.maxHp && e.mode !== "sleep"){

                ctx.fillStyle = "#182322";
                ctx.fillRect(body.x,body.y-7,e.w,4);
                ctx.fillStyle = e.elite ? gold : warm;
                ctx.fillRect(body.x,body.y-7,e.w*e.hp/e.maxHp,4);

            }

        }
        for(let i = falls.length-1; i >= 0; i--){

            const foe = falls[i], u = 1-foe.life/.17;
            ctx.save();
            ctx.globalAlpha = Math.min(1,foe.life/.13);
            ctx.translate(foe.direction*18*u,-8*u);
            drawEnemy(ctx,foe,t);
            ctx.restore();
            foe.life -= dt;
            if(foe.life <= 0) falls.splice(i,1);

        }
        for(const p of s.players){

            if(!p.hp){

                drawFallen(ctx,p,t);
                continue;

            }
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
            if(s.players.length > 1){

                ctx.font = "bold 10px Trebuchet MS, sans-serif";
                ctx.textAlign = "center";
                ctx.fillStyle = p.slot === me ? warm : cold;
                ctx.fillText(p.slot === me ? "YOU" : p.heir.title,center(body),body.y-10);

            }

        }
        for(const shot of s.shots)
            drawShot(ctx,shot,t);
        fx.draw(ctx);
        for(let i = marks.length-1; i >= 0; i--){

            const mark = marks[i];
            drawContact(ctx,mark);
            mark.life -= dt;
            if(mark.life <= 0) marks.splice(i,1);

        }
        fx.drawText(ctx);
        ctx.restore();
        if(traits.includes("near") && mine?.hp){

            const y = (middle(mine)-cameraY)*zoom;
            vignette(ctx,(center(mine)-camera)*zoom,traits.includes("vertigo") ? H-y : y);

        }
        hud(s,me,mine,dt);
        const fade = 1-(performance.now()-enteredAt)/240;
        if(fade > 0){

            ctx.fillStyle = "rgba(25,30,29," + fade*.78 + ")";
            ctx.fillRect(0,0,W,H);

        }

    }

    // Nearsighted divers see a small circle around themselves.
    function vignette(ctx, x, y){

        const shade = ctx.createRadialGradient(x,y,90,x,y,260);
        shade.addColorStop(0,"rgba(20,16,28,0)");
        shade.addColorStop(1,"rgba(20,16,28,.94)");
        ctx.fillStyle = shade;
        ctx.fillRect(0,0,W,H);

    }

    function hud(s, me, mine, dt){

        if(!mine)
            return;
        const scale = worry ? 10 : 1;
        ctx.save();
        ctx.textBaseline = "alphabetic";
        // The diver: name, class, health and tool pressure.
        ctx.fillStyle = "#302440d9";
        ctx.beginPath();
        ctx.roundRect(10,10,236,s.players.length > 1 ? 86 : 68,10);
        ctx.fill();
        ctx.font = "bold 13px Trebuchet MS, sans-serif";
        ctx.textAlign = "left";
        ctx.fillStyle = warm;
        ctx.fillText(mine.heir.title + " · " + CLASSES[mine.heir.cls].name,20,28);
        bar(ctx,20,35,216,13,mine.hp/mine.maxHp,mine.hp < mine.maxHp*.3 ? danger : "#ff8a64");
        ctx.font = "bold 10px Trebuchet MS, sans-serif";
        ctx.fillStyle = cream;
        ctx.fillText(Math.ceil(mine.hp*scale) + " / " + mine.maxHp*scale,25,45.5);
        const tool = TOOLS[mine.heir.tool];
        const cost = tool.cost*(mine.relics.includes("bellows") ? 2/3 : 1);
        bar(ctx,20,54,216,7,mine.gauge/mine.stats.gauge,mine.gauge >= cost ? "#77ddc5" : "#4f8f88");
        ctx.fillStyle = ink;
        ctx.fillRect(20+216*Math.min(1,cost/mine.stats.gauge)-1,52,2,11);
        ctx.font = "bold 9px Trebuchet MS, sans-serif";
        ctx.fillStyle = mine.gauge >= cost ? "#bdf3e6" : "#8aa9a6";
        ctx.textAlign = "right";
        ctx.fillText(tool.name.toUpperCase() + "  [L]",236,72);
        const partner = s.players.find(p => p.slot !== me);
        if(partner){

            ctx.textAlign = "left";
            ctx.fillStyle = cold;
            ctx.fillText(partner.heir.title,20,86);
            if(partner.hp)
                bar(ctx,100,79,136,6,partner.hp/partner.maxHp,"#ff8a64");
            else{

                ctx.fillStyle = "#ff9f7a";
                ctx.fillText("DOWN · clear the room",100,86);

            }

        }
        // Scrap salvaged this dive, and the relics found.
        ctx.textAlign = "right";
        ctx.font = "bold 22px Trebuchet MS, sans-serif";
        ctx.fillStyle = ink;
        const scrap = String(Math.floor(s.purse));
        ctx.fillText(scrap,W-38,36);
        ctx.fillStyle = gold;
        ctx.fillText(scrap,W-39,35);
        nut(ctx,W-24,27,9);
        mine.relics.forEach((relic,i) => {

            const x = W-24-i*24, y = 56;
            ctx.beginPath();
            ctx.arc(x,y,10,0,Math.PI*2);
            ctx.fillStyle = "#4f3e5d";
            ctx.fill();
            ctx.strokeStyle = warm;
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.font = "bold 10px Trebuchet MS, sans-serif";
            ctx.textAlign = "center";
            ctx.fillStyle = warm;
            ctx.fillText(RELICS[relic][0][0],x,y+3.5);

        });
        drawAtlas(ctx,s,W/2-65,8,130,60,true);
        const node = s.nodes[s.room];
        caption(ctx,(PLACES[node.kind] || s.geo.name) + " · " + WINGS[s.wing].name,W/2,84,cream,11);
        const keeper = s.enemies.find(e => e.boss);
        if(keeper){

            caption(ctx,KEEPERS[s.wing],W/2,H-36,cream,15);
            bar(ctx,W/2-180,H-24,360,8,keeper.hp/keeper.maxHp,keeper.enraged ? danger : "#e4e1d4","#302722");
            bar(ctx,W/2-180,H-12,360,4,keeper.mode === "stun" ? 1 : keeper.poise/POISE,keeper.mode === "stun" ? gold : "#77ddc5","#302722");

        }
        const prompt = promptFor(s,mine);
        if(prompt)
            caption(ctx,prompt,W/2,keeper ? H-66 : H-20,cream,14);
        if(banner){

            banner.life -= dt;
            ctx.globalAlpha = clamp(Math.min(banner.life,banner.total-banner.life)*4,0,1);
            ctx.font = "900 " + banner.size + "px Trebuchet MS, sans-serif";
            ctx.textAlign = "center";
            ctx.fillStyle = ink;
            ctx.fillText(banner.text,W/2+2,H*.34+2);
            ctx.fillStyle = banner.colour;
            ctx.fillText(banner.text,W/2,H*.34);
            if(banner.sub){

                ctx.font = "bold 15px Trebuchet MS, sans-serif";
                ctx.fillStyle = cream;
                ctx.fillText(banner.sub,W/2,H*.34+26);

            }
            ctx.globalAlpha = 1;
            if(banner.life <= 0)
                banner = null;

        }
        ctx.restore();

    }

    // A word on what can be done here, and a few hints early in the first wing.
    function promptFor(s, p){

        if(!p.hp)
            return s.players.some(q => q.hp) ? "Fallen · you get back up when the room is clear" : "";
        const near = nearby(s,p);
        const busy = s.enemies.some(e => e.hp > 0);
        if(near?.hatch)
            return "E · " + (near.hatch.dir === "north" ? "Climb up" : "Climb down");
        if(near?.fixture){

            if(near.used) return "Used";
            return busy ? "Clear the room first" : "E · " + ACTIONS[near.fixture.kind];

        }
        const since = s.time-s.enteredAt;
        if(s.wing === 0 && s.nodes[s.room].kind === "entry" && since < 16){

            if(!s.kills)
                return "Strike when the hook flashes gold to clash · K dashes through it";
            return "Down + Strike in the air to vault off foes";

        }
        if(s.enemies.some(e => e.boss) && since < 5)
            return "Heavy blows and clashes fill its stagger bar";
        return "";

    }

    return {draw, effects, snapshot};

}
