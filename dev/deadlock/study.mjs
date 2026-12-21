// How well each mistake rule tells losers from winners, over a folder of real matches. A rule that
// flags winners about as often as losers says little about what lost the game, so its threshold (or
// the rule) needs another look. Reads the same folder real.mjs reads, plus typical-player figures
// when the folder has them (metrics-<group>.json, saved from /v1/analytics/player-stats/metrics with
// bucket=hero for each rank group in core.js RANK_GROUPS), so the farm and objective-damage rules can
// fire too.
//
//   node dev/deadlock/study.mjs <folder>            # one line per rule
//   node dev/deadlock/study.mjs <folder> --json     # the same numbers as JSON

import fs from "node:fs";
import path from "node:path";
import {gunzipSync} from "node:zlib";
import {fileURLToPath, pathToFileURL} from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, "../..");
const load = (f) => import(pathToFileURL(path.join(site, "deadlock", f)));
const {analyseMatch, matchBadge, CC_ITEMS, RESIST_MIN} = await load("analysis.js");
const {itemTimeAt, RANK_GROUPS} = await load("core.js");
const {distsByHero} = await load("playerstats.js");

const folder = process.argv[2];
if(!folder) {

    console.error("usage: node dev/deadlock/study.mjs <folder> [--json]");
    process.exit(1);

}
const json = process.argv.includes("--json");
const read = (f) => fs.readFileSync(path.join(folder, f));
const S = JSON.parse(read("snapshot.json").toString("utf8"));
const index = JSON.parse(read("samples/index.json").toString("utf8"));

// typical players per rank group, when saved next to the samples
const dists = {};
for(const g of RANK_GROUPS)
    if(fs.existsSync(path.join(folder, `metrics-${g.key}.json`)))
        dists[g.key] = distsByHero(JSON.parse(read(`metrics-${g.key}.json`).toString("utf8")));
const distsFor = (badge) => {

    const g = RANK_GROUPS.find((x) => x.key !== "all" && badge >= x.min && badge <= x.max);
    return (g && dists[g.key]) || null;

};

// the same answers the match page passes (resist and crowd control items)
const answers = {gun: new Set(), ability: new Set()};
for(const [id, it] of Object.entries(S.assets.items))
    for(const [k, i] of [["gun", 0], ["ability", 1]])
        if((it.res?.[i] || 0) >= RESIST_MIN)
            answers[k].add(Number(id));
if(answers.gun.size < 2 || answers.ability.size < 2)
    answers.gun = answers.ability = new Set();
const ccIds = CC_ITEMS.map((n) => Object.keys(S.assets.items).find((id) => S.assets.items[id].name === n)).filter(Boolean).map(Number);
answers.cc = new Set(ccIds.length === CC_ITEMS.length ? ccIds : []);

// per rule: players flagged on each side, the souls it cost them, and how sure it said it was
const rules = new Map();
const rule = (k) => rules.get(k) || rules.set(k, {won: 0, lost: 0, cost: [], sure: {}}).get(k);
let matches = 0, players = [0, 0], skipped = 0;
const teamCost = []; // [winner's total, loser's total] of costed mistakes per match
const median = (a) => {

    const s = [...a].sort((x, y) => x - y);
    return s.length ? s[Math.floor(s.length / 2)] : null;

};

for(const entry of index.matches || []) {

    let meta;
    try {

        meta = JSON.parse(gunzipSync(read(`samples/${entry.file}`)).toString("utf8"));

    }
    catch {

        skipped++;
        continue;

    }
    const mi = meta.match_info || meta;
    const badge = matchBadge(mi) || null;
    const A = analyseMatch(mi, {
        badge, answers, dists: distsFor(badge),
        itemCost: (item) => S.assets.items[item]?.cost ?? null,
        itemTime: (hero, item, b) => itemTimeAt(S.general, hero, item, b),
    });
    const winner = mi.winning_team === 1 || mi.winning_team === "Team1" ? 1 : 0;
    if(!A || (mi.players || []).length !== 12) {

        skipped++;
        continue;

    }
    matches++;
    const cost = [0, 0];
    for(const P of A.players) {

        const won = P.team === winner;
        players[won ? 0 : 1]++;
        for(const m of new Map(P.mistakes.map((m) => [m.key, m])).values()) {

            const r = rule(m.key);
            r[won ? "won" : "lost"]++;
            r.sure[m.sure] = (r.sure[m.sure] || 0) + 1;
            if(m.cost) {

                r.cost.push(m.cost);
                cost[won ? 0 : 1] += m.cost;

            }

        }

    }
    teamCost.push(cost);

}

// share of players flagged on each side, and how many times likelier a loser is to be flagged
const rows = [...rules].map(([key, r]) => {

    const w = r.won / (players[0] || 1), l = r.lost / (players[1] || 1);
    return {key, winners: w, losers: l, lift: w ? l / w : null, flagged: r.won + r.lost, medianCost: median(r.cost), sure: r.sure};

}).sort((a, b) => (b.lift ?? 99) - (a.lift ?? 99));
const losersCostMore = teamCost.filter(([w, l]) => l > w).length;
const out = {matches, skipped, players: {winners: players[0], losers: players[1]}, typical: Object.keys(dists), rules: rows, losersCostMore};

if(json)
    console.log(JSON.stringify(out, null, 1));
else {

    const pct = (x) => `${Math.round(x * 100)}%`.padStart(4);
    console.log(`${matches} matches (${skipped} skipped), typical players for ${out.typical.join(", ") || "no rank group (farm and objective damage can't fire)"}`);
    console.log("rule            winners losers  lift  median souls  how sure");
    for(const x of rows)
        console.log(`${x.key.padEnd(15)} ${pct(x.winners)}   ${pct(x.losers)}  ${x.lift == null ? "  -  " : x.lift.toFixed(2).padStart(5)}  ${String(x.medianCost == null ? "-" : Math.round(x.medianCost)).padStart(11)}  ${Object.entries(x.sure).map(([k, n]) => `${k} ${n}`).join(", ")}`);
    console.log(`losing team's costed mistakes above the winner's in ${losersCostMore} of ${matches} matches`);

}
