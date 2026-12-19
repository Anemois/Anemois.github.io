// A wing is a small labyrinth on a grid. Each room is one square of the map, and a
// door always leads to the doorway on the facing wall of the next room.
import {PASSAGES} from "./rooms.js";

export const OPPOSITE = {west:"east", east:"west", north:"south", south:"north"};
const STEPS = {west:[-1,0], east:[1,0], north:[0,-1], south:[0,1]};
export const SYMBOL = {entry:"○", boss:"×", pump:"≈", crib:"+", shrine:"✦", vault:"◆", passage:"·"};
export const PLACES = {entry:"Salvage Dock", boss:"Keeper’s Lock", pump:"Bilge Pump", crib:"Tool Crib", shrine:"Relic Shrine", vault:"Strongroom"};
// Dead ends hold the rooms worth a detour, in this order of need.
const SPECIALS = ["crib","pump","shrine","vault","vault","vault"];
const LOOKS = {entry:"dock", boss:"arena", pump:"chamber", crib:"chamber", shrine:"chamber", vault:"vault"};


export function randomSource(seed){

    let a = seed >>> 0;
    return () => {

        a = (a + 0x6D2B79F5) >>> 0;
        let t = Math.imul(a ^ a >>> 15, a | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;

    };

}


export function weave(seed, wing){

    const roll = randomSource(seed ^ Math.imul(wing+1,2654435761));
    const pick = list => list[Math.floor(roll()*list.length)];
    const nodes = [], at = new Map();
    const add = (x,y,kind = "passage") => {

        const n = {id:nodes.length,x,y,links:{},kind};
        nodes.push(n);
        at.set(x+","+y,n);
        return n;

    };
    const link = (a,b) => {

        const dir = Object.keys(STEPS).find(d => a.x+STEPS[d][0] === b.x && a.y+STEPS[d][1] === b.y);
        a.links[dir] = b.id;
        b.links[OPPOSITE[dir]] = a.id;

    };
    const free = (n,dir) => !at.has((n.x+STEPS[dir][0])+","+(n.y+STEPS[dir][1]));

    // The main line runs east from the dock to the keeper and turns north or south now and then.
    // It never steps west, so it can never cross itself.
    let tip = add(0,0,"entry"), last = "east";
    const length = 5+wing+Math.floor(roll()*2);
    for(let i = 0; i < length; i++){

        const dir = pick(["east","east","north","south"].filter(d => d !== OPPOSITE[last] && free(tip,d)));
        const n = add(tip.x+STEPS[dir][0],tip.y+STEPS[dir][1]);
        link(tip,n);
        tip = n;
        last = dir;

    }
    const keeper = add(tip.x+1,tip.y,"boss");
    link(tip,keeper);
    const line = nodes.filter(n => n.kind === "passage");

    // Side branches end in the rooms worth a detour.
    const ends = [];
    for(let tries = 0; ends.length < 4+wing && tries < 60; tries++){

        let n = pick(tries < 2 ? [nodes[0],...line.slice(0,2)] : line);
        const size = 1+Math.floor(roll()*2.4);
        let grown = 0;
        for(let i = 0; i < size; i++){

            const options = Object.keys(STEPS).filter(d => free(n,d) && Math.abs(n.y+STEPS[d][1]) < 4);
            if(!options.length)
                break;
            const dir = pick(options);
            const next = add(n.x+STEPS[dir][0],n.y+STEPS[dir][1]);
            link(n,next);
            n = next;
            grown++;

        }
        if(grown)
            ends.push(n);

    }
    ends.forEach((n,i) => n.kind = SPECIALS[i] || "vault");

    // A few loops between passages make the map a labyrinth rather than a tree.
    for(const a of nodes){

        for(const dir of ["east","south"]){

            const b = at.get((a.x+STEPS[dir][0])+","+(a.y+STEPS[dir][1]));
            if(b && a.kind === "passage" && b.kind === "passage" && a.links[dir] === undefined && roll() < .3)
                link(a,b);

        }

    }

    // Depth from the dock sets how crowded a room is.
    const depth = new Map([[0,0]]);
    for(const [id,d] of depth)
        for(const to of Object.values(nodes[id].links)) if(!depth.has(to)) depth.set(to,d+1);
    for(const n of nodes){

        n.depth = depth.get(n.id);
        n.mirror = roll() < .5;
        if(LOOKS[n.kind])
            n.look = LOOKS[n.kind];
        else{

            // The Last Kiln vents fire; elsewhere a room avoids its neighbours' look.
            const taken = Object.values(n.links).map(id => nodes[id].look);
            const pool = PASSAGES.filter(key => !taken.includes(key) && (key !== "vents" || wing === 2));
            n.look = pick(wing === 2 && roll() < .3 ? ["vents"] : pool);

        }

    }
    return nodes;

}


// The dive's own dice. The state is a plain number, so a run can be copied and sent.
export function roll(s){

    s.luck = (s.luck+0x6D2B79F5) >>> 0;
    let t = Math.imul(s.luck ^ s.luck >>> 15, s.luck | 1);
    t ^= t+Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0)/4294967296;

}
