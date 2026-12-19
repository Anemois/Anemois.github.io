// The tables of a dive: the wings, the blades and the relics found on the way.
import {randomSource} from "./labyrinth.js";

export const WINGS = [
    {name:"The Drowned Works", keeper:"sexton", foes:{rigger:5, moth:3, sludge:4, driver:1}},
    {name:"The Chain Loft", keeper:"widow", foes:{rigger:3, moth:3, sludge:2, driver:2, lamp:3, wisp:3, hatch:2}},
    {name:"The Last Kiln", keeper:"saint", foes:{rigger:2, moth:3, sludge:2, driver:2, lamp:3, wisp:3, hatch:3, crab:3}}
];
export const REGIONS = WINGS.map(w => w.name);
export const KEEPERS = ["The Shift Foreman", "The Cable Widow", "The Furnace Saint"];

// power multiplies the diver's blade damage; window is how long a cut stays live.
export const WEAPONS = {
    sabre: {name:"Scrap sabre", reach:78, power:1, cooldown:.25, window:.19},
    pike: {name:"Rivet lance", reach:120, power:.95, cooldown:.34, window:.23},
    cleaver: {name:"Rail cleaver", reach:84, power:1.75, cooldown:.45, window:.30}
};
export const WEAPON_TEXT = {
    sabre:"Fast cuts. The third swing lunges forward.",
    pike:"Long thrusts. The far half of a thrust hits 50% harder.",
    cleaver:"Slow and crushing. Finishers stagger anything."
};

// Relics last for one dive. Each can be found once.
export const RELICS = {
    sole:["Split sole","Jump once more in midair."],
    grind:["Grindstone","Blade hits deal 25% more."],
    lung:["Second lung","+30 max health, and heal fully."],
    wheel:["Saw bearing","Every finisher throws a cutting wheel."],
    coil:["Shock sole","Vaulting off a foe sends a shock through those nearby."],
    leech:["Leech valve","Each kill restores 4 health."],
    spur:["Overclock","Swing 20% faster."],
    lens:["Cracked lens","+12% critical hits."],
    lode:["Lodestone","+20% scrap, and it flies to you from farther."],
    bellows:["Bellows","Tools cost a third less pressure."],
    spare:["Spare tank","Once, a fatal blow leaves you at a quarter health."],
    ghost:["Ghost fins","Dashing through a foe cuts it."],
    echo:["Echo hammer","Finishers send a wave along the floor."],
    mirror:["Mirror plate","Returned embers hit three times harder."],
    pump:["Pocket pump","Clearing a room restores 8 health."],
    barbs:["Barbed plating","Foes that hurt you take 40% of the blow back."]
};


// Deeper wings and later tides make foes tougher and their scrap richer.
export function might(wing, tide = 0){

    return {hp:1+.8*wing+.7*tide, dmg:1+.45*wing+.45*tide, scrap:1+.9*wing+.6*tide};

}


// The renderer and the contact test use the same tool angle, including the reverse cut.
export function bladeAngle(p, progress){

    const u = progress*progress*(3-2*progress);
    if(p.style === "vault") return Math.PI*(.47+.05*u);
    if(p.style === "finish") return -2.48+3.62*u;
    if(p.weapon === "pike") return p.chain === 2 ? .23-.4*u : -.22+.36*u;
    return p.chain === 2 ? 1.27-2.80*u : -1.74+2.89*u;

}


// Three choices for one diver at a shrine, a gold chest, a tool crib or a keeper's lift.
export function offerings(seed, room, player, kind){

    const roll = randomSource(seed ^ Math.imul(room+37,2654435761) ^ Math.imul(player.slot+1,40503));
    const pick = list => list.splice(Math.floor(roll()*list.length),1)[0];
    const relics = Object.keys(RELICS).filter(key => !player.relics.includes(key));
    const weapons = Object.keys(WEAPONS).filter(key => key !== player.weapon);
    if(kind === "crib")
        return [pick(weapons),pick(weapons),pick(relics)].filter(Boolean);
    return [pick(relics),pick(relics),pick(relics)].filter(Boolean);

}
