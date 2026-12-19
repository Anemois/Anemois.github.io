// Two painted cels scroll behind the inked playfield. Author at card scale and
// rasterize at twice that resolution to keep the curves smooth in full screen.
import {randomSource} from "./labyrinth.js";
import {CELL, ROCK, LEDGE, SPIKE, cell} from "./physics.js";

const W = 544, H = 270, INK = "#302440";
const WINGS = [
    {
        sky:"#f7bb9e", horizon:"#ffddad", light:"#fff0c5", cloud:"#ffe0ba",
        far:"#dfb7c2", hill:"#c3a7be", shore:"#b399b1", water:"#d8bbbe",
        body:"#b399aa", shade:"#9b839c", rim:"#d8b9af", lamp:"#f1cd9b",
        floor:"#9d6873", soil:"#80586c", cap:"#eaa778", lip:"#ffe9b1"
    },
    {
        sky:"#49848f", horizon:"#9ed5bf", light:"#edebc4", cloud:"#9acac2",
        far:"#81b1ae", hill:"#74a3a9", shore:"#658f9b", water:"#90bcb1",
        body:"#7299a0", shade:"#5e818d", rim:"#a9c2ae", lamp:"#d7dbad",
        floor:"#587b81", soil:"#526677", cap:"#a6c7ab", lip:"#f0e5b2"
    },
    {
        sky:"#e59791", horizon:"#ffc09a", light:"#ffdfae", cloud:"#efb4a5",
        far:"#d9999e", hill:"#be8e9e", shore:"#ab8394", water:"#d8a398",
        body:"#b18793", shade:"#9a7485", rim:"#d9a997", lamp:"#f5c48b",
        floor:"#a76565", soil:"#84556d", cap:"#e99465", lip:"#ffe1a0"
    }
];

// Which landmark stands far behind each kind of room.
const BEHIND = {crane:"gantry", flood:"sluice", lift:"lift", casting:"kiln", rails:"crossing", stair:"lift", boiler:"kiln",
    gallery:"crossing", vents:"kiln", chamber:"haven", arena:"arena", dock:"haven", vault:"sluice"};
const SCALE = 1.5;
let cached, terrain;


function paint(g, d, color, edge, weight = 2){

    const path = new Path2D(d);
    if(color){

        g.fillStyle = color;
        g.fill(path,"evenodd");

    }
    if(edge){

        g.lineWidth = weight;
        g.strokeStyle = edge;
        g.stroke(path);

    }

}


function oval(g, x, y, rx, ry, color){

    g.beginPath();
    g.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    g.fillStyle = color;
    g.fill();

}


function cloud(g,x,y,size,color){

    g.save();
    g.translate(x,y);
    g.scale(size,size);
    paint(g,"M-46 8Q-64 8-61 5Q-59 3-43 3Q-44-4-35-6Q-27-9-20-4Q-18-19-1-20Q16-21 22-8Q37-14 44-2Q55-3 62 4Q82 4 82 7Q66 9 48 9Z",color);
    g.restore();

}


function sky(g,p,region,random){

    const sky = g.createLinearGradient(0,0,0,201);
    sky.addColorStop(0,p.sky);
    sky.addColorStop(1,p.horizon);
    g.fillStyle = sky;
    g.fillRect(0,0,W,H);

    const x = 113+random()*285;
    const y = 47+random()*39;
    g.save();
    g.translate(x,y);
    if(region === 1){

        paint(g,"M14-22C0-22-8-11-8 0C-8 12 3 19 15 17C7 28-12 29-22 15C-35-4-20-29 2-28Q9-28 14-22Z",p.light);
        paint(g,"M24-30Q26-23 30-22Q26-20 24-14Q23-20 19-22Q23-24 24-30Z",p.light);

    }
    else
        oval(g,0,0,region === 2 ? 32 : 27,region === 2 ? 30 : 27,p.light);
    g.restore();
    cloud(g,70+random()*35,55+random()*29,.52,p.cloud);
    cloud(g,310+random()*95,45+random()*25,.73,p.cloud);
    cloud(g,x+18,y+18,.31,p.cloud);
    // Rolling banks remain continuous at the edge of the repeated cel.
    paint(g,"M0 162C35 162 53 123 81 123C102 123 111 143 130 141C152 139 173 105 198 106C223 106 235 141 254 145C289 152 292 127 316 126C335 125 346 143 369 141C396 138 405 107 432 108C470 109 491 162 544 162V270H0Z",p.far);
    paint(g,"M0 180C37 180 69 153 93 156C122 159 137 183 163 178C189 171 207 151 236 153C271 156 276 181 307 178C340 176 370 148 397 151C426 154 449 177 468 168C504 154 523 179 544 180V270H0Z",p.hill);
    paint(g,"M0 199C56 200 76 184 117 186C159 188 184 205 217 200C259 195 271 181 316 182C361 184 389 198 429 198C473 198 502 188 544 199V270H0Z",p.shore);
    paint(g,"M0 208Q90 205 168 209T342 208T544 208V270H0Z",p.water);

}


function kiln(g,p){

    // A drooping smokestack leans out over the belly of the oven.
    paint(g,"M-30-55Q-39-78-32-91C-28-102-12-105-13-116Q-13-124-26-132L-12-145Q12-138 11-114C11-91-13-88-12-73L-6-54Z",p.body,p.shade);
    paint(g,"M-30-133Q-24-144-12-147Q-5-147-6-141Q-12-131-23-126Q-29-124-30-133Z",p.shade);
    paint(g,"M-28-78Q-22-73-13-74",null,p.rim,3);
    paint(g,"M-71 3Q-74-27-60-54Q-43-80-4-82Q40-86 60-57Q74-36 64 3ZM-29 3Q-32-31-16-42Q2-56 20-42Q36-29 27 3Z",p.body,p.shade,2.5);
    paint(g,"M-61-51Q-55-66-30-73Q-13-77 9-76Q-33-70-49-51Z",p.rim);
    paint(g,"M-30 1Q-32-31-16-42Q2-57 21-41Q35-29 28 2",null,p.shade,5);
    paint(g,"M-23-5Q-13-12-15-24Q-5-20-7-14Q5-18 6-33Q17-24 14-13Q20-17 21-20Q28-10 20-4Q-2 3-23-5Z",p.lamp);

}


function gantry(g,p){

    // The crane's neck and its dropped hook enclose a single open triangle.
    paint(g,"M-52 4Q-49-31-36-71Q-33-84-42-94L-51-99Q-53-105-45-107Q-26-112-13-109Q48-118 82-143Q91-146 91-139Q74-118 35-104Q8-94-9-86Q-24-58-23-34Q-23-13-9 4ZM-41-4Q-31-10-30-25Q-29-40-25-53Q-37-35-41-4Z",p.body,p.shade,2.6);
    paint(g,"M-29-105Q-7-106 25-113Q51-119 67-128Q34-105-23-99Z",p.rim);
    paint(g,"M-33-88Q-8-95-4-86L-7-76L-29-68Q-38-69-38-77Z",p.shade);
    paint(g,"M-27-85L-14-89L-16-81L-28-77Z",p.lamp);
    paint(g,"M86-138Q82-115 81-82",null,p.shade,2.2);
    paint(g,"M80-85Q88-87 86-79Q83-76 82-72Q84-64 90-68Q94-70 93-76Q102-67 94-60Q83-52 75-61Q68-70 76-78Z",p.body,p.shade,2.1);

}


function sluice(g,p){

    paint(g,"M-92 4Q-87-25-78-47Q-72-62-79-76Q-82-83-71-86L-58-88Q-47-86-48-78Q-50-69-46-64Q-31-49-2-49Q23-49 36-60Q45-66 44-79Q43-88 52-88L66-84Q73-82 70-75Q65-48 73-26L85 4H47Q46-9 40-16Q34-22 23-23Q-8-26-45-24Q-57-21-59 4Z",p.body,p.shade,2.7);
    paint(g,"M-70-82Q-61-84-52-81M49-84Q57-85 65-80",null,p.rim,3);
    paint(g,"M-44-47Q-13-35 36-45",null,p.shade,3.6);
    paint(g,"M-37-21Q-32-20-32-14L-33 8Q-32 13-29 10L-22-19Q-16-21-17-11Q-20 8-18 10Q-15 13-13 5L-9-21Q-5-22-4-19L-6 19H-42Z",p.cloud);
    paint(g,"M12-21Q15-20 14-13L12 4Q13 8 15 4L22-19Q26-19 25-13L21 14H6Z",p.cloud);

}


function lift(g,p){

    // A bent yoke shelters an open cage. The cord is deliberately a single stroke.
    paint(g,"M-62 4Q-49-12-45-47L-38-108Q-37-121-47-133Q-51-140-44-142Q-38-145-32-141Q-23-132-9-134Q27-138 47-146Q55-146 57-139Q57-133 46-129Q20-121-12-118Q-21-100-24-69Q-32-18-21 4Z",p.body,p.shade,2.5);
    paint(g,"M-36-134Q-28-127-11-129L35-137Q9-126-20-125Q-31-125-36-134Z",p.rim);
    paint(g,"M42-132Q41-114 42-96",null,p.shade,2.6);
    paint(g,"M38-98Q42-107 47-97L49-90L64-79Q70-74 68-68L65-39Q66-33 72-31Q74-26 66-25Q39-22 15-29Q9-32 14-36L19-38L21-72Q20-78 28-82L36-89ZM28-74L26-39Q42-34 57-36L60-69Q47-76 28-74Z",p.body,p.shade,2.4);
    paint(g,"M32-81Q42-89 51-80",null,p.rim,3);

}


function crossing(g,p){

    paint(g,"M-129-49Q-113-48-101-49Q-52-48-27-59Q1-71 21-69Q66-67 110-82Q118-85 122-80Q125-72 116-66Q99-52 94-20L91 6L72 5Q76-23 69-36Q58-53 40-47Q11-41-2 2L-21 4Q-17-17-24-28Q-32-44-52-40Q-80-33-87 5L-110 7Q-111-18-123-31Q-133-42-129-49Z",p.body,p.shade,2.5);
    paint(g,"M-119-45Q-63-43-31-54Q2-68 22-66Q50-65 81-71",null,p.rim,3);
    paint(g,"M18-72Q11-83 17-98L28-102Q26-81 31-73Z",p.body,p.shade,2);
    paint(g,"M11-98Q13-103 22-105Q28-106 34-102Q33-97 24-95Q15-93 11-98Z",p.rim,p.shade,1.8);

}


function arena(g,p){

    // Three bent spokes and an off-centre hub give the wheel a hand-drawn silhouette.
    paint(g,"M-64 4Q-36-24-15-64L-4-63Q-6-25-13 3ZM47 2Q35-27 18-59L6-58Q11-15 22 4Z",p.shade);
    g.save();
    g.translate(0,-70);
    g.rotate(-.16);
    paint(g,"M-67-4C-67-42-41-69-2-68C35-69 64-47 68-11C73 27 51 57 19 65C-24 77-61 49-67 9ZM-52-3C-52-33-32-52-3-53C28-56 49-37 53-9C58 19 41 46 13 50C-21 59-50 37-52 7Z",p.body,p.shade,2.5);
    for(let i=0;i<3;i++){

        g.save();
        g.rotate(i*Math.PI*2/3);
        paint(g,"M-6-4Q-7-32-24-48L-16-52Q4-36 8-9Z",p.body,p.shade,2);
        g.restore();

    }
    oval(g,0,0,12,11,p.shade);
    oval(g,-1,-2,7,6,p.rim);
    paint(g,"M-54-28Q-43-54-14-61",null,p.rim,3.5);
    g.restore();

}


function haven(g,p){

    // A beached tender holds a little pilot light beneath its drooping awning.
    paint(g,"M-35-56Q-32-73-39-82Q-45-89-45-97Q-45-108-34-111L-21-112Q-13-110-13-104Q-17-98-25-97Q-25-91-19-86Q-10-77-13-58Z",p.body,p.shade,2);
    paint(g,"M-51-37L-42-65Q-40-72-27-72L18-68Q33-66 34-58L36-37Z",p.body,p.shade,2);
    paint(g,"M-51-63Q-51-72-38-76Q-8-79 40-65Q45-60 41-57Q1-65-37-65Z",p.rim,p.shade,2);
    paint(g,"M-29-60Q-17-62-9-60L-10-43L-33-44ZM-1-59L18-56L21-41L-2-43Z",p.lamp,p.shade,2);
    paint(g,"M-94-52Q-94-56-88-53Q-56-36-19-38Q36-36 80-57Q89-65 93-62Q99-56 85-43Q69-24 64-12Q38 6-5 6Q-69 6-85-27Q-92-39-94-52Z",p.body,p.shade,2.6);
    paint(g,"M-82-43Q-43-22 9-28Q54-31 80-48",null,p.rim,4);
    oval(g,-60,-22,8,7,p.shade);
    oval(g,-60,-22,4,3,p.water);

}


const LANDMARKS = {kiln,gantry,sluice,lift,crossing,arena,haven};


function works(g,p,random,layout){

    const x = 170+random()*215;
    const size = .87+random()*.21;
    const facing = random() < .5 ? -1 : 1;
    g.save();
    g.translate(x,210);
    g.scale(facing*size,size);
    (LANDMARKS[layout] || crossing)(g,p);
    g.restore();
    // A scalloped bank meets the water under the machinery.
    paint(g,"M0 212C26 212 26 208 52 210S91 215 131 211S191 207 225 211S272 212 317 210S389 212 423 211S487 207 523 211Q534 212 544 212V217Q519 215 483 218T400 217T315 218T224 216T143 218T51 216Q25 216 0 217Z",p.shore);

}


function cel(ctx){

    const c = typeof OffscreenCanvas === "function" ? new OffscreenCanvas(W*2,H*2) : ctx.canvas.ownerDocument.createElement("canvas");
    c.width = W*2;
    c.height = H*2;
    const g = c.getContext("2d");
    g.scale(2,2);
    g.lineJoin = g.lineCap = "round";
    return g;

}


export function drawBackdrop(ctx,region,camera,time,width,height,roomSeed = 1,look = "rails"){

    const p = WINGS[region] || WINGS[0];
    const layout = BEHIND[look] || "crossing";
    if(!cached || cached.region !== region || cached.seed !== roomSeed || cached.layout !== layout){

        const skyCel = cel(ctx), worksCel = cel(ctx);
        const random = randomSource(roomSeed);
        sky(skyCel,p,region,random);
        works(worksCel,p,random,layout);
        cached = {region,seed:roomSeed,layout,sky:skyCel.canvas,works:worksCel.canvas};

    }
    ctx.save();
    ctx.scale(width/960,height/540);
    ctx.imageSmoothingEnabled = true;
    for(const [layer,rate] of [[cached.sky,.075],[cached.works,.29]]){

        // A whole-pixel join keeps the sky opaque at the cel's repeat boundary.
        const tileWidth = layer.width;
        const travel = Math.round(camera*rate);
        const offset = -((travel%tileWidth+tileWidth)%tileWidth);
        ctx.drawImage(layer,offset,0);
        if(offset+tileWidth < 960)
            ctx.drawImage(layer,offset+tileWidth,0);

    }
    // Two broad ripples give the water a slow pulse. Their colour is deliberately
    // close to the background so they never resemble platforms.
    ctx.strokeStyle = p.cloud;
    ctx.globalAlpha = .33;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    for(let i=0;i<2;i++){

        const phase = Math.sin(time*.92+i*2.4);
        const x = 308+i*412-camera*.13+phase*5;
        const y = 445+i*8;
        ctx.beginPath();
        ctx.moveTo(x-18-phase*3,y);
        ctx.quadraticCurveTo(x,y+2,x+18+phase*3,y);
        ctx.stroke();

    }
    ctx.restore();

}


// Rock, ledges and spikes are painted once per room, at a little more than screen scale.
function paintTerrain(geo, wing){

    const p = WINGS[wing] || WINGS[0];
    const canvas = typeof OffscreenCanvas === "function" ? new OffscreenCanvas(1,1) : document.createElement("canvas");
    canvas.width = Math.ceil(geo.width*SCALE);
    canvas.height = Math.ceil(geo.height*SCALE);
    const g = canvas.getContext("2d");
    g.scale(SCALE,SCALE);
    g.lineJoin = g.lineCap = "round";
    const at = (c, r) => cell(geo,c,r);
    for(let r = 0; r < geo.rows; r++){

        for(let c = 0; c < geo.cols; c++){

            const kind = at(c,r), x = c*CELL, y = r*CELL;
            if(kind === ROCK)
                rock(g,p,x,y,at(c,r-1) !== ROCK,at(c-1,r) !== ROCK,at(c+1,r) !== ROCK,at(c,r+1) !== ROCK,hash(c,r));
            else if(kind === SPIKE)
                spikes(g,x,y);

        }

    }
    // Runs of ledge cells become one platform each.
    for(let r = 0; r < geo.rows; r++){

        for(let c = 0; c < geo.cols; c++){

            if(at(c,r) !== LEDGE || at(c-1,r) === LEDGE)
                continue;
            let end = c;
            while(at(end+1,r) === LEDGE) end++;
            ledge(g,p,c*CELL,r*CELL,(end-c+1)*CELL);

        }

    }
    return canvas;

}


function hash(a, b){

    const h = Math.imul(a*73856093 ^ b*19349663,2654435761);
    return ((h ^ h >>> 15) >>> 0)/4294967296;

}


// A block of foundry masonry. Open sides get an ink edge; an open top gets a walkable cap.
function rock(g, p, x, y, top, left, right, bottom, noise){

    g.fillStyle = p.soil;
    g.fillRect(x,y,CELL,CELL);
    if(noise < .16){

        // An odd riveted plate breaks up the wall.
        g.fillStyle = p.floor;
        g.fillRect(x+7,y+8,CELL-14,CELL-16);
        g.fillStyle = INK;
        for(const [dx,dy] of [[10,11],[CELL-10,11],[10,CELL-11],[CELL-10,CELL-11]])
            g.fillRect(x+dx-1,y+dy-1,2.4,2.4);

    }
    else if(noise < .3){

        g.fillStyle = p.floor;
        g.fillRect(x+4,y+CELL*noise*2.4,CELL-8,2.5);

    }
    if(left || right){

        g.fillStyle = p.floor;
        if(left) g.fillRect(x,y,7,CELL);
        if(right) g.fillRect(x+CELL-7,y,7,CELL);

    }
    if(top){

        const dip = 16+6*Math.sin(x*.09);
        g.fillStyle = p.floor;
        g.fillRect(x,y,CELL,dip);
        g.fillStyle = p.cap;
        g.fillRect(x,y,CELL,9);
        g.fillStyle = p.lip;
        g.fillRect(x,y+1.5,CELL,3);
        g.fillStyle = INK;
        g.fillRect(x,y+9,CELL,2.2);

    }
    g.fillStyle = INK;
    if(top) g.fillRect(x,y,CELL,2.4);
    if(bottom) g.fillRect(x,y+CELL-2.4,CELL,2.4);
    if(left) g.fillRect(x,y,2.4,CELL);
    if(right) g.fillRect(x+CELL-2.4,y,2.4,CELL);

}


// Spikes rise from the bottom of their pit to where they start to hurt (physics.js inSpikes).
function spikes(g, x, y){

    g.fillStyle = "#2f243d88";
    g.fillRect(x,y+CELL*.35,CELL,CELL*.65);
    for(let i = 0; i < 3; i++){

        const left = x+2+i*(CELL-4)/3, width = (CELL-4)/3, tip = y+CELL*.42;
        g.beginPath();
        g.moveTo(left,y+CELL);
        g.lineTo(left+width/2,tip);
        g.lineTo(left+width,y+CELL);
        g.closePath();
        g.fillStyle = "#e5dccd";
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = 1.8;
        g.stroke();
        g.beginPath();
        g.moveTo(left+width*.3,tip+7);
        g.lineTo(left+width/2,tip);
        g.lineTo(left+width*.7,tip+7);
        g.fillStyle = "#e7735a";
        g.fill();

    }

}


// A flat top that matches the collision face, with a softly tapered underside.
function ledge(g, p, x, y, w){

    const h = 16;
    g.save();
    g.translate(x,y);
    g.beginPath();
    g.moveTo(0,0);
    g.lineTo(w,0);
    g.lineTo(w,h*.52);
    g.quadraticCurveTo(w-3,h-2,w-9,h-2);
    g.quadraticCurveTo(w*.58,h+2,8,h-2);
    g.quadraticCurveTo(0,h-3,0,h*.48);
    g.closePath();
    g.fillStyle = p.cap;
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.stroke();
    g.strokeStyle = p.lip;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(5,3.7);
    g.lineTo(w-5,3.7);
    g.stroke();
    // Little rivets mark each cell of the walkway.
    g.fillStyle = INK;
    for(let dx = CELL/2; dx < w; dx += CELL)
        g.fillRect(dx-1.2,8,2.4,2.4);
    g.restore();

}


export function drawTerrain(ctx, s, key){

    if(terrain?.key !== key)
        terrain = {key, canvas:paintTerrain(s.geo,s.wing)};
    ctx.drawImage(terrain.canvas,0,0,s.geo.width,s.geo.height);

}
