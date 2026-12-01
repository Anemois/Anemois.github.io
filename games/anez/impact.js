// The blade trail follows the tool's pose. Impact marks stay at the contact point as a foe recoils.
import {WEAPONS} from "./world.js";

const orange = "#ff8241", pale = "#fff0bc", teal = "#70eed9";


export function ribbon(ctx,p){

    if(!p.attack)
        return;
    const weapon = WEAPONS[p.weapon];
    const progress = Math.max(0,Math.min(1,1-p.attack/weapon.window));
    if(progress < .08)
        return;
    const finish = p.style === "finish", vault = p.style === "vault";
    const smooth = u => u*u*(3-2*u);
    const angle = u => finish ? -2.48+3.62*smooth(u) :
        p.chain === 2 ? 1.27-2.8*smooth(u) : -1.74+2.89*smooth(u);
    const r = weapon.reach+(finish ? 10 : 0);
    ctx.save();
    ctx.translate(p.x+p.w/2,p.y+p.h*.52);
    ctx.scale(p.swingFace,1);
    ctx.globalAlpha = Math.min(1,(1-progress)*5);
    if(vault || p.weapon === "pike" && !finish){

        if(vault) ctx.rotate(Math.PI*.5);
        const tip = vault ? 73 : r;
        ctx.fillStyle = vault ? teal : orange;
        ctx.beginPath();
        ctx.moveTo(8,-9);
        ctx.lineTo(tip+8,-1);
        ctx.lineTo(20,5);
        ctx.lineTo(tip*.50,0);
        ctx.fill();
        ctx.fillStyle = pale;
        ctx.fillRect(tip*.5,-2,tip*.5,2);

    }
    else{

        // A tapered ribbon has a distinct leading edge even when the game is card-sized.
        const a = angle(Math.max(0,progress-.43)), b = angle(progress);
        for(const [radius,thickness,color] of [[r,finish ? 18 : 11,orange],[r+2,4,pale]]){

            ctx.beginPath();
            for(let i = 0; i <= 12; i++){

                const u = i/12, phi = a+(b-a)*u;
                ctx.lineTo(8+Math.cos(phi)*radius,Math.sin(phi)*radius*.85);

            }
            for(let i = 12; i >= 0; i--){

                const u = i/12, phi = a+(b-a)*u, inner = radius-thickness*u;
                ctx.lineTo(8+Math.cos(phi)*inner,Math.sin(phi)*inner*.85);

            }
            ctx.closePath();
            ctx.fillStyle = color;
            ctx.fill();

        }

    }
    ctx.restore();

}


export function drawContact(ctx,mark){

    const {x,y,face,life,heavy} = mark;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale((face || 1)*(heavy ? 1.25 : 1),heavy ? 1.25 : 1);
    ctx.rotate(-.29);
    const f = Math.min(1,life/.08);
    ctx.globalAlpha = f;
    ctx.scale(.8+f*.24,.75+f*.25);
    ctx.fillStyle = mark.color;
    ctx.beginPath();
    ctx.moveTo(-33,2); ctx.lineTo(-7,-3); ctx.lineTo(-14,-19); ctx.lineTo(1,-6);
    ctx.lineTo(12,-31); ctx.lineTo(9,-6); ctx.lineTo(39,-12); ctx.lineTo(11,1);
    ctx.lineTo(25,11); ctx.lineTo(5,6); ctx.lineTo(3,22); ctx.lineTo(-4,6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffe1";
    ctx.fillRect(-7,-4,18,7);
    ctx.restore();

}


export function combatEffects(fx,sound,e,marks){

    const {x,y,kind,style,face} = e;
    const weight = ["finish","cleave","vault","blast","return","counter"].includes(style);
    if(kind === "swing"){

        const slow = e.weapon === "cleaver" || style === "finish";
        sound.play(v => v.noise({freq:slow ? 1050 : 1850,to:340,time:slow ? .17 : .095,gain:.55})
            .tone({type:"triangle",freq:slow ? 186 : 290,to:56,time:.095,gain:.15}),{key:"az-cut",gap:.035});
        return;

    }
    if(kind === "hit"){

        const color = style === "return" || style === "vault" ? teal : orange;
        marks.push({x,y,face,life:weight ? .16 : .115,color,heavy:weight});
        fx.impact(x,y,face > 0 ? 0 : Math.PI,{colour:pale,big:true,count:weight ? 13 : 7,speed:305});
        fx.burst(x,y,{shape:"shard",colour:color,count:weight ? 10 : 6,angle:face > 0 ? -.32 : Math.PI+.32,
            spread:1.55,speed:340,size:4.4,life:.34,gravity:360});
        fx.shake(weight ? 5 : 2.4);
        if(style === "tip")
            fx.text(x,y-24,"TIP",{colour:pale,size:15,life:.48});
        sound.play(v => v.noise({freq:2600,to:520,time:.064,gain:.67})
            .tone({type:"triangle",freq:weight ? 144 : 198,to:38,time:weight ? .18 : .11,gain:.65})
            .tone({type:"square",freq:weight ? 410 : 690,to:195,time:.038,gain:.10}),{key:"az-contact",gap:.032});

    }
    if(kind === "blast" || kind === "shock"){

        fx.explosion(x,y,kind === "blast" ? 76 : 58,{colour:kind === "blast" ? orange : teal,scorch:false});
        fx.shake(6);
        sound.play(v => v.noise({type:"lowpass",freq:1550,to:95,time:.24,gain:.82})
            .tone({freq:120,to:30,time:.29,gain:.7}),{key:"az-boom",gap:.08});

    }
    if(kind === "vault" || kind === "return"){

        fx.ring(x,y,kind === "vault" ? 49 : 28,{colour:teal,width:4,life:.22});
        fx.burst(x,y,{colour:pale,shape:"spark",angle:kind === "vault" ? Math.PI/2 : 0,
            spread:2.3,count:14,speed:280,life:.26});
        fx.text(x,y-31,kind === "vault" ? "VAULT" : "RETURN",{colour:teal,size:16,life:.49,pop:true});
        sound.play(v => v.tone({type:"triangle",freq:360,to:820,time:.12,gain:.53})
            .tone({freq:1010,to:1240,time:.16,gain:.14,delay:.045}),{key:"az-ricochet",gap:.05});

    }
    if(kind === "warning")
        sound.play(v => v.tone({type:"triangle",freq:e.boss ? 175 : 310,to:e.boss ? 255 : 435,time:.13,gain:.18}),{key:"az-tell",gap:.14});

}
