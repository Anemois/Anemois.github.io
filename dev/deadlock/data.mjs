// The office's data code (deadlock/next/data/) against today's code, on the same fake API:
//   - the snapshot: the newest file whatever its age, why nothing loaded, and how old it says it is,
//   - the times in API addresses: the same address a minute later,
//   - hero, item and ability lookups by id and slug, stand-ins for unknown ids,
//   - every kind of Steam id or link, and a name search,
//   - one player's whole file,
//   - the heroes at every rank: the line-up's order and numbers, and every row of the full list in every
//     sort, cell by cell against today's hero page,
//   - a hero's file: every number and name in the head, the strip, the winning builds, the pros' build and
//     the skill orders of today's hero page is on the sheet, for every hero, at every rank, and every
//     number and name of its items, matchups, rank, length, four weeks, changes and pros cards is on the
//     file's other two sheets,
//   - the projector's reels: today's match lists, both feeds and every hero filter, row by row on the
//     shelf and the screen, and a match called up by id,
//   - a match's file: every value of the head and the scoreboard of today's match page is in it, every
//     buy is in the build orders, and a wrong, unknown or failed match says so,
//   - a match's review: every text and title of today's What decided it, Souls lead, Objectives,
//     Costliest mistakes and Every fight cards is on the three sheets, and a player picked sees only theirs,
//   - the patch notes: both feeds as one list, every line once on its sheet, sorted by whom it changes,
//   - a failed search or a failed part of a player's file is told apart from "nothing there".
//
//   node dev/deadlock/data.mjs

import {spawn} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {isDeepStrictEqual} from "node:util";
import {fileURLToPath, pathToFileURL} from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, "../..");
const load = (file) => import(pathToFileURL(path.join(site, file)));
const port = 8890 + Math.floor(Math.random() * 100);
const base = `http://127.0.0.1:${port}`;
let failed = 0, passed = 0;
const expect = (ok, msg) => (ok ? passed++ : (failed++, console.error("FAIL:", msg)));
const same = (a, b, msg) => expect(isDeepStrictEqual(a, b), msg);
const until = async (done) => {

    for(let n = 0; !done() && n < 2000; n++)
        await new Promise((r) => setTimeout(r, 5));

};
// a hero's records asked live, as the page does with the whole snapshot in hand: {orders, builds, changes}, promises
const records = (neu, S, api, cache, id) => neu.herofile.heroRecords({api, cache, withPros: async () => ({S})}, {S, L: neu.lookups.makeLookups(S), names: []}, id).live;

const mock = spawn(process.execPath, [path.join(here, "mock-api.mjs"), String(port)], {stdio: "ignore"});
await new Promise((r) => setTimeout(r, 500));

try {

    const old = {core: await load("deadlock/core.js"), ui: await load("deadlock/ui.js"), player: await load("deadlock/player.js"), view: await load("deadlock/deadlock.js")};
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
    // the office needs nothing of the old site: only core.js, which it shares with the data job; and its map is the same
    {

        const next = path.join(site, "deadlock/next");
        const strays = fs.readdirSync(next, {recursive: true}).filter((f) => f.endsWith(".js")).flatMap((f) => [...fs.readFileSync(path.join(next, f), "utf8").matchAll(/(?:from|import\()\s*"(\.[^"]+)"/g)]
            .map((m) => path.relative(next, path.resolve(next, path.dirname(f), m[1]))).filter((to) => to.startsWith("..") && !/^\.\.[\\/](core\.js|\.\.[\\/]lib[\\/])/.test(to)).map((to) => `${f} -> ${to}`));
        same(strays, [], "the office imports a file of the old site");
        for(const f of ["mapdata.js", "ground.js"])
            same(fs.readFileSync(path.join(next, "data", f), "utf8") === fs.readFileSync(path.join(site, "deadlock", f), "utf8"), true, `the old site's ${f} is not the office's`);

    }
    const dlns = JSON.parse(fs.readFileSync(path.join(site, "deadlock/dlns-players.json"), "utf8"));

    // a snapshot both codes read, built once from the fake API
    const S = await old.core.buildSnapshot({api: old.core.makeClient({base}), db: {matches: {}, cursor: {}}, dlns, proDays: 2, generalDays: 7, wiki: `${base}/api.php`});
    console.log(`snapshot: ${Object.keys(S.assets.heroes).length} heroes, ${Object.keys(S.assets.items).length} items`);

    // ------------------------------------------------ the client
    {

        const oldApi = old.core.makeClient({base}), newApi = neu.client.makeClient({base});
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
    // each row of today's table and of the new list as its cells' text (today's bars and arrows are the
    // same text); each hero of today's tier rows and of the new line as "name rate tier"
    {

        const {heroesView} = await load("deadlock/heroes.js"), hl = await load("deadlock/next/data/heroline.js");
        const {listPaper} = await load("deadlock/next/papers/heroes/list.js"), {suspect, countLine} = await load("deadlock/next/papers/heroes/line.js");
        // SNAPSHOT=<file> checks a real snapshot, too
        const snaps = [["fake API", S]];
        if(process.env.SNAPSHOT)
            snaps.push(["SNAPSHOT", JSON.parse(fs.readFileSync(process.env.SNAPSHOT, "utf8"))]);
        const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
        const rowsOf = (html) => [...html.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g)].flatMap((b) => [...b[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map((c) => text(c[1]))));
        same(hl.RANKS.map((r) => [r.key, r.label]), old.core.RANK_GROUPS.map((g) => [g.key, g.key === "all" ? "All ranks" : g.label]), "line-up: the ranks differ from the hourly job's");
        let cells = 0;
        for(const [from, snap] of snaps) {

            const H = neu.lookups.makeLookups(snap).hero;
            const own = structuredClone(snap);
            const ctx = {S: own, L: old.ui.lookups(own)};
            for(const {key: rank} of hl.RANKS) {

                const line = hl.heroLine(snap, H, rank);
                for(const sort of [undefined, "name", "tier", "wr", "pick", "ban", "kda", "nw", "dmg", "games", "nonsense"])
                    for(const dir of [undefined, "asc", "desc"]) {

                        const q = {...(rank === "all" ? {} : {rank}), ...(sort ? {sort} : {view: "table"}), ...(dir ? {dir} : {})};
                        const state = hl.lineState(new URLSearchParams(q).toString());
                        expect(state.list && state.rank === rank, `line-up ${from}: ${JSON.stringify(q)} does not open the list at that rank`);
                        const a = rowsOf(heroesView(ctx, q)), b = rowsOf(listPaper(line, state));
                        cells += a.flat().length;
                        const at = a.findIndex((r, i) => !isDeepStrictEqual(r, b[i]));
                        expect(a.length > 20 && a.length === b.length && at < 0, `line-up ${from} ${JSON.stringify(q)}: row ${at} is ${JSON.stringify(b[at])}, today ${JSON.stringify(a[at])}`);

                    }
                const grid = heroesView(ctx, {rank, view: "grid"});
                const was = [...grid.matchAll(/<span class="nm">(.*?)<\/span><span class="wr[^>]*>(.*?)<\/span>/g)].map((m) => text(m[1] + " " + m[2]));
                same(line.rows.map((r) => text(suspect(r, rank))), was, `line-up ${from} ${rank}: the line stands in another order, or shows other rates, than today's tiers`);
                const head = text(grid.match(/<p class="kicker">(.*?)<\/p>/)[1]).replace("Deadlock · ", "");
                same(countLine(line), head, `line-up ${from} ${rank}: the count reads differently`);

            }

        }
        // a hero is found by any part of the name, the start of a word first
        const names = ["Lady Geist", "Mo & Krill", "Grey Talon", "The Doorman", "Lash"].map((name) => ({name}));
        const find = (t) => hl.findInLine(names, t).map((r) => r.name).join();
        same([find("la"), find("mo&"), find("TALON"), find("door"), find("zz"), find(" ")], ["Lady Geist,Lash", "Mo & Krill", "Grey Talon", "The Doorman", "", ""], "line-up: a typed name finds the wrong hero");
        expect(hl.heroLine({assets: {heroes: {}}}, () => null) === null, "line-up: a snapshot with no hero numbers is not told apart");
        // the address keeps what it was given
        same(hl.lineAddress(hl.lineState("rank=high&view=table&sort=ban&dir=asc")), "#/heroes?rank=high&view=table&sort=ban&dir=asc", "line-up: the address changes on the way through");
        same(hl.lineAddress(hl.lineState("rank=nobody&view=grid")), "#/heroes", "line-up: an unknown rank is not all ranks");
        console.log(`line-up: ${cells} cells of the full list and every place in the line match today's page`);

    }

    // ------------------------------------------------ the evidence shelf
    // every row of today's #/items (each type, tier and sort) against the register off the hook, cell by
    // cell (an item's marks are part of its name cell in both), and every value of a row on its bag's card
    {

        const {itemsView} = await load("deadlock/items.js"), it = await load("deadlock/next/data/items.js"), ip = await load("deadlock/next/papers/items.js");
        const snaps = [["fake API", S]];
        if(process.env.SNAPSHOT)
            snaps.push(["SNAPSHOT", JSON.parse(fs.readFileSync(process.env.SNAPSHOT, "utf8"))]);
        const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
        const rowsOf = (html) => [...html.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g)].flatMap((b) => [...b[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map((c) => text(c[1]))));
        let cells = 0;
        for(const [from, snap] of snaps) {

            const I = neu.lookups.makeLookups(snap).item;
            const own = structuredClone(snap);
            const ctx = {S: own, L: old.ui.lookups(own)};
            const rows = it.itemRows(snap, I);
            for(const slot of ["all", "weapon", "vitality", "spirit"])
                for(const tier of ["all", "1", "2", "3", "4"])
                    for(const sort of [undefined, ...it.SORTS])
                        for(const dir of [undefined, "asc"]) {

                            const q = {...(slot === "all" ? {} : {slot}), ...(tier === "all" ? {} : {tier}), ...(sort ? {sort} : {}), ...(dir ? {dir} : {})};
                            const state = it.shelfState(new URLSearchParams({...q, view: "list"}).toString());
                            const a = rowsOf(itemsView(ctx, q)), b = rowsOf(ip.listPaper(rows, state, snap.general.window?.days ?? 7));
                            cells += a.flat().length;
                            const at = a.findIndex((r, i) => !isDeepStrictEqual(r, b[i]));
                            expect(a.length === b.length && at < 0, `shelf ${from} ${JSON.stringify(q)}: row ${at} is ${JSON.stringify(b[at])}, today ${JSON.stringify(a[at])}`);

                        }
            // each bag's card carries every value of its row in today's table
            for(const [r] of [rowsOf(itemsView(ctx, {}))].flat().map((row) => [row])) {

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
        console.log(`shelf: ${cells} cells of today's items table match the register, every row on its card`);

        // the shelf of godot.html: every item once, at its price and type, the best first, a stone never lower than its board and higher for whoever wins more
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
    // every item: today's item page and the record as text: the kind line, every number of the strip,
    // the marks, what it does, and every cell of the heroes who buy it, in the same order; each order
    // of the heroes holds the same rows; an unknown name has no record; links to items lead to it
    {

        const {itemView} = await load("deadlock/items.js"), it = await load("deadlock/next/data/items.js"), ir = await load("deadlock/next/papers/item.js"), ic = await load("deadlock/next/papers/itemcase.js");
        const parts = await load("deadlock/next/papers/file/parts.js");
        const snaps = [["fake API", S]];
        if(process.env.SNAPSHOT)
            snaps.push(["SNAPSHOT", JSON.parse(fs.readFileSync(process.env.SNAPSHOT, "utf8"))]);
        const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&ldquo;|&rdquo;/g, '"').replace(/\s+/g, " ").trim();
        const rowsOf = (html) => [...html.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g)].flatMap((b) => [...b[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map((c) => text(c[1]))));
        let items = 0, cells = 0;
        for(const [from, snap] of snaps) {

            const L = neu.lookups.makeLookups(snap);
            const own = structuredClone(snap);
            const ctx = {S: own, L: old.ui.lookups(own)};
            for(const id of Object.keys(snap.assets.items)) {

                const slug = L.item(id).slug;
                const was = itemView(ctx, slug), R = it.itemRecord(snap, L, slug);
                if(!R) {

                    expect(/No item called/.test(was), `record ${from}: ${slug} has no record but has today's page`);
                    continue;

                }
                const now = text(ir.itemPaper(R, it.recordState("")));
                items++;
                // the strip's numbers and the head's facts
                const strip = [...was.matchAll(/<div class="stat[^"]*"><span class="lbl">[^<]*<\/span><b>([\s\S]*?)<\/b>/g)].map((m) => text(m[1]));
                const values = strip.concat([R.item.name, Number(R.item.cost).toLocaleString("en-US")], R.tags.map((t) => t.t), R.item.desc ? [text(R.item.desc)] : []);
                const missing = values.filter((v) => !now.includes(v));
                expect(!missing.length, `record ${from} ${slug}: lacks ${JSON.stringify(missing)} (today ${JSON.stringify(strip)})`);
                const a = rowsOf(was), b = rowsOf(ir.itemPaper(R, it.recordState("")));
                cells += a.flat().length;
                same(b, a, `record ${from} ${slug}: the heroes read differently from today's page`);
                // the same in the new look (itemcase.js): the rate, and every hero's
                const fresh = text(ic.itemPaper(R, it.recordState(""), L.hero)), rates = [...(R.row ? [R.row.win_rate] : []), ...R.heroes.map((x) => x.wr)].map((x) => (x * 100).toFixed(1));
                expect(rates.every((x) => fresh.includes(x)) && R.heroes.every((x) => fresh.includes(x.name)), `record ${from} ${slug}: the new file lacks a win rate or a hero`);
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
        console.log(`record: ${items} items read as today's item page, ${cells} cells of their heroes`);

    }

    // ------------------------------------------------ the wire
    // today's Pro page and the wire's strip as text, on the same answers from the API, for every group,
    // range and order and a picked hero: every number and name on today's page is on the strip, and
    // every build id; a group with no matches says so
    {

        const {proView} = await load("deadlock/pro.js"), pr = await load("deadlock/next/data/pro.js"), {wirePaper} = await load("deadlock/next/papers/pro.js");
        const {proWinningBuilds} = await load("deadlock/next/data/builds.js");
        const snaps = [["fake API", S]];
        if(process.env.SNAPSHOT)
            snaps.push(["SNAPSHOT", JSON.parse(fs.readFileSync(process.env.SNAPSHOT, "utf8"))]);
        // a skill's upgrades I to III on today's page are the grid's 1 to 3
        const text = (html) => html.replace(/<b>(I{1,3})<\/b>/g, (m, t) => ` ${t.length} `).replace(/<a [^>]*title="([^"]*)"[^>]*>(<img[^>]*>)?<\/a>/g, " $1 ").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ");
        // a number in a match line's "x min ago" counts from now, and the strip gives its span in days, not
        // to the minute as today's page, so both are left out
        // (a day of the month may be written 01 or 1)
        const tokens = (t) => new Set((t.replace(/\d+ (min|h|days) ago|just now|, \d\d:\d\d [AP]M/g, " ").match(/\d[\d,.]*%?|[A-Za-z][A-Za-z'-]{2,}/g) || []).map((x) => x.replace(/^0(\d)$/, "$1")));
        // words of today's page that are its own furniture, not data
        const FURNITURE = new Set(["Pro", "meta", "Eternus", "Night", "Shift", "DLNS", "All", "pros", "This", "week", "days", "Matches", "Accounts", "Hero", "picks", "Win", "rate",
            "Heroes", "Pick", "share", "KDA", "Souls", "Games", "Picks", "weeks", "What", "buy", "won", "Bought", "pairs", "play", "together", "Most", "active", "Latest", "matches", "games",
            "builds", "that", "win", "Builds", "could", "not", "loaded", "mean", "Untitled", "build", "Skill", "order", "Pros", "player", "players", "upgrade", "unlock", "Rank", "Author",
            "rank", "Unranked", "Early", "game", "Mid", "Late", "kills", "Team", "souls", "vs", "and", "the", "from", "has", "more", "than", "lost", "month", "these", "No", "yet", "Not", "enough", "item", "data", "Account", "Dec", "Nov", "Jan"]);
        let pages = 0, values = 0, ids = 0;
        for(const [from, snap] of snaps) {

            const look = neu.lookups.makeLookups(snap), own = structuredClone(snap);
            const api = neu.client.makeClient({base}), live = new Map();
            const ctx = {S: own, L: old.ui.lookups(own), api, live: (k, fn) => (live.has(k) ? live : live.set(k, fn())).get(k)};
            const nctx = {S: snap, api, live: ctx.live};
            const pickSlug = look.hero(snap.pro.cohorts.pro.heroes[0]?.hero_id).slug;
            const cases = [];
            for(const g of pr.GROUPS)
                for(const r of pr.RANGES)
                    cases.push({c: g.k, range: r.k});
            cases.push({c: "pro", range: "7", sort: "wr", dir: "asc"}, {c: "e6", range: "7", hero: pickSlug}, {c: "pro", range: "7", sort: "name"});
            for(const q of cases) {

                const page = await proView(ctx, q);
                const state = pr.proState(new URLSearchParams(Object.entries(q).filter(([, v]) => v != null)).toString());
                const R = pr.proReport(snap, look, state);
                const builds = R.matches ? await proWinningBuilds(nctx, R.key, R.accounts, R.pick) : [];
                const now = wirePaper(R, state, {builds, H: look.hero, I: look.item, A: look.ability});
                const a = tokens(text(page)), b = tokens(text(now));
                const missing = [...a].filter((t) => !b.has(t) && !FURNITURE.has(t));
                pages++;
                values += a.size;
                expect(!missing.length, `wire ${from} ${JSON.stringify(q)}: lacks ${JSON.stringify(missing.slice(0, 12))}${missing.length > 12 ? ` and ${missing.length - 12} more` : ""}`);
                // every build id of today's page
                const was = [...page.matchAll(/class="wb-id">(\d+)</g)].map((m) => m[1]);
                ids += was.length;
                expect(was.every((id) => now.includes(`Build id <b>${id}</b>`)), `wire ${from} ${JSON.stringify(q)}: build ids ${was} not all on the strip`);
                // the heroes in the same order as today's table
                const order = (html, re) => [...html.matchAll(re)].map((m) => m[1]);
                same(order(now, /<tr[^>]*><th scope="row"><a href="#\/hero\/([^"]+)"/g), order(page, /data-href="#\/hero\/([^"]+)"/g), `wire ${from} ${JSON.stringify(q)}: the heroes stand in another order`);

            }

        }
        // a group with no matches says so
        const none = structuredClone(S);
        none.pro.cohorts.dlns = {...none.pro.cohorts.dlns, matches: 0, heroes: [], items: [], duos: [], players: 0, player_games: 0};
        const empty = wirePaper(pr.proReport(none, neu.lookups.makeLookups(none), pr.proState("c=dlns")), pr.proState("c=dlns"), {builds: [], H: () => ({}), I: () => ({})});
        expect(/No Night Shift matches/.test(empty), "wire: a group with no matches doesn't say so");
        same(pr.proAddress(pr.proState("c=e6&range=30&sort=wr&dir=asc&hero=haze")), "#/pro?c=e6&range=30&sort=wr&dir=asc&hero=haze", "wire: the address changes on the way through");
        same(pr.proAddress(pr.proState("c=nope&range=5")), "#/pro", "wire: unknown words are not the defaults");
        console.log(`wire: ${pages} reports hold every number and name of today's Pro page (${values} values, ${ids} build ids)`);

    }

    // ------------------------------------------------ the wanted wall
    // today's Leaderboard page and the wall on the same answers from the API, for every region, a hero's
    // ladder and both pages: the same ranks, names, links (only a name with one account), shared names,
    // DLNS tags and top heroes, in the same order; the posters are the first nine
    {

        const {leaderboardView} = await load("deadlock/leaderboard.js"), wd = await load("deadlock/next/data/wanted.js"), wp = await load("deadlock/next/papers/wanted.js");
        const look = neu.lookups.makeLookups(S), own = structuredClone(S);
        const api = neu.client.makeClient({base}), live = new Map();
        const ctx = {S: own, L: old.ui.lookups(own), api, live: (k, fn) => (live.has(k) ? live : live.set(k, fn())).get(k)};
        const heroSlug = look.hero(look.heroIds()[2]).slug;
        const cases = [...wd.REGIONS.map((r) => ({region: r.k})), {region: "Asia", hero: heroSlug}, {region: "Europe", page: "1"}];
        // a row of either page as {rank, name, id, shared, dlns, heroes}
        const fromOld = (html) => [...html.matchAll(/<tr><td class="n pos">([\d,]+)<\/td><td>(.*?)<\/td><td><span class="hs">(.*?)<\/span><\/td><\/tr>/g)].map(([, rank, who, hs]) => ({
            rank: Number(rank.replace(/,/g, "")), name: who.replace(/<span class="tag">DLNS<\/span>|<small.*$/g, "").replace(/<[^>]+>/g, ""), id: who.match(/href="#\/player\/(\d+)"/)?.[1] || null,
            shared: Number(who.match(/(\d+) accounts share/)?.[1] || 0), dlns: who.includes("DLNS"), heroes: [...hs.matchAll(/title="([^"]*)"/g)].map((m) => m[1])}));
        const fromNew = (html) => [...html.matchAll(/<tr(?: class="hung")?><td class="n">([\d,]+)<\/td><th scope="row">(.*?)<\/th><td class="hs">(.*?)<span class="sr-only">/g)].map(([, rank, who, hs]) => ({
            rank: Number(rank.replace(/,/g, "")), name: who.replace(/ <span class="tag">DLNS<\/span>|<small.*$/g, "").replace(/<[^>]+>/g, ""), id: who.match(/href="#\/player\/(\d+)"/)?.[1] || null,
            shared: Number(who.match(/(\d+) accounts share/)?.[1] || 0), dlns: who.includes("DLNS"), heroes: [...hs.matchAll(/title="([^"]*)"/g)].map((m) => m[1])}));
        let rows = 0;
        for(const q of cases) {

            const page = await leaderboardView(ctx, q);
            const state = wd.wantedState(new URLSearchParams(q).toString());
            const got = await wd.ladder({api, live: ctx.live}, look, state);
            const W = wd.wantedWall(S, got, state);
            const where = wp.wantedWhere(state, W, look.hero);
            const a = fromOld(page), b = fromNew(wp.wantedList(W, state, {H: look.hero, where}));
            rows += a.length;
            expect(a.length > 0, `wanted ${JSON.stringify(q)}: today's page shows no rows`);
            // today's page shows only the heroes the snapshot knows; so does the wall's check
            same(b.map((r) => ({...r, heroes: r.heroes.filter((n) => !/^Hero \d+$/.test(n))})), a, `wanted ${JSON.stringify(q)}: the list differs from today's page`);
            // the posters: the first nine, the first on top, each name linked only with one account
            const posters = W.posters.map((r, i) => wp.posterHtml(r, i, {H: look.hero, where}));
            same(W.posters.map((r) => r.rank), a.slice(0, 9).map((r) => r.rank).filter(() => q.page !== "1").concat(q.page === "1" ? W.posters.map((r) => r.rank) : []), `wanted ${JSON.stringify(q)}: the posters aren't the first nine`);
            expect(posters.every((h, i) => (W.posters[i].id ? h.startsWith(`<a class="wt-poster`) && h.includes(`href="#/player/${W.posters[i].id}"`) : h.startsWith("<div"))), `wanted ${JSON.stringify(q)}: a poster links where it shouldn't`);

        }
        // a failed call and an empty ladder say so
        const failed = wd.wantedWall(S, {entries: [], error: "HTTP 500"}, wd.wantedState(""));
        expect(/couldn't be read \(HTTP 500\)/.test(wp.wantedList(failed, wd.wantedState(""), {H: look.hero, where: "Europe"})), "wanted: a failed call doesn't say so");
        const none = wd.wantedWall(S, {entries: []}, wd.wantedState("region=Asia"));
        expect(/Nobody is on the Asia ladder/.test(wp.wantedList(none, wd.wantedState("region=Asia"), {H: look.hero, where: "Asia"})) && !none.posters.length, "wanted: an empty ladder doesn't say so");
        same(wd.wantedAddress(wd.wantedState("region=Asia&hero=haze&page=2")), "#/leaderboard?region=Asia&hero=haze&page=2", "wanted: the address changes on the way through");
        same(wd.wantedAddress(wd.wantedState("region=Mars&page=-3")), "#/leaderboard", "wanted: unknown words are not the defaults");
        // the wall of godot.html: whose name several have is known by the one pro among them; every row leads somewhere, reads, and is found by what one types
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
        console.log(`wanted: ${cases.length} ladders match today's Leaderboard page (${rows} rows: ranks, names, links, shared names, tags, heroes)`);

    }

    // ------------------------------------------------ the patch notes
    // both feeds as one list: whole posts, the forum's beginnings read back into lines, nothing twice; a patch sorted by whom it changes, with every one of
    // its lines once, and what is written on its sheet
    {

        const pd = await load("deadlock/next/data/patches.js"), pn = await load("deadlock/next/data/patchnotes.js"), pp = await load("deadlock/next/papers/patches.js"), np = await load("deadlock/next/papers/notes.js");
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
        // today's typewriter reads the same list
        const typed = pp.sheetPaper(p, pd.patchNames(look));
        expect(typed.includes("Read it on Steam") && (typed.match(/<li /g) || []).length === p.lines.length && /Read all of it on/.test(pp.sheetPaper(cut, null)), "typewriter: a sheet of today's page");
        console.log(`patches: ${pile.length} posts, ${lines} lines, each once on its sheet`);

    }

    // ------------------------------------------------ a hero's file
    // today's page and the new file as text, on the same answers from the API: every number and every
    // word in the parts this file has must be there, as often
    {

        const {heroView} = await load("deadlock/heroes.js"), hf = await load("deadlock/next/data/herofile.js"), {heroPaper} = await load("deadlock/next/papers/hero/file.js"), {heroPaper: newHero} = await load("deadlock/next/papers/hero/case.js");
        const {RANKS} = await load("deadlock/next/data/heroline.js"), ha = await load("deadlock/next/data/heroagainst.js");
        const kept = new Map();
        const shared = (api) => ({get: (p, q) => {

            const key = p + JSON.stringify({...q, min_unix_timestamp: null});
            return (kept.has(key) ? kept : kept.set(key, api.get(p, q))).get(key);

        }});
        const snaps = [["fake API", S, base]];
        // SNAPSHOT=<file> LIVE=<api> checks real heroes, too
        if(process.env.SNAPSHOT && process.env.LIVE)
            snaps.push(["real data", JSON.parse(fs.readFileSync(process.env.SNAPSHOT, "utf8")), process.env.LIVE]);
        const count = (html, re) => {

            const text = html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&[a-z]+;/g, " ");
            const out = new Map();
            for(const t of text.match(re) || [])
                out.set(t, (out.get(t) || 0) + 1);
            return out;

        };
        // today's parts: the head, the strip, and the three cards; a build's items are pictures there, so
        // their titles count, and a build's upgrades I to III are the new grid's 1 to 3
        const names = (html) => html.replace("The items table below shows what everyone buys.", "").replace(/<a [^>]*title="([^"]*)"[^>]*>(<img[^>]*>)?<\/a>/g, " $1 ").replace(/<b>(I{1,3})<\/b>/g, (m, t) => ` ${t.length} `);
        const part = (html, from, to) => {

            const a = html.indexOf(from);
            return a < 0 ? "" : html.slice(a, html.indexOf(to, a));

        };
        let numbers = 0, words = 0, files = 0, withBuilds = 0, against = 0;
        // the parts of today's page the file's second and third sheets hold
        const LATER = /^<section[^>]*><header><h3>(Items on|Matchups|Win rate by rank|Strongest|Scales into|Last 4 weeks|Recent changes|Pros on this hero)/;
        for(const [from, snap, at] of snaps) {

            const look = neu.lookups.makeLookups(snap), own = structuredClone(snap);
            const api = shared(neu.client.makeClient({base: at})), cache = neu.cache.makeCache(), L = old.ui.lookups(own);
            const live = new Map();
            const ctx = {S: own, L, api, live: (k, fn) => (live.has(k) ? live : live.set(k, fn())).get(k)};
            const ids = look.heroIds().filter((id) => snap.general.groups.all.heroes.some((h) => h.hero_id === id));
            for(const id of from === "fake API" ? ids : ids.slice(0, 6))
                for(const {key: rank} of id === ids[0] || id === ids[3] ? RANKS : [RANKS[0]]) {

                    const slug = look.hero(id).slug;
                    const page = await heroView(ctx, slug, rank === "all" ? {} : {rank});
                    const cards = page.split(/(?=<section class="dl-card)/).filter((c) => /^<section[^>]*><header><h3>(Winning builds on|Skill order|[^<]* build path)/.test(c)).map((c) => c.slice(0, c.indexOf("</section>")));
                    const was = names(part(page, `<header class="dl-herohead">`, "</header>") + part(page, `<div class="dl-strip">`, `<div class="dl-cols">`) + cards.join(" "));
                    const F = hf.heroFile(snap, look, slug, rank), got = records(neu, snap, api, cache, id);
                    const [builds, orders] = await Promise.all([got.builds, got.orders]);
                    withBuilds += builds?.length ? 1 : 0;
                    const now = heroPaper(F, {I: look.item, live: {builds, orders}});
                    // the same in the new look (hero/case.js): the rate, every build's id and all it holds
                    const fresh = newHero(F, {H: look.hero, I: look.item, live: {builds, orders}}), holds = (builds || []).flatMap((b) => [`Copy id ${b.id}<`, ...b.cats.flatMap((c) => c.items.map((i) => `<span>${old.ui.esc(look.item(i).name)}</span>`))]);
                    expect((!F.me || fresh.includes(`>${(F.me.win_rate * 100).toFixed(1)}<`)) && holds.every((x) => fresh.includes(x)), `hero file ${from} ${slug} ${rank}: the new file lacks ${holds.find((x) => !fresh.includes(x)) || "the win rate"}`);
                    // a stage named in another script is numbered on the first screen
                    const first = part(fresh, `<section class="block best">`, "<details"), foreign = [...first.matchAll(/<h4>([^<]*)/g)].find((h) => /[^\p{Script=Latin}\p{Script=Common}]/u.test(h[1]));
                    expect(!foreign, `hero file ${from} ${slug} ${rank}: a stage reads ${foreign?.[1]}`);
                    // the second and third sheets, against today's other cards
                    const A = ha.heroAgainst(snap, look, F), patches = await api.get("/v1/patches").catch(() => []);
                    const changes = ha.heroChanges(patches, [F.hero.name, ...F.abilities.map((a) => a.name)]);
                    const later = page.split(/(?=<section class="dl-card)/).filter((c) => LATER.test(c)).map((c) => c.slice(0, c.indexOf("</section>")));
                    against += later.length;
                    const sheets = ["against", "time"].map((tab) => heroPaper(F, {H: look.hero, I: look.item, live: {changes}, A, tab})).join(" ");
                    expect(sheets.includes(`aria-current="page">Matchups &amp; items`) || !sheets, `hero file ${slug}: the second tab does not open in the file`);
                    // a hero met is a picture with their name as its title, then their name: on the sheet only the name counts
                    const metText = names(later.join(" ").replace(/<a class="hico[^"]*"[^>]*>.*?<\/a>/g, ""));
                    for(const [oldText, newText, which] of [[was, now, "first sheet"], [metText, sheets, "other sheets"]])
                        for(const [what, re] of [["numbers", /[▲▼−+-]?\d[\d,.]*[%kM]?/g], ["words", /[A-Za-z][A-Za-z'’-]{2,}/g]]) {

                            const a = count(oldText, re), b = count(newText, re);
                            const lower = new Map([...b].reduce((m, [t, n]) => m.set(t.toLowerCase(), (m.get(t.toLowerCase()) || 0) + n), new Map()));
                            const lost = [...a].filter(([t, n]) => (what === "words" ? !lower.has(t.toLowerCase()) : (b.get(t) || 0) < n));
                            expect(!lost.length, `hero file ${from} ${slug} ${rank} ${which}: ${what} of today's page missing: ${lost.map(([t, n]) => `${t} (${n}, now ${b.get(t) || 0})`).join(" ").slice(0, 300)}`);
                            if(what === "words")
                                words += a.size;
                            else
                                numbers += a.size;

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
        expect(against > files * 3, "hero file: today's page had almost no matchup, item or rank cards, so they weren't checked");
        same([hf.heroAddress("lash", hf.heroState("rank=high&tab=against")), hf.heroAddress("lash", hf.heroState("tab=time")), hf.heroAddress("lash", hf.heroState("tab=x"))],
            ["#/hero/lash?rank=high&tab=against", "#/hero/lash?tab=time", "#/hero/lash"], "hero file: the sheet in the address changes on the way through");
        console.log(`hero file: ${files} files, ${numbers} numbers and ${words} words of today's page are on the sheets (${against} cards of the other two)`);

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

        const L = old.ui.lookups(structuredClone(S)), N = neu.lookups.makeLookups(S);
        const pick = (x) => x && {name: x.name, icon: x.icon, slug: x.slug};
        const heroIds = Object.keys(S.assets.heroes).map(Number), itemIds = Object.keys(S.assets.items).map(Number);
        for(const id of [...heroIds, 99999])
            same(pick(N.hero(id)), pick(L.H(id)), `lookups: hero ${id} differs`);
        for(const id of [...itemIds, 99999])
            same({...pick(N.item(id)), slot: N.item(id).slot}, {...pick(L.I(id)), slot: L.I(id).slot}, `lookups: item ${id} differs`);
        for(const id of [...Object.keys(S.assets.abilities || {}).slice(0, 20), 99999])
            same(N.ability(id), L.AB(id), `lookups: ability ${id} differs`);
        for(const s of [...heroIds.map((id) => L.H(id).slug), ...heroIds.map(String), "nobody"])
            same(N.heroBySlug(s), L.heroBySlug(s), `lookups: hero slug ${s} differs`);
        for(const s of [...itemIds.map((id) => L.I(id).slug), ...itemIds.map(String), "nothing"])
            same(N.itemBySlug(s), L.itemBySlug(s), `lookups: item slug ${s} differs`);
        expect(N.heroByName(` ${L.H(heroIds[0]).name.toUpperCase()} `) === heroIds[0], "lookups: a hero's name in capitals is not found");
        console.log(`lookups: ${heroIds.length} heroes, ${itemIds.length} items, slugs both ways`);

    }

    // ------------------------------------------------ ids and search
    {

        const IDS = ["76561198000000000", "https://steamcommunity.com/profiles/76561198012345678/", "steamcommunity.com/profiles/76561197960265729", "[U:1:12345]", "U:1:99", "u:1:7",
            "1234567890", "42", "  42  ", "12345678901", "Lash", "", "https://steamcommunity.com/id/somebody", "7656119800000000", "[U:1:]", "0"];
        for(const t of IDS)
            same(neu.players.parseId(t), old.player.parseId(t), `ids: "${t}" reads differently`);
        console.log(`ids: ${IDS.length} kinds of id and link read the same`);

        // today's search page, with the call it makes caught on its way through the cache
        const oldSearch = async (api, text) => {

            let caught = null, redirect = null;
            const cache = new Map();
            const ctx = {S, L: old.ui.lookups(structuredClone(S)), api, live: (k, fn) => {

                if(!cache.has(k))
                    cache.set(k, fn().then((v) => (caught = v)));
                return cache.get(k);

            }};
            const out = await old.player.playersView(ctx, {q: text});
            redirect = out?.redirect || null;
            return {caught, redirect, html: typeof out === "string" ? out : ""};

        };
        const api = neu.client.makeClient({base});
        for(const text of ["Test", "Test Pro"]) {

            const was = await oldSearch(old.core.makeClient({base}), text);
            const now = await neu.players.findPlayers(api, text, {cache: neu.cache.makeCache()});
            same(now.kind, "found", `search "${text}": the new code found nothing`);
            same(now.players?.map((p) => [p.id, p.name, p.badge]), (was.caught || []).map((p) => [p.account_id, p.personaname, p.last_team_avg_badge || 0]), `search "${text}": different players`);
            same(now.players?.[0].games, 37, `search "${text}": the games of 30 days, which tell namesakes apart, are missing`);

        }
        for(const text of ["76561198000000000", "[U:1:12345]"]) {

            const was = await oldSearch(old.core.makeClient({base}), text);
            const now = await neu.players.findPlayers(api, text);
            same(`#/player/${now.id}`, was.redirect, `search "${text}": the id goes elsewhere`);

        }
        // a search that fails: today's page says "no players found", the new code says it failed
        const down = neu.client.makeClient({base: "http://127.0.0.1:1", tries: 0});
        const wasDown = await oldSearch(old.core.makeClient({base: "http://127.0.0.1:1"}), "zzz").catch((e) => ({html: "threw " + e.message}));
        const nowDown = await neu.players.findPlayers(down, "zzz");
        expect(/No players found/.test(wasDown.html), "search: today's page no longer hides a failed search (the test needs a look)");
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
        let caught = null;
        const ctx = {S, L: old.ui.lookups(structuredClone(S)), api: old.core.makeClient({base}), live: (k, fn) => fn().then((v) => (k.startsWith("player-") ? (caught = v) : v))};
        await old.player.playerView(ctx, String(id), {}).catch((e) => console.log("today's player page:", e.message));
        // everything a dossier can hold of a player, once nothing more is on its way
        const whole = async (api, who) => {

            const d = neu.dossier.openDossiers({api}).open(who);
            d.want(["lobbies", "lanes", "more", "buys", "older", "climb", "people"]);
            await until(() => !d.busy);
            return d.P;

        };
        const P = await whole(neu.client.makeClient({base}), id);
        expect(caught && P, "player: one of the two codes loaded nothing");
        // only what the sheets read is asked for, so a row is held against the same fields of the old one
        const fields = (got, was) => was && Object.fromEntries(Object.keys(got).map((k) => [k, was[k] ?? null]));
        const rows = (got, was, what) => {

            same(got.length, was.length, `player: ${what}: how many`);
            same(got, got.map((r, i) => fields(r, was[i])), `player: ${what} differ`);

        };
        same(P.profile, caught.profile, "player: profile differs");
        same(P.rank, caught.rank, "player: rank differs");
        same(P.range, caught.group, "player: rank range differs");
        expect(P.history.length > 200 && P.whole, "player: the history stops at the short list");
        const unranked = (list) => list.map(({ranked_display_badge, ...r}) => r);
        rows(unranked(P.history), unranked(caught.history), "the match history");
        const climbed = caught.history.filter((m) => m.match_mode === 4 && m.ranked_display_badge);
        same(P.climb.map((m) => [m.match_id, m.ranked_display_badge]), climbed.map((m) => [m.match_id, m.ranked_display_badge]), "player: the ranks after the ranked games differ");
        expect(climbed.length > 200 && new Set(climbed.map((m) => m.ranked_display_badge)).size > 2, "player: the fake climb is too short or flat to test");
        rows(P.games, caught.rows, "the detailed games");
        same(Object.keys(P.lobbies), Object.keys(caught.lobbies), "player: other lobbies");
        const bySlot = (list) => list.slice().sort((a, b) => a.player_slot - b.player_slot);
        for(const [m, list] of Object.entries(P.lobbies))
            rows(bySlot(list), bySlot(caught.lobbies[m]), `the lobby of ${m}`);
        rows(P.mates, caught.mates, "the mates");
        rows(P.rivals, caught.enemies, "the rivals");
        same(Object.entries(P.names).map(([k, x]) => [k, x.personaname]), Object.entries(caught.names).map(([k, x]) => [k, x.personaname]), "player: names differ");
        same(P.missing, [], "player: a part is missing on a working API");
        expect(P.games.length > 0 && Object.keys(P.lobbies).length > 0 && !P.noGames, "player: the fake player has no games");
        // the typical players come from the hourly job's files (answers.mjs holds those against the API)
        Object.assign(P, {typical: caught.dists, typicalBrawl: caught.brawl});
        console.log(`player ${id}: ${P.games.length} games, ${Object.keys(P.lobbies).length} lobbies, ${P.history.length} in history, all parts the same`);

        // the file's seven sheets: every number on today's tab, with every filter, is on the sheet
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
            const oldCtx = {...ctx, api: shared(old.core.makeClient({base})), live: (k, fn) => fn()};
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
                const some = early(pk.BOUGHT_LIMIT), all = early(100), typed = (p, x) => file.filePaper(p, state, {H, I, extra: x, look: {...fresh, sheets}}).split(`data-sheet="builds"`)[1];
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
            const {look: fresh} = await load("deadlock/next/papers/file/case.js"), {sheets} = await load("deadlock/next/papers/sheets/all.js");
            const plain = (t) => t.replace(/^[−+-]|%|[.,]$/g, ""), told = cases.map(() => new Set()), old7 = cases.map(() => []);
            for(const tab of pf.TYPED) {

                for(const f of cases) {

                    const q = {...f, ...(tab === "overview" ? {} : {tab})};
                    const was = await old.player.playerView(oldCtx, String(id), q);
                    const state = pf.fileState(new URLSearchParams(q).toString());
                    const extra = await extraOf(tab, state);
                    if(tab === "builds")
                        buildsEarly(state, extra, f);
                    expect(!pf.notYet(P, state), `file ${tab}: still waits for something`);
                    const now = file.filePaper(P, state, {H, I, patches, extra});
                    const a = numbers(typeof was === "string" ? was : ""), b = numbers(now);
                    const lost = [...a].filter(([t, n]) => (b.get(t) || 0) < n).map(([t, n]) => `${t}×${n - (b.get(t) || 0)}`);
                    expect(!lost.length, `file ${tab} ${JSON.stringify(f)}: today's numbers missing from the sheet: ${lost.slice(0, 12).join(" ")}`);
                    checked += a.size;
                    const at = cases.indexOf(f), html = file.filePaper(P, state, {H, I, patches, extra, look: {...fresh, sheets}});
                    expect(!/undefined|NaN|\[object/.test(html), `new file ${tab} ${JSON.stringify(f)}: ${/.{40}(undefined|NaN|\[object).{20}/.exec(html)?.[0]}`);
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
                    expect(!lost.length, `new file ${JSON.stringify(f)}: numbers of today's ${tab} sheet are nowhere in it: ${lost.slice(0, 20).join(" ")}`);

                }
            expect(compared > 3, `file builds: only ${compared} builds with times of the same build`);
            console.log(`player file: ${pf.TYPED.length} sheets × ${cases.length} filters, ${checked} distinct numbers checked against today's tabs`);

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
    // every row of today's #/matches (both feeds, every hero filter) against the reels on the shelf and
    // the screen each one runs: the same matches in the same order, and every value of the row (rank,
    // each hero with its player and K/D/A, both teams' souls or kills, length, when, the pros) on the screen
    {

        const {matchesView} = await load("deadlock/matches.js"), rl = await load("deadlock/next/data/reels.js"), {screenPaper} = await load("deadlock/next/papers/matches/screen.js"), {frame} = await load("deadlock/next/papers/matches/film.js");
        const L = old.ui.lookups(structuredClone(S)), H = neu.lookups.makeLookups(S).hero;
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

                const slug = hero == null ? undefined : L.H(hero).slug;
                const html = await matchesView({S, L, api, live: (k, fn) => fn()}, {feed: feed === "top" ? "top" : undefined, hero: slug});
                const was = [...html.matchAll(/<a class="mrow" href="[^"]*match\/(\d+)">([\s\S]*?)<\/a>/g)];
                const reels = rl.shelf(feed === "pro" ? S.pro.recent : newTop, H, hero);
                const where = `reels ${feed} ${slug || "any hero"}`;
                same(reels.map((r) => String(r.id)), was.map((m) => m[1]), `${where}: other matches, or in another order, than today's list`);
                for(const [i, m] of was.entries()) {

                    const r = reels[i];
                    if(!r)
                        break;
                    // godot.html's projector: the winners first, and both teams' heroes and kills
                    const f = unesc(frame(r, {feed}).match(/aria-label="([^"]*)"/)[1]), w = r.won, k = r.sides.map((t) => t.reduce((n, p) => n + p.k, 0));
                    expect(f.startsWith(`${["Hidden King", "Archmother"][w]} won, ${k[w]} to ${k[1 - w]} kills, `) && f.indexOf(` against ${r.sides[1 - w][0].name}`) > 0 && r.pros.every((n) => f.includes(`(${n})`)), `${where}: the film says "${f}"`);
                    const screen = screenPaper(r), shown = text(screen) + " " + [...screen.matchAll(/title="([^"]*)"/g)].map((t) => unesc(t[1])).join(" | ");
                    const row = m[2];
                    const want = [...row.matchAll(/title="([^"]*)"/g)].map((t) => unesc(t[1])).filter((t) => !/^Team (souls|kills)$/.test(t))
                        .concat([...row.matchAll(/<(?:b|small)[^>]*>([^<]*)<\/(?:b|small)>/g)].map((t) => unesc(t[1]).trim()).filter(Boolean));
                    for(const v of want.flatMap((v) => (v.includes(", ") && /class="pros"/.test(row) && row.includes(v) ? v.split(", ") : [v])))
                        expect(shown.includes(v), `${where}, match ${m[1]}: today's row shows "${v}", the screen doesn't`);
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
        console.log(`reels: ${rows} rows and ${values} values of today's match lists are on the shelf and the screen`);

    }


    // ------------------------------------------------ a match's file
    // today's #/match/<id> head and scoreboard, value by value (each cell's text, each hover title), in
    // the new file's text and titles; every buy of every player in the build orders
    {

        const {matchView} = await load("deadlock/matches.js"), mf = await load("deadlock/next/data/matchfile.js");
        const {matchPaper, matchMissing} = await load("deadlock/next/papers/match/file.js"), {matchPaper: newMatch} = await load("deadlock/next/papers/match/case.js");
        const unesc = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
        const text = (html) => unesc(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
        const titles = (html) => [...html.matchAll(/title="([^"]*)"/g)].map((t) => unesc(t[1]));
        const oldApi = old.core.makeClient({base}), newApi = neu.client.makeClient({base});
        const L = old.ui.lookups(structuredClone(S)), N = neu.lookups.makeLookups(S);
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

            const html = await matchView({S, L, api: oldApi, live: (k, fn) => fn()}, String(m.id));
            const {F, ...got} = await fileOf(m.id);
            expect(F, `match ${m.id}: no file (${JSON.stringify(got)})`);
            if(!F)
                continue;
            const paper = matchPaper(F, {H: N.hero, I: N.item});
            const shown = text(paper) + " | " + titles(paper).join(" | ");
            const head = html.match(/<header class="dl-matchhead"[\s\S]*?<\/header>/)[0];
            const board = html.match(/<section class="dl-card scoreboard">[\s\S]*?<\/section>/)[0].replace(/<tr class="pdetail"[\s\S]*?<\/tr>/g, "").replace(/<thead>[\s\S]*?<\/thead>/g, "").replace(/<button class="help"[\s\S]*?<\/button>/g, "");
            const want = [...head.matchAll(/<(?:b|small|span|em)[^>]*>([^<]+)<\/(?:b|small|span|em)>/g)].map((t) => unesc(t[1]).trim())
                .concat(text(head.match(/<p class="kicker">([\s\S]*?)<\/p>/)[1]).split(" · "))
                .concat([...board.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].flatMap((c) => [...c[1].matchAll(/>([^<>]+)</g)].map((t) => unesc(t[1]).trim())))
                .concat(titles(board)).concat(titles(head))
                .map((v) => v.replace(/^· /, "").trim()).filter((v) => v && v !== "·" && v !== "/");
            for(const v of want)
                expect(shown.includes(v), `match ${m.id}: today's page shows "${v}", the file doesn't`);
            values += want.length;
            // the same in the new look (match/case.js): each player's line, their score and all they bought; and nothing "then" that came before
            const fresh = newMatch(F, {H: N.hero, I: N.item}), lines = fresh.split(`<li class="mf-player">`).slice(1).map(text), fight = /Won a fight .* at (\d+):(\d+)<\/strong><span>Then took/.exec(fresh);
            expect(lines.length === 12 && fresh.includes(F.won === 0 ? "Hidden King won" : "Archmother won"), `match ${m.id}: the new file has ${lines.length} players`);
            for(const p of F.teams.flatMap((t) => t.players)) {

                const line = lines.find((x) => x.includes(p.name || `Account ${p.account}`) && x.includes(`${p.k} / ${p.d} / ${p.a}`)) || "";
                expect((p.score == null || line.includes(` ${Math.round(p.score)} `)) && p.buys.every((x) => line.includes(N.item(x.id).name)), `match ${m.id}: the new file's line of ${p.slot} is ${line.slice(0, 80)}`);

            }
            expect(!fight || F.A.turn.objectives.some((o) => o.by === F.won && o.t >= Number(fight[1]) * 60 + Number(fight[2])), `match ${m.id}: "then took" names what fell before the fight`);
            for(const p of F.teams.flatMap((t) => t.players))
                for(const x of p.buys)
                    expect(paper.includes(`${N.item(x.id).name}${x.sold ? "" : ""}`), `match ${m.id}: a buy of ${p.slot} is not in the build orders`);
            files++;

        }
        // the review: every text and hover title of today's What decided it, Souls lead, Objectives,
        // Costliest mistakes and Every fight cards is on the three sheets (goal 15)
        let reviewed = 0, sheets = 0;
        for(const m of S.pro.recent.slice(0, 6)) {

            const {F} = await fileOf(m.id);
            if(!F?.A)
                continue;
            const addressOf = (k, p) => mf.matchAddress(F.id, {}, {tab: k, p});
            const paper = (tab, pick = null) => matchPaper(F, {H: N.hero, I: N.item}, {tab, sheets: mf.sheetsOf(F), pick, addressOf});
            const values = (html) => [...html.replace(/<button class="(?:help|dl-more)"[\s\S]*?<\/button>/g, "").matchAll(/>([^<>]+)</g)].map((t) => unesc(t[1]).trim()).concat(titles(html))
                .map((v) => v.replace(/^[·,;:.\s]+|[,;:.\s]+$/g, "").trim()).filter((v) => v && !/^[·/(),;:.–⌖\s]+$/.test(v));
            const sections = (html, cls) => [...html.matchAll(new RegExp(`<section class="dl-card ${cls}[^"]*">[\\s\\S]*?</section>`, "g"))].map((x) => x[0]);
            const compare = async (tab, newTab, pick) => {

                const html = await matchView({S, L, api: oldApi, live: (k, fn) => fn()}, String(m.id), tab ? {tab} : {});
                const cards = tab === "mistakes" ? sections(html, "mistakes") : tab === "fights" ? sections(html, "fights")
                    : [...sections(html, "decided"), ...sections(html, "objcard"), ...[...html.matchAll(/<section class="dl-card ">\s*<header><h3>Souls lead[\s\S]*?<\/section>/g)].map((x) => x[0])];
                expect(cards.length, `match ${m.id}: today's ${tab || "overview"} tab had no review card to check`);
                const out = paper(newTab, pick), shown = text(out) + " | " + titles(out).join(" | ");
                for(const v of cards.flatMap(values)) {

                    expect(shown.includes(v), `match ${m.id}, ${newTab}: today's page shows "${v}", the sheet doesn't`);
                    reviewed++;

                }
                sheets++;

            };
            await compare(null, "decided");
            await compare("mistakes", "mistakes");
            if(mf.sheetsOf(F).some((x) => x.k === "fights"))
                await compare("fights", "fights");
            // a player picked: only their row of mistakes, only the fights they were in
            const P = F.A.players.find((x) => x.account_id && x.mistakes.length);
            if(P) {

                const one = paper("mistakes", Number(P.account_id));
                same((one.match(/<details class="mist/g) || []).length, 1, `match ${m.id}: a player picked shows other players' mistakes`);
                const fights = paper("fights", Number(P.account_id));
                expect(!/class="fl-row(?![^"]*\bme\b)/.test(fights), `match ${m.id}: a player picked shows fights they weren't in`);

            }

        }
        expect(sheets >= 6, `review: only ${sheets} sheets of today's review were compared`);
        // a match without the analysis has only the scoreboard
        same(mf.sheetsOf({A: null}).map((x) => x.k), ["match"], "review: a match without its analysis offers the review's sheets");
        same(mf.matchState("tab=fights&p=12&feed=top"), {tab: "fights", p: 12, feed: "top", hero: null, match: null, tu: null, dm: null, t: 0, m: [], c: null, f: null}, "review: the address doesn't keep the sheet and player");
        // the Board (goal 18): the second, the heroes marked, the finding and the sheet to go back to
        same(mf.matchState("tab=board&t=905&m=3.9&c=fights&f=deaths"), {tab: "board", p: null, feed: null, hero: null, match: null, tu: null, dm: null, t: 905, m: [3, 9], c: "fights", f: "deaths"}, "board: the address doesn't keep the second, the heroes, the finding or the sheet");
        same(mf.matchAddress(5, {feed: "top"}, {tab: "board", p: 7, t: 905, m: [3, 9, 3], c: "fights", f: "deaths"}), "#/match/5?tab=board&p=7&t=905&m=3.9&c=fights&f=deaths&feed=top", "board: its address is wrong");
        same(mf.backSheet(mf.matchState("tab=board&c=died")), "deaths", "board: a death's time doesn't lead back to the deaths");
        same(mf.matchAddress(5, {feed: "top"}, {tab: "mistakes", p: 7}), "#/match/5?tab=mistakes&p=7&feed=top", "review: a sheet's address is wrong");
        console.log(`review: ${reviewed} values of today's review cards in ${sheets} sheets are on the review's sheets`);

        // the last sheets (goal 16): every text and hover title of today's Souls, Lanes at 9:00, Time,
        // What killed them and Where heroes died cards is on Souls, Time and Deaths, with and without a
        // player picked, the stretches of Time and of the death map included
        let later = 0, laterSheets = 0;
        // the fake API's usual buy times are random: today's page and the sheet are given the same answers
        const asked = new Map();
        const same1 = (api) => ({get: (p, q) => {

            const key = p + JSON.stringify({...q, min_unix_timestamp: null});
            return (asked.has(key) ? asked : asked.set(key, api.get(p, q))).get(key);

        }});
        const oldOnce = same1(oldApi), newOnce = same1(newApi);
        for(const m of S.pro.recent.slice(0, 6)) {

            const {F} = await fileOf(m.id);
            if(!F?.E)
                continue;
            const addressOf = (k, p, keep = {}) => mf.matchAddress(F.id, {}, {tab: k, p, ...keep});
            const has = mf.sheetsOf(F).map((x) => x.k);
            const values = (html) => [...html.replace(/<button class="(?:help|dl-more)"[\s\S]*?<\/button>/g, "").replace(/<nav class="ec-pick"[\s\S]*?<\/nav>/g, "").matchAll(/>([^<>]+)</g)].map((t) => unesc(t[1]).trim()).concat(titles(html.replace(/<nav class="ec-pick"[\s\S]*?<\/nav>/g, "")))
                .map((v) => v.replace(/&nbsp;/g, " ").replace(/^[·,;:.\s]+|[,;:.\s]+$/g, "").trim()).filter((v) => v && !/^[·/(),;:.–⌖\s]+$/.test(v));
            const sections = (html, cls) => [...html.matchAll(new RegExp(`<section class="dl-card ${cls}[^"]*">[\\s\\S]*?</section>`, "g"))].map((x) => x[0]);
            const pickP = F.E.players.find((x) => x.account_id)?.account_id;
            const compare = async (oldTab, cls, newTab, q = {}) => {

                const html = await matchView({S, L, api: oldOnce, live: (k, fn) => fn()}, String(m.id), {tab: oldTab, ...Object.fromEntries(Object.entries(q).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)]))});
                const cards = cls.flatMap((c) => sections(html, c));
                if(!cards.length)
                    return;
                const pick = q.p ? Number(q.p) : null;
                if(newTab === "souls")
                    await mf.buyTimes({S, api: newOnce, cache: neu.cache.makeCache()}, F, pick);
                const out = matchPaper(F, {H: N.hero, I: N.item}, {tab: newTab, sheets: mf.sheetsOf(F), pick, tu: q.tu || null, dm: q.dm || null, addressOf});
                const shown = text(out) + " | " + titles(out).join(" | ");
                for(const v of cards.flatMap(values)) {

                    expect(shown.includes(v), `match ${m.id}, ${newTab}${q.p ? " picked" : ""}${q.tu || q.dm ? " " + (q.tu || q.dm) : ""}: today's page shows "${v}", the sheet doesn't`);
                    later++;

                }
                laterSheets++;

            };
            await compare("souls", ["econ ", "econrate", "ecitems"], "souls");
            await compare(null, ["lanes"], "souls");
            if(pickP) {

                await compare("souls", ["econ ", "econrate", "ecitems"], "souls", {p: pickP});
                await compare("deaths", ["killedby", "deathmap"], "deaths", {p: pickP});

            }
            if(has.includes("time")) {

                await compare("time", ["timeuse"], "time");
                await compare("time", ["timeuse"], "time", {tu: "late"});

            }
            if(has.includes("deaths")) {

                await compare("deaths", ["killedby", "deathmap"], "deaths");
                await compare("deaths", ["deathmap"], "deaths", {dm: "mid"});

            }
            // nothing in the file links to today's page any more: its times lead to the Board on the table
            for(const k of has) {

                const html = matchPaper(F, {H: N.hero, I: N.item}, {tab: k, sheets: mf.sheetsOf(F), addressOf});
                expect(!/\.\.\/index\.html/.test(html), `match ${m.id}: the ${k} sheet links to today's page`);
                if(k !== "board" && F.A?.paths && F.board)
                    expect(!/class="to-board"/.test(html) || /class="to-board" href="#\/match\/\d+\?tab=board&amp;t=\d+|class="to-board" href="#\/match\/\d+\?tab=board&t=\d+/.test(html), `match ${m.id}: the ${k} sheet's times don't lead to the Board`);

            }

        }
        expect(laterSheets >= 6, `souls, time, deaths: only ${laterSheets} of today's cards were compared`);
        same(mf.matchAddress(5, {}, {tab: "deaths", p: 7, dm: "late"}), "#/match/5?tab=deaths&p=7&dm=late", "deaths: the death map's stretch isn't in the address");
        console.log(`souls, time, deaths: ${later} values of today's cards in ${laterSheets} sheets are on the last three sheets`);

        // the same sheets in the new look (papers/match/sheets/, goal 17d): every number of today's is on its new sheet, but for a chart's
        // own scale and the heads counted per team; each opens on one large answer, and nothing "then" that came before the fight
        const {sheets: papers} = await load("deadlock/next/papers/match/sheets/all.js");
        const figures = (html) => (text(html) + " " + titles(html).join(" ")).replace(/,/g, "").match(/\d[\d.:]*/g)?.map((x) => x.replace(/[.:]+$/, "")) || [];
        let kept17 = 0, opened = 0;
        for(const m of S.pro.recent.slice(0, 6)) {

            const {F} = await fileOf(m.id);
            if(!F?.A)
                continue;
            await mf.buyTimes({S, api: newOnce, cache: neu.cache.makeCache()}, F, null);
            const some = F.A.players.find((x) => x.account_id)?.account_id;
            for(const {k} of mf.sheetsOf(F))
                for(const q of k === "match" || k === "board" ? [] : [{}, ...k === "time" ? [{tu: "late"}] : k === "deaths" ? [{dm: "lane"}, {dm: "mid"}, {dm: "late"}] : [], {pick: Number(some)}]) {

                    const how = {tab: k, sheets: mf.sheetsOf(F), pick: null, tu: null, dm: null, addressOf: (tab, p, keep = {}) => mf.matchAddress(F.id, {}, {tab, p, ...keep}), ...q};
                    const today = matchPaper(F, {H: N.hero, I: N.item}, how), sheet = newMatch(F, {H: N.hero, I: N.item}, {...how, papers});
                    const there = new Set(figures(sheet)), body = today.slice(today.search(/<\/nav>/)).replace(/<text[^>]*>[\s\S]*?<\/text>|<span class="(?:ec-[xy]|sg-y[^"]*)"[^>]*>[^<]*<\/span>/g, "").replace(/No costly mistake[\s\S]{0,40}?\d+/g, "");
                    expect(/class="case-lead/.test(sheet), `match ${m.id}, ${k}: the new sheet has no large answer`);
                    expect(!/undefined|NaN|\[object/.test(sheet), `match ${m.id}, ${k}: the new sheet shows a hole`);
                    if(k === "fights" && q.pick)
                        continue;
                    for(const v of new Set(figures(body)))
                        expect(there.has(v), `match ${m.id}, ${k} ${JSON.stringify(q)}: today's sheet has ${v}, the new one doesn't`), kept17++;
                    opened++;

                }

        }
        expect(opened >= 6, `the match's new sheets: only ${opened} were compared`);
        console.log(`the match's sheets in the new look: ${kept17} numbers of today's in ${opened} sheets are on them`);

        // the open cases: the flat site and the office read and write one list
        const [oldWall, cases] = await Promise.all([load("deadlock/casewall.js"), load("deadlock/next/data/cases.js")]);
        const kept = new Map();
        globalThis.localStorage = {getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v)};
        oldWall.noteCase("match/12", "Hidden King won 34 to 29, 31:12");
        oldWall.noteCase("player/7", "Someone");
        same(cases.openCases().map((c) => c.path), ["player/7", "match/12"], "open cases: the flat site's list isn't read");
        cases.noteCase("match/12", "Hidden King won 34 to 29, 31:12");
        cases.noteCase("heroes", "no case");
        for(const c of ["match/1", "match/2", "match/3"])
            cases.noteCase(c, c);
        same(cases.openCases().map((c) => c.path), ["match/3", "match/2", "match/1", "match/12"], "open cases: not the last four, newest first");
        same(oldWall.recentCases(), cases.openCases(), "open cases: the flat site no longer reads the list");
        kept.set(cases.CASES_KEY, "{broken");
        same(cases.openCases(), [], "open cases: a broken list isn't an empty one");
        delete globalThis.localStorage;

        same(mf.matchId("12ab"), null, "match file: a wrong id is taken");
        const down = (status) => ({get: async () => { throw Object.assign(new Error(`HTTP ${status}`), {status}); }, gql: async () => ({names: []})});
        const broke = await fileOf(77, down(500)), none = await fileOf(77, down(404));
        same([broke.status, broke.why], ["failed", "HTTP 500"], "match file: a failed call is not told apart");
        same(none.status, "none", "match file: an unknown match is not told apart");
        expect(/Try again/.test(matchMissing({failed: broke.why})) && /does not have this match/.test(matchMissing({none: 77})) && /is no match id/.test(matchMissing({wrong: "x"})), "match file: a missing file doesn't say why");
        same(mf.matchAddress(5, {feed: "top", hero: "lash"}), "#/match/5?feed=top&hero=lash", "match file: the address forgets the shelf");
        console.log(`match file: ${values} values of today's head and scoreboard in ${files} matches are in the file`);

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
