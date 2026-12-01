// The foundry is printed on two half-resolution plates. Only the water and drifting ash
// change between frames, so even the large cranes and wheels cost two blits during play.
const W = 544, H = 270;
const PALETTES = [
    {sky:"#284b52", haze:"#527673", glow:"#9fae91", far:"#456968", back:"#345757", iron:"#2c494a", face:"#385656", side:"#273f42", rim:"#71877a", ember:"#bc7452", rock:"#192e32", block:"#274246", edge:"#e1d8ac"},
    {sky:"#253e51", haze:"#567b84", glow:"#a4b5aa", far:"#436571", back:"#354f60", iron:"#2c4453", face:"#385665", side:"#293c4b", rim:"#768e90", ember:"#be785b", rock:"#1c2936", block:"#2b4051", edge:"#d9dfc9"},
    {sky:"#403f45", haze:"#797972", glow:"#c2b496", far:"#626c67", back:"#4e5552", iron:"#424947", face:"#525b53", side:"#353d3c", rim:"#8f9681", ember:"#c77a50", rock:"#272c2c", block:"#3b4642", edge:"#e4d4ae"}
];
const SURFACE = 221;
let cached;


function randomSource(seed){

    let n = seed >>> 0;
    return () => {

        n = (Math.imul(n,1664525) + 1013904223) >>> 0;
        return n / 4294967296;

    };

}


function rect(g, color, x, y, w, h){

    g.fillStyle = color;
    g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));

}


function shape(g, color, ...xy){

    g.beginPath();
    g.moveTo(xy[0],xy[1]);
    for(let i = 2; i < xy.length; i += 2)
        g.lineTo(xy[i],xy[i+1]);
    g.closePath();
    g.fillStyle = color;
    g.fill();

}


function beam(g, color, x1, y1, x2, y2, thickness){

    const length = Math.hypot(x2-x1,y2-y1);
    if(!length)
        return;
    const dx = -(y2-y1)*thickness/(2*length);
    const dy = (x2-x1)*thickness/(2*length);
    shape(g,color,x1+dx,y1+dy,x2+dx,y2+dy,x2-dx,y2-dy,x1-dx,y1-dy);

}


function disc(g, color, x, y, radius){

    // A stepped rim stays sharp against the paper grain, even when scaled up.
    for(let j = -radius; j <= radius; j++){

        const span = Math.floor(Math.sqrt(radius*radius-j*j));
        rect(g,color,x-span,y+j,span*2+1,1);

    }

}


function pipe(g, p, x, y, height, width){

    rect(g,p.side,x,y,width,height);
    rect(g,p.face,x+2,y+1,Math.max(1,width*.38),height-1);
    for(let i = 3; i < height; i += 20){

        rect(g,p.iron,x-1,y+i,width+2,3);
        rect(g,p.rim,x-1,y+i,width+2,1);

    }

}


function bridge(g, p, x, y, width, depth){

    const bays = Math.ceil(width/19);
    const size = width/bays;
    for(let i = 0; i < bays; i++){

        const a = x+i*size;
        beam(g,p.face,a,y+1,a+size,y+depth,2);
        beam(g,p.iron,a,y+depth,a+size,y+1,2);

    }
    rect(g,p.iron,x,y,width,3);
    rect(g,p.side,x,y+depth,width,3);

}


function crane(g,p,x,foot,size,facing){

    g.save();
    g.translate(x,foot);
    g.scale(size*facing,size);
    beam(g,p.iron,-13,0,0,-94,6);
    beam(g,p.face,15,0,0,-94,4);
    for(let i = 0; i < 4; i++){

        const y = -14 - i*18;
        const w = 11-i*2;
        beam(g,p.face,-w,y,w-2,y-18,2);

    }
    beam(g,p.iron,-22,-70,74,-112,5);
    beam(g,p.face,-21,-76,73,-117,2);
    beam(g,p.rim,0,-98,73,-116,1);
    for(let i = 0; i < 8; i++){

        const bx = -17+i*12, by = -73-i*5;
        beam(g,p.iron,bx,by,bx+6,by-8,2);

    }
    rect(g,p.side,-21,-80,23,12);
    rect(g,p.rim,-19,-79,6,4);
    rect(g,p.iron,70,-113,1,49);
    rect(g,p.iron,73,-114,1,50);
    shape(g,p.side,65,-63,79,-63,77,-57,68,-57);
    g.restore();

}


function wheel(g,p,x,y,r){

    for(let i = 0; i < 12; i++){

        const a = Math.PI*i/6, dx = Math.cos(a), dy = Math.sin(a);
        beam(g,p.side,x+dx*(r-2),y+dy*(r-2),x+dx*(r+4),y+dy*(r+4),r*.17);

    }
    disc(g,p.iron,x,y,r);
    disc(g,p.rim,x,y,r-3);
    disc(g,p.face,x,y,r-5);
    disc(g,p.back,x,y,r-9);
    for(let i = 0; i < 7; i++){

        const a = Math.PI*2*i/7+.21, dx = Math.cos(a), dy = Math.sin(a);
        beam(g,p.iron,x+dx*4,y+dy*4,x+dx*(r-7),y+dy*(r-7),4);

    }
    disc(g,p.side,x,y,8);
    disc(g,p.rim,x,y,4);

}


function oven(g,p,x,y,scale){

    g.save();
    g.translate(x,y);
    g.scale(scale,scale);
    pipe(g,p,-12,-106,45,18);
    pipe(g,p,22,-92,41,10);
    shape(g,p.iron,-55,0,-55,-47,-44,-49,-31,-77,22,-77,35,-67,48,-47,56,-46,56,0);
    shape(g,p.face,-50,-45,-36,-53,-27,-72,-2,-72,-2,-48,-12,-40,-12,0,-50,0);
    rect(g,p.side,-55,-47,111,4);
    rect(g,p.rim,-55,-49,111,2);
    shape(g,p.side,-22,0,-22,-23,-11,-34,15,-34,24,-25,24,0);
    shape(g,p.ember,-16,0,-16,-20,-8,-28,10,-28,17,-20,17,0);
    for(let i = -12; i <= 13; i += 6)
        rect(g,p.side,i,-28,3,30);
    for(let i = -42; i < 45; i += 13)
        rect(g,p.rim,i,-41,2,1);
    g.restore();

}


function reservoir(g,p,x,y){

    rect(g,p.iron,x-69,y-69,138,69);
    rect(g,p.face,x-73,y-73,146,6);
    for(let col = 0; col < 3; col++){

        const left = x-61+col*42;
        rect(g,p.side,left,y-62,32,57);
        for(let slat = 0; slat < 6; slat++)
            rect(g,p.face,left+1,y-60+slat*8,30,3);
        rect(g,p.rim,left+2,y-13,2,26+col*3);
        rect(g,p.haze,left+8,y-9,4,18);
        rect(g,p.rim,left+19,y-7,1,18);

    }
    pipe(g,p,x-81,y-83,86,10);
    wheel(g,p,x+62,y-82,23);

}


function hoist(g,p,x,y){

    bridge(g,p,x-84,y-99,143,8);
    for(const side of [-1,1]){

        const base = x+side*57;
        rect(g,p.iron,base,y-99,6,100);
        beam(g,p.face,base,y-80,base-side*21,y-96,4);
        rect(g,p.rim,base,y-97,1,96);

    }
    rect(g,p.side,x-14,y-95,1,33);
    rect(g,p.iron,x+19,y-95,2,33);
    rect(g,p.iron,x-18,y-62,46,5);
    rect(g,p.iron,x-20,y-30,49,6);
    for(let i = 0; i < 6; i++)
        rect(g,p.face,x-15+i*8,y-59,3,29);
    rect(g,p.iron,x+41,y-92,1,59);
    rect(g,p.side,x+36,y-34,11,24);

}


function hulk(g,p,x,y){

    shape(g,p.iron,x-95,y-47,x-66,y-40,x+55,y-40,x+98,y-53,x+72,y-12,x+51,y,x-50,y,x-77,y-17);
    shape(g,p.face,x-90,y-42,x-66,y-36,x+56,y-36,x+91,y-46,x+78,y-36,x+55,y-30,x-65,y-30);
    rect(g,p.iron,x-10,y-73,34,33);
    rect(g,p.face,x-15,y-76,44,4);
    rect(g,p.rim,x-7,y-68,6,6);
    rect(g,p.rim,x+5,y-68,6,6);
    beam(g,p.side,x-50,y-40,x-57,y-103,3);
    beam(g,p.face,x-57,y-103,x+18,y-74,1);
    for(let i = -55; i <= 55; i += 14)
        rect(g,p.side,x+i,y-25,4,4);

}


function sky(g,p,random){

    const gradient = g.createLinearGradient(0,0,0,H);
    gradient.addColorStop(0,p.sky);
    gradient.addColorStop(.65,p.haze);
    gradient.addColorStop(1,p.side);
    g.fillStyle = gradient;
    g.fillRect(0,0,W,H);
    const sunX = 90 + Math.floor(random()*390), sunY = 47 + Math.floor(random()*28);
    disc(g,p.glow,sunX,sunY,24);
    for(let i = 0; i < 30; i++){

        const x = Math.floor(random()*W), y = 12+Math.floor(random()*105);
        g.globalAlpha = .11+random()*.13;
        rect(g,p.glow,x,y,5+Math.floor(random()*30),1+Math.floor(random()*2));

    }
    g.globalAlpha = 1;

    // Broken bands of sea fog drift between the skyline and its stacks.
    g.globalAlpha = .14;
    for(let i = 0; i < 11; i++){

        const x = random()*W, y = 80+random()*79;
        shape(g,p.glow,x,y,x+10,y-2,x+27,y-2,x+38,y-5,x+64,y-5,x+75,y-2,x+92,y-2,x+99,y);

    }
    g.globalAlpha = 1;
    // Distance is compressed into three values so chimneys stay behind actors.
    for(let x = -10; x < W; x += 53){

        const y = 107+Math.floor(random()*30);
        shape(g,p.far,x,y+15,x+9,y+15,x+18,y,x+34,y,x+43,y+12,x+58,y+12,x+58,188,x,188);
        const tall = 16+Math.floor(random()*38);
        rect(g,p.far,x+13,y-tall,8,tall+10);
        rect(g,p.far,x+12,y-tall,10,4);
        rect(g,p.far,x+39,y-11,4,17);

    }
    rect(g,p.far,0,166,W,62);
    for(let x = -5; x < W; x += 70){

        const y = 159 + Math.floor(random()*19);
        rect(g,p.back,x,y,61,42);
        shape(g,p.back,x-4,y,x+9,y-11,x+49,y-11,x+64,y);
        for(let i = 0; i < 4; i++)
            rect(g,p.far,x+6+i*11,y+5,5,4);

    }
    rect(g,p.back,0,195,W,40);
    rect(g,p.haze,0,202,W,2);
    rect(g,p.sky,0,204,W,66);
    for(let i = 0; i < 60; i++)
        rect(g,p.back,random()*W,205+random()*55,4+random()*17,1);

}


function works(g,p,random,layout){

    const x = 210 + Math.floor(random()*83);
    const foot = 203;
    switch(layout){

        case "kiln":
            oven(g,p,x,foot,1.33);
            oven(g,p,x+182,foot,.68);
            bridge(g,p,x-122,foot-53,83,5);
            break;
        case "gantry":
            crane(g,p,x-62,foot,1.27,1);
            crane(g,p,x+128,foot,.74,-1);
            bridge(g,p,x-145,foot-8,365,6);
            break;
        case "sluice":
            reservoir(g,p,x,foot);
            reservoir(g,p,x+207,foot+12);
            break;
        case "lift":
            hoist(g,p,x,foot);
            crane(g,p,x+154,foot,.82,-1);
            break;
        case "arena":
            wheel(g,p,x+8,foot-73,53);
            shape(g,p.iron,x-48,foot,x-3,foot-68,x+9,foot-68,x-21,foot);
            shape(g,p.face,x+53,foot,x+13,foot-68,x+4,foot-68,x+32,foot);
            oven(g,p,x+173,foot,.8);
            break;
        case "haven":
            hulk(g,p,x,foot);
            crane(g,p,x+166,foot,.61,-1);
            break;
        default:
            bridge(g,p,x-183,foot-52,366,15);
            for(let i = -2; i <= 2; i++){

                const a = x+i*79;
                rect(g,p.iron,a,foot-34,8,41);
                beam(g,p.iron,a-11,foot-36,a+4,foot-20,5);
                beam(g,p.face,a+20,foot-36,a+5,foot-20,4);

            }
            hoist(g,p,x+130,foot-52);
            break;

    }
    // Roof trusses, suspension brackets and a dead signal light enclose the machine hall.
    const indoor = ["arena","lift","kiln","sluice"].includes(layout);
    const bracket = 42 + Math.floor(random()*23);
    const hanging = 22 + Math.floor(random()*27);
    if(indoor){

        rect(g,p.iron,0,0,W,5);
        shape(g,p.side,0,0,bracket+23,0,bracket+15,8,bracket,8,12,28,12,46,0,53);
        shape(g,p.iron,W,0,W-bracket-4,0,W-bracket-4,7,W-39,12,W-15,37,W-15,49,W,59);
        beam(g,p.face,W-69,5,W-12,44,3);
        rect(g,p.side,W-68,5,2,hanging);
        rect(g,p.iron,W-72,5+hanging,9,4);
        rect(g,p.ember,W-70,9+hanging,5,2);

    }
    else{

        beam(g,p.iron,0,7,42,20,2);
        beam(g,p.iron,42,20,100,23,2);
        beam(g,p.iron,100,23,161,14,2);
        beam(g,p.iron,161,14,210,0,2);
        rect(g,p.iron,98,22,2,7);
        rect(g,p.rim,97,29,4,4);

    }
    rect(g,p.side,0,SURFACE,W,49);
    rect(g,p.iron,0,SURFACE+2,W,2);
    for(let i = 0; i < 65; i++)
        rect(g,p.face,random()*W,SURFACE+7+random()*40,random()*14+2,1);

}


function plate(ctx){

    const canvas = typeof OffscreenCanvas === "function" ? new OffscreenCanvas(W,H) : ctx.canvas.ownerDocument.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    return canvas;

}


export function drawBackdrop(ctx,region,camera,time,width,height,roomSeed = 1,layout = "crossing"){

    const p = PALETTES[region] || PALETTES[0];
    const key = [region,roomSeed,layout].join("/");
    if(cached?.key !== key){

        const distant = plate(ctx), close = plate(ctx);
        const random = randomSource(roomSeed);
        sky(distant.getContext("2d"),p,random);
        works(close.getContext("2d"),p,random,layout);
        cached = {key,distant,close};

    }
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.scale(width/480,height/H);
    for(const [layer,rate] of [[cached.distant,.055],[cached.close,.17]]){

        const offset = -Math.round(camera*rate)%W;
        ctx.drawImage(layer,offset,0);
        if(offset+W < 480)
            ctx.drawImage(layer,offset+W,0);

    }
    for(let i = 0; i < 12; i++){

        const x = ((i*53+roomSeed%83+Math.floor(time*(2+i%3))-Math.round(camera*.25))%480+480)%480;
        const y = 60+(i*17+Math.floor(2*Math.sin(time*.7+i)))%117;
        rect(ctx,p.rim,x,y,1,1);

    }
    for(let i = 0; i < 14; i++){

        const x = ((i*47+Math.round(time*(2+i%4))-Math.round(camera*.3))%480+480)%480;
        rect(ctx,p.rim,x,SURFACE+7+i%5*5,4+i%6,1);

    }
    ctx.restore();

}


export function drawPlatform(ctx,floor,region){

    const p = PALETTES[region] || PALETTES[0];
    const {x,y,w,h} = floor;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x,y,w,h);
    ctx.clip();
    rect(ctx,p.rock,x,y,w,h);
    if(floor.kind === "ledge"){

        rect(ctx,p.block,x,y+4,w,5);
        for(let dx = 6; dx < w; dx += 26){

            rect(ctx,p.edge,x+dx,y+5,2,2);
            rect(ctx,p.rock,x+dx+5,y+5,13,2);

        }
        rect(ctx,p.side,x,y+h-3,w,1);
        rect(ctx,p.rim,x+2,y+3,4,h-5);
        rect(ctx,p.rim,x+w-6,y+3,4,h-5);

    }
    else{

        for(let row = 0; row*17+5 < h; row++){

            for(let dx = -(row%2)*30; dx < w; dx += 60){

                const bx = Math.round(x+dx+1), by = Math.round(y+6+row*17);
                rect(ctx,p.block,bx,by,56,13);
                rect(ctx,p.side,bx,by,56,2);
                if((Math.floor(dx/30)+row)%3 === 0)
                    rect(ctx,p.rock,bx+36,by+7,12,2);

            }

        }

    }
    rect(ctx,p.edge,x,y,w,3);
    for(let dx = 17; dx < w; dx += 51)
        rect(ctx,p.face,x+dx,y,2,3);
    ctx.restore();

}
