// The same drowned works as the game, printed at two pixels per ink dot.
const DARK = "#10292d";
const WATER = "#284a4d";
const IRON = "#183236";
const JADE = "#638681";
const GRIT = "#96a38b";
const BONE = "#f4e6bf";
const RUST = "#b75a38";
const HOT = "#ff8951";


function diver(g,x,y){

    const ink = "#101e21", brass = "#bfac7d", coat = "#879985";
    const rect = (color,a,b,w,h) => { g.fillStyle = color; g.fillRect(a,b,w,h); };
    function shape(color,...points){

        g.beginPath();
        g.moveTo(points[0],points[1]);
        for(let i = 2; i < points.length; i += 2)
            g.lineTo(points[i],points[i+1]);
        g.closePath();
        g.fillStyle = color;
        g.fill();

    }

    g.save();
    g.translate(x,y);
    // The hooked edge of a salvage blade catches the heat from the wheel.
    shape(ink,5,-31,18,-42,49,-66,55,-66,51,-54,22,-32,14,-31,5,-21);
    shape("#bcc6aa",16,-39,49,-64,52,-64,46,-56,19,-35);
    shape(BONE,21,-38,51,-63,47,-57,25,-39);
    shape(ink,20,-38,27,-43,27,-39,23,-36);
    shape(brass,9,-37,23,-29,21,-26,7,-35);

    // Heavy boot, buckled heel and weighted diver's cuff.
    shape(ink,-18,0,-18,-6,-13,-8,-13,-21,-5,-26,2,-21,-3,-13,-4,-5,-2,-1,-7,1);
    shape("#506760",-11,-15,-6,-16,-8,-6,-13,-6);
    shape(ink,4,0,4,-6,7,-9,6,-19,12,-25,17,-23,16,-12,12,-6,19,-4,20,0);
    rect(brass,7,-10,7,2);
    shape(ink,-21,-17,-17,-30,-13,-33,-12,-48,-5,-55,6,-54,15,-45,13,-30,17,-19,12,-15,3,-21,-2,-16,-8,-18,-16,-14);
    shape(coat,-18,-18,-13,-30,-9,-34,-9,-47,-3,-52,5,-52,11,-44,7,-36,8,-22,1,-25,-3,-18,-9,-21);
    shape(GRIT,-15,-21,-9,-31,-6,-43,-4,-38,-5,-27,-10,-22);
    shape("#536a61",2,-51,9,-47,10,-40,5,-37,5,-27,2,-26,-1,-38);
    rect(brass,-12,-27,24,3);
    rect(ink,-4,-28,6,5);
    rect(GRIT,-3,-27,4,2);

    // Air tank and reinforced hose sit in profile against the scarf.
    shape(ink,-19,-27,-22,-32,-21,-49,-19,-54,-13,-55,-10,-51,-11,-31,-13,-26);
    rect("#6b786a",-19,-50,5,19);
    rect(brass,-21,-47,10,3);
    rect(brass,-21,-34,9,3);
    shape(ink,-19,-53,-21,-60,-19,-64,-11,-65,-10,-61,-16,-60,-16,-55);
    shape("#8b8971",-18,-55,-20,-61,-17,-63,-13,-63,-13,-61,-17,-61);
    shape(ink,10,-47,15,-45,19,-39,18,-35,14,-34,6,-40);
    shape(coat,10,-45,15,-43,16,-40,13,-37,8,-40);
    rect(brass,13,-38,5,3);

    // Lead diving helmet with an angular rim, round cheek valve and barred faceplate.
    shape(ink,-13,-52,-14,-63,-10,-71,-4,-76,6,-76,12,-73,16,-67,18,-65,18,-56,12,-50,0,-48);
    shape(brass,-11,-54,-12,-63,-8,-70,-3,-73,5,-73,11,-70,14,-65,15,-58,10,-53,0,-51);
    shape(BONE,-9,-64,-7,-70,-2,-73,5,-73,9,-70,1,-71,-5,-68,-6,-62);
    shape(ink,0,-68,9,-68,15,-63,16,-58,10,-55,1,-57,-2,-61);
    shape("#8ca79c",1,-65,8,-66,12,-63,13,-60,9,-58,2,-59);
    rect(ink,5,-66,2,7);
    rect(ink,10,-64,2,5);
    rect(BONE,2,-65,3,2);
    rect(HOT,7,-64,2,2);
    rect(ink,-14,-64,6,7);
    rect(brass,-15,-63,5,4);
    rect(ink,-14,-61,3,1);
    rect(BONE,-7,-55,13,2);

    // Scarf visibility carries through from the cover to the player's small sprite.
    shape(RUST,-6,-54,-13,-52,-21,-55,-30,-62,-40,-64,-47,-61,-59,-64,-51,-57,-40,-55,-32,-57,-21,-48,-13,-47,1,-50,9,-52);
    shape(HOT,-2,-54,-12,-54,-22,-56,-32,-63,-40,-63,-46,-60,-53,-61,-46,-57,-40,-58,-32,-60,-22,-52,-13,-50);
    shape(RUST,-12,-51,-18,-49,-25,-43,-36,-42,-30,-40,-22,-41,-16,-47,-6,-49);
    g.restore();

}


function illustration(g){

    const rect = (c,x,y,w,h) => { g.fillStyle=c; g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); };
    function shape(c,...p){

        g.beginPath();
        g.moveTo(p[0],p[1]);
        for(let i = 2; i < p.length; i+=2)
            g.lineTo(p[i],p[i+1]);
        g.closePath();
        g.fillStyle=c;
        g.fill();

    }
    function circle(c,x,y,r){

        for(let i = -r; i <= r; i++){

            const w = Math.floor(Math.sqrt(r*r-i*i));
            rect(c,x-w,y+i,w*2+1,1);

        }

    }
    function bar(c,x1,y1,x2,y2,w){

        const len=Math.hypot(x2-x1,y2-y1), dx=-(y2-y1)*w/(2*len), dy=(x2-x1)*w/(2*len);
        shape(c,x1+dx,y1+dy,x2+dx,y2+dy,x2-dx,y2-dy,x1-dx,y1-dy);

    }
    let n=71983;
    const rand=()=>{ n = (Math.imul(n,1664525)+1013904223)>>>0; return n/4294967296; };

    const sky=g.createLinearGradient(40,25,410,215);
    sky.addColorStop(0,DARK);
    sky.addColorStop(.44,"#28484b");
    sky.addColorStop(.8,"#678883");
    sky.addColorStop(1,"#adc0a7");
    g.fillStyle=sky;
    g.fillRect(0,0,480,270);
    for(let i=0;i<110;i++){

        g.globalAlpha=.07+rand()*.13;
        rect(JADE,rand()*480,rand()*174,rand()*32+3,1+rand()*2);

    }
    g.globalAlpha=1;
    // The orange wheel was cast in two great halves. Bands of scale and exposed
    // spokes break the ring so it reads as machinery from across the card.
    const cx = 378, cy = 96, r = 70;
    circle("#6a7568",cx+2,cy+3,r+1);
    circle(RUST,cx,cy,r);
    circle(HOT,cx,cy,r-2);
    circle("#f5bd80",cx,cy,r-6);
    circle(RUST,cx,cy,r-9);
    circle("#66847b",cx,cy,r-12);
    for(let i=0;i<10;i++){

        const a=i*Math.PI/5+.16, dx=Math.cos(a),dy=Math.sin(a);
        bar(RUST,cx+dx*6,cy+dy*6,cx+dx*(r-10),cy+dy*(r-10),4);
        bar("#db8a59",cx+dx*13,cy+dy*13,cx+dx*(r-12),cy+dy*(r-12),1);
        bar("#b26947",cx+dx*(r-11),cy+dy*(r-11),cx+dx*(r-1),cy+dy*(r-1),2);
        rect("#ffe0a4",cx+dx*(r-5),cy+dy*(r-5),2,1);

    }
    // The ladle on the outer track tips into a runner below.
    shape("#3b5955",425,123,448,118,453,120,450,133,441,140,430,137);
    shape("#95694a",427,125,447,120,446,127,432,131);
    shape("#efa466",445,129,450,125,450,131,446,135,446,148,443,154,443,137);
    rect("#ffbd79",445,137,1,14);
    rect("#da8e57",442,157,2,4);
    circle(RUST,cx,cy,13);
    circle("#e49c61",cx,cy,10);
    circle("#55685f",cx,cy,6);
    bar("#52685f",cx-39,182,cx-4,cy+3,11);
    bar("#52685f",cx+36,182,cx+3,cy+3,9);
    for(let i=0;i<230;i++){

        const a=rand()*Math.PI*2;
        const rr=r-2-rand()*9;
        g.globalAlpha=.2+rand()*.4;
        rect("#c36b45",cx+rr*Math.cos(a),cy+rr*Math.sin(a),rand()*3+.7,1);

    }
    g.globalAlpha=1;

    for(let i=0;i<5;i++){

        const x = 379+i*4, y = 127-i%3*2;
        rect("#f4bd78",x,y,2,1);

    }
    for(let x=0;x<500;x+=27){

        const y=137+rand()*26;
        rect("#426769",x,y,26,54);
        shape("#426769",x-2,y,x+8,y-7,x+20,y-7,x+28,y);
        if(rand()>.34){

            const h=9+rand()*29;
            rect("#426769",x+6,y-h,5,h);
            rect("#426769",x+5,y-h,7,2);

        }

    }
    for(let x=40;x<520;x+=74){

        const y=155+rand()*14;
        shape("#35585b",x,y+9,x+3,y+7,x+6,y,x+28,y-3,x+35,y+6,x+64,y+4,x+68,y+58,x,y+58);
        for(let i=0;i<4;i++)
            rect("#73918a",x+5+i*9,y+12,4,2);

    }
    // Fat steam mains and a skeletal crane frame the heat on both sides.
    bar(IRON,274,199,279,94,4);
    bar("#335756",295,198,279,94,4);
    bar(IRON,262,113,324,78,4);
    bar("#3d5e5a",259,109,323,73,2);
    for(let i=0;i<7;i++)
        bar(IRON,262+i*9,110-i*5,266+i*9,105-i*5,1.5);
    bar("#456c65",278,95,324,74,1);
    rect(IRON,266,104,16,10);
    rect("#839587",268,105,5,3);
    rect(IRON,320,78,1,37);
    shape(IRON,317,114,324,114,323,119,319,119);
    shape("#2a4a4d",412,199,412,160,422,144,428,140,428,124,442,124,442,140,450,148,456,163,456,199);
    rect("#638178",410,159,48,3);
    for(let i=0;i<3;i++)
        rect("#c57c55",422+i*9,165,3,9);
    rect("#2c4c4b",450,83,14,120);
    rect("#587169",452,85,3,106);
    for(let i=0;i<5;i++)
        rect(IRON,448,87+i*21,19,3);
    rect(IRON,0,189,480,81);
    for(let i=0;i<100;i++)
        rect(i%4 ? WATER : "#6f8a7e",rand()*480,190+rand()*52,rand()*17+2,1);

    // Riveted near wall: a broken overlook juts over the flooded machinery.
    shape("#111f24",271,232,285,224,354,224,363,218,411,218,424,209,480,207,480,270,246,270);
    shape("#73857a",272,230,286,222,354,222,364,216,410,216,424,207,480,205,480,209,425,211,413,221,364,221,356,226,286,226);
    for(let x=289;x<481;x+=24){

        const y=x>413?214:x>360?226:232;
        rect(WATER,x,y,20,3);
        rect("#52736e",x+2,y+1,2,2);
        bar("#264345",x+14,y+6,x+6,y+17,2);

    }
    diver(g,337,222);

    // Near girder silhouettes keep the card open towards the outer edge of the page.
    shape(IRON,425,0,439,0,455,13,480,13,480,36,464,28);
    rect("#496660",465,26,2,35);
    rect(IRON,468,26,2,34);
    rect(IRON,463,59,9,4);
    rect("#536e65",465,63,5,2);
    for(let i=0;i<22;i++){

        const x=255+rand()*222,y=53+rand()*128;
        rect(i%5===0 ? "#e7b272" : "#9bafa0",x,y,1,1);

    }

    // A quiet field for the menu. Scenery emerges gently on its right edge.
    const shade = g.createLinearGradient(0,0,480,0);
    shade.addColorStop(0,"#132d31");
    shade.addColorStop(.38,"#132d31");
    shade.addColorStop(.48,"#132d31ed");
    shade.addColorStop(.61,"#132d3145");
    shade.addColorStop(.72,"#132d3100");
    g.fillStyle=shade;
    g.fillRect(0,0,480,270);

}


export function drawTitle(canvas){

    const g=canvas.getContext("2d");
    if(!g)
        return;
    const paper=typeof OffscreenCanvas==="function" ? new OffscreenCanvas(480,270) : canvas.ownerDocument.createElement("canvas");
    paper.width=480;
    paper.height=270;
    illustration(paper.getContext("2d"));
    g.save();
    g.imageSmoothingEnabled=false;
    g.drawImage(paper,0,0,canvas.width,canvas.height);
    g.restore();

}
