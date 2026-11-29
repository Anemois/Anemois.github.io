import {randomSource} from "./labyrinth.js";
export const REGIONS = ["The Underworks", "The Belfry", "The Cinder Line"];
export const BOSSES = ["The Hollow Sexton", "The Mourning Widow", "Saint of Cinders"];
export const WEAPONS = {
    sabre: {name: "Vigil Sabre", reach: 71, power: 2, cooldown: 0.32, window: 0.19},
    pike: {name: "Thorn Pike", reach: 116, power: 2, cooldown: 0.48, window: 0.24},
    cleaver: {name: "Ossuary Cleaver", reach: 83, power: 4, cooldown: 0.67, window: 0.29}
};
export const RELICS = {
    step: ["Split Sole", "Jump a second time in midair."],
    edge: ["Whetstone", "Every strike deals one more damage."],
    heart: ["Marrow Heart", "Gain two heart vessels and refill them."],
    spur: ["Pilgrim’s Spur", "Dash recovers 15% faster."],
    haste: ["Silver Thread", "Swing your weapon 12% faster."]
};
export const WEAPON_TEXT = {
    sabre: "A quick curved blade for close combat.",
    pike: "A long thrust that keeps the dead at a distance.",
    cleaver: "A heavy blade that deals double base damage."
};


export function offerings(seed, room, player){

    const roll = randomSource(seed ^ Math.imul(room + 37, 2654435761) ^ (player.slot + 1));
    const weapons = Object.keys(WEAPONS).filter(key => key !== player.weapon);
    const relics = Object.keys(RELICS).filter(key => key !== "step" || !player.airStep);
    const pick = list => list.splice(Math.floor(roll() * list.length), 1)[0];
    return [pick(weapons), pick(relics), pick(relics)];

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
    const width = layout === "span" ? 1250 : layout === "stair" ? 1100 : 960;
    const platforms = [], enemies = [];
    const ground = (x,w,y=465) => platforms.push({x,y,w,h:560-y,kind:"ground"});
    const ledge = (x,y,w) => platforms.push({x,y,w,h:13,kind:"ledge"});
    const mid = width / 2;
    const mirror = random() < .5 ? 1 : -1;
    let upper = [mid,191];
    const ledgeAt = (offset,y,w) => ledge(mid + offset*mirror - w/2, y, w);
    if(layout === "span"){

        ground(0,270);
        ground(367,width-734);
        ground(width-270,270);
        ledgeAt(350,398,115);
        ledgeAt(-350,393,118);

    }
    else
        ground(0,width);

    // The ascent patterns share the same jump limit, but land at different positions.
    if(node.links.north !== undefined){

        const steps = {
            span:[[-180,363,126],[-27,277,157],[137,180,140]],
            shaft:[[-91,374,142],[91,290,156],[-26,200,136]],
            stair:[[-214,370,166],[-35,283,149],[145,196,161]],
            vault:[[139,367,140],[-29,277,157],[-179,181,134]]
        }[layout] || [[-157,365,142],[52,278,175],[-70,191,155]];
        for(const [offset,y,w] of steps)
            ledgeAt(offset,y,w);
        upper = [mid + steps[2][0]*mirror,steps[2][1]];

    }
    else if(layout === "stair" || layout === "shaft"){

        ledgeAt(-204,377,157);
        ledgeAt(-39,297,175);
        ledgeAt(146,361,167);

    }
    else if(layout === "landing")
        ledgeAt(0,338,165);

    if(layout === "arena" || layout === "vault"){

        ledgeAt(-236,366,141);
        ledgeAt(229,369,128);

    }
    if(layout === "shrine")
        ledgeAt(-187,380,138);

    const anchors = {west:[43,465],east:[width-43,465],south:[mid+147,465],north:upper};
    const doors = Object.entries(node.links).map(([dir,to]) => {
        const [x,y] = anchors[dir];
        return {dir,to,x,y};
    });
    const specials = ["spring","cache","seal","boss"];
    const altar = specials.includes(kind) ? {x:mid-51,y:465,kind} : null;
    const floor = platforms.filter(p => p.kind === "ground");
    if(kind === "boss")
        enemies.push(enemy(["sexton","widow","saint"][region],1,width*.71,floor[0],region,players,random));
    if(kind === "passage" || kind === "seal"){

        const roster = kind === "seal" ? ["gravedigger","moth"] : ["husk",random() < .55 ? "moth" : "gravedigger"];
        if(region > 0 && kind === "seal") roster.push("husk");
        roster.forEach((type,i) => {

            const balcony = platforms.find(f => f.kind === "ledge");
            const platform = i === 2 && balcony ? balcony : floor[i % floor.length];
            const fraction = floor.length > 1 ? .53 : [.39,.68,.81][i];
            enemies.push(enemy(type,i+1,platform.x+Math.min(platform.w-49,platform.w*fraction),platform,region,players,random));

        });

    }
    return {region,roomSeed,layout,width,platforms,enemies,doors,altar};

}


export function newPlayer(slot){

    return {
        slot, x: 66 + slot * 42, y: 390, w: 28, h: 44, vx: 0, vy: 0,
        face: 1, grounded: false, hp: 8, maxHp: 8, weapon: "sabre",
        ripostes: 0, power: 0, haste: 1, recovery: 1, attack: 0, dash: 0, hurt: 0,
        swingCd: 0, dashCd: 0, coyote: 0, buffer: 0, struck: [], safeX: 66, safeY: 405
    };

}
