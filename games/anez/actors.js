// Animation cels use a small set of flat paints and a continuous ink contour.
import {bladeAngle, WEAPONS} from "./world.js";

const INK = "#302440";
const CREAM = "#fff1ca";
const WHITE = "#fff9e9";
const SCARF = "#ff7848";
// Each class wears its own streamer.
const STREAMERS = {rigger:SCARF, breaker:"#d9534f", salvager:"#f2c14e", welder:"#5fc7b0", scout:"#7889e4"};
const SEA = "#60c9be";
const DEEP = "#366a76";
const COPPER = "#e59a64";
const GOLD = "#ffcf8c";
const PLUM = "#685370";
const paths = new Map();


function cel(ctx, data, fill, stroke = INK, width = 1.55){

    let shape = paths.get(data);
    if(!shape){

        shape = new Path2D(data);
        paths.set(data,shape);

    }
    if(fill){

        ctx.fillStyle = fill;
        ctx.fill(shape);

    }
    if(stroke){

        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.stroke(shape);

    }

}


function oval(ctx,x,y,rx,ry,fill,stroke = null,width = 1.45){

    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    if(fill){

        ctx.fillStyle = fill;
        ctx.fill();

    }
    if(stroke){

        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.stroke();

    }

}


function hose(ctx,sx,sy,cx,cy,ex,ey,width,fill){

    ctx.beginPath();
    ctx.moveTo(sx,sy);
    ctx.quadraticCurveTo(cx,cy,ex,ey);
    ctx.lineWidth = width+2.4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = width;
    ctx.strokeStyle = fill;
    ctx.stroke();

}


function eye(ctx,x,y,rx,ry,lookX,lookY,blink = false){

    if(blink){

        ctx.beginPath();
        ctx.moveTo(x-rx,y);
        ctx.quadraticCurveTo(x,y+2.3,x+rx,y-.3);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        ctx.stroke();
        return;

    }
    oval(ctx,x,y,rx,ry,WHITE,INK,.8);
    const px = x+lookX*rx*.36, py = y+lookY*ry*.30;
    oval(ctx,px,py,rx*.48,ry*.63,INK);
    oval(ctx,px-rx*.13,py-ry*.29,rx*.18,ry*.19,WHITE);

}


function shoe(ctx,x,y,angle,paint){

    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    cel(ctx,"M-3 -6Q-3 -8 1 -8Q4 -8 3 -5L3 -3Q7 -4 8 -1Q9 2 5 3L-2 3Q-5 3 -5 0Q-5 -2 -3 -3Z",paint);
    cel(ctx,"M-4 0Q1 2 8 0Q8 3 4.5 3H-2Q-4.5 3 -4 0Z",PLUM,null);
    ctx.restore();

}


function mitten(ctx,x,y,size,paint){

    ctx.save();
    ctx.translate(x,y);
    ctx.scale(size,size);
    cel(ctx,"M-3.4 -1.8C-3.1 -4.6 -.3 -4.2 .6 -2.9C4.5 -4.9 7.3 -1.4 5.7 1.7C4.4 4.5 .1 4.7 -2.5 2.9C-4.6 1.6 -5 .1 -3.4 -1.8Z",paint);
    ctx.restore();

}


function tool(ctx,kind,x,y,angle,length){

    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    // The extreme tip is at (60,0) in every drawing, exactly on the combat ray.
    ctx.scale(length/60,1);
    if(kind === "pike"){

        cel(ctx,"M-9 -2Q-12 -2 -12 0Q-12 2 -9 2L37 1.6Q40 4.1 44 2.8Q50 2.6 60 0Q49 -4.3 42 -4Q39 -4 36 -1.8Z","#89a9a6",INK,1.7);
        cel(ctx,"M39 0Q45 -2.6 59.6 0Q49 2.2 42 2.5Z",CREAM,null);
        cel(ctx,"M28 -1.8L32 -1.8L30 1.8H26Z",SCARF,null);

    } else if(kind === "cleaver"){

        cel(ctx,"M-6 -2.1H6L8 -5Q13 -8 20 -6.9L31 -6.7Q36 -8.8 39 -10Q49 -11.5 56 -8Q60 -6 60 0Q55 7 42 9Q25 10.5 13 7Q9 6 7 3L5 2H-6Q-8 0 -6 -2.1Z","#70929a",INK,2);
        cel(ctx,"M10 3.4Q25 7.8 42 6.1Q54 5.1 59.8 0Q57 5.8 47 8.2Q28 12.2 13 7Q11 6.2 10 3.4Z",CREAM,null);
        oval(ctx,48,-5.7,2.2,1.65,INK);

    } else {

        cel(ctx,"M-6 -2H7L11 -4.5Q21 -2 36 -3.5Q51 -4.4 57 -7Q60 -6 60 0Q45 9.2 19 7.5Q12 7 8 3H-6Q-9 .2 -6 -2Z","#83a8a6",INK,2);
        cel(ctx,"M10 2.5Q31 8 50 1.9Q57 .1 59.7 -3.5L60 0Q46 9.1 20 7.4Q13.5 7.1 10 2.5Z",CREAM,null);

    }
    if(kind !== "pike") cel(ctx,"M5 -5Q9 -6.4 10 -3Q7 1.6 10 5Q9.5 7.2 6.5 6.7Q3.5 1.5 5 -5Z",GOLD,INK,1.3);
    ctx.restore();

}


function diverHead(ctx,speed,attack,air,dash,hit,t){

    // One generous glass window keeps both eyes legible on the small game card.
    cel(ctx,"M-13 -29C-13 -37.6 -8 -44 1 -44.4C10.7 -45 16 -39 16 -31C16 -24.8 11.5 -20.2 1.5 -20.1C-7 -19.8 -13 -22.4 -13 -29Z",COPPER,INK,1.95);
    cel(ctx,"M-11.2 -31.6Q-11.5 -42.9 -.2 -43.2Q5.6 -43.5 9.2 -40.6Q2 -41.3 -2 -37.8Q-6 -33.7 -11.2 -31.6Z",GOLD,null);
    cel(ctx,"M-10.5 -25.5Q1 -20.6 13 -27.5Q11.6 -21.9 1.9 -21Q-6 -20.4 -10.5 -25.5Z","#b86e57",null);
    cel(ctx,"M-7.6 -33.6C-6.7 -37 -.5 -38.4 6.7 -38C12.3 -37.7 15.5 -35.2 15.2 -31C14.7 -26.3 10.7 -23.5 4 -23.6C-3.5 -23.3 -8.8 -26.6 -7.6 -33.6Z","#81dcd1",INK,1.8);
    cel(ctx,"M-6.6 -32.6Q-5.7 -37 5.5 -36.9Q12 -37 13.8 -33.8Q2 -35.5 -6.4 -30.7Z","#b8eee0",null);
    cel(ctx,"M-6.3 -28.1Q1 -23.6 12.9 -28.1Q10.4 -24.3 4 -24.3Q-2 -24.2 -6.3 -28.1Z","#44a9ac",null);
    const blink = !attack && !dash && !air && (t%4.1) > 3.96;
    const glance = attack || dash ? .95 : .52+.25*Math.sin(t*1.4);
    const gazeY = air ? -.48 : .14;
    eye(ctx,-.9,-30.8,3.35,hit ? 2.6 : 4,glance,gazeY,blink);
    eye(ctx,7.1,-31.4,3.05,hit ? 2.55 : 3.85,glance,gazeY,blink);
    if(attack || dash){

        cel(ctx,"M-4.2 -34.5Q-1.5 -35 .7 -33.2M5 -33.7Q7 -35.8 9.8 -35.7",null,INK,1.35);

    } else if(air){

        cel(ctx,"M-4.4 -35Q-2.9 -36.5 -.9 -36M6.5 -36.1Q8 -37 9.7 -36.4",null,INK,1);

    }
    if(speed < .12 && !attack && !air) cel(ctx,"M2.3 -26.2Q4.2 -24.9 5.7 -26.8",null,INK,.9);
    oval(ctx,-10,-29.1,3.4,4.1,COPPER,INK,1.4);
    cel(ctx,"M-11 -30.8Q-8.7 -32.6 -8.3 -29.5",null,GOLD,1.2);

}


function diverBody(ctx,p,t,progress,handX,handY){

    const speed = Math.min(1,Math.abs(p.vx || 0)/200);
    const air = p.grounded === false;
    const dash = p.dash > 0, attack = p.attack > 0;
    const vault = attack && p.style === "vault";
    const swing = Math.sin(progress*Math.PI);
    const gait = Math.sin(t*17)*speed;
    const wind = attack ? Math.cos(progress*Math.PI)*.095 : 0;
    const tilt = dash ? -.27 : vault ? .08 : (air ? -.075 : -.045*speed)+wind;
    const squash = dash ? .80 : vault ? .91 : attack ? 1-.05*swing : 1;
    const bob = air ? -1.3 : -Math.abs(gait)*1.2;
    let back = gait*.65, front = -gait*.65;
    if(air || dash){

        back = vault ? .84 : .95;
        front = vault ? -.62 : -.45;

    }
    if(attack && !air){ back += .12*swing; front -= .18*swing; }
    const scarf = STREAMERS[p.heir?.cls] || SCARF;
    ctx.save();
    ctx.transform(1,0,tilt,squash,0,bob);
    shoe(ctx,-5.9,-3.2,back,"#b76c53");
    shoe(ctx,4,-3.6,front,COPPER);
    // A little pressure tank helps distinguish the diver without interrupting the face.
    cel(ctx,"M-9.5 -24Q-15 -26 -15.9 -21.8L-15 -13C-14.5 -9.5 -9 -9.1 -7.8 -12.2L-6.3 -20Z",DEEP,INK,1.7);
    cel(ctx,"M-12 -23Q-14.3 -23 -14.2 -20L-13.6 -17.5",null,SEA,1.4);
    cel(ctx,"M-7 -24Q0 -27 6.1 -22.3Q10.8 -17.6 8.2 -10.5L10.2 -7.7Q7.3 -4.3 1.8 -6.4L-.8 -8.4Q-4.4 -4.8 -8.6 -6.8L-12.5 -6Q-9.5 -12.8 -10.1 -17.4Q-10.3 -21 -7 -24Z",CREAM,INK,1.7);
    cel(ctx,"M-7.7 -19.8Q-8.9 -12.3 -10.4 -8.4Q-6.5 -9.5 -5.4 -8.3Q-3.4 -10.5 -3.1 -15.7Z","#cbac91",null);
    cel(ctx,"M-.6 -22.6L4.7 -22.5L4.9 -17.7Q4.5 -14.1 1.2 -14.6L-1.4 -16.7Z",DEEP,INK,1);
    // The streamer's free end snaps behind a dash and lags behind each stride.
    ctx.save();
    ctx.translate(-5.9,-22.5);
    ctx.rotate((dash ? .17 : speed*.10)-.075*Math.sin(t*6.8));
    ctx.scale(1+(dash ? .32 : .1*speed),1);
    cel(ctx,"M1 -2C-5.8 -5.3 -9.4 -.4 -15.2 -2.4Q-19 -4 -22 -7.5Q-23 -3.3 -19.1 .6L-23.5 .2C-21.2 4.4 -15 7.2 -8.6 4.2Q-2.7 1.8 1.9 2Z",scarf,INK,1.5);
    ctx.restore();
    diverHead(ctx,speed,attack,air,dash,p.hurt > .6,t);
    cel(ctx,"M-9 -23.4Q-.8 -20.8 7 -23.7Q9 -23.5 8 -21.1Q1 -16.9 -7.8 -20.2Q-10.5 -21.2 -9 -23.4Z",scarf,INK,1.35);
    ctx.restore();
    const elbow = dash ? -5 : attack ? 2+swing*5 : -2;
    hose(ctx,3+tilt*(-19),-18*squash+bob,elbow,-10*squash+bob,handX,handY,3.7,DEEP);

}


export function drawHero(ctx,p,time = 0){

    if(p.hp <= 0) return;
    const weapon = WEAPONS[p.weapon] || WEAPONS.sabre;
    const attack = p.attack > 0, vault = attack && p.style === "vault";
    const u = Math.min(1,Math.max(0,1-(p.attack || 0)/weapon.window));
    const face = (attack ? p.swingFace || p.face : p.face) < 0 ? -1 : 1;
    const x = attack ? (vault ? 3 : 9) : 0;
    const y = attack ? (vault ? -7 : -22) : -14;
    ctx.save();
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.translate(p.x+p.w/2,p.y+p.h);
    ctx.scale(face*p.w/28,p.h/44);
    if(!attack) tool(ctx,p.weapon,x,y,-2.25+.045*Math.sin(time*4),p.weapon === "pike" ? 49 : 42);
    diverBody(ctx,p,time,u,x,y);
    if(attack){

        const length = vault ? 63 : weapon.reach-6+(p.style === "finish" ? 8 : 0);
        tool(ctx,p.weapon,x,y,bladeAngle(p,u),length);

    }
    mitten(ctx,x,y,.73,GOLD);
    ctx.restore();

}


const paints = {
    rigger: {skin:"#a4ceb0",shade:"#6aa693",coat:"#68829b",light:"#b5c7bd",accent:"#d6a377"},
    moth: {skin:"#eac88b",shade:"#c08c72",coat:"#cb867e",light:"#ffe4a4",accent:"#ff9364"},
    driver: {skin:"#b6aacb",shade:"#9184ab",coat:"#596e91",light:"#e5b776",accent:"#edaa60"},
    sludge: {skin:"#9fd9a1",shade:"#5f9f86",coat:"#7cc39a",light:"#d9f6c8",accent:"#3f7c71"},
    lamp: {skin:"#ffe9a0",shade:"#c98a4b",coat:"#e0a356",light:"#fff6c9",accent:"#ff8a5c"},
    wisp: {skin:"#fff3b0",shade:"#ffc65c",coat:"#ffe27a",light:"#fffbe3",accent:"#ff9a4d"},
    hatch: {skin:"#c2d3b1",shade:"#8da98f",coat:"#7b6f94",light:"#d8c7a1",accent:"#b9c8cc"},
    crab: {skin:"#f2a07b",shade:"#c86e5d",coat:"#e4825f",light:"#ffd0a8",accent:"#4b3f5a"},
    mimic: {skin:"#c98b5a",shade:"#8a5a45",coat:"#c98b5a",light:"#f3c08a",accent:"#ff7a8a"},
    sexton: {skin:"#b6c7a6",shade:"#859d91",coat:"#607e89",light:"#ffd89a",accent:"#d99864"},
    widow: {skin:"#d1d8c1",shade:"#94c1ac",coat:"#705680",light:"#c8aacc",accent:"#eb8290"},
    saint: {skin:"#fff0b6",shade:"#e6ad77",coat:"#a95669",light:"#ffcb7b",accent:"#ff925c"}
};
const struck = {skin:"#fff8d4",shade:"#ffd297",coat:"#f4ac89",light:"#fff6ce",accent:"#ffebaf"};


function rigger(ctx,e,t,p){

    const ready = e.mode === "warn", strike = e.mode === "strike";
    const gait = Math.sin(t*6.4)*.28;
    shoe(ctx,-5,-3,-gait,PLUM);
    shoe(ctx,4,-3,gait,DEEP);
    ctx.transform(1,0,ready ? .16 : strike ? -.20 : -.025,ready ? .91 : 1,0,0);
    cel(ctx,"M-9 -27Q-5 -32 1 -31L7 -28C11 -25 9 -20 6 -17L7 -10L10 -7Q7 -5 3 -8L1 -6L-3 -9Q-6 -6 -11 -7Q-9 -15 -12 -19Q-14 -23 -9 -27Z",p.coat);
    cel(ctx,"M-9 -25Q-7 -19 -5 -17L-7 -9L-10 -8Q-9 -15 -12 -19Q-13 -22 -9 -25Z",PLUM,null);
    cel(ctx,"M-2 -27L2 -28L5 -18Q4 -15 1 -15Q-1 -19 -2 -27Z",CREAM,INK,1.1);
    hose(ctx,-9,-24,-17,-19,-14,-12,3.9,p.skin);
    mitten(ctx,-13.2,-10.7,.61,p.skin);
    // The rigger hooks forward in a lunge and draws the hook up beside its face to wind up.
    ctx.save();
    ctx.translate(5,-23);
    ctx.rotate(ready ? -1.24 : strike ? -.48 : .37);
    hose(ctx,0,0,5,6,11,4,3.6,p.skin);
    cel(ctx,"M10.2 2.6Q13 1.2 14.4 4C20 4.6 20.7 .7 19.4 -2.4C24.3 1 21.9 8.1 15.9 8.1Q12.7 8.1 11 6.1Q8.6 6.3 8.7 4.6Z",p.light,INK,1.3);
    ctx.restore();
    ctx.save();
    ctx.translate(1,-34);
    ctx.rotate(ready ? -.23 : strike ? .19 : .055*Math.sin(t*3));
    cel(ctx,"M-9 -7C-5 -13 3 -12 7 -8Q13 -7 13 -1Q15 3 10 5Q8 10 2 10Q-3 9 -4 5Q-8 5 -8 2C-13 2 -13 -5 -9 -5Z",p.skin);
    cel(ctx,"M-8 -1Q-6 3 -3 3Q1 10 8 6Q5 12 -1 9Q-4 8 -5 5Q-10 4 -8 -1Z",p.shade,null);
    cel(ctx,"M-11 -5C-12 -8 -9 -12 -5 -11Q-3 -15 1 -13Q-3 -12 -1 -10Q4 -13 9 -10Q11 -7 7 -6Q5 -9 2 -7L-1 -5Q-3 -7 -5 -5Q-9 -2 -11 -5Z",DEEP);
    eye(ctx,-1.8,-2.8,3.9,3.8,.7,.2);
    eye(ctx,6.5,-3.6,3.25,3.1,.9,.45);
    cel(ctx,"M-5.3 -5.5Q-2 -7.5 1 -5.3M5 -6.7Q7.5 -7.7 9 -6.2",null,INK,1.15);
    cel(ctx,"M.4 3.3Q4.8 4.5 9.1 1.6Q10.2 6.1 5.6 7Q2 7.5 .4 3.3Z",INK,INK,.8);
    cel(ctx,"M2.5 4L5 4L4.3 6L3.3 5.9Z",CREAM,null);
    cel(ctx,"M-7.1 .2Q-6.4 2.4 -3.1 3.3M-6 3L-4.8 1",null,DEEP,1.1);
    ctx.restore();

}


function cinderMoth(ctx,e,t,p){

    const warn = e.mode === "warn", strike = e.mode === "strike";
    ctx.translate(0,-18.5+Math.sin(t*4)*.75);
    for(const side of [-1,1]){

        ctx.save();
        ctx.scale(side,1);
        ctx.rotate((warn ? -.24 : strike ? .20 : -.03)+Math.sin(t*(warn ? 15 : 9))*.18);
        cel(ctx,"M1 -1C5 -9 12 -16 20 -16C25 -16 24 -10 21 -6Q26 -1 18 3Q18 8 13 9Q15 14 10 14C6 14 2 7 1 -1Z",p.coat);
        cel(ctx,"M5 -2Q12 -12 21 -13Q22 -7 17 -5Q13 -7 10 -2Q7 2 5 -2Z",p.light,null);
        cel(ctx,"M11 2Q17 -3 19 -1Q17 3 13 5Z",p.accent,null);
        ctx.restore();

    }
    cel(ctx,"M-4 0Q-6 4 -3 9L-1 13L-1 16Q4 14 5 9Q7 5 3 0Z",p.accent);
    cel(ctx,"M-1 4Q0 6 2.4 4Q3.7 7 1 9L.6 11Q-2 8 -1 4Z",p.light,null);
    cel(ctx,"M-6 -6Q-9 -13 -13 -12M4 -6Q8 -16 12 -14",null,INK,1.8);
    oval(ctx,-13,-12,1.9,1.65,p.light,INK,.95);
    oval(ctx,12,-14,1.9,1.65,p.light,INK,.95);
    cel(ctx,"M-7 -6Q-3 -11 3 -9Q9 -9 9 -3Q10 2 4 4L1 7L-1.2 4Q-8 3 -8 -2Q-9 -4 -7 -6Z",p.skin);
    eye(ctx,-2.8,-2.5,3.3,3.7,.4,.2);
    eye(ctx,4,-3,3,3.4,.65,.15);
    cel(ctx,"M-1.7 1.2Q.2 .6 .8 1.7Q2.1 .6 3.1 1.1L1.6 3.8L.2 3.7Z",INK,null);
    if(strike) oval(ctx,.8,4,1.3,1.5,INK);
    if(warn) cel(ctx,"M-6.3 -5.4L-1 -4.2M2 -4.4L6.4 -6.4",null,INK,1.65);

}


function pileDriver(ctx,e,t,p){

    const ready = e.mode === "warn", strike = e.mode === "strike";
    shoe(ctx,-8,-3,Math.sin(t*4)*.16,DEEP);
    shoe(ctx,5,-3,-Math.sin(t*4)*.16,p.coat);
    ctx.transform(1,0,ready ? .105 : strike ? -.15 : 0,strike ? .84 : 1,0,0);
    cel(ctx,"M-12 -30Q-8 -36 .5 -33Q10 -34 14 -26C17 -18 14 -10 10 -8Q3 -5 -3 -8Q-10 -5 -14 -11Q-17 -19 -14 -26Z",p.coat,INK,1.9);
    cel(ctx,"M-11 -29Q-5 -33 -1 -28L3 -21L8 -27Q12 -26 12 -23L7 -16Q0 -13 -5 -19Z",p.light);
    cel(ctx,"M-12 -18Q-10 -10 -6 -9.2Q-11 -6 -14 -13Z",PLUM,null);
    ctx.save();
    ctx.translate(0,-35);
    ctx.rotate(ready ? -.08 : .035*Math.sin(t*3));
    cel(ctx,"M-10 -5Q-5 -10 4 -8Q12 -8 13 -2Q18 0 15.3 4.2Q14.3 6 10.8 5.1Q8.8 11 1.6 11Q-7 10.5 -8.8 5Q-15 5 -13 0Q-12.8 -3 -10 -2.5Z",p.skin);
    cel(ctx,"M-11 1Q-8 4.4 -5 4Q-1 11 9 6Q6.4 12 -1.3 10.5Q-8 10 -9 5Q-13.5 4.6 -11 1Z",p.shade,null);
    eye(ctx,-1.5,-1.5,3.05,3.4,.5,.2);
    eye(ctx,6.1,-1.9,2.75,2.9,.8,.3);
    cel(ctx,"M-5 -3.8Q-2 -5 1.1 -2.8M4.2 -3.8Q6 -5 9 -4.8",null,INK,1.65);
    cel(ctx,"M-1 5Q4 7.2 10 4.6Q8.4 9.7 3.8 9Q.8 8.5 -1 5Z",INK,INK,.65);
    cel(ctx,"M2.8 6.3Q5 6.6 7.4 6L6.8 8.4L4 8.5Z",CREAM,null);
    cel(ctx,"M-12 -7C-11 -14 -7 -18 0 -17.2Q9 -17.7 11.5 -9L15 -7.5Q16 -4.2 9.2 -4.1Q-.6 -3.3 -13.1 -3.4Q-16.5 -4.5 -15 -6Z",p.accent);
    cel(ctx,"M-11 -8.1Q-8 -15 -2.8 -15.5Q-5 -12 -4.6 -8.4Z",GOLD,null);
    ctx.restore();
    ctx.save();
    ctx.translate(9,-19);
    ctx.rotate(ready ? -1.17 : strike ? .48 : -.80+Math.sin(t*2)*.05);
    cel(ctx,"M-10 -1.8L13 -2.3L13 2L-10 1.8Q-13 0 -10 -1.8Z",COPPER);
    cel(ctx,"M11 -7.5Q11 -10 14 -10L20 -9Q24 -8 23 -4L20.5 6Q20 8.5 17.3 8.7Q11 8.4 9 5.9Z",p.coat,INK,1.85);
    cel(ctx,"M17.3 -8Q22.7 -8 22.5 -5L20 6Q19 8.3 16.5 7Q13.9 6.2 15 2.5Z",p.light,INK,.9);
    mitten(ctx,0,0,.69,p.skin);
    ctx.restore();

}


function foreman(ctx,e,t,p){

    const ready = e.mode === "warn", strike = e.mode === "strike";
    const acting = ready || strike, slam = e.move === "slam", knell = e.move === "knell";
    shoe(ctx,-9,-3,Math.sin(t*3.9)*.12,PLUM);
    shoe(ctx,6,-3,-Math.sin(t*3.9)*.12,p.coat);
    if(acting && e.move === "charge") ctx.transform(1,0,ready ? .18 : -.23,.88,0,0);
    if(strike && slam) ctx.scale(1.08,.79);
    // The wide boiler belly and flared brass shell give the foreman a single heavy silhouette.
    cel(ctx,"M-17 -33Q-14 -39 -4 -38Q2 -40 10 -36Q19 -32 18 -25Q19 -19 15 -17C18 -11 13 -7 8 -7Q3 -5 -2 -8Q-11 -6 -16 -10Q-22 -16 -18 -23Q-22 -28 -17 -33Z",p.coat,INK,1.95);
    cel(ctx,"M-17 -26Q-16 -20 -11 -18Q-10 -13 -2 -10Q-9 -7 -16 -11Q-19 -16 -17 -21Z",PLUM,null);
    cel(ctx,"M-12 -34L-7 -35Q-8 -25 -3 -23Q3 -23 7 -31L11 -29Q10 -20 4 -18Q-5 -14 -11 -23Z",p.accent,INK,1.15);
    oval(ctx,-3,-18,3,2.5,p.light,INK,1.1);
    hose(ctx,-14,-27,-22,-24,-19,-16,5.5,p.skin);
    mitten(ctx,-18.5,-15,.85,p.skin);
    ctx.save();
    ctx.translate(-1,-34);
    ctx.rotate(acting && knell ? .14*Math.sin(t*(strike ? 15 : 7)) : -.045);
    cel(ctx,"M-13 -7Q-12 -13 -4 -13Q2 -15 9 -11Q16 -9 14 -1Q18 1 15 5Q12 7 8.5 5.9Q5.4 11.7 -1 11Q-8 12 -12 7Q-16 7 -17 2Q-17 -2 -13 -2Z",p.skin,INK,1.8);
    cel(ctx,"M-14 -1Q-13 4 -9.5 4.4Q-5.4 9.5 2 8.5Q7 8 10 5.8Q7.9 12.1 -1 11Q-8.7 12 -11.6 7Q-16.5 7.2 -14 -1Z",p.shade,null);
    eye(ctx,-5.2,-2.6,3.65,3.8,.6,.26);
    eye(ctx,4.3,-3.1,3.6,3.55,.7,.25);
    cel(ctx,"M-10 -5.8Q-7.5 -7.5 -1.4 -4.6M1.9 -4.8Q5.7 -8.5 9.6 -7.2",null,INK,2.2);
    oval(ctx,.9,1.45,3.15,2.25,p.shade,INK,1);
    cel(ctx,"M-9 4.6Q-6.3 1.2 -1 2.7Q.3 2.3 1.2 3.7Q5 1.7 7.7 3Q10.7 4.4 13.2 2.7Q12.4 7.3 7.8 7Q4.2 7.6 1.3 5Q-2.3 8 -6.6 6.9Q-9 6.9 -10.5 5.7Z",PLUM,INK,1);
    cel(ctx,"M-.4 7.5Q2.2 6.1 5.1 6.9L4.6 9L3 8.2L2.5 9.2Q.8 9.4 -.4 7.5Z",CREAM,INK,.75);
    cel(ctx,"M-12.7 -.3Q-12.3 2.9 -9.2 3.7M-12 3.5L-10.6 1.8",null,DEEP,.95);
    // A ring handle and rolled rim make the battered hardhat an actual bell.
    oval(ctx,-1.5,-17,3.8,3.9,p.light,INK,1.5);
    oval(ctx,-1.5,-17,1.5,1.6,PLUM);
    cel(ctx,"M-13.6 -9Q-12.4 -16 -4 -17Q5 -19.2 10.6 -13Q12.2 -11.7 12.6 -9.1L16 -8Q18.4 -4.5 12.6 -4.6Q1.3 -6.3 -11.7 -4.3Q-16 -3.9 -16.2 -6.4Z",p.accent,INK,1.75);
    cel(ctx,"M-10.4 -10.7Q-7.6 -15.7 -2.5 -15.8Q-4.8 -14 -5.1 -10.5Z",p.light,null);
    ctx.restore();
    ctx.save();
    ctx.translate(12,-23);
    const angle = slam ? (ready ? -2.35 : .45) : knell ? (ready ? -.91 : .62) : (ready ? .25 : -.84);
    ctx.rotate(acting ? angle : -.23+.13*Math.sin(t*2.5));
    hose(ctx,0,0,5,-1,7,4,4.8,p.skin);
    cel(ctx,"M4.8 3Q5 1.2 7 1.9L17 8L15.9 10.5L5 5.8Z",p.light,INK,1.2);
    cel(ctx,"M13.3 6Q15.8 2.8 20.5 5.1Q24.1 7.3 23.3 12.3L25.2 15.2Q25.4 17.8 21.7 18.3Q14.3 16.2 9.5 12.3Q8 9.4 11 8.6Z",p.accent,INK,1.6);
    cel(ctx,"M10 11Q15.5 14.8 23.8 16Q21.4 19.1 15.5 15.8Q10.4 14 10 11Z",p.light,INK,.85);
    ctx.restore();

}


function widow(ctx,e,t,p){

    const ready = e.mode === "warn", strike = e.mode === "strike";
    const dive = e.move === "dive", acting = ready || strike;
    if(dive && strike) ctx.transform(1,0,-.17,.84,0,0);
    for(const side of [-1,1]){

        ctx.save();
        ctx.scale(side,1);
        ctx.translate(4,-20);
        const stretch = acting ? (dive ? (ready ? .19 : -.20) : -.14) : .04*Math.sin(t*2.4+side);
        ctx.rotate(stretch);
        // Long looping cable legs leave a large negative space on either side.
        cel(ctx,"M1 -6C5.2 -13 10.2 -20 15.4 -19.8C20.4 -19 21 -9.2 18.5 -2Q17.8 3.7 21.8 11Q24.7 15.7 23.4 19.5C21 17.4 20 13.5 18 10Q13.8 2.6 15 -4Q17 -12.8 14 -15Q11.6 -15.6 7.7 -6.4L3.4 -.8Z",p.coat,INK,1.4);
        cel(ctx,"M3.6 1.2Q11 -9.4 17.6 -7.4Q21 -6.4 19.3 -.3L18 5.6Q24.8 8.7 23.4 16.3Q23.4 18.7 27.2 21.3Q22.1 22 20.4 17.8Q20.9 10.4 15.1 8.1Q12.6 6.9 15 1Q17.3 -4.7 15 -4.4Q11.5 -4.5 6.1 5.9Z",p.light,INK,1.25);
        ctx.restore();

    }
    cel(ctx,"M-7 -28Q-.4 -33 5.2 -28.7Q9.7 -25.3 7 -20C8.4 -16.7 14 -12.2 12.5 -7.4Q11.7 -3.5 6.3 -3Q4.5 0 .4 .9Q1.7 -1.6 -1.2 -2.3Q-6.8 1.7 -11.3 -2.1Q-8.8 -4 -10.9 -5.2Q-15.6 -8.8 -10.6 -15Q-5.7 -19.8 -7.3 -22Z",p.coat,INK,1.75);
    cel(ctx,"M-4.3 -21Q.8 -23.5 5 -19.4Q1.8 -17 -.3 -14.1Q3 -12.4 5 -8.7Q1.4 -6.3 -4.5 -9.6Q-2.4 -13.2 -1 -14.3Q-4.4 -17.1 -4.3 -21Z",p.accent,INK,1.05);
    ctx.save();
    ctx.translate(.2,-34);
    ctx.rotate(ready ? -.17 : .065*Math.sin(t*2));
    cel(ctx,"M-12 -1C-13 -9.4 -9 -15.5 -2.7 -14.6Q.2 -17.8 3.6 -14.7Q10.9 -14.8 13.2 -7.3Q16.2 .7 13.5 6.8Q12.6 10.3 15.2 12.8Q9.9 13.5 7.4 7.3Q7.7 12 6.1 15.3Q2.5 12.2 1.5 9.1Q-4.7 10.3 -8.1 14Q-8.9 11.4 -7 7.4Q-13.7 10.6 -15 8C-11.7 6.4 -11.8 3.4 -12 -1Z",p.coat,INK,1.65);
    cel(ctx,"M-7 -7.5Q-4.8 -11.2 -.6 -8.1Q4.1 -12.4 8.2 -9C12 -5.3 9.7 1 6.7 4.3Q4.2 8 1.7 9.1Q-4.2 6.3 -7.8 2Q-11 -2.1 -7 -7.5Z",p.skin,INK,1.3);
    cel(ctx,"M-7.7 -3Q-5.9 3.7 2.5 6.7L1.8 8.2Q-6.4 4.2 -7.7 -3Z",p.shade,null);
    eye(ctx,-3.2,-2.7,3.15,3.5,.75,.2);
    eye(ctx,4.9,-3.1,3.2,3.6,.66,.16);
    cel(ctx,"M-7.4 -5.7Q-5.4 -4.1 -1 -5.4M2.8 -5.7Q7.1 -5.7 9.5 -8.6",null,INK,1.45);
    cel(ctx,"M-1.2 2.8Q2.5 3.7 6.3 .8Q5.3 6.3 1.2 5.1Z",INK,INK,.8);
    cel(ctx,"M3.3 2.6L5.2 2L4.5 4Z",WHITE,null);
    cel(ctx,"M-4.4 -11.7Q-10.3 -16.1 -6.3 -18.3Q-3 -20.1 -.2 -15.8Q2.4 -21 5.1 -18.9Q8.7 -16.1 3.2 -12L-.5 -13.4Z",p.accent,INK,1.2);
    ctx.restore();

}


function furnaceSaint(ctx,e,t,p){

    const ready = e.mode === "warn", strike = e.mode === "strike";
    const casting = e.move === "cinders" || e.move === "volley";
    if((ready || strike) && e.move === "charge") ctx.transform(1,0,ready ? .12 : -.18,.93,0,0);
    ctx.translate(0,Math.sin(t*2.3)*1.4);
    for(const side of [-1,1]){

        ctx.save();
        ctx.translate(side*3,-34);
        ctx.scale(side,1);
        ctx.rotate((ready || strike ? (casting ? -.28 : .21) : -.03)+.06*Math.sin(t*2));
        // The saint's kiln flames curl upward into wings instead of forming a heavy body.
        cel(ctx,"M-.8 5C.9 -2 10 -5 15 -11.8Q19 -17 17.3 -23Q23.6 -20.4 22.1 -12.4Q21.4 -8.9 18.6 -5.8Q23 -7.2 25.4 -10.6C25.9 -4.3 22.4 .9 16.8 3Q20.2 2.1 22.3 .8Q20.1 7.5 12.3 8.6Q6.6 9.6 2.3 12.1Q1.8 8.6 -.8 5Z",p.accent,INK,1.5);
        cel(ctx,"M4.4 5Q9.7 -.8 15.3 -4.6Q20 -8.7 20.3 -13Q21.5 -5.8 16.7 -.6Q19.4 -.6 21.2 -2.7Q18.7 2.3 13.5 3.9Q8.3 5.1 5.9 8.3Z",p.light,null);
        ctx.restore();

    }
    cel(ctx,"M-7 -37Q-2 -41 4 -37Q11 -34 9 -26.5Q5.4 -19.9 9.2 -13.2Q10.6 -8.9 14.9 -6.1C10.6 -4.2 8.6 -5.4 6.5 -7.2Q6.6 -2.8 2.5 .7Q2.6 -3.7 -.7 -5.9Q-5.7 -.2 -12.9 -1.3C-9 -4.8 -7.5 -9.1 -8.6 -12Q-12.9 -19 -8.7 -25.5Q-12.4 -32.3 -7 -37Z",p.coat,INK,1.7);
    cel(ctx,"M-4.8 -33Q-.8 -36.7 4.3 -32.5Q7 -28.4 2.7 -24.7Q.6 -22 -1.1 -18Q-5.6 -24.1 -6.4 -27Q-7.4 -30.3 -4.8 -33Z",p.light,INK,1.15);
    cel(ctx,"M-.3 -29.9Q.4 -26.5 2.2 -27.3Q4.6 -29.4 4.6 -31.3Q8 -25.8 -.8 -21.5Q-3.8 -26.4 -.3 -29.9Z",p.accent,null);
    cel(ctx,"M-4.9 -17.1Q-4 -11.2 -7.9 -4.2Q-4 -5 -.5 -10.2Q1.8 -6.8 2.8 -4.8Q2.9 -9.6 -.5 -14.1Z",p.shade,null);
    ctx.save();
    ctx.translate(.6,-42);
    ctx.rotate(ready ? -.10 : .055*Math.sin(t*2.6));
    oval(ctx,-.4,-4.9,12.3,9.85,null,INK,2.9);
    oval(ctx,-.4,-4.9,12.3,9.85,null,p.light,1.5);
    cel(ctx,"M-8.5 -3Q-10.4 -7.2 -6.2 -9Q-5.7 -11.9 -2.2 -12.1Q.3 -16.1 .3 -18.3Q5 -15.6 2.8 -11.4Q6.3 -12.2 7.7 -15.3Q11 -11.7 8.7 -7.1Q12.9 -5.7 10.5 -.8Q10.3 4.4 6 6.8L2.4 11C.3 6.9 -3.2 8.2 -6.5 4.7Q-9.2 2.9 -8.5 -3Z",p.skin,INK,1.6);
    cel(ctx,"M-7.7 -5.3Q-6.2 -10.9 -1.7 -10.7Q1.1 -13.4 .8 -15Q3.5 -12.8 1.1 -9.3Q5 -10.2 6.3 -11.2Q5 -7.5 .6 -6.7Q-2.3 -6.4 -4.5 -2.7Z",p.light,null);
    if(ready || strike || e.enraged){

        eye(ctx,-2.8,-1.3,2.75,3.25,.6,.3);
        eye(ctx,4.4,-1.9,2.85,3.35,.7,.3);
        cel(ctx,"M-6.1 -4.8Q-3.8 -5.3 -.1 -3.2M2 -3.8Q5 -6.4 7.4 -5.8",null,INK,1.5);

    } else {

        cel(ctx,"M-6 -1.5Q-3.7 2.1 -.6 -.5M2.2 -.7Q5 1.7 7.3 -2",null,INK,1.8);

    }
    cel(ctx,"M.4 1.3Q1.4 -.5 2.2 .4L3 2.2L1.8 2L.4 2.4Z",INK,null);
    cel(ctx,"M-.2 4.2Q2.8 5.7 5.1 3.3",null,INK,1.25);
    ctx.restore();

}


function sludge(ctx,e,t,p){

    const warn = e.mode === "warn", air = e.mode === "strike" && !e.grounded;
    // It squats before a hop and stretches in the air.
    const squash = warn ? 1.2 : air ? .84 : 1+.04*Math.sin(t*5);
    ctx.scale(squash,1/squash);
    cel(ctx,"M-16 0Q-18 -10 -11 -18Q-4 -26 4 -25Q13 -24 16 -14Q19 -6 16 0Z",p.coat,INK,1.7);
    cel(ctx,"M-10 -17Q-5 -22 1 -21Q-4 -18 -7 -13Z",p.light,null);
    cel(ctx,"M-13 0Q-12 -5 -8 -4Q-7 0 -13 0ZM7 0Q9 -4 11 -2Q10 0 7 0Z",p.shade,null);
    eye(ctx,-3.5,-13,3.4,warn ? 2.4 : 3.8,.55,.1);
    eye(ctx,4.6,-13.6,3,warn ? 2.2 : 3.4,.75,.1);
    cel(ctx,warn ? "M-2 -6Q1 -4 4 -6" : "M-1.5 -6.5Q1 -4.5 3.5 -6.5",null,INK,1.2);

}


function lamp(ctx,e,t,p){

    const warn = e.mode === "warn";
    // The bracket reaches back to the rock it hangs from.
    cel(ctx,"M-17 -15L-7 -15M-15 -21L-15 -9",null,INK,3.2);
    cel(ctx,"M-17 -15L-7 -15",null,p.shade,1.4);
    const glow = warn ? (Math.sin(t*30) > 0 ? "#fff4b8" : "#ffd36b") : p.skin;
    oval(ctx,1,-15,11,12.5,glow,INK,1.9);
    cel(ctx,"M-6 -25Q1 -30 8 -25L7 -28Q1 -32 -5 -28ZM-6 -5Q1 0 8 -5L7 -2Q1 1 -5 -2Z",p.coat,INK,1.4);
    cel(ctx,"M-4 -25L-4 -5M6 -25L6 -5",null,p.shade,1.3);
    eye(ctx,1.5,-15,4.6,4.6,.85,0);

}


function wisp(ctx,e,t,p){

    ctx.translate(0,-14+Math.sin(t*5)*1.5);
    ctx.save();
    ctx.scale(1+.05*Math.sin(t*19),1-.04*Math.sin(t*19));
    cel(ctx,"M0 -16Q6 -11 9 -1Q10 10 0 12Q-10 10 -9 -1Q-8 -8 -3 -11Q-2 -6 0 -7Q-2 -12 0 -16Z",p.coat,INK,1.6);
    ctx.restore();
    cel(ctx,"M-2 -8Q1 -2 4 4Q-2 6 -5 2Q-6 -3 -2 -8Z",p.light,null);
    cel(ctx,"M-6 12L-3 16L-1 12M2 12L5 15L6 11",null,p.accent,1.4);
    eye(ctx,-3,-1,2.7,3.1,.6,0);
    eye(ctx,3.6,-1.4,2.5,2.9,.75,0);

}


function hatchman(ctx,e,t,p){

    const ready = e.mode === "warn", strike = e.mode === "strike";
    const gait = Math.sin(t*6)*.25;
    shoe(ctx,-6,-3,-gait,PLUM);
    shoe(ctx,5,-3,gait,DEEP);
    ctx.transform(1,0,ready ? .14 : strike ? -.18 : 0,1,0,0);
    cel(ctx,"M-10 -30Q-4 -35 4 -33Q11 -30 11 -21L10 -8Q3 -5 -3 -7Q-10 -5 -12 -9Q-13 -20 -10 -30Z",p.coat,INK,1.8);
    cel(ctx,"M-3 -31L3 -32L4 -12L-2 -11Z",p.light,null);
    ctx.save();
    ctx.translate(0,-38);
    cel(ctx,"M-9 -6C-5 -12 4 -12 8 -7Q12 -3 11 2Q10 9 2 10Q-6 10 -9 4Q-12 -1 -9 -6Z",p.skin,INK,1.6);
    cel(ctx,"M-11 -4Q-9 -13 0 -13Q9 -13 11 -4Q4 -7 0 -7Q-5 -7 -11 -4Z",p.accent,INK,1.3);
    eye(ctx,-1.5,-.5,3.1,3.3,.7,.2);
    eye(ctx,5.5,-1,2.8,3,.85,.25);
    cel(ctx,"M-4.5 -3.6Q-1.5 -4.8 1 -3.2M3.6 -3.8Q6 -5 8.4 -3.8",null,INK,1.3);
    ctx.restore();
    if(!e.guard)
        return;
    // The shield is a ship's hatch cover, thrust forward to bash.
    ctx.save();
    ctx.translate(strike ? 18 : ready ? 7 : 12,-24);
    ctx.rotate(ready ? -.18 : 0);
    oval(ctx,0,0,7,17,p.accent,INK,2);
    oval(ctx,1,0,3.5,11,null,"#7f9196",1.4);
    for(const dy of [-12,-4,4,12])
        oval(ctx,-1,dy,1.1,1.1,INK);
    ctx.restore();

}


function crab(ctx,e,t,p){

    const ready = e.mode === "warn", carrying = e.mode !== "recover";
    const scuttle = Math.sin(t*12)*(Math.abs(e.vx) > 5 ? 1 : 0);
    ctx.beginPath();
    for(const side of [-1,1]){

        for(let i = 0; i < 3; i++){

            const x = side*(8+i*5), lift = (i%2 ? scuttle : -scuttle)*2;
            ctx.moveTo(x,-8);
            ctx.lineTo(x+side*5,-4+lift);
            ctx.lineTo(x+side*6,0);

        }

    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    cel(ctx,"M-20 -7Q-21 -20 0 -21Q21 -20 20 -7Q10 -3 0 -3Q-10 -3 -20 -7Z",p.coat,INK,1.9);
    cel(ctx,"M-14 -16Q-6 -20 4 -19Q-4 -16 -10 -12Z",p.light,null);
    // Claws: one raised as it aims a throw.
    ctx.save();
    ctx.translate(17,-12);
    ctx.rotate(ready ? -1.1 : -.2+.1*Math.sin(t*3));
    cel(ctx,"M0 0L6 -3Q11 -6 12 -1Q9 1 7 -1L6 3Q10 5 7 7Q2 6 0 3Z",p.skin,INK,1.5);
    ctx.restore();
    cel(ctx,"M-17 -12L-23 -9Q-26 -5 -21 -4L-17 -7",p.skin,INK,1.5);
    cel(ctx,"M3 -20L4 -27M9 -19L11 -26",null,INK,1.6);
    oval(ctx,4,-28,2.6,2.6,"#fff9e9",INK,1);
    oval(ctx,11,-27,2.6,2.6,"#fff9e9",INK,1);
    oval(ctx,4.8,-27.8,1.1,1.2,INK);
    oval(ctx,11.8,-26.8,1.1,1.2,INK);
    if(carrying){

        oval(ctx,-6,-24,6.5,6.5,p.accent,INK,1.6);
        cel(ctx,"M-4 -30Q-2 -35 2 -34",null,INK,1.4);
        if(ready) oval(ctx,2.5,-34.5,1.8,1.8,Math.sin(t*40) > 0 ? GOLD : SCARF);

    }

}


function mimic(ctx,e,t,p){

    const asleep = e.mode === "sleep", ready = e.mode === "warn";
    const open = asleep ? 0 : ready ? 1 : .55+.25*Math.sin(t*9);
    // Asleep it is a plain brass chest. Awake, the lid is a jaw.
    cel(ctx,"M-21 -19L21 -19L20 0L-20 0Z",p.coat,INK,2);
    cel(ctx,"M-21 -19L21 -19L21 -15L-21 -15Z",p.light,INK,1.5);
    ctx.save();
    ctx.translate(-21,-19);
    ctx.rotate(-open*.6);
    cel(ctx,"M0 0Q0 -13 21 -14Q42 -13 42 0Z",p.coat,INK,2);
    cel(ctx,"M0 0L42 0L42 -4L0 -4Z",p.light,INK,1.3);
    if(!asleep){

        cel(ctx,"M4 0L7 5L10 0L13 5L16 0L19 5L22 0L25 5L28 0L31 5L34 0L37 5L40 0Z","#fff9e9",INK,1);
        eye(ctx,14,-8,3,3.4,.8,.3);
        eye(ctx,27,-8.4,3,3.4,.9,.3);

    }
    else
        cel(ctx,"M18 -3L24 -3L24 4L18 4Z",p.light,INK,1.3);
    ctx.restore();
    if(!asleep){

        cel(ctx,"M-16 -19L-13 -23L-10 -19L-7 -23L-4 -19L-1 -23L2 -19L5 -23L8 -19L11 -23L14 -19L17 -23L19 -19Z","#fff9e9",INK,1);
        cel(ctx,"M2 -19Q10 -14 15 -22Q12 -12 4 -15Z",p.accent,INK,1);

    }

}


// A fallen co-op diver waits as a helmet until the room is clear.
export function drawFallen(ctx,p,time){

    ctx.save();
    ctx.translate(p.x+p.w/2,p.y+p.h+Math.sin(time*2)*1.5);
    ctx.scale(p.w/28,p.h/44);
    ctx.globalAlpha *= .75;
    oval(ctx,0,-8,11,9,COPPER,INK,1.8);
    oval(ctx,2,-9,6,4.6,"#81dcd1",INK,1.4);
    cel(ctx,"M-1 -11L3 -7M3 -11L-1 -7",null,INK,1.3);
    ctx.restore();

}


// Each drawing is made at a natural size and stretched over the foe's body.
const cast = {
    rigger:[rigger,34,48], moth:[cinderMoth,47,36], driver:[pileDriver,40,52],
    sludge:[sludge,34,26], lamp:[lamp,30,30], wisp:[wisp,26,30], hatch:[hatchman,36,50], crab:[crab,46,34], mimic:[mimic,46,38],
    sexton:[foreman,49,56], widow:[widow,61,53], saint:[furnaceSaint,55,62]
};


export function drawEnemy(ctx,e,time = 0){

    const actor = cast[e.kind];
    if(!actor || e.hp <= 0) return;
    ctx.save();
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.translate(e.x+e.w/2,e.y+e.h);
    ctx.scale((e.face < 0 ? -1 : 1)*e.w/actor[1],e.h/actor[2]);
    if(e.hit > .035){

        const recoil = Math.min(1,e.hit/.18), dir = (e.hitFace || -e.face)*e.face;
        ctx.transform(1+.06*recoil,0,-dir*.19*recoil,1-.12*recoil,dir*2*recoil,0);

    }
    if(e.mode === "recover") ctx.transform(1,0,.095,e.broken ? .81 : .93,0,0);
    actor[0](ctx,e,time+(e.phase || 0),e.hit > .035 ? struck : paints[e.kind]);
    ctx.restore();

}
