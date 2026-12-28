// Why an item's numbers can mislead: the marks on the items most affected. No DOM.

// Items bought as an answer to the enemy team. Players buy them when something is already
// going wrong, so their win rate understates how useful they are.
const COUNTER = [
    "Metal Skin", "Dispel Magic", "Debuff Reducer", "Unstoppable", "Counterspell", "Reactive Barrier",
    "Spirit Resilience", "Bullet Resilience", "Spirit Armor", "Bullet Armor", "Spirit Shielding",
    "Weapon Shielding", "Return Fire", "Plated Armor", "Witchmail", "Spellbreaker", "Diviner's Kevlar",
    "Ethereal Shift", "Cheat Death", "Healbane", "Hexafoil Ward",
];

// Healing cuts: bought against sustain heroes, so they follow the enemy draft.
const ANTI_HEAL = ["Healbane", "Toxic Bullets", "Crippling Headshot", "Spirit Burn", "Inhibitor"];

// Cheap lane items that are usually sold later. Almost everyone buys them, so their win
// rate sits near the average and says little.
const LANE = ["Extra Health", "Extra Regen", "Extra Stamina", "Extra Spirit", "Restorative Shot", "Sprint Boots",
    "Close Quarters", "Headshot Booster", "Monster Rounds", "Melee Lifesteal", "Grit", "Mystic Burst"];


// Tags for one item: from the lists above and, when known, from how much its win rate
// changes with buy time. `stats` may hold win_rate, matches, avg_buy_s, wr_early, wr_late.
export function itemTags(name, stats = {}) {

    const tags = [];
    if(COUNTER.includes(name))
        tags.push({ k: "counter", t: "Counter item", why: "Bought when the enemy is already a problem, so it looks worse than it is." });
    if(ANTI_HEAL.includes(name))
        tags.push({ k: "counter", t: "Anti-heal", why: "Bought against healing heroes, so it follows the enemy draft." });
    if(LANE.includes(name))
        tags.push({ k: "lane", t: "Lane item", why: "Bought by nearly everyone early and often sold, so its win rate sits near average." });
    if(stats.avg_buy_s > 25 * 60)
        tags.push({ k: "late", t: "Rich buyers", why: "Only players with souls to spare finish it, so its win rate carries their lead." });
    if(stats.wr_early != null && stats.wr_late != null && stats.wr_early - stats.wr_late > 0.08)
        tags.push({ k: "timing", t: "Timing-driven", why: `Early buyers win ${pct(stats.wr_early)}, late buyers ${pct(stats.wr_late)}: the win rate mostly shows who was ahead.` });
    return tags;

}


const pct = (x) => (x * 100).toFixed(0) + "%";
