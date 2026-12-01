// The graph is also the map. A door always leads back to the physical doorway on the opposite wall.
export const OPPOSITE = {west:"east", east:"west", north:"south", south:"north"};
const DIRECTIONS = {west:[-1,0], east:[1,0], north:[0,-1], south:[0,1]};
export const PLACES = {
    entry:"Dock", seal:"Furnace", boss:"Keeper", cache:"Tool crib", spring:"Pump", passage:"Passage"
};
export const SYMBOL = {entry:"○", seal:"◆", boss:"×", cache:"+", spring:"≈", passage:"·"};
const NAMES = {
    lift:"Chain Lift", crossing:"Rail Crossing", gantry:"Crane Walk", kiln:"Casting Floor", sluice:"Flood Channel"
};


export function randomSource(seed){

    let a = seed >>> 0;
    return () => {

        a = (a + 0x6D2B79F5) >>> 0;
        let t = Math.imul(a ^ a >>> 15, a | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;

    };

}


export function weave(seed, region){

    const roll = randomSource(seed ^ Math.imul(region + 1, 2654435761));
    const nodes = [];
    const side = roll() < .5 ? -1 : 1;
    const rise = roll() < .5 ? -1 : 1;
    function add(x,y,kind = "passage"){

        const n = {id:nodes.length,x:x*side,y:y*rise,links:{},kind};
        nodes.push(n);
        return n;

    }
    function link(a,b){

        const dir = Object.keys(DIRECTIONS).find(d => a.x+DIRECTIONS[d][0] === b.x && a.y+DIRECTIONS[d][1] === b.y);
        a.links[dir] = b.id;
        b.links[OPPOSITE[dir]] = a.id;

    }

    // A short, guarded rail and a longer outfitting route rejoin outside the keeper.
    const dock = add(0,0,"entry"), hot = add(1,0,"seal"), junction = add(2,0);
    link(dock,hot);
    link(hot,junction);
    link(junction,add(3,0,"boss"));
    const crib = add(-1,0,"cache");
    link(dock,crib);
    let tip = crib;
    function extend(x,y,kind){

        const n = add(x,y,kind);
        link(tip,n);
        tip = n;
        return n;

    }
    const height = 1 + Math.floor(roll()*2);
    for(let y = 1; y <= height; y++)
        extend(-1,y);
    const coldX = Math.floor(roll()*2);
    for(let x = 0; x <= 2; x++)
        extend(x,height,x === coldX ? "seal" : "passage");
    for(let y = height-1; y > 0; y--)
        extend(2,y);
    link(tip,junction);

    // A pump and side galleries grow off different parts of the loop each run.
    const budget = nodes.length + 2 + Math.floor(roll()*3);
    while(nodes.length < budget){

        const options = [];
        for(const n of nodes){

            if(n.kind === "boss" || n.kind === "entry" || n === hot)
                continue;
            for(const [dx,dy] of Object.values(DIRECTIONS)){

                const x = n.x+dx, y = n.y+dy;
                if(Math.abs(x) < 5 && Math.abs(y) < 4 && !nodes.some(room => room.x === x && room.y === y))
                    options.push([n,x*side,y*rise]);

            }

        }
        const [from,x,y] = options[Math.floor(roll()*options.length)];
        link(from,add(x,y));
    }
    // Put the heal at a dead end so detouring from the route always buys something.
    const ends = nodes.filter(n => n.kind === "passage" && Object.keys(n.links).length === 1);
    ends[Math.floor(roll()*ends.length)].kind = "spring";
    for(const end of ends)
        if(end.kind === "passage") end.kind = "cache";

    let deck = [];
    for(const n of nodes){

        if(!deck.length){

            deck = Object.keys(NAMES);
            for(let i = deck.length-1; i > 0; i--){

                const j = Math.floor(roll()*(i+1));
                [deck[i],deck[j]] = [deck[j],deck[i]];

            }

        }
        n.hot = n === hot;
        n.layout = {boss:"arena",entry:"crossing",spring:"haven",cache:"haven",seal:n.hot ? "kiln" : "sluice"}[n.kind] || deck.pop();
        n.name = {entry:"Salvage Dock",boss:"Keeper’s Lock",spring:"Bilge Pump",cache:"Tool Crib",
            seal:n.hot ? "Red Furnace" : "Cold Furnace"}[n.kind] || NAMES[n.layout];

    }
    return nodes;

}


export function doorwayLocked(s, door){

    return s.nodes[door.to].kind === "boss" && !s.seals;

}


export function nearby(s, p){

    const available = [...s.doors];
    if(s.altar && !s.taken.includes(s.room))
        available.push(s.altar);
    return available.filter(item => Math.abs(p.x+p.w/2-item.x) <= 56 && Math.abs(p.y+p.h-item.y) <= 52)
        .sort((a,b) => Math.abs(p.x+p.w/2-a.x)-Math.abs(p.x+p.w/2-b.x))[0];

}
