// The answers a page would otherwise ask the API for itself, asked once an hour for everyone (Node only,
// the hourly job): the ranked ladders, typical players, skill orders, the builds that win and the patch
// notes. files.js puts them into the small files of the screens that show them.
//
//   v2/answers.json.gz   what came last, for this job only: {asked, parts, contents, people}
//
// Every part stands alone. One that fails, comes back empty or far too small keeps what the last run had,
// and the job goes on. All of it together gets LIMIT seconds; what isn't in by then waits an hour.
// The picks and shapes are the page's own functions (next/data/), so a file holds what a page would show.
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { RANK_GROUPS, makeGate } from "./core.js";
import { makeClient } from "./next/data/client.js";
import { BUILD_MIN, heroPicks, groupPicks, winners, authorsOf, describeBuild } from "./next/data/builds.js";
import { skillOrders, skillQuery } from "./next/data/herofile.js";
import { patchPile } from "./next/data/patches.js";
import { METRICS, LEVELS } from "./next/data/scores.js";
import { REGIONS, wantedRow } from "./next/data/wanted.js";

const LIMIT = 25;             // seconds for all of it
const AT_ONCE = 4;            // calls at the same time
const DAY = 86400;
// skill orders cover two weeks, typical players and builds' records a month: a sixth of each kind an hour
const TURNS = 6;
const BUILD_FRESH = 12 * 3600; // a build is read again after this long: some authors change theirs twice a day
const BUILDS_A_CALL = 40, PEOPLE_A_CALL = 100;
const PATCHES = 20;           // the typewriter shows 15, a player's "Patch by patch" dates them all
const BARE = 30;              // so many from the top of a ladder get heroes where it names none
const GROUPS = { pro: () => true, e6: (p) => p.e6, dlns: (p) => p.dlns };

const BUILD_FIELDS = "hero_build { hero_id hero_build_id author_account_id name details { mod_categories { name mods { ability_id } } ability_order { currency_changes { ability_id currency_type delta } } } }";

// The game's ladder names no heroes for every fourth player. Near its top, where the account is known, they get the three they played most in 30 days;
// when that isn't answered, those of the hour before (`last`)
async function nameHeroes(rows, api, last, now) {

    const bare = rows.slice(0, BARE).filter((r) => r.id && !r.heroes.length);
    if(!bare.length)
        return;
    const played = await api.get("/v1/players/hero-stats", { account_ids: bare.map((r) => r.id).join(","), min_unix_timestamp: (Math.floor(now / DAY) - 30) * DAY }).catch(() => null);
    for(const r of bare)
        r.heroes = played ? played.filter((p) => p.account_id === r.id).sort((a, b) => b.matches_played - a.matches_played || a.hero_id - b.hero_id).slice(0, 3).map((p) => p.hero_id)
            : last?.find((x) => x.id === r.id)?.heroes || [];

}


const cut = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));


// ---------------------------------------------------------------- what the last run had

const fileOf = (dir) => join(dir, "v2", "answers.json.gz");

export async function loadAnswers(dir) {

    const got = await readFile(fileOf(dir)).then((x) => JSON.parse(gunzipSync(x))).catch(() => null);
    return { asked: {}, parts: {}, contents: {}, people: {}, ...got };

}


export async function saveAnswers(dir, kept) {

    const path = fileOf(dir);
    await mkdir(join(dir, "v2"), { recursive: true });
    await writeFile(path + ".tmp", gzipSync(JSON.stringify(kept)));
    await rename(path + ".tmp", path);

}


// ---------------------------------------------------------------- asking

// Asks for everything that is due and puts it into `kept` (loadAnswers). `S`: this hour's snapshot;
// `patches`: the API's list, when the job already has it.
// -> {calls, took: {part: seconds}, stale: what didn't come, old: what hasn't for over a day}
export async function askAnswers(kept, { S, patches, base, apiKey, now = Math.floor(Date.now() / 1000), limit = LIMIT, log = () => {} }) {

    // the skill orders, many and slow, wait for all the others, but one place is always theirs
    const over = AbortSignal.timeout(limit * 1000), gate = makeGate(AT_ONCE), most = makeGate(AT_ONCE - 1), took = {}, stale = [];
    // a busy API may say "come back in a minute": never longer than there is
    const pause = (ms) => new Promise((r) => {

        const t = setTimeout(r, ms);
        over.addEventListener("abort", () => (clearTimeout(t), r()), { once: true });

    });
    const client = makeClient({ base, apiKey, tries: 1, pause, log, fetchImpl: (url, init) => fetch(url, { ...init, signal: over }) });
    const late = "out of time", inTime = (ask) => (...x) => (over.aborted ? Promise.reject(new Error(late)) : ask(...x));
    const api = Object.fromEntries(["get", "gql"].map((k) => [k, (...x) => most(() => gate(() => inTime(client[k])(...x)))]));
    const patient = { get: (...x) => gate(() => inTime(client.get)(...x), true) };

    // One part of the work: a failure is told and goes no further. A part that failed comes back sooner than
    // one just asked, but not first: one that always fails must not hold up the others
    const part = async (name, work) => {

        const from = Date.now();
        await work().then(() => (kept.asked[name] = now)).catch((e) => {

            stale.push(`${name}: ${e.message}`);
            if(e.message !== late)
                kept.asked[name] = Math.max(kept.asked[name] || 0, now - TURNS / 2 * 3600);

        });
        took[name.split("/")[0]] = Math.max(took[name.split("/")[0]] || 0, (Date.now() - from) / 1000);

    };
    // `got` takes the place of the last answer, unless it holds nothing, or under half of the last one's `n`
    // things: that is a fault more often than news. After a day it counts as news
    const settle = (name, got, n) => {

        const old = kept.parts[name];
        if(!n || (old && n < old.n / 2 && now - old.at < DAY))
            throw new Error(`only ${n} came, ${old?.n ?? "none"} the last time`);
        kept.parts[name] = { at: now, n, got };

    };

    await Promise.all([
        ...REGIONS.map(({ k }) => part(`ladder/${k}`, async () => {

            const pros = Object.fromEntries((S.pro?.players || []).map((p) => [p.account_id, p]));
            const rows = ((await api.get(`/v1/leaderboard/${k}`))?.entries || []).map((e) => wantedRow(e, pros));
            await nameHeroes(rows, api, kept.parts[`ladder/${k}`]?.got, now);
            settle(`ladder/${k}`, rows, rows.length);

        })),
        part("patches", async () => {

            const pile = patchPile(patches || await api.get("/v1/patches"), PATCHES).filter((p) => isFinite(p.t));
            settle("patches", pile, pile.length);

        }),
        ...due(kept, "typical", ["brawl", ...RANK_GROUPS.map((g) => g.key)]).map((key) => part(`typical/${key}`, () => typical(api, settle, key))),
        winning(api, settle, part, kept, S, now),
        ...due(kept, "skills", S.general.groups.all.heroes.map((h) => h.hero_id).filter((id) => S.assets.heroes[id])).map((id) => part(`skills/${id}`, async () => {

            const rows = await patient.get("/v1/analytics/ability-order-stats", skillQuery(id)), orders = skillOrders(rows);
            // a new hero may have none yet, and that is an answer
            if(!orders && !kept.parts[`skills/${id}`])
                kept.parts[`skills/${id}`] = { at: now, n: 0, got: null };
            else
                settle(`skills/${id}`, orders, orders ? rows.length : 0);

        })),
    ]);
    // two weeks old it says nothing about the game now: the page asks for itself again
    for(const [name, p] of Object.entries(kept.parts))
        if(now - p.at > 14 * DAY)
            delete kept.parts[name];
    // what has not come for a day is worth a look: the pages still show it
    const old = Object.entries(kept.parts).filter(([, p]) => now - p.at > DAY).map(([name, p]) => `${name} is ${Math.round((now - p.at) / 3600)} h old`);
    return { calls: client.calls(), took, stale, old };

}


// Those of `list` whose turn it is, asked longest ago first: a sixth, and a third while some were never asked
function due(kept, folder, list) {

    const at = (x) => kept.asked[`${folder}/${x}`] || 0, order = [...list].sort((a, b) => at(a) - at(b));
    return order.slice(0, Math.ceil(list.length / (list.every(at) ? TURNS : TURNS / 2)));

}


// Typical players of every hero in one rank group, or in street brawl, which has no ranks
async function typical(api, settle, key) {

    const g = RANK_GROUPS.find((x) => x.key === key), ranked = g && key !== "all";
    const rows = await api.get("/v1/analytics/player-stats/metrics", { bucket: "hero", game_mode: g ? "normal" : "street_brawl", match_mode: "ranked,unranked",
        min_average_badge: ranked ? g.min : undefined, max_average_badge: ranked ? g.max : undefined });
    // only what the scores read
    const got = rows.filter((r) => r.bucket != null).map((r) => ({ bucket: r.bucket,
        ...Object.fromEntries(METRICS.map(({ metric }) => [metric, Object.fromEntries(LEVELS.map((l) => ["percentile" + l, r[metric]?.["percentile" + l] ?? null]))])) }));
    settle(`typical/${key}`, got, got.filter((r) => r.net_worth_per_min.percentile50 != null).length);

}


// The builds that win: the records (one call covers every hero), then what is in the builds they name and
// who made them. When a build's content doesn't come, all lists stay as they were.
async function winning(api, settle, part, kept, S, now) {

    const players = S.pro?.players || [], eternus = RANK_GROUPS.find((g) => g.key === "eternus"), before = { ...kept.parts };
    // in the order they are asked the first time: a hero's own list needs the first two
    const asks = { eternus: { min_average_badge: eternus.min, max_average_badge: eternus.max, min_matches: BUILD_MIN.eternus } };
    for(const [g, test] of Object.entries(GROUPS))
        asks[g] = { account_ids: players.filter(test).map((p) => p.account_id).join(","), min_matches: BUILD_MIN.pro };
    await Promise.all(due(kept, "records", Object.keys(asks)).map((g) => part(`records/${g}`, async () => {

        // nobody in the group: no builds either, and nothing to ask
        if(asks[g].account_ids === "")
            return void (kept.parts[`records/${g}`] = { at: now, n: 0, got: [] });
        const rows = await api.get("/v1/analytics/hero-build-stats", { game_mode: "normal", ...asks[g] });
        settle(`records/${g}`, contenders(rows), rows.length);

    })));

    // what is in the builds now named, for those not known yet or read long ago
    const need = named(kept, S), read = need.filter((id) => !(now - kept.contents[id]?.at < BUILD_FRESH));
    await part("builds", async () => {

        const got = {};
        const asking = cut(read, BUILDS_A_CALL).map((ids) => api.gql(`{ ${ids.map((id) => `b${id}: hero_builds(where: {build_id: ${id}, only_latest: true}, limit: 1) { ${BUILD_FIELDS} }`).join(" ")} }`)
            .then((x) => ids.forEach((id) => (got[id] = x[`b${id}`][0]?.hero_build || null))));
        const bad = (await Promise.allSettled(asking)).find((x) => x.status === "rejected");
        // a build taken down has no content, and the lists leave it out, as the page does. Many at once is a fault
        const gone = Object.values(got).filter((b) => !b).length;
        if(gone > 4 && gone > Object.keys(got).length / 2)
            throw new Error(`${gone} builds came back empty`);
        for(const [id, build] of Object.entries(got))
            kept.contents[id] = { at: now, build };
        if(bad)
            throw bad.reason;

    });
    // a new one is missing: the last run's lists are whole, this one's aren't
    if(need.some((id) => !kept.contents[id]) && before["records/eternus"])
        for(const g of ["eternus", ...Object.keys(GROUPS)])
            before[`records/${g}`] && (kept.parts[`records/${g}`] = before[`records/${g}`]);

    const inUse = new Set(named(kept, S));
    for(const id of Object.keys(kept.contents))
        if(!inUse.has(Number(id)))
            delete kept.contents[id];

    // the authors' names and ranks; one that doesn't come leaves the last ones
    const asked = [];
    const authors = [...new Set(Object.values(kept.contents).map((c) => c.build?.author_account_id).filter(Boolean))].sort((a, b) => a - b);
    kept.people = Object.fromEntries(authors.map((id) => [id, kept.people[id] || {}]));
    for(const [kind, of] of [["steam", (x) => authorsOf(x, [])], ["rank", (x) => authorsOf([], x)]])
        for(const ids of cut(authors, PEOPLE_A_CALL))
            asked.push(part(`authors/${kind}`, async () => Object.entries(of(await api.get(`/v1/players/${kind}`, { account_ids: ids.join(",") }))).forEach(([id, x]) => Object.assign(kept.people[id] || {}, x))));
    await Promise.all(asked);

}


// Of all records only those a list can show: each hero's best (the hero's file may skip up to three of the
// pros' for being in the Eternus list), and the best of all
function contenders(rows) {

    const heroes = [...new Set(rows.map((r) => r.hero_id))];
    const best = new Set([...groupPicks(rows).map((r) => r.hero_build_id), ...heroes.flatMap((h) => winners(rows, h, 5).map((r) => r.hero_build_id))]);
    return rows.filter((r) => best.has(r.hero_build_id)).map(({ hero_id, hero_build_id, wins, matches, players }) => ({ hero_id, hero_build_id, wins, matches, players }));

}


const recordsOf = (kept, g) => kept.parts[`records/${g}`]?.got;

// The records of every list: {builds: {hero: {file, pro, e6, dlns}}, wins: {pro, e6, dlns}}
function lists(kept, S) {

    const top = recordsOf(kept, "eternus"), groups = Object.keys(GROUPS), builds = {}, wins = {};
    for(const id of Object.keys(S.assets.heroes).map(Number)) {

        const of = {};
        if(top && recordsOf(kept, "pro"))
            of.file = heroPicks(top, recordsOf(kept, "pro"), id);
        for(const g of groups)
            if(recordsOf(kept, g))
                of[g] = groupPicks(recordsOf(kept, g), id);
        builds[id] = of;

    }
    for(const g of groups)
        if(recordsOf(kept, g))
            wins[g] = groupPicks(recordsOf(kept, g));
    return { builds, wins };

}


// The ids of every build a list names
function named(kept, S) {

    const { builds, wins } = lists(kept, S);
    return [...new Set([...Object.values(builds).flatMap((of) => Object.values(of)), ...Object.values(wins)].flat().map((r) => r.hero_build_id))].sort((a, b) => a - b);

}


// ---------------------------------------------------------------- for the files

// What `kept` holds, as pack() in next/data/v2.js takes it, with the Night Shift's `people` (dlns-players.json)
export function answersOf(kept, S, people = []) {

    const from = (folder) => Object.fromEntries(Object.entries(kept.parts).filter(([name]) => name.startsWith(folder + "/")).map(([name, p]) => [name.slice(folder.length + 1), p.got]));
    // a list is left out while a build on it was never read, or it would say that there is none
    const read = (rows) => (rows.some((r) => !kept.contents[r.hero_build_id]) ? null : rows.filter((r) => kept.contents[r.hero_build_id].build).map((r) => describeBuild(S, r, kept.contents[r.hero_build_id].build, kept.people)));
    const { builds, wins } = lists(kept, S), open = (of) => Object.fromEntries(Object.entries(of).map(([k, rows]) => [k, read(rows)]).filter(([, list]) => list));
    return { ladders: from("ladder"), typical: from("typical"), patches: kept.parts.patches?.got, people, orders: from("skills"), wins: open(wins),
        builds: Object.fromEntries(Object.entries(builds).map(([id, of]) => [id, open(of)]).filter(([, of]) => Object.keys(of).length)) };

}
