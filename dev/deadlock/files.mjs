// The small files (deadlock/next/data/v2.js, deadlock/files.js) against the snapshot they are cut from:
//   - every paper typed from the files its screen reads is letter for letter the one typed from the
//     snapshot: the line-up at every rank, every hero at every rank and sheet, the shelf, every item's
//     record, every report of the pros, the reels. So are the lookups, and the numbers the player and
//     match sheets take from a hero's file,
//   - on disk: a file is named by its content, a second run keeps every name whose numbers didn't change,
//     the files of the last three indexes stay and older ones go,
//   - a failure while writing them leaves snapshot.json and the last index as they were,
//   - the workflow's own restore and publish steps, run against a repository in a temporary folder.
//
//   node dev/deadlock/files.mjs                  on made-up numbers (the fake API)
//   node dev/deadlock/files.mjs <snapshot.json>  on a real snapshot too, with each file's size beside the plan's

import {spawn, spawnSync} from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import {isDeepStrictEqual} from "node:util";
import {fileURLToPath, pathToFileURL} from "node:url";
import {gzipSync} from "node:zlib";

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, "../..");
const load = (file) => import(pathToFileURL(path.join(site, "deadlock", file)));
const v2 = await load("next/data/v2.js"), disk = await load("files.js");
const D = {look: await load("next/data/lookups.js"), line: await load("next/data/heroline.js"), hero: await load("next/data/herofile.js"), against: await load("next/data/heroagainst.js"),
    items: await load("next/data/items.js"), pro: await load("next/data/pro.js"), reels: await load("next/data/reels.js"), core: await load("core.js")};
const P = {line: await load("next/papers/heroes/list.js"), hero: await load("next/papers/hero/file.js"), items: await load("next/papers/items.js"), item: await load("next/papers/item.js"),
    pro: await load("next/papers/pro.js"), screen: await load("next/papers/matches/screen.js")};

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "deadlock-files-"));
let failed = 0, passed = 0;
const expect = (ok, msg) => (ok ? passed++ : (failed++, failed < 25 && console.error("FAIL:", msg)));
const same = (a, b, msg) => expect(isDeepStrictEqual(a, b), msg);
// two papers: where they part, with a little of both
function paper(got, want, msg) {

    if(got === want)
        return passed++;
    let i = 0;
    while(got[i] === want[i])
        i++;
    expect(false, `${msg}: "${got.slice(Math.max(0, i - 60), i + 40)}", not "${want.slice(Math.max(0, i - 60), i + 40)}"`);

}
// a table's rows whatever their order: two rows that print the same number may stand either way round
const anyOrder = (html) => html.split("<tr").sort().join("<tr");
const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));


// snapshot.json has its rates cut to 5 decimals; the job packs them uncut. Put them back where the
// counts say what they were, so both sides divide the same numbers.
function uncut(S) {

    const walk = (x) => {

        if(!x || typeof x !== "object")
            return;
        const games = x.matches ?? x.games;
        if(typeof x.win_rate === "number" && games)
            x.win_rate = (x.wins ?? Math.round(x.win_rate * games)) / games;
        Object.values(x).forEach(walk);

    };
    walk(S);
    for(const g of Object.values(S.general.groups))
        for(const h of g.heroes)
            h.pick_rate = (h.matches * 12) / g.player_rows;
    for(const b of S.general.bans)
        b.ban_rate = b.bans / b.matches;
    for(const r of [{cohorts: S.pro.cohorts}, ...Object.values(S.pro.ranges)])
        for(const c of Object.values(r.cohorts)) {

            c.heroes.forEach((h) => (h.pick_share = h.games / c.player_games));
            c.items.forEach((i) => (i.buy_rate = i.games / c.player_games));

        }
    for(const b of Object.values(S.pro.cohorts.pro.builds))
        [...b.items, ...b.path, ...b.situational].forEach((i) => (i.buy_rate = i.games / b.games));
    return S;

}


// ------------------------------------------------------------ the same papers from both

function papers(S, F) {

    const now = Date.now;
    Date.now = () => S.generated_at * 1000 + 60000;   // "20 min ago" is typed on some papers
    const open = (...names) => v2.unpack(Object.fromEntries(["boot", ...names].map((n) => [n, F[n]])), S.generated_at);
    const look = D.look.makeLookups(S), ranks = D.line.RANKS.map((r) => r.key);

    // the lookups, from boot alone
    {

        const B = open(), few = (x, keys) => Object.fromEntries(keys.map((k) => [k, x[k]]));
        same(Object.keys(B.assets.heroes), Object.keys(S.assets.heroes), "boot: the heroes");
        same(Object.keys(B.assets.items), Object.keys(S.assets.items), "boot: the items");
        for(const [id, h] of Object.entries(S.assets.heroes))
            same(B.assets.heroes[id], few(h, Object.keys(B.assets.heroes[id])), `boot: ${h.name}`);
        for(const [id, i] of Object.entries(S.assets.items))
            same(B.assets.items[id], few(i, Object.keys(B.assets.items[id])), `boot: ${i.name}`);
        expect(Object.values(S.assets.items).every((i) => !i.art) || B.assets.items[Object.keys(S.assets.items).find((i) => S.assets.items[i].art)].art, "boot: the wiki's pictures are lost");

    }

    // the line-up, with every list
    {

        const U = open("lineup"), H = D.look.makeLookups(U).hero;
        const change = ({now: [w, m], before: [bw, bm]}) => (m >= 200 && bm >= 200 ? w / m - bw / bm : null);
        for(const rank of ranks) {

            const got = D.line.heroLine(U, H, rank), want = D.line.heroLine(S, look.hero, rank);
            if(rank === "all" && U.general.weeks)
                got.rows.forEach((r) => (r.trend = change(U.general.weeks[r.hero_id])));
            for(const sort of ["tier", "pick", "ban", "games"])
                paper(P.line.listPaper(got, {rank, list: true, sort, dir: "desc"}), P.line.listPaper(want, {rank, list: true, sort, dir: "desc"}), `line-up, ${rank} by ${sort}`);
            for(const sort of ["kda", "nw", "dmg"])
                paper(anyOrder(P.line.listPaper(got, {rank, list: true, sort, dir: "desc"})), anyOrder(P.line.listPaper(want, {rank, list: true, sort, dir: "desc"})), `line-up, ${rank} by ${sort}`);

        }

    }

    // every hero's file, all sheets at every rank, and what other sheets read from it
    for(const id of look.heroIds()) {

        const U = open(`hero/${id}`), mine = D.look.makeLookups(U), name = look.hero(id).name, ready = U.heroes[id];
        same(U.assets.heroes[id], {...S.assets.heroes[id]}, `${name}: the card`);
        for(const rank of ranks) {

            const f = D.hero.heroFile(U, mine, String(id), rank), want = D.hero.heroFile(S, look, String(id), rank);
            const at = ready?.ranks[rank];
            const got = {...f, of: at?.of ?? want.of, average: at?.average ?? want.average, me: f.me && {...f.me, place: at.place}};
            const A = {...D.against.heroAgainst(U, mine, got), pros: ready?.pros ?? null}, B = D.against.heroAgainst(S, look, want);
            for(const tab of ["play", "against", "time"])
                paper(P.hero.heroPaper(got, {H: mine.hero, I: mine.item, live: {}, A, tab}), P.hero.heroPaper(want, {H: look.hero, I: look.item, live: {}, A: B, tab}), `${name}, ${rank}, ${tab}`);

        }
        const shop = (list) => (list || []).filter(([i]) => S.assets.items[i]);
        same(U.general.hero_items?.[id] || [], shop(S.general.hero_items[id]), `${name}: the items bought`);
        for(const g of D.core.RANK_GROUPS) {

            same(U.general.item_times?.[g.key]?.[id] || [], shop(S.general.item_times[g.key]?.[id]), `${name}, ${g.key}: buy times`);
            same(D.core.rivalsOf(U.general, id, g), D.core.rivalsOf(S.general, id, g), `${name}, ${g.key}: the usual big items`);

        }
        const less = (b) => b && {games: b.games, spikes: b.spikes, ...Object.fromEntries(["items", "path", "situational"].map((k) => [k, b[k].map(({item_id, games, buy_rate, win_rate, buy_s}) => ({item_id, games, buy_rate, win_rate, buy_s}))]))};
        same(less(U.pro.cohorts?.pro?.builds?.[id]), less(S.pro.cohorts.pro.builds[id]), `${name}: the pros' build`);

    }

    // three heroes at once, as a player's Builds sheet asks for them: each stands as if alone
    {

        const three = look.heroIds().filter((id) => F[`hero/${id}`].ranks).slice(0, 3), all = open(...three.map((id) => `hero/${id}`));
        for(const id of three) {

            const one = open(`hero/${id}`), L = D.look.makeLookups(one), get = (U) => ({...D.against.heroAgainst(U, L, {id, me: null}), build: U.pro.cohorts?.pro?.builds?.[id]});
            same(get(all), get(one), `${look.hero(id).name}: another number beside two other heroes`);

        }

    }

    // the shelf and its list, then every item's record from its own shelf's file
    {

        const U = open("items/all"), I = D.look.makeLookups(U).item, state = {slot: "all", tier: "all", sort: "buy", dir: "desc", list: true, find: ""};
        const got = D.items.itemRows(U, I), want = D.items.itemRows(S, look.item);
        for(const sort of ["buy", "wr", "split", "pro", "name"])
            paper(P.items.listPaper(got, {...state, sort}, U.general.window.days), P.items.listPaper(want, {...state, sort}, S.general.window.days), `the shelf's list by ${sort}`);
        for(const w of want)
            paper(P.items.tagCard(got.find((r) => r.item_id === w.item_id)), P.items.tagCard(w), `the tag of ${w.name}`);
        for(const [id, i] of Object.entries(S.assets.items)) {

            const one = open(`items/${i.slot}`), order = {sort: "buy", dir: "desc"};
            paper(P.item.itemPaper(D.items.itemRecord(one, D.look.makeLookups(one), id), order), P.item.itemPaper(D.items.itemRecord(S, look, id), order), `the record of ${i.name}`);
            same(one.assets.items[id].res, i.res, `${i.name}: its resist`);

        }

    }

    // the wire: every group, range and order
    for(const c of v2.GROUPS) {

        const U = open(`pro/${c}`), L = D.look.makeLookups(U);
        for(const range of ["7", "30", "90"])
            for(const sort of ["pick", "wr", "kda", "nw"]) {

                const state = {c, range, sort, dir: null, hero: null};
                const [got, want] = [[U, L], [S, look]].map(([X, l]) => P.pro.wirePaper(D.pro.proReport(X, l, state), state, {builds: [], H: l.hero, I: l.item, A: l.ability}));
                paper(...[got, want].map(sort === "kda" ? anyOrder : (x) => x), `the wire: ${c}, ${range} days by ${sort}`);

            }
        same(U.pro.players.map((p) => [p.account_id, p.name, p.dlns, p.e6]), S.pro.players.map((p) => [p.account_id, p.name, p.dlns, p.e6]), `the wire: ${c}, the pros`);

    }

    // the reels: every field of every match, but the account of a player who isn't a pro
    {

        const U = open("reels");
        same(U.pro.recent, S.pro.recent.map((m) => ({...m, teams: m.teams.map((t) => t.map((p) => ({...p, a: p.dl || p.e6 || p.name ? p.a : null})))})), "the reels");
        for(const m of U.pro.recent)
            P.screen.screenPaper(D.reels.reel(m, D.look.makeLookups(U).hero));

    }
    Date.now = now;

}


// KB in the plan (deadlock/.claude-auto/PLAN.md, "Files on the deadlock-data branch"); each file may be a fifth larger
const PLAN = {index: 2, boot: 4, lineup: 9, hero: 5, items: 12, pro: 10, reels: 8};

function sizes(F, index) {

    const zip = (x) => gzipSync(JSON.stringify(x)).length, table = {};
    for(const [name, content] of Object.entries({index, ...F})) {

        const kind = name.split("/")[0], n = zip(content), row = (table[kind] ||= {files: 0, raw: 0, zipped: 0, most: 0});
        row.files++;
        row.raw += JSON.stringify(content).length;
        row.zipped += n;
        row.most = Math.max(row.most, n);

    }
    const kb = (n) => (n / 1024).toFixed(1).padStart(6);
    console.log("file      count  raw KB  zipped  largest   plan");
    for(const [kind, r] of Object.entries(table)) {

        console.log(`${kind.padEnd(9)} ${String(r.files).padStart(5)}  ${kb(r.raw)}  ${kb(r.zipped)}   ${kb(r.most)}  ${String(PLAN[kind]).padStart(5)}`);
        expect(r.most <= PLAN[kind] * 1024 * 1.2, `${kind}: ${kb(r.most)} KB, planned ${PLAN[kind]}`);

    }

}


// ------------------------------------------------------------ on disk

const list = (dir) => fs.readdirSync(dir, {recursive: true}).map((f) => f.replace(/\\/g, "/")).filter((f) => /\.json(\.gz)?$/.test(f)).sort();

async function onDisk(S) {

    const dir = path.join(temp, "disk"), root = path.join(dir, "v2"), indexes = [];
    // hour by hour: nothing new; one hero's bans; the same again; then that hero's in two more hours
    const step = async (change, keep = disk.KEEP) => {

        S.generated_at += 3600;
        change?.();
        const done = await disk.saveFiles(dir, S);
        indexes.unshift(read(path.join(root, "index.json")));
        const here = new Set(list(root));
        for(const [n, index] of indexes.slice(0, keep).entries())
            same(disk.filesOf(index).filter((f) => !here.has(f)), [], `disk: files of the index ${n} runs ago are gone`);
        same([...here].filter((f) => !/^((index|kept)\.json|answers\.json\.gz)$/.test(f) && !indexes.slice(0, disk.KEEP).some((i) => disk.filesOf(i).includes(f))), [], "disk: a file no kept index names");
        return done;

    };
    const ban = S.general.bans[0], bump = () => {

        ban.bans++;
        ban.ban_rate = ban.bans / ban.matches;

    };
    const first = await step();
    expect(first.changed === first.files, `disk: the first run wrote ${first.changed} of ${first.files}`);
    const quiet = await step();
    same([quiet.changed, quiet.removed, indexes[0].files], [0, 0, indexes[1].files], "disk: an hour without news changed a file");
    expect(indexes[0].t === indexes[1].t + 3600, "disk: the index keeps an old time");
    await step(bump);
    const [a, b] = indexes, names = (i) => disk.filesOf(i), changed = names(a).filter((f) => !names(b).includes(f)).map((f) => f.split(".")[0]);
    // the bans stand in the line-up and that hero's file; the average ban rate may move the others' last digit
    expect(changed.includes("lineup") && changed.includes(`hero/${ban.hero_id}`) && changed.every((f) => f === "lineup" || f.startsWith("hero/")), `disk: one ban changed ${changed}`);
    expect((await step(bump)).removed === 0, "disk: a file of the third index was dropped too soon");
    expect((await step(bump)).removed > 0, "disk: nothing is ever dropped");
    for(const f of disk.filesOf(indexes[0]))
        expect(f.split(".")[1] === disk.hashOf(fs.readFileSync(path.join(root, f), "utf8")), `disk: ${f} isn't named by its content`);
    same([v2.hashIn(a, "boot"), v2.hashIn(a, `hero/${ban.hero_id}`), v2.hashIn(a, "hero/0")], [a.files.boot, a.files.hero[ban.hero_id], undefined], "index: a hash is not found");
    // with the list of kept files spoiled, the last index still counts
    fs.writeFileSync(path.join(root, "kept.json"), `{"not": "a list"}`);
    expect((await step(bump, 2)).files === first.files, "disk: a spoiled kept.json stops the job");

}


// ------------------------------------------------------------ the job and its workflow, on the fake API

const port = 8990 + Math.floor(Math.random() * 100);
const env = {...process.env, DEADLOCK_API: `http://127.0.0.1:${port}`, DEADLOCK_WIKI: `http://127.0.0.1:${port}/api.php`, PRO_DAYS: "60", BACKFILL_DAYS: "60", NO_PROXY: "127.0.0.1", no_proxy: "127.0.0.1"};
const mock = spawn(process.execPath, [path.join(here, "mock-api.mjs"), String(port + 100)], {stdio: "ignore"});
// the fake API rolls new numbers for every call, so its first answer to each address (but for the time in
// it) is kept: that makes a second run an hour without news
const answers = new Map();
const steady = http.createServer(async (req, res) => {

    const ask = () => new Promise((done, lost) => req.pipe(http.request({port: port + 100, method: req.method, path: req.url, headers: req.headers}, (r) => {

        const parts = [];
        r.on("data", (x) => parts.push(x)).on("end", () => done(Buffer.concat(parts)));

    }).on("error", lost)));
    const key = req.url.replace(/min_unix_timestamp=\d+/, "");
    if(req.method !== "GET" || !answers.has(key))
        answers.set(key, await ask().catch(() => Buffer.from("null")));
    res.setHeader("content-type", "application/json");
    res.end(answers.get(key));

}).listen(port);
// over a second: some of its matches are to the second 30 and 60 days old, and must be past that in both runs
await new Promise((r) => setTimeout(r, 1200));

try {

    const out = path.join(temp, "job"), compile = (dir = out) => new Promise((done) => {

        // not spawnSync: this process also answers the job's calls
        const job = spawn(process.execPath, [path.join(site, "deadlock/compile.mjs"), "--out", dir], {env: {...env, GITHUB_ACTIONS: "true"}}), said = {stdout: "", stderr: ""};
        for(const k of ["stdout", "stderr"])
            job[k].on("data", (x) => (said[k] += x));
        job.on("close", (status) => done({status, ...said}));

    });
    // skill orders and typical players come in over three runs (answers.js)
    const one = await compile(), index = () => read(path.join(out, "v2/index.json"));
    await compile();
    await compile();
    const before = index();
    expect(one.status === 0 && /Small files: \d+ files, \d+ new/.test(one.stdout), `the job: ${one.stderr || one.stdout.slice(-400)}`);
    await compile();
    const moved = disk.filesOf(index()).filter((f) => !disk.filesOf(before).includes(f));
    same(moved, [], `the job: a run with nothing new renamed ${moved}`);

    const S = uncut(read(path.join(out, "snapshot.json")));
    papers(S, v2.pack(S));
    await onDisk(structuredClone(S));

    // something is in the way of v2/: the snapshot still comes out, the run is no failure and says so
    const blocked = path.join(temp, "blocked");
    fs.mkdirSync(blocked);
    fs.writeFileSync(path.join(blocked, "v2"), "not a folder");
    const b = await compile(blocked);
    expect(b.status === 0 && read(path.join(blocked, "snapshot.json")).general && /^::warning::The small files/m.test(b.stdout), `the job: a failure in v2/ takes the snapshot with it: ${b.stderr.slice(-300)}`);

    // the restore and publish steps as the workflow has them, with a folder for GitHub
    {

        const yml = fs.readFileSync(path.join(site, ".github/workflows/deadlock-data.yml"), "utf8");
        const stepOf = (name) => yml.split(`- name: ${name}`)[1].split(/\n +run: \|\n/)[1].split(/\n {6}- |\n {2}\w/)[0].replace(/^ {10}/gm, "");
        const hub = path.join(temp, "hub.git"), url = /"https:\/\/x-access-token:[^"]*"/;
        const restore = stepOf("Restore the pro match database"), publish = stepOf("Publish to the deadlock-data branch");
        expect(url.test(publish), "workflow: the publish step was not understood");
        const who = {GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t", RUNNER_TEMP: temp};
        const sh = (cwd, script) => spawnSync("bash", ["-e", "-c", script], {cwd, env: {...process.env, ...who}, encoding: "utf8"});
        sh(temp, `git init -q --bare "${hub}"`);
        // one hour: a fresh checkout, the last run's files, this run's, the push
        const hour = (n, files) => {

            const work = path.join(temp, `work${n}`);
            sh(temp, `git init -q "${work}" && cd "${work}" && echo "deadlock/data/" > .gitignore && mkdir deadlock && git remote add origin "${hub}"`);
            const a = sh(work, restore), data = path.join(work, "deadlock/data"), restored = list(data);
            files(data);
            const b = sh(work, publish.replace(url, `"${hub}"`));
            expect(a.status === 0 && b.status === 0, `workflow, run ${n}: ${a.stderr}${b.stderr}`);
            return {restored, published: sh(hub, "git ls-tree -r --name-only deadlock-data").stdout.trim().split("\n")};

        };
        const put = (from) => (data) => fs.cpSync(from, data, {recursive: true});
        // the branch as it is today: no v2/, and a run that couldn't write one
        const r1 = hour(1, (data) => {

            put(out)(data);
            fs.rmSync(path.join(data, "v2"), {recursive: true});

        });
        expect(r1.published.includes("snapshot.json") && r1.published.some((f) => f.startsWith("samples/")) && !r1.published.some((f) => f.startsWith("v2/")), "workflow: a run without v2/ is not published");
        const r2 = hour(2, put(out));
        expect(!r2.restored.some((f) => f.startsWith("v2/")) && r2.published.includes("v2/index.json") && r2.published.some((f) => f.startsWith("v2/hero/")), "workflow: the first v2/ is not published");
        const r3 = hour(3, (data) => fs.copyFileSync(path.join(out, "snapshot.json"), path.join(data, "snapshot.json")));
        same(r3.restored.filter((f) => f.startsWith("v2/")), r2.published.filter((f) => f.startsWith("v2/")).sort(), "workflow: v2/ does not come back whole in the next run");
        same(r3.published, r2.published, "workflow: a run that changes nothing loses files");

    }

    if(process.argv[2]) {

        const real = uncut(read(process.argv[2])), F = v2.pack(real);
        papers(real, F);
        sizes(F, v2.makeIndex(Object.fromEntries(Object.entries(F).map(([n, x]) => [n, disk.hashOf(JSON.stringify(x))])), real.generated_at));

    }

}
finally {

    steady.close();
    mock.kill();
    fs.rmSync(temp, {recursive: true, force: true});

}

if(failed)
    console.error(`${failed} failed`);
else
    console.log(`files: ${passed} checks, all good`);
process.exit(failed ? 1 : 0);
