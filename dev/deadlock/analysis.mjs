// The page's match analysis (deadlock/next/match/) on whole real matches against what was recorded of it (was/study.json) while the flat
// site's analysis still stood beside it and found the same in every field: each question's answer for each match of the study sets, for a
// few changed matches (no paths, leavers, ...) and for a player's many games. Also that a match's file from what the browser keeps of it
// (matches.js) says what the whole answers say.
//
//   node dev/deadlock/analysis.mjs                    # the study sets of the shared folder, else skipped with a note
//   node dev/deadlock/analysis.mjs <folder> [...]     # these sets (samples/, snapshot.json, metrics-<group>.json)
//   RECORD=1 node dev/deadlock/analysis.mjs           # a rule was changed on purpose: what it finds now is the recording. Say in the commit why
//
// Folders are read side by side, one process each. Copy them off a slow disk first.

import assert from "node:assert";
import {fork} from "node:child_process";
import {createHash} from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {gunzipSync} from "node:zlib";
import {code, load} from "./code.mjs";

const SETS = "/mnt/project-files/deadlock-auto", FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "was/study.json");
// {set: {match or case: a hash for each of QUESTIONS}}; `was`: this process's set
const recorded = JSON.parse(fs.readFileSync(FILE, "utf8")), QUESTIONS = ["findings", "players", "study cases", "souls", "lanes", "awards", "positions"];
let was = recorded.small;

const {itemTimeAt, RANK_GROUPS} = await load("core.js"), {distsByHero, analyseMatch, studyOf} = {...code, ...await load("next/match/analyse.js")};
const [{trimMatch}, {matchFile, sheetsOf}, {matchPaper}, {makeLookups}, {pack, unpack}, {sheets: papers}] = await Promise.all(["data/matches", "data/matchfile", "papers/match/case", "data/lookups", "data/v2", "papers/match/sheets/all"].map((f) => load(`next/${f}.js`)));

const tally = {matches: 0, findings: {}, values: 0, failed: [], now: {}};
const count = (k, n = 1) => (tally.findings[k] = (tally.findings[k] || 0) + n);


// a value as text whatever the order of its keys, its numbers to nine places: the last bits of a sum may differ from one Node to the next
function plain(x) {

    if(typeof x === "number")
        return Number.isInteger(x) ? String(x) : String(Number(x.toPrecision(9)));
    if(x instanceof Map)
        return plain(Object.fromEntries(x));
    if(Array.isArray(x))
        return `[${x.map(plain).join()}]`;
    if(x && typeof x === "object")
        return `{${Object.keys(x).sort().filter((k) => x[k] !== undefined && typeof x[k] !== "function").map((k) => `${k}:${plain(x[k])}`).join()}}`;
    return JSON.stringify(x) ?? "null";

}


// the answers to a case's questions are those recorded
function held(name, answers) {

    const now = answers.map((x) => createHash("sha256").update(plain(x)).digest("hex").slice(0, 6)).join(" ");
    tally.now[name] = now;
    tally.values += answers.length;
    if(process.env.RECORD || was?.[name] === now)
        return;
    const then = (was?.[name] || "").split(" ");
    tally.failed.push(was?.[name] ? `${name}: another answer to ${now.split(" ").map((x, i) => x !== then[i] && (answers.length > 1 ? QUESTIONS[i] : "it")).filter(Boolean).join(", ")}` : `${name}: nothing is recorded`);

}


function same(now, want, where) {

    try {

        assert.deepStrictEqual(now, want);
        tally.values++;

    }
    catch(e) {

        tally.failed.push(`${where}: ${e.message.split("\n").slice(0, 14).join("\n    ")}`);

    }

}


// every question of the match page and the match report. Only the study matches themselves count as matches and findings (counted), not
// their variants.
function questions(mi, opts, counted = false) {

    const badge = code.matchBadge(mi), A = analyseMatch(mi, {...opts, badge: badge || null}), S = studyOf(mi, opts);
    const gone = Object.fromEntries((A?.left || []).map((x) => [x.slot, x.t])), {players = null, ...rest} = A || {};
    // once as the match page asks (no usual times), once with them
    const asks = [{itemCost: opts.itemCost, gone}, {...opts, badge, gone}];
    // positions as the board asks for them, with and without the deaths to line them up
    const who = (mi.players || []).map((p) => ({player_slot: p.player_slot, deaths: (p.death_details || []).map((d) => ({t: d.game_time_s || 0}))}));
    const seen = (at) => (at ? who.map((p) => Array.from({length: 60}, (_, i) => at(p.player_slot, i * (mi.duration_s || 0) / 59))) : null);
    if(A && counted) {

        tally.matches++;
        for(const P of A.players) {

            P.mistakes.forEach((m) => count(m.key));
            Object.values(S.get(P.slot)).forEach((x) => x && count("study cases"));
            count("death kinds and holds", (P.killed ? 1 : 0) + (P.held ? 1 : 0));

        }
        count("fights", A.fights.length);
        count("turning points", A.turn ? 1 : 0);
        count("leads not used", A.idle.length);
        count("Mid Boss let go or wasted", A.freeBoss.length + A.rejuv.length);
        count("fights lost short", A.short ? A.short[0].short.length + A.short[1].short.length : 0);
        count("placed deaths", A.map?.deaths.length || 0);

    }
    return [{badge, ...rest}, players, players && players.map((P) => S.get(P.slot)), asks.map((o) => code.econOf(mi, o)), asks.map((o) => code.lanesOf(mi, o)),
        (mi.players || []).map((p) => [code.awardsOf(p), code.mvpOf(p)]), [who, []].map((list) => seen(code.pathsOf(mi.match_paths, list)))];

}


// A match's file from what the browser keeps of the match, and from the hourly job's typical players, against
// the file from the API's whole answers: the same findings, the same words on every sheet
function kept(mi, S, look, whole, small) {

    const id = mi.match_id, mine = trimMatch(mi), F = matchFile(id, mi, {S, dists: whole}), G = matchFile(id, mine, {S, dists: whole}), where = `${id} as kept`;
    same(G, F, where);
    const [a, b] = [mi, mine].map((x) => JSON.stringify(x).length);
    count("KB of a whole match", Math.round(a / 1024));
    count("KB kept", Math.round(b / 1024));
    if(!small)
        return;
    const H = matchFile(id, mine, {S, dists: small});
    same(...[H, F].map((X) => X.A?.players.map((P) => P.mistakes.map((m) => m.key + m.sure))), `${where}, small typical players: the mistakes`);
    for(const {k} of sheetsOf(F).filter((x) => x.k !== "board"))
        same(...[H, F].map((x) => matchPaper(x, {H: look.hero, I: look.item}, {tab: k, papers, addressOf: () => "#"})), `${where}, small typical players: the ${k} sheet`);
    count("sheets typed from what is kept", sheetsOf(F).length - 1);

}


// one study set: every match as the match page reads it, then the lobbies as the player page does
function runSet(dir) {

    was = recorded[path.basename(dir)];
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
        const badge = code.matchBadge(mi), group = RANK_GROUPS.find((g) => g.key !== "all" && badge >= g.min && badge <= g.max);
        const opts = {itemCost, itemTime, dists: typical[group?.key] || null};
        if(!opts.dists)
            count("matches without typical players");
        held(String(mi.match_id), questions(mi, opts, true));
        kept(mi, S, look, opts.dists, small[group?.key]);
        all.push({mi, badge, opts});

    }
    // the variants a few matches are enough for: no typical players, street brawl, an early unspent rule,
    // no recorded deaths, no paths, someone who left
    for(const {mi, opts} of all.slice(0, 12)) {

        const id = mi.match_id, variant = (what, m, o = opts) => held(`${id}, ${what}`, questions(m, o));
        variant("no typical players", mi, {...opts, dists: null});
        variant("brawl", mi, {...opts, brawl: true});
        variant("unspent from 0:00", mi, {...opts, unspentFrom: 0});
        variant("no deaths recorded", {...mi, players: mi.players.map((p) => ({...p, death_details: []}))});
        variant("no paths", {...mi, match_paths: null, damage_matrix: null});
        variant("leavers", {...mi, players: mi.players.map((p, i) => (i % 5 ? p : {...p, abandon_match_time_s: 900 + 60 * i}))});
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
        const a = code.recurring(rows, lobbies, 7, opts);
        held(`recurring, seat ${seat}`, [a]);
        count("games in recurring", a.games);
        // with what fell in each game, as the player's file asks for it: who was dead as an objective fell is found as in the whole match
        const fell = Object.fromEntries(all.map(({mi}) => [mi.match_id, {objectives: mi.objectives, mid_boss: mi.mid_boss}]));
        const dead = (list) => list.some((m) => m.key === "dead-objective"), whole = all.filter(({mi, opts}) => dead(code.analyseMatch(mi, {...opts, brawl: false})?.players[seat]?.mistakes || [])).length;
        const found = code.recurring(rows, lobbies, 7, {...opts, brawlOf: () => false, fell}).list.find((k) => k.key === "dead-objective")?.games || 0;
        if(Math.abs(found - whole) > Math.max(1, whole * 0.05))
            tally.failed.push(`recurring, seat ${seat}: dead as an objective fell in ${found} games, ${whole} in the whole matches`);
        count("games dead as an objective fell", found);

    }

}


// the small functions over their range, and matches with almost nothing in them
function small() {

    held("respawn times", [Array.from({length: 572}, (_, i) => code.respawnAt(i * 7))]);
    held("objectives' names", [[...Array(18).keys(), null, "k_eTier1_Lane1", "Tier2Lane3", "BarrackBoss", "Titan", "TitanShieldGenerator1", "Core", "what"].map((id) => code.objectiveName(id))]);
    held("timing", [[[600, null], [600, 0], [600, 900], [600, 620], [600, 400], [600, 400, 0.1], [600, 400, 0.5], [600, 400, 0.9], [600, null, 0.1]].map(([t, usual, share]) => code.timing(t, usual, share))]);
    for(const [what, mi] of Object.entries({"no players": {}, "an empty list": {players: []}, "a player without a slot": {players: [{stats: []}]},
        "two players, one minute": {players: [{player_slot: 1, team: 0, stats: [{time_stamp_s: 60, net_worth: 500}]}, {player_slot: 2, team: 1, stats: [{time_stamp_s: 60, net_worth: 400}]}]}}))
        held(`thin: ${what}`, questions(mi, {itemCost: () => null}));

}


if(process.send) {

    runSet(process.argv[2]);
    process.send(tally, () => process.exit(0));

}
else {

    small();
    let folders = process.argv.slice(2);
    if(!folders.length && fs.existsSync(SETS))
        folders = fs.readdirSync(SETS).filter((f) => f.startsWith("study-")).map((f) => path.join(SETS, f));
    const sets = await Promise.all(folders.map((dir) => new Promise((done) => {

        let got = null;
        const child = fork(fileURLToPath(import.meta.url), [dir]);
        child.on("message", (m) => (got = m));
        child.on("exit", (code) => done(got || {matches: 0, findings: {}, values: 0, now: {}, failed: [`${dir}: the check stopped (exit ${code})`]}));

    })));
    const total = [tally, ...sets].reduce((a, b) => ({
        matches: a.matches + b.matches, values: a.values + b.values, failed: [...a.failed, ...b.failed],
        findings: Object.fromEntries([...new Set([...Object.keys(a.findings), ...Object.keys(b.findings)])].map((k) => [k, (a.findings[k] || 0) + (b.findings[k] || 0)])),
    }));
    total.failed.slice(0, 12).forEach((f) => console.error("FAIL:", f));
    if(!folders.length)
        console.log("no study sets here: only the small functions and thin matches were checked (pass a folder, see dev/readme.md)");
    if(process.env.RECORD)
        fs.writeFileSync(FILE, JSON.stringify({...recorded, small: tally.now, ...Object.fromEntries(folders.map((dir, i) => [path.basename(dir), sets[i].now]))}, null, 1) + "\n");
    console.log(`${total.matches} matches in ${folders.length} sets, ${total.values} answers held against the recording`);
    console.log(Object.entries(total.findings).map(([k, n]) => `${k} ${n}`).join(", "));
    console.log(total.failed.length ? `\n${total.failed.length} differences` : "\neverything found as it was");
    process.exit(total.failed.length ? 1 : 0);

}
