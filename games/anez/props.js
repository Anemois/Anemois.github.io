// The room's furniture: doors and hatches, fixtures, crates, drums and chests,
// scrap and air, furnace grates, and everything that flies.
import {PLACES, SYMBOL} from "./labyrinth.js";
import {grate, GRATE} from "./shots.js";

const ink = "#302440", cream = "#fff1cb", brass = "#f6b96f", mint = "#81d9bf", red = "#f16f53", gold = "#ffd36b";
const paths = new Map();
const bearings = {west:Math.PI, east:0, north:-Math.PI/2, south:Math.PI/2};
const TIERS = {brass:["#c98b5a","#f3c08a"], silver:["#9fb3b8","#e9f2ee"], gold:["#e7a33e",gold]};


function cel(ctx, data, color, edge = ink, width = 2.6){

    let path = paths.get(data);
    if(!path){

        path = new Path2D(data);
        paths.set(data,path);

    }
    if(color){

        ctx.fillStyle = color;
        ctx.fill(path);

    }
    if(edge){

        ctx.strokeStyle = edge;
        ctx.lineWidth = width;
        ctx.stroke(path);

    }

}


function tag(ctx, label, y, accent){

    ctx.font = "900 12px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    const width = ctx.measureText(label).width+15;
    ctx.beginPath();
    ctx.roundRect(-width/2,y,width,18,6);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.fillText(label,0,y+13);

}


// Where a door leads: the name of a room already seen, the keeper's lock, or a question mark.
function destination(s, to){

    const node = s.nodes[to];
    if(node.kind === "boss")
        return ["KEEPER " + SYMBOL.boss,"#ff9a75"];
    if(!s.visited.includes(to))
        return ["?",brass];
    const name = PLACES[node.kind] || "Passage";
    return [name.toUpperCase(),s.cleared.includes(to) || node.kind !== "passage" ? mint : brass];

}


export function drawDoor(ctx, s, door, barred){

    const [label,accent] = destination(s,door.to);
    ctx.save();
    ctx.translate(door.x,door.y);
    ctx.lineJoin = ctx.lineCap = "round";
    if(door.dir === "north" || door.dir === "south"){

        // A round hatch: upright for a way up, set in the floor for a way down.
        if(door.dir === "north"){

            cel(ctx,"M-17 0L-17 -30Q-17 -48 0 -48Q17 -48 17 -30L17 0Z","#987e94");
            cel(ctx,"M-11 -4L-11 -29Q-11 -40 0 -40Q11 -40 11 -29L11 -4Z","#4f415f",null);

        }
        else{

            ctx.beginPath();
            ctx.ellipse(0,1,20,6,0,0,Math.PI*2);
            ctx.fillStyle = "#987e94";
            ctx.fill();
            ctx.strokeStyle = ink;
            ctx.lineWidth = 2.4;
            ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(0,1,12,3.4,0,0,Math.PI*2);
            ctx.fillStyle = "#4f415f";
            ctx.fill();

        }
        ctx.save();
        ctx.translate(0,door.dir === "north" ? -24 : -18);
        ctx.rotate(bearings[door.dir]);
        cel(ctx,"M-8 -3L0 -3L0 -8L9 0L0 8L0 3L-8 3Z",barred ? "#9b8794" : accent,ink,1.6);
        ctx.restore();
        tag(ctx,label,door.dir === "north" ? -72 : -52,accent);

    }
    else{

        // A side doorway: a sign over the opening, and bars while a keeper lives.
        const out = door.dir === "east" ? 1 : -1;
        if(barred){

            // Three bars fill the last column of the doorway.
            for(const step of [26,38,50]){

                ctx.fillStyle = ink;
                ctx.fillRect(out*step-3.5,-108,7,108);
                ctx.fillStyle = "#a99bb0";
                ctx.fillRect(out*step-1.5,-106,3,104);

            }

        }
        ctx.save();
        ctx.translate(out*8,-96);
        ctx.rotate(bearings[door.dir]);
        cel(ctx,"M-10 -3L0 -3L0 -9L11 0L0 9L0 3L-10 3Z",barred ? "#9b8794" : accent,ink,1.6);
        ctx.restore();
        tag(ctx,label,-128,barred ? "#c7b3bf" : accent);

    }
    ctx.restore();

}


export function drawFixture(ctx, s){

    const f = s.fixture;
    if(!f || f.kind === "lift" && !s.beaten)
        return;
    const spent = s.used.includes(s.room);
    const busy = s.enemies.some(e => e.hp > 0);
    const light = spent ? "#968698" : busy ? "#de9c76" : "#ffe18a";
    ctx.save();
    ctx.translate(f.x,f.y);
    ctx.lineJoin = ctx.lineCap = "round";
    if(f.kind === "crib"){

        cel(ctx,"M-21 -13L-18 -35Q-16 -46 -5 -47L12 -47Q19 -46 20 -38L22 -15Z","#996473");
        cel(ctx,"M-15 -38Q-4 -48 13 -43L15 -25L-15 -23Z","#64475e",null);
        cel(ctx,"M-8 -20L-14 -47L-16 -55L-8 -53L0 -23Z","#bfe6d9");
        cel(ctx,"M5 -24L11 -49L8 -53L11 -61L15 -53L18 -52L24 -57Q26 -46 18 -44L13 -22Z",brass);
        cel(ctx,"M-25 -24Q-2 -20 26 -25L23 -4Q2 2 -21 -2Z","#d88b61");
        cel(ctx,"M-4 -22L5 -22L5 -14L-4 -14Z",light,ink,1.6);

    }
    else if(f.kind === "pump"){

        cel(ctx,"M-18 -3Q-21 -9 -12 -13L-10 -37Q-11 -44 -4 -47L4 -46Q10 -45 8 -34L18 -34Q23 -33 22 -26L17 -25L15 -29L7 -27L7 -13Q20 -12 19 -4Q2 0 -18 -3Z",mint);
        cel(ctx,"M-15 -42Q-4 -53 10 -54L18 -52L16 -47Q-1 -49 -11 -38Z",brass);
        if(!spent){

            const drop = (s.time*1.7)%1;
            ctx.save();
            ctx.translate(18,-22+drop*13);
            cel(ctx,"M0 -4Q6 1 2 4Q-4 6 -3 1Z","#75ddeb",ink,1.2);
            ctx.restore();

        }

    }
    else if(f.kind === "shrine"){

        cel(ctx,"M-20 0L-16 -10L-12 -34L12 -34L16 -10L20 0Z","#a98aa6");
        cel(ctx,"M-16 -34L-19 -40L19 -40L16 -34Z",brass,ink,2);
        if(!spent){

            // The relic turns slowly above its pedestal.
            ctx.save();
            ctx.translate(0,-56+Math.sin(s.time*2.4)*3);
            ctx.rotate(s.time*.8);
            cel(ctx,"M0 -11L3 -3L11 0L3 3L0 11L-3 3L-11 0L-3 -3Z",light,ink,1.8);
            ctx.restore();

        }

    }
    else if(f.kind === "lift"){

        // The keeper's lift: a cage on a cable, waiting to go down.
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0,-62);
        ctx.lineTo(0,-400);
        ctx.stroke();
        cel(ctx,"M-26 0L-26 -54Q-26 -62 -18 -62L18 -62Q26 -62 26 -54L26 0Z","#8d7a90");
        cel(ctx,"M-19 -4L-19 -52L19 -52L19 -4Z","#4f415f",null);
        ctx.fillStyle = spent ? "#968698" : light;
        for(const x of [-12,-4,4,12])
            ctx.fillRect(x-1.5,-50,3,44);

    }
    else{

        // The dock's lift cage the divers came down in.
        cel(ctx,"M-26 0L-26 -54Q-26 -62 -18 -62L18 -62Q26 -62 26 -54L26 0Z","#8d7a90");
        cel(ctx,"M-19 -4L-19 -52L19 -52L19 -4Z","#4f415f",null);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0,-62);
        ctx.lineTo(0,-300);
        ctx.stroke();

    }
    ctx.restore();

}


export function drawProp(ctx, prop, t){

    ctx.save();
    ctx.translate(prop.x,prop.y);
    ctx.lineJoin = ctx.lineCap = "round";
    if(prop.kind === "crate"){

        ctx.scale(prop.w/30,prop.h/28);
        cel(ctx,"M1 2L29 2L29 28L1 28Z","#c98b5a",ink,2.2);
        cel(ctx,"M4 5L26 25M26 5L4 25",null,"#8a5a45",2.4);
        cel(ctx,"M1 2L29 2L29 7L1 7Z","#e9b07a",ink,1.6);

    }
    else if(prop.kind === "drum"){

        ctx.scale(prop.w/28,prop.h/34);
        cel(ctx,"M2 4Q14 -1 26 4Q30 17 26 31Q14 37 2 31Q-1 16 2 4Z","#d76a50");
        cel(ctx,"M2 4Q13 0 26 4L25 8Q14 11 2 8Z",brass,ink,1.6);
        cel(ctx,"M2 28Q14 32 26 28L26 31Q14 36 2 31Z",brass,ink,1.4);
        cel(ctx,"M17 10L8 19L14 20L10 27L22 16L16 16Z",Math.sin(t*5+prop.id) < .72 ? cream : "#fffaf0",ink,1);

    }
    else if(prop.kind === "chest"){

        const [body,trim] = TIERS[prop.tier];
        ctx.scale(prop.w/38,prop.h/30);
        if(prop.broken){

            cel(ctx,"M2 12L36 12L35 30L3 30Z",body,ink,2.2);
            cel(ctx,"M4 12L8 -6Q19 -10 30 -6L34 12Z","#4f415f",ink,2);
            cel(ctx,"M2 12L36 12L36 16L2 16Z",trim,ink,1.6);

        }
        else{

            cel(ctx,"M2 11L36 11L35 30L3 30Z",body,ink,2.2);
            cel(ctx,"M2 12Q2 1 19 0Q36 1 36 12Z",body,ink,2.2);
            cel(ctx,"M2 11L36 11L36 15L2 15Z",trim,ink,1.6);
            cel(ctx,"M16 9L22 9L22 18L16 18Z",trim,ink,1.6);
            if(prop.tier === "gold"){

                // A gold chest glints, and shows its padlock while the room still fights.
                const glint = (t*1.3+prop.id*.37)%3;
                if(glint < .4){

                    ctx.save();
                    ctx.translate(8+glint*45,4);
                    cel(ctx,"M0 -5L1.2 -1.2L5 0L1.2 1.2L0 5L-1.2 1.2L-5 0L-1.2 -1.2Z","#fffbe8",null);
                    ctx.restore();

                }
                if(prop.sealed)
                    cel(ctx,"M15 21L23 21L23 29L15 29ZM16.5 21L16.5 18Q19 14 21.5 18L21.5 21",ink,ink,1.4);

            }

        }

    }
    ctx.restore();

}


export function drawCoin(ctx, coin, t){

    ctx.save();
    ctx.translate(coin.x+coin.w/2,coin.y+coin.h/2);
    if(coin.kind === "air"){

        const wobble = 1+.06*Math.sin(t*6+coin.x);
        ctx.scale(wobble,1/wobble);
        ctx.beginPath();
        ctx.arc(0,0,8,0,Math.PI*2);
        ctx.fillStyle = "#bdf3e6cc";
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(-4,-5,3,3);
        ctx.fillStyle = "#e86d5c";
        ctx.fillRect(-1.2,-4,2.4,8);
        ctx.fillRect(-4,-1.2,8,2.4);

    }
    else{

        // A hex nut: heavier pieces are bigger and brighter.
        const big = coin.value >= 8;
        ctx.rotate(coin.x*.05);
        ctx.scale(big ? 1.35 : 1,big ? 1.35 : 1);
        ctx.beginPath();
        for(let i = 0; i < 6; i++)
            ctx.lineTo(Math.cos(i*Math.PI/3)*5.4,Math.sin(i*Math.PI/3)*5.4);
        ctx.closePath();
        ctx.fillStyle = big ? gold : brass;
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0,0,1.9,0,Math.PI*2);
        ctx.fillStyle = ink;
        ctx.fill();

    }
    ctx.restore();

}


export function drawVent(ctx, s, vent){

    const phase = grate(s,vent);
    const age = (s.time+vent.offset)%GRATE.cycle-(phase === "warn" ? GRATE.warn : GRATE.fire);
    ctx.save();
    ctx.translate(vent.x-22,vent.y);
    ctx.lineJoin = "round";
    cel(ctx,"M-2 2L1 -5Q23 -9 47 -5L50 2Q28 6 -2 2Z",phase === "idle" ? "#a98281" : brass);
    ctx.fillStyle = ink;
    for(const dx of [8,19,30])
        ctx.fillRect(dx,-4,6,2);
    if(phase === "warn"){

        ctx.fillStyle = "#ff78582b";
        ctx.fillRect(2,-150,40,150);
        ctx.strokeStyle = "#ab4247";
        ctx.lineWidth = 2.5;
        for(let i = 0; i < 3; i++){

            const lift = (age*90+30*i)%120;
            ctx.beginPath();
            ctx.moveTo(6+i*13,-lift);
            ctx.quadraticCurveTo(13+i*13,-lift-6,9+i*13,-lift-13);
            ctx.stroke();

        }

    }
    else if(phase === "fire"){

        ctx.translate(-2,-1);
        ctx.scale(1,150/86*(.96+.04*Math.sin(s.time*35)));
        cel(ctx,"M1 0Q-1 -17 7 -34Q12 -45 8 -63Q20 -56 18 -44Q25 -59 22 -83Q39 -72 34 -48Q43 -54 44 -65Q52 -46 44 -27Q39 -16 47 0Z","#ff7754");
        cel(ctx,"M9 -1Q8 -16 17 -29Q21 -36 20 -46Q30 -38 27 -24Q34 -30 36 -39Q40 -23 32 -13Q29 -8 34 0Z","#ffe68f",null);

    }
    ctx.restore();

}


const SHOTS = {

    ember(ctx, shot){

        ctx.rotate(Math.atan2(shot.vy,shot.vx));
        cel(ctx,"M-25 2Q-18 -2 -20 -7Q-13 -4 -8 -5Q-4 -11 4 -9Q12 -7 11 1Q10 10 1 10Q-5 10 -11 5Q-16 7 -25 2Z",shot.kind === "return" ? mint : red);
        cel(ctx,"M-8 0Q-3 2 0 -3Q5 -6 7 -2Q10 4 3 5Q-3 7 -8 0Z",cream,null);

    },

    wave(ctx, shot){

        ctx.scale(shot.vx < 0 ? -1.1 : 1.1,1.1);
        cel(ctx,"M-21 7Q-13 6 -11 -1Q-8 -13 4 -10Q12 -9 10 -3Q5 -7 3 -3Q1 2 10 4L12 8Q-1 12 -21 7Z",shot.owner === undefined ? "#ffad67" : mint);
        cel(ctx,"M-12 7Q-8 5 -6 0Q-3 -6 1 -6Q-4 0 -1 3Q3 6 6 7Z",cream,null);

    },

    column(ctx, shot){

        ctx.scale(shot.r/12,1);
        cel(ctx,"M-10 0Q-12 -40 -4 -80Q0 -86 4 -80Q12 -40 10 0Q0 9 -10 0Z","#ff7754",ink,2);
        cel(ctx,"M-4 -4Q-6 -30 0 -60Q6 -30 4 -4Q0 1 -4 -4Z","#ffe68f",null);

    },

    bomb(ctx, shot, t){

        ctx.beginPath();
        ctx.arc(0,0,shot.r,0,Math.PI*2);
        ctx.fillStyle = "#4b3f5a";
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#8d7fa0";
        ctx.fillRect(-4,-5,3,3);
        cel(ctx,"M2 -8Q5 -14 9 -13",null,ink,1.8);
        ctx.fillStyle = Math.sin(t*40) > 0 ? gold : red;
        ctx.fillRect(7,-16,4,4);

    },

    wheel(ctx, shot, t){

        ctx.rotate(t*11);
        cel(ctx,"M0 -11L4 -8L9 -8L9 -3L12 1L8 4L7 9L2 8L-2 12L-5 8L-10 7L-8 2L-12 -2L-8 -5L-7 -10L-2 -8Z",mint);
        ctx.beginPath();
        ctx.arc(0,0,3,0,Math.PI*2);
        ctx.fillStyle = ink;
        ctx.fill();

    },

    wrench(ctx, shot){

        ctx.rotate(shot.age*14*Math.sign(shot.vx || 1));
        cel(ctx,"M-14 -2.5L7 -2.5L7 2.5L-14 2.5Z","#a9bcc0",ink,1.8);
        cel(ctx,"M5 -8Q14 -10 15 -3L10 -2L10 2L15 3Q14 10 5 8Z","#a9bcc0",ink,1.8);
        cel(ctx,"M-17 -4Q-21 0 -17 4L-13 3L-13 -3Z",brass,ink,1.4);

    },

    harpoon(ctx, shot){

        ctx.scale(shot.vx < 0 || shot.face < 0 ? -1 : 1,1);
        cel(ctx,"M-30 -1.6L12 -1.6L12 1.6L-30 1.6Z","#8a6a55",ink,1.5);
        cel(ctx,"M10 -5L22 0L10 5L13 0Z","#d6e2df",ink,1.6);
        cel(ctx,"M-30 -4L-24 0L-30 4Z",red,ink,1.2);

    },

    saw(ctx, shot, t){

        ctx.rotate(t*18);
        ctx.scale(1.3,1.3);
        cel(ctx,"M0 -11L4 -8L9 -8L9 -3L12 1L8 4L7 9L2 8L-2 12L-5 8L-10 7L-8 2L-12 -2L-8 -5L-7 -10L-2 -8Z","#d6e2df");
        ctx.beginPath();
        ctx.arc(0,0,3,0,Math.PI*2);
        ctx.fillStyle = ink;
        ctx.fill();

    },

    flare(ctx, shot, t){

        ctx.rotate(shot.age*9);
        cel(ctx,"M-3 -9L3 -9L3 9L-3 9Z",red,ink,1.6);
        ctx.fillStyle = Math.sin(t*50) > 0 ? gold : cream;
        ctx.beginPath();
        ctx.arc(0,-11,4,0,Math.PI*2);
        ctx.fill();

    },

    fire(ctx, shot, t){

        const fade = Math.min(1,shot.life/.4);
        ctx.globalAlpha *= fade;
        for(let i = -2; i <= 2; i++){

            ctx.save();
            ctx.translate(i*shot.r*.4,0);
            ctx.scale(.5,.45+.12*Math.sin(t*14+i*2));
            cel(ctx,"M1 0Q-1 -17 7 -34Q12 -45 8 -63Q20 -56 18 -44Q25 -59 22 -83Q39 -72 34 -48Q43 -54 44 -65Q52 -46 44 -27Q39 -16 47 0Z","#ff7754",null);
            cel(ctx,"M9 -1Q8 -16 17 -29Q21 -36 20 -46Q30 -38 27 -24Q34 -30 36 -39Q40 -23 32 -13Q29 -8 34 0Z","#ffe68f",null);
            ctx.restore();

        }

    }

};
SHOTS.return = SHOTS.ember;


export function drawShot(ctx, shot, t){

    ctx.save();
    ctx.translate(shot.x,shot.y);
    ctx.lineJoin = ctx.lineCap = "round";
    if(shot.kind === "fire")
        ctx.translate(-24*.5,0);
    (SHOTS[shot.kind] || SHOTS.ember)(ctx,shot,t);
    ctx.restore();

}
