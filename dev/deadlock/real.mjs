// The match analysis on real matches: reads the sample matches the hourly job keeps on the data
// branch (deadlock/samples.js), checks the fields analysis.js relies on, and prints what the
// analysis finds in each one, so its rules and thresholds can be tuned on real games.
//
//   git fetch origin deadlock-data && node dev/deadlock/real.mjs        # from the data branch
//   node dev/deadlock/real.mjs <folder>     # a folder with samples/ and snapshot.json in it
//
// Exits with 1 when a field the analysis needs is missing or not what it expects.

import {execFileSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {gunzipSync} from "node:zlib";
import {fileURLToPath, pathToFileURL} from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, "../..");
const {analyseMatch, objectiveName, valueAt} = await import(pathToFileURL(path.join(site, "deadlock/analysis.js")));

const folder = process.argv[2];
const read = (file) => folder
    ? fs.readFileSync(path.join(folder, file))
    : execFileSync("git", ["show", `origin/deadlock-data:${file}`], {cwd: site, maxBuffer: 1 << 28});
let index, S;
try {

    index = JSON.parse(read("samples/index.json").toString("utf8"));
    S = JSON.parse(read("snapshot.json").toString("utf8"));

}
catch(e) {

    console.error("No sample matches yet: the hourly job adds them once this branch is merged and it has run.\n" + e.message.split("\n")[0]);
    process.exit(1);

}

const problems = [];
const warn = (id, msg) => problems.push(`${id}: ${msg}`);
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const heroName = (id) => S.assets.heroes[id]?.name || `hero ${id}`;
const itemCost = (id) => S.assets.items[id]?.cost ?? null;
const heroItems = S.general?.hero_items || {};
const itemTime = (hero, item) => heroItems[hero]?.find((x) => x[0] === item)?.[3] || null;
const median = (a) => {

    const s = [...a].sort((x, y) => x - y);
    return s.length ? s[Math.floor(s.length / 2)] : null;

};


for(const entry of index.matches || []) {

    const meta = JSON.parse(gunzipSync(read(`samples/${entry.file}`)).toString("utf8"));
    const mi = meta.match_info || meta;
    const id = mi.match_id;
    console.log(`\n=== Match ${id}, ${mmss(mi.duration_s || 0)}, winner team ${mi.winning_team}, badge ${mi.average_badge_team0 ?? mi.average_badge ?? "?"}`);

    // the fields the analysis reads
    const players = mi.players || [];
    if(players.length !== 12)
        warn(id, `${players.length} players`);
    const gaps = players.flatMap((p) => (p.stats || []).map((s, i, a) => (i ? s.time_stamp_s - a[i - 1].time_stamp_s : null)).filter((x) => x != null));
    console.log(`stats: ${players[0]?.stats?.length} samples a player, median gap ${median(gaps)} s; keys ${Object.keys(players[0]?.stats?.[0] || {}).join(" ")}`);
    for(const k of ["net_worth", "deaths", "gold_lane_creep", "gold_neutral_creep", "gold_player", "gold_death_loss"])
        if(!players.every((p) => (p.stats || []).every((s) => k in s)))
            warn(id, `stats without ${k}`);

    const dd = players.flatMap((p) => p.death_details || []);
    console.log(`death_details: ${dd.length} deaths, keys ${Object.keys(dd[0] || {}).join(" ")}`);
    for(const p of players)
        if((p.death_details || []).length !== p.deaths)
            warn(id, `${heroName(p.hero_id)}: ${(p.death_details || []).length} death_details for ${p.deaths} deaths`);
    if(dd.length && !dd.every((d) => d.death_duration_s > 0))
        warn(id, "deaths without death_duration_s (respawn times then come from the wiki's table)");

    // gold_death_loss against what the deaths could have dropped
    const lost = players.map((p) => (p.stats || []).at(-1)?.gold_death_loss || 0);
    console.log(`gold_death_loss at the end: median ${median(lost)}, max ${Math.max(...lost)}`);

    // structures: the raw ids and the names we give them
    const objs = (mi.objectives || []).filter((o) => o.destroyed_time_s);
    console.log("objectives: " + objs.map((o) => `${mmss(o.destroyed_time_s)} team${o.team} ${o.team_objective_id}=${objectiveName(o.team_objective_id)}`).join(", "));
    for(const o of objs)
        if(objectiveName(o.team_objective_id) === "Objective")
            warn(id, `unknown team_objective_id ${JSON.stringify(o.team_objective_id)}`);
    const counts = {};
    for(const o of objs)
        counts[objectiveName(o.team_objective_id)] = (counts[objectiveName(o.team_objective_id)] || 0) + 1;
    // a team has 4 Guardians, 4 Walkers, 4 Base Guardians, 2 Shrines and one Patron to lose
    for(const [name, max] of [["Guardian", 8], ["Walker", 8], ["Base Guardian", 8], ["Shrine", 4], ["Patron", 2]])
        if((counts[name] || 0) > max)
            warn(id, `${counts[name]} ${name}s destroyed: the id mapping is wrong`);
    console.log("mid_boss: " + JSON.stringify(mi.mid_boss || []));

    // items: does the list keep components an upgrade consumed? Then owned items cost more than net worth.
    const spare = players.map((p) => {

        const owned = (p.items || []).filter((x) => !x.sold_time_s).reduce((n, x) => n + (itemCost(x.item_id) || 0), 0);
        return (p.net_worth || 0) - owned;

    });
    console.log(`net worth minus unsold items: min ${Math.min(...spare)}, median ${median(spare)}; item keys ${Object.keys(players[0]?.items?.[0] || {}).join(" ")}`);
    if(Math.min(...spare) < 0)
        warn(id, "unsold items cost more than net worth: some listed items are not owned");
    if(mi.match_paths)
        console.log(`match_paths: keys ${Object.keys(mi.match_paths).join(" ")}`);

    // what the analysis makes of it
    const A = analyseMatch(mi, {itemCost, itemTime});
    if(!A) {

        warn(id, "no analysis");
        continue;

    }
    const T = A.turn;
    console.log(T ? `turning point ${mmss(T.from)}-${mmss(T.to)} (${T.kind}, ${T.sure}, +${Math.round(T.gain)} souls, ${Math.round(T.share * 100)}% of the gain)` : "no turning point");
    console.log(`fights: ${A.fights.length} (${A.fights.filter((f) => f.list.length >= 2).length} with 2+ deaths); won/converted ${A.fightsWon.map((x) => `${x.won}/${x.converted}`).join(" vs ")}`);
    console.log(`ahead for good from ${mmss(A.forGood)}; leads not used ${A.idle.length}; free Mid Boss ${A.freeBoss.length}; comeback ${A.comeback ? Math.round(A.comeback.down) : "none"}`);
    for(const P of A.players) {

        const list = P.mistakes.map((m) => `${m.title}${m.cost ? ` (${Math.round(m.cost)})` : ""} [${m.sure}]`).join("; ");
        console.log(`  team${P.team} ${heroName(P.hero_id).padEnd(14)} ${String(P.deaths).padStart(2)} deaths, ${String(Math.round(P.total)).padStart(6)} souls: ${list || "-"}`);

    }
    // the lead at 9:00 per lane, as a sanity check of valueAt on real samples
    const nine = [0, 1].map((t) => players.filter((p) => (p.team === t || p.team === `Team${t}`)).reduce((n, p) => n + valueAt(p.stats, 540), 0));
    console.log(`team souls at 9:00: ${nine.map(Math.round).join(" vs ")}`);

}

console.log(problems.length ? `\n${problems.length} problems:\n  ${problems.join("\n  ")}` : "\nall fields as expected");
process.exitCode = problems.length ? 1 : 0;
