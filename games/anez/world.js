import {randomSource} from "./labyrinth.js";
export const REGIONS = ["The Drowned Works", "The Chain Loft", "The Last Kiln"];
export const BOSSES = ["The Shift Foreman", "The Cable Widow", "The Furnace Saint"];
export const WEAPONS = {
    sabre: {name:"Scrap sabre", reach:78, power:2, cooldown:.25, window:.19},
    pike: {name:"Rivet lance", reach:120, power:2, cooldown:.34, window:.23},
    cleaver: {name:"Rail cleaver", reach:84, power:4, cooldown:.45, window:.30}
};
export const RELICS = {
    step:["Split sole","Jump a second time in midair."],
    edge:["Grinding stone","Add one damage to every blade hit."],
    heart:["Second lung","Gain two health and refill your tanks."],
    arc:["Saw bearing","Your third swing fires a cutting wheel."],
    coil:["Shock sole","Vaults send a shock through nearby enemies."]
};
export const WEAPON_TEXT = {
    sabre:"Fast cuts. The third swing lunges forward.",
    pike:"The far half of a thrust deals two extra damage.",
    cleaver:"Slow, heavy swings. The finisher breaks a guard’s windup."
};


export function offerings(seed, room, player, kind){

    const roll = randomSource(seed ^ Math.imul(room + 37, 2654435761) ^ (player.slot + 1));
    const weapons = Object.keys(WEAPONS).filter(key => key !== player.weapon);
    const relics = Object.keys(RELICS).filter(key => !({step:player.airStep,arc:player.arc,coil:player.coil}[key]));
    const pick = list => list.splice(Math.floor(roll() * list.length), 1)[0];
    const first = pick(weapons);
    return [first,kind === "cache" ? pick(weapons) : pick(relics),pick(relics)];

}


const BODIES = {
    husk: [33, 48, 4], moth: [44, 35, 4], gravedigger: [46, 59, 7],
    sexton: [78, 105, 43], widow: [91, 88, 54], saint: [89, 124, 67]
};


function enemy(kind, id, x, floor, region, players, random){

    const [w,h,base] = BODIES[kind];
    const boss = ["sexton", "widow", "saint"].includes(kind);
    const maxHp = Math.round((base + (boss ? 0 : region * 1.5)) * (players === 2 ? (boss ? 1.65 : 1.4) : 1));
    return {
        id, kind, boss, x, y: floor.y - h - (kind === "moth" ? 36 : 0),
        w, h, hp: maxHp, maxHp, face: -1, mode: "idle", timer: 0.4 + random(),
        move: "", pattern: Math.floor(random() * 3), left: floor.x, right: floor.x + floor.w,
        floor: floor.y, phase: random() * 6.28, hit: 0, hitSlots: []
    };

}


export function chamber(seed, region, node, players){

    const roomSeed = (seed ^ Math.imul(node.id+1,2246822519) ^ Math.imul(region+1,3266489917)) >>> 0;
    const random = randomSource(roomSeed);
    const {layout, kind} = node;
    const width = ({gantry:1240,sluice:1200,lift:920,haven:850,arena:1152})[layout] || 1040;
    const platforms = [], enemies = [], drums = [];
    const ground = (x,w) => platforms.push({x,y:465,w,h:95,kind:"ground"});
    const ledge = (x,y,w) => platforms.push({x,y,w,h:15,kind:"ledge"});
    const mid = width/2, mirror = random() < .5 ? -1 : 1;
    if(layout === "sluice" || layout === "gantry"){

        const gap = layout === "sluice" ? 112 : 82;
        ground(0,246);
        ground(246+gap,width-2*(246+gap));
        ground(width-246,246);

    }
    else
        ground(0,width);

    // Each silhouette has a walkable ascent. A vault is a shortcut, never an entry requirement.
    const stairs = {
        kiln:[[-172,368,165],[12,279,148],[176,185,156]],
        gantry:[[-140,362,150],[54,276,170],[218,184,156]],
        sluice:[[-108,370,150],[57,287,141],[-98,196,163]],
        lift:[[-72,369,134],[73,276,136],[-54,178,146]],
        crossing:[[-196,369,159],[-20,277,144],[145,183,165]]
    };
    const steps = stairs[layout] || [[-171,369,157],[-7,280,151],[155,190,161]];
    const skew = Math.floor(random()*27)-13;
    const stairsNeeded = node.links.north !== undefined;
    const count = stairsNeeded ? 3 : layout === "haven" ? 1 : 2;
    for(const [offset,y,w] of steps.slice(0,count))
        ledge(mid+(offset+skew)*mirror-w/2,y,w);
    if(layout === "arena" || layout === "kiln")
        ledge(mid+255*mirror-63,365,126);
    if(layout === "gantry" || layout === "sluice"){

        ledge(222,399,121);
        ledge(width-343,399,121);

    }
    const upper = [mid+(steps[2][0]+skew)*mirror, steps[2][1]];
    const anchors = {west:[40,465],east:[width-40,465],south:[mid+94,465],north:upper};
    const doors = Object.entries(node.links).map(([dir,to]) => ({dir,to,x:anchors[dir][0],y:anchors[dir][1]}));
    const altar = ["spring","cache","seal","boss"].includes(kind) ? {x:mid-47,y:465,kind} : null;
    const floors = platforms.filter(f => f.kind === "ground");
    function addFoe(type, fraction, perch){

        const x = width*fraction;
        const floor = perch || floors.reduce((a,b) => {
            const gap = f => Math.max(f.x-x,x-(f.x+f.w-50),0);
            return gap(a) <= gap(b) ? a : b;
        });
        const at = Math.max(floor.x+4,Math.min(floor.x+floor.w-BODIES[type][0]-4,x));
        enemies.push(enemy(type,enemies.length+1,at,floor,region,players,random));

    }
    const ledges = platforms.filter(f => f.kind === "ledge");
    if(kind === "entry")
        addFoe("husk",.56);
    if(kind === "boss")
        addFoe(["sexton","widow","saint"][region],.66);
    if(kind === "seal" || kind === "passage"){

        if(node.hot){

            addFoe("gravedigger",.53);
            addFoe("moth",.74);
            addFoe("husk",.33);

        }
        else if(layout === "lift" || layout === "gantry"){

            addFoe("husk",.4,ledges[0]);
            addFoe("moth",.65);

        }
        else if(layout === "sluice"){

            addFoe("husk",.47);
            addFoe("moth",.72);

        }
        else{

            addFoe("husk",.36);
            addFoe(layout === "crossing" ? "husk" : "gravedigger",.62);

        }
        if(region && !node.hot)
            addFoe(region === 2 ? "moth" : "husk",.82);

    }
    // A pressure drum is both a combat target and a one-use springboard.
    if(kind === "entry" || kind === "passage" || kind === "seal"){

        const x = kind === "entry" ? mid+146 : mid+(random()-.5)*100;
        drums.push({id:0,x,y:431,w:28,h:34,spent:false});
        if(layout === "lift" || layout === "gantry"){

            const perch = ledges[0];
            drums.push({id:1,x:perch.x+perch.w*.58,y:perch.y-34,w:28,h:34,spent:false});

        }

    }
    return {region,roomSeed,layout,width,platforms,enemies,doors,altar,drums};

}


export function newPlayer(slot){

    return {
        slot, x: 66 + slot * 42, y: 390, w: 28, h: 44, vx: 0, vy: 0,
        face: 1, grounded: false, hp: 8, maxHp: 8, weapon: "sabre",
        chain:0, chainTime:0, strikeBuffer:0, stop:0, swingFace:1, style:"sweep", vaultRise:false, ripostes: 0, power: 0, haste: 1, recovery: 1, attack: 0, dash: 0, hurt: 0,
        swingCd: 0, dashCd: 0, coyote: 0, buffer: 0, struck: [], safeX: 66, safeY: 405
    };

}
