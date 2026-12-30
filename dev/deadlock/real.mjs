// The match analysis on real matches: reads the sample matches the hourly job keeps on the data
// branch (deadlock/samples.js), checks the fields the analysis relies on, and prints what the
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
// the page's own analysis; OLD=1: the flat site's (analysis.mjs holds the two against each other)
const files = process.env.OLD ? ["../../analysis.js"] : fs.readdirSync(path.join(site, "deadlock/next/match")).filter((f) => f.endsWith(".js"));
const {analyseMatch, studyOf, econOf, lanesOf, awardsOf, mvpOf, ACCOLADES, matchBadge, objectiveName, valueAt, pathsOf, tracksOf, UNITS_PER_M} = Object.assign({}, ...await Promise.all(files.map((f) => import(pathToFileURL(path.join(site, "deadlock/next/match", f))))));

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
const {itemTimeAt} = await import(pathToFileURL(path.join(site, "deadlock/core.js")));
const itemTime = (hero, item, badge) => itemTimeAt(S.general, hero, item, badge);
const median = (a) => {

    const s = [...a].sort((x, y) => x - y);
    return s.length ? s[Math.floor(s.length / 2)] : null;

};


for(const entry of index.matches || []) {

    const meta = JSON.parse(gunzipSync(read(`samples/${entry.file}`)).toString("utf8"));
    const mi = meta.match_info || meta;
    const id = mi.match_id;
    console.log(`\n=== Match ${id}, ${mmss(mi.duration_s || 0)}, winner team ${mi.winning_team}, badge ${matchBadge(mi) || "?"} (average_badge ${mi.average_badge ?? "none"}, teams ${mi.average_badge_team0}/${mi.average_badge_team1}${entry.avg ? `, pro database ${entry.avg}` : ""})`);
    if(entry.avg && matchBadge(mi) && entry.avg !== matchBadge(mi))
        warn(id, `rank from the players (${matchBadge(mi)}) differs from the database's average badge (${entry.avg})`);
    if((mi.players || []).some((p) => p.abandon_match_time_s === 0))
        console.log(`abandon_match_time_s is 0 for ${mi.players.filter((p) => p.abandon_match_time_s === 0).length} players who stayed (read as never left)`);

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
    // a team has 4 Guardians, 4 Walkers, 4 Base Guardians, 2 Shrines and a Patron (two phases) to lose;
    // only one Weakened Patron can fall, and it ends the game
    for(const [name, max] of [["Guardian", 8], ["Walker", 8], ["Base Guardian", 8], ["Shrine", 4], ["Patron", 2], ["Weakened Patron", 1]])
        if((counts[name] || 0) > max)
            warn(id, `${counts[name]} ${name}s destroyed: the id mapping is wrong`);
    for(const o of objs.filter((x) => objectiveName(x.team_objective_id) === "Weakened Patron"))
        if(Math.abs(o.destroyed_time_s - (mi.duration_s || 0)) > 5)
            warn(id, `the Weakened Patron fell at ${mmss(o.destroyed_time_s)}, not at the end (${mmss(mi.duration_s || 0)})`);
    console.log("mid_boss: " + JSON.stringify(mi.mid_boss || []));

    // items: does the list keep components an upgrade consumed? Then owned items cost more than net worth.
    const spare = players.map((p) => {

        const owned = (p.items || []).filter((x) => !x.sold_time_s).reduce((n, x) => n + (itemCost(x.item_id) || 0), 0);
        return (p.net_worth || 0) - owned;

    });
    console.log(`net worth minus unsold items: min ${Math.min(...spare)}, median ${median(spare)}; item keys ${Object.keys(players[0]?.items?.[0] || {}).join(" ")}`);
    if(Math.min(...spare) < 0)
        warn(id, "unsold items cost more than net worth: some listed items are not owned");
    if(mi.match_paths) {

        // positions: decoded paths must put each hero where death_pos says it died, and a hero on foot
        // must move at hero speed (about 6 to 10 m/s) if game units are inches
        const mp = mi.match_paths;
        console.log(`match_paths: keys ${Object.keys(mp).join(" ")}; interval ${mp.interval_s} s, resolution ${mp.x_resolution}x${mp.y_resolution}, ${(mp.paths || []).length} paths, path keys ${Object.keys(mp.paths?.[0] || {}).join(" ")}`);
        // timing: each path lined up with its player's deaths (health drops to 0 a sample after a death)
        const who = players.map((p) => ({player_slot: p.player_slot, deaths: (p.death_details || []).map((d) => ({t: d.game_time_s}))}));
        const tracks = tracksOf(mp, who);
        if(tracks) {

            const rows = [...tracks].map(([slot, k]) => `${slot}: ${k.matched ?? "-"}/${k.deaths}${k.nominal ? "" : ` pace ${k.pace.toFixed(3)} shift ${k.shift}`}${k.ok ? "" : " NOT TRUSTED"}`);
            console.log(`path timing (deaths lined up with health drops): ${rows.join(", ")}`);
            if(!(mp.paths || []).some((x) => Array.isArray(x.health)))
                warn(id, "no health in paths: paths are read as starting at 0:00, unchecked");
            if([...tracks.values()].some((k) => !k.nominal))
                warn(id, "some paths are not timed from 0:00: check the shift against death_pos below");
            if([...tracks.values()].some((k) => !k.ok))
                warn(id, "some paths' timing can't be trusted: they give no positions");
            // deadlock-api: positions are 0, 0 at 0 health
            const zero = (mp.paths || []).filter((x) => Array.isArray(x.health)).every((x) => x.health.every((v, i) => v > 0 || (x.x_pos[i] === 0 && x.y_pos[i] === 0)));
            console.log(`positions at 0 health are 0, 0: ${zero}`);

        }
        const at = pathsOf(mp, who);
        if(!at)
            warn(id, "match_paths can't be read as positions");
        else {

            const off = players.flatMap((p) => (p.death_details || []).filter((d) => d.death_pos).map((d) => {

                const q = at(p.player_slot, d.game_time_s);
                return q ? Math.hypot(q.x - d.death_pos.x, q.y - d.death_pos.y) / UNITS_PER_M : null;

            })).filter((x) => x != null);
            console.log(off.length ? `path vs death_pos: ${off.length} deaths, median ${Math.round(median(off))} m apart` : "path vs death_pos: no death_pos recorded");
            if(!off.length)
                warn(id, "no death_pos in death_details: the analysis takes the spot from the path");
            else if(median(off) > 15)
                warn(id, "paths don't match death_pos: check the decoding (bounds, resolution) and the time of index 0");
            // straight from the samples (one sample to the next, both alive), so the timing fit doesn't enter
            const raw = (p, i) => ({x: p.x_min + (p.x_pos[i] / mp.x_resolution) * (p.x_max - p.x_min), y: p.y_min + (p.y_pos[i] / mp.y_resolution) * (p.y_max - p.y_min)});
            const up = (p, i) => !Array.isArray(p.health) || p.health[i] > 0;
            const speeds = (mp.paths || []).flatMap((p) => p.x_pos.slice(1).map((_, i) => {

                if(p.move_type?.[i + 1] !== 0 || !up(p, i) || !up(p, i + 1))
                    return null;
                const a = raw(p, i), b = raw(p, i + 1);
                return Math.hypot(b.x - a.x, b.y - a.y) / UNITS_PER_M / mp.interval_s;

            })).filter((x) => x != null && x > 1);
            const fast = speeds.sort((x, y) => x - y)[Math.floor(speeds.length * 0.9)];
            console.log(`walking speed: 90th percentile ${fast?.toFixed(1)} m/s over ${speeds.length} steps (expect about 6 to 10)`);
            if(!speeds.length)
                warn(id, "no move_type in paths, or nobody moved: walking speed can't be checked");
            else if(!(fast > 4 && fast < 15))
                warn(id, `walking speed ${fast?.toFixed(1)} m/s: UNITS_PER_M is likely wrong`);
            // combat_type: one entry per position, values 0-3 (or their enum names), and a hero who
            // is dead should not read as in combat
            const ct = (mp.paths || []).filter((p) => Array.isArray(p.combat_type));
            const kinds = {};
            for(const p of ct)
                for(const v of p.combat_type)
                    kinds[v] = (kinds[v] || 0) + 1;
            console.log(`combat_type: ${ct.length} paths; values ${JSON.stringify(kinds)}; lengths ${ct.length ? `${Math.min(...ct.map((p) => p.combat_type.length))}-${Math.max(...ct.map((p) => p.combat_type.length))} vs x_pos ${mp.paths[0].x_pos.length}` : "-"}`);
            if(!ct.length)
                warn(id, "no combat_type in paths: the Time card and the farm-time reason stay hidden");
            else if(ct.some((p) => p.combat_type.length !== p.x_pos.length))
                warn(id, "combat_type and x_pos differ in length: check that index 0 is 0:00 for both");

        }

    }

    // the damage matrix: lethal damage (stat_type 4), and whether it is listed under the group names
    const dm = mi.damage_matrix;
    if(!dm?.source_details)
        warn(id, "no damage_matrix: the what-killed-them card stays hidden");
    else {

        const det = dm.source_details, types = {};
        (det.stat_type || []).forEach((t, i) => { (types[t] ||= []).push(det.source_name?.[i]); });
        console.log(`damage_matrix: ${dm.sample_time_s?.length} samples (${dm.sample_time_s?.slice(0, 3).join(", ")}...), ${dm.damage_dealers?.length} dealers; stat types ${Object.entries(types).map(([t, n]) => `${t}: ${n.length}`).join(", ")}`);
        const lethal = Object.entries(types).find(([t]) => t === "4" || /lethal/i.test(t))?.[1] || [];
        console.log(`  lethal sources: ${lethal.slice(0, 25).join(", ")}${lethal.length > 25 ? " ..." : ""}`);
        if(lethal.length && !lethal.some((n) => ["Bullet", "Ability", "Melee", "Misc", "UnknownAbility"].includes(n)))
            warn(id, "lethal damage has no group names: kinds come from class names (guess)");
        // crowd control (stat_type 6): the names the held column reads (..._Stun, _Root, _Tether, _Sleep)
        const crowd = Object.entries(types).find(([t]) => t === "6" || /crowd/i.test(t))?.[1] || [];
        console.log(`  crowd control sources: ${crowd.join(", ") || "none"}`);
        if(!crowd.length)
            warn(id, "no crowd control in the damage matrix: the held column and the crowd control check stay hidden");
        else if(!crowd.some((n) => /CrowdControl_?(Stun|Root|Tether|Sleep)$/i.test(String(n))))
            warn(id, "crowd control names don't end in Stun, Root, Tether or Sleep: ccKind reads none of them");

    }
    // resist items as the snapshot reads them
    const resist = Object.values(S.assets.items).filter((it) => it.res);
    console.log(`resist items in the snapshot: ${resist.map((it) => `${it.name} ${it.res.join("/")}`).join(", ") || "none (snapshot older than resistOf)"}`);

    // what the analysis makes of it
    const A = analyseMatch(mi, {itemCost, itemTime, badge: matchBadge(mi) || null});
    // (what the page doesn't show has a file of its own there: match/study.js)
    const more = studyOf?.(mi, {itemCost, itemTime, badge: matchBadge(mi) || null});
    A?.players.forEach((P) => Object.assign(P, more?.get(P.slot)));
    if(!A) {

        warn(id, "no analysis");
        continue;

    }
    const T = A.turn;
    // seconds each hero was held (to tune CC_MIN and CC_RATIO), and who the check picks
    if(A.held)
        console.log(`held (s): ${A.players.map((P) => Math.round(P.held?.held || 0)).join(" ")}; crowd control check: ${A.players.flatMap((P) => P.mistakes.filter((m) => m.key === "cc").map((m) => `slot ${P.slot} ${Math.round(m.held)} s vs ${Math.round(m.lobby)} by ${mmss(m.at)}`)).join(", ") || "none"}`);
    console.log(T ? `turning point ${mmss(T.from)}-${mmss(T.to)} (${T.kind}, ${T.sure}, +${Math.round(T.gain)} souls, ${Math.round(T.share * 100)}% of the gain)` : "no turning point");
    console.log(`fights: ${A.fights.length} (${A.fights.filter((f) => f.list.length >= 2).length} with 2+ deaths); won/converted ${A.fightsWon.map((x) => `${x.won}/${x.converted}`).join(" vs ")}`);
    console.log(`ahead for good from ${mmss(A.forGood)}; leads not used ${A.idle.length}; free Mid Boss ${A.freeBoss.length}; stolen Mid Boss ${A.stolen.length}; Rejuvenators not pushed ${A.rejuv.length}; comeback ${A.comeback ? Math.round(A.comeback.down) : "none"}`);
    const picks = A.players.flatMap((P) => (P.picks?.deaths || []).map((d) => d.ally));
    if(A.time)
        console.log(`time from 10:00 (farm / heroes / out / dead): ${A.players.map((P) => P.time ? [P.time.farm, P.time.heroes, P.time.out, P.time.dead].map((x) => Math.round(x * 100)).join("/") : "-").join("  ")}`);
    if(A.paths)
        console.log(`picks: ${picks.length}; closest teammate ${picks.map((x) => x == null ? "?" : Math.round(x) + " m").join(", ")}`);
    // picks (no longer marked as a mistake) on the enemy's half while the team was clearly behind
    if(A.paths)
        console.log(`picks on the enemy's half while behind: ${A.players.flatMap((P) => (P.picks?.deaths || []).filter((d) => d.deep).map((d) => `${mmss(d.t)} ${Math.round(d.deep)} behind`)).join(", ") || "none"}`);
    // heroes away from fights their team lost: how often, how far, doing what (should be a few a game at most)
    if(A.paths) {

        const away = A.players.flatMap((P) => P.awayFrom?.list || []);
        console.log(`away from lost fights (not marked): ${away.length}; ${away.map((x) => `${mmss(x.t)} ${x.own}v${x.foe} ${Math.round(x.far)} m ${x.doing || "?"}${x.came ? " late" : ""}`).join(", ") || "-"}`);
        // heroes in each fight with 2+ deaths (winner first), and fights lost a hero short per team:
        // if most fights read as 6 v 6 or 1 v 1, the 60 m line is off
        console.log(`fight sizes: ${A.fights.filter((f) => f.size && f.list.length >= 2).map((f) => `${mmss(f.start)} ${f.winner == null ? f.size.join("v") + " even" : `${f.size[f.winner]}v${f.size[1 - f.winner]}`}`).join(", ") || "-"}`);
        console.log(`lost a hero short (team0, team1): ${(A.short || []).map((x) => `${x.short.length} of ${x.lost}`).join(", ")}` +
            // the board link marks the short side's heroes that were there: one count per such fight, never 0
            `; heroes marked on the board: ${(A.short || []).flatMap((x) => x.short.map((f) => f.slots.length)).join(" ") || "none"}`);
        // players who left: when the page takes them as gone (path end, or abandon time minus 300 s)
        if(A.left?.length)
            console.log(`left the match: ${A.left.map((x) => `slot ${x.slot} gone ${x.t}s (abandon ${x.abandon}s)`).join(", ")}`);
        // deaths map: both bases found and far apart (else the map isn't turned), most deaths placed, and
        // the share on the enemy's half (lanes meet near the middle, so a third to a half is plausible)
        const M = A.map;
        if(!M)
            warn(id, "no deaths map although the match has paths");
        else {

            const half = [0, 1].map((t) => `${M.deaths.filter((d) => d.team === t && d.enemyHalf).length}/${M.deaths.filter((d) => d.team === t).length}`);
            console.log(`deaths map: ${M.deaths.length} placed, ${M.unplaced} without a spot, aspect ${M.aspect.toFixed(2)}, ${M.cells.length} cells, bases ${M.base ? M.base.map((b) => `${b.x.toFixed(2)},${b.y.toFixed(2)}`).join(" / ") : "not found"}, on the enemy's half ${half.join(", ")}`);
            if(!M.base || Math.abs(M.base[0].y - M.base[1].y) < 0.5 * M.aspect)
                warn(id, "deaths map: the two bases are not at opposite ends; check where heroes stand at 0:00");

        }

    }
    console.log(`killed by (guns/abilities/melee/other/units %, top hero share): ${A.players.map((P) => P.killed ? `${["gun", "ability", "melee", "other", "units"].map((k) => Math.round(P.killed.shares[k] * 100)).join("/")} ${Math.round((P.killed.top?.share || 0) * 100)}%${P.killed.guess ? "?" : ""}` : "-").join("  ")}`);
    // "What killed them" links its top hero to the board at the first death that hero finished
    const tops = A.players.filter((P) => P.killed?.top);
    const linked = tops.filter((P) => {

        const by = A.players.find((x) => x.team !== P.team && x.hero_id === P.killed.top.hero_id)?.slot;
        return by != null && A.map?.deaths?.some((d) => d.slot === P.slot && d.killer === by);

    });
    console.log(`top killer finished one of the deaths (board link): ${linked.length}/${tops.length}`);
    for(const P of A.players) {

        const list = P.mistakes.map((m) => `${m.title}${m.cost ? ` (${Math.round(m.cost)})` : ""} [${m.sure}]`).join("; ");
        console.log(`  team${P.team} ${heroName(P.hero_id).padEnd(14)} ${String(P.deaths).padStart(2)} deaths, ${String(Math.round(P.total)).padStart(6)} souls: ${list || "-"}`);

    }
    // the lead at 9:00 per lane, as a sanity check of valueAt on real samples
    const nine = [0, 1].map((t) => players.filter((p) => (p.team === t || p.team === `Team${t}`)).reduce((n, p) => n + valueAt(p.stats, 540), 0));
    console.log(`team souls at 9:00: ${nine.map(Math.round).join(" vs ")}`);
    // the Souls tab: sample spacing (the stretches are read in straight lines between samples), each
    // stretch's souls a minute per player, and how many buys have a usual time to compare with
    const E = econOf(mi, {itemCost, itemTime, badge: matchBadge(mi) || null, gone: Object.fromEntries((A.left || []).map((x) => [x.slot, x.t]))});
    if(!E)
        warn(id, "souls tab: no numbers");
    else {

        const gaps = players.flatMap((p) => (p.stats || []).map((x, i, a) => (i ? x.time_stamp_s - a[i - 1].time_stamp_s : null)).filter((g) => g != null));
        const buys = E.players.flatMap((P) => P.items);
        console.log(`souls tab: samples every ${Math.min(...gaps)}-${Math.max(...gaps)} s; ${E.stretches.map((x, i) => `${x.label} ${E.players.map((P) => P.rates[i] == null ? "-" : Math.round(P.rates[i])).join("/")}`).join("; ")}; ` +
            `buys with a usual time ${buys.filter((x) => x.usual).length}/${buys.length}, early ${buys.filter((x) => x.early).length}, late ${buys.filter((x) => x.late).length}`);
        // how far the last sample is from the end, and from the final net worth that closes each line
        const tail = players.map((p) => { const st = (p.stats || []).slice().sort((a, b) => a.time_stamp_s - b.time_stamp_s).pop(); return st ? [E.dur - st.time_stamp_s, (p.net_worth || 0) - (st.net_worth || 0)] : null; }).filter(Boolean);
        console.log(`souls tab: last sample before the end by ${Math.min(...tail.map((x) => x[0]))}-${Math.max(...tail.map((x) => x[0]))} s, final net worth above it by ${Math.min(...tail.map((x) => x[1]))}-${Math.max(...tail.map((x) => x[1]))}`);
        if(tail.some((x) => x[1] < -500))
            warn(id, "souls tab: a final net worth is well below the last sample (the line's closing point would drop)");

    }

    // the lanes card: each lane's lead and tier 3 race, each hero's numbers at 9:00
    const lanes = lanesOf(mi, {itemCost, itemTime, badge: matchBadge(mi) || null});
    if(lanes.length !== 3)
        warn(id, `lanes: ${lanes.length} lanes with both sides (expected 3)`);
    if(!players.every((p) => (p.stats || []).some((x) => x.time_stamp_s === 540)))
        console.log("lanes: not every player has a sample at exactly 9:00 (values read between samples)");
    if(!players.some((p) => (p.stats || []).some((x) => x.possible_creeps != null)))
        warn(id, "lanes: no possible_creeps in the samples (last hits shown without a share)");
    for(const x of lanes)
        console.log(`lane ${x.lane}: lead ${x.lead} (${x.souls.join(" vs ")}), tier 3 race ${x.race ? (x.race.team == null ? "tie" : `team ${x.race.team} by ${mmss(x.race.by)}`) : "none"}; ` +
            x.heroes.map((H) => `${heroName(H.hero_id)} t${H.team} ${H.souls} ${H.lh}/${H.possible ?? "?"} d${H.denies} x${H.deaths} ${H.big ? `${mmss(H.big.t)}${H.big.off != null ? `(${H.big.off > 0 ? "+" : ""}${H.big.off})` : ""}${H.first ? "*" : ""}` : "-"}`).join(", "));

    // Valve's MVP picks and accolades: three picks, accolade ids all known, tiers -1 to 2
    const mvps = players.map(mvpOf).filter(Boolean).sort();
    if(mvps.join() !== "1,2,3")
        warn(id, `mvp: picks ${mvps.join() || "none"} (expected 1, 2, 3)`);
    const accs = players.flatMap((p) => p.accolades || []);
    const unknown = [...new Set(accs.filter((a) => !ACCOLADES[a.accolade_id]).map((a) => a.accolade_id))];
    if(unknown.length)
        warn(id, `accolades: unknown ids ${unknown.join(", ")}`);
    if(accs.some((a) => a.accolade_threshold_achieved < -1 || a.accolade_threshold_achieved > 2))
        warn(id, "accolades: a tier outside -1 to 2");
    for(const p of players)
        console.log(`awards ${heroName(p.hero_id)} t${p.team}${mvpOf(p) ? ` mvp${mvpOf(p)}` : ""}: ${awardsOf(p).map((a) => `${a.name} ${a.value} (${a.tier})`).join(", ") || "none"}`);

}

console.log(problems.length ? `\n${problems.length} problems:\n  ${problems.join("\n  ")}` : "\nall fields as expected");
process.exitCode = problems.length ? 1 : 0;
