// The three keepers. Each walks a fixed string of attacks and turns meaner at half health.
// Heavy blows fill a keeper's stagger meter; a full meter leaves it reeling and open.
import {center, middle, clamp} from "./physics.js";
import {groundWave, makeFoe} from "./foes.js";
import {roll} from "./labyrinth.js";

// hp is tuned so a diver who never dodges, with the Workshop levels usual at that depth,
// only just wins (dev/anez/smoke.mjs keepers).
export const KEEPERS = {
    sexton:{w:78, h:105, hp:950, dmg:18, scrap:150},
    widow:{w:91, h:88, hp:1500, dmg:20, scrap:300},
    saint:{w:89, h:124, hp:2200, dmg:24, scrap:500}
};
const PATTERNS = {
    sexton:["charge","slam","knell","charge"],
    widow:["volley","dive","volley","dive"],
    saint:["cinders","charge","volley","slam"]
};
// Past half health each keeper swaps one move for something new.
const ENRAGED = {
    sexton:["charge","rivets","knell","slam"],
    widow:["volley","dive","brood","dive"],
    saint:["cinders","halo","charge","volley"]
};
const WINDUP = {charge:.62, slam:.74, knell:.66, volley:.56, dive:.68, cinders:.78, rivets:.8, brood:.7, halo:.72};
export const POISE = 100;


export function makeKeeper(s, kind, id, x, floor, left, right){

    const base = KEEPERS[kind];
    const hp = Math.round(base.hp*(1+.7*s.tide)*(s.players.length === 2 ? 1.6 : 1));
    return {
        id, kind, boss:true, heavy:true, x:x-base.w/2, y:floor-base.h, w:base.w, h:base.h, vx:0, vy:0, face:-1,
        hp, maxHp:hp, dmg:Math.round(base.dmg*(1+.45*s.tide)), mode:"idle", timer:1.1, move:"", nextMove:"",
        windup:1, exposed:false, pattern:0, sequence:0, enraged:false, poise:0, floor, left, right,
        hit:0, knock:0, stop:0, hitSlots:[], marks:[], echo:0, activeAge:0, scrap:Math.round(base.scrap*(1+.6*s.tide)),
        alert:true, brood:false
    };

}


// The swinging part of a keeper that can meet the diver's blade (a clash).
export function keeperBlade(e){

    const reach = {charge:38, slam:32, knell:30}[e.move];
    if(!reach || (e.mode !== "warn" && e.mode !== "strike"))
        return null;
    const x = center(e)+e.face*e.w*.35;
    return {x:e.face > 0 ? x : x-reach, y:e.y+e.h*.34, w:reach, h:e.h*.49};

}


function begin(s, e, target, follow = ""){

    const list = (e.enraged ? ENRAGED : PATTERNS)[e.kind];
    let move = follow || list[e.pattern++ % list.length];
    if(move === "brood" && e.brood)
        move = "volley";
    e.move = move;
    e.nextMove = "";
    if(!follow){

        e.sequence++;
        if(e.enraged && e.kind === "sexton" && move === "charge") e.nextMove = "charge";
        if(e.enraged && e.kind === "widow" && move === "dive") e.nextMove = "dive";
        if(e.kind === "saint" && move === "cinders") e.nextMove = "charge";

    }
    e.following = Boolean(follow);
    e.exposed = false;
    e.mode = "warn";
    e.windup = e.timer = follow ? (follow === "dive" ? .53 : .4) : WINDUP[move]*(e.enraged ? .88 : 1);
    e.face = center(target) >= center(e) ? 1 : -1;
    e.hitSlots = [];
    e.aimX = move === "volley" ? center(target) : clamp(center(target),e.left+e.w/2,e.right-e.w/2);
    e.aimY = middle(target);
    e.startX = e.x;
    const spread = move === "rivets" ? [-200,-100,0,100,200] : move === "cinders" ? [-120,0,120] : [];
    e.marks = spread.map(offset => clamp(e.aimX+offset+(move === "rivets" ? (roll(s)-.5)*40 : 0),e.left+20,e.right-20));
    s.events.push({kind:"warning",x:center(e),y:e.y,move,boss:true,following:e.following});

}


function fall(s, e, x, size){

    s.shots.push({kind:"column",x,y:e.floor-430,vx:0,vy:620,r:size,life:.9,dmg:e.dmg,source:e.id});

}


function unleash(s, e){

    const move = e.move;
    if(move === "cinders" || move === "rivets")
        for(const x of e.marks) fall(s,e,x,move === "rivets" ? 10 : 13);
    if(move === "knell"){

        wave(s,e);
        e.echo = .43;

    }
    if(move === "slam"){

        wave(s,e);
        if(e.enraged && e.kind === "sexton")
            e.echo = .39;

    }
    if(move === "volley"){

        const count = e.enraged ? 7 : 5, angle = Math.atan2(e.aimY-middle(e),e.aimX-center(e));
        for(let i = 0; i < count; i++){

            const a = angle+(i-(count-1)/2)*.22;
            s.shots.push({kind:"ember",x:center(e),y:middle(e),vx:Math.cos(a)*350,vy:Math.sin(a)*350,r:8,life:3,dmg:e.dmg,source:e.id});

        }

    }
    if(move === "halo"){

        for(let i = 0; i < 12; i++){

            const a = i*Math.PI/6+s.time;
            s.shots.push({kind:"ember",x:center(e),y:middle(e),vx:Math.cos(a)*230,vy:Math.sin(a)*230,r:8,life:3.2,dmg:e.dmg,source:e.id});

        }

    }
    if(move === "brood"){

        e.brood = true;
        for(const side of [-1,1]){

            const moth = makeFoe(s,"moth",s.nextId++,clamp(center(e)+side*150,e.left+40,e.right-40),e.floor-200);
            moth.alert = true;
            s.enemies.push(moth);

        }
        s.events.push({kind:"brood",x:center(e),y:middle(e)});

    }
    s.events.push({kind:"strike",x:center(e),y:middle(e),move,boss:true});

}


function wave(s, e){

    groundWave(s,e,-1,350);
    groundWave(s,e,1,350);
    s.events.push({kind:"slam",x:center(e),y:e.floor,boss:true});

}


// A full stagger meter: the keeper reels and every blow lands harder.
export function stagger(s, e){

    e.mode = "stun";
    e.timer = 2.2;
    e.exposed = true;
    e.poise = 0;
    e.nextMove = "";
    e.echo = 0;
    e.y = e.floor-e.h;
    s.events.push({kind:"break",x:center(e),y:middle(e),boss:true});

}


export function stepKeeper(s, e, alive, dt){

    const target = alive.reduce((a,b) => Math.abs(center(e)-center(a)) < Math.abs(center(e)-center(b)) ? a : b);
    const dx = center(target)-center(e);
    if(e.stop > 0){

        e.stop -= dt;
        return;

    }
    e.hit = Math.max(0,e.hit-dt);
    e.timer -= dt;
    if(!e.enraged && e.hp <= e.maxHp/2){

        e.enraged = true;
        e.pattern = 0;
        s.events.push({kind:"enrage",x:center(e),y:middle(e)});

    }
    if(e.echo > 0){

        e.echo -= dt;
        if(e.echo <= 0)
            wave(s,e);

    }
    if(e.mode === "idle"){

        e.face = dx >= 0 ? 1 : -1;
        // The keeper lets the divers step through the door before it moves.
        if(s.time-s.enteredAt < 1.5)
            return;
        const reach = 320;
        if(Math.abs(dx) > reach*.78)
            e.x += e.face*157*dt;
        if(e.timer <= 0 && Math.abs(dx) < reach)
            begin(s,e,target);

    }
    else if(e.mode === "warn"){

        if(e.move === "dive")
            e.y = Math.max(e.floor-e.h-125,e.y-255*dt);
        if(e.timer <= 0){

            e.mode = "strike";
            e.activeAge = 0;
            e.timer = e.move === "charge" ? .51 : e.move === "dive" ? .38 : .2;
            unleash(s,e);

        }

    }
    else if(e.mode === "strike"){

        e.activeAge += dt;
        if(e.move === "charge")
            e.x += e.face*550*dt;
        if(e.move === "dive"){

            const t = clamp(1-e.timer/.38,0,1);
            e.y = e.floor-e.h-125*(1-t);
            e.x = e.startX+(e.aimX-e.w/2-e.startX)*t;

        }
        if(e.timer <= 0){

            e.y = e.floor-e.h;
            if(e.move === "dive" && e.enraged)
                wave(s,e);
            if(e.nextMove)
                begin(s,e,target,e.nextMove);
            else{

                e.mode = "recover";
                e.exposed = true;
                e.timer = .62;

            }

        }

    }
    else if(e.mode === "recover" && e.timer <= 0){

        e.mode = "idle";
        e.exposed = false;
        e.timer = e.enraged ? .12 : .24;

    }
    else if(e.mode === "stun" && e.timer <= 0){

        e.mode = "idle";
        e.exposed = false;
        e.timer = .3;

    }
    if(Math.abs(e.knock) > 1){

        e.x += e.knock*.25*dt;
        e.knock *= Math.exp(-dt*11);

    }
    e.x = clamp(e.x,e.left,e.right-e.w);

}
