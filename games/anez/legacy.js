// The guild's lasting progress: scrap, the Workshop, the lifts, and the divers
// waiting their turn. A dive ends in the dock either way, and what it salvaged stays.
import {storeSave, loadStored} from "../../lib/savecode.js";
import {randomSource} from "./labyrinth.js";
import {WEAPONS} from "./world.js";

const KEY = "anez-legacy", GAME = "anez";

// cost is [first level, added per level].
export const UPGRADES = [
    {id:"hull", name:"Pressure hull", text:"+10 max health", max:15, cost:[45,35]},
    {id:"edge", name:"Whetstone", text:"+2 blade damage", max:15, cost:[55,40]},
    {id:"plate", name:"Brass plating", text:"Take 4% less damage", max:8, cost:[90,60]},
    {id:"tank", name:"Air tank", text:"+15 tool pressure", max:8, cost:[60,45]},
    {id:"luck", name:"Lucky rivet", text:"+3% critical hits", max:6, cost:[80,60]},
    {id:"salvage", name:"Salvage rights", text:"+10% scrap", max:8, cost:[70,55]},
    {id:"fins", name:"Swift fins", text:"Dash recharges 12% faster", max:4, cost:[100,80]},
    {id:"magnet", name:"Lodestone", text:"Scrap flies to you from farther", max:3, cost:[50,50]},
    {id:"medic", name:"Medic bay", text:"Heal 15% on reaching each wing", max:3, cost:[120,100]},
    {id:"sole", name:"Split sole", text:"Jump again in midair, every dive", max:1, cost:[380,0]},
    {id:"bunks", name:"Crew bunks", text:"Choose from four divers", max:1, cost:[220,0]},
    {id:"breaker", name:"Breaker drills", text:"Breakers join the crew", max:1, cost:[250,0], unlock:"breaker"},
    {id:"salvager", name:"Salvager licence", text:"Salvagers join the crew", max:1, cost:[300,0], unlock:"salvager"},
    {id:"welder", name:"Welding bay", text:"Welders join the crew", max:1, cost:[400,0], unlock:"welder"},
    {id:"scout", name:"Scout charts", text:"Scouts join the crew", max:1, cost:[500,0], unlock:"scout"}
];

export const CLASSES = {
    rigger:{name:"Rigger", text:"Balanced. A riposte restores twice the health.", weapon:"sabre"},
    breaker:{name:"Breaker", text:"40% more health and heavy blows, but slower.", weapon:"cleaver", hp:1.4, dmg:1.1, speed:.92, gauge:.8},
    salvager:{name:"Salvager", text:"Finds 40% more scrap and pulls it from afar.", weapon:"sabre", hp:.9, dmg:.9, scrap:1.4, magnet:1.6},
    welder:{name:"Welder", text:"Tools hit 60% harder and pressure refills by itself.", weapon:"sabre", hp:.8, dmg:.85, gauge:1.5, tool:1.6},
    scout:{name:"Scout", text:"Quick: +20% critical hits, and the dash recharges fast.", weapon:"pike", hp:.8, dmg:.9, speed:1.08, crit:.2, dash:.6}
};

// bonus is the extra scrap a diver with this trait earns.
export const TRAITS = {
    tiny:{name:"Tiny", text:"Small and hard to hit.", bonus:0, not:"hulking"},
    hulking:{name:"Hulking", text:"Huge: +25% health, and an easy target.", bonus:.1, not:"tiny"},
    jittery:{name:"Jittery", text:"Runs 20% faster.", bonus:.05},
    floaty:{name:"Featherweight", text:"Falls slowly and jumps high.", bonus:.1},
    vertigo:{name:"Vertigo", text:"Sees the world upside down.", bonus:.6},
    grey:{name:"Colourblind", text:"Sees in grey.", bonus:.2},
    near:{name:"Nearsighted", text:"Sees only what is close.", bonus:.3, not:"far"},
    far:{name:"Farsighted", text:"Sees the whole room.", bonus:0, not:"near"},
    worry:{name:"Hypochondriac", text:"Every scratch looks fatal.", bonus:.05},
    brittle:{name:"Glass bones", text:"Takes 35% more damage.", bonus:.35},
    hothead:{name:"Hotheaded", text:"Deals and takes 25% more damage.", bonus:.15},
    winded:{name:"Short-winded", text:"The dash recharges half as fast.", bonus:.2},
    bouncy:{name:"Bouncy", text:"Vaults off foes launch far higher.", bonus:0},
    magnetic:{name:"Magnetic", text:"Scrap leaps to you from across the room.", bonus:0}
};

// cost is the pressure a throw spends.
export const TOOLS = {
    wrench:{name:"Wrench", text:"Hurled in a high arc. Cuts through foes.", cost:25},
    harpoon:{name:"Harpoon", text:"Flies fast and straight. Cuts through foes.", cost:15},
    saw:{name:"Saw disc", text:"Spins out and comes back.", cost:30},
    flare:{name:"Flare", text:"Lobbed. Bursts into flame.", cost:35},
    steam:{name:"Steam burst", text:"Blasts everything around you away.", cost:40}
};

const NAMES = ["Ada","Brin","Cass","Dot","Edda","Fen","Gus","Hale","Ike","Juno","Kit","Lark","Mira","Nell",
    "Otto","Pim","Quill","Rook","Sol","Tam","Uma","Vin","Wren","Yara","Zeb","Bea","Moss","Pip"];
const ROMAN = ["","I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII"];


export function newLegacy(){

    return {v:1, scrap:0, upgrades:{}, generation:1, tide:0, lifts:0, wins:0, dives:0, names:{}, heirs:null, pick:0,
        best:{wing:0, scrap:0, kills:0}};

}


export function loadLegacy(){

    const save = loadStored(KEY,GAME);
    const legacy = save?.v === 1 ? {...newLegacy(), ...save} : newLegacy();
    if(!Array.isArray(legacy.heirs) || !legacy.heirs.length)
        legacy.heirs = rollHeirs(legacy);
    return legacy;

}


export function storeLegacy(legacy){

    try{

        storeSave(KEY,GAME,legacy);

    }
    catch{

        // Private browsing can refuse storage. The dive still plays.

    }

}


export const level = (legacy, id) => legacy.upgrades[id] || 0;


export function price(legacy, upgrade){

    const owned = level(legacy,upgrade.id);
    return owned >= upgrade.max ? null : upgrade.cost[0]+upgrade.cost[1]*owned;

}


export function buy(legacy, id){

    const upgrade = UPGRADES.find(u => u.id === id);
    const cost = upgrade && price(legacy,upgrade);
    if(cost === null || cost === undefined || legacy.scrap < cost)
        return false;
    legacy.scrap -= cost;
    legacy.upgrades[id] = level(legacy,id)+1;
    // A new class should be one of the waiting divers at once, and new bunks fill at once.
    if(upgrade.unlock || id === "bunks")
        legacy.heirs = rollHeirs(legacy,upgrade.unlock || null);
    storeLegacy(legacy);
    return true;

}


export function classesOpen(legacy){

    return Object.keys(CLASSES).filter(cls => cls === "rigger" || level(legacy,cls) > 0);

}


// The divers waiting their turn. They stay the same until one of them dives.
export function rollHeirs(legacy, featured = null){

    const roll = randomSource(Math.imul(legacy.generation,2654435761) ^ Math.imul(legacy.dives+7,40503) ^ (featured ? 991 : 0));
    const pick = list => list[Math.floor(roll()*list.length)];
    const classes = classesOpen(legacy);
    const count = level(legacy,"bunks") ? 4 : 3;
    const used = new Set();
    return Array.from({length:count}, (_,i) => {

        let name = pick(NAMES);
        while(used.has(name)) name = pick(NAMES);
        used.add(name);
        const traits = [];
        const wanted = roll() < .25 ? 0 : roll() < .6 ? 1 : 2;
        for(let tries = 0; traits.length < wanted && tries < 20; tries++){

            const trait = pick(Object.keys(TRAITS));
            if(!traits.includes(trait) && !traits.some(t => TRAITS[t].not === trait))
                traits.push(trait);

        }
        const cls = i === 0 && featured ? featured : pick(classes);
        const bonus = Math.round(100*traits.reduce((sum,t) => sum+TRAITS[t].bonus,0));
        return {name, cls, tool:pick(Object.keys(TOOLS)), traits, bonus};

    });

}


export function heirTitle(legacy, heir){

    const count = legacy.names[heir.name] || 0;
    return heir.name + (count ? " " + (ROMAN[count+1] || count+1) : "");

}


// Everything a diver brings into the Works, from the Workshop, the class and the traits.
export function makeDiver(legacy, heir){

    const cls = CLASSES[heir.cls] || CLASSES.rigger;
    const has = trait => heir.traits.includes(trait);
    const up = id => level(legacy,id);
    const stats = {
        maxHp:Math.round((100+10*up("hull"))*(cls.hp || 1)*(has("hulking") ? 1.25 : 1)),
        damage:(10+2*up("edge"))*(cls.dmg || 1)*(has("hothead") ? 1.25 : 1),
        crit:.05+.03*up("luck")+(cls.crit || 0),
        critMult:heir.cls === "scout" ? 2.5 : 2,
        taken:(1-.04*up("plate"))*(has("brittle") ? 1.35 : 1)*(has("hothead") ? 1.25 : 1),
        gauge:Math.round((100+15*up("tank"))*(cls.gauge || 1)),
        tool:cls.tool || 1,
        regen:heir.cls === "welder" ? 3 : 0,
        speed:310*(cls.speed || 1)*(has("jittery") ? 1.2 : 1),
        dashCd:.62*(1-.12*up("fins"))*(cls.dash || 1)*(has("winded") ? 2 : 1),
        scrap:(1+.1*up("salvage"))*(cls.scrap || 1)*(1+heir.bonus/100),
        magnet:70*(1+.4*up("magnet"))*(cls.magnet || 1)*(has("magnetic") ? 3 : 1),
        airJumps:up("sole") ? 1 : 0,
        scale:has("tiny") ? .74 : has("hulking") ? 1.15 : 1,
        gravity:has("floaty") ? .62 : 1,
        bounce:has("bouncy") ? 1.35 : 1,
        medic:.15*up("medic"),
        riposte:heir.cls === "rigger" ? 2 : 1
    };
    return {heir:{...heir, title:heirTitle(legacy,heir)}, stats, weapon:cls.weapon};

}


// A finished dive: its scrap goes in the hold. A diver who came back waits at the dock
// again; a lost one is remembered, and a new set of divers takes the line's place.
export function bank(legacy, record){

    legacy.scrap += Math.max(0,Math.round(record.scrap));
    legacy.dives++;
    legacy.lifts = Math.max(legacy.lifts,Math.min(2,record.lifts));
    legacy.best = {
        wing:Math.max(legacy.best.wing,record.wing),
        scrap:Math.max(legacy.best.scrap,Math.round(record.scrap)),
        kills:Math.max(legacy.best.kills,record.kills)
    };
    if(record.won){

        legacy.wins++;
        legacy.tide++;

    }
    if(record.lost){

        legacy.generation++;
        legacy.names[record.name] = (legacy.names[record.name] || 0)+1;
        legacy.heirs = rollHeirs(legacy);
        legacy.pick = 0;

    }
    storeLegacy(legacy);

}


// A diver sent by a co-op partner: keep only what a dive understands, in sane ranges.
export function checkDiver(diver){

    const heir = diver?.heir, stats = diver?.stats;
    if(!heir || !stats || !CLASSES[heir.cls] || !TOOLS[heir.tool] || !Array.isArray(heir.traits))
        return null;
    const fine = (n, min, max) => Number.isFinite(n) ? Math.min(max,Math.max(min,n)) : min;
    const limits = {maxHp:[40,500], damage:[4,60], crit:[0,.6], critMult:[1.5,3], taken:[.5,2], gauge:[50,400], tool:[.5,2],
        regen:[0,5], speed:[200,420], dashCd:[.15,1.5], scrap:[.5,6], magnet:[40,900], airJumps:[0,1], scale:[.7,1.15],
        gravity:[.5,1], bounce:[1,1.4], medic:[0,.5], riposte:[1,2]};
    return {
        heir:{name:String(heir.name).slice(0,12), title:String(heir.title).slice(0,16), cls:heir.cls, tool:heir.tool,
            traits:heir.traits.filter(t => TRAITS[t]).slice(0,2), bonus:fine(heir.bonus,0,200)},
        weapon:WEAPONS[diver.weapon] ? diver.weapon : "sabre",
        stats:Object.fromEntries(Object.entries(limits).map(([key,[min,max]]) => [key,fine(stats[key],min,max)]))
    };

}
