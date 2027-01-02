// The page's data code (deadlock/next/data/) on a fake API, and its papers against what the two older pages said there (was.mjs):
//   - the snapshot: the newest file whatever its age, why nothing loaded, and how old it says it is,
//   - the times in API addresses, lookups by id and slug, every kind of Steam id or link, a name search,
//   - the heroes at every rank and the items by type, tier and order, cell by cell; each item's record,
//   - a hero's file: every number and name of the flat site's hero page, for every hero, two of them at every rank,
//   - the pros' report, the ladder, the projector's reels, row by row; the patch notes, every line once,
//   - one player's whole file, and every number of the flat site's seven tabs with six filters,
//   - a match's file, and every number of the three.js office's sheets on the new ones,
//   - a failed search or a failed part of a file is told apart from "nothing there".
//
//   node dev/deadlock/data.mjs

import {spawn} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {isDeepStrictEqual} from "node:util";
import {fileURLToPath, pathToFileURL} from "node:url";
import {NOW, recording} from "./was.mjs";

// the recording's moment and place, for everything here and in the fake API
process.env.TZ = "UTC";
Date.now = () => NOW * 1000;

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, "../..");
const load = (file) => import(pathToFileURL(path.join(site, file)));
const port = 8890 + Math.floor(Math.random() * 100);
const base = `http://127.0.0.1:${port}`;
let failed = 0, passed = 0;
// where what is there now differs from what was there, or null; new fields don't count
function lacks(now, was, at = "") {

    if(was === null || typeof was !== "object")
        return Object.is(now ?? null, was) ? null : `${at} is ${JSON.stringify(now)}, was ${JSON.stringify(was)}`;
    if(Array.isArray(was) && was.length !== now?.length)
        return `${at} has ${now?.length} entries, had ${was.length}`;
    for(const k of Object.keys(was)) {

        const lost = lacks(now?.[k], was[k], at ? `${at}.${k}` : k);
        if(lost)
            return lost;

    }
    return null;

}
const count = (x) => (x && typeof x === "object" ? Object.values(x).reduce((n, y) => n + count(y), 0) : 1);
// what an older page said there (was.mjs)
const said = recording();
const expect = (ok, msg) => (ok ? passed++ : (failed++, console.error("FAIL:", msg)));
const same = (a, b, msg) => expect(isDeepStrictEqual(a, b), msg);
const until = async (done) => {

    for(let n = 0; !done() && n < 2000; n++)
        await new Promise((r) => setTimeout(r, 5));

};
// a hero's records asked live, as the page does with the whole snapshot in hand: {orders, builds, changes}, promises
const records = (neu, S, api, cache, id) => neu.herofile.heroRecords({api, cache, withPros: async () => ({S})}, {S, L: neu.lookups.makeLookups(S), names: []}, id).live;

const mock = spawn(process.execPath, [path.join(here, "mock-api.mjs"), String(port)], {stdio: "ignore", env: {...process.env, NOW: String(NOW)}});
await new Promise((r) => setTimeout(r, 500));

try {

    const core = await load("deadlock/core.js");
    const neu = {client: await load("deadlock/next/data/client.js"), cache: await load("deadlock/next/data/cache.js"), lookups: await load("deadlock/next/data/lookups.js"),
        players: await load("deadlock/next/data/players.js"), dossier: await load("deadlock/next/data/dossier.js"), snapshot: await load("deadlock/next/data/snapshot.js"),
        herofile: await load("deadlock/next/data/herofile.js"), orders: await load("deadlock/next/data/orders.js"), reels: await load("deadlock/next/data/reels.js")};
    // links from before the office: only the forms the flat site alone knew change
    {

        const {forward} = await load("deadlock/next/data/oldlinks.js");
        const to = (hash, search = "") => forward(hash, search).to;
        same(["", "#/", "#/heroes?rank=high", "#/players/ane%2Fmo", "#/player/12?tab=laning"].map((h) => to(h)), [null, null, null, null, null], "old links: a good address is changed");
        same([to("", "?id=12"), to("#/heroes", "?id=12"), to("#heroes"), to("#/hero/lash/?rank=low"), to("#/players?q=76561197960265740"), to("#/players?q=An%20e"), to("#/players?q="), to("#/player/76561197960265740?tab=laning"), to("#/player/bob?tab=laning")],
            ["#/player/12", null, "#/heroes", "#/hero/lash?rank=low", "#/player/12", "#/players/An%20e", null, "#/player/12?tab=laning", "#/players/bob"], "old links: one leads elsewhere");
        same([forward("#/players?q=Lash").name, forward("#/players?q=12").name], ["Lash", null], "old links: a searched hero's name is lost");

    }
    // the plan on the map table: an old one comes back to the letter, a new one has everyone beside the map, and a board that doesn't know `off` may move them
    {

        const {freshPieces, readPlan, writePlan} = await load("deadlock/next/data/plan.js");
        const pool = Array.from({length: 20}, (_, i) => i + 1), kept = new Map(), storage = {getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v)}, now = () => JSON.parse(kept.get("dl-board-v1"));
        same(readPlan(storage, pool).pieces.map((p) => p.off), Array(12).fill(true), "plan: a first visit finds heroes on the map");
        const old = {toks: freshPieces(pool).map((p, i) => ({h: 20 - i, x: +(i / 12).toFixed(4), y: 0.5})), ink: [{k: "pen", c: "t1", p: [[0.1, 0.2], [0.3, 0.4]]}, {k: "pin", c: "silver", p: [[0.5, 0.5]]}]};
        kept.set("dl-board-v1", JSON.stringify(old));
        const plan = readPlan(storage, pool);
        same(plan.pieces.some((p) => p.off), false, "plan: heroes of an old plan stand beside the map");
        writePlan(storage, plan);
        same(now(), old, "plan: an old plan changes on the way through");
        const rows = freshPieces(pool);
        Object.assign(plan.pieces[3], {x: rows[3].x, y: rows[3].y, off: true});
        writePlan(storage, plan);
        same([now().toks[3].off, readPlan(storage, pool).pieces.map((p) => !!p.off).indexOf(true)], [1, 3], "plan: a hero beside the map doesn't stay there");
        const moved = now();
        moved.toks[3].x = 0.77;
        kept.set("dl-board-v1", JSON.stringify(moved));
        same(readPlan(storage, pool).pieces[3].off, undefined, "plan: a hero another board has moved stands beside the map");

    }
    // a match on the map table (match/play.js): between two samples everyone is on their way in a straight line, over a gap nobody can explain nobody is, and whoever
    // wasn't seen for long stands nowhere; its timeline and its words agree with the board (match/board.js)
    {

        const {motionOf, timelineOf, leadAt, nowAt, STALE} = await load("deadlock/next/match/play.js"), {boardAt} = await load("deadlock/next/match/board.js"), {spread} = await load("deadlock/next/crowd.js");
        const {graph, moment, turnLabel} = await load("deadlock/next/papers/matchplay.js");
        const end = 100, line = (f) => Float32Array.from({length: (end + 1) * 2}, (_, i) => f(i >> 1)?.[i % 2] ?? NaN);
        const B = {end, people: [{slot: 1, team: 0, hero: 1}, {slot: 7, team: 1, hero: 2}], dead: [[[40, 50]], []], fell: [{k: "1:1", t: 60, by: 0}], boss: [{t: 80, by: 1}], kills: [{t: 40, by: 1}], events: [39, 60, 80],
            pos: [line((s) => (s >= 40 && s < 52 ? null : [0.2 + s * 0.001, 0.5])), line((s) => ((s > 20 && s < 23) || (s > 30 && s < 60) ? null : s < 70 ? [0.5, 0.4 + s * 0.002] : [0.9, 0.9]))]};
        const at = motionOf(B), near = (p, x, y) => Math.hypot(p.x - x, p.y - y) < 1e-4;
        for(let t = 0; t <= end; t++) {

            const a = at(t), b = boardAt(B, t).pieces;
            expect(a.every((p, i) => p.dead === b[i].dead && p.respawn === b[i].respawn && (p.x == null || p.age || (t > 20 && t < 23) || near(p, b[i].x, b[i].y))), `play: at ${t} s someone stands elsewhere than on the board: ${JSON.stringify([a, b])}`);

        }
        expect(near(at(10.5)[0], 0.2105, 0.5) && near(at(21.5)[1], 0.5, 0.443), "play: between two samples nobody is halfway");
        same([at(32)[1].age, at(30 + STALE)[1].x != null, at(31 + STALE)[1].x, at(69.9)[1].y < 0.6], [2, true, null, true], "play: someone not seen for long still has a place, or runs across the map in a second");
        same([at(45)[0].dead, near(at(45)[0], 0.239, 0.5), at(50)[0].x, at(52)[0].dead], [true, true, null, false], "play: the dead don't lie where they fell, or are back before anyone saw them");
        const fight = {start: 38, end: 41, list: [{t: 38, team: 1, slot: 7, killer: 1}, {t: 41, team: 0, slot: 1, killer: 7}], lost: [1, 1], winner: 1}, alone = {start: 70, end: 70, list: [{t: 70, team: 1, slot: 7, killer: 1}], lost: [0, 1], winner: null};
        const F = {won: 1, board: B, graph: {end, lead: [[20, 1000], [60, -3000], [100, -9000]]}, A: {won: 1, fights: [fight, alone], objectives: [{t: 60, by: 0, name: "Guardian"}, {t: 80, by: 1, name: "Mid Boss", boss: true, stolen: true}], turn: {from: 20, to: 60, gain: 4000, sure: "sure", fights: [fight]}}};
        const T = timelineOf(F), says = (t) => moment(nowAt(T, t), leadAt(T, t), (s) => ({1: "Haze", 7: "Lash"})[s] || "");
        same([T.up, T.lead.at(-1), leadAt(T, 40), T.best.t], [1, [100, 9000], -1000, 38], "play: the winner isn't above the line, or the lead between two samples is wrong");
        same([says(10), says(34), says(39), says(42), says(61), says(71), says(82), says(95)], ["Hidden King about 500 souls ahead", "A fight begins", "Fight: Hidden King 1, Archmother 0", "Fight: Hidden King 1, Archmother 1", "Hidden King takes a Guardian", "Lash falls to Haze", "Archmother steals the Mid Boss", "Archmother about 8.3k souls ahead"], "play: a moment is told wrong");
        expect(/Decided 0:20 to 1:00, \+4\.0k souls/.test(turnLabel(T)) && (graph(T).match(/class="f /g) || []).length === 3 && (graph(T).match(/class="o /g) || []).length === 2, "play: the timeline lacks a fight, what fell or the stretch that decided it");
        // without the analysis the kills and what fell are still there
        const bare = timelineOf({won: null, board: B, graph: null, A: null});
        same([bare.fights.length, bare.fell.map((o) => o.name), moment(nowAt(bare, 61), leadAt(bare, 61), () => ""), moment(null, null, () => "")], [1, ["Guardian", "Mid Boss"], "Hidden King takes a Guardian", ""], "play: without its analysis a match has no timeline");
        // twelve on one spot, in the middle and in a corner: all apart, on the map, each team on its own side, the same every time
        for(const [x, y] of [[300, 300], [2, 2]]) {

            const crowd = () => Array.from({length: 12}, (_, i) => ({x: x + i % 3, y: y + i % 4, team: i < 6 ? 0 : 1, k: 1, dx: 0, dy: 0})), one = crowd(), two = crowd(), how = {size: 40, wide: 600, high: 667};
            spread(one, how);
            spread(two, how);
            const least = Math.min(...one.flatMap((p, i) => one.slice(0, i).map((q) => Math.hypot((p.x + p.dx - q.x - q.dx) / 0.94, (p.y + p.dy - q.y - q.dy) / 1.16) / ((p.size + q.size) * 20)))), mean = (team) => one.filter((p) => p.team === team).reduce((n, p) => n + p.dy, 0);
            expect(least > 0.75 && one.every((p) => p.x + p.dx > 10 && p.y + p.dy > 10) && mean(0) > mean(1), `play: in a crowd at ${x}, ${y} two stand at ${least.toFixed(2)} of the room they need`);
            same(one, two, "play: the same crowd comes apart another way");

        }

    }
    // ink drawn on a match on the old board is carried over once, and the original is left alone
    {

        const {readMatchInk, keepMatchInk} = await load("deadlock/next/data/plan.js");
        const line = [{t: "pen", c: "red", p: [[0.1, 0.2], [0.3, 0.4]]}], old = JSON.stringify({7: {ink: line, at: 1}});
        const kept = new Map([["dl-board-matches-v1", old]]);
        const storage = {getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k)};
        same(readMatchInk(storage, 7), line, "ink: a match's old ink is not there");
        keepMatchInk(storage, 7, []);
        same([readMatchInk(storage, 7), readMatchInk(storage, 8), kept.get("dl-board-matches-v1")], [[], [], old], "ink: wiped ink comes back, or the original changed");
        keepMatchInk(storage, 8, line);
        keepMatchInk(storage, 8, []);
        same(kept.has("dl-office-match-ink-8"), false, "ink: an empty match is kept");

    }
    // the page needs nothing outside next/ but core.js, which it shares with the data job, and lib/
    {

        const next = path.join(site, "deadlock/next");
        const strays = fs.readdirSync(next, {recursive: true}).filter((f) => f.endsWith(".js")).flatMap((f) => [...fs.readFileSync(path.join(next, f), "utf8").matchAll(/(?:from|import\()\s*"(\.[^"]+)"/g)]
            .map((m) => path.relative(next, path.resolve(next, path.dirname(f), m[1]))).filter((to) => to.startsWith("..") && !/^\.\.[\\/](core\.js|\.\.[\\/]lib[\\/])/.test(to)).map((to) => `${f} -> ${to}`));
        same(strays, [], "the page imports a file from outside next/");

    }
    const dlns = JSON.parse(fs.readFileSync(path.join(site, "deadlock/dlns-players.json"), "utf8"));

    // a snapshot both codes read, built once from the fake API
    const S = await core.buildSnapshot({api: core.makeClient({base}), db: {matches: {}, cursor: {}}, dlns, proDays: 2, generalDays: 7, wiki: `${base}/api.php`});
    console.log(`snapshot: ${Object.keys(S.assets.heroes).length} heroes, ${Object.keys(S.assets.items).length} items`);

    // ------------------------------------------------ the client
    {

        const oldApi = core.makeClient({base}), newApi = neu.client.makeClient({base});
        same(await newApi.get("/v1/players/steam", {account_ids: [1, 2], gone: null}), await oldApi.get("/v1/players/steam", {account_ids: [1, 2], gone: null}), "client: a GET answers differently");
        same(neu.client.query({ids: [1, 2], order: {each: [3, 4]}, x: ""}), "ids=1%2C2&order=3&order=4", "client: query parameters are written differently");
        // a busy answer is retried, a 404 is an ApiError with its status
        let n = 0;
        const flaky = neu.client.makeClient({base: "http://x", pause: async () => {}, fetchImpl: async () => (++n < 3 ? {ok: false, status: 429, headers: new Map()} : {ok: true, json: async () => ({fine: true})})});
        same(await flaky.get("/a"), {fine: true}, "client: a 429 is not retried");
        const gone = neu.client.makeClient({base: "http://x", fetchImpl: async () => ({ok: false, status: 404, text: async () => "no"})});
        const err = await gone.get("/b").catch((e) => e);
        expect(err instanceof neu.client.ApiError && err.status === 404, "client: a 404 does not throw an ApiError with status 404");

    }

    // ------------------------------------------------ the line-up
    // each row of the flat site's table and of the new list as its cells' text (the flat site's bars and arrows are the
    // same text); each hero of the flat site's tier rows and of the new line as "name rate tier"
    {

        const hl = await load("deadlock/next/data/heroline.js");
        const {listPaper} = await load("deadlock/next/papers/heroes/list.js"), {steps, countLine} = await load("deadlock/next/papers/heroes/line.js");
        const snaps = [["fake API", S]];
        const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
        const rowsOf = (html) => [...html.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g)].flatMap((b) => [...b[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map((c) => text(c[1]))));
        same(hl.RANKS.map((r) => [r.key, r.label]), core.RANK_GROUPS.map((g) => [g.key, g.key === "all" ? "All ranks" : g.label]), "line-up: the ranks differ from the hourly job's");
        let cells = 0;
        for(const [from, snap] of snaps) {

            const H = neu.lookups.makeLookups(snap).hero;
            for(const {key: rank} of hl.RANKS) {

                const line = hl.heroLine(snap, H, rank);
                for(const sort of [undefined, "name", "tier", "wr", "pick", "ban", "kda", "nw", "dmg", "games", "nonsense"])
                    for(const dir of [undefined, "asc", "desc"]) {

                        const q = {...(rank === "all" ? {} : {rank}), ...(sort ? {sort} : {view: "table"}), ...(dir ? {dir} : {})};
                        const state = hl.lineState(new URLSearchParams(q).toString());
                        expect(state.list && state.rank === rank, `line-up ${from}: ${JSON.stringify(q)} does not open the list at that rank`);
                        const a = said(`line-up ${JSON.stringify(q)}`), b = rowsOf(listPaper(line, state));
                        cells += a.flat().length;
                        const at = a.findIndex((r, i) => !isDeepStrictEqual(r, b[i]));
                        expect(a.length > 20 && a.length === b.length && at < 0, `line-up ${from} ${JSON.stringify(q)}: row ${at} is ${JSON.stringify(b[at])}, was ${JSON.stringify(a[at])}`);

                    }
                const was = said(`line-up ${rank}, in tiers`);
                // (name and rate as they stand on the stone, step by step; the same whoever many stand beside each other)
                const stood = (most, even) => [...steps(line, {most, even}).matchAll(/<strong>([\d.]+)<small>%<\/small>.*?<\/strong><b>(.*?)<\/b>/g)].map(([, rate, name]) => `${text(name)} ${rate}%`);
                same(stood(14, true), was, `line-up ${from} ${rank}: the line stands in another order, or shows other rates, than the flat site's tiers`);
                same(stood(4, false), was, `line-up ${from} ${rank}: another order on a phone`);
                const head = said(`line-up ${rank}, head`);
                same(countLine(line), head, `line-up ${from} ${rank}: the count reads differently`);

            }

        }
        // a hero is found by any part of the name, the start of a word first
        const names = ["Lady Geist", "Mo & Krill", "Grey Talon", "The Doorman", "Lash"].map((name) => ({name}));
        const find = (t) => hl.findInLine(names, t).map((r) => r.name).join();
        same([find("la"), find("mo&"), find("TALON"), find("door"), find("zz"), find(" ")], ["Lady Geist,Lash", "Mo & Krill", "Grey Talon", "The Doorman", "", ""], "line-up: a typed name finds the wrong hero");
        expect(hl.heroLine({assets: {heroes: {}}}, () => null) === null, "line-up: a snapshot with no hero numbers is not told apart");
        // the steps: S+ stands with S, nobody is lost, lines are even or full, and the 50% line is before the first who loses more than they win
        const stands = [["S+", 0.56], ["S", 0.54], ["A", 0.52], ["B", 0.502], ["B", 0.498], ["B", 0.497], ["D", 0.45]].map(([tier, win_rate], hero_id) => ({tier, win_rate, hero_id}));
        same(hl.stepsOf(stands).map((x) => x.step + x.rows.map((r) => r.hero_id).join("")), ["S01", "A2", "B345", "D6"], "line-up: the wrong heroes on a step");
        same([hl.firstUnder(stands), hl.firstUnder(stands.slice(0, 3)), hl.firstUnder(stands.slice(4))], [4, null, null], "line-up: the 50% line stands elsewhere");
        same([hl.linesOf(stands, 5, true), hl.linesOf(stands, 5, false), hl.linesOf(stands, 9, true)].map((ls) => ls.map((l) => l.length)), [[4, 3], [5, 2], [7]], "line-up: heroes beside each other");
        // the address keeps what it was given
        same(hl.lineAddress(hl.lineState("rank=high&view=table&sort=ban&dir=asc")), "#/heroes?rank=high&view=table&sort=ban&dir=asc", "line-up: the address changes on the way through");
        same(hl.lineAddress(hl.lineState("rank=nobody&view=grid")), "#/heroes", "line-up: an unknown rank is not all ranks");
        console.log(`line-up: ${cells} cells of the full list and every place in the line match the flat site`);

    }

    // ------------------------------------------------ the evidence shelf
    // every row of the flat site's #/items (each type, tier and sort) against the register off the hook, cell by
    // cell (an item's marks are part of its name cell in both), and every value of a row on its bag's card
    {

        const it = await load("deadlock/next/data/items.js"), ip = await load("deadlock/next/papers/items.js");
        const snaps = [["fake API", S]];
        const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
        const rowsOf = (html) => [...html.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g)].flatMap((b) => [...b[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map((c) => text(c[1]))));
        let cells = 0;
        for(const [from, snap] of snaps) {

            const I = neu.lookups.makeLookups(snap).item;
            const rows = it.itemRows(snap, I);
            for(const slot of ["all", "weapon", "vitality", "spirit"])
                for(const tier of ["all", "1", "2", "3", "4"])
                    for(const sort of [undefined, ...it.SORTS])
                        for(const dir of [undefined, "asc"]) {

                            const q = {...(slot === "all" ? {} : {slot}), ...(tier === "all" ? {} : {tier}), ...(sort ? {sort} : {}), ...(dir ? {dir} : {})};
                            const state = it.shelfState(new URLSearchParams({...q, view: "list"}).toString());
                            const a = said(`shelf ${JSON.stringify(q)}`), b = rowsOf(ip.listPaper(rows, state, snap.general.window?.days ?? 7));
                            cells += a.flat().length;
                            const at = a.findIndex((r, i) => !isDeepStrictEqual(r, b[i]));
                            expect(a.length === b.length && at < 0, `shelf ${from} ${JSON.stringify(q)}: row ${at} is ${JSON.stringify(b[at])}, was ${JSON.stringify(a[at])}`);

                        }
            // each bag's card carries every value of its row in the flat site's table
            for(const r of said("shelf {}")) {

                const item = rows.find((x) => r[0] === [x.name, ...x.tags.map((t) => t.t)].join(" "));
                const card = item && text(ip.tagCard(item));
                expect(card && r.slice(1).every((v) => card.includes(v.replace(/^.*?(\d)/, "$1"))) && item.tags.every((t) => card.includes(t.t)), `shelf ${from}: the card of ${r[0]} lacks a value of ${JSON.stringify(r)}`);

            }
            expect(rows.length === Object.keys(snap.assets.items).filter((id) => snap.general.items.some((x) => String(x.item_id) === id)).length, `shelf ${from}: not every item with numbers has a bag`);

        }
        same(it.shelfAddress(it.shelfState("slot=spirit&tier=3&view=list&sort=wr&dir=asc&find=kev")), "#/items?slot=spirit&tier=3&view=list&sort=wr&dir=asc&find=kev", "shelf: the address changes on the way through");
        same(it.shelfAddress(it.shelfState("slot=nope&tier=9&sort=x")), "#/items", "shelf: unknown filters are not the defaults");
        // an old address that sorts the items table opens the list; hanging it up leaves the shelf, not the list again
        const sorted = it.shelfState("slot=spirit&sort=wr&dir=asc");
        same([sorted.list, sorted.sort, sorted.dir, it.shelfAddress({...sorted, list: false})], [true, "wr", "asc", "#/items?slot=spirit&view=shelf&sort=wr&dir=asc"], "shelf: an old sorted address does not open the list");
        same(it.shelfState("slot=spirit&view=shelf&sort=wr").list, false, "shelf: the hung up list opens again");
        const named = [{name: "Bullet Lifesteal"}, {name: "Slowing Bullets"}, {name: "Metal Skin"}, {name: "Diviner's Kevlar"}];
        same(["bullet", "bul", "kev", "skin", "zz", ""].map((t) => it.findItem(named, t)?.name ?? null), ["Bullet Lifesteal", "Bullet Lifesteal", "Diviner's Kevlar", "Metal Skin", null, null], "shelf: a typed name finds the wrong item");
        console.log(`shelf: ${cells} cells of the flat site's items table match the register, every row on its card`);

        // the shelf of index.html: every item once, at its price and type, the best first, a stone never lower than its board and higher for whoever wins more
        const {rackOf, over, spanOf, bests, calledBy, FIRST} = await load("deadlock/next/data/shelf.js"), sp = await load("deadlock/next/papers/shelf.js");
        for(const [from, snap] of snaps) {

            const I = neu.lookups.makeLookups(snap).item, rows = it.itemRows(snap, I), known = rows.filter((r) => it.TYPES.some((t) => t.k === r.slot) && it.TIERS.some((t) => t.k === String(r.tier)));
            const racks = [...it.TIERS.map((t) => rackOf(rows, {slot: "all", tier: t.k})), ...it.TYPES.map((t) => rackOf(rows, {slot: t.k, tier: "all"}))], ids = (list) => list.flatMap((x) => x.shelves.flatMap((s) => s.rows.map((r) => r.item_id))).sort((a, b) => a - b);
            const all = known.map((r) => r.item_id).sort((a, b) => a - b);
            same([ids(racks.slice(0, 4)), ids(racks.slice(4))], [all, all], `shelf ${from}: an item is missing, or stands there twice`);
            for(const x of racks) {

                const html = sp.shelves(x, I), stands = [...html.matchAll(/style="--p:([-\d.]+)"/g)].map((m) => Number(m[1]));
                const list = x.shelves.flatMap((s) => s.rows.map((r) => ({r, s}))), high = Math.max(...list.map(({r, s}) => over(r.win_rate, s.foot)), 0);
                expect(x.shelves.every((s) => s.rows.every((r, i) => !i || r.matches < 500 || r.win_rate <= s.rows[i - 1].win_rate)), `shelf ${from} ${x.key}: not the best first`);
                expect(stands.length === list.length && stands.every((p) => p >= 0) && high <= spanOf(rows) + 1e-9 && x.shelves.every((s) => s.foot <= 0.5), `shelf ${from} ${x.key}: a stone under its board, or higher than the shelf`);
                expect(x.by === "slot" || new Set(x.shelves.map((s) => s.foot)).size === 1, `shelf ${from} ${x.key}: the red line isn't as high on every shelf of one price`);
                expect(list.every(({r}) => sp.itemLine(r) && html.includes(`${(r.win_rate * 100).toFixed(1)}`) && html.includes(`href="#/item/${encodeURIComponent(r.slug)}"`)), `shelf ${from} ${x.key}: an item without its number or its file`);

            }
            for(const t of bests(rows).filter((t) => t.best))
                expect(rackOf(rows, {slot: "all", tier: t.k}).shelves.some((s) => s.rows[0] === t.best), `shelf ${from}: the best for ${t.label} isn't the first of its shelf`);

        }
        const some = [["Spirit Burn", 4, 0.56], ["Spirit Sap", 2, 0.48], ["Improved Spirit", 2, 0.5], ["Mystic Burst", 1, 0.49], ["Grit", 1, 0.9, 40], ["Extra Spirit", 1, 0.2], ["Thin Air", 1, 0.51]].map(([name, tier, win_rate, matches = 9000]) => ({name, tier, win_rate, matches, slot: "spirit"}));
        same([rackOf(some, it.shelfState("")).key, rackOf(some, it.shelfState("slot=spirit")).by, rackOf(some, it.shelfState("slot=spirit&tier=2")).shelves.map((s) => s.out)], [FIRST, "slot", [true, true, false]], "shelf: an address shows other shelves");
        same(rackOf(some, {slot: "all", tier: "1"}).shelves[2].rows.map((r) => r.name), ["Thin Air", "Mystic Burst", "Extra Spirit", "Grit"], "shelf: an item that forty players bought stands first");
        same([over(0.2, 0.44), over(0.9, 0.5)].map((v) => +v.toFixed(3)), [0, 12], "shelf: the scale has no ends");
        const calls = (t, tier) => calledBy(some, t, (r) => r.tier === tier).map((r) => r.name);
        same([calls("spirit", 4)[0], calls("spirit", 2)[0], calls("spirit sap", 4), calls("burn", 1), calls("grit", 4), calls("zz", 1), calls("", 1)], ["Spirit Burn", "Spirit Sap", ["Spirit Sap"], ["Spirit Burn"], ["Grit"], [], []], "shelf: a typed name calls others, or leaves the shelves that have it");

    }

    // ------------------------------------------------ an item's record
    // every item: the flat site's item page and the record as text: the kind line, every number of the strip,
    // the marks, what it does, and every cell of the heroes who buy it, in the same order; each order
    // of the heroes holds the same rows; an unknown name has no record; links to items lead to it
    {

        const it = await load("deadlock/next/data/items.js"), ir = await load("deadlock/next/papers/item.js"), ic = await load("deadlock/next/papers/itemcase.js");
        const parts = await load("deadlock/next/papers/file/parts.js");
        const snaps = [["fake API", S]];
        const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&ldquo;|&rdquo;/g, '"').replace(/\s+/g, " ").trim();
        const rowsOf = (html) => [...html.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g)].flatMap((b) => [...b[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map((c) => text(c[1]))));
        let items = 0, cells = 0;
        for(const [from, snap] of snaps) {

            const L = neu.lookups.makeLookups(snap);
            for(const id of Object.keys(snap.assets.items)) {

                const slug = L.item(id).slug;
                // null: no such page; else the strip's numbers and the heroes who buy it
                const was = said(`item ${slug}`), R = it.itemRecord(snap, L, slug);
                if(!R) {

                    expect(was === null, `record ${from}: ${slug} has no record but has the flat site`);
                    continue;

                }
                const now = text(ir.itemPaper(R, it.recordState("")));
                items++;
                // the strip's numbers and the head's facts
                const {strip, rows: a} = was;
                const values = strip.concat([R.item.name, Number(R.item.cost).toLocaleString("en-US")], R.tags.map((t) => t.t), R.item.desc ? [text(R.item.desc)] : []);
                const missing = values.filter((v) => !now.includes(v));
                expect(!missing.length, `record ${from} ${slug}: lacks ${JSON.stringify(missing)} (was ${JSON.stringify(strip)})`);
                const b = rowsOf(ir.itemPaper(R, it.recordState("")));
                cells += a.flat().length;
                same(b, a, `record ${from} ${slug}: the heroes read differently from the flat site`);
                // the same in the new look (itemcase.js): the rate, and every hero's
                const fresh = text(ic.itemPaper(R, it.recordState(""), L.hero)), rates = [...(R.row ? [R.row.win_rate] : []), ...R.heroes.map((x) => x.wr)].map((x) => (x * 100).toFixed(1));
                expect(rates.every((x) => fresh.includes(x)) && R.heroes.every((x) => fresh.includes(x.name)), `record ${from} ${slug}: the new file lacks a win rate or a hero`);
                expect(!R.row || R.peers.includes(R.row) && R.peers.every((r, i) => r.slot === R.item.slot && r.tier === R.item.tier && (!i || r.win_rate <= R.peers[i - 1].win_rate)) && (R.peers.length < 3 || fresh.includes(`${R.peers.indexOf(R.row) + 1} of ${R.peers.length} by games won`)), `record ${from} ${slug}: its place among its like is wrong`);
                for(const sort of it.RECORD_SORTS)
                    for(const dir of ["asc", "desc"]) {

                        const c = rowsOf(ir.itemPaper(R, {sort, dir}));
                        same([...c].map(String).sort(), [...b].map(String).sort(), `record ${from} ${slug} ${sort} ${dir}: other rows`);

                    }

            }

        }
        expect(it.itemRecord(S, neu.lookups.makeLookups(S), "no-such-item") === null, "record: an unknown name has a record");
        same(it.recordAddress("metal-skin", it.recordState("sort=wr&dir=asc")), "#/item/metal-skin?sort=wr&dir=asc", "record: the address changes on the way through");
        same(it.recordAddress("metal-skin", it.recordState("sort=nope")), "#/item/metal-skin", "record: an unknown order is not the default");
        same(parts.itemLink(() => ({slug: "metal-skin"}), 7), "#/item/metal-skin", "record: an item named in a file doesn't lead to its record");
        expect(items > 0, "record: no item had a record");
        console.log(`record: ${items} items read as the flat site's item page, ${cells} cells of their heroes`);

    }

    // ------------------------------------------------ the pros
    // every number and name of the flat site's Pro page, for every group, range and order and a picked hero, was in this report (and on
    // the three.js office's strip, typed from it): it still says the same, in the same order, with the same builds
    {

        const pr = await load("deadlock/next/data/pro.js"), {proWinningBuilds} = await load("deadlock/next/data/builds.js");
        const look = neu.lookups.makeLookups(S), cache = new Map();
        const ctx = {S, api: neu.client.makeClient({base}), live: (k, fn) => (cache.has(k) ? cache : cache.set(k, fn())).get(k)};
        const pickSlug = look.hero(S.pro.cohorts.pro.heroes[0]?.hero_id).slug;
        const cases = [...pr.GROUPS.flatMap((g) => pr.RANGES.map((r) => ({c: g.k, range: r.k}))), {c: "pro", range: "7", sort: "wr", dir: "asc"}, {c: "e6", range: "7", hero: pickSlug}, {c: "pro", range: "7", sort: "name"}];
        let values = 0, ids = 0;
        for(const q of cases) {

            const state = pr.proState(new URLSearchParams(q).toString()), R = pr.proReport(S, look, state), builds = R.matches ? await proWinningBuilds(ctx, R.key, R.accounts, R.pick) : [];
            const now = {R, builds, order: pr.sortHeroes(R.heroes, state).map((h) => h.slug)};
            const was = said(`pros ${JSON.stringify(q)}`), lost = lacks(now, was);
            values += count(was);
            ids += builds.length;
            expect(was.R.heroes.length > 0 && !lost, `pros ${JSON.stringify(q)}: ${lost}`);

        }
        same(pr.proAddress(pr.proState("c=e6&range=30&sort=wr&dir=asc&hero=haze")), "#/pro?c=e6&range=30&sort=wr&dir=asc&hero=haze", "pros: the address changes on the way through");
        same(pr.proAddress(pr.proState("c=nope&range=5")), "#/pro", "pros: unknown words are not the defaults");
        console.log(`pros: ${cases.length} reports say what the flat site's Pro page said (${values} values, ${ids} builds)`);

    }


    // ------------------------------------------------ the wanted wall
    // the flat site's Leaderboard, the whole ladder and one hero's: the same ranks, names, links (only a name with one account), shared
    // names, DLNS tags and top heroes, in the same order
    {

        const wd = await load("deadlock/next/data/wanted.js"), look = neu.lookups.makeLookups(S), api = neu.client.makeClient({base}), live = new Map();
        const ctx = {api, live: (k, fn) => (live.has(k) ? live : live.set(k, fn())).get(k)};
        const heroSlug = look.hero(look.heroIds()[2]).slug;
        const cases = [...wd.REGIONS.map((r) => ({region: r.k})), {region: "Asia", hero: heroSlug}, {region: "Europe", page: "1"}];
        let rows = 0;
        for(const q of cases) {

            const state = wd.wantedState(new URLSearchParams(q).toString()), W = wd.wantedWall(S, await wd.ladder(ctx, look, state), state);
            const was = said(`ladder ${JSON.stringify(q)}`);
            rows += was.length;
            // (the flat site showed only the heroes the snapshot knows)
            same(W.rows.map((r) => ({...r, heroes: r.heroes.filter((id) => S.assets.heroes[id]).map((id) => look.hero(id).name)})), was, `ladder ${JSON.stringify(q)}: other rows`);
            expect(was.length > 0 && W.posters.length === wd.POSTERS && W.posters.every((r, i) => r.rank === i + 1), `ladder ${JSON.stringify(q)}: the first nine aren't on top`);

        }
        // a failed call and an empty ladder say so
        same([wd.wantedWall(S, {entries: [], error: "HTTP 500"}, wd.wantedState("")).error, wd.wantedWall(S, {entries: []}, wd.wantedState("region=Asia")).total], ["HTTP 500", 0], "ladder: a failed call or an empty ladder");
        same(wd.wantedAddress(wd.wantedState("region=Asia&hero=haze&page=2")), "#/leaderboard?region=Asia&hero=haze&page=2", "wanted: the address changes on the way through");
        same(wd.wantedAddress(wd.wantedState("region=Mars&page=-3")), "#/leaderboard", "wanted: unknown words are not the defaults");
        // the wall of index.html: whose name several have is known by the one pro among them; every row leads somewhere, reads, and is found by what one types
        const la = await load("deadlock/next/data/ladder.js"), lp = await load("deadlock/next/papers/ladder.js"), pros = {7: {dlns: true, heroes: [[4, 9], [2, 5], [6, 3], [8, 1]]}, 8: {dlns: false, heroes: [[1]]}};
        const rowFor = (ids, heroes = [], name = "Soÿer") => wd.wantedRow({rank: 5, account_name: name, possible_account_ids: ids, top_hero_ids: heroes}, pros);
        same([[3], [3, 4], [3, 7], [7, 8], [], [8]].map((ids) => { const r = rowFor(ids); return [r.id, r.shared, r.dlns, r.heroes]; }),
            [[3, 0, false, []], [null, 2, false, []], [7, 2, true, [4, 2, 6]], [null, 2, true, []], [null, 0, false, []], [8, 0, false, [1]]], "ladder: who a name belongs to, or their heroes");
        same(rowFor([3, 7], [9]).heroes, [9], "ladder: a pro's heroes take the place of those the ladder names");
        const line = ["Soÿer", "второе дыхание", "無我夢中", "\u{e0021}", "  ", "ٴDuffles", "a&b?/#"].map((name, i) => ({...rowFor(i % 2 ? [1, 2] : [3], [1, 2, 3], name), n: i + 1}));
        same([la.named(line, "soyer"), la.named(line, "ВТОРОЕ"), la.named(line, "夢"), la.named(line, " "), la.named(line, "zz")].map((x) => x.map((r) => r.n)), [[1], [2], [3], line.map((r) => r.n), []], "ladder: who a typed name finds");
        same(line.map((r) => la.blank(r.name)), [false, false, false, true, true, false, false], "ladder: which names draw nothing");
        for(const r of line) {

            const html = [lp.stone(r, look.hero), lp.row(r, look.hero)];
            expect(html.every((h) => h.includes(`href="${r.id ? `#/player/${r.id}` : `#/players/${encodeURIComponent(r.name)}`}"`) && h.includes(la.blank(r.name) ? "No visible name" : r.name.replace("&", "&amp;")) && (h.match(/<img/g) || []).length === 3), `ladder: "${r.name}" is written wrong`);
            expect(lp.playerLine(r, look.hero).length > 10, "ladder: nothing is told of someone");

        }
        console.log(`wanted: ${cases.length} ladders say what the flat site's Leaderboard said (${rows} rows: ranks, names, links, shared names, tags, heroes)`);

    }

    // ------------------------------------------------ the patch notes
    // both feeds as one list: whole posts, the forum's beginnings read back into lines, nothing twice; a patch sorted by whom it changes, with every one of
    // its lines once, and what is written on its sheet
    {

        const pd = await load("deadlock/next/data/patches.js"), pn = await load("deadlock/next/data/patchnotes.js"), np = await load("deadlock/next/papers/notes.js");
        const look = neu.lookups.makeLookups(S), raw = await neu.client.makeClient({base}).get(pd.FEED);
        const [one, two] = look.heroIds().map((id) => look.hero(id).name), item = look.item(look.itemIds()[7]).name;
        const at = (h) => new Date(Date.now() - h * 3600e3).toISOString(), odd = [
            {source: "steam", title: "Winter comes", pub_date: at(1), link: "https://store.steampowered.com/news/a", content: "<p>Snow</p><p>------</p><p>It is cold &amp; dark in the city.</p>"},
            {source: "steam", title: " Minor Update - 11-26-2026", pub_date: at(2), link: "https://store.steampowered.com/news/x", content: `<p>\\[ <b>Heroes</b> ]</p><p>- ${one}: Big Shot - Damage increased from 5 to 6</p><p>- The ${one}: Big Shot - Range &lt;up&gt;</p><p>-- only at night</p><p>- ${two}: Health reduced from 700 (+8 per boon) to 650 (+6 per boon)</p><p>* ${item}: Cooldown reduced from 9s to 8s</p><p>- Sandbox: one</p><p>- Sandbox: two</p><p>- Crates: gone</p><p>- Everything is faster</p>`},
            {source: "forum", title: "11-26-2026", pub_date: at(3), link: "https://forums.playdeadlock.com/threads/9/", content: `<div data-url="https://store.steampowered.com/news/x">Deadlock - Minor Update</div>`},
        ];
        const pile = pd.patchPile([...odd, ...raw]), [, p] = pile, cast = pn.patchCast(look);
        same(pile.length, raw.length + 1, "patches: a post that is in both feeds is there twice, or one is lost");
        expect(pile.every((x, i) => !i || x.t <= pile[i - 1].t) && pile.some((x) => !x.link), "patches: not the newest first, or a link that isn't the game's own is kept");
        same([pd.firstOf(pile), pile[0].n, p.n, pd.firstOf([])], [1, 0, 9, 0], "patches: news without a change is taken for the newest patch");
        same(p.lines.slice(0, 5), ["[ Heroes ]", `- ${one}: Big Shot - Damage increased from 5 to 6`, `- The ${one}: Big Shot - Range <up>`, "-- only at night", `- ${two}: Health reduced from 700 (+8 per boon) to 650 (+6 per boon)`], "patches: the lines of a post");
        const cut = pile.find((x) => x.cut);
        same(cut.lines, ["[ General ]", "- Map: smaller", "- Test Hero 2: Ability 1 cooldown reduced from 9s to 8s"], "patches: the forum's beginning of a post");
        same([pd.nameOf(p), pd.dayOf(p), pd.nameOf({title: "09-29-2026"}), pd.nameOf(pile[0]), pd.dayOf(pile[0])], ["Minor Update", new Date(2026, 10, 26, 12).getTime() / 1000, "Update", "Winter comes", pile[0].t], "patches: the name and the day of one");
        same([pd.patchAddress(pd.patchState("p=4")), pd.patchAddress(pd.patchState("p=99")), pd.patchAddress(pd.patchState("p=0")), pd.patchPile(null)], ["#/patches?p=4", "#/patches", "#/patches?p=0", []], "patches: the address, or no list");
        // sorted: who has the most first, topics of two lines and more by themselves
        const s = pn.sortPatch(p.lines, cast);
        same([s.heroes.map((g) => [g.name, g.n, g.parts.map((x) => [x.name, x.lines.length])]), s.items.map((g) => g.name), s.rest.map((g) => [g.name, g.n]), s.story], [[[one, 2, [["Big Shot", 2]]], [two, 1, [["", 1]]]], [item], [["", 2], ["Sandbox", 2]], []], "patches: sorted by whom it changes");
        same(s.heroes[0].parts[0].lines[1], {text: "Range <up>", more: ["only at night"]}, "patches: a note under a line");
        let lines = 0;
        for(const x of pile) {

            const all = pn.sortPatch(x.lines, cast), said = [...all.heroes, ...all.items, ...all.rest], html = np.patchSheet(x, all, look);
            same(said.reduce((n, g) => n + g.parts.reduce((m, y) => m + y.lines.reduce((k, l) => k + 1 + l.more.length, 0), 0), 0), x.n, `patches: lines of "${x.title}" are lost or there twice`);
            same([(html.match(/<li>/g) || []).length, /undefined|NaN|<script|\[object/.test(html)], [x.n, false], `patches: the sheet of "${x.title}"`);
            lines += x.n;

        }
        const html = np.patchSheet(p, s, look);
        expect(html.includes("reduced from 700 (+8 per boon) to <b>650 (+6 per boon)</b>") && html.includes("&lt;up&gt;") && html.includes(`href="#/item/`), "patches: the new value, a sign or a link is written wrong");
        expect(/Snow/.test(np.patchSheet(pile[0], pn.sortPatch(pile[0].lines, cast), look)) && !/------/.test(np.patchSheet(pile[0], pn.sortPatch(pile[0].lines, cast), look)) && /aria-current="page"/.test(np.patchList(pile, 1)) && np.patchList(pile, 1).includes("9 changes"), "patches: news, or the list beside the sheet");
        console.log(`patches: ${pile.length} posts, ${lines} lines, each once on its sheet`);

    }

    // ------------------------------------------------ a hero's file
    // the flat site and the new file as text, on the same answers from the API: every number and every
    // word in the parts this file has must be there, as often
    {

        const hf = await load("deadlock/next/data/herofile.js"), {heroPaper} = await load("deadlock/next/papers/hero/file.js"), {heroPaper: newHero} = await load("deadlock/next/papers/hero/case.js");
        const {RANKS} = await load("deadlock/next/data/heroline.js"), {esc} = await load("deadlock/next/papers/folders.js"), ha = await load("deadlock/next/data/heroagainst.js");
        const kept = new Map();
        const shared = (api) => ({get: (p, q) => {

            const key = p + JSON.stringify({...q, min_unix_timestamp: null});
            return (kept.has(key) ? kept : kept.set(key, api.get(p, q))).get(key);

        }});
        const snaps = [["fake API", S, base]];
        const tally = (html, re) => {

            const text = html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&[a-z]+;/g, " ");
            const out = new Map();
            for(const t of text.match(re) || [])
                out.set(t, (out.get(t) || 0) + 1);
            return [...out];

        };
        // the flat page's parts: the head, the strip, and the three cards; a build's items are pictures there, so
        // their titles count, and a build's upgrades I to III are the new grid's 1 to 3
        const names = (html) => html.replace("The items table below shows what everyone buys.", "").replace(/<a [^>]*title="([^"]*)"[^>]*>(<img[^>]*>)?<\/a>/g, " $1 ").replace(/<b>(I{1,3})<\/b>/g, (m, t) => ` ${t.length} `);
        const part = (html, from, to) => {

            const a = html.indexOf(from);
            return a < 0 ? "" : html.slice(a, html.indexOf(to, a));

        };
        let numbers = 0, words = 0, files = 0, withBuilds = 0, against = 0;
        const READ = [["numbers", /[▲▼−+-]?\d[\d,.]*[%kM]?/g], ["words", /[A-Za-z][A-Za-z'’-]{2,}/g]];
        for(const [from, snap, at] of snaps) {

            const look = neu.lookups.makeLookups(snap), api = shared(neu.client.makeClient({base: at})), cache = neu.cache.makeCache();
            const ids = look.heroIds().filter((id) => snap.general.groups.all.heroes.some((h) => h.hero_id === id));
            for(const id of from === "fake API" ? ids : ids.slice(0, 6))
                for(const {key: rank} of id === ids[0] || id === ids[3] ? RANKS : [RANKS[0]]) {

                    const slug = look.hero(id).slug;
                    // how often each number and word stands on the parts that the first sheet holds, and on those of the other two (a hero met is a
                    // picture with their name as its title, then their name: on the sheet only the name counts)
                    const was = said(`hero ${slug} ${rank}`);
                    const F = hf.heroFile(snap, look, slug, rank), got = records(neu, snap, api, cache, id);
                    const [builds, orders] = await Promise.all([got.builds, got.orders]);
                    withBuilds += builds?.length ? 1 : 0;
                    const now = heroPaper(F, {I: look.item, live: {builds, orders}});
                    // the same in the new look (hero/case.js): the rate, every build's id and all it holds
                    const fresh = newHero(F, {H: look.hero, I: look.item, live: {builds, orders}}), holds = (builds || []).flatMap((b) => [`Copy id ${b.id}<`, ...b.cats.flatMap((c) => c.items.map((i) => `<span>${esc(look.item(i).name)}</span>`))]);
                    expect((!F.me || fresh.includes(`>${(F.me.win_rate * 100).toFixed(1)}<`)) && holds.every((x) => fresh.includes(x)), `hero file ${from} ${slug} ${rank}: the new file lacks ${holds.find((x) => !fresh.includes(x)) || "the win rate"}`);
                    // the pros' items on the clock: each once, none later than it is bought, and no two of a kind over each other
                    const clock = [...part(fresh, `<div class="case-clock"`, "</ol>").matchAll(/<li class="(\w+)(?: core)?" style="--x:([\d.]+)%;--row:(\d+)">.*?<b>(\d+):(\d+)<\/b><span>([^<]*)/g)].map(([, kind, x, row, min, sec, name]) => ({kind, x: +x, row, at: +min + sec / 60, name}));
                    const end = Math.max(25, Math.ceil(Math.max(0, ...clock.map((i) => i.at)) / 5) * 5) + 1, bought = (F.path?.phases || []).flatMap((f) => [...f.items, ...f.mix]), lines = Object.values(Object.groupBy(clock, (i) => i.row));
                    expect(clock.length === bought.length && bought.every((i) => clock.some((c) => c.name === esc(look.item(i.item_id).name))), `hero file ${from} ${slug} ${rank}: ${clock.length} of ${bought.length} items on the clock`);
                    expect(lines.every((line) => line.every((i, n) => i.kind === line[0].kind && i.x <= 100 && (!n || i.x > line[n - 1].x + 11.6))), `hero file ${from} ${slug} ${rank}: items lie over each other on the clock`);
                    expect(lines.every((line) => line.length > 1 && lines.length > 4 || line.every((i) => Math.abs(i.x - i.at / end * 100) < 20)), `hero file ${from} ${slug} ${rank}: an item stands far from its minute`);
                    // the second and third sheets, against the flat site's other cards
                    const A = ha.heroAgainst(snap, look, F), patches = await api.get("/v1/patches").catch(() => []);
                    const changes = ha.heroChanges(patches, [F.hero.name, ...F.abilities.map((a) => a.name)]);
                    against += was.cards;
                    const sheets = ["against", "time"].map((tab) => heroPaper(F, {H: look.hero, I: look.item, live: {changes}, A, tab})).join(" ");
                    expect(sheets.includes(`aria-current="page">Matchups &amp; items`) || !sheets, `hero file ${slug}: the second tab does not open in the file`);
                    for(const [wrote, newText, which] of [[was.first, now, "first sheet"], [was.others, sheets, "other sheets"]])
                        for(const [i, [what, re]] of READ.entries()) {

                            const a = wrote[i], b = new Map(tally(newText, re));
                            const lower = new Map([...b].reduce((m, [t, n]) => m.set(t.toLowerCase(), (m.get(t.toLowerCase()) || 0) + n), new Map()));
                            const lost = a.filter(([t, n]) => (what === "words" ? !lower.has(t.toLowerCase()) : (b.get(t) || 0) < n));
                            expect(!lost.length, `hero file ${from} ${slug} ${rank} ${which}: ${what} of the flat site missing: ${lost.map(([t, n]) => `${t} (${n}, now ${b.get(t) || 0})`).join(" ").slice(0, 300)}`);
                            if(what === "words")
                                words += a.length;
                            else
                                numbers += a.length;

                        }
                    files++;

                }

        }
        expect(withBuilds > 5, "hero file: the fake API gave almost no builds, so they weren't checked");
        // the builds are real ones that won more than they lost, each with an id to copy
        const [id] = Object.keys(S.assets.heroes).map(Number);
        const list = await records(neu, S, neu.client.makeClient({base}), neu.cache.makeCache(), id).builds;
        expect(list.length && list.every((b) => b.wins > b.matches - b.wins && Number(b.id) > 0), "hero file: a build with more losses than wins, or with no id, is shown");
        const down = records(neu, S, neu.client.makeClient({base: "http://127.0.0.1:1", tries: 0}), neu.cache.makeCache(), id);
        same([await down.builds, await down.orders], [null, null], "hero file: a failed call is not told apart from no builds");
        same(hf.heroFile(S, neu.lookups.makeLookups(S), "nobody"), null, "hero file: an unknown name gives a file");
        same([hf.heroAddress("lash", hf.heroState("rank=high")), hf.heroAddress("lash", hf.heroState("rank=x"))], ["#/hero/lash?rank=high", "#/hero/lash"], "hero file: the address changes on the way through");
        expect(against > files * 3, "hero file: the flat site had almost no matchup, item or rank cards, so they weren't checked");
        same([hf.heroAddress("lash", hf.heroState("rank=high&tab=against")), hf.heroAddress("lash", hf.heroState("tab=time")), hf.heroAddress("lash", hf.heroState("tab=x"))],
            ["#/hero/lash?rank=high&tab=against", "#/hero/lash?tab=time", "#/hero/lash"], "hero file: the sheet in the address changes on the way through");
        console.log(`hero file: ${files} files, ${numbers} numbers and ${words} words of the flat site are on the sheets (${against} cards of the other two)`);

    }

    // ------------------------------------------------ the snapshot
    // The newest file wins, whatever its age, and nothing else is ever asked for.
    {

        const now = Math.floor(Date.now() / 1000);
        const snap = (age) => ({...S, generated_at: now - age});
        const CASES = [
            {name: "hourly newer than copy", hourly: snap(600), copy: snap(1200), want: 600},
            {name: "copy newer than hourly", hourly: snap(1800), copy: snap(900), want: 900},
            {name: "hourly five hours old", hourly: snap(5 * 3600), copy: null, want: 5 * 3600},
            {name: "hourly three days old", hourly: snap(3 * 86400), copy: null, want: 3 * 86400},
            {name: "nothing", hourly: null, copy: null, want: null},
        ];
        for(const c of CASES) {

            const asked = [];
            const got = await neu.snapshot.loadSnapshot({urls: [neu.snapshot.HOURLY, "../data/snapshot.json"], fetchImpl: async (url) => {

                asked.push(url);
                const s = url === neu.snapshot.HOURLY ? c.hourly : c.copy;
                return s ? {ok: true, json: async () => s} : {ok: false, status: 404};

            }});
            same(got.snapshot && now - got.snapshot.generated_at, c.want, `snapshot, ${c.name}: the wrong file was picked`);
            same(asked.length, 2, `snapshot, ${c.name}: more than the files was asked for`);
            if(c.want === null)
                expect(got.problems.length === 2 && /HTTP 404/.test(got.problems[0]), `snapshot, ${c.name}: it doesn't say why nothing loaded`);

        }
        // something that isn't a snapshot is not taken for one
        const junk = await neu.snapshot.loadSnapshot({urls: ["a"], fetchImpl: async () => ({ok: true, json: async () => ({hello: 1})})});
        expect(!junk.snapshot && /not a snapshot/.test(junk.problems[0]), "snapshot: a file that isn't one was taken");

        // how old the numbers are, in the visitor's own time
        const {asOf} = await load("deadlock/next/asof.js");
        const noon = new Date(2026, 11, 28, 14, 20).getTime() / 1000;
        same([asOf(noon, noon + 600), asOf(noon, noon + 5.5 * 3600), asOf(noon, noon + 12 * 3600), asOf(noon, noon + 3 * 86400)],
            ["as of 14:20", "as of 14:20, 5 h ago", "as of Dec 28 14:20, 12 h ago", "as of Dec 28 14:20, 3 days ago"], "snapshot: its age is said differently");

    }

    // ------------------------------------------------ the times in addresses
    // Asked again a minute later, every address is the same, so the browser's cache can answer.
    {

        const clock = Date.now, morning = Date.UTC(2026, 11, 28, 9, 30);
        const addresses = async (at) => {

            Date.now = () => at;
            const seen = [];
            const api = {get: async (p, q) => (seen.push(p + "?" + neu.client.query(q)), []), gql: async (text) => (seen.push(text), {})};
            const live = (key, ask) => ask();
            await Promise.all(Object.values(records(neu, S, api, {live}, 1)));
            await neu.orders.sameOrder({api, live}, {hero: 1, buys: [{id: 1002, t: 600}, {id: 1003, t: 900}], group: {key: "high", min: 101, max: 106}, general: S.general, shares: true});
            await neu.reels.topFeed(api);
            return seen;

        };
        const first = await addresses(morning), later = await addresses(morning + 65000);
        Date.now = clock;
        expect(first.some((a) => /ability-order-stats.*min_unix_timestamp=1797206400/.test(a)) && first.some((a) => /item-stats.*min_unix_timestamp=/.test(a)), `addresses: the calls to check weren't made: ${first}`);
        same(later, first, "addresses: a minute later they are different ones");

    }

    // ------------------------------------------------ lookups
    {

        const N = neu.lookups.makeLookups(S);
        const pick = (x) => x && {name: x.name, icon: x.icon, slug: x.slug};
        const heroIds = Object.keys(S.assets.heroes).map(Number), itemIds = Object.keys(S.assets.items).map(Number);
        // by id, a stand-in for an unknown one, and back from the address
        const abilities = Object.keys(S.assets.abilities || {}).slice(0, 20), slugs = (ids, one) => [...ids.map((id) => one(id).slug), ...ids.map(String), "nobody"];
        const all = ({hero, item, ability, heroBySlug, itemBySlug}) => ({
            heroes: [...heroIds, 99999].map((id) => pick(hero(id))), items: [...itemIds, 99999].map((id) => ({...pick(item(id)), slot: item(id).slot ?? null})), abilities: [...abilities, 99999].map((id) => ability(id)),
            heroSlugs: slugs(heroIds, hero).map((t) => heroBySlug(t) ?? null), itemSlugs: slugs(itemIds, item).map((t) => itemBySlug(t) ?? null),
        });
        const lost = lacks(all(N), said("lookups"));
        expect(!lost, `lookups: ${lost}`);
        expect(N.heroByName(` ${N.hero(heroIds[0]).name.toUpperCase()} `) === heroIds[0], "lookups: a hero's name in capitals is not found");
        console.log(`lookups: ${heroIds.length} heroes, ${itemIds.length} items, slugs both ways`);

    }

    // ------------------------------------------------ ids and search
    {

        const IDS = ["76561198000000000", "https://steamcommunity.com/profiles/76561198012345678/", "steamcommunity.com/profiles/76561197960265729", "[U:1:12345]", "U:1:99", "u:1:7",
            "1234567890", "42", "  42  ", "12345678901", "Lash", "", "https://steamcommunity.com/id/somebody", "7656119800000000", "[U:1:]", "0"];
        same(IDS.map((t) => neu.players.parseId(t) ?? null), said("ids"), "ids: one reads differently");
        console.log(`ids: ${IDS.length} kinds of id and link read the same`);

        const api = neu.client.makeClient({base});
        for(const text of ["Test", "Test Pro"]) {

            const was = said(`search ${text}`);
            const now = await neu.players.findPlayers(api, text, {cache: neu.cache.makeCache()});
            same(now.kind, "found", `search "${text}": the new code found nothing`);
            same(now.players?.map((p) => [p.id, p.name, p.badge]), was, `search "${text}": different players`);
            same(now.players?.[0].games, 37, `search "${text}": the games of 30 days, which tell namesakes apart, are missing`);

        }
        for(const text of ["76561198000000000", "[U:1:12345]"]) {

            const was = said(`search ${text}`);
            const now = await neu.players.findPlayers(api, text);
            same(`#/player/${now.id}`, was, `search "${text}": the id goes elsewhere`);

        }
        // a search that fails says so
        const down = neu.client.makeClient({base: "http://127.0.0.1:1", tries: 0});
        const nowDown = await neu.players.findPlayers(down, "zzz");
        expect(nowDown.kind === "failed" && nowDown.error, "search: a failed search is not told apart from no results");
        const nobody = await neu.players.findPlayers({get: async () => []}, "zzz");
        const short = await neu.players.findPlayers({get: async () => [{account_id: 5, personaname: "x"}]}, "x");
        same(short.players[0].games, null, "search: an answer without games isn't told from none played");
        same(nobody.kind, "none", "search: an empty answer is not 'none'");
        same((await neu.players.findPlayers(api, "   ")).kind, "empty", "search: blank text is not 'empty'");
        console.log("search: names, ids, no results and a failed search");

    }

    // ------------------------------------------------ one player
    {

        const id = 1049966963; // a pro in the fake API, with games
        // everything a dossier can hold of a player, once nothing more is on its way
        const whole = async (api, who) => {

            const d = neu.dossier.openDossiers({api}).open(who);
            d.want(["lobbies", "lanes", "more", "buys", "older", "climb", "people"]);
            await until(() => !d.busy);
            return d.P;

        };
        const P = await whole(neu.client.makeClient({base}), id);
        // only what the sheets read is asked for, so a row is held against the same fields of the flat site's
        const unranked = (list) => list.map(({ranked_display_badge, ...r}) => r), bySlot = (list) => list.slice().sort((a, b) => a.player_slot - b.player_slot), names = (all) => Object.entries(all).map(([k, x]) => [k, x.personaname]);
        const told = {profile: P.profile, rank: P.rank, range: P.range, history: unranked(P.history), climb: P.climb.map((m) => [m.match_id, m.ranked_display_badge]), games: P.games,
            lobbies: Object.fromEntries(Object.entries(P.lobbies).map(([m, list]) => [m, bySlot(list)])), mates: P.mates, rivals: P.rivals, names: names(P.names)};
        const was = said("player"), lost = lacks(told, was);
        expect(!lost, `player: ${lost}`);
        same(Object.keys(P.lobbies), Object.keys(was.lobbies), "player: other lobbies");
        expect(P.history.length > 200 && P.whole, "player: the history stops at the short list");
        expect(was.climb.length > 200 && new Set(was.climb.map((x) => x[1])).size > 2, "player: the fake climb is too short or flat to test");
        same(P.missing, [], "player: a part is missing on a working API");
        expect(P.games.length > 0 && Object.keys(P.lobbies).length > 0 && !P.noGames, "player: the fake player has no games");
        // the typical players come from the hourly job's files (answers.mjs holds those against the API)
        const {askTypical} = await load("deadlock/next/data/scores.js"), direct = neu.client.makeClient({base});
        Object.assign(P, {typical: await askTypical(direct, P.range?.key || "all"), typicalBrawl: await askTypical(direct, "brawl")});
        console.log(`player ${id}: ${P.games.length} games, ${Object.keys(P.lobbies).length} lobbies, ${P.history.length} in history, all parts the same`);

        // the file's seven sheets: every number on the flat site's tab, with every filter, is on the sheet
        {

            const file = await load("deadlock/next/papers/file/file.js"), pk = await load("deadlock/next/data/playerask.js"), pf = await load("deadlock/next/data/playerfile.js"), px = await load("deadlock/next/data/playerextra.js"), {winningBuilds} = await load("deadlock/next/data/builds.js");
            const look = neu.lookups.makeLookups(S), H = look.hero, I = look.item;
            // the fake API draws some answers from a running random sequence, so both codes share one
            // set of answers: whichever asks first fetches, the other gets the same reply
            // (the "since" of a buy-order query is the clock's second, so it is left out of the key)
            const kept = new Map();
            const gkey = (p, q) => `g${p}${JSON.stringify({...q, min_unix_timestamp: null})}`;
            const shared = (api) => ({
                get: (p, q) => (kept.has(gkey(p, q)) ? kept : kept.set(gkey(p, q), api.get(p, q))).get(gkey(p, q)),
                gql: (t, v) => (kept.has(`q${t}${JSON.stringify(v)}`) ? kept : kept.set(`q${t}${JSON.stringify(v)}`, api.gql(t, v))).get(`q${t}${JSON.stringify(v)}`),
            });
            const newApi = shared(neu.client.makeClient({base})), newCache = neu.cache.makeCache();
            const patches = await neu.client.makeClient({base}).get("/v1/patches").catch(() => []);
            // the numbers a page shows, read from its text (tags and attributes left out)
            const numbers = (html) => {

                const text = html.replace(/<(style|script)[^>]*>[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ");
                const out = new Map();
                for(const t of text.match(/[−+-]?\d[\d,.]*%?/g) || [])
                    out.set(t, (out.get(t) || 0) + 1);
                return out;

            };
            // what the Analysis and Builds sheets read beside the games, all of it, asked as the desk asks (playerdesk.js)
            const extraOf = async (tab, state) => {

                const {rows} = pf.fileGames(P, state), about = {S, api: newApi, cache: newCache};
                if(tab === "analysis")
                    return {timing: await px.itemTiming({...about, rows}), repeats: px.repeats(S, P, rows)};
                if(tab !== "builds")
                    return null;
                const sets = await Promise.all(px.buildsOn(S, rows, state.hero).map(async (set) => ({...set, times: await px.sameBuild(about, set)})));
                return {sets, wins: sets.length ? await winningBuilds({S, api: newApi, live: newCache.live}, sets[0].hero) : null};

            };
            const hero = P.games[0]?.hero_id;
            const cases = [{}, {mode: "ranked"}, {mode: "standard", range: "20"}, {result: "loss"}, {range: "all", result: "win"}, {hero: String(hero)}];
            let checked = 0, compared = 0;
            // the Builds sheet from its own first question alone says the same as from the whole file, or waits; and what
            // waits for a press takes nothing else away
            const buildsEarly = (state, extra, f) => {

                const where = `file builds ${JSON.stringify(f)}`, narrow = ({match_id, hero_id, start_time, game_mode, match_mode, won, average_badge, upgrades}) => ({match_id, hero_id, start_time, game_mode, match_mode, won, average_badge, upgrades});
                const early = (n) => ({...P, history: [], games: [], waits: new Set(["history", "games", "buys", "typical"]), bought: P.games.slice(0, n).map(narrow), boughtAll: n >= P.games.length});
                const some = early(pk.BOUGHT_LIMIT), all = early(100), typed = (p, x) => playerPaper(p, state, {H, I, extra: x, sheets}).split(`data-sheet="builds"`)[1];
                expect(pf.notYet(some, state) === (pf.readsAll(state) && P.games.length > pk.BOUGHT_LIMIT) && !pf.notYet(all, state), `${where}: the first question is taken for enough where it isn't, or the other way round`);
                for(const p of pf.notYet(some, state) ? [all] : [some, all]) {

                    const {rows} = pf.gamesOf(pf.inHand(p, state), state);
                    same(px.buildsOn(S, rows, state.hero), px.buildsOn(S, pf.fileGames(P, state).rows, state.hero), `${where}: other builds from the first question`);
                    expect(typed(p, extra) === typed(P, extra), `${where}: the sheet from the first question isn't the whole file's`);

                }
                const asks = typed(P, {...extra, sets: extra.sets.map((x) => ({...x, times: "ask"}))}), marked = extra.sets.filter((x) => x.times.size).length;
                expect([...asks.matchAll(/timing=\d+" data-turn="timing-/g)].length === extra.sets.filter((x) => x.B.items.length).length, `${where}: not every build can be held against the same one`);
                const without = (html) => html.replace(/<p class="case-links"[\s\S]*?<\/p>/g, "").replace(/<table[\s\S]*?<\/table>/g, "").replace(/, (early|late)(?=<\/small>)/g, "").replace(/beside the same build and the pros/g, "beside the pros");
                expect(without(asks) === without(typed(P, extra)), `${where}: the press changes more than the times`);
                compared += marked;

            };
            // the same file in the new look (papers/file/case.js, papers/sheets/): a number may have moved to another of its sheets
            const {playerPaper} = await load("deadlock/next/papers/file/case.js"), {sheets} = await load("deadlock/next/papers/sheets/all.js");
            const plain = (t) => t.replace(/^[−+-]|%|[.,]$/g, ""), told = cases.map(() => new Set()), old7 = cases.map(() => []);
            for(const tab of pf.TYPED) {

                for(const f of cases) {

                    const q = {...f, ...(tab === "overview" ? {} : {tab})};
                    // how often each number stands on the flat site's tab
                    const was = said(`player ${tab} ${JSON.stringify(f)}`);
                    const state = pf.fileState(new URLSearchParams(q).toString());
                    const extra = await extraOf(tab, state);
                    if(tab === "builds")
                        buildsEarly(state, extra, f);
                    expect(!pf.notYet(P, state), `file ${tab}: still waits for something`);
                    const now = file.filePaper(P, state, {H, I, patches, extra});
                    const b = numbers(now);
                    const lost = was.filter(([t, n]) => (b.get(t) || 0) < n).map(([t, n]) => `${t}×${n - (b.get(t) || 0)}`);
                    expect(!lost.length, `file ${tab} ${JSON.stringify(f)}: the flat site's numbers missing from the sheet: ${lost.slice(0, 12).join(" ")}`);
                    checked += was.length;
                    const at = cases.indexOf(f), html = playerPaper(P, state, {H, I, patches, extra, sheets});
                    expect(!/undefined|NaN|\[object/.test(html), `new file ${tab} ${JSON.stringify(f)}: ${/.{40}(undefined|NaN|\[object).{20}/.exec(html)?.[0]}`);
                    // two pages: who it is and the score once, on the left one; on the right one the tabs and the sheet
                    const [left, right] = html.split(/(?=<nav class="index-tabs")/);
                    expect(left.split("<h2").length === 2 && left.includes(`>${Math.round(pf.fileGames(P, state).A.score)}</b>`) && left.split(`<div class="case `).length === 3 && right.includes(`data-sheet="${tab}"`), `new file ${tab} ${JSON.stringify(f)}: its two pages don't say what they should`);
                    for(const t of numbers(html).keys())
                        told[at].add(plain(t));
                    old7[at].push([tab, [...b.keys()].map(plain)]);

                }

            }
            for(const [n, f] of cases.entries())
                for(const [tab, list] of old7[n]) {

                    // said another way there: "24.5k" in full, "top 47%" as 53, "4.8k" as 4,800; the year of the last game is left out
                    const full = new Set([...told[n]].map((t) => (Number(t.replace(/,/g, "")) / 1000).toFixed(1)));
                    const lost = list.filter((t) => !told[n].has(t) && !full.has(t) && !told[n].has(String(100 - t)) && t !== "4.8" && !/^20\d\d$/.test(t));
                    expect(!lost.length, `new file ${JSON.stringify(f)}: numbers of the flat site's ${tab} sheet are nowhere in it: ${lost.slice(0, 20).join(" ")}`);

                }
            expect(compared > 3, `file builds: only ${compared} builds with times of the same build`);
            console.log(`player file: ${pf.TYPED.length} sheets × ${cases.length} filters, ${checked} distinct numbers checked against the flat site's tabs`);

        }

        // a broken rank and match history are named, and an account with nothing is told apart
        const real = neu.client.makeClient({base});
        const broken = {gql: (q) => (/history: match_history/.test(q) ? Promise.reject(new Error("HTTP 500")) : real.gql(q)), get: (p, q) => (/\/rank$/.test(p) ? Promise.reject(new Error("HTTP 500")) : real.get(p, q))};
        const B = await whole(broken, id);
        same(B.missing.sort(), ["history", "rank"], "player: failed parts are not named");
        const emptyApi = {gql: async () => ({}), get: async (p) => (/rank$/.test(p) ? {badge: 0} : [])};
        const E = await whole(emptyApi, 5);
        expect(E.noGames && !E.missing.length && E.profile === null, "player: an account with no games is not told apart");
        const downAll = await whole(neu.client.makeClient({base: "http://127.0.0.1:1", tries: 0}), 5);
        expect(!downAll.noGames && downAll.missing.includes("games") && downAll.missing.includes("profile"), "player: a dead API reads as an account with no games");

    }

    // ------------------------------------------------ the projector's reels
    // every row of the flat site's #/matches (both feeds, every hero filter) against the reels on the shelf and
    // the screen each one runs: the same matches in the same order, and every value of the row (rank,
    // each hero with its player and K/D/A, both teams' souls or kills, length, when, the pros) on the screen
    {

        const rl = await load("deadlock/next/data/reels.js"), {screenPaper} = await load("deadlock/next/papers/matches/screen.js"), {frame} = await load("deadlock/next/papers/matches/film.js");
        const H = neu.lookups.makeLookups(S).hero;
        const unesc = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
        const text = (html) => unesc(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
        // the Eternus feed from one fake answer, for both codes: the newest twelve of the pros' matches
        const live = S.pro.recent.slice(3, 15);
        const api = {gql: async (q) => (q.includes("match_players(") ? {match_players: live.flatMap((m) => [{match_id: m.id}, {match_id: m.id}])}
            : {matches: live.map((m) => ({match_id: m.id, start_time: m.t, duration_s: m.d, average_badge: m.avg, winning_team: m.win,
                players: m.teams.flatMap((t, i) => t.map((p) => ({account_id: p.a, team: `Team${i}`, hero_id: p.h, kills: p.k, deaths: p.de, assists: p.as, net_worth: p.nw})))}))})};
        const newTop = await rl.topFeed(api);
        let rows = 0, values = 0;
        for(const feed of ["pro", "top"])
            for(const hero of [null, ...Object.keys(S.assets.heroes).map(Number)]) {

                const slug = hero == null ? undefined : H(hero).slug;
                // each row's match, and every value on it
                const was = said(`reels ${feed} ${slug || "any hero"}`);
                const reels = rl.shelf(feed === "pro" ? S.pro.recent : newTop, H, hero);
                const where = `reels ${feed} ${slug || "any hero"}`;
                same(reels.map((r) => String(r.id)), was.map(([id]) => id), `${where}: other matches, or in another order, than the flat site's list`);
                for(const [i, [match, want]] of was.entries()) {

                    const r = reels[i];
                    if(!r)
                        break;
                    // index.html's projector: the winners first, and both teams' heroes and kills
                    const f = unesc(frame(r, {feed}).match(/aria-label="([^"]*)"/)[1]), w = r.won, k = r.sides.map((t) => t.reduce((n, p) => n + p.k, 0));
                    expect(f.startsWith(`${["Hidden King", "Archmother"][w]} won, ${k[w]} to ${k[1 - w]} kills, `) && f.indexOf(` against ${r.sides[1 - w][0].name}`) > 0 && r.pros.every((n) => f.includes(`(${n})`)), `${where}: the film says "${f}"`);
                    const screen = screenPaper(r), shown = text(screen) + " " + [...screen.matchAll(/title="([^"]*)"/g)].map((t) => unesc(t[1])).join(" | ");
                    for(const v of want)
                        expect(shown.includes(v), `${where}, match ${match}: the flat site's row shows "${v}", the screen doesn't`);
                    values += want.length;
                    rows++;

                }

            }
        // the address keeps what it was given; an id is called up, a wrong or unknown one says so
        same(rl.reelAddress(rl.reelState("feed=top&hero=lash&match=123")), "#/matches?feed=top&hero=lash&match=123", "reels: the address changes on the way through");
        same(rl.reelAddress(rl.reelState("feed=nope")), "#/matches", "reels: an unknown feed is not the pros'");
        same((await rl.callUp(api, String(live[0].id))).match?.id, live[0].id, "reels: a match id is not called up");
        same(await rl.callUp(api, "12ab"), {wrong: "12ab"}, "reels: a wrong id is not told apart");
        same(await rl.callUp({gql: async () => ({matches: []})}, "77"), {none: "77"}, "reels: an unknown id is not told apart");
        console.log(`reels: ${rows} rows and ${values} values of the flat site's match lists are on the shelf and the screen`);

    }


    // ------------------------------------------------ a match's file
    // who was in it with all they did and bought, what fell, the lanes: every value the flat site's head and scoreboard showed. Then the
    // new sheets, against every number of the three.js office's sheets, which had all that the flat site's had
    {

        const mf = await load("deadlock/next/data/matchfile.js"), {matchPaper, matchMissing} = await load("deadlock/next/papers/match/case.js"), {sheets: papers} = await load("deadlock/next/papers/match/sheets/all.js");
        const unesc = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
        const text = (html) => unesc(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
        const titles = (html) => [...html.matchAll(/title="([^"]*)"/g)].map((t) => unesc(t[1]));
        const newApi = neu.client.makeClient({base}), N = neu.lookups.makeLookups(S);
        // a match opened as the page opens it, and its file once everything is in: {F, status, why}
        const {openMatches} = await load("deadlock/next/data/matches.js"), {askTypical} = await load("deadlock/next/data/scores.js");
        const fileOf = async (id, api = newApi) => {

            const m = openMatches({api}).open(id);
            while(m.busy)
                await new Promise((r) => setTimeout(r, 5));
            return {status: m.status, why: m.why, F: m.mi && mf.nameThem(mf.matchFile(id, m.mi, {S, dists: await askTypical(api, mf.against(m.mi).key)}), S, m.names)};

        };
        let values = 0, files = 0;
        for(const m of S.pro.recent.slice(0, 6)) {

            const {F, ...got} = await fileOf(m.id);
            expect(F, `match ${m.id}: no file (${JSON.stringify(got)})`);
            if(!F)
                continue;
            const told = Object.fromEntries(["start", "ranked", "brawl", "won", "dur", "avg", "teams", "best", "against", "objs", "lanes"].map((k) => [k, F[k]]));
            const was = said(`match ${m.id}`), lost = lacks(told, was);
            expect(!lost, `match ${m.id}: ${lost}`);
            values += count(was);
            // each player's line, their score and all they bought; and nothing "then" that came before
            const fresh = matchPaper(F, {H: N.hero, I: N.item}), lines = fresh.split(`<li class="mf-player">`).slice(1).map(text), fight = /Won a fight .* at (\d+):(\d+)<\/strong><span>Then took/.exec(fresh);
            expect(lines.length === 12 && fresh.includes(F.won === 0 ? "Hidden King won" : "Archmother won"), `match ${m.id}: the new file has ${lines.length} players`);
            for(const p of F.teams.flatMap((t) => t.players)) {

                const line = lines.find((x) => x.includes(p.name || `Account ${p.account}`) && x.includes(`${p.k} / ${p.d} / ${p.a}`)) || "";
                expect((p.score == null || line.includes(` ${Math.round(p.score)} `)) && p.buys.every((x) => line.includes(N.item(x.id).name)), `match ${m.id}: the new file's line of ${p.slot} is ${line.slice(0, 80)}`);

            }
            expect(!fight || F.A.turn.objectives.some((o) => o.by === F.won && o.t >= Number(fight[1]) * 60 + Number(fight[2])), `match ${m.id}: "then took" names what fell before the fight`);
            // the left page: every thing that fell over the match's clock, and each lane's lead on the side of who had it (the winner's is the left one)
            const marks = [...fresh.matchAll(/<div class="fell">(.*?)<\/div>/g)].flatMap((x) => [...x[1].matchAll(/<i /g)]).length, lanes = [...fresh.matchAll(/<\/span><b>([^<]*)<\/b><b>([^<]*)<\/b><span class="two/g)].map((x) => [x[1], x[2]]);
            expect(marks === (F.graph?.ticks.length || 0) && lanes.length === F.lanes.length && F.lanes.every((x, i) => lanes[i][(x.lead > 0 ? 0 : 1) === F.won ? 0 : 1].startsWith("+") && !lanes[i][(x.lead > 0 ? 0 : 1) === F.won ? 1 : 0]), `match ${m.id}: its left page has ${marks} marks and the lanes ${JSON.stringify(lanes)}`);
            files++;

        }
        // a match without the analysis has only the scoreboard
        same(mf.sheetsOf({A: null}).map((x) => x.k), ["match"], "review: a match without its analysis offers the review's sheets");
        same(mf.matchState("tab=fights&p=12&feed=top"), {tab: "fights", p: 12, feed: "top", hero: null, match: null, tu: null, dm: null, t: 0, m: [], c: null, f: null}, "review: the address doesn't keep the sheet and player");
        // the Board (goal 18): the second, the heroes marked, the finding and the sheet to go back to
        same(mf.matchState("tab=board&t=905&m=3.9&c=fights&f=deaths"), {tab: "board", p: null, feed: null, hero: null, match: null, tu: null, dm: null, t: 905, m: [3, 9], c: "fights", f: "deaths"}, "board: the address doesn't keep the second, the heroes, the finding or the sheet");
        same(mf.matchAddress(5, {feed: "top"}, {tab: "board", p: 7, t: 905, m: [3, 9, 3], c: "fights", f: "deaths"}), "#/match/5?tab=board&p=7&t=905&m=3.9&c=fights&f=deaths&feed=top", "board: its address is wrong");
        same(mf.backSheet(mf.matchState("tab=board&c=died")), "deaths", "board: a death's time doesn't lead back to the deaths");
        same(mf.matchAddress(5, {feed: "top"}, {tab: "mistakes", p: 7}), "#/match/5?tab=mistakes&p=7&feed=top", "review: a sheet's address is wrong");
        same(mf.matchAddress(5, {}, {tab: "deaths", p: 7, dm: "late"}), "#/match/5?tab=deaths&p=7&dm=late", "deaths: the death map's stretch isn't in the address");
        // every number of the older sheets is on its new one, but for a chart's own scale and the heads counted per team; each opens on one large
        // answer, and nothing "then" that came before the fight
        const figures = (html) => (text(html) + " " + titles(html).join(" ")).replace(/,/g, "").match(/\d[\d.:]*/g)?.map((x) => x.replace(/[.:]+$/, "")) || [];
        let kept17 = 0, opened = 0;
        for(const m of S.pro.recent.slice(0, 6)) {

            const {F} = await fileOf(m.id);
            if(!F?.A)
                continue;
            await mf.buyTimes({S, api: newApi, cache: neu.cache.makeCache()}, F, null);
            const some = F.A.players.find((x) => x.account_id)?.account_id;
            for(const {k} of mf.sheetsOf(F))
                for(const q of k === "match" || k === "board" ? [] : [{}, ...k === "time" ? [{tu: "late"}] : k === "deaths" ? [{dm: "lane"}, {dm: "mid"}, {dm: "late"}] : [], {pick: Number(some)}]) {

                    const how = {tab: k, sheets: mf.sheetsOf(F), pick: null, tu: null, dm: null, addressOf: (tab, p, keep = {}) => mf.matchAddress(F.id, {}, {tab, p, ...keep}), ...q};
                    const sheet = matchPaper(F, {H: N.hero, I: N.item}, {...how, papers});
                    const there = new Set(figures(sheet)), was = said(`match ${m.id} ${k} ${JSON.stringify(q)}`);
                    expect(/class="case-lead/.test(sheet), `match ${m.id}, ${k}: the new sheet has no large answer`);
                    expect(!/\.\.\/index\.html/.test(sheet), `match ${m.id}, ${k}: the sheet leads out of the page`);
                    expect(!/undefined|NaN|\[object/.test(sheet), `match ${m.id}, ${k}: the new sheet shows a hole`);
                    if(k === "fights" && q.pick)
                        continue;
                    for(const v of was)
                        expect(there.has(v), `match ${m.id}, ${k} ${JSON.stringify(q)}: ${v} stood on the older sheet, not on this one`), kept17++;
                    opened++;

                }

        }
        expect(opened >= 6, `the match's new sheets: only ${opened} were compared`);
        console.log(`a match's sheets: ${kept17} numbers of the older ones in ${opened} sheets are on them`);

        // the open cases: a list the flat site wrote is read, and written the same way
        const cases = await load("deadlock/next/data/cases.js");
        const kept = new Map();
        globalThis.localStorage = {getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v)};
        kept.set(cases.CASES_KEY, JSON.stringify([{path: "player/7", title: "Someone", t: 2}, {path: "match/12", title: "Hidden King won 34 to 29, 31:12", t: 1}]));
        same(cases.openCases().map((c) => c.path), ["player/7", "match/12"], "open cases: the flat site's list isn't read");
        cases.noteCase("match/12", "Hidden King won 34 to 29, 31:12");
        cases.noteCase("heroes", "no case");
        for(const c of ["match/1", "match/2", "match/3"])
            cases.noteCase(c, c);
        same(cases.openCases().map((c) => c.path), ["match/3", "match/2", "match/1", "match/12"], "open cases: not the last four, newest first");
        kept.set(cases.CASES_KEY, "{broken");
        same(cases.openCases(), [], "open cases: a broken list isn't an empty one");
        delete globalThis.localStorage;

        same(mf.matchId("12ab"), null, "match file: a wrong id is taken");
        const down = (status) => ({get: async () => { throw Object.assign(new Error(`HTTP ${status}`), {status}); }, gql: async () => ({names: []})});
        const broke = await fileOf(77, down(500)), none = await fileOf(77, down(404));
        same([broke.status, broke.why], ["failed", "HTTP 500"], "match file: a failed call is not told apart");
        same(none.status, "none", "match file: an unknown match is not told apart");
        expect(/Ask again/.test(matchMissing({failed: broke.why})) && /does not have this match/.test(matchMissing({none: 77})) && /is no match id/.test(matchMissing({wrong: "x"})), "match file: a missing file doesn't say why");
        same(mf.matchAddress(5, {feed: "top", hero: "lash"}), "#/match/5?feed=top&hero=lash", "match file: the address forgets the shelf");
        console.log(`match file: ${values} values of ${files} matches as they were`);

    }

}
finally {

    mock.kill();

}

// Turning point's marks: in one row none lies over another or outside, in the order of their times, and nobody is moved without need
{

    const {aside} = await load("deadlock/next/papers/match/sheets/decided.js");
    let seed = 7, bad = "";
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for(let i = 0; i < 400 && !bad; i++) {

        const row = i % 2 ? 258 : 520, list = Array.from({length: 1 + Math.floor(rnd() * 22)}, () => [i % 3 ? rnd() * 100 : 90 + rnd() * 10, 4 + Math.floor(rnd() * 5)]).sort((a, b) => a[0] - b[0]);
        const by = aside(list, row), at = list.map(([x, w], k) => [x / 100 * row + by[k] - w / 2, x / 100 * row + by[k] + w / 2]);
        if(at.some(([a, b], k) => a < -0.01 || b > row + 0.01 || (k && a < at[k - 1][1] + 0.99)))
            bad = JSON.stringify({row, list, at});

    }
    expect(!bad, `Turning point: marks lie over each other: ${bad}`);
    expect(aside([[10, 5], [50, 5]], 258).every((x) => Math.abs(x) < 0.001), "Turning point: marks far apart are moved");

}

console.log(failed ? `\n${failed} failed, ${passed} passed` : `\nall ${passed} checks passed`);
process.exit(failed ? 1 : 0);
