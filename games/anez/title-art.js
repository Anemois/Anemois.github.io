// The cover uses the diver's actual animation cel, enlarged for the leap over the docks.
import {drawHero} from "./actors.js";
import {WEAPONS} from "./world.js";

const INK = "#302440";


function paint(ctx,outline,fill,edge = null,weight = 3){

    const path = new Path2D(outline);
    ctx.fillStyle = fill;
    ctx.fill(path);
    if(edge){

        ctx.strokeStyle = edge;
        ctx.lineWidth = weight;
        ctx.stroke(path);

    }

}


function harbor(ctx){

    ctx.fillStyle = "#80d9cf";
    ctx.fillRect(0,0,960,540);
    ctx.fillStyle = "#ffdf91";
    ctx.beginPath();
    ctx.arc(752,204,146,0,Math.PI*2);
    ctx.fill();
    paint(ctx,"M410 134 Q435 123 459 130 Q471 98 500 107 Q517 87 541 99 Q554 108 556 120 Q586 113 607 132 Q558 139 410 134Z","#e0f2da");
    paint(ctx,"M826 102 Q848 82 875 86 Q894 56 924 65 Q943 48 968 55 L968 104 Q910 113 826 102Z","#e0f2da");

    // Crooked chimneys share a single distant silhouette and sit well below the hero.
    paint(ctx,"M367 340 Q432 305 476 314 L495 289 520 286 525 315 543 312 557 256 552 253 556 244 579 248 577 256 572 257 566 311 581 304 589 273 605 277 602 300 623 291 Q654 261 682 283 L697 297 Q773 263 814 286 L833 254 859 251 878 269 881 233 901 229 907 273 Q941 250 967 263 L967 371 367 375Z","#a39cae");
    paint(ctx,"M356 350 Q490 323 570 334 T754 330 T970 310 L970 540 350 540Z","#69b4b4");
    paint(ctx,"M510 352 Q563 340 618 348 Q596 360 510 352ZM848 342 Q891 329 930 332 Q906 343 848 342Z","#c5e9cf");

    // One broken pier and a reaching dockhand tell the story.
    paint(ctx,"M364 493 L598 418 648 427 649 446 371 540Z","#875b66",INK,5);
    paint(ctx,"M369 480 L598 411 650 421 633 433 372 513Z","#ffc38c",INK,5);
    paint(ctx,"M556 456 L578 450 572 524 554 530Z","#634c65",INK,4);
    paint(ctx,"M741 550 Q809 501 847 435 Q856 414 857 396 Q858 384 861 370 Q864 356 872 358 Q883 359 879 385 L879 392 Q895 363 894 340 Q892 322 902 319 Q915 318 918 336 Q922 346 916 365 Q938 345 940 326 Q943 317 951 321 Q963 329 954 351 Q950 363 940 373 Q960 367 969 347 L978 545Z","#71b69d",INK,6);
    paint(ctx,"M782 548 Q839 498 860 450 Q899 437 919 399 Q927 417 921 432 Q950 422 975 397 L982 550Z","#398087");
    paint(ctx,"M767 547 L814 491 Q839 502 874 520 L859 549Z","#a36c91",INK,6);
    paint(ctx,"M874 407 Q885 388 898 386 Q894 393 887 400 Q894 401 898 404 Q884 405 874 414Z","#437d79");
    paint(ctx,"M922 379 Q930 369 938 369 Q932 376 925 381Z","#437d79");

}


export function drawTitle(canvas){

    const ctx = canvas.getContext("2d");
    if(!ctx)
        return;
    ctx.save();
    ctx.scale(canvas.width/960,canvas.height/540);
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.fillStyle = "#ffedbe";
    ctx.fillRect(0,0,960,540);

    const window = new Path2D("M536 -16 C525 81 473 109 474 183 C475 253 413 294 423 382 Q430 475 366 552 L977 552 977 -16Z");
    ctx.save();
    ctx.clip(window);
    harbor(ctx);
    // Two curved swishes lead the eye from the launch point to the blade.
    paint(ctx,"M546 393 Q560 345 617 311 Q575 348 551 396Z","#fff6d2");
    paint(ctx,"M556 402 Q572 377 601 361 Q584 379 556 402Z","#fff6d2");
    ctx.save();
    ctx.translate(632,363);
    ctx.rotate(-.11);
    ctx.scale(4.25,4.25);
    drawHero(ctx,{x:-14,y:-44,w:28,h:44,hp:8,slot:0,face:1,swingFace:1,weapon:"sabre",
        style:"sweep",chain:1,attack:WEAPONS.sabre.window*.49,grounded:false,vx:245,vy:-360,dash:0},.28);
    ctx.restore();
    ctx.restore();
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.stroke(window);
    ctx.restore();

}


export function drawWordmark(canvas){

    const ctx = canvas.getContext("2d");
    if(!ctx)
        return;
    // Each letter has its own slant and baseline, like lettering on a painted boat.
    const letters = [
        ["M9 103 Q22 60 48 20 Q52 13 61 13 L76 14 Q83 15 85 25 L103 96 Q105 102 99 104 L83 108 Q78 109 76 103 L72 87 42 89 34 105 Q32 110 25 109 L13 108 Q7 108 9 103Z M50 68 L68 66 62 42Z","#fff6d9"],
        ["M99 99 L108 49 Q108 44 115 43 L127 41 Q134 40 132 52 Q146 38 158 42 Q174 45 171 63 L166 96 Q165 102 159 102 L146 102 Q141 101 142 96 L146 69 Q148 60 142 60 Q134 60 129 72 L124 99 Q123 104 117 104 L104 105 Q98 105 99 99Z","#fff6d9"],
        ["M224 83 Q229 79 231 85 L234 94 Q236 99 231 102 Q219 110 204 110 Q176 110 174 87 Q171 69 184 55 Q195 42 213 42 Q234 42 235 58 Q237 78 197 84 Q198 97 224 83Z M197 69 Q215 66 215 60 Q214 56 209 57 Q201 58 197 69Z","#fff6d9"],
        ["M230 25 L299 9 Q305 8 309 14 L313 23 Q315 27 311 33 L271 83 301 77 Q307 76 308 82 L307 100 Q307 105 301 106 L238 117 Q233 118 230 112 L226 102 Q224 97 229 90 L270 41 240 49 Q235 50 233 45 L227 31 Q226 27 230 25Z","#ff8252"]
    ];
    ctx.save();
    ctx.scale(canvas.width/324,canvas.height/128);
    ctx.lineJoin = "round";
    for(const shadow of [true,false]){

        ctx.save();
        if(shadow) ctx.translate(2.5,4);
        for(const [letter,color] of letters){

            const path = new Path2D(letter);
            ctx.strokeStyle = INK;
            ctx.lineWidth = 6;
            ctx.stroke(path);
            ctx.fillStyle = shadow ? INK : color;
            ctx.fill(path,"evenodd");

        }
        ctx.restore();

    }
    ctx.restore();

}
