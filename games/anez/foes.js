// The crew of the Works. Each kind has a body, a few numbers and a small mind.
// Every mind walks the same beat: idle (patrol or hover), warn (the tell),
// strike, recover. A hit can cut a light foe's tell short; heavy ones shrug it off.
import {moveBody, blocked, clearLine, center, middle, clamp, overlaps, MAX_FALL} from "./physics.js";
import {might} from "./world.js";
import {roll} from "./labyrinth.js";

// body: walk (gravity, keeps to its floor), fly, hop, mount (fixed to rock) or ghost (passes rock).
export const FOES = {
    rigger:{name:"Drowned Rigger", w:33, h:48, hp:36, dmg:12, cost:2, scrap:6, body:"walk"},
    moth:{name:"Cinder Moth", w:44, h:35, hp:22, dmg:10, cost:2, scrap:6, body:"fly"},
    sludge:{name:"Bilge Sludge", w:34, h:26, hp:24, dmg:10, cost:1, scrap:4, body:"hop"},
    driver:{name:"Pile Driver", w:46, h:59, hp:80, dmg:18, cost:4, scrap:14, body:"walk", heavy:true},
    lamp:{name:"Lamp Sentry", w:30, h:30, hp:34, dmg:10, cost:2, scrap:7, body:"mount", heavy:true},
    wisp:{name:"Spark Wisp", w:26, h:30, hp:16, dmg:10, cost:1, scrap:4, body:"ghost"},
    hatch:{name:"Hatchman", w:36, h:50, hp:50, dmg:14, cost:3, scrap:10, body:"walk", shield:true},
    crab:{name:"Bomb Crab", w:46, h:34, hp:44, dmg:16, cost:3, scrap:10, body:"walk"},
    mimic:{name:"Mimic", w:46, h:38, hp:70, dmg:16, cost:0, scrap:60, body:"hop", heavy:true}
};
const GRAVITY = 1500;


// x is the middle of the spot, y the floor under it.
export function makeFoe(s, kind, id, x, y, elite = false){

    const base = FOES[kind], power = might(s.wing,s.tide);
    const grow = elite ? 1.18 : 1;
    const w = Math.round(base.w*grow), h = Math.round(base.h*grow);
    const crew = s.players.length === 2 ? 1.5 : 1;
    const hp = Math.round(base.hp*power.hp*crew*(elite ? 2.4 : 1));
    return {
        id, kind, x:x-w/2, y:y-h, w, h, vx:0, vy:0, face:roll(s) < .5 ? -1 : 1, hp, maxHp:hp,
        dmg:Math.round(base.dmg*power.dmg*(elite ? 1.25 : 1)), elite, boss:false, heavy:Boolean(base.heavy),
        mode:kind === "mimic" ? "sleep" : "idle", timer:.5+roll(s)*.8, move:"", windup:1, hit:0, knock:0, stop:0,
        grounded:false, phase:roll(s)*6.28, hitSlots:[], homeX:x, homeY:y-h/2, alert:false, guard:base.shield ? 1 : 0,
        scrap:Math.round(base.scrap*power.scrap*(elite ? 5 : 1)), tempo:elite ? .82 : 1
    };

}


function nearest(e, alive){

    return alive.reduce((a,b) =>
        Math.hypot(center(a)-center(e),middle(a)-middle(e)) <= Math.hypot(center(b)-center(e),middle(b)-middle(e)) ? a : b);

}


// Sight needs range and a clear line. Once a foe has seen a diver it stays alert.
function sees(s, e, p, range, tall = 140){

    const seen = Math.abs(center(p)-center(e)) < range && Math.abs(middle(p)-middle(e)) < tall &&
        clearLine(s.geo,center(e),middle(e),center(p),middle(p));
    e.alert ||= seen;
    return seen;

}


export function warn(s, e, move, time){

    e.mode = "warn";
    e.move = move;
    e.windup = e.timer = time*e.tempo;
    e.hitSlots = [];
    s.events.push({kind:"warning",x:center(e),y:e.y,move,boss:e.boss});

}


function recover(e, time){

    e.mode = "recover";
    e.timer = time*e.tempo;
    e.vx = 0;

}


function idle(s, e, time){

    e.mode = "idle";
    e.move = "";
    e.timer = time*e.tempo*(.8+roll(s)*.4);

}


// Patrol a floor, or chase a diver along it. Walkers never step off their floor.
function walk(s, e, speed, toward){

    if(toward)
        e.face = toward;
    if(blocked(s.geo,e,e.face)){

        if(!toward)
            e.face = -e.face;
        e.vx = 0;
        return;

    }
    e.vx = e.face*speed;

}


function ember(s, e, angle, speed, extra = {}){

    s.shots.push({kind:"ember",x:center(e),y:middle(e),vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
        r:7,life:3,dmg:e.dmg,source:e.id,...extra});

}


export function groundWave(s, e, dir, speed, owner){

    s.shots.push({kind:"wave",x:center(e)+dir*e.w*.4,y:e.y+e.h-11,vx:dir*speed,vy:0,r:11,life:2.6,
        dmg:e.dmg,owner,hit:[]});

}


const AI = {

    rigger(s, e, p, dt){

        const dx = center(p)-center(e), seen = sees(s,e,p,400);
        if(e.mode === "idle"){

            walk(s,e,e.alert ? 105 : 42,e.alert ? Math.sign(dx) || e.face : 0);
            if(seen && Math.abs(dx) < 130 && e.timer <= 0){

                e.face = Math.sign(dx) || e.face;
                warn(s,e,"lunge",.42);

            }

        }
        else if(e.mode === "warn"){

            e.vx = 0;
            if(e.timer <= 0){

                e.mode = "strike";
                e.timer = .26;
                e.activeAge = 0;

            }

        }
        else if(e.mode === "strike"){

            e.activeAge += dt;
            e.vx = blocked(s.geo,e,e.face) ? 0 : e.face*420;
            if(e.timer <= 0){

                // Deeper in, a rigger hooks twice.
                if(s.wing === 2 && !e.again){

                    e.again = true;
                    e.face = Math.sign(dx) || e.face;
                    warn(s,e,"lunge",.3);

                }
                else{

                    e.again = false;
                    recover(e,.45);

                }

            }

        }
        else if(e.timer <= 0)
            idle(s,e,.6);

    },

    moth(s, e, p, dt){

        const seen = sees(s,e,p,520,360);
        const side = center(e) < center(p) ? -1 : 1;
        let tx = center(p)+side*190, ty = p.y-70+Math.sin(s.time*2+e.phase)*14;
        if(!e.alert){

            tx = e.homeX+Math.sin(s.time*.7+e.phase)*60;
            ty = e.homeY+Math.sin(s.time*1.3+e.phase)*20;

        }
        e.face = center(p) > center(e) ? 1 : -1;
        const pace = e.mode === "warn" ? 20 : 125;
        const dx = tx-center(e), dy = ty-middle(e), length = Math.hypot(dx,dy) || 1;
        const ease = Math.min(1,dt*3);
        e.vx += (dx/length*Math.min(pace,length*3)-e.vx)*ease;
        e.vy += (dy/length*Math.min(pace,length*3)-e.vy)*ease;
        if(e.mode === "idle" && seen && e.timer <= 0){

            warn(s,e,"volley",.52);
            e.aimX = center(p);
            e.aimY = middle(p);

        }
        else if(e.mode === "warn"){

            e.aimX = center(p);
            e.aimY = middle(p);
            if(e.timer <= 0){

                const count = 1+s.wing, angle = Math.atan2(e.aimY-middle(e),e.aimX-center(e));
                for(let i = 0; i < count; i++)
                    ember(s,e,angle+(i-(count-1)/2)*.26,265);
                s.events.push({kind:"volley",x:center(e),y:middle(e)});
                recover(e,.3);

            }

        }
        else if(e.mode === "recover" && e.timer <= 0)
            idle(s,e,1.9);

    },

    sludge(s, e, p){

        const dx = center(p)-center(e);
        const near = Math.hypot(dx,middle(p)-middle(e)) < 460;
        e.alert ||= near;
        if(e.mode === "idle"){

            if(e.grounded)
                e.vx = 0;
            if(e.grounded && e.timer <= 0){

                e.face = e.alert ? Math.sign(dx) || e.face : roll(s) < .5 ? -1 : 1;
                warn(s,e,"hop",e.kind === "mimic" ? .22 : .32);

            }

        }
        else if(e.mode === "warn"){

            e.vx = 0;
            if(e.timer <= 0){

                e.mode = "strike";
                e.left = false;
                e.vy = e.kind === "mimic" ? -560 : -470-40*s.wing;
                e.vx = e.face*(e.alert ? clamp(Math.abs(dx)*1.15,90,e.kind === "mimic" ? 300 : 230) : 80);
                s.events.push({kind:"hop",x:center(e),y:e.y+e.h});

            }

        }
        else if(e.mode === "strike"){

            if(!e.grounded)
                e.left = true;
            if(e.wall)
                e.vx = -e.vx*.4;
            if(e.left && e.grounded){

                s.events.push({kind:"land",x:center(e),y:e.y+e.h,heavy:e.kind === "mimic"});
                recover(e,.18);

            }

        }
        else if(e.timer <= 0)
            idle(s,e,e.kind === "mimic" ? .35 : .9);

    },

    driver(s, e, p, dt){

        const dx = center(p)-center(e), seen = sees(s,e,p,430);
        if(e.mode === "idle"){

            walk(s,e,e.alert ? 72 : 34,e.alert ? Math.sign(dx) || e.face : 0);
            if(seen && Math.abs(dx) < 160 && Math.abs(middle(p)-middle(e)) < 90 && e.timer <= 0){

                e.face = Math.sign(dx) || e.face;
                warn(s,e,"slam",.62);

            }

        }
        else if(e.mode === "warn"){

            e.vx = 0;
            if(e.timer <= 0){

                e.mode = "strike";
                e.timer = .22;
                e.activeAge = 0;
                groundWave(s,e,-1,300);
                groundWave(s,e,1,300);
                s.events.push({kind:"slam",x:center(e)+e.face*20,y:e.y+e.h});

            }

        }
        else if(e.mode === "strike"){

            e.activeAge += dt;
            if(e.timer <= 0)
                recover(e,.75);

        }
        else if(e.timer <= 0)
            idle(s,e,.9);

    },

    lamp(s, e, p){

        const seen = sees(s,e,p,560,420);
        e.aimX = center(p);
        e.aimY = middle(p);
        if(e.mode === "idle" && seen && e.timer <= 0)
            warn(s,e,"shot",.5);
        else if(e.mode === "warn" && e.timer <= 0){

            const angle = Math.atan2(e.aimY-middle(e),e.aimX-center(e));
            const spread = s.wing === 2 ? [-.3,0,.3] : [0];
            for(const offset of spread)
                ember(s,e,angle+offset,235);
            s.events.push({kind:"volley",x:center(e),y:middle(e)});
            recover(e,.25);

        }
        else if(e.mode === "recover" && e.timer <= 0)
            idle(s,e,1.9);

    },

    wisp(s, e, p, dt){

        const dx = center(p)-center(e), dy = middle(p)-middle(e), length = Math.hypot(dx,dy) || 1;
        e.alert ||= length < 520;
        e.face = dx > 0 ? 1 : -1;
        const pace = e.mode === "recover" ? 0 : e.alert ? 72+16*s.wing : 0;
        const ease = Math.min(1,dt*2.2);
        e.vx += (dx/length*pace+Math.cos(s.time*2.6+e.phase)*30-e.vx)*ease;
        e.vy += (dy/length*pace+Math.sin(s.time*3.1+e.phase)*30-e.vy)*ease;
        if(e.mode === "recover" && e.timer <= 0)
            idle(s,e,0);

    },

    hatch(s, e, p, dt){

        const dx = center(p)-center(e), seen = sees(s,e,p,400);
        // A hatchman turns its shield slowly, so a diver can slip behind it.
        e.turn = Math.max(0,(e.turn || 0)-dt);
        const toward = Math.sign(dx) || e.face;
        if(e.mode === "idle"){

            if(e.alert && toward !== e.face && !e.turn){

                e.face = toward;
                e.turn = .55;

            }
            walk(s,e,e.alert ? 70 : 38,e.alert ? e.face : 0);
            if(seen && toward === e.face && Math.abs(dx) < 120 && e.timer <= 0)
                warn(s,e,"bash",.45);

        }
        else if(e.mode === "warn"){

            e.vx = 0;
            if(e.timer <= 0){

                e.mode = "strike";
                e.timer = .22;
                e.activeAge = 0;

            }

        }
        else if(e.mode === "strike"){

            e.activeAge += dt;
            e.vx = blocked(s.geo,e,e.face) ? 0 : e.face*340;
            if(e.timer <= 0)
                recover(e,.5);

        }
        else if(e.mode === "stun"){

            e.vx = 0;
            if(e.timer <= 0){

                e.guard = 1;
                idle(s,e,.4);

            }

        }
        else if(e.timer <= 0)
            idle(s,e,.7);

    },

    crab(s, e, p){

        const dx = center(p)-center(e), seen = sees(s,e,p,520,220);
        if(e.mode === "idle"){

            // A crab keeps its distance and scuttles back from a diver who closes in.
            const away = Math.abs(dx) < 190 ? -Math.sign(dx) : Math.abs(dx) > 330 ? Math.sign(dx) : 0;
            if(e.alert && away){

                walk(s,e,95,away);
                e.face = Math.sign(dx) || e.face;

            }
            else
                walk(s,e,e.alert ? 0 : 36,0);
            if(seen && e.timer <= 0){

                e.face = Math.sign(dx) || e.face;
                warn(s,e,"lob",.5);
                e.aimX = center(p);
                e.aimY = p.y+p.h;

            }

        }
        else if(e.mode === "warn"){

            e.vx = 0;
            if(e.timer <= 0){

                const reach = clamp(e.aimX-center(e),-340,340);
                const rise = clamp((e.y+e.h-e.aimY)*1.4,0,260);
                s.shots.push({kind:"bomb",x:center(e),y:e.y+4,vx:reach/.85,vy:-430-rise,r:9,life:4,dmg:e.dmg,source:e.id,fuse:0});
                s.events.push({kind:"lob",x:center(e),y:e.y});
                recover(e,.35);

            }

        }
        else if(e.mode === "recover" && e.timer <= 0)
            idle(s,e,2.1);

    },

    mimic(s, e, p, dt){

        if(e.mode === "sleep"){

            if(Math.abs(center(p)-center(e)) < 86 && Math.abs(middle(p)-middle(e)) < 70)
                wake(s,e);
            return;

        }
        AI.sludge(s,e,p,dt);

    }

};


export function wake(s, e){

    if(e.mode !== "sleep")
        return;
    e.alert = true;
    idle(s,e,.15);
    s.events.push({kind:"mimic",x:center(e),y:middle(e)});

}


// The part of a foe that hurts while it strikes, besides its body.
export function strikeBox(e){

    if(e.mode !== "strike")
        return null;
    const front = (width, top, height) => ({x:e.face > 0 ? e.x+e.w*.55 : e.x+e.w*.45-width, y:e.y+e.h*top, w:width, h:e.h*height});
    if(e.kind === "rigger") return front(34,.28,.42);
    if(e.kind === "driver") return e.activeAge < .14 ? front(42,.45,.55) : null;
    if(e.kind === "hatch") return front(22,.12,.8);
    if(e.kind === "mimic") return front(20,.1,.6);
    return null;

}


// Only foes whose body is their attack hurt by touch, so standing at sword range is safe.
// The rest hurt with their strikes alone.
export function contact(e){

    if(e.hp <= 0 || e.mode === "sleep" || e.mode === "stun")
        return 0;
    if(e.kind === "wisp" || e.kind === "sludge" && e.mode === "strike")
        return e.dmg;
    return e.mode === "strike" && e.kind !== "lamp" ? Math.round(e.dmg*.6) : 0;

}


export function stepFoe(s, e, alive, dt){

    if(e.stop > 0){

        e.stop -= dt;
        return;

    }
    e.hit = Math.max(0,e.hit-dt);
    e.timer -= dt;
    const p = nearest(e,alive);
    const body = FOES[e.kind].body;
    AI[e.kind](s,e,p,dt);
    const knock = e.heavy ? e.knock*.35 : e.knock;
    e.knock *= Math.exp(-dt*10);
    if(body === "walk" || body === "hop"){

        // A knock can throw a walker off its floor, even into spikes.
        e.vy = Math.min(MAX_FALL,e.vy+GRAVITY*dt);
        const vx = e.vx;
        e.vx = vx+knock;
        moveBody(s.geo,e,dt);
        e.vx = vx;

    }
    else if(body === "fly"){

        const vx = e.vx, vy = e.vy;
        e.vx += knock;
        moveBody(s.geo,e,dt);
        e.vx = vx;
        e.vy = e.bumped ? 0 : vy;

    }
    else if(body === "ghost"){

        e.x += (e.vx+knock)*dt;
        e.y += e.vy*dt;

    }
    e.x = clamp(e.x,0,s.geo.width-e.w);
    if(body !== "walk" && body !== "hop")
        e.y = clamp(e.y,0,s.geo.height-e.h);
    // A foe knocked into a pit is gone, and its scrap with it.
    if(e.y > s.geo.height+60)
        e.hp = 0;

}


// What a diver touching or meeting this foe would take, and from where.
export function threat(e, p){

    const box = strikeBox(e);
    if(box && !e.hitSlots.includes(p.slot) && overlaps(p,box))
        return {amount:e.dmg, strike:true};
    const touch = contact(e);
    if(touch && overlaps(p,{x:e.x+4,y:e.y+4,w:e.w-8,h:e.h-6}))
        return {amount:touch, strike:false};
    return null;

}
