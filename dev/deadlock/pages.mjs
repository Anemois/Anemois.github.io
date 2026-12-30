// Every screen of the Deadlock page in a browser, read from the small files and from snapshot.json: the
// same words and numbers must stand on it, on the same recorded answers of the API.
//   - three states of the data branch: no small files, all of them, and some parts never asked by the job,
//   - on a later visit the stored files show first; with a new hour the page changes to it,
//   - a file that is gone, a refused or full IndexedDB, two tabs at once, the line cut after the first visit,
//   - a player: what the first visit asks for and when, the next visits from the store, the store beside an older page,
//   - a match: readable before its names and scores, the next visits from the store alone.
//
//   FILES=<folder> node dev/deadlock/pages.mjs        a folder filled by record.mjs. Start right after it: what is asked live here and what the
//                                                    job asked must come from the same hour, or a build that was played or edited in
//                                                    between has another win rate or other items on one side
//   ONLY=same|parts|faults|player|match                     one part (HALF=1 or 2: every other page of "same")
//   PAGE=office.html                                        the three.js office's papers instead of the page visitors get
//   BEFORE=<folder> AT="<address> <address>"          only this: the same words as an older version of the site says at those
//                                                    addresses (git worktree add <folder> <commit>); a busy player's next game
//                                                    comes between the answers of the two, so start with an empty TAPE
//
// Needs Playwright (PLAYWRIGHT_DIR, dev/readme.md) and, for the first time, the network (tape.mjs keeps
// every answer; behind a proxy: NODE_USE_ENV_PROXY=1). The page runs without 3D (?nogl).

import fs from "node:fs";
import http from "node:http";
import {createRequire} from "node:module";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {API, count, recording} from "./tape.mjs";
import {offHalves, uncut} from "./uncut.mjs";
import {unpack} from "../../deadlock/next/data/v2.js";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const from = path.resolve(process.env.FILES || "deadlock-files");
const read = (name) => JSON.parse(fs.readFileSync(path.join(from, name), "utf8"));
const index = read("v2/index.json"), small = Object.fromEntries(["boot", "lineup"].map((n) => [n, read(`v2/${n}.${index.files[n]}.json`)]));
const S = offHalves(uncut(read("snapshot.json")), unpack(small, index.t));
const only = process.env.ONLY, PAGE = process.env.PAGE || "index.html";
let failed = 0, passed = 0;
const fail = (msg) => failed++ < 25 && console.error("FAIL:", msg);
const expect = (ok, msg) => (ok ? passed++ : fail(msg));


// ------------------------------------------------------------ the branch in its states, the API and the site

// some answers the hourly job never got: the page must ask for them itself
const LACKS = (name, x) => (/^hero\//.test(name) ? {...x, orders: undefined, builds: undefined, changes: undefined} : /^pro\//.test(name) ? {...x, builds: undefined, abilities: undefined} : x);
const partial = {...index, files: {...index.files, ladder: {Asia: index.files.ladder.Asia}, patches: undefined, typical: undefined}};
const later = {...index, t: index.t + 3600, files: {...index.files, lineup: "0000beef"}};

function branch(state, name) {

    if(name === "snapshot.json")
        return S;
    if(state === "none" || !name.startsWith("v2/"))
        return null;
    if(name === "v2/index.json")
        return state === "partial" ? partial : state === "later" ? later : state === "gone" ? {...index, files: {...index.files, lineup: "0000dead"}} : index;
    const key = name.slice(3).replace(/\.\w+\.json$/, "");
    if(state === "later" && key === "lineup") {

        // the new hour's line-up: every hero played twice as much
        const x = read(`v2/lineup.${index.files.lineup}.json`);
        for(const r of Object.values(x.ranks))
            r.games = r.games.map((n) => n * 2), r.wins = r.wins.map((n) => n * 2), r.rows *= 2;
        return x;

    }
    if(!fs.existsSync(path.join(from, name)))
        return null;
    return state === "partial" ? LACKS(key, read(name)) : read(name);

}


const TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml"};
const calls = [];
let cut = false;
const server = http.createServer(async (req, res) => {

    const url = new URL(req.url, "http://x");
    let body = "";
    for await(const part of req)
        body += part;
    if(url.pathname.startsWith("/api/")) {

        if(cut)
            return res.destroy();
        calls.push(req.url.slice(4) + (body ? " " + JSON.parse(body).query : ""));
        const got = await recording(API + req.url.slice(4), req.method, body).catch(() => ({status: 502, data: Buffer.from("")}));
        return res.writeHead(got.status, {"content-type": "application/json"}).end(got.data);

    }
    const [, raw, state] = url.pathname.match(/^\/(raw)-(\w+)\//) || [];
    if(raw) {

        if(cut)
            return res.destroy();
        const name = url.pathname.replace(/^\/[^/]+\//, ""), got = branch(state, name);
        calls.push(`${name}`);
        return res.writeHead(got ? 200 : 404, {"content-type": "application/json", "cache-control": "no-store"}).end(got ? JSON.stringify(got) : "");

    }
    const old = process.env.BEFORE && url.pathname.startsWith("/before/"), root = old ? path.resolve(process.env.BEFORE) : site;
    const file = path.join(root, decodeURIComponent(url.pathname).slice(old ? 7 : 0));
    if(!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory())
        return res.writeHead(404).end();
    res.writeHead(200, {"content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "max-age=600"}).end(fs.readFileSync(file));

});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;
const at = (state, hash, version = "") => `${base}${version}/deadlock/${version ? process.env.BEFORE_PAGE || PAGE : PAGE}?nogl&api=${base}/api&data=${base}/raw-${state}/snapshot.json${hash}`;


async function launch() {

    for(const dir of [process.env.PLAYWRIGHT_DIR, site].filter(Boolean)) {

        const need = createRequire(path.join(dir, "noop.js"));
        try {

            return await need("playwright").chromium.launch();

        }
        catch { /* next */ }
        try {

            const packed = need("@sparticuz/chromium"), chromium = packed.default ?? packed;
            return await need("playwright-core").chromium.launch({executablePath: await chromium.executablePath(), headless: true, args: chromium.args.filter((a) => !/^--single-process/.test(a))});

        }
        catch { /* next */ }

    }
    throw new Error("no Playwright here: see PLAYWRIGHT_DIR in dev/readme.md");

}


// ------------------------------------------------------------ what stands on a page

// the words on the page once nothing is on its way: no answer for a while and no sheet waiting for one
async function words(tab) {

    let was = null, still = 0;
    for(let n = 0; n < 400 && still < 6; n++) {

        await tab.waitForTimeout(80);
        // a player's people are asked for once the reader comes near them
        await tab.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
        // what is folded away is read too
        await tab.evaluate(() => document.querySelectorAll("details:not([open])").forEach((d) => (d.open = true)));
        // (where the ladder names no heroes the hourly job finds some for the first 30, which a page that asks the API itself doesn't: answers.mjs looks at those)
        await tab.evaluate(() => document.querySelectorAll(".wt-table tbody tr:nth-child(-n+30) .hs > *, .ld-stone small span").forEach((el) => (el.hidden = true, el.style.display = "none")));
        const [text, waits] = await tab.evaluate(() => [document.body.innerText, !!document.querySelector("#plain .pending") || document.body.dataset.file === "loading" || document.body.dataset.data === "loading"]);
        still = text === was && text && !waits && !tab.open ? still + 1 : 0;
        was = text;

    }
    return was.replace(/\d+ (min|h|days?) ago|just now|as of (\w+ \d+, )?\d\d:\d\d/g, "AGO")
        // (asked live, a ladder has no age, and the board has no name of its first)
        .replace(/(game's own ladder), AGO/, "$1").replace(/^No\. 1: .*$/m, "The top players").replace(/^Newest: .*$/m, "What changed").split("\n").map((l) => l.trim()).filter((l) => l && !/^Sound (on|off)$/.test(l)).join("\n");

}


async function newTab(context) {

    const tab = await context.newPage();
    tab.open = 0;
    tab.errors = [];
    tab.on("request", (r) => /\/(api|raw-\w+)\//.test(r.url()) && tab.open++);
    for(const e of ["requestfinished", "requestfailed"])
        tab.on(e, (r) => /\/(api|raw-\w+)\//.test(r.url()) && tab.open--);
    // no picture can load here, and what stands in for one comes whenever its request fails
    await tab.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.insertAdjacentHTML("beforeend", "<style>.pic { display: none !important }</style>")));
    await tab.route(/^https:/, (route) => route.abort());
    tab.on("pageerror", (e) => tab.errors.push(e.message));
    return tab;

}


async function page(browser, state, hash, version) {

    const context = await browser.newContext({viewport: {width: 1440, height: 900}});
    try {

        const tab = await newTab(context), was = calls.length;
        await tab.goto(at(state, hash, version));
        const text = await words(tab);
        for(const e of tab.errors)
            fail(`${state} ${hash}: ${e}`);
        return {text, calls: calls.slice(was)};

    }
    finally {

        await context.close();

    }

}


// Two pages line by line. Rows whose sorted number prints the same may stand either way round, so lines
// that only changed places count as equal; the number of lines and every one of them must be there.
function compare(got, want, msg) {

    if(got === want)
        return passed++;
    const [a, b] = [got, want].map((x) => x.split("\n"));
    const sorted = (x) => x.slice().sort().join("\n");
    if(sorted(a) === sorted(b))
        return passed++;
    const i = a.findIndex((l, n) => l !== b[n]);
    fail(`${msg}: line ${i}: "${a[i]}", not "${b[i]}" (${a.length} and ${b.length} lines)`);

}


// where a page has what the checks below look at: the games of a player, a number that is still on its way, what the comparison with the same build
// says; whether a match's items are there, its first score and name, a mistake, usual buy times, what the Board says
const LOOKS = {
    "index.html": {games: ".case-games li", waits: "#plain .case-lead strong, #plain .case-games strong, #plain .page b", timing: /sooner than \d+% with the same build/,
        bought: ".mf-player .case-goods li", score: ".mf-player summary strong", name: ".mf-player summary b", mistake: "[data-sheet=mistakes] :is(.case-lead, .case-scale, .case-both, .block)", usual: /against usual|usually/, board: /^\d+ kills$|Everyone|alive/im},
    "office.html": {games: "table.games tbody tr", waits: ".score .pending", timing: /Core items sooner than \d+%/,
        bought: ".mf-items .it", score: ".mf-score", name: ".mf-player .nm", mistake: ".mist, .mcl-chip", usual: /^[+−]\d+:\d\d$/m, board: /ON THE MAP/i},
}, LOOK = LOOKS[PAGE];
const HEROES = (process.env.HEROES || "haze,infernus,graves").split(",");
const slug = (n) => n.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const ITEMS = Object.values(S.assets.items).filter((_, i) => i % 26 === 0).map((i) => slug(i.name));
const PLAYER = S.pro.players.find((p) => p.e6).account_id;
// a match long enough for full builds whose players all go by their Steam names; one with a known pro, whose
// name comes with the typical players and so is missing where those are
const long = S.pro.recent.filter((m) => m.d >= 1200), known = (m) => m.teams.flat().some((p) => p.name);
const MATCH = (long.find((m) => !known(m)) || long[0]).id, WITH_PRO = long.find(known)?.id;
const SCREENS = ["#/", ...["all", "low", "mid", "high", "eternus"].map((r) => `#/heroes?rank=${r}`), "#/heroes?view=table&sort=ban&dir=desc",
    ...HEROES.flatMap((h) => [`#/hero/${h}`, `#/hero/${h}?rank=high`, `#/hero/${h}?tab=against`, `#/hero/${h}?tab=time&rank=eternus`]), "#/hero/nobody", "#/hero/hero-testhero",
    "#/hero/mo-and-krill?tab=against",
    "#/items", "#/items?sort=split&view=list", "#/items?slot=spirit&tier=4", ...ITEMS.map((i) => `#/item/${i}`), "#/item/nothing",
    ...["pro", "e6", "dlns"].flatMap((c) => ["7", "30", "90"].map((r) => `#/pro?c=${c}&range=${r}`)), "#/pro?hero=haze", "#/pro?c=e6&hero=infernus",
    ...["Europe", "NAmerica", "Asia", "SAmerica", "Oceania"].map((r) => `#/leaderboard?region=${r}`), "#/leaderboard?page=3", "#/leaderboard?hero=haze", "#/leaderboard?hero=nobody",
    "#/patches", "#/patches?p=4", "#/patches?p=14", "#/matches", "#/matches?hero=haze", "#/board",
    `#/player/${PLAYER}`, ...["heroes", "performance", "laning", "analysis&timing=1", "economy", "builds"].map((k) => `#/player/${PLAYER}?tab=${k}`), `#/match/${MATCH}`, `#/match/${MATCH}?tab=souls`, `#/match/${MATCH}?tab=mistakes`, `#/match/${MATCH}?tab=board&t=690&c=turn`, ...(WITH_PRO ? [`#/match/${WITH_PRO}`] : [])];


async function sameWords(browser) {

    const list = process.env.AT ? [process.env.AT] : SCREENS.filter((_, i) => !process.env.HALF || i % 2 === process.env.HALF % 2), sums = {none: 0, whole: 0, partial: 0};
    const work = list.slice();
    // three at a time: the first run records answers
    await Promise.all([0, 1, 2].map(async () => {

        for(let hash; (hash = work.shift()) != null;) {

            const want = await page(browser, "none", hash);
            for(const state of hash === `#/match/${WITH_PRO}` ? ["whole"] : ["whole", "partial"]) {

                const got = await page(browser, state, hash);
                compare(got.text, want.text, `${state} ${hash}`);
                // AT=<address> SAVE=<folder>: both texts, to look at the difference
                if(process.env.SAVE)
                    [["none", want], [state, got]].forEach(([k, x]) => fs.writeFileSync(path.join(process.env.SAVE, `${k}.txt`), x.text));

            }
            sums.none++;

        }

    }));
    console.log(`the same words on ${sums.none} pages, from snapshot.json, from all small files and with parts missing`);

}


async function asBefore(browser) {

    const work = process.env.AT.split(" ");
    await Promise.all([0, 1, 2].map(async () => {

        for(let hash; (hash = work.shift());)
            compare((await page(browser, "whole", hash)).text, (await page(browser, "whole", hash, "/before")).text, `not as before: ${hash}`);

    }));

}


// ------------------------------------------------------------ what is asked, state by state

async function parts(browser) {

    const live = (list) => list.filter((u) => !/^(v2\/|snapshot)/.test(u));
    // whole: these screens ask the branch for at most 3 files and the API for nothing
    for(const hash of ["#/", "#/heroes", "#/hero/haze", "#/hero/haze?tab=time", "#/items", "#/item/toxic-bullets", "#/pro", "#/pro?c=e6", "#/leaderboard", "#/patches", "#/matches"]) {

        const got = await page(browser, "whole", hash);
        expect(got.calls.length <= 3 && !live(got.calls).length && !got.calls.includes("snapshot.json"), `whole ${hash} asks for ${got.calls}`);

    }
    // a match opened directly knows its items' prices, so its Souls sheet asks for the lanes' usual buy times
    for(const state of ["none", "whole"]) {

        const got = await page(browser, state, `#/match/${MATCH}?tab=souls`);
        expect(got.calls.some((u) => u.startsWith("/v1/analytics/item-stats")), `${state}: a match's Souls sheet asks for ${got.calls}`);
        expect(state === "none" || !got.calls.includes("snapshot.json"), "whole: a match asks for snapshot.json");

    }
    // parts missing: only those are asked live, still without snapshot.json
    for(const [hash, wants] of Object.entries({"#/heroes": 0, "#/hero/haze": 1, "#/pro": 1, "#/leaderboard?region=Asia": 0, "#/leaderboard": 1, "#/patches": 1, [`#/player/${PLAYER}?tab=builds`]: 1})) {

        const got = await page(browser, "partial", hash);
        expect(!got.calls.includes("snapshot.json") && !!live(got.calls).length === !!wants, `partial ${hash} asks for ${got.calls}`);

    }
    // none: snapshot.json, once
    for(const hash of ["#/heroes", "#/hero/haze", "#/leaderboard"]) {

        const got = await page(browser, "none", hash);
        expect(got.calls.filter((u) => u === "snapshot.json").length === 1 && got.calls.filter((u) => u === "v2/index.json").length === 1, `none ${hash} asks for ${got.calls}`);

    }

}


// ------------------------------------------------------------ later visits and faults

async function faults(browser) {

    const want = (await page(browser, "none", "#/heroes")).text, first = (await page(browser, "whole", "#/")).text;
    const games = (text) => Number(text.match(/([\d,]+) ranked matches/i)?.[1].replace(/,/g, ""));
    // (each is rounded for itself: a match is counted in halves)
    const twice = (a, b) => Math.abs(a - 2 * b) <= 1;

    // the first visit, then a cut line: the same page from what is stored, with its age
    {

        const context = await browser.newContext(), tab = await newTab(context);
        await tab.goto(at("whole", "#/heroes"));
        await words(tab);
        cut = true;
        await tab.goto("about:blank");
        await tab.goto(at("whole", "#/heroes"));
        await tab.waitForFunction(() => document.body.dataset.data === "ready", null, {timeout: 5000}).catch(() => fail("a cut line: nothing shows"));
        compare(await words(tab), want, "a cut line");
        expect(await tab.evaluate(() => /^as of/.test(document.getElementById("as-of").textContent) && !document.getElementById("as-of").hidden), "a cut line: the age isn't told");
        cut = false;
        await context.close();

    }

    // the next hour: what is stored first, then the new numbers on the same page
    {

        const context = await browser.newContext(), tab = await newTab(context);
        // one address for both hours, as the real one
        let state = "whole", hold = null;
        await tab.route(/\/raw-now\//, async (route) => {

            if(/index\.json/.test(route.request().url()))
                await hold;
            route.continue({url: route.request().url().replace("raw-now", "raw-" + state)});

        });
        await tab.goto(at("now", "#/heroes"));
        const before = await words(tab);
        state = "later";
        let go;
        hold = new Promise((r) => (go = r));
        await tab.goto("about:blank");
        await tab.goto(at("now", "#/heroes"));
        await tab.waitForFunction(() => document.body.dataset.data === "ready", null, {timeout: 5000}).catch(() => fail("a later visit: what is stored doesn't show while the index is on its way"));
        const [shown, age] = await tab.evaluate(() => [document.body.innerText, window.officeData.generatedAt]);
        expect(games(shown) === games(before) && age === index.t, `a later visit shows ${games(shown)} games of ${age} first, not ${games(before)} of ${index.t}`);
        go();
        const after = await words(tab);
        expect(twice(games(after), games(before)) && await tab.evaluate(() => window.officeData.generatedAt) === later.t, `the next hour: ${games(after)} games after ${games(before)}`);
        await context.close();

    }

    // an index that names a file which is gone, twice: the whole snapshot takes over, for that page alone
    {

        const got = await page(browser, "gone", "#/heroes"), other = await page(browser, "gone", "#/hero/haze");
        compare(got.text, want, "a file that is gone");
        expect(got.calls.includes("snapshot.json") && got.calls.filter((u) => u === "v2/index.json").length === 2, `a file that is gone: asks for ${got.calls}`);
        expect(!other.calls.includes("snapshot.json"), `another page's file is gone: asks for ${other.calls}`);

    }

    // an IndexedDB that is refused, throws, is full or never answers
    const BROKEN = {
        refused: () => (IDBFactory.prototype.open = () => {

            throw new DOMException("denied", "SecurityError");

        }),
        missing: () => Object.defineProperty(window, "indexedDB", {value: undefined}),
        full: () => (IDBObjectStore.prototype.put = () => {

            throw new DOMException("full", "QuotaExceededError");

        }),
        silent: () => (IDBFactory.prototype.open = () => new EventTarget()),
    };
    for(const [what, breaks] of Object.entries(BROKEN)) {

        const context = await browser.newContext(), tab = await newTab(context);
        await context.addInitScript(breaks);
        for(const visit of ["first", "second"]) {

            await tab.goto("about:blank");
            await tab.goto(at("whole", "#/heroes"));
            compare(await words(tab), want, `IndexedDB ${what}, ${visit} visit`);

        }
        await tab.evaluate(() => (location.hash = "#/"));
        compare(await words(tab), first, `IndexedDB ${what}, the board`);
        expect(!tab.errors.length, `IndexedDB ${what}: ${tab.errors}`);
        await context.close();

    }

    // a stored file that can't be read is fetched again
    {

        const context = await browser.newContext(), tab = await newTab(context);
        await tab.goto(at("whole", "#/heroes"));
        await words(tab);
        await tab.evaluate(() => new Promise((done) => {

            const ask = indexedDB.open("deadlock");
            ask.onsuccess = () => {

                const t = ask.result.transaction("files", "readwrite"), s = t.objectStore("files"), get = s.get("lineup");
                get.onsuccess = () => s.put({...get.result, content: {days: 7}});
                t.oncomplete = done;

            };

        }));
        await tab.goto("about:blank");
        await tab.goto(at("whole", "#/heroes"));
        compare(await words(tab), want, "a spoiled stored file");
        expect(!tab.errors.length, `a spoiled stored file: ${tab.errors}`);
        await context.close();

    }

    // two tabs of one visitor, side by side through the same screens, one an hour ahead
    {

        const context = await browser.newContext(), tabs = [await newTab(context), await newTab(context)];
        const walk = ["#/heroes", "#/hero/haze", "#/items", "#/heroes", "#/hero/infernus"], wants = {};
        for(const h of walk)
            wants[h] ||= (await page(browser, "whole", h)).text;
        await Promise.all(tabs.map(async (tab, i) => {

            for(const h of walk) {

                await tab.goto("about:blank");
                await tab.goto(at(i ? "later" : "whole", h));
                const got = await words(tab);
                if(h !== "#/heroes")
                    compare(got, wants[h], `two tabs: ${i ? "the later" : "the first"} at ${h}`);
                // the first may find the later one's numbers stored, and newer ones win: either hour, but whole
                else if(twice(games(got), games(wants[h])))
                    passed++;
                else
                    i ? fail(`two tabs: the later one shows ${games(got)} games`) : compare(got, wants[h], `two tabs: the first at ${h}`);

            }
            expect(!tab.errors.length, `two tabs: ${tab.errors}`);

        }));
        await context.close();

    }

}


// ------------------------------------------------------------ a player, first and again

async function player(browser) {

    const context = await browser.newContext({viewport: {width: 1440, height: 900}}), tab = await newTab(context);
    const hash = `#/player/${PLAYER}`, asks = (list) => list.map((u) => u.match(/(\w+): match_/)?.[1] || u.replace(/\?.*/, "").split("/").at(-1).replace(/\.\w+\.json$/, ""));
    const come = async (to) => {

        const was = calls.length;
        await tab.goto("about:blank");
        await tab.goto(at("whole", to));
        await tab.waitForFunction(() => document.body.dataset.file === "ready", null, {timeout: 60000}).catch(() => fail(`${to}: never ready`));
        return calls.slice(was);

    };

    // an older page is open in another tab, with its own base and one file in it: the newer page takes the base
    // over with what is in it, and the older one lets go
    const older = await newTab(context);
    await older.goto(`${base}/nothing`);
    await older.evaluate(() => new Promise((done) => {

        const ask = indexedDB.open("deadlock", 1);
        ask.onupgradeneeded = () => ask.result.createObjectStore("files", {keyPath: "name"});
        ask.onsuccess = () => {

            ask.result.onversionchange = () => ask.result.close();
            const t = ask.result.transaction("files", "readwrite");
            t.objectStore("files").put({name: "patches", v: 1, hash: "x", boot: "y", t: 1, content: {}});
            t.oncomplete = done;

        };

    }));

    // the first visit: the short list alone types the sheet, and nothing is asked that isn't read
    let go;
    const hold = new Promise((r) => (go = r));
    await tab.route(/\/api\/v1\/graphql/, async (route) => {

        if(route.request().postData().includes("games: "))
            await hold;
        route.continue();

    });
    const was = calls.length;
    await tab.goto(at("whole", hash));
    const early = await tab.waitForSelector(`.page[data-sheet] ${LOOK.games}`, {timeout: 20000}).then(() => tab.evaluate((L) => [document.querySelectorAll(L.games).length, document.body.dataset.file, [...document.querySelectorAll(L.waits)].some((e) => /…|^$/.test(e.textContent) || e.matches(".pending"))], LOOK)).catch(() => null);
    expect(JSON.stringify(early) === '[20,"loading",true]', `the short list alone shows ${JSON.stringify(early)}`);
    go();
    await tab.waitForFunction(() => document.body.dataset.file === "ready", null, {timeout: 20000}).catch(() => fail("the first visit is never ready"));
    const first = asks(calls.slice(was));
    expect(first.length <= 9 && first.length === new Set(first).size && !first.some((n) => /stats|metrics|snapshot|lanes|more|older/.test(n)), `the first visit asks for ${first}`);
    const kept = await tab.evaluate(async () => {

        const {browserStores} = await import(new URL("./next/data/db.js", location.href)), s = browserStores();
        await new Promise((r) => setTimeout(r, 600));
        return (await s.files.get(["patches", "boot"])).map((x) => x.name);

    });
    expect(kept.join() === "patches,boot", `the older base keeps ${kept}`);
    const whole = await words(tab);
    expect(asks(calls.slice(was)).filter((n) => /mate|enemy/.test(n)).length === 2, "the people played with aren't asked for at the end of the sheet");

    // again: nothing, and after a while one question
    let list = (await come(hash)).filter((u) => !/index/.test(u));
    expect(!list.length, `a second visit asks for ${list}`);
    compare(await words(tab), whole, "a second visit");
    await tab.addInitScript(() => {

        const now = Date.now;
        Date.now = () => now() + Number(sessionStorage.later || 0);

    });
    await tab.evaluate(() => (sessionStorage.later = 20 * 60000));
    list = (await come(hash)).filter((u) => !/index/.test(u));
    await words(tab);
    expect(list.length <= 1 && list.every((u) => /history: .*match_id: \{gt: \d+\}.* games: .*match_id: \{gt: \d+\}/.test(u)), `20 minutes later: asks for ${list}`);

    // the Analysis sheet: at most 20 questions the first time, none again; its item timing only when wanted
    const analysis = (await come(hash + "?tab=analysis")).length;
    await tab.waitForTimeout(300);
    expect(analysis <= 20 && !(await come(hash + "?tab=analysis")).some((u) => !/index/.test(u)), `the Analysis sheet asks ${analysis} questions, then again`);
    const other = await browser.newContext(), alone = await newTab(other), before = calls.length;
    await alone.goto(at("whole", hash + "?tab=analysis"));
    await words(alone);
    expect(calls.length - before <= 20, `the Analysis sheet opened directly: ${asks(calls.slice(before))}`);
    await other.close();
    await come(hash + "?tab=analysis&timing=1");
    const timing = () => tab.evaluate(() => document.querySelector(".page[data-sheet]").innerText).then((text) => text.match(LOOK.timing)?.[0]);
    await words(tab);
    const said = await timing();
    await tab.waitForTimeout(600);
    list = (await come(hash + "?tab=analysis")).filter((u) => !/index/.test(u));
    expect(said && await timing() === said && !list.length, `the item timing: "${said}", the same day again "${await timing()}" with ${list}`);

    // the line cut: the whole file from the store
    cut = true;
    await tab.evaluate(() => (sessionStorage.later = 20 * 60000));
    await tab.goto("about:blank");
    await tab.goto(at("whole", hash));
    await tab.waitForFunction(() => document.body.dataset.file === "ready", null, {timeout: 5000}).catch(() => fail("a cut line: the player doesn't show"));
    expect(await tab.evaluate((L) => document.querySelectorAll(L.games).length, LOOK) === 20, "a cut line: no games");
    cut = false;

    // thirty players stay, the ones opened last
    const left = await tab.evaluate(async () => {

        const {browserStores} = await import(new URL("./next/data/db.js", location.href)), s = browserStores().players;
        for(let id = 1; id <= 35; id++)
            await s.put([{id, v: 0, opened: Date.now() + id}]);
        return (await s.get(Array.from({length: 35}, (_, i) => i + 1))).map((x) => x.id);

    });
    // (the player of this tab may be stored once more in between, and is one of the thirty then)
    expect([29, 30].includes(left.length) && left[0] === 36 - left.length && left.at(-1) === 35, `of 35 players ${left.length} stay, from ${left[0]}`);
    expect(!tab.errors.length && !older.errors.length, `a player: ${tab.errors} ${older.errors}`);
    await context.close();

}


// ------------------------------------------------------------ a match, first and again

async function match(browser) {

    const context = await browser.newContext({viewport: {width: 1440, height: 900}}), tab = await newTab(context), hash = `#/match/${MATCH}`;
    const data = (list) => list.filter((u) => !/index/.test(u));
    const come = async (to, state = "whole") => {

        const was = calls.length;
        await tab.goto("about:blank");
        await tab.goto(at(state, to));
        await tab.waitForFunction(() => document.body.dataset.file === "ready", null, {timeout: 60000}).catch(() => fail(`${to}: never ready`));
        return calls.slice(was);

    };
    const kept = () => tab.waitForTimeout(700);

    // the first visit: read without names and scores, which come later on the same sheet
    let go;
    const hold = new Promise((r) => (go = r)), late = async (route) => (await hold, route.continue());
    await tab.route(/\/api\/v1\/graphql|\/typical\//, late);
    let was = calls.length;
    await tab.goto(at("whole", hash));
    const board = () => tab.evaluate((L) => [document.querySelectorAll(".mf-player").length, document.querySelectorAll(L.bought).length > 60, document.querySelector(L.score)?.textContent.trim(), document.body.dataset.file, /^Account \d+/.test(document.querySelector(L.name)?.textContent)], LOOK);
    const early = await tab.waitForSelector(LOOK.bought, {timeout: 20000, state: "attached"}).then(board).catch(() => null);
    expect(JSON.stringify(early) === '[12,true,"…","loading",true]', `the match alone shows ${JSON.stringify(early)}`);
    await tab.evaluate(() => document.querySelector('a[data-turn="mistakes"]').click());
    await tab.waitForSelector('.page[data-sheet="mistakes"]', {timeout: 5000}).catch(() => fail("the mistakes don't open while the scores are on their way"));
    expect(await tab.evaluate((L) => !!document.querySelector(".pending") && !document.querySelector(L.mistake), LOOK), "mistakes are shown before the typical players are here");
    go();
    await tab.waitForSelector(LOOK.mistake, {timeout: 5000}).catch(() => fail("the mistakes never come"));
    await tab.evaluate(() => document.querySelector('a[data-turn="match"]').click());
    await tab.waitForFunction(() => document.body.dataset.file === "ready" && document.querySelector(".mf-player"), null, {timeout: 5000}).catch(() => fail("the first visit is never ready"));
    const full = await board(), first = calls.slice(was);
    expect(parseInt(full[2], 10) > 0 && !full[4], `the whole match shows ${JSON.stringify(full)}`);
    expect(first.length === 5 && new Set(first).size === 5 && !first.some((u) => /steam\?|metrics|snapshot|reels/.test(u)), `the first visit asks for ${first}`);
    await tab.unroute(/\/api\/v1\/graphql|\/typical\//, late);
    const text = await words(tab);
    await kept();

    // again: nothing but the index
    const list = data(await come(hash));
    expect(!list.length, `a second visit asks for ${list}`);
    compare(await words(tab), text, "a second visit");

    // the Souls sheet: its usual buy times once a day
    was = calls.length;
    await come(hash + "?tab=souls");
    const souls = await words(tab);
    expect(calls.slice(was).some((u) => /item-stats/.test(u)) && LOOK.usual.test(souls), "the Souls sheet has no buy times");
    await kept();
    was = calls.length;
    await come(hash + "?tab=souls");
    compare(await words(tab), souls, "the Souls sheet again");
    expect(!data(calls.slice(was)).length, `the Souls sheet again asks for ${data(calls.slice(was))}`);

    // a month later with the line cut: the whole file from the store
    await tab.addInitScript(() => {

        const now = Date.now;
        Date.now = () => now() + Number(sessionStorage.later || 0);

    });
    cut = true;
    await tab.evaluate(() => (sessionStorage.later = 30 * 86400000));
    await tab.goto("about:blank");
    await tab.goto(at("whole", hash));
    await tab.waitForFunction(() => document.body.dataset.file === "ready", null, {timeout: 5000}).catch(() => fail("a cut line: the match doesn't show"));
    compare(await words(tab), text, "a cut line, a month later");
    cut = false;

    // no typical players in the small files: the API's, once. No such match: said, and not kept
    const alone = await page(browser, "partial", hash);
    compare(alone.text, text, "without the job's typical players");
    expect(alone.calls.filter((u) => /metrics/.test(u)).length === 1 && !alone.calls.includes("snapshot.json"), `without the job's typical players: asks for ${alone.calls}`);
    // the Board knows the heroes, though the match is here before them
    const map = await page(browser, "whole", hash + "?tab=board&t=690&c=turn");
    expect(LOOK.board.test(map.text) && !/^H\d+$/m.test(map.text), "the Board doesn't know its heroes");
    const none = await page(browser, "whole", "#/match/9999999999");
    expect(/does not have this match/.test(none.text), `an unknown match says "${none.text.slice(0, 200)}"`);
    expect(/no match id/.test((await page(browser, "whole", "#/match/12ab")).text), "a wrong id isn't told");

    // sixty matches stay, the ones opened last
    const left = await tab.evaluate(async () => {

        const {browserStores} = await import(new URL("./next/data/db.js", location.href)), s = browserStores().matches;
        for(let id = 1; id <= 65; id++)
            await s.put([{id, v: 0, opened: Date.now() + id}]);
        return (await s.get(Array.from({length: 65}, (_, i) => i + 1))).map((x) => x.id);

    });
    expect([59, 60].includes(left.length) && left.at(-1) === 65, `of 65 matches ${left.length} stay, from ${left[0]}`);
    expect(!tab.errors.length, `a match: ${tab.errors}`);
    await context.close();

}


const browser = await launch();
try {

    if(process.env.BEFORE)
        await asBefore(browser);
    else if(!only || only === "same")
        await sameWords(browser);
    if(!process.env.BEFORE && (!only || only === "parts"))
        await parts(browser);
    if(!process.env.BEFORE && (!only || only === "faults"))
        await faults(browser);
    if(!process.env.BEFORE && (!only || only === "player"))
        await player(browser);
    if(!process.env.BEFORE && (!only || only === "match"))
        await match(browser);

}
finally {

    await browser.close();
    server.close();

}
console[failed ? "error" : "log"](failed ? `${failed} failed` : `pages: ${passed} checks, all good`);
if(count.recorded)
    console.log(`${count.recorded} answers newly recorded`);
process.exit(failed ? 1 : 0);
