// Every card, the heroines' powers, and the words on them.
//
// A card's `do` is a list of ops that battle.js runs in order (see `resolve`
// there). `up` holds what changes when the card is upgraded. Text is built
// from the ops, so it always matches what the card does.
//
// ops: dmg (+times, all, random, hitPoison), block, poison, weak, vuln (+all),
// draw, energy, heal, loseHp, str, dex, heat (negative loses), combo,
// dmgBlock, dmgHeat, dmgCombo, blockCombo, blockPoison, multPoison,
// doubleBlock, add (+n: a card into your hand), power (+n), skill (extra
// Skill uses this turn), echo (next card is played twice), and the
// conditions ifHeat / ifCombo / ifBlock / ifPoisoned with their own `do`.

export const CARDS = {

    /* ---------------- Veria: poison ---------------- */

    thorn: {name: "Thorn Strike", hero: "veria", type: "attack", rarity: "basic", cost: 1, icon: "thorn", do: [{dmg: 6}], up: {do: [{dmg: 9}]}},
    petal: {name: "Petal Guard", hero: "veria", type: "skill", rarity: "basic", cost: 1, icon: "petal", do: [{block: 5}], up: {do: [{block: 8}]}},
    kiss: {name: "Venom Kiss", hero: "veria", type: "skill", rarity: "basic", cost: 1, icon: "kiss", do: [{poison: 5}], up: {do: [{poison: 7}]}},

    dart: {name: "Poison Dart", hero: "veria", type: "attack", rarity: "common", cost: 1, icon: "dart", do: [{dmg: 4}, {poison: 3}], up: {do: [{dmg: 5}, {poison: 5}]}},
    bramble: {name: "Bramble Wall", hero: "veria", type: "skill", rarity: "common", cost: 1, icon: "bramble", do: [{block: 6}, {poison: 2, all: 1}], up: {do: [{block: 8}, {poison: 3, all: 1}]}},
    lash: {name: "Thorn Lash", hero: "veria", type: "attack", rarity: "common", cost: 1, icon: "whip", do: [{dmg: 5, all: 1}, {poison: 1, all: 1}], up: {do: [{dmg: 7, all: 1}, {poison: 2, all: 1}]}},
    sting: {name: "Sting", hero: "veria", type: "attack", rarity: "common", cost: 0, icon: "sting", do: [{dmg: 3}, {poison: 2}], up: {do: [{dmg: 4}, {poison: 3}]}},
    wilt: {name: "Wilt", hero: "veria", type: "skill", rarity: "common", cost: 1, icon: "wilt", do: [{weak: 2}, {poison: 3}], up: {do: [{weak: 3}, {poison: 4}]}},
    mist: {name: "Toxic Mist", hero: "veria", type: "skill", rarity: "common", cost: 1, icon: "mist", do: [{poison: 3, all: 1}], up: {do: [{poison: 4, all: 1}]}},

    ferment: {name: "Fermentation", hero: "veria", type: "skill", rarity: "uncommon", cost: 1, icon: "flask", exhaust: true, do: [{multPoison: 2}], up: {cost: 0}},
    garden: {name: "Rose Garden", hero: "veria", type: "power", rarity: "uncommon", cost: 2, icon: "garden", do: [{power: "garden", n: 2}], up: {do: [{power: "garden", n: 3}]}},
    pollen: {name: "Deadly Pollen", hero: "veria", type: "power", rarity: "uncommon", cost: 1, icon: "pollen", do: [{power: "pollen", n: 1}], up: {cost: 0}},
    mantle: {name: "Thorn Mantle", hero: "veria", type: "skill", rarity: "uncommon", cost: 1, icon: "mantle", do: [{block: 3}, {blockPoison: 1}], up: {do: [{block: 6}, {blockPoison: 1}]}},
    corrode: {name: "Corrosive Kiss", hero: "veria", type: "attack", rarity: "uncommon", cost: 2, icon: "corrode", do: [{dmg: 11}, {ifPoisoned: 1, do: [{vuln: 2}]}], up: {do: [{dmg: 15}, {ifPoisoned: 1, do: [{vuln: 2}]}]}},
    overgrowth: {name: "Overgrowth", hero: "veria", type: "power", rarity: "uncommon", cost: 2, icon: "vine", do: [{power: "overgrowth", n: 1}], up: {cost: 1}},

    lotus: {name: "Black Lotus", hero: "veria", type: "power", rarity: "rare", cost: 2, icon: "lotus", do: [{power: "lotus", n: 1}], up: {cost: 1}},
    thousand: {name: "Thousand Thorns", hero: "veria", type: "attack", rarity: "rare", cost: 2, icon: "thorns", do: [{dmg: 3, times: 5, hitPoison: 1}], up: {do: [{dmg: 4, times: 5, hitPoison: 1}]}},
    rebirth: {name: "Venom Rebirth", hero: "veria", type: "skill", rarity: "rare", cost: 0, icon: "rebirth", exhaust: true, do: [{skill: 1}, {draw: 2}], up: {do: [{skill: 1}, {draw: 3}]}},

    /* ---------------- Akane: combo ---------------- */

    slash: {name: "Slash", hero: "akane", type: "attack", rarity: "basic", cost: 1, icon: "slash", do: [{dmg: 6}], up: {do: [{dmg: 9}]}},
    parry: {name: "Parry", hero: "akane", type: "skill", rarity: "basic", cost: 1, icon: "parry", do: [{block: 5}], up: {do: [{block: 8}]}},
    swift: {name: "Swift Cut", hero: "akane", type: "attack", rarity: "basic", cost: 0, icon: "swift", do: [{dmg: 3}], up: {do: [{dmg: 5}]}},

    twin: {name: "Twin Slash", hero: "akane", type: "attack", rarity: "common", cost: 1, icon: "twin", do: [{dmg: 5, times: 2}], up: {do: [{dmg: 7, times: 2}]}},
    quick: {name: "Quickdraw", hero: "akane", type: "attack", rarity: "common", cost: 0, icon: "quick", do: [{dmg: 2}, {draw: 1}], up: {do: [{dmg: 4}, {draw: 1}]}},
    flow: {name: "Flowing Guard", hero: "akane", type: "skill", rarity: "common", cost: 1, icon: "flow", do: [{block: 5}, {combo: 1}], up: {do: [{block: 8}, {combo: 1}]}},
    crescent: {name: "Crescent Moon", hero: "akane", type: "attack", rarity: "common", cost: 1, icon: "crescent", do: [{dmg: 6, all: 1}], up: {do: [{dmg: 9, all: 1}]}},
    feint: {name: "Feint", hero: "akane", type: "skill", rarity: "common", cost: 0, icon: "feint", do: [{combo: 1}, {draw: 1}], up: {do: [{combo: 2}, {draw: 1}]}},
    riposte: {name: "Riposte", hero: "akane", type: "skill", rarity: "common", cost: 1, icon: "riposte", do: [{block: 6}, {ifCombo: 3, do: [{block: 5}]}], up: {do: [{block: 8}, {ifCombo: 3, do: [{block: 6}]}]}},

    dance: {name: "Blade Dance", hero: "akane", type: "skill", rarity: "uncommon", cost: 1, icon: "dance", do: [{add: "petalblade", n: 3}], up: {do: [{add: "petalblade", n: 4}]}},
    flurry: {name: "Flurry", hero: "akane", type: "attack", rarity: "uncommon", cost: 1, icon: "flurry", do: [{dmg: 2, times: 4}, {combo: 1}], up: {do: [{dmg: 3, times: 4}, {combo: 1}]}},
    zanshin: {name: "Zanshin", hero: "akane", type: "power", rarity: "uncommon", cost: 1, icon: "zanshin", do: [{power: "zanshin", n: 1}], up: {cost: 0}},
    wind: {name: "Second Wind", hero: "akane", type: "skill", rarity: "uncommon", cost: 1, icon: "wind", do: [{blockCombo: 3}], up: {do: [{blockCombo: 4}]}},
    focus: {name: "Battle Focus", hero: "akane", type: "power", rarity: "uncommon", cost: 1, icon: "focus", do: [{power: "focus", n: 1}], up: {cost: 0}},
    moon: {name: "Crimson Moon", hero: "akane", type: "attack", rarity: "uncommon", cost: 2, icon: "moon", do: [{dmgCombo: 4}], up: {do: [{dmgCombo: 5}]}},

    cuts: {name: "Thousand Cuts", hero: "akane", type: "power", rarity: "rare", cost: 2, icon: "cuts", do: [{power: "cuts", n: 1}], up: {do: [{power: "cuts", n: 2}]}},
    mastery: {name: "Iai Mastery", hero: "akane", type: "power", rarity: "rare", cost: 1, icon: "mastery", do: [{power: "mastery", n: 2}], up: {do: [{power: "mastery", n: 3}]}},
    edge: {name: "Endless Edge", hero: "akane", type: "skill", rarity: "rare", cost: 0, icon: "edge", exhaust: true, do: [{skill: 1}, {combo: 2}], up: {do: [{skill: 1}, {combo: 3}]}},

    petalblade: {name: "Petal Blade", hero: "akane", type: "attack", rarity: "special", cost: 0, icon: "petalblade", exhaust: true, do: [{dmg: 3}], up: {do: [{dmg: 5}]}},

    /* ---------------- Shiro: block ---------------- */

    shard: {name: "Ice Shard", hero: "shiro", type: "attack", rarity: "basic", cost: 1, icon: "shard", do: [{dmg: 6}, {block: 2}], up: {do: [{dmg: 8}, {block: 3}]}},
    frost: {name: "Frost Shield", hero: "shiro", type: "skill", rarity: "basic", cost: 1, icon: "shield", do: [{block: 5}], up: {do: [{block: 8}]}},
    wall: {name: "Snow Wall", hero: "shiro", type: "skill", rarity: "basic", cost: 2, icon: "wall", do: [{block: 12}], up: {do: [{block: 16}]}},

    bash: {name: "Frost Bash", hero: "shiro", type: "attack", rarity: "common", cost: 1, icon: "bash", do: [{dmgBlock: 1}], up: {cost: 0}},
    iceberg: {name: "Iceberg", hero: "shiro", type: "skill", rarity: "common", cost: 1, icon: "iceberg", do: [{block: 8}], up: {do: [{block: 11}]}},
    chill: {name: "Chill Touch", hero: "shiro", type: "attack", rarity: "common", cost: 1, icon: "chill", do: [{dmg: 5}, {weak: 1}], up: {do: [{dmg: 7}, {weak: 2}]}},
    hail: {name: "Hailstorm", hero: "shiro", type: "attack", rarity: "common", cost: 1, icon: "hail", do: [{dmg: 4, all: 1}, {block: 3}], up: {do: [{dmg: 6, all: 1}, {block: 4}]}},
    crystal: {name: "Crystal Guard", hero: "shiro", type: "skill", rarity: "common", cost: 1, icon: "crystal", do: [{block: 6}, {draw: 1}], up: {do: [{block: 8}, {draw: 1}]}},
    snap: {name: "Cold Snap", hero: "shiro", type: "skill", rarity: "common", cost: 1, icon: "snap", do: [{vuln: 2}, {block: 4}], up: {do: [{vuln: 3}, {block: 5}]}},

    permafrost: {name: "Permafrost", hero: "shiro", type: "power", rarity: "uncommon", cost: 3, icon: "permafrost", do: [{power: "permafrost", n: 1}], up: {cost: 2}},
    armor: {name: "Frozen Armor", hero: "shiro", type: "power", rarity: "uncommon", cost: 1, icon: "armor", do: [{power: "armor", n: 4}], up: {do: [{power: "armor", n: 6}]}},
    mirror: {name: "Ice Mirror", hero: "shiro", type: "power", rarity: "uncommon", cost: 1, icon: "mirror", do: [{power: "mirror", n: 3}], up: {do: [{power: "mirror", n: 5}]}},
    glacier: {name: "Glacier Heart", hero: "shiro", type: "skill", rarity: "uncommon", cost: 2, icon: "heart", do: [{doubleBlock: 1}], up: {cost: 1}},
    avalanche: {name: "Avalanche", hero: "shiro", type: "attack", rarity: "uncommon", cost: 2, icon: "avalanche", do: [{dmg: 8, all: 1}, {ifBlock: 10, do: [{dmg: 8, all: 1}]}], up: {do: [{dmg: 11, all: 1}, {ifBlock: 10, do: [{dmg: 11, all: 1}]}]}},

    zero: {name: "Absolute Zero", hero: "shiro", type: "power", rarity: "rare", cost: 2, icon: "zero", do: [{power: "zero", n: 1}], up: {cost: 1}},
    dust: {name: "Diamond Dust", hero: "shiro", type: "power", rarity: "rare", cost: 1, icon: "dust", do: [{power: "dust", n: 1}], up: {cost: 0}},
    winter: {name: "Eternal Winter", hero: "shiro", type: "power", rarity: "rare", cost: 2, icon: "winter", do: [{dex: 2}], up: {do: [{dex: 3}]}},

    /* ---------------- Homura: heat ---------------- */

    spark: {name: "Spark", hero: "homura", type: "attack", rarity: "basic", cost: 1, icon: "spark", do: [{dmg: 6}, {heat: 1}], up: {do: [{dmg: 9}, {heat: 1}]}},
    fan: {name: "Fan Guard", hero: "homura", type: "skill", rarity: "basic", cost: 1, icon: "fan", do: [{block: 5}, {heat: 1}], up: {do: [{block: 8}, {heat: 1}]}},
    fireball: {name: "Fireball", hero: "homura", type: "attack", rarity: "basic", cost: 1, icon: "fireball", do: [{dmg: 6}, {heat: 3}], up: {do: [{dmg: 8}, {heat: 4}]}},

    burst: {name: "Flame Burst", hero: "homura", type: "attack", rarity: "common", cost: 1, icon: "burst", do: [{dmg: 5, all: 1}, {heat: 2}], up: {do: [{dmg: 7, all: 1}, {heat: 2}]}},
    kindle: {name: "Kindle", hero: "homura", type: "skill", rarity: "common", cost: 0, icon: "kindle", do: [{heat: 2}, {draw: 1}], up: {do: [{heat: 4}, {draw: 1}]}},
    cinder: {name: "Cinder Guard", hero: "homura", type: "skill", rarity: "common", cost: 1, icon: "cinder", do: [{block: 6}, {heat: 2}], up: {do: [{block: 9}, {heat: 2}]}},
    step: {name: "Hot Step", hero: "homura", type: "attack", rarity: "common", cost: 1, icon: "step", do: [{dmg: 4, times: 2}, {heat: 1}], up: {do: [{dmg: 6, times: 2}, {heat: 1}]}},
    cool: {name: "Cool Down", hero: "homura", type: "skill", rarity: "common", cost: 1, icon: "cool", do: [{block: 11}, {heat: -3}], up: {do: [{block: 15}, {heat: -3}]}},
    firekiss: {name: "Fire Kiss", hero: "homura", type: "attack", rarity: "common", cost: 1, icon: "firekiss", do: [{dmg: 7}, {ifHeat: 6, do: [{dmg: 6}]}], up: {do: [{dmg: 9}, {ifHeat: 6, do: [{dmg: 8}]}]}},

    lights: {name: "Stage Lights", hero: "homura", type: "power", rarity: "uncommon", cost: 1, icon: "lights", do: [{power: "lights", n: 2}], up: {do: [{power: "lights", n: 3}]}},
    burnout: {name: "Burnout", hero: "homura", type: "attack", rarity: "uncommon", cost: 2, icon: "burnout", do: [{dmgHeat: 2}], up: {cost: 1}},
    encore: {name: "Encore!", hero: "homura", type: "skill", rarity: "uncommon", cost: 1, icon: "encore", do: [{echo: 1}], up: {cost: 0}},
    heatwave: {name: "Heatwave", hero: "homura", type: "attack", rarity: "uncommon", cost: 2, icon: "heatwave", do: [{dmg: 11, all: 1}, {heat: 4}], up: {do: [{dmg: 15, all: 1}, {heat: 4}]}},
    crowd: {name: "Cheering Crowd", hero: "homura", type: "power", rarity: "uncommon", cost: 1, icon: "crowd", do: [{power: "crowd", n: 2}], up: {do: [{power: "crowd", n: 3}]}},

    phoenix: {name: "Phoenix Heart", hero: "homura", type: "power", rarity: "rare", cost: 2, icon: "phoenix", do: [{power: "phoenix", n: 1}], up: {cost: 1}},
    sun: {name: "Sun Idol", hero: "homura", type: "power", rarity: "rare", cost: 2, icon: "sun", do: [{power: "sun", n: 1}], up: {cost: 1}},
    finale: {name: "Grand Finale", hero: "homura", type: "attack", rarity: "rare", cost: 3, icon: "finale", do: [{dmg: 26}, {heat: 5}], up: {do: [{dmg: 34}, {heat: 5}]}},

    /* ---------------- Anyone ---------------- */

    think: {name: "Quick Thinking", hero: null, type: "skill", rarity: "common", cost: 0, icon: "think", exhaust: true, do: [{draw: 2}], up: {do: [{draw: 3}]}},
    star: {name: "Lucky Star", hero: null, type: "attack", rarity: "common", cost: 1, icon: "star", do: [{dmg: 4, times: 3, random: 1}], up: {do: [{dmg: 5, times: 3, random: 1}]}},
    aid: {name: "Lucky Bandage", hero: null, type: "skill", rarity: "uncommon", cost: 1, icon: "aid", exhaust: true, do: [{heal: 6}], up: {do: [{heal: 9}]}},
    cheer: {name: "Cheer Up", hero: null, type: "skill", rarity: "uncommon", cost: 1, icon: "cheer", exhaust: true, do: [{str: 2}], up: {cost: 0}},
    headpat: {name: "Headpat", hero: null, type: "skill", rarity: "uncommon", cost: 1, icon: "headpat", exhaust: true, do: [{weak: 1, all: 1}, {vuln: 1, all: 1}], up: {cost: 0}},
    sugar: {name: "Sugar Rush", hero: null, type: "skill", rarity: "rare", cost: 0, icon: "sugar", exhaust: true, do: [{energy: 2}], up: {do: [{energy: 3}]}},

    /* ---------------- Bad cards ---------------- */

    dizzy: {name: "Dizzy", hero: null, type: "status", rarity: "special", cost: -1, icon: "dizzy", unplayable: true, ethereal: true, do: []},
    heartache: {name: "Heartache", hero: null, type: "curse", rarity: "special", cost: -1, icon: "heartache", unplayable: true, do: [], note: "At the end of your turn, if this is in your hand, lose 1 HP."}

};


// Lasting effects that power cards put on the heroine (`hero.powers[id]`).
export const POWERS = {
    garden: {name: "Rose Garden", icon: "garden", text: n => `At the start of your turn, apply ${n} <k>Poison</k> to ALL enemies.`},
    pollen: {name: "Deadly Pollen", icon: "pollen", text: n => `Whenever you apply <k>Poison</k>, apply ${n} more.`},
    overgrowth: {name: "Overgrowth", icon: "vine", text: () => "Your <k>Bloom</k> needs no target: it bursts every enemy with enough <k>Poison</k>."},
    lotus: {name: "Black Lotus", icon: "lotus", text: () => "<k>Bloom</k> no longer halves <k>Poison</k>."},
    zanshin: {name: "Zanshin", icon: "zanshin", text: () => "<k>Combo</k> is halved instead of lost at the end of your turn."},
    focus: {name: "Battle Focus", icon: "focus", text: n => `The first time you reach 4 <k>Combo</k> each turn, gain ${n} Energy.`},
    cuts: {name: "Thousand Cuts", icon: "cuts", text: n => `Whenever you play an Attack, deal ${n} damage to ALL enemies.`},
    mastery: {name: "Iai Mastery", icon: "mastery", text: n => `<k>Iaido</k> deals ${n} more damage per <k>Combo</k>.`},
    permafrost: {name: "Permafrost", icon: "permafrost", text: () => "<k>Block</k> is not removed at the start of your turn."},
    armor: {name: "Frozen Armor", icon: "armor", text: n => `At the end of your turn, gain ${n} <k>Block</k>.`},
    mirror: {name: "Ice Mirror", icon: "mirror", text: n => `Whenever an enemy hits you, deal ${n} damage back.`},
    zero: {name: "Absolute Zero", icon: "zero", text: () => "<k>Glacier Crash</k> no longer halves your <k>Block</k>."},
    dust: {name: "Diamond Dust", icon: "dust", text: () => "<k>Glacier Crash</k> hits ALL enemies."},
    lights: {name: "Stage Lights", icon: "lights", text: n => `At the start of your turn, gain ${n} <k>Heat</k>.`},
    crowd: {name: "Cheering Crowd", icon: "crowd", text: n => `Whenever you use your Skill, draw ${n} cards.`},
    phoenix: {name: "Phoenix Heart", icon: "phoenix", text: () => "Overheating no longer hurts. Instead, gain 1 <k>Strength</k>."},
    sun: {name: "Sun Idol", icon: "sun", text: () => "<k>Supernova</k> only spends half your <k>Heat</k>."}
};


// What the highlighted words mean (shown on hover).
export const KEYWORDS = {
    Poison: "At the start of its turn, the enemy loses that much HP, then Poison goes down by 1.",
    Block: "Stops damage until your next turn.",
    Weak: "Deals 25% less attack damage. Goes down by 1 each turn.",
    Vulnerable: "Takes 50% more damage. Goes down by 1 each turn.",
    Frail: "Gains 25% less Block. Goes down by 1 each turn.",
    Strength: "Adds to attack damage.",
    Dexterity: "Adds to Block gained from cards.",
    Combo: "Akane gains 1 for every Attack she plays. It fades at the end of her turn.",
    Heat: "Homura's stage fire. Ending a turn on 10+ Heat burns her for 3.",
    Exhaust: "Removed until the end of combat.",
    Ethereal: "Exhausted if it is still in your hand at the end of your turn.",
    Bloom: "Veria's Skill.",
    Iaido: "Akane's Skill.",
    "Glacier Crash": "Shiro's Skill.",
    Supernova: "Homura's Skill.",
    Thorns: "Hitting it with an attack hurts the attacker."
};


const defs = new Map();


// a card in a pile ({id, up}) -> its table entry, with the upgrade applied
export function cardDef(card){

    const key = card.up ? card.id + "+" : card.id;
    let def = defs.get(key);

    if(!def){

        const base = CARDS[card.id];

        def = card.up && base.up ? {...base, ...base.up, name: base.name + "+", upgraded: true} : base;
        defs.set(key, def);

    }

    return def;

}


export const canUpgrade = card => !card.up && Boolean(CARDS[card.id].up);


// does playing it need a chosen enemy?
export function needsTarget(def){

    const single = op =>
        !op.all && !op.random && (
            op.dmg !== undefined || op.poison !== undefined || op.weak !== undefined || op.vuln !== undefined ||
            op.dmgBlock !== undefined || op.dmgHeat !== undefined || op.dmgCombo !== undefined ||
            op.multPoison !== undefined || op.blockPoison !== undefined || op.ifPoisoned !== undefined
        ) || (op.do ?? []).some(single);

    return def.do.some(single);

}


/* ---------------- Words ---------------- */

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

// a number that changed in battle is coloured: higher green, lower red
const num = (shown, base) =>
    shown > base ? `<b class="at-up">${shown}</b>` : shown < base ? `<b class="at-down">${shown}</b>` : `${shown}`;

const MULT = {2: "Double", 3: "Triple"};


function opText(op, live){

    const all = op.all ? " to ALL enemies" : "";

    if(op.dmg !== undefined){

        let text = `Deal ${num(live.attack(op.dmg), op.dmg)} damage`;

        if(op.times)
            text += ` ${op.times} times`;

        text += op.all ? " to ALL enemies." : op.random ? " to random enemies." : ".";

        if(op.hitPoison)
            text += ` Each hit applies ${op.hitPoison} <k>Poison</k>.`;

        return text;

    }

    if(op.block !== undefined)
        return `Gain ${num(live.block(op.block), op.block)} <k>Block</k>.`;

    if(op.poison !== undefined)
        return `Apply ${op.poison} <k>Poison</k>${all}.`;

    if(op.weak !== undefined)
        return `Apply ${op.weak} <k>Weak</k>${all}.`;

    if(op.vuln !== undefined)
        return `Apply ${op.vuln} <k>Vulnerable</k>${all}.`;

    if(op.draw !== undefined)
        return `Draw ${plural(op.draw, "card")}.`;

    if(op.energy !== undefined)
        return `Gain ${op.energy} Energy.`;

    if(op.heal !== undefined)
        return `Heal ${op.heal} HP.`;

    if(op.loseHp !== undefined)
        return `Lose ${op.loseHp} HP.`;

    if(op.str !== undefined)
        return `Gain ${op.str} <k>Strength</k>.`;

    if(op.dex !== undefined)
        return `Gain ${op.dex} <k>Dexterity</k>.`;

    if(op.heat !== undefined)
        return op.heat >= 0 ? `Gain ${op.heat} <k>Heat</k>.` : `Lose ${-op.heat} <k>Heat</k>.`;

    if(op.combo !== undefined)
        return `Gain ${op.combo} <k>Combo</k>.`;

    if(op.dmgBlock !== undefined)
        return "Deal damage equal to your <k>Block</k>." + (live.value ? ` <i>(${live.value.block})</i>` : "");

    if(op.dmgHeat !== undefined)
        return `Deal damage equal to ${op.dmgHeat === 2 ? "twice " : ""}your <k>Heat</k>.` + (live.value ? ` <i>(${live.value.heat * op.dmgHeat})</i>` : "");

    if(op.dmgCombo !== undefined)
        return `Deal ${op.dmgCombo} damage for each <k>Combo</k>, this card included.`;

    if(op.blockCombo !== undefined)
        return `Gain ${op.blockCombo} <k>Block</k> for each <k>Combo</k>.`;

    if(op.blockPoison !== undefined)
        return "Gain <k>Block</k> equal to the enemy's <k>Poison</k>.";

    if(op.multPoison !== undefined)
        return `${MULT[op.multPoison] ?? op.multPoison + "x"} the enemy's <k>Poison</k>.`;

    if(op.doubleBlock !== undefined)
        return "Double your <k>Block</k>.";

    if(op.add !== undefined)
        return `Add ${op.n} ${CARDS[op.add].name}s to your hand.`;

    if(op.power !== undefined)
        return POWERS[op.power].text(op.n);

    if(op.skill !== undefined)
        return "You may use your Skill once more this turn.";

    if(op.echo !== undefined)
        return "Your next card this turn is played twice.";

    const inner = () => (op.do ?? []).map(o => opText(o, live)).join(" ");

    if(op.ifHeat !== undefined)
        return `With ${op.ifHeat}+ <k>Heat</k>: ${inner()}`;

    if(op.ifCombo !== undefined)
        return `With ${op.ifCombo}+ <k>Combo</k>: ${inner()}`;

    if(op.ifBlock !== undefined)
        return `With ${op.ifBlock}+ <k>Block</k>: ${inner().replace(/\.$/, " again.")}`;

    if(op.ifPoisoned !== undefined)
        return `If it is <k>Poisoned</k>: ${inner()}`;

    return "";

}


const PLAIN = {attack: n => n, block: n => n, value: null};


// the card's rules text as HTML (<k> marks keywords). `live` (from battle.js
// `preview`) shows numbers with Strength, Weak and the like applied.
export function cardText(def, live = PLAIN){

    const parts = [];

    if(def.innate)
        parts.push("<k>Innate</k>.");

    if(def.unplayable)
        parts.push("Unplayable.");

    for(const op of def.do)
        parts.push(opText(op, live));

    if(def.note)
        parts.push(def.note);

    if(def.ethereal)
        parts.push("<k>Ethereal</k>.");

    if(def.exhaust)
        parts.push("<k>Exhaust</k>.");

    return parts.join(" ").replace(/<k>(.*?)<\/k>/g, '<b class="at-k" data-key="$1">$1</b>');

}


// every card a heroine can find, by rarity
export function cardPool(hero, rarity){

    return Object.keys(CARDS).filter(id => CARDS[id].hero === hero && CARDS[id].rarity === rarity);

}
