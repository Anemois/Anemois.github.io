// The blade trail follows the tool's pose. Impact marks stay at the contact point as a foe recoils.
import {bladeAngle, WEAPONS} from "./world.js";

const orange = "#ff8958", pale = "#fff1c7", teal = "#77ddc5", danger = "#d34450", brass = "#f6b96f";


export function ribbon(ctx,p){

    if(!p.attack)
        return;
    const weapon = WEAPONS[p.weapon];
    const progress = Math.max(0,Math.min(1,1-p.attack/weapon.window));
    if(progress < .08)
        return;
    const finish = p.style === "finish", vault = p.style === "vault";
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
        const a = bladeAngle(p,Math.max(0,progress-.43)), b = bladeAngle(p,progress);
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
    const size = mark.armored ? .45 : heavy ? 1.16 : .86;
    ctx.scale((face || 1)*size,size);
    if(mark.clash || mark.cut){

        const age = 1-life/mark.duration;
        ctx.globalAlpha = Math.min(1,(1-age)*2.4);
        // A dark keyline keeps the blade crossing readable on pale walls.
        for(const tilt of (mark.clash ? [-.91,.65] : [-.36])){

            ctx.save();
            ctx.rotate(tilt);
            const length = (mark.clash ? 47 : 65)*(1+.45*age);
            const thickness = (mark.clash ? 6 : 9)*(1-age);
            ctx.beginPath();
            ctx.moveTo(-length*.65,0);
            ctx.lineTo(-5,-thickness);
            ctx.lineTo(length,-2);
            ctx.lineTo(9,thickness*.62);
            ctx.closePath();
            ctx.strokeStyle = "#3c243f";
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.fillStyle = mark.clash ? "#ffe184" : mark.color;
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(-length*.55,0);
            ctx.lineTo(1,-thickness*.56);
            ctx.lineTo(length*.91,-2);
            ctx.lineTo(0,thickness*.26);
            ctx.fillStyle = "#fffaf0";
            ctx.fill();
            ctx.restore();

        }
        ctx.restore();
        return;

    }
    ctx.rotate(-.29);
    const f = Math.min(1,life/.08);
    ctx.globalAlpha = f;
    ctx.scale(.8+f*.24,.75+f*.25);
    ctx.fillStyle = mark.color;
    ctx.beginPath();
    ctx.moveTo(-33,2); ctx.lineTo(-7,-3); ctx.lineTo(-14,-19); ctx.lineTo(1,-6);
    ctx.lineTo(12,-31); ctx.lineTo(9,-6); ctx.lineTo(39,-12); ctx.lineTo(11,1);
    ctx.lineTo(25,11); ctx.lineTo(5,6); ctx.lineTo(3,22); ctx.lineTo(-4,6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#302440";
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.fillStyle = "#fff8d8";
    ctx.beginPath();
    ctx.moveTo(-12,1); ctx.lineTo(-1,-3); ctx.lineTo(4,-10); ctx.lineTo(3,-2);
    ctx.lineTo(17,-5); ctx.lineTo(7,2); ctx.lineTo(9,6); ctx.lineTo(0,4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

}


// What each sim event looks and sounds like. Returns nothing; the view keeps the marks.
export function combatEffects(fx,sound,e,marks){

    const {x,y,kind,style,face} = e;
    const weight = e.punish || e.killed || ["finish","cleave","vault","blast","return","counter","steam","wrench"].includes(style);
    const play = (make, key, gap = .04) => sound.play(make,{key:"az-" + key,gap});
    switch(kind){

        case "swing":{

            const slow = e.weapon === "cleaver" || style === "finish";
            play(v => v.noise({freq:slow ? 1050 : 1850,to:340,time:slow ? .17 : .095,gain:.55})
                .tone({type:"triangle",freq:slow ? 186 : 290,to:56,time:.095,gain:.15}),"cut",.035);
            break;

        }
        case "clash":
            marks.push({x,y,face,clash:true,heavy:true,life:.20,duration:.20,kick:6});
            fx.ring(x,y,46,{colour:"#ffe480",from:.22,width:3,life:.21});
            for(const dir of [-1,1])
                fx.burst(x,y,{shape:"spark",colour:pale,count:7,angle:-Math.PI/2+dir*.96,spread:.52,speed:360,life:.27});
            fx.text(x,y-29,"CLASH",{colour:pale,size:15,life:.42,pop:true});
            play(v => v.noise({type:"highpass",freq:2900,to:850,time:.043,gain:.62})
                .tone({type:"triangle",freq:1260,to:1075,time:.22,gain:.37})
                .tone({freq:1910,to:1700,time:.16,gain:.17,delay:.012})
                .tone({freq:130,to:53,time:.10,gain:.48}),"clash");
            break;
        case "block":
            marks.push({x,y,face,life:.09,color:"#b9c5d7",armored:true});
            fx.impact(x,y,face > 0 ? Math.PI : 0,{colour:"#d6e3d4",count:4,speed:180});
            fx.text(x,y-26,"BLOCKED",{colour:"#d6e3d4",size:11,life:.4});
            play(v => v.noise({type:"highpass",freq:3900,to:1500,time:.04,gain:.42})
                .tone({type:"square",freq:620,to:480,time:.06,gain:.12}),"chip");
            break;
        case "hit":
            hit(fx,e,marks,weight);
            if(["burn","barbs"].includes(style))
                break;
            play(v => v.noise({freq:weight ? 3050 : 2400,to:420,time:weight ? .092 : .052,gain:.71})
                .tone({type:"triangle",freq:weight ? 154 : 205,to:42,time:weight ? .21 : .105,gain:.72})
                .tone({type:"square",freq:weight ? 430 : 690,to:195,time:.038,gain:.13})
                .tone({type:"sine",freq:e.crit ? 1300 : e.punish ? 670 : 118,to:e.crit ? 1700 : e.punish ? 1000 : 65,time:.09,
                    gain:e.crit ? .2 : weight ? .24 : .09,delay:.025}),"contact",.032);
            break;
        case "shock":
        case "boom":
            fx.explosion(x,y,kind === "boom" ? 70 : 58,{colour:kind === "boom" ? orange : teal,scorch:kind === "boom"});
            fx.shake(6);
            play(v => v.noise({type:"lowpass",freq:1550,to:95,time:.24,gain:.82}).tone({freq:120,to:30,time:.29,gain:.7}),"boom",.08);
            break;
        case "flare":
            fx.explosion(x,y,60,{colour:"#ff7754",scorch:true});
            fx.shake(3);
            play(v => v.noise({type:"lowpass",freq:2600,to:300,time:.3,gain:.6}).tone({freq:200,to:60,time:.2,gain:.4}),"flare",.08);
            break;
        case "vault":
        case "return":
            fx.ring(x,y,kind === "vault" ? 49 : 28,{colour:teal,width:4,life:.22});
            fx.burst(x,y,{colour:pale,shape:"spark",angle:kind === "vault" ? Math.PI/2 : 0,spread:2.3,count:14,speed:280,life:.26});
            fx.text(x,y-31,kind === "vault" ? "VAULT" : "RETURN",{colour:teal,size:16,life:.49,pop:true});
            play(v => v.tone({type:"triangle",freq:360,to:820,time:.12,gain:.53})
                .tone({freq:1010,to:1240,time:.16,gain:.14,delay:.045}),"ricochet",.05);
            break;
        case "break":
            fx.ring(x,y,89,{colour:teal,width:5,life:.42});
            fx.shatter(x,y,17,pale,{splat:false});
            fx.text(x,y-45,e.boss ? "STAGGERED" : "GUARD BROKEN",{colour:teal,size:e.boss ? 23 : 15,pop:true});
            fx.shake(7);
            play(v => v.tone({type:"triangle",freq:840,to:345,time:.21,gain:.48})
                .tone({type:"square",freq:245,to:72,time:.12,gain:.14,delay:.034}),"break",.15);
            break;
        case "vent":
            fx.burst(x,y,{shape:"spark",colour:orange,count:12,angle:-Math.PI/2,spread:.48,speed:325,life:.45});
            play(v => v.noise({type:"highpass",freq:1250,to:4200,time:.28,gain:.45}),"vent",.16);
            break;
        case "warning":
            play(v => v.tone({type:"triangle",freq:e.boss ? 175 : 310,to:e.following ? 580 : e.boss ? 255 : 435,time:.13,gain:.23}),"tell",.14);
            break;
        case "volley":
        case "lob":
            fx.burst(x,y,{shape:"spark",colour:orange,count:5,speed:120,life:.25});
            play(v => v.noise({type:"bandpass",freq:900,to:300,time:.12,gain:.35}).tone({freq:260,to:140,time:.1,gain:.15}),"puff",.06);
            break;
        case "hop":
            play(v => v.tone({type:"sine",freq:180,to:420,time:.12,gain:.2}),"hop",.08);
            break;
        case "land":
            fx.burst(x,y,{shape:"smoke",colour:"#e9dccb",count:e.heavy ? 8 : 4,angle:-Math.PI/2,spread:2.6,speed:90,life:.4});
            if(e.heavy || e.slot === undefined)
                play(v => v.tone({type:"sine",freq:120,to:50,time:.12,gain:.25}),"land",.06);
            break;
        case "slam":
        case "impact":
            fx.ring(x,y,kind === "slam" ? 81 : 40,{colour:danger});
            fx.burst(x,y,{shape:"smoke",colour:"#e9dccb",count:8,angle:-Math.PI/2,spread:2.2,speed:150,life:.45});
            fx.shake(kind === "slam" ? 6 : 3);
            play(v => v.tone({freq:90,to:33,time:.24,gain:.29}),"thud",.08);
            break;
        case "strike":
            if(e.move === "volley" || e.move === "halo")
                play(v => v.noise({type:"bandpass",freq:1500,to:500,time:.2,gain:.4}),"volley",.1);
            break;
        case "enrage":
            fx.ring(x,y,104,{colour:danger,width:3,life:.58});
            fx.text(x,y-70,"ENRAGED",{colour:danger,size:18,pop:true,life:.9});
            fx.shake(5);
            play(v => v.tone({freq:68,to:113,time:.55,gain:.2}),"enrage",.2);
            break;
        case "brood":
        case "mimic":
            fx.ring(x,y,60,{colour:"#ff7a8a",width:3});
            fx.text(x,y-34,kind === "mimic" ? "MIMIC!" : "BROOD",{colour:"#ff9aa6",size:15,pop:true});
            play(v => v.tone({type:"sawtooth",freq:140,to:420,time:.18,gain:.18}).noise({freq:600,to:2000,time:.15,gain:.2}),"roar",.2);
            break;
        case "crate":
            fx.shatter(x,y,10,"#c98b5a",{splat:false});
            play(v => v.noise({type:"bandpass",freq:700,to:250,time:.14,gain:.6}).tone({type:"triangle",freq:150,to:70,time:.1,gain:.3}),"crate",.05);
            break;
        case "drum":
            fx.ring(x,y,26,{colour:brass,width:3,life:.2});
            play(v => v.tone({type:"triangle",freq:220,to:205,time:.35,gain:.35}).tone({freq:660,to:640,time:.2,gain:.08}),"drum",.06);
            break;
        case "chest":
            fx.burst(x,y-8,{shape:"spark",colour:e.tier === "gold" ? "#ffd36b" : pale,count:e.tier === "gold" ? 26 : 14,angle:-Math.PI/2,spread:1.6,speed:260,life:.6,glow:true});
            fx.ring(x,y,e.tier === "gold" ? 70 : 40,{colour:"#ffd36b",width:3});
            play(v => v.tone({type:"triangle",freq:660,to:660,time:.09,gain:.25}).tone({type:"triangle",freq:880,to:880,time:.09,gain:.25,delay:.08})
                .tone({type:"triangle",freq:1320,to:1320,time:.18,gain:.25,delay:.16}),"chest",.2);
            break;
        case "sealed":
            fx.text(x,y-30,"CLEAR THE ROOM FIRST",{colour:"#ffcfb2",size:11,life:.7});
            play(v => v.noise({type:"highpass",freq:2500,to:1800,time:.05,gain:.3}).tone({type:"square",freq:300,to:280,time:.05,gain:.08,delay:.06}),"sealed",.3);
            break;
        case "scrap":
            fx.text(x,y-16,Math.max(1,Math.round(e.amount)),{colour:"#ffd36b",size:11,key:"scrap" + e.slot,life:.6,rise:26});
            play(v => v.tone({type:"triangle",freq:1400+Math.random()*300,to:1900,time:.05,gain:.07}),"scrap",.03);
            break;
        case "heal":
            fx.text(x,y-34,"+" + e.amount,{colour:"#8ff0b8",size:13,life:.8});
            fx.burst(x,y,{shape:"dot",colour:"#8ff0b8",count:8,speed:70,life:.5,gravity:-120,glow:true});
            play(v => v.tone({freq:520,to:780,time:.18,gain:.14}),"heal",.15);
            break;
        case "air":
            fx.ring(x,y,22,{colour:"#bdf3e6",width:2});
            play(v => v.tone({type:"sine",freq:900,to:1500,time:.08,gain:.12}),"air",.08);
            break;
        case "throw":
            play(v => v.noise({type:"bandpass",freq:1200,to:2400,time:.1,gain:.35}).tone({type:"triangle",freq:300,to:500,time:.08,gain:.12}),"throw",.05);
            break;
        case "empty":
            fx.text(x,y-40,"NO PRESSURE",{colour:"#b7a8c2",size:10,life:.5});
            play(v => v.tone({type:"square",freq:160,to:120,time:.06,gain:.08}),"empty",.4);
            break;
        case "fizzle":
            fx.burst(x,y,{shape:"spark",colour:e.shot === "ember" ? orange : pale,count:4,speed:90,life:.2});
            break;
        case "steam":
            fx.ring(x,y,150,{colour:"#e8f4f0",width:6,life:.35,fill:.15});
            fx.burst(x,y,{shape:"smoke",colour:"#f2f6f2",count:22,speed:330,life:.6});
            fx.shake(4);
            play(v => v.noise({type:"highpass",freq:900,to:3200,time:.4,gain:.6}),"steam",.1);
            break;
        case "spare":
            fx.ring(x,y,70,{colour:teal,width:4,life:.6});
            fx.text(x,y-50,"SPARE TANK",{colour:teal,size:16,pop:true,life:1});
            break;

    }

}


// The diver's cuts show their damage: gold and bigger for a crit, teal for a punish.
function hit(fx, e, marks, weight){

    const {x,y,face,style} = e;
    const soft = style === "burn" || style === "barbs";
    const colour = e.crit ? "#ffd36b" : e.punish ? teal : soft ? "#ffb27a" : pale;
    fx.text(x,y-20,e.amount,{colour,size:e.crit ? 17 : soft ? 9 : 12,pop:e.crit,life:e.crit ? .8 : .6,key:soft ? "burn" + Math.round(x/60) : null});
    if(soft)
        return;
    const color = style === "return" || style === "vault" ? teal : orange;
    const cut = e.punish || e.killed || style === "cleave" || style === "finish";
    const life = cut ? .17 : .115;
    marks.push({x,y,face,life,duration:life,color:e.punish ? teal : color,heavy:weight,cut,kick:weight ? 6 : 2});
    fx.impact(x,y,face > 0 ? 0 : Math.PI,{colour:pale,big:true,count:weight ? 7 : 4,speed:305});
    fx.burst(x,y,{shape:"shard",colour:color,count:weight ? 5 : 3,angle:face > 0 ? -.32 : Math.PI+.32,
        spread:1.55,speed:340,size:4.4,life:.34,gravity:360});
    fx.shake(e.crit ? 4.5 : weight ? 3.5 : 1.6);
    if(style === "tip")
        fx.text(x,y-38,"TIP",{colour:pale,size:13,life:.48});

}
