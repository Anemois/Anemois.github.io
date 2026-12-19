// Seeded random numbers for the rules. The generator's whole state is one
// number kept on its owner (`o.seed`), so a run saves as plain JSON and a
// battle started from the same seed plays out the same way. Drawing and
// effects may use Math.random; the rules never do.


// mulberry32: advances o.seed and returns a number in [0, 1)
export function random(o){

    let t = o.seed = (o.seed + 0x6D2B79F5) | 0;

    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;

}


export const int = (o, low, high) => low + Math.floor(random(o) * (high - low + 1));

export const pick = (o, list) => list[Math.floor(random(o) * list.length)];

export const chance = (o, p) => random(o) < p;


// entries: [[value, weight], ...]
export function weighted(o, entries){

    const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
    let roll = random(o) * total;

    for(const [value, weight] of entries){

        roll -= weight;

        if(roll < 0)
            return value;

    }

    return entries[entries.length - 1][0];

}


// Fisher-Yates, in place
export function shuffle(o, list){

    for(let i = list.length - 1; i > 0; i--){

        const j = Math.floor(random(o) * (i + 1));

        [list[i], list[j]] = [list[j], list[i]];

    }

    return list;

}


// a fresh seed for a new run or battle
export const newSeed = o => Math.floor(random(o) * 2 ** 31);
