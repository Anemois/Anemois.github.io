// How well each mistake rule tells losers from winners, over a folder of real matches. A rule that
// flags winners about as often as losers says little about what lost the game, so its threshold (or
// the rule) needs another look. Reads the same folder real.mjs reads, plus typical-player figures
// when the folder has them (metrics-<group>.json, saved from /v1/analytics/player-stats/metrics with
// bucket=hero for each rank group in core.js RANK_GROUPS), so the farm and objective-damage rules can
// fire too.
//
//   node dev/deadlock/study.mjs <folder>            # one line per rule
//   node dev/deadlock/study.mjs <folder> --json     # the same numbers as JSON
//   node dev/deadlock/study.mjs <folder> --split    # also each rule's sub-cases (picked:alone, ...)
//
// Lift alone can mislead: losers die more, so any rule that needs several deaths marks more losers
// whatever it checks. The "odds vs deaths" column is a Mantel-Haenszel odds ratio of being marked
// for losers against winners, taken among players with the same number of deaths after 9:00
// (0, 1, ... 7+). Near 1 means the rule says no more than the death count already does.
// "+fights" holds the death count and the number of fights the player's team lost after the lane (two or
// more heroes down) equal instead: the chances a rule about lost fights had to fire.
// "+push" holds the death count and whether the player's team hit objectives more than the other team equal:
// the control for a rule about objective damage, since the team that hits structures more mostly wins.
// "odds vs deaths+state" holds the game's state at 15:00 equal too (the player's team behind by
// STATE_GAP souls or more, within it, or ahead by it), since any rule about deaths while behind looks
// strong when "behind" alone already marks the losing team. Several folders are read as one set.
//
//   node dev/deadlock/study.mjs <folder> [<folder> ...]

import fs from "node:fs";
import path from "node:path";
import {gunzipSync} from "node:zlib";
import {fileURLToPath, pathToFileURL} from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, "../..");
const load = (f) => import(pathToFileURL(path.join(site, "deadlock", f)));
const {analyseMatch, matchBadge, ALONE_M} = await load("analysis.js");
const {itemTimeAt, RANK_GROUPS} = await load("core.js");
const {distsByHero} = await load("playerstats.js");

const folders = process.argv.slice(2).filter((a) => !a.startsWith("--"));
if(!folders.length) {

    console.error("usage: node dev/deadlock/study.mjs <folder> [<folder> ...] [--json] [--split]");
    process.exit(1);

}
const json = process.argv.includes("--json");
const split = process.argv.includes("--split");
// Sub-cases of a rule, each counted as a rule of its own with --split: a player counts for a sub-case
// when at least one of the rule's deaths fits it.
const SUBCASES = {
    picked: {
        alone: (d) => d.ally != null && d.ally > ALONE_M,
        "near-idle": (d) => d.ally != null && d.ally <= ALONE_M && d.allyFought === false,
        "near-fought": (d) => d.ally != null && d.ally <= ALONE_M && d.allyFought === true,
        deep: (d) => !!d.deep,
        "behind-own-half": (d) => d.behind > 0 && d.theirHalf === false,
        "ahead-their-half": (d) => !d.behind && d.theirHalf === true,
        "even-own-half": (d) => !d.behind && d.theirHalf === false,
        "not-deep": (d) => !d.deep,
        "before-20": (d) => d.t < 1200,
        "from-20": (d) => d.t >= 1200,
    },
    "dead-objective": {
        "boss": (d) => d.fellAll.some((o) => o.boss),
        "guardian": (d) => d.fellAll.some((o) => o.name === "Guardian"),
        "walker": (d) => d.fellAll.some((o) => o.name === "Walker"),
        "base": (d) => d.fellAll.some((o) => !o.boss && o.name !== "Guardian" && o.name !== "Walker"),
        "behind": (d) => d.behind > 0,
        "not-behind": (d) => !d.behind,
        "before-20": (d) => d.t < 1200,
        "from-20": (d) => d.t >= 1200,
        // the two splits crossed, so "late" and "behind" can be told apart
        "from-20-not-behind": (d) => d.t >= 1200 && !d.behind,
        "before-20-behind": (d) => d.t < 1200 && d.behind > 0,
        "boss-not-behind": (d) => !d.behind && d.fellAll.some((o) => o.boss),
        "base-not-behind": (d) => !d.behind && d.fellAll.some((o) => !o.boss && o.name !== "Guardian" && o.name !== "Walker"),
    },
    "lost-fights": {
        "behind": (d) => d.behind > 0,
        "not-behind": (d) => !d.behind,
        "before-20": (d) => d.t < 1200,
        "from-20": (d) => d.t >= 1200,
        // the two splits crossed, so "late" and "behind" can be told apart
        "from-20-not-behind": (d) => d.t >= 1200 && !d.behind,
        "before-20-behind": (d) => d.t < 1200 && d.behind > 0,
        // where the fight came: at the team's own structures as the enemy took one (forced), or out on the
        // map (chosen); and how deep, from the team's own base (0) to the enemy's (1)
        "defending": (d) => d.defending,
        "out": (d) => !d.defending,
        "own-third": (d) => d.depth != null && d.depth < 1 / 3,
        "mid-third": (d) => d.depth != null && d.depth >= 1 / 3 && d.depth <= 2 / 3,
        "far-third": (d) => d.depth != null && d.depth > 2 / 3,
        "behind-defending": (d) => d.behind > 0 && d.defending,
        "behind-out": (d) => d.behind > 0 && !d.defending,
        "behind-own-half": (d) => d.behind > 0 && d.theirHalf === false,
        "behind-their-half": (d) => d.behind > 0 && d.theirHalf === true,
        "behind-out-their-half": (d) => d.behind > 0 && !d.defending && d.theirHalf === true,
        "not-behind-out": (d) => !d.behind && !d.defending,
        "not-behind-defending": (d) => !d.behind && d.defending,
    },
    // away from a lost fight: whether the fight came to the team (the enemy took one of its objectives
    // around it) or was out on the map, and whether the team was already behind; and what the hero did
    away: {
        "defending": (d) => d.defending,
        "out": (d) => !d.defending,
        "behind": (d) => d.behind > 0,
        "not-behind": (d) => !d.behind,
        "behind-defending": (d) => d.behind > 0 && d.defending,
        "behind-out": (d) => d.behind > 0 && !d.defending,
        "not-behind-out": (d) => !d.behind && !d.defending,
        "not-behind-defending": (d) => !d.behind && d.defending,
        "outnumbered": (d) => d.own < d.foe,
        "farming": (d) => d.doing === "neutral",
        "troopers": (d) => d.doing === "npc",
        "idle": (d) => d.doing === "out",
        "came": (d) => d.came,
        "before-20": (d) => d.t < 1200,
        "from-20": (d) => d.t >= 1200,
    },
    // late to a fight the own team opened: whether the hero got there, how the fight went, the game's state
    late: {
        "came": (d) => d.came,
        "never": (d) => !d.came,
        "won-fight": (d) => d.won,
        "not-won": (d) => !d.won,
        "behind": (d) => d.behind > 0,
        "not-behind": (d) => !d.behind,
        "not-behind-never": (d) => !d.behind && !d.came,
        "before-20": (d) => d.t < 1200,
        "from-20": (d) => d.t >= 1200,
    },
    // little objective damage: whether the souls went elsewhere (farmed on par but didn't push), the player
    // was poor overall, fought heroes instead, and where the team stood at 20:00. A rule without deaths is
    // tested on the mistake itself (one item), not on a list.
    objdmg: {
        "souls-on-par": (m) => m.soulsShare != null && m.soulsShare >= 0.9,
        "souls-low": (m) => m.soulsShare != null && m.soulsShare < 0.9,
        "farm-time-on-par": (m) => m.farmTimeShare != null && m.farmTimeShare >= 0.9,
        "farm-time-low": (m) => m.farmTimeShare != null && m.farmTimeShare < 0.9,
        "fought-heroes": (m) => m.heroDmgShare != null && m.heroDmgShare >= 1,
        "few-hero-dmg": (m) => m.heroDmgShare != null && m.heroDmgShare < 1,
        "behind-20": (m) => m.behind20,
        "ahead-20": (m) => m.ahead20,
        "even-20": (m) => !m.behind20 && !m.ahead20,
        "deep": (m) => m.pct <= 10,
        "mild": (m) => m.pct > 10,
        "pusher-hero": (m) => m.typicalVsMates != null && m.typicalVsMates >= 1,
        "non-pusher-hero": (m) => m.typicalVsMates != null && m.typicalVsMates < 1,
        "pusher-kind": (m) => m.heroPush != null && m.heroPush >= 1,
        "other-kind": (m) => m.heroPush != null && m.heroPush < 1,
        "team-pushed-more": (m) => m.matesVsEnemy != null && m.matesVsEnemy >= 1,
        "team-pushed-less": (m) => m.matesVsEnemy != null && m.matesVsEnemy < 1,
        "pusher-kind-team-more": (m) => m.heroPush >= 1 && m.matesVsEnemy >= 1,
        "pusher-kind-team-less": (m) => m.heroPush >= 1 && m.matesVsEnemy < 1,
        "deep-team-more": (m) => m.pct <= 10 && m.matesVsEnemy >= 1,
        "deep-team-less": (m) => m.pct <= 10 && m.matesVsEnemy < 1,
        "souls-on-par-team-more": (m) => m.soulsShare >= 0.9 && m.matesVsEnemy >= 1,
        "deep-souls-on-par": (m) => m.pct <= 10 && m.soulsShare >= 0.9,
        "deep-souls-low": (m) => m.pct <= 10 && m.soulsShare < 0.9,
        "mild-souls-on-par": (m) => m.pct > 10 && m.soulsShare >= 0.9,
        "souls-on-par-not-behind": (m) => m.soulsShare != null && m.soulsShare >= 0.9 && !m.behind20,
    },
    // behind in lane at 9:00: with or without lane deaths (souls lost to dying, or to the wave), by how far,
    // and whether the last hits were behind too. A rule without deaths is tested on the mistake itself.
    lane: {
        "no-lane-death": (m) => m.laneDeaths === 0,
        "lane-death": (m) => m.laneDeaths >= 1,
        "two-lane-deaths": (m) => m.laneDeaths >= 2,
        "gap-under-1.5k": (m) => m.cost < 1500,
        "gap-1.5k-3k": (m) => m.cost >= 1500 && m.cost < 3000,
        "gap-3k-up": (m) => m.cost >= 3000,
        "lh-behind": (m) => m.lh < m.foeLh,
        "lh-on-par": (m) => m.lh >= m.foeLh,
        "no-death-lh-behind": (m) => m.laneDeaths === 0 && m.lh < m.foeLh,
        "no-death-gap-1.5k-up": (m) => m.laneDeaths === 0 && m.cost >= 1500,
    },
    // own structures that fell while the player was up (roadmap 1, the trade question): away from it or
    // near it, and whether the team took an enemy structure within a minute (and the player was at it)
    falls: {
        "away-no-trade": (e) => e.away && !e.teamTraded,
        "away-team-traded": (e) => e.away && e.teamTraded,
        "away-at-trade": (e) => e.away && e.atTrade,
        "away-team-traded-not-there": (e) => e.away && e.teamTraded && !e.atTrade,
        "near-no-trade": (e) => !e.away && !e.teamTraded,
        "near-team-traded": (e) => !e.away && e.teamTraded,
        "away-no-trade-not-behind": (e) => e.away && !e.teamTraded && !e.behind,
        "away-no-trade-behind": (e) => e.away && !e.teamTraded && e.behind > 0,
        "away-at-trade-not-behind": (e) => e.away && e.atTrade && !e.behind,
        "near-no-trade-not-behind": (e) => !e.away && !e.teamTraded && !e.behind,
        "near-team-traded-not-behind": (e) => !e.away && e.teamTraded && !e.behind,
    },
    // died with an item's souls unspent: when, and how much was held
    unspent: {
        "before-20": (d) => d.t < 1200,
        "from-20": (d) => d.t >= 1200,
        "held-3k-up": (d) => d.souls >= 3000,
        "held-under-3k": (d) => d.souls < 3000,
    },
};
// a rate needs a few chances to mean anything; each line is a rule of its own, marked when the share is met
const lateRates = (r) => !r || r.n < 3 ? [] : [
    ...(r.late / r.n >= 1 / 3 ? [{key: "late-rate:third", sure: "unmarked"}] : []),
    ...(r.late / r.n >= 1 / 2 ? [{key: "late-rate:half", sure: "unmarked"}] : []),
    ...(r.absent / r.n >= 1 / 2 ? [{key: "absent-rate:half", sure: "unmarked"}] : []),
    ...(r.absent / r.n >= 2 / 3 ? [{key: "absent-rate:two-thirds", sure: "unmarked"}] : []),
];
const keysOf = (m) => {

    const subs = split && SUBCASES[m.key];
    if(!subs)
        return [m.key];
    return [m.key, ...Object.entries(subs).filter(([, f]) => (m.deaths || m.list || [m]).some(f)).map(([k]) => `${m.key}:${k}`)];

};
// the first folder gives the snapshot and the typical players; every folder gives matches
const folder = folders[0];
const read = (f, dir = folder) => fs.readFileSync(path.join(dir, f));
const S = JSON.parse(read("snapshot.json").toString("utf8"));
const entries = folders.flatMap((dir) => JSON.parse(read("samples/index.json", dir).toString("utf8")).matches.map((m) => ({...m, dir})));
const STATE_AT = 900, STATE_GAP = 3000; // the game's state for the second odds: the souls gap at 15:00

// typical players per rank group, when saved next to the samples
const dists = {};
for(const g of RANK_GROUPS)
    if(fs.existsSync(path.join(folder, `metrics-${g.key}.json`)))
        dists[g.key] = distsByHero(JSON.parse(read(`metrics-${g.key}.json`).toString("utf8")));
const distsFor = (badge) => {

    const g = RANK_GROUPS.find((x) => x.key !== "all" && badge >= x.min && badge <= x.max);
    return (g && dists[g.key]) || null;

};

// per rule: players flagged on each side, the souls it cost them, and how sure it said it was
const rules = new Map();
const rule = (k) => rules.get(k) || rules.set(k, {won: 0, lost: 0, cost: [], sure: {}}).get(k);
let matches = 0, players = [0, 0], skipped = 0;
const teamCost = []; // [winner's total, loser's total] of costed mistakes per match
// per death-count stratum: players on each side, and per rule how many of them it marked
const strata = new Map(), stateStrata = new Map(), fightStrata = new Map(), pushStrata = new Map();
const stratum = (n, map = strata) => map.get(n) || map.set(n, {won: 0, lost: 0, marked: new Map()}).get(n);
// the player's team at STATE_AT: -1 behind by STATE_GAP or more, 0 within it, 1 ahead (lead rows are team 0's lead)
const stateOf = (lead, team) => {

    const i = lead.findIndex((r) => r[0] >= STATE_AT);
    const a = i < 0 ? lead[lead.length - 1] : lead[Math.max(0, i - 1)], b = i < 0 ? a : lead[i];
    const f = b[0] > a[0] ? (STATE_AT - a[0]) / (b[0] - a[0]) : 0;
    const gap = (a[1] + (b[1] - a[1]) * f) * (team === 0 ? 1 : -1);
    return gap <= -STATE_GAP ? -1 : gap >= STATE_GAP ? 1 : 0;

};
// 1 when the team's median objective damage (structures and the Mid Boss) at the end was at least the other team's
const pushOf = (mi, team) => {

    const med = (t) => median(mi.players.filter((x) => (x.team === 1 || x.team === "Team1" ? 1 : 0) === t).map((x) => x.stats?.[x.stats.length - 1]?.boss_damage || 0));
    return med(team) >= med(1 - team) ? 1 : 0;

};
const median = (a) => {

    const s = [...a].sort((x, y) => x - y);
    return s.length ? s[Math.floor(s.length / 2)] : null;

};

for(const entry of entries) {

    let meta;
    try {

        meta = JSON.parse(gunzipSync(read(`samples/${entry.file}`, entry.dir)).toString("utf8"));

    }
    catch {

        skipped++;
        continue;

    }
    const mi = meta.match_info || meta;
    const badge = matchBadge(mi) || null;
    const A = analyseMatch(mi, {
        badge, dists: distsFor(badge),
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
        const raw = mi.players.find((x) => x.player_slot === P.slot);
        const dn = Math.min(7, (raw?.death_details || []).filter((d) => d.game_time_s > 540).length);
        const st = stratum(dn), ss = stratum(`${dn}:${stateOf(A.lead || [[0, 0, 0]], P.team)}`, stateStrata);
        // the team's chances to be away: fights it lost after the lane with two or more heroes down
        const fl = stratum(`${dn}:${Math.min(6, A.short?.[P.team]?.lost ?? 0)}`, fightStrata);
        // whether the player's team hit objectives more than the other team (its median objective damage)
        const ps = stratum(`${dn}:${pushOf(mi, P.team)}`, pushStrata);
        for(const x of [st, ss, fl, ps])
            x[won ? "won" : "lost"]++;
        // picks are no longer marked on the page, but still measured here, under "picked (unmarked)"
        // lost fights, away and little objective damage likewise (retired Dec 22), under "lost-fights", "away" and "objdmg"
        const all = [...P.mistakes, ...(P.picks ? [{...P.picks, key: "picked", sure: "unmarked"}] : []),
            ...(P.fightsLost ? [{...P.fightsLost, key: "lost-fights", sure: "unmarked"}] : []),
            ...(P.awayFrom ? [{...P.awayFrom, key: "away", sure: "unmarked"}] : []),
            ...(P.objLow ? [{...P.objLow, sure: "unmarked"}] : []),
            ...(P.falls ? [{...P.falls, sure: "unmarked"}] : []),
            ...(P.late ? [{...P.late, sure: "unmarked"}] : []),
            // the late rule as a rate (roadmap 1): late, or absent, in a share of the team's opened fights
            ...lateRates(P.lateRate)];
        for(const [key, m] of new Map(all.flatMap((m) => keysOf(m).map((k) => [k, m]))).entries()) {

            const r = rule(key);
            r[won ? "won" : "lost"]++;
            for(const x of [st, ss, fl, ps]) {

                const c = x.marked.get(key) || x.marked.set(key, [0, 0]).get(key);
                c[won ? 0 : 1]++;

            }
            r.sure[m.sure] = (r.sure[m.sure] || 0) + 1;
            if(m.cost && key === m.key && m.sure !== "unmarked") {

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
    // Mantel-Haenszel: sum over strata of a*d/n over sum of b*c/n, where a = losers marked,
    // b = losers not marked, c = winners marked, d = winners not marked
    const mh = (map) => {

        let top = 0, bottom = 0;
        for(const st of map.values()) {

            const [cw, al] = st.marked.get(key) || [0, 0];
            const n = st.won + st.lost;
            if(!n)
                continue;
            top += al * (st.won - cw) / n;
            bottom += (st.lost - al) * cw / n;

        }
        return bottom ? top / bottom : null;

    };
    return {key, winners: w, losers: l, lift: w ? l / w : null, oddsVsDeaths: mh(strata), oddsVsState: mh(stateStrata), oddsVsFights: mh(fightStrata), oddsVsPush: mh(pushStrata), flagged: r.won + r.lost, medianCost: median(r.cost), sure: r.sure};

}).sort((a, b) => (b.lift ?? 99) - (a.lift ?? 99));
const losersCostMore = teamCost.filter(([w, l]) => l > w).length;
const out = {matches, skipped, players: {winners: players[0], losers: players[1]}, typical: Object.keys(dists), rules: rows, losersCostMore};

if(json)
    console.log(JSON.stringify(out, null, 1));
else {

    const pct = (x) => `${Math.round(x * 100)}%`.padStart(4);
    console.log(`${matches} matches (${skipped} skipped), typical players for ${out.typical.join(", ") || "no rank group (farm and objective damage can't fire)"}`);
    const odds = (v, w) => (v == null ? "-" : v.toFixed(2)).padStart(w);
    console.log("rule                    winners losers  lift  odds vs deaths  +state  +fights  +push  median souls  how sure");
    for(const x of rows)
        console.log(`${x.key.padEnd(23)} ${pct(x.winners)}   ${pct(x.losers)}  ${x.lift == null ? "  -  " : x.lift.toFixed(2).padStart(5)}  ${odds(x.oddsVsDeaths, 14)}  ${odds(x.oddsVsState, 6)}  ${odds(x.oddsVsFights, 7)}  ${odds(x.oddsVsPush, 5)}  ${String(x.medianCost == null ? "-" : Math.round(x.medianCost)).padStart(12)}  ${Object.entries(x.sure).map(([k, n]) => `${k} ${n}`).join(", ")}`);
    console.log(`losing team's costed mistakes above the winner's in ${losersCostMore} of ${matches} matches`);

}
