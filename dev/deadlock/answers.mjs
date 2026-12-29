// The answers the hourly job asks in advance (deadlock/answers.js) against what the page works out today
// from the live API, on the fake API or on recorded real answers:
//   - every ladder, typical player, skill order, winning build, patch note and patch line in the small files is
//     the one the page's own calls give,
//   - a second run asks for no build it already has, and for other heroes' skill orders; all are in after three,
//   - every part that fails, comes back empty or far too small leaves its file as it was, and only that one,
//   - a slow API holds up only what is slow, and a job that gets no answer at all still ends in time.
//
//   node dev/deadlock/answers.mjs                       on made-up numbers (the fake API)
//   REAL=1 node dev/deadlock/answers.mjs [folder]       on real answers, recorded once (tape.mjs); folder: the
//       last run's files (git archive origin/deadlock-data | tar -x -C folder). Also: calls, seconds, sizes.
//       The first time runs until everything is recorded, minutes when the API is slow. After that every answer
//       takes as long as the real one did in the runs that are timed; JOB=<compile.mjs> times another version

import {spawn} from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import {isDeepStrictEqual} from "node:util";
import {fileURLToPath, pathToFileURL} from "node:url";
import {gzipSync} from "node:zlib";

const here = path.dirname(fileURLToPath(import.meta.url)), site = path.resolve(here, "../..");
const load = (file) => import(pathToFileURL(path.join(site, "deadlock", file)));
const v2 = await load("next/data/v2.js"), disk = await load("files.js"), job = await load("answers.js"), {RANK_GROUPS} = await load("core.js");
const D = {client: await load("next/data/client.js"), cache: await load("next/data/cache.js"), look: await load("next/data/lookups.js"), hero: await load("next/data/herofile.js"), builds: await load("next/data/builds.js"),
    against: await load("next/data/heroagainst.js"), wanted: await load("next/data/wanted.js"), patches: await load("next/data/patches.js"), scores: await load("next/data/scores.js"), pro: await load("next/data/pro.js")};
const REAL = !!process.env.REAL, temp = fs.mkdtempSync(path.join(os.tmpdir(), "deadlock-answers-"));
const {recording, API, count} = REAL ? await import("./tape.mjs") : {};
let failed = 0, passed = 0;
const expect = (ok, msg) => (ok ? passed++ : (failed++, console.error("FAIL:", msg)));
const same = (a, b, msg) => expect(isDeepStrictEqual(a, b), isDeepStrictEqual(a, b) || `${msg}: ${JSON.stringify(a)?.slice(0, 300)}, not ${JSON.stringify(b)?.slice(0, 300)}`);
// who the job knows by name
const people = JSON.parse(fs.readFileSync(new URL("../../deadlock/dlns-players.json", import.meta.url), "utf8")).players;
const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));


// ------------------------------------------------------------ the API: fake or recorded, with faults on demand

const port = 9190 + Math.floor(Math.random() * 100), base = `http://127.0.0.1:${port}`;
const mock = REAL ? null : spawn(process.execPath, [path.join(here, "mock-api.mjs"), String(port + 100)], {stdio: "ignore"});
const calls = [], kept = new Map();
let timed = false;        // answers take as long as the real ones did
let fault = () => null;   // (call) -> null, a status, an answer to give instead, or "hang"
const server = http.createServer(async (req, res) => {

    let body = "";
    for await(const part of req)
        body += part;
    const call = {url: req.url, body, text: decodeURIComponent(req.url) + body}, wrong = fault(call);
    calls.push(call);
    if(wrong === "hang")
        return;
    res.setHeader("content-type", "application/json");
    if(typeof wrong === "number")
        return res.writeHead(wrong).end("{}");
    if(wrong)
        return res.end(JSON.stringify(wrong));
    if(REAL) {

        const got = await recording(API + req.url, req.method, body).catch((e) => ({status: 502, data: Buffer.from(String(e))}));
        if(timed)
            await new Promise((r) => setTimeout(r, got.ms));
        return res.writeHead(got.status).end(got.data);

    }
    // the fake API rolls new numbers for every call: its first answer to each question is kept
    const key = req.url.replace(/min_unix_timestamp=\d+/, "") + body;
    if(!kept.has(key))
        kept.set(key, fetch(`http://127.0.0.1:${port + 100}${req.url}`, {method: req.method, body: body || undefined}).then((r) => r.text()));
    res.end(await kept.get(key));

}).listen(port);
await new Promise((r) => setTimeout(r, 1200));

const env = {...process.env, DEADLOCK_API: base, DEADLOCK_WIKI: "off", PRO_DAYS: REAL ? "90" : "60", BACKFILL_DAYS: "60", NODE_USE_ENV_PROXY: "", NO_PROXY: "127.0.0.1", no_proxy: "127.0.0.1"};
const out = path.join(temp, "job");
function compile(script = path.join(site, "deadlock/compile.mjs")) {

    calls.length = 0;
    const from = Date.now();
    return new Promise((done) => {

        const p = spawn(process.execPath, [script, "--out", out], {env});
        let said = "";
        p.stdout.on("data", (x) => (said += x));
        p.stderr.on("data", (x) => (said += x));
        p.on("close", (status) => done({status, said, s: (Date.now() - from) / 1000, calls: calls.slice()}));

    });

}
const index = (dir = out) => read(path.join(dir, "v2/index.json"));
const open = (dir, ...names) => {

    const I = index(dir);
    return v2.unpack(Object.fromEntries(["boot", ...names].map((n) => [n, read(path.join(dir, "v2", v2.pathOf(n, v2.hashIn(I, n))))])), I.t);

};
const buildsAsked = (list) => list.flatMap((c) => [...c.body.matchAll(/build_id: (\d+)/g)].map((m) => Number(m[1])));
const skillsAsked = (list) => list.filter((c) => c.url.includes("ability-order")).map((c) => Number(new URL(c.url, base).searchParams.get("hero_id")));


// ------------------------------------------------------------ the files against the page's own calls

async function likeThePage(S) {

    const api = D.client.makeClient({base, tries: 0}), cache = D.cache.makeCache(), look = D.look.makeLookups(S), ctx = {S, api, live: cache.live};
    const raw = await api.get(D.patches.FEED), pile = D.patches.patchPile(raw), long = pile.filter((p) => p.lines.length > D.patches.LONG);
    // (the long one has its lines in a file of its own)
    same(open(out, "patches").patches.map((p, i) => p.lines || (pile[i] === long[0] ? "apart" : "lost")), pile.map((p) => (p === long[0] ? "apart" : p.lines)), "which patch notes are apart");
    same(open(out, "patches", `patch/${long[0].t}`).patches, pile, "the patch notes");
    for(const {k} of D.wanted.REGIONS) {

        const state = {region: k, hero: null, page: 1}, got = {rows: open(out, `ladder/${k}`).ladders[k], hero: null};
        same(D.wanted.wantedWall(S, got, state), D.wanted.wantedWall(S, await D.wanted.ladder(ctx, look, state), state), `the ladder of ${k}`);
        same(got.rows.length, (await D.wanted.ladder(ctx, look, state)).entries.length, `the names of ${k}`);

    }

    // typical players: the score of a game is the same to a tenth of a point
    let most = 0;
    for(const key of ["brawl", ...RANK_GROUPS.map((g) => g.key)]) {

        const g = RANK_GROUPS.find((x) => x.key === key && key !== "all");
        const want = D.scores.distsByHero(await api.get("/v1/analytics/player-stats/metrics", {bucket: "hero", game_mode: key === "brawl" ? "street_brawl" : "normal", match_mode: "ranked,unranked", min_average_badge: g?.min, max_average_badge: g?.max}));
        const got = open(out, `typical/${key}`).typical[key];
        same(Object.keys(got), Object.keys(want), `typical ${key}: the heroes`);
        same(open(out, `typical/${key}`).pro.names, Object.fromEntries(people.map((p) => [p.account_id, p.name])), `typical ${key}: the names of the Night Shift`);
        for(const [id, d] of Object.entries(want))
            for(const {metric} of D.scores.METRICS)
                for(const at of [2, 30, 50, 80, 97]) {

                    // a value between two of its percentiles
                    const lo = Math.max(...D.scores.LEVELS.filter((l) => l <= at)), hi = Math.min(...D.scores.LEVELS.filter((l) => l >= at));
                    const v = (d[metric]["percentile" + lo] + d[metric]["percentile" + hi]) / 2;
                    most = Math.max(most, Math.abs(D.scores.percentile(v, d[metric]) - D.scores.percentile(v, got[id][metric])));

                }

    }
    expect(most < 0.1, `typical players: a percentile is ${most} off`);

    for(const id of look.heroIds()) {

        const U = open(out, `hero/${id}`).heroes[id] || {}, name = look.hero(id).name;
        same(U.changes, D.against.heroChanges(raw, [name, ...look.hero(id).abilities.map((a) => look.ability(a).name)]), `${name}: the patch lines`);
        if(S.general.groups.all.heroes.some((h) => h.hero_id === id))
            same(U.orders, D.hero.skillOrders(await cache.live(`abilities-${id}`, () => api.get("/v1/analytics/ability-order-stats", D.hero.skillQuery(id)))), `${name}: the skill orders`);

    }

}


// every list of builds, in the hero's file and on the wire. `ids`: the heroes to ask the page's way, one call each
async function buildsLikeThePage(S, ids) {

    const api = D.client.makeClient({base, tries: 0}), ctx = {S, api, live: D.cache.makeCache().live}, look = D.look.makeLookups(S);
    const accounts = (c) => D.pro.proReport(S, look, D.pro.proState(`c=${c}`)).accounts;
    for(const id of ids) {

        const U = open(out, `hero/${id}`).heroes[id];
        same(U.builds, await D.builds.winningBuilds(ctx, id), `${look.hero(id).name}: the winning builds`);
        for(const c of v2.GROUPS)
            same(U.wire[c], await D.builds.proWinningBuilds(ctx, c, accounts(c), id), `${look.hero(id).name}: the builds of ${c}`);

    }
    for(const c of v2.GROUPS)
        same(open(out, `pro/${c}`).pro.wins[c], await D.builds.proWinningBuilds(ctx, c, accounts(c)), `the wire: the builds of ${c}`);

}


// ------------------------------------------------------------ faults

const steal = (dir) => {

    const copy = path.join(temp, "copy" + Math.random());
    fs.cpSync(dir, copy, {recursive: true});
    return copy;

};
// one more hour, in this process: `wrong` is the fault, `change` spoils what is kept first
async function hour(S, wrong, {hours = 1, change = () => {}, limit} = {}) {

    const dir = steal(out), state = await job.loadAnswers(dir), before = index(dir).files;
    change(state);
    fault = wrong;
    calls.length = 0;
    const from = Date.now(), done = await job.askAnswers(state, {S, base, limit, now: Math.floor(Date.now() / 1000) + hours * 3600});
    fault = () => null;
    await disk.saveFiles(dir, S, job.answersOf(state, S, people));
    const after = index(dir).files, moved = [];
    for(const [k, x] of Object.entries(before))
        for(const [n, h] of typeof x === "string" ? [["", x]] : Object.entries(x))
            if((n ? after[k]?.[n] : after[k]) !== h)
                moved.push(k + (n && "/" + n));
    return {...done, state, dir, moved, s: (Date.now() - from) / 1000, calls: calls.slice()};

}


async function faults(S) {

    const quiet = await hour(S, () => null);
    same([quiet.moved, quiet.stale], [[], []], "an hour without news changed a file");
    // each part in turn: an error, nothing, far too little
    const none = {"/leaderboard/Asia": {entries: []}, "street_brawl": [], "/v2/patches": [], "ability-order": [], "min_average_badge=111&max_average_badge=116&min_matches": [], "account_ids": []};
    for(const [what, empty] of Object.entries(none))
        for(const [how, answer] of [["fails", 500], ["comes back empty", empty]]) {

            const r = await hour(S, (c) => (c.text.includes(what) || c.url.includes(what) ? answer : null), {change: (s) => (s.asked = {})});   // the turn of the first of each kind
            same(r.moved, [], `${what} ${how}: a file changed`);
            expect(r.stale.length > 0, `${what} ${how}: nobody is told`);

        }
    const few = (c) => (c.url.includes("/leaderboard/Asia") ? {entries: [{rank: 1, account_name: "One", possible_account_ids: [1], top_hero_ids: [1]}]} : null);
    same((await hour(S, few)).moved, [], "a ladder of one name takes the place of a full one");
    same((await hour(S, few, {hours: 30})).moved.filter((f) => f.startsWith("ladder")), ["ladder/Asia"], "a ladder that stays small for a day is never believed");

    // a ladder that names no heroes: whoever stands near its top with one account gets the three they play most, the others none; not answered, the last hour's
    const bare = (c) => (c.url.includes("/leaderboard/") ? {entries: Array.from({length: 150}, (_, i) => ({rank: i + 1, account_name: `N${i}`, possible_account_ids: i % 7 === 1 ? [1, 2] : [5000 + i], top_hero_ids: i === 3 ? [9] : []}))} : null);
    const stats = [5000, 5002, 5003, 5040].flatMap((account_id) => [[4, 7], [2, 30], [6, 9], [8, 8]].map(([hero_id, matches_played]) => ({account_id, hero_id, matches_played})));
    const filled = await hour(S, (c) => bare(c) || (c.url.includes("/players/hero-stats") ? stats : null)), ladderOf = (r) => open(r.dir, "ladder/Asia").ladders.Asia;
    same([0, 1, 2, 3, 40].map((i) => ladderOf(filled)[i].heroes), [[2, 6, 8], [], [2, 6, 8], [9], []], "the heroes of a ladder that names none");
    expect(filled.calls.filter((c) => c.url.includes("/players/hero-stats")).length === D.wanted.REGIONS.length, "the heroes a ladder doesn't name are asked for more than once a region");
    const unsaid = await hour(S, (c) => bare(c) || (c.url.includes("/players/hero-stats") ? 500 : null), {change: (s) => (s.parts["ladder/Asia"].got = ladderOf(filled))});
    same([0, 2, 3].map((i) => ladderOf(unsaid)[i].heroes), [[2, 6, 8], [2, 6, 8], [9]], "without an answer the heroes of the hour before are lost");

    // new builds on the lists, and their contents don't come: the lists stay as they were
    const newRows = Array.from({length: 400}, (_, i) => ({hero_id: S.general.groups.all.heroes[i % 20].hero_id, hero_build_id: 900000000 + i, wins: 80, losses: 20, matches: 100, players: 9}));
    const better = (c) => (c.url.includes("min_average_badge=111") && c.url.includes("hero-build-stats") ? newRows : c.body.includes("hero_builds(") ? 500 : null);
    same((await hour(S, better, {change: (s) => (s.asked = {})})).moved, [], "new builds without contents change a file");
    // the same on a first run: the page must not read "there are no builds"
    const first = await hour(S, better, {change: (s) => Object.assign(s, {asked: {}, parts: {}, contents: {}, people: {}})});
    const H = open(first.dir, `hero/${newRows[0].hero_id}`).heroes[newRows[0].hero_id];
    expect(H && H.builds === undefined, "a first run without contents says that a hero has no builds");

    // every build comes back empty: a fault, not news; one alone was taken down, and the lists go on without it
    const empty = (which) => (c) => (c.body.includes("hero_builds(") ? {data: Object.fromEntries(buildsAsked([c]).map((id) => [`b${id}`, which(id) ? [] : [{hero_build: contents[id].build}]]))} : null);
    const {contents} = await job.loadAnswers(out), lost = open(out, "pro/pro").pro.wins.pro[0];
    same((await hour(S, empty(() => true), {hours: 13})).moved, [], "builds that all come back empty change a file");
    same(open((await hour(S, empty((id) => id === lost.id), {hours: 13})).dir, "pro/pro").pro.wins.pro.map((b) => b.id), open(out, "pro/pro").pro.wins.pro.map((b) => b.id).slice(1), "a build taken down is still shown");

    // half a day later the builds are read again, in few calls
    const later = await hour(S, () => null, {hours: 13});
    expect(new Set(buildsAsked(later.calls)).size === Object.keys(later.state.contents).length, "builds are never read again");
    // no answer at all: over in time, all as it was
    const hang = await hour(S, () => "hang", {limit: 2});
    expect(hang.s < 6 && hang.moved.length === 0, `a dead API: ${hang.s} s, ${hang.moved.length} files changed`);
    // the big questions take too long, hour after hour: the skill orders come in all the same, and one that
    // failed doesn't stand first in line again
    const busy = await hour(S, (c) => (/player-stats|hero-build-stats/.test(c.url) ? "hang" : null), {limit: 2, change: (s) => (s.asked = {})});
    const {asked} = busy.state, turns = Object.keys(asked).filter((k) => k.startsWith("skills/")).length;
    expect(turns === Math.ceil(S.general.groups.all.heroes.length / 3), `on a slow API the skill orders of ${turns} heroes came in`);
    expect(asked["typical/brawl"] && asked["typical/brawl"] < asked["ladder/Asia"], "a part that failed stands first in line again");
    // Steam's list is short: a patch that fell off it stays whole, and the forum's beginnings make room
    const posts = JSON.parse(await (await fetch(base + "/v2/patches")).text()), gone = posts.find((p) => p.source === "steam").title, fewer = await hour(S, (c) => (c.url.includes("/v2/patches") ? posts.filter((p) => p.title !== gone) : null));
    same(open(fewer.dir, "patches").patches[0], open(out, "patches").patches[0], "a patch that is no longer on Steam's list is forgotten");
    // two weeks of it: the old answers go, and the page asks for itself
    const old = await hour(S, () => 500, {hours: 15 * 24});
    expect(!Object.keys(index(old.dir).files).some((k) => ["ladder", "typical", "patches"].includes(k)), "answers of two weeks ago are still shown");
    // spoiled notes of the last run: a first run again
    const spoiled = steal(out);
    fs.writeFileSync(path.join(spoiled, "v2/answers.json.gz"), "not zipped");
    same(await job.loadAnswers(spoiled), {asked: {}, parts: {}, contents: {}, people: {}}, "spoiled answers.json.gz stops the job");

}


// ------------------------------------------------------------ sizes, for the plan

// KB in the plan (deadlock/.claude-auto/PLAN.md); the largest file of each kind may be a fifth larger
const PLAN = {index: 2, boot: 4, lineup: 9, hero: 5, items: 12, pro: 10, reels: 8, ladder: 13, typical: 8, patches: 12, patch: 10};
function sizes() {

    const table = {}, root = path.join(out, "v2"), kb = (n) => (n / 1024).toFixed(1).padStart(6);
    for(const f of ["index.json", ...disk.filesOf(index())]) {

        const text = fs.readFileSync(path.join(root, f)), kind = f.split(/[/.]/)[0], n = gzipSync(text).length, t = (table[kind] ||= {files: 0, raw: 0, zipped: 0, most: 0});
        t.files++;
        t.raw += text.length;
        t.zipped += n;
        t.most = Math.max(t.most, n);

    }
    console.log("file      count  raw KB  zipped  largest   plan");
    for(const [kind, t] of Object.entries(table)) {

        console.log(`${kind.padEnd(9)} ${String(t.files).padStart(5)}  ${kb(t.raw)}  ${kb(t.zipped)}   ${kb(t.most)}  ${String(PLAN[kind]).padStart(5)}`);
        expect(t.most <= PLAN[kind] * 1024 * 1.2, `${kind}: ${kb(t.most)} KB, planned ${PLAN[kind]}`);

    }
    console.log(`answers.json.gz ${kb(fs.statSync(path.join(root, "answers.json.gz")).size)} KB (the job's own)`);

}


try {

    const fresh = () => {

        fs.rmSync(out, {recursive: true, force: true});
        fs.mkdirSync(out);
        if(process.argv[2])
            fs.cpSync(process.argv[2], out, {recursive: true});

    };
    fresh();
    if(REAL) {

        // fill the recording: what didn't come in time is asked again
        for(let n = 0, before = -1; count.recorded > before && n < 8; n++) {

            before = count.recorded;
            await compile();

        }
        if(process.env.JOB) {

            fresh();
            timed = true;
            const r = await compile(process.env.JOB);
            timed = false;
            console.log(`${process.env.JOB}: ${r.calls.length} calls, ${r.s} s`);

        }
        fresh();
        timed = true;

    }
    const one = await compile(), two = await compile();
    timed = false;
    for(const r of [one, two])
        expect(r.status === 0 && /Answers: \d+/.test(r.said) && !/not written/.test(r.said) && (REAL || !/kept the last run's/.test(r.said)), `the job: ${r.said.slice(-900)}`);
    expect(buildsAsked(one.calls).length > 50, "the first run asked for no builds");
    same(buildsAsked(two.calls).filter((id) => buildsAsked(one.calls).includes(id)), [], "a second run asks again for builds it has");
    // one that didn't come in time is asked again
    same(skillsAsked(two.calls).filter((id) => skillsAsked(one.calls).includes(id) && !one.said.includes(`run's skills/${id}:`)), [], "a second run asks for the same heroes' skill orders");

    for(let n = 0; n < 3; n++)
        await compile();
    timed = REAL;
    const before = index(), four = await compile(), S = read(path.join(out, "snapshot.json")), heroes = S.general.groups.all.heroes.map((h) => h.hero_id);
    // on real answers a minute can move a match out of the pros' 7, 30 or 90 days: the wire's and heroes' files may change
    same(disk.filesOf(index()).filter((f) => !disk.filesOf(before).includes(f) && !(REAL && /^(pro|hero)/.test(f))), [], "a run with nothing new renamed files");
    timed = false;
    if(REAL) {

        const spent = (r) => `${r.calls.length} calls, ${r.s.toFixed(1)} s`;
        console.log(`${one.said}\n${two.said}\n${four.said}\nfirst run: ${spent(one)}; second: ${spent(two)}; a usual one: ${spent(four)}`);
        expect([one, two, four].every((r) => r.s < 60), "the job takes over a minute");

    }
    expect(four.calls.length < one.calls.length && skillsAsked(four.calls).length === Math.ceil(heroes.length / 6), `a usual run asks ${four.calls.length} times`);
    await likeThePage(S);
    await buildsLikeThePage(S, REAL ? heroes.slice(0, 3) : heroes);
    await faults(read(path.join(out, "snapshot.json")));
    if(REAL)
        sizes();

}
finally {

    server.close();
    server.closeAllConnections();
    mock?.kill();
    if(!process.env.KEEP)
        fs.rmSync(temp, {recursive: true, force: true});
    else
        console.log(out);

}
if(REAL)
    console.log(`${count.recorded} answers newly recorded`);
console[failed ? "error" : "log"](failed ? `${failed} failed` : `answers: ${passed} checks, all good`);
process.exit(failed ? 1 : 0);
