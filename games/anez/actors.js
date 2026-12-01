// Each sprite uses painted pixel clusters for the face and hinged ink shapes for motion.
import {WEAPONS} from "./world.js";

const INK = "#081c20", IRON = "#27494a", JADE = "#568481", STEEL = "#99b5a5";
const BONE = "#f1e4bd", AMBER = "#ffe19a", FIRE = "#ff7738", RUST = "#a24332";
const MINT = "#84e2cf";
const blocks = {x:INK, d:IRON, m:JADE, s:STEEL, b:BONE, o:FIRE, r:RUST, a:AMBER, t:MINT};
const silhouettes = new Map();


function cut(ctx, outline, fill, edge = null, width = 1) {

    let path = silhouettes.get(outline);
    if(!path){

        path = new Path2D(outline);
        silhouettes.set(outline,path);

    }
    ctx.fillStyle = fill;
    ctx.fill(path);
    if(edge){

        ctx.strokeStyle = edge;
        ctx.lineWidth = width;
        ctx.stroke(path);

    }

}


// Store horizontal colour runs once. All the gapped pixels are transparent.
function stamp(rows){

    const runs = new Map();
    rows.forEach((row,y) => {

        for(let x = 0; x < row.length;){

            const shade = row[x];
            let next = x + 1;
            while(row[next] === shade) next++;
            if(shade !== "."){

                if(!runs.has(shade)) runs.set(shade,[]);
                runs.get(shade).push([x,y,next-x]);

            }
            x = next;

        }

    });
    return (ctx,x,y,palette = blocks) => {

        for(const [shade, strips] of runs){

            ctx.fillStyle = palette[shade];
            for(const [dx,dy,w] of strips) ctx.fillRect(x+dx,y+dy,w,1);

        }

    };

}


const diver = stamp([
    ".....xxxxxx.....",
    "...xxsbbbsxx....",
    "..xsbbbbbbsxx...",
    ".xsbssbbbbbsxx..",
    ".xmsxdddddxxsx..",
    "xmmxxxttbbtxxx..",
    "xmsxxtbbtttxsx..",
    "xsdxxstttddxsxx.",
    ".xsdxxxdddxxssx.",
    ".xssdxxxxxdsbbx.",
    "..xxxmsdsxdsxx..",
    "...xxssdsxssx...",
    "....xxsdddsx....",
    "......xxxxx....."
]);

const drowned = stamp([
    ".....xxxxxxx...",
    "...xxmssssssxx.",
    "..xmbbbssbbbbxx",
    ".xmsbbsssbssbx.",
    ".xssxxxsxxooxx.",
    ".xsbxooxxxooxx.",
    "..xsbxxmbxxxbx.",
    "...xsmsbbbsx...",
    "...xxdbxbxbxx..",
    "....xxdxxxxbx..",
    "......xssbsx...",
    ".......xxxx...."
]);

const worker = stamp([
    ".....xxxxxxx....",
    "...xxmbbbbbsx...",
    "..xmsbsssbbsxx..",
    "..xmsboaasmmmdx.",
    ".xxddboaasdddsx.",
    "xssssssssssssssx",
    "xxxxxxxxxxxxxxx.",
    "..xmbxssxooxx...",
    "..xdxxobxoxsx...",
    "...xsbxsbbbsx...",
    "...xxmxbxbx...",
    "....xxsdddsx...",
    ".....xxsbbx....",
    ".......xxx....."
]);

const bell = stamp([
    "......xxxxx......",
    ".....xsxxbsx.....",
    ".....xsxxbsx.....",
    "...xxxssssxxx....",
    "..xsbbbbbbsssx...",
    ".xsbsmmssbbbsx...",
    ".xssddmdddsbsxx..",
    ".xmdsdddddmmmsx..",
    ".xddxxroorxxddx..",
    ".xdxxooaaooxxdx..",
    "xmdxxrooorxxdmxx.",
    "xsssssssssssssssx",
    "xbbbsssbbbbbbsssx",
    ".xxxxsxxxssxxxxx.",
    "....xxbbbsx......",
    ".....xbxbsx......",
    "......xxxx......."
]);

const veil = stamp([
    "......xxx.......",
    "....xxbsxx......",
    "..xxbsbbsxxx....",
    ".xsdsxxxsbssxx..",
    "xmsxxbbbsxxmsx..",
    "xdsxbssbbbsxdxx.",
    "xxxxooxbxooxdx..",
    "..xxoxbbxxoxsx..",
    "..xsbxxxbbxsx...",
    "..xdssxxbbsdx...",
    "..xxdbxbbbxx....",
    "...xdxxbxxsx....",
    "...xxsxxxsx.....",
    ".....xxxsxx....."
]);

const faceplate = stamp([
    "....xxxxxxx...",
    "..xxsbbbbbsx..",
    ".xsbbsssssbsx.",
    "xsssxrrrxxbsx.",
    "xdxxoaaaooxsx.",
    "xsoooorrxxsbx.",
    ".xxxssbbsbsxx.",
    "..xdbxbbbbsx..",
    "...xbbxbbx....",
    "....xbbxx.....",
    ".....xx......."
]);


function boot(ctx, x, y, angle, armor){

    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    cut(ctx,"M-2 -1H3V3L2 6H5L6 8H-3V5L-2 3Z",armor,INK,1.5);
    cut(ctx,"M-2 5H2L1 7H-3Z",STEEL);
    ctx.restore();

}


function blade(ctx, kind){

    if(kind === "pike"){

        cut(ctx,"M-18 -2H35L40 -4H49V-6H69L59 -1L53 2H40L35 1H-18Z",IRON,INK,2);
        cut(ctx,"M-15 -1H36V0H-15ZM39 -3H49L52 -5H67L55 -2L49 0H40Z",BONE);
        cut(ctx,"M-9 -2H-4L-6 1H-11ZM32 -2H37L35 1H30Z",FIRE);

    } else if(kind === "cleaver"){

        cut(ctx,"M-6 -2H5V-5H10L14 -8H30V-11H52V-4L47 0V3L37 7H17L11 5H6L5 2H-6Z",IRON,INK,2);
        cut(ctx,"M11 3H17L20 5H36L46 1L51 -4V-1L47 3L37 8H16L12 6H8Z",BONE);
        cut(ctx,"M15 -5H28V-3H14ZM33 -7H47L45 -5H32Z",STEEL);
        cut(ctx,"M4 -5H9V5H5Z",FIRE);
        cut(ctx,"M35 -3H39V0H35Z",INK);

    } else {

        cut(ctx,"M-6 -2H4L6 -5H11L12 -3H29L34 -6H43L49 -10L47 -3L37 3L19 6H9L5 3H-6Z",IRON,INK,2);
        cut(ctx,"M8 2H17L34 0L41 -2L48 -7L46 -2L37 4L19 7H10Z",BONE);
        cut(ctx,"M14 -2H30L36 -5H41L34 -1H22L18 1H13Z",STEEL);
        cut(ctx,"M4 -5H8L7 4H4Z",FIRE);

    }

}


function grip(ctx, kind, x, y, angle, length = 1){

    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.scale(length,1);
    blade(ctx,kind);
    cut(ctx,"M-4 -2H-1L1 0V3H-4L-5 1Z",BONE,INK,1);
    ctx.restore();

}


function heroArm(ctx, handX, handY){

    ctx.beginPath();
    ctx.moveTo(3,-18);
    ctx.lineTo(handX-3,handY+2);
    ctx.lineTo(handX,handY);
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = STEEL;
    ctx.stroke();

}


function heroTorso(ctx, second, t, speed){

    // A pressure cylinder, waxed coat, visor and scarf read as four large shapes.
    cut(ctx,"M-7 -23H-10L-12 -21V-12L-10 -10H-6L-4 -13V-21Z",JADE,INK,1.6);
    cut(ctx,"M-10 -19H-7V-15H-10Z",STEEL);
    cut(ctx,"M-6 -23L1 -24L6 -22L8 -18L6 -14L8 -6L4 -7L2 -5L-1 -11L-6 -5L-7 -8L-13 -7L-10 -13Z",second ? JADE : BONE,INK,1.5);
    cut(ctx,"M-7 -19H-4L-6 -13L-7 -9L-12 -7L-9 -13ZM1 -19H5V-16H2Z",second ? STEEL : JADE);
    cut(ctx,"M-7 -12L5 -13L6 -10H-1L-5 -8L-8 -9Z",IRON);
    ctx.save();
    ctx.translate(-5,-22);
    ctx.rotate(Math.sin(t*7)*.09-speed*.12);
    cut(ctx,"M1 -2L-4 -3L-8 -1H-13L-20 -5L-22 -5L-17 1L-22 1L-16 4H-10L-5 1L1 2Z",FIRE,INK,1);
    cut(ctx,"M-20 -4L-13 -1H-8L-12 1H-15Z",AMBER);
    ctx.restore();
    diver(ctx,-7,-34,second ? partner : blocks);
    cut(ctx,"M-7 -23L1 -21L7 -23L7 -20L1 -17L-6 -20Z",FIRE,INK,.85);

}


export function drawHero(ctx, p, time){

    if(p.hp <= 0) return;
    const weapon = WEAPONS[p.weapon] || WEAPONS.sabre;
    const attack = p.attack > 0;
    const vault = attack && p.style === "vault";
    const finish = attack && p.style === "finish";
    const progress = Math.min(1,Math.max(0,1-(p.attack || 0)/weapon.window));
    const sweep = progress*progress*(3-2*progress);
    const speed = Math.min(1,Math.abs(p.vx || 0)/200);
    const gait = p.grounded ? Math.sin(time*17)*speed : .65;
    const face = (attack ? p.swingFace || p.face : p.face) < 0 ? -1 : 1;
    ctx.save();
    ctx.lineJoin = "bevel";
    ctx.lineCap = "square";
    ctx.translate(Math.round(p.x+p.w/2),Math.round(p.y+p.h));
    ctx.scale(face*p.w/22,p.h/34);
    if(p.dash > 0) ctx.transform(1,0,-.36,.79,0,0);
    else if(finish) ctx.transform(1,0,-.11*sweep,.95,0,0);
    else if(vault) ctx.transform(1,0,.07,.89,0,-2);
    boot(ctx,-4,-8,vault ? .9 : gait*.49,IRON);
    boot(ctx,2,-8,vault ? -.72 : -gait*.49,JADE);
    ctx.translate(0,-Math.abs(gait)*.9);
    if(!attack) grip(ctx,p.weapon,-5,-16,-2.13+Math.sin(time*5)*speed*.08);
    heroTorso(ctx,Boolean(p.slot),time,speed);
    if(attack){

        let angle = p.chain === 2 ? 1.27-2.80*sweep : -1.74+2.89*sweep;
        let handX = 6+3*Math.sin(progress*Math.PI), handY = -16;
        if(vault){

            angle = Math.PI*(.47+.05*sweep);
            handX = 3;
            handY = -9;

        } else if(finish){

            angle = -2.48+3.62*sweep;
            handX += 2;
            handY += 2*sweep;

        } else if(p.weapon === "pike"){

            angle = p.chain === 2 ? .23-.4*sweep : -.22+.36*sweep;
            handX += -4+13*Math.sin(Math.PI*progress);

        }
        heroArm(ctx,handX,handY);
        grip(ctx,p.weapon,handX,handY,angle,vault && p.weapon === "pike" ? .76 : 1);

    } else {

        heroArm(ctx,-3,-16);
        cut(ctx,"M-5 -18H-2L0 -16L-2 -14H-5Z",BONE,INK,.9);

    }
    ctx.restore();

}


const flash = {x:INK,d:"#d88055",m:AMBER,s:BONE,b:"#fff6d8",o:"#fff6d8",r:FIRE,a:"#ffffff",t:BONE};
const heated = {...blocks,o:AMBER,r:FIRE};
const partner = {...blocks,t:AMBER};


function deadFoot(ctx,x,y,angle,p){

    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    cut(ctx,"M-2 -1H3L2 5L4 8H7V10H0L-2 7V4L-4 1Z",p.m,p.x,1.6);
    cut(ctx,"M0 3L2 4V7H0Z",p.b);
    ctx.restore();

}


function husk(ctx,e,t,p){

    const warn = e.mode === "warn", strike = e.mode === "strike";
    const walk = Math.sin(t*7)*.32;
    deadFoot(ctx,-4,-10,-walk,p);
    deadFoot(ctx,4,-10,walk,p);
    ctx.transform(1,0,warn ? .18 : strike ? -.23 : -.035,warn ? .93 : 1,0,0);
    // The drowned riveter drags one loose arm behind the intact shoulder.
    cut(ctx,"M-8 -32L-3 -35L2 -32H6L9 -26L5 -23L5 -18L8 -12L3 -13L0 -10L-3 -14L-9 -12L-8 -18L-12 -20L-10 -26Z",p.d,p.x,1.9);
    cut(ctx,"M-7 -29L-2 -32L3 -29L5 -28L1 -26L-3 -28L-7 -25ZM-5 -23L3 -26L4 -23L-2 -21ZM-3 -18L2 -21L1 -18Z",p.b);
    cut(ctx,"M-7 -32L-10 -29L-12 -21L-14 -20L-14 -17L-11 -18L-10 -21L-7 -25Z",p.m,p.x,1.3);
    ctx.save();
    ctx.translate(5,-27);
    ctx.rotate(warn ? -.96 : strike ? -.32 : .35);
    cut(ctx,"M-2 -2H2L7 3L14 2L16 -1V3L13 6H6L1 3Z",p.s,p.x,1.7);
    ctx.restore();
    ctx.save();
    ctx.translate(-5,-44);
    ctx.rotate(warn ? -.21 : strike ? .16 : -.05);
    drowned(ctx,0,0,p);
    ctx.restore();

}


function moth(ctx,e,t,p){

    const warn = e.mode === "warn";
    ctx.translate(0,-19+Math.sin(t*3)*.85);
    // An abandoned breathing mask sits between two torn, windowed fins.
    for(const side of [-1,1]){

        ctx.save();
        ctx.scale(side,1);
        ctx.rotate((warn ? -.24 : -.06)+Math.sin(t*(warn ? 16 : 8))*.18);
        cut(ctx,"M1 -1L5 -8L14 -15H21L19 -9L16 -7L17 -4L13 -1L15 2L10 5L8 4L9 9L4 8L2 4Z",p.d,p.x,2);
        cut(ctx,"M5 -3L14 -12H18L15 -8L10 -5L8 -2ZM7 1L13 -2L11 2L7 4Z",p.s);
        cut(ctx,"M13 -9H16L15 -7H12Z",p.o);
        ctx.restore();

    }
    cut(ctx,"M-4 -8L0 -9L5 -7L6 -2L3 2L4 8L1 14L-1 16L-2 9L-4 6L-3 1L-6 -2Z",p.m,p.x,1.9);
    cut(ctx,"M-4 -5L1 -7L4 -5V-2L1 1L-2 -1L-4 0Z",p.b);
    cut(ctx,"M-3 -4H0V-2H-3ZM1 -5H4L3 -2H1Z",p.x);
    cut(ctx,"M-2 4L3 3V6L0 8L-2 7Z",p.o);
    cut(ctx,"M-4 -7L-8 -12V-15L-6 -12L-2 -9ZM1 -8L5 -15L6 -12L3 -7Z",p.b,p.x,.7);

}


function gravedigger(ctx,e,t,p){

    const warn = e.mode === "warn", strike = e.mode === "strike";
    deadFoot(ctx,-6,-10,Math.sin(t*5)*.19,p);
    deadFoot(ctx,6,-10,-Math.sin(t*5)*.19,p);
    ctx.transform(1,0,warn ? .08 : strike ? -.13 : 0,strike ? .85 : 1,0,0);
    cut(ctx,"M-12 -35L-5 -39L4 -37L8 -33L11 -24L10 -20L13 -11L7 -12L5 -8L-1 -12L-8 -9L-9 -14L-14 -13L-12 -20L-14 -26Z",p.d,p.x,2);
    cut(ctx,"M-9 -35L-4 -36L3 -33L7 -24L3 -23L-1 -30L-7 -29Z",p.s);
    cut(ctx,"M-4 -25L5 -27L7 -17L3 -14L-5 -15Z",p.m);
    cut(ctx,"M-3 -21H4L3 -19H-2Z",p.b);
    worker(ctx,-6,-48,p);
    ctx.save();
    ctx.translate(8,-23);
    ctx.rotate(warn ? -1.8 : strike ? .63 : -.57+Math.sin(t*2)*.055);
    cut(ctx,"M-12 -1H12V1H-12Z",p.b,p.x,1.2);
    cut(ctx,"M10 -5L16 -8H25V-3L21 -2L19 2L15 5H9L12 0Z",p.m,p.x,1.4);
    cut(ctx,"M11 3L16 2L21 -4H25L21 0L18 5H10Z",p.b);
    ctx.restore();
    cut(ctx,"M4 -27H7L10 -23L8 -20H5L2 -23Z",p.s,p.x,1.3);

}


function sexton(ctx,e,t,p){

    const warn = e.mode === "warn", strike = e.mode === "strike";
    const slam = e.move === "slam", knell = e.move === "knell";
    deadFoot(ctx,-7,-10,0,p);
    deadFoot(ctx,5,-10,-.14,p);
    const lean = e.move === "charge" ? (warn ? .15 : -.22) : 0;
    if(warn || strike) ctx.transform(1,0,lean,slam && strike ? .82 : 1,0,0);
    cut(ctx,"M-14 -33L-8 -37L2 -35L9 -36L14 -30V-22L10 -24L9 -18L13 -10L7 -12L5 -7L0 -13L-7 -8L-8 -12L-15 -10L-12 -20L-16 -20Z",p.d,p.x,1.7);
    cut(ctx,"M-9 -30L-6 -32L6 -30L8 -28L-1 -27L-8 -28ZM-8 -24L4 -27L6 -24L-5 -21ZM-6 -19L4 -22L2 -18L-4 -16Z",p.s);
    cut(ctx,"M-1 -25L3 -27L5 -24L2 -21L-1 -22Z",p.o);
    cut(ctx,"M-13 -29H-10V-18H-8V-14H-11L-13 -18Z",p.m);
    cut(ctx,"M-12 -29H-9V-27H-12ZM-13 -25H-10V-23H-13ZM5 -16H8V-14H5Z",p.b);
    cut(ctx,"M2 -15L5 -18H8L7 -15L3 -13Z",p.r);
    ctx.save();
    ctx.translate(-13,-50);
    ctx.rotate(knell && (warn || strike) ? Math.sin(t*(strike ? 15 : 7))*.22 : -.045);
    ctx.scale(1.42,1.13);
    bell(ctx,0,0,p);
    ctx.restore();
    // A counterweight swings from the foreman's industrial bell arm.
    ctx.save();
    ctx.translate(10,-27);
    const angle = slam ? (warn ? -2.7 : -.02) : knell ? (warn ? -1.03 : .48) : (warn ? .3 : -.52);
    ctx.rotate(warn || strike ? angle : -.28+Math.sin(t*2.5)*.13);
    cut(ctx,"M-3 -2L0 -4L4 -1L5 5L8 7L6 10L2 7Z",p.m,p.x,1.5);
    cut(ctx,"M6 7L9 8L10 12H8L7 10H6ZM9 12H12L13 15H11Z",p.b,p.x,.8);
    cut(ctx,"M6 16L9 13H14L18 16V22L15 26H9L5 23Z",p.m,p.x,1.8);
    cut(ctx,"M7 17L10 15H14L12 18H8ZM7 22L10 24H14L12 25H9Z",p.b);
    cut(ctx,"M11 18H15L14 21H10Z",p.o);
    ctx.restore();

}


function widow(ctx,e,t,p){

    const warn = e.mode === "warn", strike = e.mode === "strike", dive = e.move === "dive";
    if(dive && strike) ctx.transform(1,0,-.19,.82,0,0);
    for(const side of [-1,1]){

        ctx.save();
        ctx.scale(side,1);
        ctx.translate(3,-26);
        const spread = dive ? (warn ? .21 : -.11) : (warn ? -.16 : -.08);
        ctx.rotate(warn || strike ? spread : Math.sin(t*2.8+side)*.055);
        cut(ctx,"M0 1L5 -5L13 -12L18 -9L20 1L17 9L21 20L21 23L18 19L14 9L16 1L14 -7L8 -2L4 5Z",p.d,p.x,1.6);
        cut(ctx,"M2 6L12 0L17 3L16 11L21 15L20 24L24 26L20 26L17 23V17L13 13L14 6L12 4L5 10Z",p.m,p.x,1.6);
        cut(ctx,"M6 -4L13 -10L15 -9L10 -5L8 -2ZM13 1L16 3L15 6L13 4Z",p.b);
        ctx.restore();

    }
    cut(ctx,"M-7 -31L-3 -34L4 -33L9 -27L5 -22L10 -17L9 -9L5 -6L2 -2L0 0L-2 -5L-7 -3L-6 -9L-11 -8L-9 -14L-10 -19L-5 -24Z",p.d,p.x,1.8);
    cut(ctx,"M-5 -18L0 -22L4 -20L6 -17L3 -16L0 -18L-4 -15ZM-6 -13L0 -15L5 -14L2 -12L-3 -10Z",p.s);
    cut(ctx,"M-4 -10L0 -12L3 -11L0 -7Z",p.o);
    cut(ctx,"M-6 -24L-1 -26L5 -24L6 -20L2 -18L-5 -20Z",p.x);
    cut(ctx,"M-4 -24L0 -25L4 -23L2 -22L-4 -22ZM-3 -20H3L1 -19Z",p.s);
    cut(ctx,"M-4 -22H2V-20H-3Z",p.o);
    ctx.save();
    ctx.translate(dive && warn ? 0 : 1,-44);
    ctx.rotate(warn ? -.10 : .055*Math.sin(t*2));
    // Slashed funeral veil and four rivet eyes frame the pointed bone jaw.
    cut(ctx,"M-9 4L-6 -2L0 -5L7 -2L10 3L10 11L12 15L8 13L8 19L3 13L-3 14L-8 18L-7 13L-12 15L-9 9Z",p.d,p.x,1.8);
    cut(ctx,"M-7 4L-5 1L-2 0L-4 5L-6 9ZM4 -1L8 1L9 6L6 4Z",p.s);
    veil(ctx,-7,0,p);
    ctx.restore();

}


function saint(ctx,e,t,p){

    const warn = e.mode === "warn", strike = e.mode === "strike";
    if((warn || strike) && e.move === "charge") ctx.transform(1,0,warn ? .12 : -.21,.92,0,0);
    if(strike && e.move === "slam") ctx.scale(1.05,.80);
    for(const side of [-1,1]){

        ctx.save();
        ctx.translate(0,-30);
        ctx.scale(side,1);
        const open = e.move === "cinders" || e.move === "volley";
        ctx.rotate(warn || strike ? (open ? -.21 : .19) : Math.sin(t*1.9)*.06);
        // Three torn furnace vanes fan out from the hot shoulder bearing.
        cut(ctx,"M3 2L7 -5L15 -11L20 -21L23 -23L22 -13L17 -6L23 -12L26 -13L24 -6L17 1L22 -1L19 4L11 8L13 4L6 8Z",p.d,p.x,1.6);
        cut(ctx,"M6 1L12 -7L18 -11L20 -16L20 -12L15 -6ZM12 2L22 -8L21 -5L16 1Z",p.s);
        cut(ctx,"M3 -1L6 -4H9L8 -1L5 1Z",p.o);
        ctx.restore();

    }
    cut(ctx,"M-8 -34L-4 -36L3 -36L8 -33L10 -27L7 -20L9 -10L15 -2L10 -3L10 0L5 -2L1 -8L-1 -2L-5 -3L-9 0L-8 -5L-14 -3L-11 -10L-9 -18L-11 -24Z",p.d,p.x,1.8);
    cut(ctx,"M-7 -30L-2 -33L4 -31L6 -28L2 -26L-3 -28ZM-6 -22L4 -26L6 -23L-3 -20ZM-5 -16L3 -21L3 -17L-2 -13Z",p.s);
    cut(ctx,"M-4 -28L0 -31L5 -28L6 -24L2 -21L-3 -23Z",p.x);
    cut(ctx,"M-3 -27L0 -29L1 -25L3 -27L4 -25L1 -22L-2 -24Z",p.o);
    cut(ctx,"M0 -26L1 -24L2 -25L1 -23Z",p.a);
    cut(ctx,"M-9 -25H-7L-8 -13L-10 -9V-13Z",p.m);
    cut(ctx,"M0 -17L3 -21V-15L5 -10L5 -6L2 -10L0 -7L-2 -8Z",p.b);
    ctx.save();
    ctx.translate(0,-39);
    ctx.rotate((warn && e.move === "cinders") ? t*.65 : -.2);
    for(let ray = 0; ray < 7; ray++){

        ctx.rotate(Math.PI*2/7);
        cut(ctx,"M-2 -9L-2 -12L1 -14L1 -17L3 -16L2 -10Z",p.o,p.x,1);
        cut(ctx,"M-2 -11L0 -13V-11Z",p.a);

    }
    ctx.restore();
    faceplate(ctx,-6,-43,p);

}


const creatures = {
    husk:[husk,31,44], moth:[moth,43,35], gravedigger:[gravedigger,37,48],
    sexton:[sexton,39,50], widow:[widow,49,49], saint:[saint,49,55]
};


export function drawEnemy(ctx,e,time){

    const actor = creatures[e.kind];
    if(!actor || e.hp <= 0) return;
    const hurt = e.hit > .035, warn = e.mode === "warn";
    const palette = hurt ? flash : warn ? heated : blocks;
    ctx.save();
    ctx.lineJoin = "bevel";
    ctx.translate(Math.round(e.x+e.w/2),Math.round(e.y+e.h));
    ctx.scale((e.face < 0 ? -1 : 1)*e.w/actor[1],e.h/actor[2]);
    if(hurt) ctx.translate(-2,1);
    if(e.mode === "recover") ctx.transform(1,0,.09,.93,0,0);
    actor[0](ctx,e,time+(e.phase || 0),palette);
    ctx.restore();

}
