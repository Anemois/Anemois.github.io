// Why item and hero numbers can mislead, and tags that mark the items most affected.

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


// The list shown above the item tables. Each entry: a title, the problem, and what to look at instead.
export const FALLACIES = [
    {
        title: "Counter items look bad because losing teams buy them",
        text: "Metal Skin, Dispel Magic, Unstoppable and the resist items are bought when an enemy is already winning fights against you. The win rate then measures the situation it was bought in, not the item. Metal Skin is often the right buy against a gun carry even though its win rate is low.",
        instead: "Compare a counter item with the other answers to the same threat, not with every item.",
    },
    {
        title: "Buying an item early means you were already ahead",
        text: "A 6,400-soul item finished at 15 minutes means that player had a big lead. Its win rate includes that lead. The same item bought at 35 minutes wins much less, because the buyer was behind or the game was even.",
        instead: "The \"Early vs late buyers\" column shows how much each item's win rate depends on timing. A big gap means the item's number is mostly about who was ahead.",
    },
    {
        title: "Expensive items look strong because rich players buy them",
        text: "The 6,400-soul items fill the top of the win rate table. Part of that is the item, but much of it is who can afford it: a player who finishes several of them was usually ahead. Players on the losing side often never get there, so they are missing from the item's games.",
        instead: "Judge 6.4k items against each other, not against cheaper items.",
    },
    {
        title: "Lane items everyone buys tell you nothing",
        text: "When almost every player buys an item, its buyers are almost everyone, so its win rate is close to the average. A high buy rate is a sign it is standard, not that it is strong.",
        instead: "Look at what the item does for the hero's kit (the build notes) instead of its win rate.",
    },
    {
        title: "Items inherit their heroes' win rates",
        text: "An item bought mostly by one strong hero takes on that hero's win rate. A Lash-only item looks good this week because Lash wins.",
        instead: "Use the pro build for a hero, where every buyer plays the same hero.",
    },
    {
        title: "A win rate is a team result",
        text: "Each match has twelve players and about one hundred item purchases. One item's effect on who wins is small compared with the draft, the lanes and the players.",
        instead: "Treat differences under about 2 points as noise.",
    },
    {
        title: "Sold items still count",
        text: "An item counts for a player even if they sold it ten minutes later. Cheap items that were sold before the deciding fights still carry the final result.",
        instead: "Read cheap items as lane choices, not as the reason a game was won.",
    },
    {
        title: "Small samples swing wildly",
        text: "Thirty games can show 65% or 40% by chance. The pro section has far fewer games than the all-ranks section.",
        instead: "Check the games column first. Under about 100 games, a 10-point swing is normal.",
    },
    {
        title: "Who buys it matters more than what it does",
        text: "Pros and low-rank players buy the same item for different reasons and use it differently, so their win rates are not comparable.",
        instead: "Compare within the same rank range.",
    },
    {
        title: "Holiday Broker items keep the normal item's id",
        text: "Corrupted and Broker items count as the normal item in this data, even though they behave differently.",
        instead: "Expect the holiday weeks to be noisier than usual for affected items.",
    },
    {
        title: "Strong heroes look like everyone's hardest matchup",
        text: "Graves, Paige and Seven show up as the worst matchup for almost every hero. They are not counters to all of them; they simply win more often against everyone.",
        instead: "The matchup panel now compares each result with what the two heroes' overall win rates would predict.",
    },
];
