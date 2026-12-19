// Everything that flies or burns: embers, bombs, ground waves and falling columns from foes,
// the divers' thrown tools and returned embers, and the Last Kiln's furnace grates.
import {CELL, ROCK, LEDGE, cell, rockAt, center, overlaps} from "./physics.js";
import {hurtFoe, blow} from "./combat.js";
import {hurtHero} from "./hero.js";
import {might} from "./world.js";

const box = shot => ({x:shot.x-shot.r, y:shot.y-shot.r, w:2*shot.r, h:2*shot.r});
// A grate idles, glows as a warning, then burns until its cycle ends.
export const GRATE = {cycle:3.4, warn:2.2, fire:2.8};


function fly(shot, dt, gravity = 0){

    shot.vy += gravity*dt;
    shot.x += shot.vx*dt;
    shot.y += shot.vy*dt;

}


// Rock, or the top of a ledge met from above.
function solid(geo, x, y, vy){

    const kind = cell(geo,Math.floor(x/CELL),Math.floor(y/CELL));
    return kind === ROCK || kind === LEDGE && vy > 0 && y%CELL < 18;

}


function floorBelow(geo, x, y){

    for(let row = Math.max(0,Math.floor(y/CELL)); row < geo.rows; row++){

        const kind = cell(geo,Math.floor(x/CELL),row);
        if(kind === ROCK || kind === LEDGE)
            return row*CELL;

    }
    return geo.height;

}


function fizzle(s, shot){

    shot.life = 0;
    s.events.push({kind:"fizzle",x:shot.x,y:shot.y,shot:shot.kind});

}


// A foe's shot hurts the first diver it meets, unless that diver is dodging.
function strikeDivers(s, shot, area, alive){

    for(const p of alive){

        if(shot.hit?.includes(p.slot) || !overlaps(p,area))
            continue;
        const source = s.enemies.find(e => e.id === shot.source && e.hp > 0);
        const face = Math.sign(shot.vx) || Math.sign(center(p)-shot.x) || 1;
        if(hurtHero(s,p,shot.dmg,face,source,shot.kind)){

            shot.hit?.push(p.slot);
            return true;

        }

    }
    return false;

}


// A diver's shot cuts each foe once. Thrown tools roll their damage now, so they can crit.
function strikeFoes(s, shot, area, style){

    let struck = false;
    for(const e of s.enemies){

        if(e.hp <= 0 || shot.hit.includes(e.id) || !overlaps(e,area))
            continue;
        shot.hit.push(e.id);
        const p = s.players[shot.owner];
        const amount = shot.scale && p ? blow(s,p,shot.scale) : {amount:shot.dmg, crit:false};
        hurtFoe(s,e,{...amount,face:Math.sign(shot.vx) || shot.face || 1,style,slot:shot.owner,point:{x:shot.x,y:shot.y}});
        struck = true;

    }
    return struck;

}


function explode(s, shot, alive){

    shot.life = 0;
    s.events.push({kind:"boom",x:shot.x,y:shot.y});
    const blast = {x:shot.x-70,y:shot.y-70,w:140,h:140};
    for(const p of alive)
        if(overlaps(p,blast)) hurtHero(s,p,shot.dmg,Math.sign(center(p)-shot.x) || 1,null,"crab");
    for(const e of s.enemies){

        if(e.hp > 0 && !e.boss && overlaps(e,blast))
            hurtFoe(s,e,{amount:shot.dmg,crit:false,face:Math.sign(center(e)-shot.x) || 1,style:"blast",slot:-1});

    }

}


const FLIGHT = {

    ember(s, shot, dt, alive){

        fly(shot,dt);
        if(rockAt(s.geo,shot.x,shot.y))
            fizzle(s,shot);
        else if(strikeDivers(s,shot,box(shot),alive))
            shot.life = 0;

    },

    // A ground wave runs along its floor until a wall or an edge stops it. Jump it.
    wave(s, shot, dt, alive){

        fly(shot,dt);
        const under = cell(s.geo,Math.floor(shot.x/CELL),Math.floor((shot.y+shot.r+4)/CELL));
        if(rockAt(s.geo,shot.x+Math.sign(shot.vx)*shot.r,shot.y) || under !== ROCK && under !== LEDGE)
            fizzle(s,shot);
        else if(shot.owner === undefined)
            strikeDivers(s,shot,box(shot),alive);
        else
            strikeFoes(s,shot,box(shot),"wave");

    },

    column(s, shot, dt, alive){

        fly(shot,dt);
        if(rockAt(s.geo,shot.x,shot.y)){

            shot.life = 0;
            s.events.push({kind:"impact",x:shot.x,y:Math.floor(shot.y/CELL)*CELL});
            return;

        }
        shot.hit ||= [];
        strikeDivers(s,shot,{x:shot.x-shot.r,y:shot.y-80,w:2*shot.r,h:80},alive);

    },

    bomb(s, shot, dt, alive){

        fly(shot,dt,1100);
        if(shot.life <= 0 || solid(s.geo,shot.x,shot.y+shot.r,shot.vy) || rockAt(s.geo,shot.x+Math.sign(shot.vx)*shot.r,shot.y) ||
            alive.some(p => overlaps(p,box(shot))))
            explode(s,shot,alive);

    },

    return(s, shot, dt){

        fly(shot,dt);
        if(rockAt(s.geo,shot.x,shot.y))
            fizzle(s,shot);
        else if(strikeFoes(s,shot,box(shot),"return"))
            shot.life = 0;

    },

    wheel(s, shot, dt){

        fly(shot,dt);
        if(rockAt(s.geo,shot.x,shot.y))
            fizzle(s,shot);
        else
            strikeFoes(s,shot,box(shot),"wheel");

    },

    wrench(s, shot, dt){

        fly(shot,dt,1300);
        if(rockAt(s.geo,shot.x,shot.y))
            fizzle(s,shot);
        else
            strikeFoes(s,shot,box(shot),"wrench");

    },

    // A harpoon sticks where it meets rock.
    harpoon(s, shot, dt){

        if(shot.stuck)
            return;
        fly(shot,dt);
        if(rockAt(s.geo,shot.x,shot.y)){

            shot.x -= shot.vx*dt;
            shot.stuck = true;
            shot.life = Math.min(shot.life,.35);
            s.events.push({kind:"fizzle",x:shot.x,y:shot.y,shot:"harpoon"});
            return;

        }
        strikeFoes(s,shot,box(shot),"harpoon");

    },

    // A saw disc flies out, then comes home through anything and can cut each foe again.
    saw(s, shot, dt){

        const owner = s.players[shot.owner];
        if(!shot.back && (shot.age > .42 || rockAt(s.geo,shot.x+Math.sign(shot.vx)*shot.r,shot.y))){

            shot.back = true;
            shot.hit = [];

        }
        if(shot.back && owner?.hp){

            const dx = center(owner)-shot.x, dy = owner.y+owner.h*.45-shot.y, length = Math.hypot(dx,dy) || 1;
            shot.vx = dx/length*780;
            shot.vy = dy/length*780;
            if(length < 24){

                shot.life = 0;
                return;

            }

        }
        else if(shot.back)
            shot.vx = -shot.face*780;
        fly(shot,dt);
        strikeFoes(s,shot,box(shot),"saw");

    },

    // A flare bursts on whatever it meets and leaves a patch of fire on the floor below.
    flare(s, shot, dt){

        fly(shot,dt,1000);
        const touched = s.enemies.some(e => e.hp > 0 && overlaps(e,box(shot)));
        if(!touched && shot.life > 0 && !solid(s.geo,shot.x,shot.y,shot.vy))
            return;
        if(!touched){

            shot.x -= shot.vx*dt;
            shot.y -= shot.vy*dt;

        }
        shot.life = 0;
        s.events.push({kind:"flare",x:shot.x,y:shot.y});
        strikeFoes(s,shot,{x:shot.x-75,y:shot.y-75,w:150,h:150},"flare");
        s.shots.push({kind:"fire",x:shot.x,y:floorBelow(s.geo,shot.x,shot.y),vx:0,vy:0,r:48,life:2.6,tick:0,
            owner:shot.owner,hit:[],scale:shot.scale*.25,face:shot.face});

    },

    fire(s, shot, dt){

        shot.tick -= dt;
        if(shot.tick > 0)
            return;
        shot.tick = .3;
        shot.hit = [];
        strikeFoes(s,shot,{x:shot.x-shot.r,y:shot.y-44,w:2*shot.r,h:44},"burn");

    }

};


export function stepShots(s, dt){

    const alive = s.players.filter(p => p.hp > 0);
    for(const shot of s.shots){

        shot.life -= dt;
        shot.age = (shot.age || 0)+dt;
        FLIGHT[shot.kind](s,shot,dt,alive);

    }
    s.shots = s.shots.filter(shot => shot.life > 0 && shot.x > -60 && shot.x < s.geo.width+60 && shot.y < s.geo.height+60);

}


export function grate(s, vent){

    const t = (s.time+vent.offset)%GRATE.cycle;
    return t < GRATE.warn ? "idle" : t < GRATE.fire ? "warn" : "fire";

}


// A burning grate hurts divers in its plume and badly scalds any foe led into it.
export function stepGrates(s){

    const alive = s.players.filter(p => p.hp > 0);
    for(const vent of s.vents){

        if(grate(s,vent) !== "fire"){

            vent.burned = null;
            continue;

        }
        if(!vent.burned){

            vent.burned = [];
            s.events.push({kind:"vent",x:vent.x,y:vent.y});

        }
        const plume = {x:vent.x-20,y:vent.y-150,w:40,h:150};
        for(const p of alive)
            if(overlaps(p,plume)) hurtHero(s,p,12*might(s.wing,s.tide).dmg,Math.sign(center(p)-vent.x) || 1,null,"grate");
        for(const e of s.enemies){

            if(e.hp <= 0 || e.boss || vent.burned.includes(e.id) || !overlaps(e,plume))
                continue;
            vent.burned.push(e.id);
            hurtFoe(s,e,{amount:e.maxHp*.35,crit:false,face:Math.sign(center(e)-vent.x) || 1,style:"steam",slot:-1});

        }

    }

}
