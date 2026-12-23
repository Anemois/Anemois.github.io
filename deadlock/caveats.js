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


// The small "?" popups. Tags open their own entry; the other keys explain a number on the page.
// Each: a title, what is going on, and what to look at instead.
export const HELP = {
    counter: {
        title: "Counter items",
        text: "Metal Skin, Dispel Magic, Unstoppable, the resist items and the anti-heal items are bought when an enemy is already winning fights against you. Their win rate measures that bad situation, not the item. Metal Skin is often the right buy against a gun carry even though its win rate is low.",
        instead: "Compare it with the other answers to the same threat, not with every item.",
    },
    lane: {
        title: "Lane items",
        text: "Nearly everyone buys these in the first minutes and many sell them later, so their buyers are almost everyone and the win rate sits near average. A high buy rate means standard, not strong.",
        instead: "Read them as lane choices: what they do for the hero's kit matters more than the number.",
    },
    late: {
        title: "Rich buyers",
        text: "Usually finished after 25 minutes or at 6,400 souls. Only players with souls to spare get there, and the losing side often never does, so the win rate carries their lead.",
        instead: "Judge expensive items against each other, not against cheap ones.",
    },
    timing: {
        title: "Timing-driven",
        text: "Players who bought it earlier than usual won much more often than those who bought it late. Finishing an item early mostly means you were already ahead, so the number is about the lead more than the item.",
        instead: "Look at the early and late win rates side by side; the item itself sits somewhere in between.",
    },
    winrate: {
        title: "Reading item win rates",
        list: [
            "A match has twelve players and about a hundred purchases, so one item moves the result very little. Treat gaps under 2 points as noise.",
            "An item counts even if it was sold ten minutes later.",
            "An item bought mostly by one strong hero takes on that hero's win rate. The hero pages show items per hero.",
            "Corrupted and Broker items count as the normal item during holiday events.",
            "Under about 100 games, a 10-point swing is normal.",
        ],
    },
    tiers: {
        title: "How tiers are set",
        text: "From the win rate in the chosen rank range, pulled toward 50% when a hero has few games (as if it had 500 extra games at 50%). S+ is 55% or more, S 53%, A 51%, B 49%, C 47%, D below.",
        instead: "A tier says how the hero does in matchmaking now, not how hard it is to learn. Ban rate and the trend arrow show where it is heading.",
    },
    vsexp: {
        title: "\u201cvs expected\u201d",
        text: "Strong heroes win against almost everyone, so a raw matchup win rate mostly repeats the two heroes' overall win rates. This number is the matchup result minus what those overall win rates predict, from Ascendant and Eternus lobbies.",
        instead: "Plus means this hero does better in the matchup than its usual strength suggests.",
    },
    probase: {
        title: "Pro win rates",
        text: "Pros win most of their ranked games, so their raw win rates are high on every hero. Colours here compare with the group's own average instead of 50%.",
        instead: "Small samples move a lot: check the games column before reading a win rate.",
    },
    spikes: {
        title: "Power spikes",
        text: "Each shop category gives a big stat step once you hold 4,800 souls of its items (weapon damage, health, or spirit power). The times are when pros usually reach that, and when their first 6,400-soul item lands.",
        instead: "Fight around these moments, and expect the enemy carry to do the same.",
    },
    turn: {
        title: "Turning point",
        text: "The stretch between two soul samples (usually 3 minutes apart, or two of them) where the winning team gained the most souls on the other. Kills there are grouped into fights: deaths no more than 20 seconds apart. A fight is won by the side that lost two fewer heroes, and turned into an objective when the winners take one within 90 seconds. A lead counts as unused when a team stayed 4,000 or more souls ahead, and at least 5% of the other team's souls, for 5 minutes and took no objective. The share matters late: the game's comeback souls grow with the gap in percent, and in 8,600 recent pro matches the typical winner ended 23k to 45k ahead (by game length), so a 4k gap at 35 minutes is under 2% of a team's souls. With positions in the match data, a hero counts as in a fight when they died in it, landed one of its kills, or stood within 60 m of one of its deaths as it happened. A team is noted for fights taken short when it lost two or more fights after 9:00 with fewer heroes there than the enemy, at least half of the fights it lost then, leaving out fights it traded for an objective. A Rejuvenator counts as unused when no structure fell to the team that took it within its 3 minutes and the half minute after (Possible when that team was behind): the Urn and the Rift aren't in the match data, so time spent on them can't be seen.",
        instead: "Sure means the stretch holds almost half of the winner's whole gain; Possible means the game was won in many small steps.",
    },
    mistakes: {
        title: "How mistakes are costed",
        list: [
            "Each mistake carries how sure the rule is: Sure when the match data shows the loss directly (souls dropped, a structure that fell, a lane behind), Likely when it shows the cause but not every detail, Possible when the data can't tell what caused it. Tried on three sets of 120 recent ranked matches at every rank (December 22), each rule marked players on the losing side 1.3 to 6 times as often as winners. Among players with as many deaths, dying as an objective fell, farming less and a lane lost without dying in it stayed clearly ahead on all three sets. Unspent souls held against the death count on all three, but not on the third once lost fights were held equal, so they are tagged Possible. The losing team's costed mistakes were the larger in 235 of the 360.",
            "Beside each team's name is the total of its players' costed mistakes, in red on the side with more. The bar under a player's total runs to the largest total in the lobby.",
            "A death costs the souls it dropped plus the souls the lobby's typical player earned while this one was dead (respawn time from the match, or the wiki's respawn table).",
            "Dying in a lost fight is not marked as a mistake of its own. It marked losers three times as often as winners with the same number of deaths, but all of that came from fights lost while the team was behind and the enemy was taking one of its structures: a losing team losing its base, which is the result more than a choice. Fights lost out on the map, where the team chose to be, said nothing beyond the death count, and while the team was not behind they marked winners more (two sets of 120 real ranked matches). Those deaths still show in the souls each player dropped and on the Deaths tab.",
            "Lane: souls at 9:00 against the enemy heroes in the same lane, counted when 800 or more behind and at least 15% of theirs, with no death before 9:00. Nearly every lane lost by that much came with a death in it, and those said nothing beyond the deaths and how the game stood at 15:00 (three sets of 120 real ranked matches), so the deaths show on the Lanes card instead. A lane lost on the wave alone is rare, about one player in 90, but it marked losers 2.5 to 4.6 times as often as winners with as many deaths.",
            "Unspent souls: a death from 20:00 while already holding, for a minute or more, the souls for the next item you went on to buy. Before 20:00 the same check marked winners more often than losers, so early deaths are left out.",
            "Farm: souls a minute against the typical player of the same hero at this rank and against your own team's median, whichever is lower, less than 90% of both, by 1,000 souls or more after taking off what deaths beyond your teammates' median time dead and a lost lane already explain, so nothing is counted twice.",
            "Dead when an objective fell: the Mid Boss or a part of your base (a Base Guardian, a Shrine, the Patron) fell while you were dead (or within 20 seconds of your respawn) and left your team exactly one hero short (with you up it would have been even), and your team took no structure of its own meanwhile. Further behind, one more hero would not have held it, so those deaths are not counted here. Guardians and Walkers are left out: on two sets of 120 real ranked matches, deaths while one fell said nothing about the result beyond the death count.",
            "A structure that fell while you were dead shows what it gave the enemy team (Base Guardian 1,000, Shrine 2,000, from the Deadlock wiki); that is the team's loss and is not added to yours.",
            "Late items are not marked as a mistake: the usual buy time of an item averages players who rush it with players who buy it last, so in 120 real ranked matches the first big item came about 3 minutes before it for winners and losers alike, and late items marked winners as often as losers.",
            "Little damage on structures and the Mid Boss is not marked as a mistake. The team that hits objectives more almost always wins (the winners' median was the higher in 353 of 360 real ranked matches, about 290 a minute against 108), so low objective damage against typical players of the hero mostly shows which team won: it marked only winners where the player's team out-pushed the other, and only losers where it didn't. Each player's objective damage stays in the scoreboard.",
            "Being away from a fight your team lost is not marked as a mistake. It marked losers more often than winners, but only because losing teams lose more fights, so their heroes have more fights to be away from: among players whose team lost as many fights, it marked losers less often, and away from fights out on the map while the team was not behind it marked winners more (two sets of 120 real ranked matches). The count of heroes away still shows where a team lost fights with fewer heroes than the enemy.",
            "Positions come from each hero's path, lined up with that hero's own deaths (health drops to 0 just after each one), since a path doesn't always start at 0:00 or keep exact time. A path whose deaths don't line up gives no positions, and nothing on this page is read from it.",
            "A player who left the match is not judged on farm or items, and stays out of the team's medians; fights their team lost a hero short after they left are not counted as grouping mistakes.",
            "Unspent: at a death that counted, the souls held a minute earlier, minus every item owned at the death and the souls the death dropped, were already enough for the next item bought (1,600 souls and up). The souls aren't lost, so it has no soul cost.",
            "Being picked off (dying with no other hero dead within 20 seconds and nothing taken for it) is not marked as a mistake. Losers die more, so it marked them more often, but among players with the same number of deaths after 9:00 it said nothing more about the result (120 real ranked matches, both halves alike), whether the player was alone, near a teammate, early or late. A pick on the enemy's half while behind looked telling, yet a pick on your own half while behind marked losers more: what those deaths share is the team being behind. The souls those deaths dropped still show in each player's scoreboard row, and the Deaths tab shows where they came.",
            "Missing resist or stun answers are not marked as a mistake. Those checks needed three or more deaths, so they marked more losers than winners, but among players with the same number of deaths after 9:00 the players they marked lost less often than the rest (120 real ranked matches). What killed each hero and how long they were held stay on the Deaths tab.",
        ],
    },
    wbuilds: {
        title: "Winning builds",
        text: "Builds players saved in the game, by build id, that Eternus players (20 games or more) and the pros this site follows (3 or more) had picked when their games started over the last 30 days, with those games' results from deadlock-api. Only builds that won more than they lost are listed, ranked by the low end of the win rate's 95% range, so a build with a few lucky games doesn't top one with hundreds. The items are the build's latest version, which may have changed since some of those games; players also change items mid-game. The skill order is the build's own: each step an unlock (dashed frame) or an upgrade with its tier (I to III). Search the id in the game's build browser to use it.",
    },
    fights: {
        title: "Every fight",
        text: "Deaths no more than 20 seconds apart make one fight; this list keeps the ones with two or more deaths, in order, and counts the single kills. A fight is won by the side that lost two fewer heroes, or lost none while the other lost one or more; anything closer has no clear winner. Heroes there, with positions in the match data, are those who died in the fight, landed one of its kills, or stood within 60 m of one of its deaths as it happened. A fight is on a team's half when most of its deaths that can be placed were on that side of the line halfway between the bases. An objective counts as taken off the back of a fight when the winners took it within 90 seconds of the fight's end, and as taken meanwhile when the losers took one within 90 seconds of its start. The faces are the heroes who fell, each team on its own side.",
        instead: "Fights won that lead to nothing leave the lead to shrink: after a won fight the enemy is short until they respawn, which is the time to push a Guardian or Walker or take the Mid Boss.",
    },
    killedby: {
        title: "What killed them",
        text: "For each hero, the damage taken in the moments before each of their deaths over the whole game (about 40 seconds before each, as the match data records it), split by where it came from: enemy guns, abilities, melee, items and other effects, and troopers, structures and other units. Rejuvenator revives count as deaths here. On the right, the enemy hero who did the most of it and their share, and the seconds enemy heroes kept the hero stunned, asleep, tethered or rooted over the whole game (slows and silences not counted; two effects at once count twice). The thin gauge under those seconds runs to the most-held hero in the lobby, and its brass tick is the lobby's median.",
        instead: "Resist answers the kind that keeps killing you: bullet resist against guns, spirit resist against abilities, most of which deal spirit damage. Against a lot of stuns and roots, Debuff Reducer shortens them and Unstoppable, used before they land, stops them.",
    },
    econ: {
        title: "Souls over the game",
        text: "Each hero's net worth at every stats sample of the match, in the team's colour. Net worth is everything earned less what deaths dropped, spent or not, so a line that flattens is a hero who stopped earning or kept dying. With a player chosen, their line is drawn over the rest, their lane opponents dashed, the items they bought at 3,200 souls or more are dots at the time of buying, and their deaths are crosses.",
        instead: "A line that falls behind the lane opponents' before 9:00 is a lane lost; one that falls behind later is farm or deaths, which the Mistakes tab costs out.",
    },
    econrate: {
        title: "Souls a minute",
        text: "Net worth gained in each stretch, per minute, read in a straight line between the samples around the stretch's ends. The small number is the place in the lobby in that stretch; the top three are green and the bottom three red. A player who left the match has no number for the stretches after they left. Supports and heroes who fight a lot earn less by design, so compare players of the same role, and a hero who died often earns less in the stretch after.",
    },
    lanes: {
        title: "Lanes at 9:00",
        text: "Each lane's heroes when the lane phase is judged, at 9:00 (as on deadlock-api's tracker): souls, last hits out of the troopers Valve counts as possible for the hero (Valve doesn't publish how it counts them), denies and deaths, with the lane opponents as the baseline. The lead is the side's souls together. The last column is the hero's first tier 3 item (3,200 souls) and how far its time was from the usual time of players of the hero at this match's rank who also bought that item first, green or red when a minute and a tenth of the usual time away. The side whose first tier 3 item came 30 s or more sooner is named and its hero's item marked: among regular pro players, the ones who win more buy their first big item about 40 s sooner, with less spent on small items before it.",
        instead: "A lane with the farm but a late tier 3 item spent its souls on small items first; a lane behind in souls with an even item time kept up by spending well. Neither is a mistake by itself: the Mistakes tab flags the lanes that cost souls.",
    },
    buytimes: {
        title: "Buy times",
        text: "Each item the player bought, in order. Items of 3,200 souls and up are held against players of this hero at this match's rank, since the last balance patch, who bought the same item after the same big items and before the hero's other usual ones: a rushed item against rushes, a late pickup against late pickups. A big item too few of them buy is left out of that order, so it doesn't leave the items after it without a time. The brass tick is those players' average and the figure beside each item says how many of them bought it later (or, when that count is missing, how far the buy was from the average). The average sits late, because a few very slow buys pull it up, so a buy is marked only when it is sooner (green) or later (red) than three quarters of them. Cheaper items, items past the sixth big one and orders that fewer than 40 games share show a dash.",
        instead: "A late buy is not a mistake by itself: in 60 real ranked matches a late big item came from losers only a little more often than from winners, and a situational item bought when it became needed is right. The Mistakes tab judges the souls behind it (deaths, farm), not the clock.",
    },
    timeuse: {
        title: "Where the time went",
        text: "From 10:00 to the end, what each hero was doing at every moment the match's paths record: hitting enemy troopers or structures, hitting neutrals (camps, Sinner's Sacrifice, the Mid Boss), fighting heroes, out of combat, or dead. Out of combat covers walking, ziplines and waiting, so some of it is always needed. The number is the farming share (the first two parts) and the tick on each bar is the lobby's median. From 20:00 shows only the time each hero was alive, so a long late respawn doesn't hide what the living time went to. Supports and heroes who fight a lot farm less by design: compare with the same role.",
        instead: "When a player farmed less than the team, the mistakes list says whether the time was short or the time was there and the pace was slow.",
    },
    deathmap: {
        title: "Where heroes died",
        text: "Each death at the spot the match data records for it (the hero's own path at that moment when a death has no spot), in the colour of the team that lost the hero. The shaded ground is everywhere a living hero stood in this match, darker where heroes spent more time, so the lanes and jungle routes draw themselves. The map is turned so each team's base, where its heroes stood at 0:00, is at its own end, and the dashed line is halfway between them. A ring is a hero who died alone: no other hero died within 20 seconds. With a player picked, their deaths show their time and a line from where the killer stood. Beside the map, each team's counts grow out from the middle on one scale: deaths, deaths alone, deaths on the enemy's half, and deaths in a fight while the enemy took one of the team's objectives (a structure or the Mid Boss, during the fight or within a minute after it).",
        instead: "Read the enemy's half with the souls lead: ahead, playing and farming on their side is the plan (Deathy's macro guide). Behind, the side of the map tells less than it seems: in 120 real ranked matches a lone death on a losing team's own half was as telling as one on the enemy's. Shotty and Metro advise against farming the enemy's jungle while their heroes are missing from the map.",
    },
    board: {
        title: "The board's map",
        text: "The map is drawn from the data, not from a picture: the shaded ground is everywhere living heroes stood across 360 real ranked matches (December 2026), lighter where they spent more time, so lanes and jungle routes draw themselves. Each structure stands where the heroes hitting it stood as it fell, averaged over those matches: squares are Guardians, large diamonds Walkers, small diamonds Base Guardians, circles Shrines, the hexagon the Patron, and the dashed ring in the middle the Mid Boss. Team 0 (Hidden King) is at the bottom. On a match's board, each hero stands where that match's paths put them at that second; a fallen hero is greyed at the spot they fell, with the seconds left to respawn, and a fallen structure is crossed out. A hero whose path can't be lined up with their deaths gets no position at all rather than a wrong one.",
    },
    objnums: {
        title: "Heroes up when it fell",
        text: "Each objective in order, coloured by the team that took it, with the heroes alive on each side at that moment (taker first), from each death's time and respawn length. Green marks two or more up, red a team that took it while outnumbered.",
        instead: "Pro guides push Walkers and take the Mid Boss after a won fight, two or more heroes up, and contest the enemy's Mid Boss unless outnumbered (Metro and Deathy, macro guides).",
    },
    repeat: {
        title: "Mistakes that repeat",
        text: "The match analysis run over your newest games that have every player's timeline: how many games each kind of mistake shows up in, and the souls a game it cost. These games have no objective data and no record of souls dropped, so deaths before an objective don't appear here and the costs count only the farm missed while dead or behind.",
        instead: "The date on each row is the game where that mistake cost the most; it leads to that match's full analysis.",
    },
    builds: {
        title: "Item times",
        text: "Your median buy time on this hero, from the games that bought the item. Same build: items of 3,200 souls and up that half your games buy are held against ranked players of this hero at the rank most of your games were in, since the last balance patch, who bought the item after the same big items and before the hero's other usual ones (a big item too few of them buy is left out of that order). The time is their average and the figure under yours is how many of them bought it later; it turns green or red only when you are sooner or later than three quarters of them, since a few very slow buys pull the average late. Cheaper items, pickups in under half your games and builds fewer than 40 games share show a dash. Pros: Eternus 6 and Deadlock Night Shift players this week. Players who are ahead buy sooner, so a late item is often a sign of a slow game rather than its cause.",
        instead: "The 4.8k times are when your items in one shop category first add up to 4,800 souls, the big stat step. Sell times aren't in your match history, so they can read about 15 seconds sooner than the pros' times on average.",
    },
    mscore: {
        title: "Score",
        text: "Each player's game against typical players of the same hero at this match's rank (street brawl: street brawl players of all ranks), from the same stats and weights as the player page: damage, kills and assists, deaths, souls and last hits a minute, objective damage, healing and aim. 50 is the typical player; the small number is the place in this lobby by score, and the star marks the best.",
        instead: "A support or frontline hero is measured against others on that hero, so low damage on a healer isn't held against them. The score reads the totals only: the match analysis above says what the souls were lost to.",
    },
    mvp: {
        title: "MVP",
        text: "Valve's own post-game pick of the lobby's three most valuable players, across both teams, so a player on the losing side can be one of them. Valve doesn't publish how it ranks them.",
        instead: "The Score column is this site's own measure: each player against typical players of the same hero at this rank. The two can disagree.",
    },
    awards: {
        title: "Accolades",
        text: "Valve's own post-game accolades. Each one tracks a single stat and has up to three tiers, shown as diamonds; these are the player's best. Valve sets the tier lines itself and doesn't publish them, and they aren't the same for every player: in one real match, 111 breakables earned a tier for one hero while 119 didn't for another.",
        instead: "An accolade says a stat was high, not that it helped win: compare the mistakes and the score before reading much into it.",
    },
    vsavg: {
        title: "\u201cvs avg\u201d",
        text: "Each number compares with the average player on the same heroes at the same rank this week, so a hard hero or a high rank doesn't make the player look worse.",
        instead: "Damage taken is better lower, though a frontline hero is meant to take it.",
    },
};
