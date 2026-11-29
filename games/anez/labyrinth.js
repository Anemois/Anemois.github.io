// The graph is also the map. A door always leads back to the physical doorway on the opposite wall.
export const OPPOSITE = {west:"east", east:"west", north:"south", south:"north"};
const DIRECTIONS = {west:[-1,0], east:[1,0], north:[0,-1], south:[0,1]};
export const PLACES = {
    entry:"Landing", seal:"Bell chamber", boss:"Keeper", cache:"Armory", spring:"Well", passage:"Passage"
};
export const SYMBOL = {entry:"○", seal:"◇", boss:"×", cache:"+", spring:"≈", passage:"·"};
const NAMES = {
    shaft:"The Flue", span:"Broken Span", stair:"Switchback", vault:"Root Vault",
    shrine:"Stillwater", arena:"The Lock", landing:"Thread Landing"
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
    const at = (x,y) => nodes.find(n => n.x === x && n.y === y);
    const add = (x,y) => {

        const node = {id:nodes.length,x,y,links:{},kind:"passage"};
        nodes.push(node);
        for(const [d,[dx,dy]] of Object.entries(DIRECTIONS)){

            const neighbor = at(x+dx,y+dy);
            if(neighbor){

                node.links[d] = neighbor.id;
                neighbor.links[OPPOSITE[d]] = node.id;

            }

        }
        return node;

    };
    // A junction and one loop are structural guarantees. Grow the remaining branches from their frontier.
    const side = roll() < .5 ? -1 : 1;
    const vertical = roll() < .5 ? -1 : 1;
    add(0,0); add(-1,0); add(1,0); add(0,vertical); add(side,vertical);
    while(nodes.length < 12){

        const frontier = [];
        for(const node of nodes){

            for(const [dx,dy] of Object.values(DIRECTIONS)){

                const x = node.x+dx, y = node.y+dy;
                if(Math.abs(x) <= 3 && Math.abs(y) <= 2 && !at(x,y))
                    frontier.push([x,y]);

            }

        }
        add(...frontier[Math.floor(roll()*frontier.length)]);

    }

    const depth = new Map([[0,0]]), queue = [0];
    for(const id of queue){

        for(const next of Object.values(nodes[id].links)){

            if(!depth.has(next)){

                depth.set(next,depth.get(id)+1);
                queue.push(next);

            }

        }

    }

    const ranked = nodes.slice(1).map(n => ({n,score:depth.get(n.id)+roll()*.8})).sort((a,b) => b.score-a.score);
    nodes[0].kind = "entry";
    ranked.shift().n.kind = "boss";
    // One bell is enough. The second is an optional fight and a second weapon draft.
    const farBell = ranked.shift().n;
    farBell.kind = "seal";
    const other = ranked.filter(({n}) => Math.abs(n.x-farBell.x)+Math.abs(n.y-farBell.y) >= 2);
    const nearBell = (other.length ? other : ranked).at(-1).n;
    nearBell.kind = "seal";
    const open = ranked.filter(({n}) => n.kind === "passage");
    open.splice(Math.floor(roll()*open.length),1)[0].n.kind = "spring";
    open.splice(Math.floor(roll()*open.length),1)[0].n.kind = "cache";
    for(const n of nodes){

        const geometry = {boss:"arena",entry:"landing",spring:"shrine",cache:"vault"};
        n.layout = geometry[n.kind] || ["shaft","span","stair","vault"][Math.floor(roll()*4)];
        n.name = n.kind === "seal" ? (n === nearBell ? "Near Bell" : "Far Bell") :
            n.kind === "cache" ? "Needle Armory" : NAMES[n.layout];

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
