// The office's match analysis (deadlock/next/match/) against today's (deadlock/analysis.js) on whole
// real matches: every field of every answer must be the same, for the same input the pages give (the
// match's rank, item costs, typical players, who left when). Also that every export of analysis.js has a
// counterpart, that broken or thin matches read the same, and that a match's file from what the browser keeps
// of it (matches.js) says what the whole answers say.
//
//   node dev/deadlock/analysis.mjs                    # the study sets of the shared folder, else skipped with a note
//   node dev/deadlock/analysis.mjs <folder> [...]     # these sets (samples/, snapshot.json, metrics-<group>.json)
//
// Folders are read side by side, one process each. Copy them off a slow disk first.

import assert from "node:assert";
import {fork} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";
import {gunzipSync} from "node:zlib";

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, "../..");
const load = (f) => import(pathToFileURL(path.join(site, "deadlock", f)));
const SETS = "/mnt/project-files/deadlock-auto";

const old = await load("analysis.js");
const {itemTimeAt, RANK_GROUPS} = await load("core.js");
const {distsByHero} = await load("playerstats.js");
const files = fs.readdirSync(path.join(site, "deadlock/next/match")).filter((f) => f.endsWith(".js"));
const neu = Object.assign({}, ...await Promise.all(files.map((f) => load(`next/match/${f}`))));

const [{trimMatch}, {matchFile, sheetsOf}, {matchPaper}, {makeLookups}, {pack, unpack}, {sheets: papers}] = await Promise.all(["data/matches", "data/matchfile", "papers/match/case", "data/lookups", "data/v2", "papers/match/sheets/all"].map((f) => load(`next/${f}.js`)));

// what today's analysis also hands out for the study script alone: studyOf's in the new code
const STUDY = ["picks", "fightsLost", "awayFrom", "objLow", "falls", "late", "lateRate"];

const tally = {matches: 0, findings: {}, values: 0, failed: []};
const count = (k, n = 1) => (tally.findings[k] = (tally.findings[k] || 0) + n);


// the leaves of an answer: how much was compared
const leaves = (x) => (x && typeof x === "object" ? (x instanceof Map ? [...x.values()] : Object.values(x)).reduce((n, v) => n + leaves(v), 0) : 1);


function same(was, now, where) {

    try {

        assert.deepStrictEqual(now, was);
        tally.values += leaves(was);
        return true;

    }
    catch(e) {

        tally.failed.push(`${where}: ${e.message.split("\n").slice(0, 14).join("\n    ")}`);
        return false;

    }

}


// today's answer without the study's cases and the helper function it hangs on each fight
function page(A) {

    A?.fights.forEach((f) => delete f.near);
    return A && {...A, players: A.players.map((P) => Object.fromEntries(Object.entries(P).filter(([k]) => !STUDY.includes(k))))};

}


// every question of the match page and the match report, asked of both codes. Only the study matches
// themselves count as matches and findings (counted), not their variants.
function compare(mi, opts, where, counted = false) {

    const badge = old.matchBadge(mi);
    same(badge, neu.matchBadge(mi), `${where} badge`);
    const A = old.analyseMatch(mi, {...opts, badge: badge || null}), B = neu.analyseMatch(mi, {...opts, badge: badge || null});
    const was = page(A);
    for(const k of new Set([...Object.keys(was || {}), ...Object.keys(B || {})]))
        if(k !== "players")
            same(was?.[k], B?.[k], `${where} ${k}`);
    same(was?.players, B?.players, `${where} players`);
    const S = neu.studyOf(mi, opts);
    for(const P of A?.players || [])
        same(Object.fromEntries(STUDY.map((k) => [k, P[k]])), S.get(P.slot), `${where} study cases of slot ${P.slot}`);
    const gone = Object.fromEntries((A?.left || []).map((x) => [x.slot, x.t]));
    // once as the match page asks (no usual times), once with them
    for(const o of [{itemCost: opts.itemCost, gone}, {...opts, badge, gone}]) {

        same(old.econOf(mi, o), neu.econOf(mi, o), `${where} souls`);
        same(old.lanesOf(mi, o), neu.lanesOf(mi, o), `${where} lanes`);

    }
    for(const p of mi.players || [])
        same([old.awardsOf(p), old.mvpOf(p)], [neu.awardsOf(p), neu.mvpOf(p)], `${where} awards`);
    // positions as the board asks for them, with and without the deaths to line them up
    const players = (mi.players || []).map((p) => ({player_slot: p.player_slot, deaths: (p.death_details || []).map((d) => ({t: d.game_time_s || 0}))}));
    for(const list of [players, []]) {

        const a = old.pathsOf(mi.match_paths, list), b = neu.pathsOf(mi.match_paths, list);
        same(!!a, !!b, `${where} paths`);
        const seen = (at) => at && players.map((p) => Array.from({length: 60}, (_, i) => at(p.player_slot, i * (mi.duration_s || 0) / 59)));
        same(seen(a), seen(b), `${where} positions`);

    }
    if(!A || !counted)
        return;
    tally.matches++;
    for(const P of A.players) {

        P.mistakes.forEach((m) => count(m.key));
        STUDY.forEach((k) => P[k] && count("study cases"));
        count("death kinds and holds", (P.killed ? 1 : 0) + (P.held ? 1 : 0));

    }
    count("fights", A.fights.length);
    count("turning points", A.turn ? 1 : 0);
    count("leads not used", A.idle.length);
    count("Mid Boss let go or wasted", A.freeBoss.length + A.rejuv.length);
    count("fights lost short", A.short ? A.short[0].short.length + A.short[1].short.length : 0);
    count("placed deaths", A.map?.deaths.length || 0);

}


// A match's file from what the browser keeps of the match, and from the hourly job's typical players, against
// the file from the API's whole answers: the same findings, the same words on every sheet
function kept(mi, S, look, whole, small) {

    const id = mi.match_id, mine = trimMatch(mi), F = matchFile(id, mi, {S, dists: whole}), G = matchFile(id, mine, {S, dists: whole}), where = `${id} as kept`;
    same(F, G, where);
    const [a, b] = [mi, mine].map((x) => JSON.stringify(x).length);
    count("KB of a whole match", Math.round(a / 1024));
    count("KB kept", Math.round(b / 1024));
    if(!small)
        return;
    const H = matchFile(id, mine, {S, dists: small});
    same(F.A?.players.map((P) => P.mistakes.map((m) => m.key + m.sure)), H.A?.players.map((P) => P.mistakes.map((m) => m.key + m.sure)), `${where}, small typical players: the mistakes`);
    for(const {k} of sheetsOf(F).filter((x) => x.k !== "board"))
        same(...[F, H].map((x) => matchPaper(x, {H: look.hero, I: look.item}, {tab: k, papers, addressOf: () => "#"})), `${where}, small typical players: the ${k} sheet`);
    count("sheets typed from what is kept", sheetsOf(F).length - 1);

}


// one study set: every match as the match page reads it, then the lobbies as the player page does
function runSet(dir) {

    const json = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    const S = json("snapshot.json"), typical = {}, raw = {};
    for(const g of RANK_GROUPS)
        if(fs.existsSync(path.join(dir, `metrics-${g.key}.json`)))
            typical[g.key] = distsByHero(raw[g.key] = json(`metrics-${g.key}.json`));
    // the same typical players as the small files hold them
    const files = pack(S, {typical: raw}), look = makeLookups(S);
    const small = unpack(Object.fromEntries(Object.entries(files).filter(([name]) => name === "boot" || name.startsWith("typical/")))).typical;
    const itemCost = (item) => S.assets.items[item]?.cost ?? null, itemTime = (hero, item, badge) => itemTimeAt(S.general, hero, item, badge);
    const all = [];
    for(const {file} of json("samples/index.json").matches) {

        const meta = JSON.parse(gunzipSync(fs.readFileSync(path.join(dir, "samples", file))).toString("utf8")), mi = meta.match_info || meta;
        const badge = old.matchBadge(mi), group = RANK_GROUPS.find((g) => g.key !== "all" && badge >= g.min && badge <= g.max);
        const opts = {itemCost, itemTime, dists: typical[group?.key] || null};
        if(!opts.dists)
            count("matches without typical players");
        compare(mi, opts, file, true);
        kept(mi, S, look, opts.dists, small[group?.key]);
        all.push({mi, badge, opts});

    }
    // the variants a few matches are enough for: no typical players, street brawl, an early unspent rule,
    // no recorded deaths, no paths, someone who left
    for(const {mi, opts} of all.slice(0, 12)) {

        const id = `variant of ${mi.match_id}`;
        compare(mi, {...opts, dists: null}, `${id}, no typical players:`);
        compare(mi, {...opts, brawl: true}, `${id}, brawl:`);
        compare(mi, {...opts, unspentFrom: 0}, `${id}, unspent from 0:00:`);
        compare({...mi, players: mi.players.map((p) => ({...p, death_details: []}))}, opts, `${id}, no deaths recorded:`);
        compare({...mi, match_paths: null, damage_matrix: null}, opts, `${id}, no paths:`);
        compare({...mi, players: mi.players.map((p, i) => (i % 5 ? p : {...p, abandon_match_time_s: 900 + 60 * i}))}, opts, `${id}, leavers:`);
        count("variants", 6);

    }
    // the player page's reading of many games: each set's lobbies through the eyes of three players
    const stats = (p) => p.stats.map(({time_stamp_s, net_worth, deaths, creep_kills, denies}) => ({time_stamp_s, net_worth, deaths, creep_kills, denies}));
    for(const seat of [0, 5, 11]) {

        const rows = [], lobbies = {};
        for(const {mi, badge} of all) {

            const lobby = mi.players.map((p, i) => ({...p, stats: stats(p), account_id: i === seat ? 7 : 1000 + i, match_id: mi.match_id}));
            lobbies[mi.match_id] = lobby;
            rows.push({...lobby[seat], duration_s: mi.duration_s, start_time: mi.start_time, upgrades: mi.players[seat].items, won: lobby[seat].team === mi.winning_team, average_badge: badge || null});

        }
        const opts = {itemCost, itemTime, brawlOf: (r) => r.match_id % 9 === 0, distsOf: (brawl) => (brawl ? null : typical.high || null)};
        const a = old.recurring(rows, lobbies, 7, opts);
        same(a, neu.recurring(rows, lobbies, 7, opts), `recurring, seat ${seat}`);
        count("games in recurring", a.games);
        // with what fell in each game, as the player's file asks for it: who was dead as an objective fell is found as in the whole match
        const fell = Object.fromEntries(all.map(({mi}) => [mi.match_id, {objectives: mi.objectives, mid_boss: mi.mid_boss}]));
        const dead = (list) => list.some((m) => m.key === "dead-objective"), whole = all.filter(({mi, opts}) => dead(neu.analyseMatch(mi, {...opts, brawl: false})?.players[seat]?.mistakes || [])).length;
        const found = neu.recurring(rows, lobbies, 7, {...opts, brawlOf: () => false, fell}).list.find((k) => k.key === "dead-objective")?.games || 0;
        if(Math.abs(found - whole) > Math.max(1, whole * 0.05))
            tally.failed.push(`recurring, seat ${seat}: dead as an objective fell in ${found} games, ${whole} in the whole matches`);
        count("games dead as an objective fell", found);

    }

}


// every export the pages use is there; a constant has the same value, a small function the same answers
function exportsMatch() {

    for(const [k, v] of Object.entries(old)) {

        if(!(k in neu))
            tally.failed.push(`export ${k} has no counterpart`);
        else if(typeof v !== "function")
            same(v, neu[k], `export ${k}`);

    }
    for(let t = 0; t < 4000; t += 7)
        same(old.respawnAt(t), neu.respawnAt(t), `respawnAt(${t})`);
    for(const id of [...Array(18).keys(), null, "k_eTier1_Lane1", "Tier2Lane3", "BarrackBoss", "Titan", "TitanShieldGenerator1", "Core", "what"])
        same(old.objectiveName(id), neu.objectiveName(id), `objectiveName(${id})`);
    for(const [t, usual, share] of [[600, null], [600, 0], [600, 900], [600, 620], [600, 400], [600, 400, 0.1], [600, 400, 0.5], [600, 400, 0.9], [600, null, 0.1]])
        same(old.timing(t, usual, share), neu.timing(t, usual, share), `timing(${t}, ${usual}, ${share})`);
    for(const mi of [{}, {players: []}, {players: [{stats: []}]}, {players: [{player_slot: 1, team: 0, stats: [{time_stamp_s: 60, net_worth: 500}]}, {player_slot: 2, team: 1, stats: [{time_stamp_s: 60, net_worth: 400}]}]}])
        compare(mi, {itemCost: () => null}, `thin match ${JSON.stringify(mi).slice(0, 40)}`);

}


if(process.send) {

    runSet(process.argv[2]);
    process.send(tally, () => process.exit(0));

}
else {

    exportsMatch();
    let folders = process.argv.slice(2);
    if(!folders.length && fs.existsSync(SETS))
        folders = fs.readdirSync(SETS).filter((f) => f.startsWith("study-")).map((f) => path.join(SETS, f));
    const sets = await Promise.all(folders.map((dir) => new Promise((done) => {

        let got = null;
        const child = fork(fileURLToPath(import.meta.url), [dir]);
        child.on("message", (m) => (got = m));
        child.on("exit", (code) => done(got || {matches: 0, findings: {}, values: 0, failed: [`${dir}: the comparison stopped (exit ${code})`]}));

    })));
    const total = [tally, ...sets].reduce((a, b) => ({
        matches: a.matches + b.matches, values: a.values + b.values, failed: [...a.failed, ...b.failed],
        findings: Object.fromEntries([...new Set([...Object.keys(a.findings), ...Object.keys(b.findings)])].map((k) => [k, (a.findings[k] || 0) + (b.findings[k] || 0)])),
    }));
    total.failed.slice(0, 12).forEach((f) => console.error("FAIL:", f));
    if(!folders.length)
        console.log("no study sets here: only the exports and thin matches were compared (pass a folder, see dev/readme.md)");
    console.log(`${total.matches} matches in ${folders.length} sets, ${total.values} values compared; ${Object.keys(old).length} exports`);
    console.log(Object.entries(total.findings).map(([k, n]) => `${k} ${n}`).join(", "));
    console.log(total.failed.length ? `\n${total.failed.length} differences` : "\nold and new find the same");
    process.exit(total.failed.length ? 1 : 0);

}
