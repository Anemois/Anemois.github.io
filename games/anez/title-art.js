// A section through the labyrinth, drawn in the same ink and paper as the game.
const PAPER = "#ece8db";
const RED = "#e34a32";
const INK = "#1c211e";
const GREY = "#777c70";
const STONE = "#a7aa9c";
const LIGHT = "#d4d4c5";


export function drawTitle(canvas){

    const ctx = canvas.getContext("2d");
    if(!ctx)
        return;
    const width = 960, height = 540;
    ctx.save();
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, width, height);

    function poly(colour, points){

        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.moveTo(points[0], points[1]);
        for(let i = 2; i < points.length; i += 2)
            ctx.lineTo(points[i], points[i+1]);
        ctx.closePath();
        ctx.fill();

    }

    function rect(colour, x, y, w, h){

        ctx.fillStyle = colour;
        ctx.fillRect(x,y,w,h);

    }

    function disc(colour, x, y, r){

        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI*2);
        ctx.fill();

    }

    // All cut faces share one projection so a route can be followed up and around it.
    function block(x,y,w,h,depth,front,top,side){

        const dy = -depth * .6;
        poly(top, [x,y, x+depth,y+dy, x+w+depth,y+dy, x+w,y]);
        poly(side, [x+w,y, x+w+depth,y+dy, x+w+depth,y+h+dy, x+w,y+h]);
        rect(front,x,y,w,h);

    }

    function tunnel(x,y,w,h,colour){

        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.moveTo(x,y+h);
        ctx.lineTo(x,y+w/2);
        ctx.arc(x+w/2, y+w/2, w/2, Math.PI, Math.PI*2);
        ctx.lineTo(x+w,y+h);
        ctx.closePath();
        ctx.fill();

    }

    function stair(x,y,count,run,rise,breadth,face = INK, tread = LIGHT){

        const pitch = rise * .42;
        for(let i = count-1; i >= 0; i--){

            const sx = x + i*run, sy = y - i*rise;
            poly(GREY,[sx+breadth,sy, sx+breadth+run,sy-pitch,
                sx+breadth+run,sy-pitch+9, sx+breadth,sy+9]);
            rect(face,sx,sy,breadth,rise-pitch+1);
            poly(tread,[sx,sy, sx+run,sy-pitch, sx+breadth+run,sy-pitch, sx+breadth,sy]);

        }

    }

    // A low sun gives the black cutouts a second, distant plane.
    disc(RED,775,176,137);
    let noise = 1193;
    function random(){

        noise = (Math.imul(noise,1664525) + 1013904223) >>> 0;
        return noise / 4294967296;

    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(775,176,137,0,Math.PI*2);
    ctx.clip();
    ctx.globalAlpha = .24;
    for(let i = 0; i < 1100; i++){

        const x = 638 + random()*274, y = 39 + random()*274;
        rect(PAPER,x,y,random()*1.7+.3,random()*.6+.3);

    }
    ctx.restore();

    // Far retaining walls, a run of open colonnades, then the tall split tower.
    poly(LIGHT,[542,374, 542,293, 629,241, 629,224, 709,176, 709,316, 623,368]);
    poly(STONE,[542,293, 629,241, 629,251, 542,303]);
    block(737,218,223,21,40,GREY,LIGHT,STONE);
    for(const x of [751,802,853,904,955])
        block(x,239,12,106,15,STONE,LIGHT,GREY);

    block(831,136,55,229,39,GREY,LIGHT,INK);
    block(831,101,15,35,39,GREY,PAPER,INK);
    block(870,101,16,35,39,GREY,LIGHT,INK);
    tunnel(843,182,29,79,INK);
    poly(STONE,[843,260, 843,240, 853,234, 872,234, 872,242]);
    rect(PAPER,844,191,1,42);

    // A bridge seen through the big lower arch leads back into the sun.
    block(565,328,357,19,23,GREY,LIGHT,INK);
    block(598,347,23,90,18,STONE,LIGHT,GREY);
    block(859,347,32,103,21,STONE,LIGHT,GREY);

    // Central keep. The top of the narrow doorway lines up with the high stair.
    block(654,180,69,140,43,GREY,LIGHT,INK);
    block(651,172,75,10,43,INK,PAPER,GREY);
    tunnel(666,213,33,91,INK);
    poly(STONE,[666,304, 666,291, 685,280, 699,280, 699,304]);
    rect(LIGHT,659,189,2,64);
    block(613,312,169,22,28,INK,LIGHT,GREY);
    stair(608,308,17,5,4,23,INK,PAPER);

    // The principal cutaway is one continuous wall with two sunken passages.
    block(610,363,249,153,42,GREY,LIGHT,INK);
    tunnel(637,390,56,127,INK);
    tunnel(731,383,77,134,INK);
    tunnel(655,415,34,92,STONE);
    tunnel(752,409,49,102,LIGHT);
    poly(GREY,[752,500, 788,479, 801,479, 801,512, 752,512]);
    rect(GREY,641,479,48,32);
    stair(620,484,10,5,4,14,INK,PAPER);

    // Foreground flyovers overlap the section; the undersides reveal the drops.
    block(454,440,80,30,30,INK,LIGHT,GREY);
    block(482,470,18,51,19,INK,GREY,STONE);
    block(523,390,22,90,23,INK,LIGHT,GREY);
    block(582,349,22,108,23,INK,LIGHT,GREY);
    stair(464,440,26,6,4,29,INK,PAPER);
    block(620,336,108,11,29,INK,PAPER,GREY);
    poly(INK,[609,363, 636,347, 661,347, 633,363]);

    // Stacks in the near-right corner frame the little white pilgrim.
    block(843,292,120,250,38,INK,STONE,GREY);
    block(892,258,80,35,32,INK,LIGHT,GREY);
    for(let i = 0; i < 7; i++)
        rect(GREY,853 + i*11,310,2,31);
    tunnel(865,384,47,145,GREY);
    tunnel(876,395,36,134,PAPER);
    poly(INK,[876,474, 912,452, 912,529, 876,529]);
    stair(814,360,12,6,5,23,INK,LIGHT);
    block(763,492,74,20,27,INK,LIGHT,GREY);
    block(797,512,19,38,18,INK,GREY,STONE);
    stair(723,531,9,6,4.6,21,INK,LIGHT);

    // One answering flash of vermilion picks the traveller out of the masonry.
    const x = 684, y = 327;
    poly(INK,[x-6,y, x-4,y-3, x+7,y-3, x+10,y, x+4,y+2]);
    poly(INK,[x-4,y-2, x-2,y-10, x,y-15, x+3,y-15, x+5,y-3, x+2,y-2, x+1,y-5, x,y-2]);
    poly(PAPER,[x-4,y-4, x-2,y-12, x+2,y-14, x+4,y-4, x+1,y-5, x-1,y-3]);
    disc(INK,x+1,y-16,3.2);
    rect(PAPER,x+2,y-17,2,2);
    poly(RED,[x+2,y-12, x-4,y-11, x-11,y-16, x-20,y-14, x-26,y-18, x-19,y-16, x-11,y-19, x-3,y-14]);

    ctx.restore();

}
