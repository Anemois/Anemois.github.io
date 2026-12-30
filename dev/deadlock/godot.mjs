// The Godot room behind the papers (deadlock/index.html), in a real headless browser with 3D in software:
//   - a paper is typed first, then the engine is fetched, then the room fades in behind it: grey, and lit,
//   - words go both ways: another address walks the camera (cut with reduced motion), the room says it arrived,
//   - nothing is drawn while nothing moves, and Godot's loop stands still; another window size draws again,
//   - the papers work without the room: engine or room missing, broken or hanging, ?nogl,
//   - the engine is under 5.5 MB gzipped, comes whole from a server that unpacks .gz by itself, and isn't
//     fetched again on the next visit.
//
//   ONLY=pictures node dev/deadlock/godot.mjs   no test: the bare room from every place and halfway between some, to look at
//   ONLY=visitor node dev/deadlock/godot.mjs    no test: the board with a lead pointed at (POINT=players), and the walk from it (MOVED=0.12,0.4: once the board has moved by so much of the window)
//   ONLY=search node dev/deadlock/godot.mjs     no test: the filing cabinet at every step of a search (STEPS=type,twelve; AFTER=17 with STEPS=half: so many pictures after Enter)
//   ONLY=carry node dev/deadlock/godot.mjs     no test: the folder on its way from the drawer to the desk and back (AT=20,50,-50: per cent of the way)
//   ONLY=wall node dev/deadlock/godot.mjs      no test: the line-up at rest, sorting, with a name called, and someone picked (STEPS=rest,sort,call,step,
//                                           back,list; FILES=<folder of record.mjs> for real numbers; the pictures are the real ones, heroart.mjs)
//   ONLY=reel node dev/deadlock/godot.mjs      no test: the match projector on the way there, at rest, pointed at, a match being picked, its file, and back
//                                           (STEPS=walk,rest,point,thread,carry,file,back,top; SIZES=; FILES= as above with REAL=1 for real matches, tape.mjs)
//   ONLY=moment TIMES=0,455 node dev/deadlock/godot.mjs   no test: a match on the map table at these seconds (REAL=1 MATCH=<id> FILES=<folder>: a real one)
//   ONLY=rack node dev/deadlock/godot.mjs      no test: the item shelf on the way there, at rest, at the lowest price, by type, pointed at, with names typed, an item
//                                           picked, its file, and back (STEPS=walk,rest,low,type,point,call,far,pick,carry,file,back,list; SIZES=; NOGL=1; FILES= as above)
//   ONLY=posters node dev/deadlock/godot.mjs   no test: the wanted wall on the way there, at rest, further down, another region, a name typed, a player picked,
//                                           their file, and back (STEPS=walk,rest,down,region,call,pick,carry,file,back; SIZES=; NOGL=1; REGION=Asia; FILES= as above)
//   ONLY=dispatch|typing node dev/deadlock/godot.mjs   no test: the pros' report, and the patch notes, on the way there, halfway back to the board, at rest, further down, with a hero chosen or
//                                           another patch (STEPS=walk,rest,down,far,other,away; HASH=; SIZES=; NOGL=1; FILES= as above)
//   ONLY=plan node dev/deadlock/godot.mjs      no test: the map table on the way there, empty, with a plan, a hero in the hand, the choice of heroes
//                                           (STEPS=walk,empty,full,held,choose; SIZES=; FILES= for the real heroes)
//   ONLY=still node dev/deadlock/godot.mjs      no test: takes the board's still pictures (deadlock/web/still-*.webp) with the room as it is;
//                                           after every `room.py build`, with pack.mjs before and after
//   node dev/deadlock/godot.mjs             about a minute; pictures in /tmp/office-shots (SHOTS=)
//   ONLY=addresses node dev/deadlock/godot.mjs   every link that ever led here, with the room and without (FLAT=, SIZES=, HALF=, AT=)
//   ONLY=room|cabinet|lineup|film|table|shelf|wanted|report|notes|match|desk|rest|touch|air|frames|faults|line node ...  one part; found: from the last letter of a name to its folders; line: seconds to the first picture, and the memory it takes
//   ONLY=phones node dev/deadlock/godot.mjs    no test: every screen by touch at 390 px, and what is too small, cut off or faint there (SIZES=; HASH="#/heroes|#/items" for some; NOGL=1; WHOLE=1: pictures
//                                           down to the end; FILES= and REAL=1 PLAYER= MATCH= for real numbers)
//   ONLY=passing node dev/deadlock/godot.mjs   no test: the board while a car passes (SIZES=)
//   ONLY=where node dev/deadlock/godot.mjs     no test: where the seconds to the first picture go, for a PC and a phone's line (HASH=#/heroes; LINES=pc,phone; BLIND=1: the
//                                           drawing itself left out, which is what a graphics card would take most of; PROFILE=<file>: the browser's own profile beside it;
//                                           FLAGS="--js-flags=--no-wasm-lazy-compilation": more for the browser's command line)
//
// The numbers on the papers are made up (mock-api.mjs through the hourly job). Needs Playwright
// (PLAYWRIGHT_DIR, dev/readme.md). The room's own test, without a browser: python3 dev/deadlock/room.py check.

import {spawn} from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import {createRequire} from "node:module";
import os from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {brotliCompressSync, constants, gzipSync} from "node:zlib";
import {BOARD} from "../../deadlock/next/boardplan.js";
import {ADDRESSES} from "./addresses.mjs";
import {realArt} from "./heroart.mjs";
import {LEADS} from "../../deadlock/next/leads.js";
import {CLUES} from "../../deadlock/next/papers/clues.js";
import {stillOf} from "./packed.mjs";

const here = path.dirname(fileURLToPath(import.meta.url)), site = path.resolve(here, "../..");
const shots = process.env.SHOTS || path.join(os.tmpdir(), "office-shots");
const GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", ...(process.env.FLAGS?.split(" ") || [])];
const TYPES = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json"};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0, passed = 0;
const expect = (ok, msg) => (ok ? passed++ : (failed++, console.error("FAIL:", msg)));


// ------------------------------------------------------------ the site, with faults on order

const data = process.env.FILES ? path.resolve(process.env.FILES) : fs.mkdtempSync(path.join(os.tmpdir(), "godot-"));
// `missing`: names that aren't there; `instead`: {part of a name: other content}; `unpacks`: .gz marked as a compressed answer;
// `slow`: the API answers only once this is false; `held`: the same for the engine, `late` for the hourly files; `search`: how long a search for a player
// takes (ms); the name "down" fails; `data`: another folder of hourly files
const now = {pictures: false, missing: null, instead: {}, unpacks: false, slow: false, held: false, search: 150};
// who a search finds, by what was typed; every name typed that was asked for, and when. All made up
const NAMES = ["anemone_main", "Anem", "xX_ane_the_great_Xx", "アネモネの探偵", "ane", "anemoi of the west wind", "Ане́мон", "anemometer", "Sea Anemone 海葵", "nobody_anem", "anem.exe", "WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW"];
const PEOPLE = {anem: NAMES, vesper: ["vesper_lane"], three: NAMES.slice(0, 3), six: NAMES.slice(0, 6)};
let searched = [];
let sent = [];
const zipped = new Map();
const small = (file, body) => zipped.get(file) || zipped.set(file, brotliCompressSync(body, {params: {[constants.BROTLI_PARAM_QUALITY]: 5}})).get(file);
const server = http.createServer(async (req, res) => {

    const name = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/\/$/, "/index.html");
    while((now.slow && name.startsWith("/api/")) || (now.late && name.startsWith("/raw/")) || (now.held && name.includes("/engine/")))
        await wait(50);
    // (the fake API knows one player by name itself: addresses.mjs)
    if(name === "/api/v1/players/steam-search" && !/search_query=Test(%20|\+)Pro/.test(req.url)) {

        const q = new URL(req.url, "http://x").searchParams.get("search_query");
        searched.push({q, t: Date.now()});
        await wait(now.search);
        return q === "down" && !PEOPLE.down ? res.writeHead(500).end() : res.writeHead(200, {"content-type": "application/json"}).end(JSON.stringify((PEOPLE[q] || []).map((personaname, i) => ({account_id: 1000 + i, personaname, last_team_avg_badge: [114, 96, 0, 72, 55, 101, 34, 86, 0, 63, 115, 42][i], matches_played_last_30d: [212, 164, 131, 96, 88, 74, 61, 40, 22, 9, 1, 0][i]}))));

    }
    // the real ones, asked once and kept (tape.mjs)
    if(name.startsWith("/api/") && process.env.REAL) {

        let body = "";
        for await(const part of req)
            body += part;
        const got = await (await import("./tape.mjs")).recording("https://api.deadlock-api.com" + req.url.slice(4), req.method, body).catch(() => null);
        return got ? res.writeHead(got.status, {"content-type": "application/json"}).end(got.data) : res.writeHead(502).end();

    }
    // players and matches: the fake API's own. Whoever a search found (1000 and up) has the games of its one busy player
    if(name.startsWith("/api/")) {

        let body = "";
        for await(const part of req)
            body += part;
        const who = /\b10(0\d|1[01])\b/, id = who.exec(name + " " + body)?.[0], busy = (text) => (id ? text.replaceAll(new RegExp(`\\b${id}\\b`, "g"), "1049966963") : text);
        const got = await fetch(`http://127.0.0.1:${mockPort}${busy(req.url.slice(4))}`, {method: req.method, ...(body ? {body: busy(body)} : {})}).catch(() => null);
        const text = await got?.text();
        return got ? res.writeHead(got.status, {"content-type": "application/json"}).end(id ? text.replaceAll("1049966963", id) : text) : res.writeHead(502).end();

    }
    const file = name.startsWith("/raw/") ? path.join(now.data || data, name.slice(5)) : path.join(site, name);
    if(now.missing?.test(name) || !fs.existsSync(file) || fs.statSync(file).isDirectory())
        return res.writeHead(404).end();
    const other = Object.keys(now.instead).find((k) => name.includes(k)), body = other ? Buffer.from(now.instead[other]) : fs.readFileSync(file);
    // no word on how long it may be kept, as from a server that was never told
    const head = {"content-type": TYPES[path.extname(name)] || "application/octet-stream", "last-modified": "Tue, 01 Dec 2026 00:00:00 GMT"};
    // (the fake API's heroes have no pictures)
    if(now.pictures && /\/boot\.\w+\.json$/.test(name)) {

        const boot = JSON.parse(body);
        boot.heroes.icon = boot.heroes.id.map((id) => `heroes/h${id}_sm.webp`);
        boot.heroes.card = boot.heroes.id.map(() => 1);
        sent.push({name, bytes: body.length});
        return res.writeHead(200, {"content-type": "application/json"}).end(JSON.stringify(boot));

    }
    const zip = !other && TYPES[path.extname(name)], out = zip ? small(file, body) : body;
    if(zip)
        head["content-encoding"] = "br";
    else if(name.endsWith(".gz") && now.unpacks)
        head["content-encoding"] = "gzip";
    sent.push({name, bytes: out.length});
    res.writeHead(200, head).end(out);

});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;
const at = (hash, more = "") => `${base}/deadlock/index.html?data=${base}/raw/snapshot.json&api=${base}/api${more}${hash}`;


const mockPort = 9100 + Math.floor(Math.random() * 100);
let mock = null;


// the hourly job's files, from the fake API, which stays for the page
async function files() {

    mock = spawn(process.execPath, [path.join(here, "mock-api.mjs"), String(mockPort)], {stdio: "ignore"});
    await wait(700);
    if(!process.env.FILES)
        await hourly(data);

}


async function hourly(folder) {

    const job = spawn(process.execPath, [path.join(site, "deadlock/compile.mjs"), "--out", folder], {stdio: "ignore", env: {...process.env, DEADLOCK_API: `http://127.0.0.1:${mockPort}`, DEADLOCK_WIKI: "off", PRO_DAYS: "60", BACKFILL_DAYS: "60", NODE_USE_ENV_PROXY: ""}});
    const code = await new Promise((r) => job.on("exit", r));
    if(code)
        throw new Error("the hourly job failed on the fake API");

}


async function launch() {

    for(const dir of [process.env.PLAYWRIGHT_DIR, site].filter(Boolean)) {

        const need = createRequire(path.join(dir, "noop.js"));
        try {

            return await need("playwright").chromium.launch({args: GL});

        }
        catch { /* next */ }
        try {

            const packed = need("@sparticuz/chromium"), chromium = packed.default ?? packed;
            const args = chromium.args.filter((a) => !/^--disable-(gpu|webgl)|^--use-gl|^--use-angle|^--single-process/.test(a)).concat(GL);
            return await need("playwright-core").chromium.launch({executablePath: await chromium.executablePath(), args, headless: true});

        }
        catch { /* next */ }

    }
    throw new Error("no Playwright here: see PLAYWRIGHT_DIR in dev/readme.md");

}


// ------------------------------------------------------------ a visit

// In the page, before its scripts: every picture drawn, every turn of a loop, the engine's memory, and when things came
function count() {

    const seen = window.seen = {draws: 0, turns: 0, memory: null, paper: null, room: null, walk: 0, at: {}, laid: {}, file: {}, still: null};
    // `seen.still`: since when the room itself says that nothing moves, null once it is told something or the window has another size: the
    // only sure sign of rest, as one picture may take seconds here
    let line = null;
    Object.defineProperty(window, "room", {configurable: true, get: () => line, set(r) {

        const {listen, hear} = r;
        line = {listen: (ear) => listen((l) => (seen.still = null, ear(l))), hear: (l) => (JSON.parse(l).is === "still" && (seen.still = performance.now()), hear(l))};

    }});
    addEventListener("resize", () => (seen.still = null));
    addEventListener("hashchange", () => (seen.turned = performance.now()), true);
    // how long the page could do nothing else between two moments: pictures drawn in software, mostly
    const tasks = [];
    new PerformanceObserver((l) => tasks.push(...l.getEntries())).observe({entryTypes: ["longtask"]});
    seen.busy = (from, to) => tasks.reduce((sum, t) => sum + Math.max(0, Math.min(to, t.startTime + t.duration) - Math.max(from, t.startTime)), 0);
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(kind, ...a) {

        if(/webgl/.test(kind))
            seen.gl ??= performance.now();
        return context.call(this, kind, ...a);

    };
    for(const name of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "clear"]) {

        const real = WebGL2RenderingContext.prototype[name];
        WebGL2RenderingContext.prototype[name] = function(...a) {

            seen.draws++;
            return real.apply(this, a);

        };

    }
    const frame = window.requestAnimationFrame;
    // `seen.until`: the picture for which this says yes stays: no turn after it
    window.requestAnimationFrame = (f) => (seen.stop ||= !!seen.until?.() ) ? 0 : frame((t) => (seen.turns++, f(t), seen.after?.()));
    const make = WebAssembly.instantiate;
    WebAssembly.instantiate = async (...a) => {

        const got = await make(...a);
        seen.memory = Object.values((got.instance || got).exports).find((x) => x instanceof WebAssembly.Memory);
        return got;

    };
    new MutationObserver(() => {

        seen.paper ??= document.querySelector("#plain table, #plain .leads, .page[data-sheet]") && performance.now();
        seen.room ??= document.body?.dataset.room === "ready" ? performance.now() : null;
        // when the camera last arrived at each place, and when so many folders first had their names
        const at = document.body?.dataset.at, laid = document.querySelectorAll(".cab-tab.laid").length;
        if(at !== seen.last)
            seen.at[seen.last = at] = performance.now();
        if(laid)
            seen.laid[laid] ??= performance.now();
        // when a file on the desk could first be read since `seen.file` was emptied, and when its folder lay open
        const sheet = document.querySelector(".at-desk .folder-sheet"), carried = !!sheet?.closest(".carried");
        if(sheet?.querySelector(".page[data-sheet]") && (!carried || sheet.classList.contains("laid")))
            seen.file.read ??= performance.now();
        if(carried)
            seen.file.carried ??= performance.now();
        else if(seen.file.carried)
            seen.file.open ??= performance.now();

    }).observe(document, {childList: true, subtree: true, attributes: true});

}


const browser = await launch();

// (dust, cars and the sounds' switch only with `air`: they would be counted as pictures of whatever else is looked at)
async function visit(hash, {size = [1440, 900], more = "", context, pictures = false, air = false, ...options} = {}) {

    const own = context || await browser.newContext({viewport: {width: size[0], height: size[1]}, ...options});
    const tab = await own.newPage();
    const errors = [];
    tab.on("pageerror", (e) => errors.push(e.message));
    // what our small engine lacks, or draws nothing for, is only told here (once each: a broken picture says it thousands of times)
    tab.on("console", (m) => /GL_INVALID|nonexistent function/i.test(m.text()) && errors.length < 5 && errors.push(m.text().replace(/^\[.*?\] ?/, "").slice(0, 200)));
    await tab.addInitScript(count);
    if(!air)
        await tab.addInitScript(() => (window.officeAir = {never: true}));
    const faces = [];
    if(pictures)
        await realArt(tab, faces);
    sent = [];
    await tab.goto(at(hash, more));
    return {tab, errors, own, faces, asked: () => sent.map((x) => x.name)};

}

const room = (tab, state = "ready") => tab.waitForFunction((s) => document.body.dataset.room === s, state, {timeout: 40000}).then(() => true, () => false);
const place = (tab, name) => tab.waitForFunction((s) => document.body.dataset.at === s, name, {timeout: 20000}).then(() => true, () => false);
const paper = (tab, css) => tab.waitForSelector(css, {timeout: 10000}).then(() => true, () => false);
// a room that is stopped to be looked at would have the page lay the paper down by itself (desk.js)
const patient = (tab) => tab.evaluate(() => {

    const real = window.setTimeout;
    window.setTimeout = (f, ms, ...a) => (ms >= 1700 && ms < 2000 ? 0 : real(f, ms, ...a));

});
// at most `n` at a time: every visit draws in software
async function inTurns(n, jobs) {

    const left = [...jobs];
    await Promise.all(Array.from({length: n}, async () => {

        while(left.length)
            await left.shift()();

    }));

}
const drawn = (tab) => tab.evaluate(() => ({draws: seen.draws, turns: seen.turns}));


// draws and loop turns over `ms`, once the room says that it is at rest, and the page is too. (Until Dec 30 it was taken for rest when no turn came
// for 2.2 s: one very slow picture was enough, and its last ten turns were then counted as a room that stays awake)
async function rest(tab, ms = 2000) {

    const until = Date.now() + 30000;
    // (waitForFunction takes a promise for a yes, whatever it brings)
    while(Date.now() < until && !await tab.evaluate(async () => {

        const quiet = () => (document.body.dataset.room !== "ready" || seen.still !== null) && !document.body.hasAttribute("data-walk");
        const before = seen.turns;
        if(!quiet())
            return false;
        await new Promise((r) => setTimeout(r, 700));
        return seen.turns === before && quiet();

    }))
        await tab.waitForTimeout(100);
    const a = await drawn(tab);
    await tab.waitForTimeout(ms);
    const b = await drawn(tab);
    return {draws: b.draws - a.draws, turns: b.turns - a.turns};

}


// the room alone as it stands on the screen: how bright each of 12 x 8 parts is, and the strongest colour
async function look(tab) {

    await tab.addStyleTag({content: BARE});
    await tab.evaluate(() => document.body.classList.add("bare"));
    const png = (await tab.screenshot()).toString("base64");
    await tab.evaluate(() => document.body.classList.remove("bare"));
    return tab.evaluate(async (data) => {

        const picture = await createImageBitmap(await (await fetch("data:image/png;base64," + data)).blob());
        const c = Object.assign(document.createElement("canvas"), {width: 12, height: 8}).getContext("2d");
        c.drawImage(picture, 0, 0, 12, 8);
        const p = c.getImageData(0, 0, 12, 8).data, light = [];
        let colour = 0;
        for(let i = 0; i < p.length; i += 4) {

            light.push(p[i]);
            colour = Math.max(colour, Math.max(p[i], p[i + 1], p[i + 2]) - Math.min(p[i], p[i + 1], p[i + 2]));

        }
        return {light, colour, darkest: Math.min(...light), brightest: Math.max(...light)};

    }, png);

}


// In the page: what a thumb can't hit (under 44 px high or wide, though a row of text may be as low as WCAG's 24), what is cut off at the
// window's side and what is written under 12 px. One line each, the same kind of thing once
function thumb() {

    const said = new Map(), seen = (el) => el.checkVisibility({opacityProperty: true, visibilityProperty: true}) && !el.closest(".away, [hidden], .sr-only");
    const name = (el) => el.tagName.toLowerCase() + [...el.classList].map((c) => "." + c).join("") + (el.parentElement && !el.classList.length ? " in " + (el.parentElement.className || el.parentElement.tagName) : "");
    const say = (what, el, more) => {

        const key = what + name(el);
        said.set(key, {n: (said.get(key)?.n || 0) + 1, text: `${what}: ${name(el)} ${more} "${(el.getAttribute("aria-label") || el.textContent).trim().replace(/\s+/g, " ").slice(0, 28)}"`});

    };
    for(const el of document.querySelectorAll("a[href], button, select, input, summary, [role=button], [role=slider]")) {

        const r = el.getBoundingClientRect();
        if(!r.width || !seen(el))
            continue;
        // what answers a finger 22 px over, under and beside its middle belongs to it, however small it is drawn
        const x = r.x + r.width / 2, y = r.y + r.height / 2, hit = (dx, dy) => { const at = document.elementFromPoint(x + dx, y + dy); return !!at && (el.contains(at) || at.closest("label")?.contains(el)); };
        if(x > 0 && x < innerWidth && y > 22 && y < innerHeight - 22 && hit(0, 0)) {

            const high = r.height >= 43.5 || (hit(0, -21) && hit(0, 21)), wide = r.width >= 43.5 || (hit(-21, 0) && hit(21, 0));
            if(!high || !wide)
                say("small", el, `${Math.round(r.width)} x ${Math.round(r.height)}`);

        }

    }
    const words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while(words.nextNode()) {

        const el = words.currentNode.parentElement;
        if(!words.currentNode.data.trim() || !seen(el) || el.closest("script, style"))
            continue;
        const range = document.createRange();
        range.selectNodeContents(words.currentNode);
        const r = range.getBoundingClientRect(), box = el.closest("svg")?.getScreenCTM?.()?.a ?? 1;
        if(!r.width || r.bottom < 0 || r.top > innerHeight)
            continue;
        if(parseFloat(getComputedStyle(el).fontSize) * box < 11.9)
            say("faint", el, `${(parseFloat(getComputedStyle(el).fontSize) * box).toFixed(1)} px`);
        let slides = false;
        for(let up = el; up; up = up.parentElement)
            slides ||= up.scrollWidth > up.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(up).overflowX);
        if((r.right > innerWidth + 1 || r.left < -1) && !slides)
            say("off", el, `${Math.round(r.left)} to ${Math.round(r.right)}`);

    }
    if(document.documentElement.scrollWidth > innerWidth)
        said.set("wide", {n: 1, text: `the page is ${document.documentElement.scrollWidth} px wide`});
    return [...said.values()].map(({n, text}) => text + (n > 1 ? ` (${n})` : ""));

}


// ------------------------------------------------------------ the parts

// every place and an address that leads there
const PLACES = {board: "#/", cabinet: "#/players", desk: "#/desk", lineup: "#/heroes", projector: "#/matches", table: "#/board", shelf: "#/items", wire: "#/pro", wanted: "#/leaderboard", typewriter: "#/patches"};
// every screen, for `phones`: a name, its address, and what stands there. With real numbers PLAYER= and MATCH= say whose
const WHO = process.env.PLAYER || 1049966963, WHICH = process.env.MATCH || 110000005, HAZE = process.env.REAL ? "haze" : "test-hero-3", THING = process.env.REAL ? "toxic-bullets" : "test-item-3", READ = ".page[data-sheet] > :not(.pending)";
const SCREENS = [["board", "#/", ".clue"], ["cabinet", "#/players", ".cabinet:not([hidden]), .pl-search"], ["drawer", "#/players/anem", ".cab-tab, .folder"], ["lineup", "#/heroes", ".ls:not([hidden]) .ls-tag, .line-sheet table"], ["herolist", "#/heroes?view=table", ".line-sheet table"],
    ["film", "#/matches", ".rl-match"], ["table", "#/board", ".tb-hero img"], ["shelf", "#/items", ".sf-row img"], ["itemlist", "#/items?view=list", ".ev-list table"], ["ladder", "#/leaderboard", ".ld-list li"], ["report", "#/pro", ".rp-builds li"], ["notes", "#/patches", ".nt-group"],
    ["hero", `#/hero/${HAZE}`, READ], ["item", `#/item/${THING}`, READ],
    ...["overview", "heroes", "performance", "laning", "analysis", "economy", "builds"].map((t) => [`player-${t}`, `#/player/${WHO}?tab=${t}`, READ]),
    ...["match", "decided", "mistakes", "fights", "souls", "time", "deaths"].map((t) => [`match-${t}`, `#/match/${WHICH}?tab=${t}`, READ]), ["play", `#/match/${WHICH}?tab=board&t=600`, ".mp:not(.none) .mp-hero img"]];
const BARE = "body.bare > :not(.office) { visibility: hidden !important } .office canvas { transition: none !important }";

// a plan as the three.js office's table keeps it (dl-board-v1): two teams, their ways and a mark, by hero id
const PLAN = {toks: [[1, 0.12, 0.67], [13, 0.21, 0.72], [25, 0.5, 0.65], [31, 0.455, 0.7], [11, 0.845, 0.67], [6, 0.78, 0.72], [2, 0.14, 0.45], [3, 0.24, 0.42], [15, 0.52, 0.47], [63, 0.58, 0.42], [8, 0.905, 0.46], [7, 0.62, 0.53]].map(([h, x, y]) => ({h, x, y})),
    ink: [{k: "arrow", c: "red", p: [[0.24, 0.7], [0.44, 0.585]]}, {k: "arrow", c: "red", p: [[0.77, 0.69], [0.63, 0.585]]}, {k: "pen", c: "t0", p: [[0.13, 0.64], [0.13, 0.6], [0.145, 0.565], [0.165, 0.53], [0.17, 0.5]]}, {k: "pin", c: "silver", p: [[0.5055, 0.56]]}, {k: "arrow", c: "t1", p: [[0.6, 0.39], [0.72, 0.3]]}]};


// Pictures of the pros' report or the patch notes. `word`: how the room tells where they are, `slides`: what is pulled, `there`: something on it, `other`: what is pressed
async function sheets(word, hash, slides, there, other) {

    now.pictures = !process.env.FILES;
    await inTurns(2, (process.env.SIZES || "1440x900,390x844").split(",").flatMap((s) => (process.env.STEPS || "walk,rest,down,far,other,away").split(",").map((step) => async () => {

        const size = s.split("x").map(Number), {tab, own, errors} = await visit(step === "walk" ? "#/" : process.env.HASH || hash, {size, pictures: true, more: process.env.NOGL ? "&nogl" : ""});
        expect((process.env.NOGL || await room(tab)) && (step === "walk" || await tab.waitForSelector(there, {timeout: 15000}).then(() => true, () => false)), `${s} ${step}: nothing there`);
        const still = () => process.env.NOGL ? tab.waitForTimeout(500) : rest(tab, 0);
        await tab.waitForTimeout(700);
        await still();
        if(step === "walk" || step === "away") {

            // (the picture stays once the room has told so often where it is)
            await tab.evaluate(([word, to, from]) => {

                const hear = window.room.hear;
                window.told = 0;
                window.room.hear = (l) => (hear(l), JSON.parse(l).is === word && JSON.parse(l).at?.length && window.told++);
                seen.until = () => window.told > from;
                location.hash = to;

            }, [word, step === "walk" ? hash : "#/", Number(process.env.FROM) || (step === "walk" ? 1 : 0)]);
            await tab.waitForTimeout(3000);

        }
        if(step === "down" || step === "far")
            await tab.evaluate(([css, far]) => { const el = document.querySelector(css); el.scrollTop = far ? el.scrollHeight : el.clientHeight * 0.8; }, [slides, step === "far"]);
        if(step === "other")
            await tab.click(other);
        await tab.waitForTimeout(1200);
        await tab.screenshot({path: path.join(shots, `${word}-${step}-${size[0]}.png`)});
        expect(!errors.length, `${s} ${step}: ${errors}`);
        await own.close();

    })));

}


const parts = {

    // What boardplan.js calls `still`: more than any usual window shows. No window shows both its whole width and its whole
    // height, so it is put together from a wide and a high picture, in the same scale
    async still() {

        for(const [shape, metre, quality] of [["wide", 260, 0.36], ["tall", 380, 0.5]]) {

            const {view: {hold}, still} = BOARD[shape], px = (m) => 2 * Math.round(m * metre / 2), taken = [];
            for(const [w, h] of [[still[0], hold[1]], [hold[0], still[1]]]) {

                const {tab, own} = await visit("#/", {size: [px(w), px(h)], reducedMotion: "reduce"});
                if(!await room(tab))
                    throw new Error("no room to take the still from");
                await tab.addStyleTag({content: BARE + ".office::before, .office::after { display: none }"});
                await tab.evaluate(() => document.body.classList.add("bare"));
                await rest(tab, 0);
                taken.push((await tab.screenshot()).toString("base64"));
                await own.close();

            }
            const {tab, own} = await visit("#/", {more: "&nogl"});
            const picture = await tab.evaluate(async ([taken, w, h, quality]) => {

                const c = Object.assign(document.createElement("canvas"), {width: w, height: h}).getContext("2d");
                c.fillRect(0, 0, w, h);
                for(const data of taken) {

                    const part = await createImageBitmap(await (await fetch("data:image/png;base64," + data)).blob());
                    c.drawImage(part, (w - part.width) / 2, (h - part.height) / 2);

                }
                // a window with an unusual shape sees where it ends: into the dark, not off a cliff
                for(const [x, y] of [[1, 0], [0, 1]])
                    for(const from of [0, 1]) {

                        const reach = 0.015, fade = c.createLinearGradient(x * from * w, y * from * h, x * w * Math.abs(from - reach), y * h * Math.abs(from - reach));
                        fade.addColorStop(0, "#000");
                        fade.addColorStop(1, "transparent");
                        c.fillStyle = fade;
                        c.fillRect(0, 0, w, h);

                    }
                return c.canvas.toDataURL("image/webp", quality).split(",")[1];

            }, [taken, px(still[0]), px(still[1]), quality]);
            await own.close();
            const file = path.join(site, `deadlock/web/still-${shape}.webp`);
            fs.writeFileSync(file, Buffer.from(picture, "base64"));
            expect(fs.statSync(file).size > 10000, `still-${shape}.webp is so small that the room must be black`);
            console.log(`still-${shape}.webp ${(fs.statSync(file).size / 1000).toFixed(0)} KB, ${px(still[0])} x ${px(still[1])}`);

        }
        fs.writeFileSync(path.join(site, "deadlock/web/still.json"), JSON.stringify({of: stillOf(site)}) + "\n");

    },

    // SIZES=1440x900,390x844 and AT=board,desk take fewer; WALKS=board-desk,desk-shelf: halfway between these
    async pictures() {

        await Promise.all((process.env.SIZES || "1440x900,390x844").split(",").map(async (s) => {

            const size = s.split("x").map(Number), {tab, own} = await visit("#/", {size, reducedMotion: "reduce"});
            expect(await room(tab), `${s}: no room`);
            await tab.addStyleTag({content: BARE});
            await tab.evaluate(() => document.body.classList.add("bare"));
            for(const [name, hash] of Object.entries(PLACES).filter(([n]) => !process.env.AT || process.env.AT.split(",").includes(n))) {

                await tab.evaluate((h) => (location.hash = h), hash);
                await place(tab, name);
                await rest(tab, 0);
                await tab.screenshot({path: path.join(shots, `room-${name}-${size[0]}.png`)});

            }
            await tab.emulateMedia({reducedMotion: "no-preference"});
            for(const [from, to] of (process.env.WALKS || "").split(",").filter(Boolean).map((w) => w.split("-"))) {

                for(const name of [from, to]) {

                    await tab.evaluate((h) => (location.hash = h), PLACES[name]);
                    if(name === from)
                        await place(tab, name).then(() => rest(tab, 0));

                }
                await tab.waitForTimeout(450);
                await tab.screenshot({path: path.join(shots, `room-${from}-${to}-${size[0]}.png`)});
                await place(tab, to);

            }
            await own.close();

        }));

    },

    // the menu: usable on the still before the engine is there, no jump when the room takes its place, every lead opened by
    // mouse, finger and keyboard, and the one pointed at comes out
    async board() {

        const seenBox = (tab) => tab.evaluate(() => [...document.querySelectorAll(".clue")].map((a) => {

            const all = a.getBoundingClientRect(), b = a.querySelector("b"), name = b.getBoundingClientRect(), line = a.querySelector("i").getBoundingClientRect();
            return {id: a.dataset.clue, shown: getComputedStyle(a).visibility === "visible", all: all.toJSON(), name: name.toJSON(), type: parseFloat(getComputedStyle(b).fontSize), line: (line.height && parseFloat(getComputedStyle(a.querySelector("i")).fontSize)) || null,
                // (name and line whole, in their own column)
                whole: a.querySelector("i").scrollWidth <= a.querySelector("i").clientWidth + 1 && b.scrollWidth <= all.width + 1 && name.x >= all.x - 1 && name.right <= all.right + 1,
                hit: document.elementFromPoint(all.x + all.width / 2, all.y + all.height / 2)?.closest(".clue") === a};

        }));
        // a window's picture with and without the room: the mean difference, and the largest of a 24 px square
        const apart = (tab, a, b) => tab.evaluate(async ([a, b]) => {

            const [p, q] = await Promise.all([a, b].map(async (data) => {

                const picture = await createImageBitmap(await (await fetch("data:image/png;base64," + data)).blob());
                const c = new OffscreenCanvas(picture.width, picture.height).getContext("2d");
                c.drawImage(picture, 0, 0);
                return c.getImageData(0, 0, picture.width, picture.height);

            }));
            let all = 0, worst = 0;
            for(let y = 0; y + 24 <= p.height; y += 24)
                for(let x = 0; x + 24 <= p.width; x += 24) {

                    let sum = [0, 0];
                    for(let j = y; j < y + 24; j++)
                        for(let i = x; i < x + 24; i++)
                            [p, q].forEach((d, k) => (sum[k] += d.data[(j * p.width + i) * 4]));
                    const off = Math.abs(sum[0] - sum[1]) / 576;
                    all += off;
                    if(off > worst)
                        worst = off;

                }
            return {mean: all / Math.floor(p.height / 24) / Math.floor(p.width / 24), worst};

        }, [a, b]);
        const shot = async (tab, name) => (await tab.screenshot(name ? {path: path.join(shots, name)} : {})).toString("base64");

        const sizes = [[1440, 900], [390, 844], [768, 1024], [1024, 700], [390, 664], [844, 390], [1920, 1080]];
        now.held = true;
        const open = await Promise.all(sizes.map(async (size) => {

            const [w, h] = size, name = `${w}x${h}`;
            const {tab, own, errors} = await visit("#/", {size});
            expect(await tab.waitForSelector(".clue", {timeout: 5000}).then(() => true, () => false), `${name}: no leads`);
            await tab.waitForFunction(() => document.body.dataset.place === "board" && performance.getEntriesByType("resource").some((r) => /still-/.test(r.name) && r.responseEnd));
            await tab.waitForTimeout(400);
            const clues = await seenBox(tab);
            expect(clues.length === 8 && clues.every((c) => c.shown && c.hit), `${name}: leads that can't be pressed: ${clues.filter((c) => !c.shown || !c.hit).map((c) => c.id)}`);
            expect(clues.every((c) => c.all.x >= 0 && c.all.right <= w && c.all.y >= 0 && c.all.bottom <= h), `${name}: leads outside the window: ${clues.filter((c) => c.all.x < 0 || c.all.right > w || c.all.y < 0 || c.all.bottom > h).map((c) => c.id)}`);
            const over = clues.flatMap((a) => clues.filter((b) => a.id < b.id && a.all.x < b.all.right - 1 && b.all.x < a.all.right - 1 && a.all.y < b.all.bottom - 1 && b.all.y < a.all.bottom - 1).map((b) => `${a.id} over ${b.id}`));
            expect(!over.length, `${name}: leads lie over each other: ${over}`);
            expect(clues.every((c) => c.whole), `${name}: names cut off: ${clues.filter((c) => !c.whole).map((c) => c.id)}`);
            const least = Math.min(...clues.map((c) => c.type)), lines = Math.min(...clues.map((c) => c.line ?? 12));
            expect(least >= (w >= 1440 ? 22 : h < 500 ? 12 : 14) && lines >= 12, `${name}: names of ${least.toFixed(1)} px, lines of ${lines.toFixed(1)}`);
            // the search is the largest name and stands alone in its light
            expect(clues[0].id === "players" && clues.slice(1).every((c) => c.type < clues[0].type), `${name}: the search doesn't stand out`);
            const fits = await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight);
            expect(fits, `${name}: the board scrolls`);
            return {name, tab, own, errors, clues, still: await shot(tab, `board-still-${name}.png`)};

        }));
        now.held = false;
        for(const {name, tab, own, errors, clues, still} of open) {

            await tab.bringToFront();
            expect(await room(tab), `${name}: no room`);
            await tab.waitForTimeout(700);
            await rest(tab, 0);
            const first = await shot(tab, `board-first-${name}.png`), off = await apart(tab, still, first);
            console.log(`${name}: still and room differ by ${off.mean.toFixed(1)} of 255, at most ${off.worst.toFixed(1)}; names ${clues.at(-1).type.toFixed(1)} to ${clues[0].type.toFixed(1)} px`);
            // (a window wider or higher than the still has dark edges at first)
            expect(off.mean < 1.5 && off.worst < 9, `${name}: the room jumps in: ${JSON.stringify(off)}`);
            expect(!errors.length, `${name}: ${errors}`);
            await own.close();

        }

        // what the leads say of this hour, and their pictures; a page opened elsewhere asks for none of them
        now.pictures = true;
        const {tab, own, faces} = await visit("#/players", {more: "&nogl", pictures: true});
        await paper(tab, "#plain > *");
        await tab.waitForTimeout(600);
        const early = [...faces];
        await tab.evaluate(() => (location.hash = "#/"));
        const said = await tab.waitForFunction(() => [...document.querySelectorAll(".clue img")].every((x) => x.matches(".in")) && document.querySelector(".clues.art") && Object.fromEntries([...document.querySelectorAll(".clue")].map((a) => [a.dataset.clue, a.querySelector("i").textContent])), null, {timeout: 8000}).then((x) => x.jsonValue(), () => null);
        expect(!early.length, `the players' page asks for the board's pictures: ${early}`);
        expect(said && faces.length === 15 && / wins most, \d+\.\d%$/.test(said.heroes) && /^Pro game, .+ ago$/.test(said.matches), `the leads' own words and pictures: ${JSON.stringify(said)}, ${faces.length} pictures`);
        await own.close();
        now.pictures = false;

    },

    // every lead by every hand, on the still and in the room (reduced motion: sixteen walks a tab take minutes in software)
    async leads() {

        const ways = {mouse: [1000, 625], finger: [390, 844], keyboard: [1000, 625]};
        for(const blocked of [true, false])
            await Promise.all(Object.entries(ways).map(async ([way, size]) => {

                const name = `${way}, ${blocked ? "without the room" : "in the room"}`;
                const {tab, own, errors} = await visit("#/", {size, hasTouch: way === "finger", more: blocked ? "&nogl" : "", reducedMotion: "reduce"});
                await tab.waitForFunction(() => document.body.dataset.place === "board");
                if(!blocked)
                    expect(await room(tab), `${name}: no room`);
                else
                    expect(await tab.waitForFunction(() => document.querySelector(".still").getClientRects().length && performance.getEntriesByType("resource").some((r) => /still-/.test(r.name) && r.responseEnd)).then(() => true, () => false), `${name}: no still picture`);
                for(const [i, [id, place_, href]] of CLUES.map(({id}) => LEADS.find((l) => l.id === id)).map((l) => [l.id, l.place, l.href]).entries()) {

                    await tab.waitForFunction(() => getComputedStyle(document.getElementById("clues")).visibility === "visible", null, {timeout: 8000}).catch(() => expect(false, `${name}: no leads before ${id}`));
                    const box = await tab.locator(`[data-clue="${id}"]`).boundingBox();
                    // on the picture, not only on its name
                    if(way === "mouse")
                        await tab.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
                    else if(way === "finger")
                        await tab.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
                    else {

                        // coming back, the keyboard is still on the lead before
                        await tab.waitForTimeout(150);
                        const on = await tab.evaluate(() => document.activeElement?.dataset?.clue || "");
                        expect(i === 0 || on === CLUES[i - 1].id, `${name}: back at the board the keyboard is on "${on}", not on ${CLUES[i - 1]?.id}`);
                        for(let n = 0; n < 9 && await tab.evaluate(() => document.activeElement?.dataset?.clue) !== id; n++)
                            await tab.keyboard.press("Tab");
                        await tab.keyboard.press("Enter");

                    }
                    expect(await tab.waitForFunction((h) => location.hash === h && !document.documentElement.classList.contains("at-board") && (document.querySelector(".pl-doc").textContent.trim() || document.querySelector(":is(.cabinet, .ls):not([hidden]), .rl:not(.away) .rl-match, .tb:not(.away) .tb-hero img, .sf:not(.away) .sf-row li, .ld:not(.away) .ld-list li, .rp:not(.away) .rp-row li, .nt:not(.away) h3")), href, {timeout: 8000}).then(() => true, () => false), `${name}: ${id} doesn't open`);
                    if(!blocked) {

                        expect(await place(tab, place_), `${name}: ${id} doesn't lead to the ${place_}`);

                    }
                    way === "finger" ? await tab.goBack() : await tab.keyboard.press("Escape");
                    expect(await tab.waitForFunction(() => document.documentElement.classList.contains("at-board"), null, {timeout: 5000}).then(() => true, () => false), `${name}: no way back from ${id}`);

                }
                expect(!errors.length, `${name}: ${errors}`);
                await own.close();

            }));

        // the lead pointed at stands in the light and the others step back, which wakes no engine
        const {tab, own} = await visit("#/");
        await room(tab);
        await rest(tab, 0);
        const seenNow = () => tab.evaluate(() => Object.fromEntries([...document.querySelectorAll(".clue")].map((a) => [a.dataset.clue, +getComputedStyle(a).opacity]))), before = await drawn(tab);
        await tab.hover('[data-clue="patches"]');
        await tab.waitForTimeout(500);
        const out = await seenNow(), after = await drawn(tab);
        await tab.screenshot({path: path.join(shots, "board-pointed-1440.png")});
        expect(out.patches === 1 && CLUES.every(({id}) => id === "patches" || out[id] === 0.5), `the lead under the pointer: ${JSON.stringify(out)}`);
        expect(before.draws === after.draws && before.turns === after.turns, "pointing at a lead wakes the engine");
        await tab.mouse.move(5, 890);
        await tab.waitForTimeout(400);
        expect(Object.values(await seenNow()).every((x) => x === 1), "a lead let go doesn't step back");

        // on a walk the leads stay on the board: they set out from where they lie, and come back to it without a jump
        const lies = () => tab.evaluate(() => { const r = document.querySelector(".clues-board").getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }), home = await lies();
        await tab.evaluate(() => {

            const board = document.querySelector(".clues-board");
            window.way = [];
            new MutationObserver(() => {

                const r = board.getBoundingClientRect();
                board.classList.contains("laid") && way.push([r.x, r.y, r.width, r.height]);

            }).observe(board, {attributes: true, attributeFilter: ["style"]});

        });
        const far = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));
        for(const [hash, name] of [["#/players", "cabinet"], ["#/", "board"]]) {

            await tab.evaluate((h) => (window.way = [], location.hash = h), hash);
            expect(await place(tab, name), `no walk to the ${name}`);
            const way = await tab.evaluate(() => window.way), near = way.at(name === "board" ? -1 : 0);
            // (one picture of the walk is far apart from the next here, drawn in software: the ease at both ends is all there is to go by)
            expect(way.length > 1 && far(way[0], way.at(-1)) > 100 && far(near, home) < 60, `the walk to the ${name}: the leads were at ${JSON.stringify(near?.map(Math.round))}, at rest they are at ${JSON.stringify(home.map(Math.round))}`);

        }
        expect(far(await lies(), home) < 0.1 && await tab.evaluate(() => !document.querySelector(".clues-board").style.transform), "back at the board the leads aren't where they were");
        await own.close();

    },

    // no test: the board while a car passes, with the dust in the light: pictures as fast as they come
    async passing() {

        now.pictures = !process.env.FILES;
        for(const s of (process.env.SIZES || "1440x900,390x844").split(",")) {

            const {tab, own} = await visit("#/", {size: s.split("x").map(Number), pictures: true, air: true});
            await room(tab);
            await tab.waitForFunction(() => window.officeAir?.cars, null, {timeout: 20000});
            for(let i = 0, from = Date.now(); Date.now() - from < 4500; i++)
                await tab.screenshot({path: path.join(shots, `car-${s.split("x")[0]}-${i}.png`)});
            await own.close();

        }
        now.pictures = false;

    },

    // no test: every screen on a phone (or another size), by touch, whole pages down to their end; and what `thumb` has to say of each.
    // SIZES=390x844, HASH="#/heroes|#/items" for some, NOGL=1 without the room, FILES= and REAL=1 for real numbers
    async phones() {

        now.pictures = !process.env.FILES;
        for(const s of (process.env.SIZES || "390x844").split(","))
            await inTurns(process.env.NOGL ? 3 : 1, SCREENS.filter(([, hash]) => !process.env.HASH || process.env.HASH.split("|").includes(hash)).map(([name, hash, there]) => async () => {

                const size = s.split("x").map(Number), {tab, own, errors} = await visit(hash, {size, pictures: true, hasTouch: true, isMobile: true, air: true, more: process.env.NOGL ? "&nogl" : ""});
                await tab.waitForSelector(there, {timeout: 25000}).catch(() => console.log(`${name}: nothing there`));
                if(!process.env.NOGL && await room(tab))
                    await rest(tab, 0);
                await tab.waitForTimeout(900);
                const file = path.join(shots, `phone-${process.env.NOGL ? "flat-" : ""}${name}-${size[0]}.png`);
                await tab.screenshot({path: file});
                // further down too: a paper on the desk slides by itself, one without a room with the page
                const found = new Set(await tab.evaluate(thumb));
                for(let n = 1; n < 12 && await tab.evaluate(() => { const el = [document.querySelector(".at-desk .folder-sheet"), document.querySelector(".rp-foot, .nt-sheet, .rl-film")?.closest("*"), document.scrollingElement].find((x) => x && x.scrollHeight > x.clientHeight + 4), was = el?.scrollTop; el?.scrollBy(0, innerHeight * 0.75); return !!el && el.scrollTop > was + 2; }); n++) {

                    await tab.waitForTimeout(120);
                    if(process.env.WHOLE)
                        await tab.screenshot({path: file.replace(".png", `-${n}.png`)});
                    (await tab.evaluate(thumb)).forEach((x) => found.add(x));

                }
                console.log(`${name} ${s}${found.size ? "\n    " + [...found].join("\n    ") : ": nothing to say"}${errors.length ? "\n    " + errors : ""}`);
                await own.close();

            }));

    },

    // no test: the board as a visitor sees it, with files opened lately, a lead pointed at (POINT=), and a walk halfway
    async visitor() {

        const cases = [["match/123", "Hidden King won 34 to 29, 31:12", 12], ["player/1", "anemone_main, Eternus 4", 180], ["player/2", "Anem, Mystic 2", 1500]].map(([path, title, m]) => ({path, title, t: Date.now() - m * 60000}));
        await Promise.all([[1440, 900], [390, 844]].flatMap((size) => ["&nogl", ""].map(async (more) => {

            const {tab, own} = await visit("#/heroes", {size, more, pictures: true}), name = `${size[0]}-${more ? "still" : "room"}`;
            await tab.evaluate((list) => localStorage.setItem("dl-recent-cases", JSON.stringify(list)), cases);
            await tab.evaluate(() => (location.hash = "#/"));
            await tab.mouse.move(700, 20);
            if(!more)
                await room(tab).then(() => place(tab, "board"));
            await tab.waitForTimeout(900);
            await tab.screenshot({path: path.join(shots, `visitor-${name}.png`)});
            const box = await tab.locator(`[data-clue="${process.env.POINT || "players"}"]`).boundingBox();
            await tab.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
            await tab.waitForTimeout(900);
            await rest(tab, 0);
            await tab.screenshot({path: path.join(shots, `visitor-pointed-${name}.png`)});
            await own.close();
            // the walk stands still once the board has moved by so much of the window
            for(const far of more ? [] : (process.env.MOVED || "0.12,0.4").split(",").map(Number)) {

                const {tab, own} = await visit("#/", {size, pictures: true});
                await room(tab).then(() => place(tab, "board"));
                await rest(tab, 0);
                await tab.evaluate((far) => (seen.until = () => {

                    const board = document.querySelector(".clues-board"), r = board.getBoundingClientRect();
                    return board.matches(".unseen") || (board.matches(".laid") && Math.abs(r.x + r.width / 2 - innerWidth / 2) + Math.abs(r.y + r.height / 2 - innerHeight / 2) > innerWidth * far);

                }), far);
                await tab.click(`[data-clue="${process.env.POINT || "players"}"]`);
                await tab.waitForTimeout(2000);
                await tab.screenshot({path: path.join(shots, `visitor-walk-${far}-${name}.png`)});
                await own.close();

            }

        })));

    },

    // no test: the cabinet as a visitor sees it, at every step of a search. SIZES=, STEPS=type,half,twelve,one,none,failed,id,six
    async search() {

        const steps = (process.env.STEPS || "type,half,twelve,one,none,failed,id,six").split(",");
        await Promise.all((process.env.SIZES || "1440x900,390x844").split(",").map(async (s) => {

            const size = s.split("x").map(Number), {tab, own} = await visit("#/", {size, hasTouch: size[0] < 600});
            expect(await room(tab), `${s}: no room`);
            const take = (name) => tab.screenshot({path: path.join(shots, `cabinet-${name}-${size[0]}.png`)});
            await tab.evaluate(() => (location.hash = "#/players"));
            await place(tab, "cabinet");
            await tab.mouse.move(5, size[1] - 5);
            for(const step of steps) {

                if(step === "type") {

                    await tab.focus("#cab-name");
                    await tab.keyboard.type("anem");
                    await rest(tab, 0);
                    await take(step);
                    continue;

                }
                const text = {half: "anem", twelve: "anem", one: "vesper", none: "Nobody At All", failed: "down", id: "76561198000000000", six: "six"}[step];
                if(step === "half") {

                    // the drawer on its way, in a visit of its own: it stops there
                    const {tab: other, own: theirs} = await visit("#/players", {size});
                    await room(other);
                    await other.fill("#cab-name", text);
                    await other.waitForTimeout(700);
                    await rest(other, 0);
                    // (AFTER=: pictures after Enter; without it, once names can be read)
                    await other.evaluate((n) => (seen.until = () => (n ? !!document.querySelector(".cab-card.up") && (seen.after = (seen.after || 0) + 1) > n : document.querySelectorAll(".cab-tab.laid").length > 3)), Number(process.env.AFTER || 0));
                    await other.keyboard.press("Enter");
                    await other.waitForFunction(() => seen.stop, null, {timeout: 20000}).catch(() => {});
                    await other.waitForTimeout(300);
                    await other.screenshot({path: path.join(shots, `cabinet-${step}-${size[0]}.png`)});
                    await theirs.close();
                    continue;

                }
                await tab.evaluate((h) => (location.hash = h), "#/players/" + encodeURIComponent(text));
                await place(tab, step === "failed" ? "cabinet" : "drawer");
                await tab.waitForTimeout(600);
                await rest(tab, 0);
                await take(step);

            }
            await own.close();

        }));

    },

    // the owner's own example: the blacked-out person, the walk to the cabinet, the name on the drawer, the folders
    async cabinet() {

        const drawer = (tab, status) => tab.waitForFunction((s) => document.body.dataset.drawer === s, status, {timeout: 15000}).then(() => true, () => false);
        const laid = (tab, n) => tab.waitForFunction((n) => document.querySelectorAll(".cab-tab.laid").length === n, n, {timeout: 15000}).then(() => true, () => false);
        const focus = (tab) => tab.evaluate(() => document.activeElement.id || document.activeElement.dataset.id || document.activeElement.className);
        const until = (tab, f, arg) => tab.waitForFunction(f, arg, {timeout: 15000}).then(() => true, () => false);

        // by keyboard alone, from the board to a player's file and back again
        const keyboard = async () => {

            const {tab, own, errors} = await visit("#/", {size: [1000, 625]}), press = (key) => tab.keyboard.press(key);
            expect(await room(tab), "keyboard: no room");
            for(let n = 0; n < 9 && await tab.evaluate(() => document.activeElement?.dataset?.clue) !== "players"; n++)
                await press("Tab");
            await press("Enter");
            await tab.waitForFunction(() => location.hash === "#/players");
            expect(await until(tab, () => document.activeElement.id === "cab-name"), "keyboard: the card isn't ready to be typed on");
            // on the way there already, and Enter before anything was asked
            const from = searched.length;
            await tab.keyboard.type("anem");
            await tab.evaluate(() => (seen.at = {}));
            await press("Enter");
            expect(await laid(tab, 12), "keyboard: no twelve folders");
            expect(await until(tab, () => document.activeElement.dataset.id === "1000"), `keyboard: not on the first folder but on ${await focus(tab)}`);
            await place(tab, "drawer");
            const t = await tab.evaluate(() => ({asked: performance.getEntriesByType("resource").filter((r) => /steam-search/.test(r.name)).map((r) => r.startTime), there: seen.at.drawer}));
            expect(t.asked.length === 1 && t.asked[0] < t.there, `the search isn't asked while the camera moves: ${JSON.stringify(t)}`);
            await press("ArrowDown");
            await press("ArrowDown");
            expect(await focus(tab) === "1002", "keyboard: the arrows don't go through the folders");
            await press("End");
            expect(await focus(tab) === "1011", "keyboard: End isn't the last folder");
            await press("Home");
            await press("ArrowUp");
            expect(await focus(tab) === "cab-name", "keyboard: no way from the folders to the card");
            await press("ArrowDown");
            await press("ArrowDown");
            await press("Enter");
            expect(await until(tab, () => location.hash === "#/player/1001") && await place(tab, "desk"), "keyboard: Enter doesn't open the player");
            expect(await tab.evaluate(() => document.querySelector(".cabinet").hidden), "the cabinet's papers lie over a player's file");
            await tab.goBack();
            expect(await laid(tab, 12) && await until(tab, () => document.activeElement.dataset.id === "1001"), `keyboard: back at the drawer it is on ${await focus(tab)}, not on the folder that was open`);
            expect(searched.length - from === 1, `one name was asked for ${searched.length - from} times`);
            // (an Escape on the way there would only end the walk)
            await place(tab, "drawer");
            await press("Escape");
            expect(await place(tab, "cabinet") && await tab.evaluate(() => location.hash) === "#/players" && await until(tab, () => document.activeElement.id === "cab-name"), "keyboard: Escape doesn't shut the drawer");
            await press("Escape");
            await press("Escape");
            expect(await place(tab, "board"), "keyboard: no way back to the board");
            const still = await rest(tab, 500);
            expect(!still.draws && !still.turns, "after a search the room doesn't come to rest");
            expect(!errors.length, `keyboard: ${errors}`);
            await own.close();

        };

        // each other answer says so
        const answers = async () => {

            // the numbers of the hour come in while someone types on the paper: it is typed anew around the name
            now.late = true;
            const {tab, own, errors} = await visit("#/players", {size: [1000, 625]}), text = (css) => tab.locator(css).innerText();
            await tab.fill("#pl-name", "half typ");
            await tab.evaluate(() => (seen.field = document.querySelector("#pl-name")));
            now.late = false;
            await tab.waitForFunction(() => !seen.field.isConnected, null, {timeout: 10000}).catch(() => {});
            expect(await tab.evaluate(() => (document.querySelector("#pl-name") || document.querySelector("#cab-name")).value) === "half typ", "a name typed before the hour's numbers came is lost");
            expect(await room(tab) && await until(tab, () => document.querySelector(".cab-card.laid") && !document.querySelector("#pl-name")), "the cabinet doesn't take over from the paper");
            expect(await tab.inputValue("#cab-name") === "half typ", "what was typed on the paper is lost");
            const search = async (name) => {

                await tab.fill("#cab-name", name);
                await tab.press("#cab-name", "Enter");

            };
            await search("Nobody At All");
            expect(await drawer(tab, "none") && await until(tab, () => document.querySelector(".cab-slip.laid")), "nobody found: no card");
            expect(/Nobody on Steam goes by .Nobody At All/.test(await text(".cab-slip")) && await laid(tab, 0), "nobody found: it doesn't say so");
            let from = searched.length;
            await search("https://steamcommunity.com/profiles/76561198000000000");
            expect(await laid(tab, 1) && /Account 39734272\s+Steam id/.test(await text(".cab-tab")) && searched.length === from, "a Steam id: not one folder by its number, or a search was made");
            expect(await tab.evaluate(() => !document.querySelector(".cab-slip.laid")), "the card for nobody stays beside a folder");
            await search("down");
            expect(await drawer(tab, "failed") && await place(tab, "cabinet"), "a failed search: the drawer isn't shut");
            expect(/didn't answer/.test(await text(".cab-note")) && await tab.locator(".cab-again").isVisible() && await laid(tab, 0), "a failed search doesn't say so");
            await tab.waitForTimeout(600);
            let still = await rest(tab, 500);
            expect(!still.draws && !still.turns, "a stuck drawer keeps the room awake");
            from = searched.length;
            PEOPLE.down = ["it works again"];
            await tab.click(".cab-again");
            expect(await laid(tab, 1) && searched.length === from + 1, "Try again doesn't ask again");
            delete PEOPLE.down;
            // left while it still searches: the late answer stays where it is
            now.search = 1500;
            await search("vesper");
            await tab.waitForTimeout(300);
            await tab.evaluate(() => (location.hash = "#/"));
            await place(tab, "board");
            await tab.waitForTimeout(2000);
            expect(await tab.evaluate(() => document.body.dataset.at) === "board" && await laid(tab, 0), "a late answer pulls the camera back to the cabinet");
            now.search = 150;
            expect(!errors.length, `answers: ${errors}`);
            await own.close();

            // an answer that never comes, told after eight seconds
            now.search = 25000;
            const slow = await visit("#/players/six", {size: [1000, 625]});
            await room(slow.tab);
            const asked = Date.now();
            const told = await drawer(slow.tab, "failed");
            expect(told && Date.now() - asked < 11000, `a search without an answer: ${told ? "given up" : "still waiting"} after ${((Date.now() - asked) / 1000).toFixed(0)} s`);
            now.search = 150;
            await slow.own.close();

        };

        // the names lie on their tabs: with the ink taken off there is only bright paper right there, and something
        // darker a little to any side. At rest and on the way
        const onTabs = (tab, png, low = 0.9) => tab.evaluate(async ([data, low]) => {

            const picture = await createImageBitmap(await (await fetch("data:image/png;base64," + data)).blob());
            const c = new OffscreenCanvas(picture.width, picture.height).getContext("2d");
            c.drawImage(picture, 0, 0);
            const all = c.getImageData(0, 0, picture.width, picture.height), k = picture.width / innerWidth;
            return [...document.querySelectorAll(".cab-tab.laid, .cab-card.laid:not(.up)")].map((el) => {

                const m = new DOMMatrix(getComputedStyle(el).transform), w = el.offsetWidth, h = el.offsetHeight;
                const lights = (du, dv) => {

                    const got = [];
                    for(let u = 0.08; u < 0.95; u += 0.06)
                        for(let v = 0.12; v < low; v += 0.04) {

                            const p = m.transformPoint(new DOMPoint((u + du) * w, (v + dv) * h));
                            got.push(all.data[(Math.round(p.y / p.w * k) * all.width + Math.round(p.x / p.w * k)) * 4] || 0);

                        }
                    return got.sort((a, b) => a - b);

                };
                const here = lights(0, 0), paper = here[here.length >> 1] * (el.matches(".cab-tab") ? 0.82 : 0.75), bright = (got) => got.filter((x) => x > paper).length / got.length;
                const on = bright(here), off = [[0.1, 0], [-0.1, 0], [0, 0.2], [0, -0.2]].filter(([a, b]) => bright(lights(a, b)) > on - 0.02).join(" ");
                return {name: el.textContent.trim().slice(0, 12), off: on < 0.95 ? `${(on * 100).toFixed(0)}% on it` : off, box: el.getBoundingClientRect().toJSON(), tab: el.matches(".cab-tab")};

            });

        }, [png, low]);
        const NOINK = ".cabinet { opacity: 0 !important } .office::before, .office::after { display: none }";
        const tabs = async (size) => {

            const name = size.join("x"), {tab, own, errors} = await visit("#/players/anem", {size, reducedMotion: "reduce"});
            expect(await room(tab) && await laid(tab, 12), `${name}: no twelve folders`);
            await rest(tab, 0);
            const style = await tab.addStyleTag({content: NOINK}), t = await onTabs(tab, (await tab.screenshot()).toString("base64"));
            expect(t.length === 12 && t.every((x) => x.tab && !x.off), `${name}: names beside their tabs: ${t.filter((x) => x.off).map((x) => `${x.name} ${x.off}`)}`);
            // the card is over them or beside them, never on one
            const up = await tab.locator(".cab-card.up").boundingBox();
            expect(t.every(({box}) => box.x >= 0 && box.right <= size[0] && box.y >= 0 && box.bottom <= size[1] && (box.y >= up.y + up.height - 1 || box.x >= up.x + up.width - 1)), `${name}: tabs outside the window or under the card`);
            // letters as high as they are on the screen
            const letters = (css) => tab.evaluate((css) => Math.min(...[...document.querySelectorAll(css)].map((el) => {

                const on = el.closest(".cab-tab");
                return parseFloat(getComputedStyle(el).fontSize) * on.getBoundingClientRect().height / on.offsetHeight;

            })), css);
            const [names, small] = [await letters(".cab-tab b:not(.long)"), await letters(".cab-tab small")];
            console.log(`${name}: names of ${names.toFixed(1)} px and more, the smallest line ${small.toFixed(1)}`);
            expect(size[1] < 500 || (names >= 16 && small >= 11.5), `${name}: names of ${names.toFixed(1)} px, the smallest line ${small.toFixed(1)}`);
            const low = Math.min(...t.map((x) => x.box.height)), narrow = Math.min(...t.map((x) => x.box.width));
            console.log(`${name}: the smallest tab is ${narrow.toFixed(0)} x ${low.toFixed(0)} px`);
            expect(low >= (size[1] < 500 ? 24 : 34) && narrow >= (size[1] < 500 ? 90 : 130), `${name}: tabs of ${narrow.toFixed(0)} x ${low.toFixed(0)} px`);
            const cut = await tab.evaluate(() => [...document.querySelectorAll(".cab-tab b")].filter((b) => b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 6).map((b) => b.textContent));
            expect(!cut.length, `${name}: names cut off: ${cut}`);
            // the drawer shut: what is typed lies on its card
            await style.evaluate((el) => el.remove());
            await tab.evaluate(() => (location.hash = "#/players"));
            await place(tab, "cabinet");
            await rest(tab, 0);
            await tab.addStyleTag({content: NOINK});
            const [card, more] = await onTabs(tab, (await tab.screenshot()).toString("base64"));
            expect(card && !card.off && !more && card.box.x >= 0 && card.box.right <= size[0] && card.box.bottom <= size[1], `${name}: the name isn't on the drawer's card: ${JSON.stringify(card)}`);
            expect(!errors.length, `${name}: ${errors}`);
            await own.close();

        };
        const underway = async () => {

            const {tab, own} = await visit("#/players", {size: [1440, 900]});
            await room(tab);
            await tab.fill("#cab-name", "anem");
            await tab.waitForTimeout(700);
            await rest(tab, 0);
            await tab.evaluate(() => (seen.until = () => document.querySelectorAll(".cab-tab.laid").length > 3));
            await tab.keyboard.press("Enter");
            expect(await until(tab, () => seen.stop), "the drawer never opens");
            await tab.addStyleTag({content: NOINK});
            // (the next folder may still cover a tab's lower line, so only its upper half is looked at, and not what is under it)
            const at = (await onTabs(tab, (await tab.screenshot()).toString("base64"), 0.55)).filter((x) => x.tab).map((x) => ({...x, off: x.off.replace(/ ?0,0\.2$/, "")}));
            console.log(`on the way: ${at.length} names out`);
            expect(at.length > 3 && at.length < 12 && at.every((x) => !x.off), `on the way: ${at.length} names, beside their tabs: ${at.filter((x) => x.off).map((x) => `${x.name} ${x.off}`)}`);
            await own.close();

        };

        // by mouse and finger; a folder under the pointer comes up and goes down again; the room lost in the middle of it
        const hands = async () => {

            const {tab, own, errors} = await visit("#/players", {size: [1440, 900]});
            await room(tab);
            await tab.fill("#cab-name", "anem");
            const pull = await tab.locator(".cab-pull").boundingBox();
            await tab.mouse.click(pull.x + pull.width / 2, pull.y + pull.height / 2);
            expect(await laid(tab, 12) && await place(tab, "drawer"), "the drawer's handle doesn't open it");
            await rest(tab, 0);
            const third = tab.locator(".cab-tab").nth(3), y = async () => (await third.boundingBox()).y, before = await y();
            await third.hover();
            await tab.waitForTimeout(600);
            let still = await rest(tab, 500);
            const up = await y();
            expect(up < before - 5 && !still.draws && !still.turns, `the folder under the pointer doesn't come up, or stays awake: ${before} -> ${up}, ${JSON.stringify(still)}`);
            await tab.mouse.move(3, 890);
            await tab.waitForTimeout(600);
            await rest(tab, 0);
            expect(Math.abs(await y() - before) < 1, "a folder let go stays up");
            // another window of the same shape: the names go with their tabs
            const wide = (await third.boundingBox()).width;
            await tab.setViewportSize({width: 1200, height: 750});
            await tab.waitForTimeout(500);
            await rest(tab, 0);
            expect(Math.abs((await third.boundingBox()).width / wide - 1200 / 1440) < 0.02, "another window size: the names stay where they were");
            // another name is asked for right where the first one stands now
            await tab.fill(".cab-card.up input", "six");
            await tab.click(".up .cab-enter");
            expect(await laid(tab, 6) && await tab.locator(".cab-note").innerText() === "6 players", "another name, typed over the open drawer, isn't answered");
            await rest(tab, 0);
            await third.click();
            expect(await until(tab, () => location.hash === "#/player/1003"), "a click doesn't open a folder");
            await tab.goBack();
            await laid(tab, 6);
            await tab.evaluate(() => document.querySelector("#office canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
            expect(await room(tab, "gone") && await paper(tab, ".pl-doc .folder") && await tab.evaluate(() => !document.querySelector(".cabinet")), "without the room the paper doesn't show the players again");
            expect(!errors.length, `hands: ${errors}`);
            await own.close();
            const phone = await visit("#/players", {size: [390, 844], hasTouch: true});
            await room(phone.tab);
            await phone.tab.fill("#cab-name", "three");
            const go = await phone.tab.locator(".cab-enter").boundingBox();
            await phone.tab.touchscreen.tap(go.x + go.width / 2, go.y + go.height / 2);
            expect(await laid(phone.tab, 3), "a finger on the card's arrow doesn't open the drawer");
            await rest(phone.tab, 0);
            const box = await phone.tab.locator(".cab-tab").nth(1).boundingBox();
            await phone.tab.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
            expect(await until(phone.tab, () => location.hash === "#/player/1001"), "a finger doesn't open a folder");
            await phone.own.close();

        };

        // SOME=keyboard,answers,hands,tabs,underway takes fewer
        const all = {keyboard, answers, hands, underway, async tabs() {

            for(const some of [[[1440, 900], [390, 844]], [[768, 1024], [1024, 700]], [[844, 390], [1920, 1080]]])
                await Promise.all(some.map(tabs));

        }};
        for(const [name, f] of Object.entries(all))
            if(!process.env.SOME || process.env.SOME.split(",").includes(name))
                await f();

    },

    // no test: the line-up as a visitor sees it, each step a visit of its own that may stop halfway. SIZES=, STEPS=
    async wall() {

        now.pictures = !process.env.FILES;
        await inTurns(2, (process.env.SIZES || "1440x900,390x844").split(",").flatMap((s) => (process.env.STEPS || "rest,sort,call,step,back,list").split(",").map((step) => async () => {

            const size = s.split("x").map(Number), {tab, own, errors} = await visit(step === "back" ? "#/heroes" : "#/heroes?rank=high", {size, pictures: true});
            await patient(tab);
            expect(await room(tab) && await tab.waitForSelector(".ls-tag.laid", {timeout: 15000}).then(() => true, () => false), `${s} ${step}: nobody in the line`);
            await tab.waitForTimeout(700);
            await rest(tab, 0);
            const halt = (f, arg) => tab.evaluate(([f, arg]) => (seen.until = () => new Function("arg", `return ${f}`)(arg)), [f, arg]);
            const pick = () => tab.evaluate(() => [...document.querySelectorAll(".ls-line .seen a")].at(2).click());
            if(step === "sort") {

                await halt("document.querySelector(\".ls\").matches(\".sorting\") && performance.now() - seen.asked > 480");
                await tab.evaluate(() => (seen.asked = performance.now(), document.querySelector('[data-rank="low"]').click()));

            }
            if(step === "call")
                await tab.fill(".ls-find input", "vi");
            if(step === "step") {

                await halt('document.body.dataset.at !== "lineup" && performance.now() - seen.asked > 330');
                await tab.evaluate(() => (seen.asked = performance.now()));
                await pick();

            }
            if(step === "back") {

                await pick();
                await tab.waitForTimeout(1500);
                await rest(tab, 0);
                await tab.click(".desk-back");
                await tab.waitForTimeout(1500);

            }
            if(step === "list")
                await tab.click(".ls-list");
            await tab.waitForTimeout(1500);
            if(!["sort", "step"].includes(step))
                await rest(tab, 0);
            await tab.screenshot({path: path.join(shots, `wall-${step}-${size[0]}.png`)});
            expect(!errors.length, `${s} ${step}: ${errors}`);
            await own.close();

        })));

    },

    // no test: pictures of the folder on its way, each from a walk of its own that stops there. SIZES=, AT= (per cent of the way to the
    // desk, "-" before it: on the way back), HASH=: another file, which comes from under the arm. FILES= gives the heroes their real names
    async reel() {

        now.pictures = !process.env.FILES;
        await inTurns(2, (process.env.SIZES || "1440x900,390x844").split(",").flatMap((s) => (process.env.STEPS || "walk,rest,point,thread,carry,file,back,top").split(",").map((step) => async () => {

            const size = s.split("x").map(Number), {tab, own, errors} = await visit(step === "walk" ? "#/" : "#/matches" + (step === "top" ? "?feed=top" : ""), {size, pictures: true});
            await patient(tab);
            expect(await room(tab) && (step === "walk" || await tab.waitForSelector(".rl-match", {timeout: 15000}).then(() => true, () => false)), `${s} ${step}: no film`);
            await tab.waitForTimeout(700);
            await rest(tab, 0);
            const halt = (f) => tab.evaluate((f) => (seen.asked = performance.now(), seen.until = new Function(`return ${f}`)), f);
            const pick = () => tab.evaluate(() => document.querySelectorAll(".rl-match")[1].click());
            if(step === "walk") {

                await halt(`document.querySelector(".rl-film.laid") && window.told > ${process.env.FROM || 0}`);
                await tab.evaluate(() => {

                    const hear = window.room.hear;
                    window.told = 0;
                    window.room.hear = (l) => (hear(l), JSON.parse(l).is === "film" && JSON.parse(l).at?.length && window.told++);
                    location.hash = "#/matches";

                });

            }
            if(step === "point")
                await tab.hover(".rl-film li:nth-child(2) a");
            if(step === "thread" || step === "carry") {

                await halt(step === "thread" ? "performance.now() - seen.asked > 280" : 'document.querySelector(".folder-sheet.laid")');
                await pick();

            }
            if(step === "file" || step === "back") {

                await pick();
                await tab.waitForTimeout(2500);
                await rest(tab, 0);

            }
            if(step === "back") {

                await tab.click(".desk-back");
                await tab.waitForTimeout(1500);

            }
            await tab.waitForTimeout(1800);
            if(!["walk", "thread", "carry"].includes(step))
                await rest(tab, 0);
            await tab.screenshot({path: path.join(shots, `reel-${step}-${size[0]}.png`)});
            expect(!errors.length, `${s} ${step}: ${errors}`);
            await own.close();

        })));

    },
    async rack() {

        now.pictures = !process.env.FILES;
        await inTurns(2, (process.env.SIZES || "1440x900,390x844").split(",").flatMap((s) => (process.env.STEPS || "walk,rest,low,type,point,call,far,pick,carry,file,back").split(",").map((step) => async () => {

            const size = s.split("x").map(Number), {tab, own, errors} = await visit({walk: "#/", low: "#/items?tier=1", type: "#/items?slot=weapon", list: "#/items?view=list"}[step] || "#/items", {size, pictures: true, more: process.env.NOGL ? "&nogl" : ""});
            await patient(tab);
            expect((process.env.NOGL || await room(tab)) && (["walk", "list"].includes(step) || await tab.waitForSelector(".sf-row li", {timeout: 15000}).then(() => true, () => false)), `${s} ${step}: no shelf`);
            await tab.waitForTimeout(700);
            const still = () => process.env.NOGL ? tab.waitForTimeout(500) : rest(tab, 0);
            await still();
            const halt = (f) => tab.evaluate((f) => (seen.asked = performance.now(), seen.until = new Function(`return ${f}`)), f);
            const pick = () => tab.evaluate(() => document.querySelectorAll(".sf-row a")[2].click());
            if(step === "walk") {

                await halt(`document.querySelector(".sf-rack.laid") && window.told > ${process.env.FROM || 0}`);
                await tab.evaluate(() => {

                    const hear = window.room.hear;
                    window.told = 0;
                    window.room.hear = (l) => (hear(l), JSON.parse(l).is === "rack" && JSON.parse(l).at?.length && window.told++);
                    location.hash = "#/items";

                });

            }
            if(step === "point")
                await tab.hover(".sf-row li:nth-child(3) a");
            if(step === "call" || step === "far")
                await tab.fill(".sf input", step === "call" ? "sp" : "metal sk");
            if(step === "pick" || step === "carry") {

                await halt(step === "pick" ? "performance.now() - seen.asked > 260" : 'document.querySelector(".folder-sheet.laid")');
                await pick();

            }
            if(step === "file" || step === "back") {

                await pick();
                await tab.waitForTimeout(2500);
                await still();

            }
            if(step === "back") {

                await (process.env.NOGL ? tab.goBack() : tab.click(".desk-back"));
                await tab.waitForTimeout(1500);

            }
            await tab.waitForTimeout(1800);
            if(!["walk", "pick", "carry"].includes(step))
                await still();
            await tab.screenshot({path: path.join(shots, `rack-${step}-${size[0]}.png`)});
            expect(!errors.length, `${s} ${step}: ${errors}`);
            await own.close();

        })));

    },
    async posters() {

        now.pictures = !process.env.FILES;
        const region = process.env.REGION || "Europe";
        await inTurns(2, (process.env.SIZES || "1440x900,390x844").split(",").flatMap((s) => (process.env.STEPS || "walk,rest,down,region,call,pick,carry,file,back").split(",").map((step) => async () => {

            const size = s.split("x").map(Number), {tab, own, errors} = await visit(step === "walk" ? "#/" : `#/leaderboard?region=${region}`, {size, pictures: true, more: process.env.NOGL ? "&nogl" : ""});
            await patient(tab);
            expect((process.env.NOGL || await room(tab)) && (step === "walk" || await tab.waitForSelector(".ld-list li", {timeout: 15000}).then(() => true, () => false)), `${s} ${step}: no ladder`);
            await tab.waitForTimeout(700);
            const still = () => process.env.NOGL ? tab.waitForTimeout(500) : rest(tab, 0);
            await still();
            const halt = (f) => tab.evaluate((f) => (seen.asked = performance.now(), seen.until = new Function(`return ${f}`)), f);
            const pick = () => tab.evaluate(() => [...document.querySelectorAll(".ld-top a, .ld-list a")].find((a) => /player\/\d/.test(a.href)).click());
            if(step === "walk") {

                await halt(`document.querySelector(".ld-wall.laid") && window.told > ${process.env.FROM || 0}`);
                await tab.evaluate((region) => {

                    const hear = window.room.hear;
                    window.told = 0;
                    window.room.hear = (l) => (hear(l), JSON.parse(l).is === "wall" && JSON.parse(l).at?.length && window.told++);
                    location.hash = `#/leaderboard?region=${region}`;

                }, region);

            }
            if(["down", "region"].includes(step))
                await tab.evaluate(() => [...document.querySelectorAll(".ld-wall, .ld-list")].forEach((el) => (el.scrollTop = 40 * 54)));
            if(step === "region")
                await tab.click('.ld [data-region="Asia"]');
            if(step === "call")
                await tab.fill(".ld input", process.env.NAME || "a");
            if(step === "pick" || step === "carry") {

                await halt(step === "pick" ? "performance.now() - seen.asked > 260" : 'document.querySelector(".folder-sheet.laid")');
                await pick();

            }
            if(step === "file" || step === "back") {

                await pick();
                await tab.waitForTimeout(2500);
                await still();

            }
            if(step === "back") {

                await (process.env.NOGL ? tab.goBack() : tab.click(".desk-back"));
                await tab.waitForTimeout(1500);

            }
            await tab.waitForTimeout(1800);
            if(!["walk", "pick", "carry"].includes(step))
                await still();
            await tab.screenshot({path: path.join(shots, `posters-${step}-${size[0]}.png`)});
            expect(!errors.length, `${s} ${step}: ${errors}`);
            await own.close();

        })));

    },
    dispatch: () => sheets("report", "#/pro", ".rp-page", ".rp-row li", '.rp-row li:nth-child(3) a'),
    typing: () => sheets("notes", "#/patches", ".nt-sheet", ".nt-top", '.nt-list li:nth-child(7) a'),
    async plan() {

        now.pictures = !process.env.FILES;
        for(const s of (process.env.SIZES || "1440x900,390x844").split(","))
            for(const step of (process.env.STEPS || "walk,empty,full,held,choose").split(",")) {

                const size = s.split("x").map(Number), {tab, own, errors} = await visit(step === "walk" ? "#/" : "#/board", {size, pictures: true, more: process.env.MORE || ""});
                if(step !== "empty") {

                    await tab.evaluate((p) => localStorage.setItem("dl-board-v1", JSON.stringify(p)), PLAN);
                    await tab.reload();

                }
                await room(tab);
                await tab.waitForTimeout(700);
                await rest(tab, 0);
                if(step === "walk") {

                    // (whoever goes there has pointed at the lead)
                    await tab.dispatchEvent('[data-clue="board"]', "pointerover");
                    await tab.waitForTimeout(400);
                    await tab.evaluate((from) => {

                        const hear = window.room.hear;
                        window.told = 0;
                        window.room.hear = (l) => (hear(l), JSON.parse(l).is === "map" && JSON.parse(l).at?.length && window.told++);
                        seen.until = () => document.querySelector(".tb-map.laid") && window.told > from;
                        location.hash = "#/board";

                    }, Number(process.env.FROM || 0));
                    await tab.waitForTimeout(2500);

                }
                if(step === "held") {

                    const b = await tab.locator(".tb-hero").nth(1).boundingBox(), m = await tab.locator(".tb-map").boundingBox();
                    await tab.mouse.move(b.x + b.width / 2, b.y + 30);
                    await tab.mouse.down();
                    await tab.mouse.move(m.x + m.width * 0.9, m.y + m.height * 0.45, {steps: 6});

                }
                if(step === "choose")
                    await tab.locator(".tb-hero").nth(8).click();
                await tab.waitForTimeout(500);
                await tab.screenshot({path: path.join(shots, `plan-${step}-${s}.png`)});
                expect(!errors.length, `${s} ${step}: ${errors}`);
                await own.close();

            }

    },
    // MATCH=<id> with REAL=1: a match from the API; else one of the fake API's
    async moment() {

        now.pictures = !process.env.FILES;
        for(const s of (process.env.SIZES || "1440x900,390x844").split(","))
            for(const t of (process.env.TIMES || "0,455,1798").split(",")) {

                const {tab, own, errors} = await visit(`#/match/${process.env.MATCH || 70000001}?tab=board&t=${t}${process.env.HASH || ""}`, {size: s.split("x").map(Number), pictures: true, more: process.env.MORE || ""});
                await tab.waitForFunction(() => document.querySelector(".mp:not(.none) .mp-hero img"), null, {timeout: 20000}).catch(() => {});
                if(!process.env.MORE)
                    await room(tab);
                await tab.waitForTimeout(900);
                await tab.screenshot({path: path.join(shots, `moment-${t}-${s}.png`)});
                expect(!errors.length, `${s} at ${t}: ${errors}`);
                await own.close();

            }

    },
    async carry() {

        const {HASH: hash = ""} = process.env;
        now.pictures = !process.env.FILES;
        for(const s of (process.env.SIZES || "1440x900").split(","))
            for(const at of (process.env.AT || "10,25,40,55,70,85,-85,-60,-30,-10").split(",").map(Number)) {

                const size = s.split("x").map(Number), {tab, own} = await visit(hash ? "#/heroes" : "#/players/anem", {size, pictures: true});
                await patient(tab);
                await room(tab);
                await tab.waitForTimeout(900);
                await rest(tab, 0);
                const stop = (at) => tab.evaluate((at) => {

                    const hear = window.room.hear;
                    window.room.hear = (line) => (hear(line), JSON.parse(line).is === "case" && (seen.way = JSON.parse(line).way * 100));
                    seen.way = null;
                    seen.until = () => seen.way !== null && (at > 0 ? seen.way >= at : seen.way <= -at);

                }, at);
                const start = () => tab.evaluate((h) => (h ? (location.hash = h) : document.querySelectorAll(".cab-tab")[3].click()), hash);
                if(at < 0) {

                    await start();
                    await tab.waitForTimeout(1500);
                    await rest(tab, 0);

                }
                await stop(at);
                await (at < 0 ? tab.click(".desk-back") : start());
                await tab.waitForFunction(() => seen.stop, null, {timeout: 20000}).catch(() => {});
                await tab.waitForTimeout(250);
                await tab.screenshot({path: path.join(shots, `carry-${hash ? hash.split("/")[1] + "-" : ""}${at < 0 ? "back-" : ""}${Math.abs(at)}-${size[0]}.png`)});
                await own.close();

            }
        now.pictures = false;

    },

    // the heroes in the order of their win rates: names on their plinths, another rank without a request, pictures only for who is
    // in view, and the one picked brings their file to the desk and has it back
    async lineup() {

        const until = (tab, f, arg) => tab.waitForFunction(f, arg, {timeout: 15000}).then(() => true, () => false);
        const there = (tab) => until(tab, () => document.body.dataset.at === "lineup" && document.querySelectorAll(".ls-line .seen").length > 2);
        const line = (tab) => tab.evaluate(() => [...document.querySelectorAll(".ls-line li")].map((li) => {

            const tag = li.querySelector(".ls-tag"), b = tag.getBoundingClientRect();
            return {id: Number(li.dataset.id), name: tag.querySelector("b").textContent, rate: tag.querySelector("strong").textContent, seen: li.classList.contains("seen"), laid: tag.classList.contains("laid"), x: b.x, y: b.y, w: b.width, h: b.height, img: !!li.querySelector("img")};

        }));
        const pictured = async (hash, options) => {

            now.pictures = true;
            const v = await visit(hash, {...options, pictures: true});
            expect(await room(v.tab) && await there(v.tab), `${hash}: nobody in the line`);
            now.pictures = false;
            await rest(v.tab, 0);
            return v;

        };
        const api = (asked) => asked().filter((n) => /^\/(raw|api)\//.test(n));

        // with the page off, over every label is the joint under its own plinth's cap: darker than the stone it stands on
        const onStone = async (tab) => {

            const style = await tab.addStyleTag({content: ".ls { opacity: 0 !important } .office::before, .office::after { display: none }"});
            await tab.waitForTimeout(250);
            const png = (await tab.screenshot()).toString("base64");
            await style.evaluate((el) => el.remove());
            return tab.evaluate(async (data) => {

                const picture = await createImageBitmap(await (await fetch("data:image/png;base64," + data)).blob());
                const c = new OffscreenCanvas(picture.width, picture.height).getContext("2d");
                c.drawImage(picture, 0, 0);
                const all = c.getImageData(0, 0, picture.width, picture.height), light = (x, y) => all.data[(Math.round(y) * all.width + Math.round(x)) * 4], off = [];
                for(const el of document.querySelectorAll(".ls-tag.laid")) {

                    const b = el.getBoundingClientRect();
                    if(b.x < 4 || b.right > innerWidth - 4)
                        continue;
                    for(const u of [0.06, 0.94]) {

                        const x = b.x + u * b.width, joint = [], stone = [];
                        for(let k = 1; k < 12; k++) {

                            joint.push(light(x, b.y - k / 100 * b.height));
                            stone.push(light(x, b.y + k / 100 * b.height));

                        }
                        if(Math.min(...joint) > 0.7 * stone.sort((p, q) => p - q)[5])
                            off.push(`${el.textContent}: ${Math.min(...joint)} over it, ${stone[5]} on it`);

                    }

                }
                return off;

            }, png);

        };

        const order = async (size) => {

            const name = size.join("x"), {tab, own, errors, faces, asked} = await pictured("#/heroes", {size, hasTouch: size[0] < 600}), w = size[0];
            const all = await line(tab), seen = all.filter((h) => h.seen), few = w / size[1] < 1 ? 3 : 6;
            expect(all.length === 30 && seen.length >= few && seen.length < 20 && seen.every((h, i) => h === all[i]), `${name}: ${seen.length} of ${all.length} in view, or not from the first on`);
            expect(seen.filter((h) => h.laid).every((h, i) => !i || (h.x > seen[i - 1].x && h.y >= seen[i - 1].y - 1)), `${name}: they don't stand by their win rates: ${seen.map((h) => h.rate)}`);
            expect(seen[0].w >= 140 && seen[0].x >= 0, `${name}: a label is ${seen[0].w.toFixed(0)} px wide`);
            const off = await onStone(tab);
            expect(!off.length, `${name}: names beside their plinths: ${off.slice(0, 3)}`);
            const cut = await tab.evaluate(() => [...document.querySelectorAll(".ls-tag b, .ls-tag i")].filter((b) => b.offsetWidth > 384).map((b) => b.textContent));
            expect(!cut.length, `${name}: wider than their plinths: ${cut}`);
            const over = await tab.evaluate(() => [...document.querySelectorAll(".ls :is(h2, .ls-ranks, .ls-find, .ls-back, .ls-balance, .ls-list, .ls-step.on)")].map((el) => [el.className || el.textContent, el.getBoundingClientRect()]).filter(([, b]) => b.x < -1 || b.right > innerWidth + 1 || b.y < -1 || b.bottom > innerHeight + 1).map(([n]) => n));
            expect(!over.length && await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: outside the window: ${over}`);

            // pictures: exactly those in view, each once
            expect(faces.length === seen.length && new Set(faces).size === faces.length, `${name}: ${faces.length} pictures for ${seen.length} in view`);
            expect(await until(tab, () => document.querySelectorAll(".ls-line .seen img.in.laid").length === document.querySelectorAll(".ls-line .seen").length), `${name}: pictures that came aren't shown`);
            let still = await rest(tab, 500);
            expect(!still.draws && !still.turns, `${name}: the line-up keeps the room awake: ${JSON.stringify(still)}`);
            await tab.screenshot({path: path.join(shots, `lineup-${w}.png`)});

            const bare = await look(tab);

            // another rank: nothing is asked for but the new ones' pictures, and only once they stand
            const before = api(asked).length, had = new Set(faces);
            await tab.evaluate(() => {

                const hear = window.room.hear;
                window.room.hear = (l) => {

                    hear(l);
                    const m = JSON.parse(l);
                    if(m.is === "line")
                        Object.assign(seen, {sorted: performance.now(), stands: m.rest});

                };
                seen.stands = false;
                seen.click = performance.now();
                document.querySelector('.ls-ranks [data-rank="low"]').click();

            });
            expect(await until(tab, () => document.body.dataset.lineup === "low") && await tab.evaluate(() => location.hash) === "#/heroes?rank=low", `${name}: the rank doesn't change`);
            expect(await until(tab, () => seen.stands), `${name}: the line doesn't come to rest in its new order`);
            await rest(tab, 0);
            const next = await line(tab), now2 = next.filter((h) => h.seen);
            console.log(`${name}: another rank stands ${((await tab.evaluate(() => seen.sorted - seen.click)) / 1000).toFixed(2)} s after the click (0.6 s of it is the walk; drawn in software), ${faces.length - had.size} pictures more`);
            expect(next.map((h) => h.id).join() !== all.map((h) => h.id).join() && now2.filter((h) => h.laid).every((h, i) => !i || h.y >= now2[i - 1].y - 1), `${name}: another rank, the same order or a wrong one`);
            expect(api(asked).length === before, `${name}: another rank asks for ${api(asked).slice(before)}`);
            expect(faces.length === new Set(faces).size && next.every((h) => h.img === faces.some((f) => f.includes(`/h${h.id}_card`))) && now2.every((h) => h.img), `${name}: after another rank, pictures for the wrong ones`);
            await tab.screenshot({path: path.join(shots, `lineup-low-${w}.png`)});
            expect(await tab.evaluate(() => document.querySelector(".ls-find").getBoundingClientRect().right <= innerWidth), `${name}: a longer title pushes the name field out of the window`);
            expect(await tab.evaluate(() => [...document.querySelectorAll(".ls-ranks a")].every((a) => a.scrollWidth <= a.clientWidth)), `${name}: ranks are written over each other`);
            const beside = await onStone(tab);
            expect(!beside.length, `${name}: after another rank, names beside their plinths: ${beside.slice(0, 3)}`);
            const turnTo = async (rank) => {

                await tab.evaluate(() => (seen.stands = false));
                await tab.click(`.ls-ranks [data-rank="${rank}"]`);
                await until(tab, () => seen.stands);
                await rest(tab, 0);

            };
            // and back: the same picture of the room again (its engine once lost things on the second change)
            await turnTo("all");
            const same = (await look(tab)).light.map((x, i) => Math.abs(x - bare.light[i]));
            expect(Math.max(...same) <= 3, `${name}: back at the first rank the room looks different: ${same}`);
            await turnTo("low");
            // the outline leads to a tier, and the list is a paper
            await tab.click(".ls-balance button:last-child");
            await tab.waitForTimeout(700);
            await rest(tab, 0);
            const first = await tab.evaluate(() => Number(document.querySelector(".ls-balance button:last-child i").dataset.id));
            expect((await line(tab)).find((h) => h.id === first).seen, `${name}: the last tier doesn't come into view`);
            await tab.click(".ls-list");
            expect(await paper(tab, ".pl-doc .line-sheet table") && await tab.evaluate(() => /view=table/.test(location.hash) && document.querySelector(".ls").inert), `${name}: no full list`);
            await tab.goBack();
            expect(await until(tab, () => !document.querySelector(".ls").inert && !document.querySelector(".pl-doc table")) && await tab.evaluate(() => location.hash) === "#/heroes?rank=low", `${name}: no way back from the list`);
            expect(!errors.length, `${name}: ${errors}`);
            await own.close();

        };

        // picked by mouse: they step forward, the file comes to the desk, is read, and goes back; the numbers are asked for at the click
        const pick = async () => {

            const {tab, own, errors, asked} = await pictured("#/heroes?rank=high", {size: [1000, 625]});
            const third = (await line(tab))[2], before = asked().length;
            await tab.evaluate(() => {

                const hear = window.room.hear;
                seen.file = {};
                window.room.hear = (l) => (hear(l), JSON.parse(l).is === "case" && (seen.first ||= [JSON.parse(l), performance.now()]));

            });
            await tab.evaluate(() => (seen.click = performance.now()));
            await tab.mouse.click(third.x + third.w / 2, third.y + third.h / 2);
            expect(await until(tab, () => /^#\/hero\/.+rank=high/.test(location.hash) && seen.file.open), "the one picked doesn't bring their file");
            expect(/Hero/.test(await tab.textContent(".folder-sheet h2")) && (await tab.textContent(".folder-sheet h2")).includes(third.name), "another one's file");
            // (from the moment the page hears of the pick, without the time in which pictures are drawn: that is this machine's doing)
            const t = await tab.evaluate(() => ({read: seen.file.read - seen.click, open: seen.file.open - seen.click, way: seen.first[0].way, asked: performance.getEntriesByType("resource").filter((r) => /v2\/hero\//.test(r.name)).map((r) => r.startTime - seen.turned - seen.busy(seen.turned, r.startTime))}));
            console.log(`picked: the file can be read after ${(t.read / 1000).toFixed(2)} s, lies open after ${(t.open / 1000).toFixed(2)} s`);
            expect(t.way < 0.3 && t.asked.length === 1 && t.asked[0] < 100, `the file doesn't start in their hands, or is asked for late: ${JSON.stringify(t)}`);
            expect(api(asked).length && asked().slice(before).filter((n) => /lineup/.test(n)).length === 0, "the line's numbers are asked for again");
            let still = await rest(tab, 500);
            expect(!still.draws && !still.turns, `an open hero's file keeps the room awake: ${JSON.stringify(still)}`);
            await tab.click(".desk-back");
            expect(await there(tab) && await until(tab, (id) => document.activeElement.dataset.hero === String(id), third.id), "back at the line-up the keyboard isn't on the one whose file it was");
            await tab.waitForTimeout(600);
            await rest(tab, 0);
            const again = (await line(tab))[2];
            expect(again.id === third.id && again.seen && Math.abs(again.x - third.x) < 6 && await tab.evaluate(() => !document.querySelector(".picking, .away")), `they aren't back in the line: ${JSON.stringify([third, again])}`);
            // an address of a hero opened directly, far down the line: Back has them in view
            const last = await tab.evaluate(() => document.querySelector(".ls-line li:last-child a").hash);
            await tab.evaluate((h) => (location.hash = h), last);
            await place(tab, "desk");
            await rest(tab, 0);
            await tab.goBack();
            expect(await there(tab) && await until(tab, () => document.querySelector(".ls-line li:last-child").classList.contains("seen")), "whose file was put away isn't in view");
            expect(!errors.length, `pick: ${errors}`);
            await own.close();

        };

        // by keyboard alone, by a pull and the wheel; a name called; the room lost
        const hands = async () => {

            const {tab, own, errors, faces} = await pictured("#/heroes", {size: [1000, 625]}), focus = () => tab.evaluate(() => Number(document.activeElement.dataset.hero) || document.activeElement.type || document.activeElement.className);
            const all = await line(tab), press = async (key) => (await tab.keyboard.press(key), tab.waitForTimeout(60));
            expect(await focus() === "search", `the keyboard is on ${await focus()}, not on the name`);
            await tab.keyboard.type("hero 17");
            await rest(tab, 0);
            let at = await line(tab), called = at.find((h) => h.name === "Test Hero 17");
            expect(called.seen && await tab.evaluate(() => document.querySelectorAll(".ls-line .called").length) === 1 && /Test Hero 17/.test(await tab.textContent(".ls-find p")), "a name called doesn't bring them into view");
            await press("Escape");
            expect(await tab.evaluate(() => location.hash === "#/heroes" && !document.querySelector(".ls-find input").value), "Escape doesn't clear the name first");
            await press("ArrowDown");
            expect(await focus() === all[0].id, "the arrow down doesn't go to the first");
            await press("ArrowRight");
            await press("ArrowRight");
            expect(await focus() === all[2].id, "the arrows don't go along the line");
            await press("End");
            await tab.waitForTimeout(600);
            await rest(tab, 0);
            at = await line(tab);
            expect(await focus() === all.at(-1).id && at.at(-1).seen && !at[0].seen, "End doesn't bring the last one into view");
            expect(faces.length < all.length, "pictures were asked for of those who only passed by");
            await press("Home");
            await tab.waitForTimeout(600);
            await rest(tab, 0);
            // a pull moves the line and opens nobody's file
            const from = (await line(tab))[3];
            await tab.mouse.move(from.x + 40, from.y + 10);
            await tab.mouse.down();
            for(let i = 1; i < 9; i++)
                await tab.mouse.move(from.x + 40 - i * 25, from.y + 10);
            await tab.waitForTimeout(400);
            await tab.mouse.up();
            await tab.waitForTimeout(300);
            await rest(tab, 0);
            const pulled = (await line(tab))[3];
            expect(Math.abs(from.x - pulled.x - 200) < 12 && await tab.evaluate(() => location.hash) === "#/heroes", `pulled by 200 px, the line went ${(from.x - pulled.x).toFixed(0)}`);
            // (whoever is out of view has no place)
            const sixth = (await line(tab))[6].x;
            await tab.mouse.wheel(0, 300);
            await tab.waitForTimeout(400);
            await rest(tab, 0);
            const wheeled = sixth - (await line(tab))[6].x;
            expect(Math.abs(wheeled - 312) < 20, `the wheel by 300 px moves the line by ${wheeled.toFixed(0)}`);
            await tab.click(".ls-step.prev");
            await tab.waitForTimeout(700);
            await rest(tab, 0);
            expect((await line(tab))[0].seen && await tab.evaluate(() => document.querySelector(".ls-step.prev").disabled), "the step back doesn't lead to the first");
            // another window: the names go with their plinths
            await tab.setViewportSize({width: 1300, height: 700});
            await tab.waitForTimeout(500);
            await rest(tab, 0);
            const off = await onStone(tab);
            expect(!off.length, `another window size: names beside their plinths: ${off.slice(0, 3)}`);
            await tab.focus(".ls-line a");
            await press("Escape");
            expect(await place(tab, "board") && await until(tab, () => document.querySelector(".ls").hidden), "Escape doesn't lead to the board, or names stay there");
            const still = await rest(tab, 500);
            expect(!still.draws && !still.turns, "after the line-up the room doesn't come to rest");
            await tab.evaluate(() => (location.hash = "#/heroes?rank=mid"));
            await there(tab);
            await tab.evaluate(() => document.querySelector("#office canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
            expect(await room(tab, "gone") && await paper(tab, ".pl-doc .line-sheet table") && await tab.evaluate(() => !document.querySelector(".ls")), "without the room the list isn't shown");
            expect(!errors.length, `hands: ${errors}`);
            await own.close();

        };

        // SOME=wide,phone,tall,large,pick,hands takes fewer
        const all = {wide: () => order([1440, 900]), phone: () => order([390, 844]), tall: () => order([768, 1024]), large: () => order([1920, 1080]), pick, hands};
        for(const [name, f] of Object.entries(all))
            if(!process.env.SOME || process.env.SOME.split(",").includes(name))
                await f();

    },

    // a file on the desk: the folder comes out of the drawer, opens right under the page's paper, can be read before it lies there,
    // and Back puts it into its place again
    // The match projector: a page before the room is there, then the room's light right under it; a match picked, typed in, and put back
    async film() {

        const until = (tab, f, arg) => tab.waitForFunction(f, arg, {timeout: 15000}).then(() => true, () => false);
        const there = (tab) => until(tab, () => (document.body.dataset.at === "projector" || document.body.dataset.room !== "ready") && !!document.querySelector(".rl:not(.bent, .away) .rl-match"));
        const film = (tab) => tab.evaluate(() => [...document.querySelectorAll(".rl-film li")].map((li) => {

            const b = li.getBoundingClientRect(), f = document.querySelector(".rl-film").getBoundingClientRect();
            return {id: li.dataset.id, says: li.firstChild.getAttribute("aria-label"), y: b.y, h: b.height, seen: b.bottom > f.top + 2 && b.top < f.bottom - 2, pictures: li.querySelectorAll("img.in").length, asked: li.querySelectorAll("img[src]").length};

        }));
        const api = (asked) => asked().filter((n) => /^\/api\//.test(n));
        const open = async (hash, options = {}) => {

            const v = await visit(hash, options);
            expect(await until(v.tab, () => document.querySelector(".rl-match")), `${hash}: no matches`);
            return v;

        };

        const screen = async (size) => {

            const name = size.join("x"), w = size[0], {tab, own, errors, asked} = await open("#/matches", {size, hasTouch: w < 600});
            // before the room is there: the pros' games from their one file
            const first = asked().filter((n) => /^\/(raw|api)\//.test(n));
            expect(!api(asked).length && first.length === 3 && first.some((n) => /reels/.test(n)), `${name}: the pro games ask for ${first}`);
            expect(await room(tab) && await there(tab), `${name}: no film in the room`);
            await rest(tab, 0);
            const all = await film(tab), seen = all.filter((r) => r.seen), newest = await tab.evaluate(async () => (await (await fetch(new URLSearchParams(location.search).get("data"))).json()).pro.recent.slice(0, 3).map((m) => [String(m.id), m.win === "Team1" ? "Archmother" : "Hidden King"]));
            expect(seen.length >= 3 && seen.length < 9 && newest.every(([id, won], i) => all[i].id === id && all[i].says.startsWith(`${won} won`)), `${name}: ${seen.length} matches in view, or not the newest first: ${all.slice(0, 3).map((r) => r.says)}`);
            // (the fake heroes aren't among our pictures: each asks for the game's own instead)
            expect(seen.every((r) => r.asked === 12) && all.at(-1).asked === (all.at(-1).seen || all.length < 9 ? 12 : 0), `${name}: pictures asked for of matches nobody sees, or not of those in view`);
            const over = await tab.evaluate(() => [...document.querySelectorAll(".rl-head > *, .rl-film")].map((el) => [el.className, el.getBoundingClientRect()]).filter(([, b]) => b.x < -1 || b.right > innerWidth + 1 || b.y < -1 || b.bottom > innerHeight + 1).map(([n]) => n)
                .concat([...document.querySelectorAll(".rl-what, .rl-feeds a")].filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => "cut: " + el.textContent), [...document.querySelectorAll(".rl-head button, .rl-head a, .rl-head input, .rl-head select")].filter((el) => el.offsetHeight < 42).map((el) => `low: ${el.className}`), document.querySelector(".rl-film").scrollWidth > document.querySelector(".rl-film").clientWidth ? ["the film slides sideways"] : []));
            expect(!over.length && await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: ${over}`);

            // the light lies right under the film: bright inside its edges, dark outside
            const style = await tab.addStyleTag({content: ".rl { opacity: 0 !important } .office::before, .office::after { display: none }"});
            await tab.waitForTimeout(250);
            const png = (await tab.screenshot()).toString("base64");
            await style.evaluate((el) => el.remove());
            const lit = await tab.evaluate(async (data) => {

                const picture = await createImageBitmap(await (await fetch("data:image/png;base64," + data)).blob());
                const c = new OffscreenCanvas(picture.width, picture.height).getContext("2d");
                c.drawImage(picture, 0, 0);
                const light = (x, y) => c.getImageData(Math.round(x), Math.round(y), 1, 1).data[1], b = document.querySelector(".rl-film").getBoundingClientRect(), out = [];
                for(const k of [0.2, 0.5, 0.8])
                    for(const [n, inside, outside] of [["left", [b.x + 3, b.y + k * b.height], [b.x - 4, b.y + k * b.height]], ["top", [b.x + k * b.width, b.y + 3], [b.x + k * b.width, b.y - 4]], ["foot", [b.x + k * b.width * 0.9, b.bottom - 3], [b.x + k * b.width * 0.9, b.bottom + 4]]])
                        if(light(...inside) < 170 || light(...outside) > 120)
                            out.push(`${n}: ${light(...inside)} in it, ${light(...outside)} beside it`);
                return out;

            }, png);
            expect(!lit.length, `${name}: the light isn't where the film is: ${lit.slice(0, 3)}`);
            const still = await rest(tab, 500);
            expect(!still.draws && !still.turns, `${name}: the projector keeps the room awake: ${JSON.stringify(still)}`);
            await tab.screenshot({path: path.join(shots, `film-${w}.png`)});
            expect(!errors.length, `${name}: ${errors}`);
            await own.close();

        };

        // picked on the way from the board: asked for as the light closes in, read, and put back where it was
        const pick = async () => {

            const {tab, own, errors, asked} = await visit("#/", {size: [1000, 625]});
            await room(tab);
            await tab.click('[data-clue="matches"]');
            expect(await there(tab), "the board's lead doesn't end at the film");
            await rest(tab, 0);
            const third = (await film(tab))[2];
            await tab.locator(".rl-film li").nth(2).scrollIntoViewIfNeeded();
            const before = (await film(tab))[2];
            await tab.evaluate(() => {

                seen.file = {};
                addEventListener("pointerdown", () => (seen.click = performance.now()), {once: true, capture: true});

            });
            await tab.click(".rl-film li:nth-child(3) .rl-what");
            expect(await until(tab, (id) => location.hash === `#/match/${id}` && seen.file.open, third.id), "the match picked doesn't bring its file");
            expect((await tab.textContent(".folder-sheet h2")).startsWith(third.says.split(" won")[0]), `another match's file: ${await tab.textContent(".folder-sheet h2")}`);
            const t = await tab.evaluate((id) => ({read: seen.file.read - seen.click, open: seen.file.open - seen.click, asked: performance.getEntriesByType("resource").filter((r) => r.name.includes(`/matches/${id}`)).map((r) => r.startTime - seen.click)}), third.id);
            console.log(`picked: asked for after ${t.asked.map((x) => (x / 1000).toFixed(2))} s, can be read after ${(t.read / 1000).toFixed(2)} s, lies open after ${(t.open / 1000).toFixed(2)} s`);
            expect(t.asked.length === 1 && t.asked[0] < 150, `the match is asked for late, or more than once: ${t.asked}`);
            const calls = api(asked).length;
            await tab.click(".desk-back");
            expect(await there(tab) && await until(tab, (id) => document.activeElement.closest("li")?.dataset.id === id, third.id), "back at the film the keyboard isn't on the match whose file it was");
            await rest(tab, 0);
            const again = (await film(tab))[2];
            expect(Math.abs(again.y - before.y) < 3 && api(asked).length === calls && await tab.evaluate(() => !document.querySelector(".rl.picking, .rl.away, .rl.bent") && location.hash === "#/matches"), `the film isn't where it was, or is asked for again: ${JSON.stringify([before.y, again.y])}`);
            await tab.keyboard.press("Escape");
            expect(await place(tab, "board") && await until(tab, () => document.querySelector(".rl").matches(".gone")), "Escape doesn't lead to the board, or the film stays there");
            expect(!errors.length, `pick: ${errors}`);
            await own.close();

        };

        // an id typed in, the keyboard, a hero, the live games
        const hands = async () => {

            const {tab, own, errors, asked} = await open("#/matches", {size: [1200, 750]}), at = () => tab.evaluate(() => document.activeElement.closest("li")?.dataset.id || document.activeElement.type || document.activeElement.tagName);
            await room(tab);
            await there(tab);
            await rest(tab, 0);
            const all = await film(tab), press = async (key) => (await tab.keyboard.press(key), tab.waitForTimeout(60));
            expect(await at() === "H2", `the keyboard is on ${await at()}, not on the title`);
            await press("ArrowDown");
            await press("ArrowDown");
            expect(await at() === all[1].id, "the arrow down doesn't go through the matches");
            await press("End");
            // (it slides there, in as many pictures as this machine draws: how long that takes isn't looked at)
            const slid = await until(tab, () => {

                const last = document.querySelector(".rl-film li:last-child").getBoundingClientRect(), f = document.querySelector(".rl-film").getBoundingClientRect();
                return last.bottom > f.top + 2 && last.top < f.bottom - 2;

            });
            expect(slid && await at() === all.at(-1).id, `End doesn't bring the last match into view: ${await at()}, not ${all.at(-1).id}, ${slid ? "" : "not "}in view`);
            await press("Home");
            await press("ArrowUp");
            expect(await at() === "search", "the arrow up doesn't lead to the match id");
            await tab.keyboard.type("haze");
            await press("Enter");
            expect(/"haze" is no match id/.test(await tab.textContent(".rl-find p")) && await tab.evaluate(() => location.hash) === "#/matches", "a wrong id isn't told");
            await press("Escape");
            expect(await tab.evaluate(() => location.hash === "#/matches" && !document.querySelector(".rl-find input").value), "Escape doesn't clear the id first");
            // a whole address pasted in
            await tab.keyboard.type(`https://example.org/match/${all[3].id}?x=1`);
            await press("Enter");
            expect(await until(tab, (id) => location.hash === `#/match/${id}` && document.querySelector(".folder-sheet h2")?.textContent.includes("won") && document.body.dataset.at === "desk", all[3].id), "an id typed in doesn't open its file");
            await tab.goBack();
            expect(await there(tab) && await until(tab, (id) => document.activeElement.closest("li")?.dataset.id === id, all[3].id), "Back doesn't lead to the film");
            // one that isn't in the film, and that nobody knows
            await tab.fill(".rl-find input", "99999999");
            await press("Enter");
            expect(await until(tab, () => location.hash === "#/match/99999999" && /does not have this match|couldn't be fetched/.test(document.querySelector(".folder-sheet").textContent)), "an id nobody knows isn't told");
            await tab.goBack();
            await there(tab);
            // only the games of one hero, in the address, and Back goes to the board from here
            const slug = await tab.evaluate(() => document.querySelector(".rl-hero").options[3].value);
            await tab.selectOption(".rl-hero", slug);
            expect(await until(tab, (s) => location.hash === `#/matches?hero=${s}`, slug) && await until(tab, (n) => document.querySelectorAll(".rl-match").length !== n || document.querySelector(".rl-none").textContent, all.length), "a hero chosen changes nothing");
            const few = await film(tab), called = await tab.evaluate(() => document.querySelector(".rl-hero").selectedOptions[0].textContent);
            expect(few.length < all.length && few.every((r) => r.says.includes(called)), `with a hero chosen: ${few.length} of ${all.length}, not all with ${called}`);
            const calls = api(asked).length;
            await tab.click('[data-feed="top"]');
            expect(await until(tab, () => /feed=top/.test(location.hash) && /^top/.test(document.body.dataset.reels || "") || document.querySelector(".rl-none").textContent.startsWith("None")), "no live games");
            expect(api(asked).length - calls <= 2 && await tab.evaluate(() => document.querySelector("[data-feed][aria-current]").dataset.feed) === "top", `the live games ask ${api(asked).length - calls} times`);
            await press("Escape");
            expect(await place(tab, "board"), "Escape doesn't lead to the board");
            expect(!errors.length, `hands: ${errors}`);
            await own.close();

        };

        // no room at all; one that goes; an API that is down; an old address with a match called up
        const alone = async () => {

            const flat = await open("#/matches", {more: "&nogl"});
            await flat.tab.waitForTimeout(400);
            expect(!flat.asked().some((n) => /\/engine\/|index\.pck|projector\.webp/.test(n)) && await flat.tab.evaluate(() => /gradient/.test(getComputedStyle(document.querySelector(".rl-film")).backgroundImage)), "without 3D the film has no light, or the engine is fetched");
            const [id] = (await film(flat.tab)).map((r) => r.id);
            await flat.tab.click(".rl-match");
            expect(await until(flat.tab, () => /won/.test(document.querySelector(".folder-sheet h2")?.textContent)) && await flat.tab.evaluate(() => !document.querySelector(".rl").checkVisibility()), "without 3D a match doesn't open");
            await flat.tab.goBack();
            expect(await until(flat.tab, (i) => document.activeElement.closest("li")?.dataset.id === i || document.querySelector(".rl-film").checkVisibility(), id), "without 3D there is no way back");
            await flat.tab.evaluate((i) => (location.hash = `#/matches?match=${i}`), id);
            expect(await until(flat.tab, (i) => document.querySelector(".rl-film li")?.dataset.id === i, id), "a match called up by the address isn't the first");
            await flat.tab.evaluate(() => (location.hash = "#/matches?match=99999999"));
            expect(await until(flat.tab, () => /No match has the id 99999999/.test(document.querySelector(".rl-find p").textContent) && document.querySelector(".rl-match")), "a match nobody has isn't told");
            expect(!flat.errors.length, `alone: ${flat.errors}`);
            await flat.own.close();

            const lost = await open("#/matches", {size: [1000, 625]});
            await room(lost.tab);
            await there(lost.tab);
            await lost.tab.evaluate(() => document.querySelector("#office canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
            expect(await room(lost.tab, "gone") && await lost.tab.evaluate(() => document.querySelector(".rl-match").checkVisibility({visibilityProperty: true, opacityProperty: true}) && /gradient/.test(getComputedStyle(document.querySelector(".rl-film")).backgroundImage)), "when the room is lost the film goes with it");
            await lost.own.close();

        };

        // SOME=wide,phone,tall,large,pick,hands,alone takes fewer
        const all = {wide: () => screen([1440, 900]), phone: () => screen([390, 844]), tall: () => screen([768, 1024]), large: () => screen([1920, 1080]), pick, hands, alone};
        for(const [name, f] of Object.entries(all))
            if(!process.env.SOME || process.env.SOME.split(",").includes(name))
                await f();

    },
    // the map table: a plan of the three.js office opens as it was, a hero follows the hand and an arrow is drawn and undone by mouse and by finger, the
    // plan is kept, the map lies on the room's table, and it all works without the room
    // the item shelf: what stands there and how high, names that read, hands of all kinds, the file and the way back, and without a room
    async shelf() {

        const until = (tab, f, arg) => tab.waitForFunction(f, arg, {timeout: 15000}).then(() => true, () => false);
        const there = (tab) => until(tab, () => (document.body.dataset.at === "shelf" || document.body.dataset.room !== "ready") && !!document.querySelector(".sf:not(.bent, .away) .sf-row li"));
        const api = (asked) => asked().filter((n) => /^\/api\//.test(n));
        const open = async (hash, options = {}) => {

            const v = await visit(hash, options);
            expect(await until(v.tab, () => document.querySelector(".sf-row li")), `${hash}: no items`);
            return v;

        };
        const on = (tab) => tab.evaluate(() => document.activeElement.closest("li")?.dataset.slug || document.activeElement.type || document.activeElement.tagName);
        const stands = (tab) => tab.evaluate(() => [...document.querySelectorAll(".sf-shelf")].map((s) => {

            const line = s.querySelector(".sf-board").getBoundingClientRect().top - parseFloat(getComputedStyle(s, "::before").bottom) + s.querySelector(".sf-board").offsetHeight - 1;
            return {key: s.dataset.key, line, left: s.querySelector(".sf-row").scrollLeft, items: [...s.querySelectorAll("li")].map((li) => {

                const b = li.getBoundingClientRect(), i = li.querySelector("i").getBoundingClientRect(), row = li.parentNode.getBoundingClientRect(), img = li.querySelector("img");
                return {slug: li.dataset.slug, rate: parseFloat(li.querySelector("strong").textContent), top: i.top, seen: b.right > row.left + 1 && b.left < Math.min(row.right, innerWidth) - 1 && b.bottom > 0 && b.top < innerHeight, asked: !!img.src};

            })};

        }));

        const screen = async (size) => {

            const name = size.join("x"), w = size[0], {tab, own, errors, asked} = await open("#/items", {size, hasTouch: w < 600});
            const first = asked().filter((n) => /^\/(raw|api)\//.test(n));
            expect(!api(asked).length && first.length === 3 && first.some((n) => /items\/all/.test(n)), `${name}: the shelf asks for ${first}`);
            expect(await room(tab) && await there(tab), `${name}: no shelf in the room`);
            await rest(tab, 0);
            for(const hash of ["#/items", "#/items?tier=1", "#/items?slot=weapon"]) {

                await tab.evaluate((h) => (location.hash = h), hash);
                await tab.waitForTimeout(500);
                // (a name is measured once nothing slides any more)
                await tab.waitForFunction(() => !document.querySelector(".sf").getAnimations({subtree: true}).some((x) => x.playState === "running"), null, {timeout: 5000}).catch(() => {});
                const all = await stands(tab), by = hash.includes("slot");
                expect(all.length === (by ? 4 : 3) && all.some((s) => s.items.length > 1), `${name} ${hash}: ${all.length} shelves`);
                for(const s of all) {

                    // a stone's top is as far over the red line as its item wins, by the same measure everywhere
                    const point = s.items.filter((x) => Math.abs(x.rate - 50) > 0.5 && x.rate > 44 && x.rate < 62).map((x) => (s.line - x.top) / (x.rate - 50));
                    expect(s.items.every((x, i) => !i || (x.rate <= s.items[i - 1].rate && x.top >= s.items[i - 1].top - 0.5)), `${name} ${hash} ${s.key}: not the best first, or a lower stone for more wins`);
                    expect(point.every((p) => p > 1 && Math.abs(p - point[0]) < point[0] * 0.2), `${name} ${hash} ${s.key}: a point of win rate is ${point.map((p) => p.toFixed(1))} px high`);
                    const last = s.items.findLastIndex((x) => x.seen);
                    expect(s.items.every((x, i) => (x.asked || !x.seen) && (!x.asked || i <= last + 4)), `${name} ${hash} ${s.key}: pictures asked for that nobody sees, or not those in view`);

                }
                const over = await tab.evaluate(() => [...document.querySelectorAll(".sf-head > *, .sf-tabs a, .sf-foot > *")].map((el) => [el.className || el.textContent, el.getBoundingClientRect()]).filter(([, b]) => b.x < -1 || b.right > innerWidth + 1 || b.y < -1 || b.bottom > innerHeight + 1).map(([n]) => n)
                    .concat([...document.querySelectorAll(".sf-row li > a > span")].flatMap((el) => {

                        const t = el.querySelector("b"), a = t.getBoundingClientRect(), b = el.getBoundingClientRect();
                        return a.bottom > b.bottom + 1 || a.width > b.width + 3 ? [`cut: ${t.textContent}`] : parseFloat(getComputedStyle(t).fontSize) < 12 ? [`small: ${t.textContent}`] : [];

                    }), [...document.querySelectorAll(".sf-head :is(a, input), .sf-steps button")].filter((el) => el.checkVisibility() && el.offsetHeight < 42).map((el) => `low: ${el.className || el.textContent}`)));
                expect(!over.length && await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} ${hash}: ${over}`);

            }
            await tab.evaluate(() => (location.hash = "#/items"));
            await tab.waitForTimeout(300);
            const still = await rest(tab, 500);
            expect(!still.draws && !still.turns, `${name}: the shelf keeps the room awake: ${JSON.stringify(still)}`);
            // sliding along it is the page's alone
            const before = await drawn(tab);
            await tab.evaluate(() => (document.querySelector(".sf-row").scrollLeft = 200));
            await tab.waitForTimeout(300);
            expect((await drawn(tab)).draws === before.draws, `${name}: sliding along the shelf wakes the room`);
            await tab.screenshot({path: path.join(shots, `shelf-${w}.png`)});
            expect(!errors.length, `${name}: ${errors}`);
            await own.close();

        };

        // picked on the way from the board: it comes forward, its record is read, and Back finds it where it was
        const pick = async (touch) => {

            const {tab, own, errors, asked} = await visit("#/", {size: touch ? [390, 844] : [1000, 625], hasTouch: touch, isMobile: touch}), press = (css) => (touch ? tab.tap(css) : tab.click(css)), name = touch ? "by touch" : "by mouse";
            await room(tab);
            await press('[data-clue="items"]');
            expect(await there(tab), `${name}: the board's lead doesn't end at the shelf`);
            await rest(tab, 0);
            await press('.sf-tabs [data-key="3"]');
            expect(await until(tab, () => location.hash === "#/items?tier=3" && document.body.dataset.shelf === "tier/3"), `${name}: another price isn't shown`);
            await tab.evaluate(() => [...document.querySelectorAll(".sf-row")].forEach((row) => (row.scrollLeft = 9999)));
            await tab.waitForTimeout(300);
            const before = await stands(tab), s = before.find((x) => x.items.length > 1), one = s.items.at(-1);
            await tab.evaluate(() => (seen.file = {}, addEventListener("click", () => (seen.click = performance.now()), {once: true, capture: true})));
            await press(`li[data-slug="${one.slug}"] a`);
            expect(await until(tab, (slug) => location.hash === `#/item/${slug}` && seen.file.open, one.slug) && (await tab.textContent(".folder-sheet .page")).includes(`${one.rate}`), `${name}: the item picked doesn't bring its record`);
            const t = await tab.evaluate(() => [seen.file.read - seen.click, seen.file.open - seen.click]);
            console.log(`${name}: the record can be read after ${(t[0] / 1000).toFixed(2)} s, lies open after ${(t[1] / 1000).toFixed(2)} s`);
            await press(".desk-back");
            expect(await there(tab) && await until(tab, (slug) => location.hash === "#/items?tier=3" && document.activeElement.closest("li")?.dataset.slug === slug, one.slug), `${name}: back at the shelf the keyboard is on ${await on(tab)}`);
            await rest(tab, 0);
            const again = await stands(tab);
            expect(again.every((x, i) => Math.abs(x.left - before[i].left) < 2) && !api(asked).length && await tab.evaluate(() => !document.querySelector(".sf.picking, .sf.away, .sf.bent")), `${name}: the shelves aren't where they were: ${before.map((x) => x.left)}, ${again.map((x) => x.left)}`);
            if(!touch) {

                await tab.keyboard.press("Escape");
                expect(await place(tab, "board") && await until(tab, () => document.querySelector(".sf").matches(".gone")), "Escape doesn't lead to the board, or the shelf stays there");

            }
            expect(!errors.length, `${name}: ${errors}`);
            await own.close();

        };

        // a name typed, the keyboard, the types, the wheel, a pull, the steps and the full list
        const hands = async () => {

            const {tab, own, errors} = await open("#/items", {size: [1200, 750]}), press = async (key) => (await tab.keyboard.press(key), tab.waitForTimeout(80));
            await room(tab);
            await there(tab);
            await rest(tab, 0);
            expect(await on(tab) === "search", `the keyboard is on ${await on(tab)}, not in the field`);
            // one of another price: its shelves come, it is lit, and Enter brings its record
            const far = await tab.evaluate(async () => {

                const S = await (await fetch(new URLSearchParams(location.search).get("data"))).json();
                return Object.values(S.assets.items).find((i) => (i.tier ?? i.item_tier) === 1 && S.general.items.some((x) => S.assets.items[x.item_id] === i)).name;

            });
            await tab.keyboard.type(far);
            expect(await until(tab, (n) => document.body.dataset.shelf === "tier/1" && document.querySelector("li.called b")?.textContent === n && location.hash.startsWith("#/items?tier=1&find="), far), `"${far}" isn't found at its price`);
            const {slug, seen: inView} = await tab.evaluate(() => {

                const li = document.querySelector("li.called"), b = li.getBoundingClientRect();
                return {slug: li.dataset.slug, seen: b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight};

            });
            expect(inView, `"${far}" is called, but out of view`);
            await press("Enter");
            expect(await until(tab, (s) => location.hash === `#/item/${s}` && document.body.dataset.at === "desk", slug), "Enter doesn't bring the record of who is called");
            await tab.goBack();
            expect(await there(tab) && await until(tab, (s) => document.activeElement.closest("li")?.dataset.slug === s && document.querySelector(".sf input").value, slug), `Back doesn't lead to the item that was called: ${JSON.stringify(await tab.evaluate(() => [location.hash, document.body.dataset.at, document.body.dataset.shelf, document.activeElement.outerHTML.slice(0, 150), document.querySelector(".sf").className, document.querySelector(".sf input").value]))}, ${slug}`);
            await tab.focus(".sf input");
            await press("Escape");
            expect(await tab.evaluate(() => location.hash.startsWith("#/items") && !document.querySelector(".sf input").value && !document.querySelector(".calling, li.called")), "Escape doesn't clear the name first");
            await tab.keyboard.type("zzz");
            expect(/No item has/.test(await tab.textContent(".sf .ls-find p")) && await tab.evaluate(() => !document.querySelector(".calling")), "a name nobody has isn't told");
            await press("Escape");
            await tab.waitForTimeout(500);
            // along a shelf, and from one to another
            await press("ArrowDown");
            const all = await stands(tab), rows = all.filter((s) => s.items.length);
            expect(await on(tab) === rows[0].items[0].slug, "the arrow down doesn't lead to the first item");
            await press("ArrowRight");
            expect(await on(tab) === rows[0].items[Math.min(1, rows[0].items.length - 1)].slug, "the arrow right doesn't lead to the next item");
            await press("End");
            expect(await on(tab) === rows[0].items.at(-1).slug, "End doesn't lead to the last item");
            await press("Home");
            await press("ArrowDown");
            expect(await tab.evaluate(() => document.activeElement.closest(".sf-shelf")?.dataset.key) === all[1].key || !all[1].items.length, "the arrow down doesn't lead to the shelf under it");
            await press("ArrowUp");
            await press("ArrowUp");
            expect(await on(tab) === "search", "the arrow up doesn't lead back to the field");
            // one type at every price, and from there one price again
            await tab.click('.sf-shelf[data-key="spirit"] .sf-name');
            expect(await until(tab, () => location.hash === "#/items?slot=spirit" && document.querySelectorAll(".sf-shelf").length === 4), "a shelf's name doesn't show its type at every price");
            await tab.click('.sf-shelf[data-key="2"] .sf-name');
            expect(await until(tab, () => location.hash === "#/items?tier=2" && document.querySelectorAll(".sf-shelf").length === 3), "a price's name doesn't lead back to it");
            // a narrow and high window has large items, so that a shelf goes on beyond it
            await tab.setViewportSize({width: 660, height: 1700});
            await tab.waitForTimeout(600);
            const long = await tab.evaluate(() => [...document.querySelectorAll(".sf-shelf")].find((s) => !s.matches(".whole"))?.dataset.key);
            if(long) {

                const css = `.sf-shelf[data-key="${long}"]`, left = () => tab.evaluate((c) => document.querySelector(`${c} .sf-row`).scrollLeft, css);
                await tab.click(`${css} [data-way="1"]`);
                expect(await until(tab, (c) => document.querySelector(`${c} .sf-row`).scrollLeft > 40, css), "the button doesn't go along the shelf");
                await tab.waitForTimeout(500);
                const was = await left(), box = await tab.locator(`${css} .sf-row`).boundingBox(), hash = await tab.evaluate(() => location.hash);
                await tab.mouse.move(box.x + 200, box.y + 80);
                await tab.mouse.down();
                await tab.mouse.move(box.x + 240, box.y + 80, {steps: 4});
                await tab.mouse.up();
                expect(Math.abs(was - await left() - 40) < 3 && await tab.evaluate(() => location.hash) === hash, `a pull of 40 px moves the shelf by ${was - await left()}, or picks an item`);
                await tab.mouse.wheel(0, -2000);
                await tab.waitForTimeout(200);
                expect(await left() === 0, "the wheel doesn't go along the shelf");

            }
            else
                expect(false, "no shelf is longer than a window of 660 px");
            // everything today's shelf has is in the list
            await tab.click(".sf-foot .ls-list");
            expect(await until(tab, () => /view=list/.test(location.hash) && document.querySelectorAll(".ev-list tbody tr").length > 3 && document.querySelector(".sf").matches(".away")), "the full list doesn't open");
            await tab.keyboard.press("Escape");
            expect(await there(tab), "Escape doesn't lead from the list to the shelf");
            expect(!errors.length, `hands: ${errors}`);
            await own.close();

        };

        // no room at all; one that goes; an item's file opened by its address, and one step up from it; no numbers
        const alone = async () => {

            const flat = await open("#/items", {more: "&nogl"});
            await flat.tab.waitForTimeout(400);
            expect(!flat.asked().some((n) => /\/engine\/|index\.pck/.test(n)) && await flat.tab.evaluate(() => /gradient/.test(getComputedStyle(document.querySelector(".sf-rack")).backgroundImage)), "without 3D there is no wall, or the engine is fetched");
            const slug = await flat.tab.evaluate(() => document.querySelector(".sf-row li").dataset.slug);
            await flat.tab.click(".sf-row a");
            expect(await until(flat.tab, () => document.querySelector(".folder-sheet .page")) && await flat.tab.evaluate(() => !document.querySelector(".sf").checkVisibility()), "without 3D an item doesn't open");
            await flat.tab.goBack();
            expect(await until(flat.tab, (s) => document.activeElement.closest("li")?.dataset.slug === s, slug), "without 3D there is no way back");
            expect(!flat.errors.length, `alone: ${flat.errors}`);
            await flat.own.close();

            const lost = await open("#/items", {size: [1000, 625]});
            await room(lost.tab);
            await there(lost.tab);
            const low = await lost.tab.evaluate(() => (location.hash = "#/items?tier=1", new Promise((r) => setTimeout(() => r(document.querySelector(".sf-row li").dataset.slug), 500))));
            await lost.tab.goto(lost.tab.url().replace(/#.*/, "") + "&x=1#/item/" + low);
            await room(lost.tab);
            await place(lost.tab, "desk");
            await lost.tab.click(".desk-back");
            expect(await there(lost.tab) && await until(lost.tab, (s) => document.body.dataset.shelf === "tier/1" && document.activeElement.closest("li")?.dataset.slug === s, low), "a file opened by its address doesn't go back to its own price");
            await lost.tab.evaluate(() => document.querySelector("#office canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
            expect(await room(lost.tab, "gone") && await lost.tab.evaluate(() => document.querySelector(".sf-row a").checkVisibility({visibilityProperty: true, opacityProperty: true})), "when the room is lost the shelf goes with it");
            await lost.own.close();

        };

        // SOME=wide,phone,tall,large,mouse,touch,hands,alone takes fewer
        const all = {wide: () => screen([1440, 900]), phone: () => screen([390, 844]), tall: () => screen([768, 1024]), large: () => screen([1920, 1080]), mouse: () => pick(false), touch: () => pick(true), hands, alone};
        for(const [name, f] of Object.entries(all))
            if(!process.env.SOME || process.env.SOME.split(",").includes(name))
                await f();

    },
    // the wanted wall: the first three and how high, names in every script, one request a region, the place kept, a file and the way back, and without a room
    async wanted() {

        now.pictures = true;
        const until = (tab, f, arg) => tab.waitForFunction(f, arg, {timeout: 15000}).then(() => true, () => false);
        const there = (tab) => until(tab, () => (document.body.dataset.at === "wanted" || document.body.dataset.room !== "ready") && !!document.querySelector(".ld:not(.bent, .away, .changing) .ld-list li"));
        const asks = (asked) => asked().filter((n) => /^\/(raw|api)\//.test(n));
        // Asia has the names that are hard to show: scripts, signs that draw nothing, 32 wide letters, two on one rank
        const odd = ["混沌虚数No 1000梦幻虚光神 原数天灵·原数天地", "ٴٴٴٴٴٴٴٴٴDuffles", "WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW", "\u{e0021}\u{e0021}", "ทรงจุกค้าบ", "גבירת המוות", "KАТЯ ВОЗЬМИ ТЕЛЕФОН", "99나이트인더포레스트", "𝕯𝖊𝖗𝖕𝖘", "Mike Maconheiro 420 🍀🍀🍀", "<b>&amp;</b>", "iiiiiiiiilllllllllllllllllllllll", "aльtepнatuвнiй nick(name)", "TapForFiddles ---> Hello Earth"];
        const some = Array.from({length: 120}, (_, i) => i);
        const asia = JSON.stringify({rank: some.map((i) => (i === 40 ? 0 : 1)), name: some.map((i) => odd[i] || `Player ${i + 1}`), id: some.map((i) => (i % 4 === 3 ? 0 : 7000 + i)), shared: some.map((i) => (i % 4 === 3 ? 1319 : 0)), dlns: some.map((i) => (i === 2 ? 1 : 0)), heroes: some.map((i) => [[1, 2, 3], [], [4]][i % 3])});
        const open = async (hash, options = {}) => {

            now.instead = {"/ladder/Asia.": asia};
            const v = await visit(hash, options);
            expect(await until(v.tab, () => document.querySelector(".ld-list li")), `${hash}: no ladder`);
            return v;

        };
        const pulled = (tab) => tab.evaluate(() => Math.max(document.querySelector(".ld-wall").scrollTop, document.querySelector(".ld-list").scrollTop));
        const pull = (tab, y) => tab.evaluate((y) => [...document.querySelectorAll(".ld-wall, .ld-list")].forEach((el) => (el.scrollTop = y)), y);
        const on = (tab) => tab.evaluate(() => document.activeElement.closest("li")?.dataset.n || document.activeElement.type || document.activeElement.tagName);
        // names that are cut, too small or hidden behind something, and what hangs over the window's edge
        const faultsOf = (tab) => tab.evaluate(() => [...document.querySelectorAll(".ld-head > *, .ls-ranks a, .ld .sf-foot p")].map((el) => [el.className || el.textContent, el.getBoundingClientRect()]).filter(([, b]) => b.x < -1 || b.right > innerWidth + 1 || b.y < -1 || b.bottom > innerHeight + 1).map(([n]) => `out: ${n}`)
            .concat([...document.querySelectorAll(".ld-list li")].flatMap((li) => {

                const box = li.querySelector("span"), b = box.querySelector("bdi").getBoundingClientRect(), a = box.getBoundingClientRect(), row = li.getBoundingClientRect(), size = parseFloat(getComputedStyle(box).fontSize);
                if(row.bottom < 0 || row.top > innerHeight)
                    return [];
                return b.width < 3 || b.right > a.right + 1 || b.left < a.left - 1 || b.top < row.top - 3 || b.bottom > row.bottom + 3 || box.scrollHeight > row.height + 1 ? [`cut: ${box.textContent}`] : size < 15 ? [`small: ${box.textContent}`] : [];

            }), [...document.querySelectorAll(".ld-top li")].flatMap((li) => {

                const name = li.querySelector("bdi").getBoundingClientRect(), stone = li.querySelector(".ld-stone").getBoundingClientRect(), more = li.querySelector("small"), img = li.querySelector("a > img")?.getBoundingClientRect(), wall = document.querySelector(".ld-wall").getBoundingClientRect();
                return [name.left < stone.left || name.right > stone.right || more.getBoundingClientRect().bottom > stone.bottom ? `cut on the stone: ${li.textContent}` : "", parseFloat(getComputedStyle(more).fontSize) < 12 ? "small on the stone" : "",
                    img && (img.bottom > stone.top + 1 || img.top < wall.top - 1 - document.querySelector(".ld-wall").scrollTop || getComputedStyle(li.querySelector("a > img")).objectFit !== "contain" || Math.min(img.height, img.width / 280 * 380) < 90) ? `a hero isn't whole: ${[img.width, img.height, img.top].map(Math.round)}` : ""].filter(Boolean);

            }), [...document.querySelectorAll(".ld-head :is(a, input, select)")].filter((el) => el.offsetHeight < 42).map((el) => `low: ${el.className || el.textContent}`)));

        const screen = async (size) => {

            const name = size.join("x"), w = size[0], {tab, own, errors, asked} = await open("#/leaderboard", {size, hasTouch: w < 600, pictures: true}), first = asks(asked);
            expect(first.length === 3 && first.some((n) => /ladder\/Europe/.test(n)), `${name}: the wall asks for ${first}`);
            expect(await room(tab) && await there(tab), `${name}: no wall in the room`);
            await rest(tab, 0);
            const tops = await tab.evaluate(() => [...document.querySelectorAll(".ld-stone")].map((el) => el.getBoundingClientRect().top));
            expect(tops.length === 3 && tops[0] < tops[1] - 8 && tops[1] < tops[2] - 8, `${name}: the first three stand at ${tops}`);
            expect(await tab.evaluate(() => [...document.querySelectorAll(".ld-list li")].filter((li) => li.getBoundingClientRect().top < innerHeight).every((li) => [...li.querySelectorAll("img")].every((i) => i.src)) && document.querySelectorAll(".ld-list img[src]").length < 60), `${name}: pictures asked for that nobody sees, or not those in view`);
            expect(await until(tab, () => document.querySelectorAll(".ld-top a > img.in").length === 3), `${name}: the first three have no hero`);
            // another region: one request, and the same place in the list
            await pull(tab, 900);
            await tab.waitForTimeout(200);
            const before = asks(asked).length, y = await pulled(tab);
            await tab.click('.ld [data-region="Asia"]');
            expect(await until(tab, () => document.body.dataset.ladder === "Asia|" && !document.querySelector(".changing")), `${name}: another region isn't shown`);
            const more = asks(asked).slice(before);
            expect(more.length === 1 && /ladder\/Asia/.test(more[0]) && await pulled(tab) === y, `${name}: another region asks for ${more}, and the list went from ${y} to ${await pulled(tab)}`);
            for(const at of [0, 300]) {

                await pull(tab, at);
                await tab.waitForTimeout(250);
                const over = await faultsOf(tab);
                expect(!over.length && await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} at ${at}: ${over}`);
                await tab.screenshot({path: path.join(shots, `wanted-odd-${w}-${at}.png`)});

            }
            expect(await tab.evaluate(() => /No visible name/.test(document.querySelector('.ld-list [data-n="4"]').textContent) && document.querySelector('.ld-list [data-n="41"] em').textContent === "40" && !document.querySelector(".ld-wall li b b")), `${name}: a name without letters isn't told, two on one rank aren't there, or a name is taken for HTML`);
            const still = await rest(tab, 500);
            expect(!still.draws && !still.turns, `${name}: the wall keeps the room awake: ${JSON.stringify(still)}`);
            const quiet = await drawn(tab);
            await pull(tab, 700);
            await tab.waitForTimeout(300);
            expect((await drawn(tab)).draws === quiet.draws, `${name}: sliding the list wakes the room`);
            expect(!errors.length, `${name}: ${errors}`);
            await own.close();

        };

        // picked far down the list on the way from the board: the file opens, and Back finds the same place; a shared name is looked up in the cabinet
        const pick = async (touch) => {

            const {tab, own, errors} = await visit("#/", {size: touch ? [390, 844] : [1000, 625], hasTouch: touch, isMobile: touch}), press = (css) => (touch ? tab.tap(css) : tab.click(css)), name = touch ? "by touch" : "by mouse";
            await room(tab);
            await press('[data-clue="leaderboard"]');
            expect(await there(tab), `${name}: the board's lead doesn't end at the wanted wall`);
            await rest(tab, 0);
            // (every seventh of the fake ladder shares their name: the 36th in the middle)
            await pull(tab, await tab.evaluate(() => {

                const wall = document.querySelector(".ld-wall"), list = document.querySelector(".ld-list"), all = getComputedStyle(wall).overflowY === "auto";
                return Math.round((36 - 4) * 54 + (all ? list.offsetTop : 0) - (all ? wall : list).clientHeight / 2);

            }));
            await tab.waitForTimeout(200);
            const y = await pulled(tab), row = (which) => tab.evaluate((which) => {

                const wall = document.querySelector(".ld-wall").getBoundingClientRect();
                return [...document.querySelectorAll(".ld-list li")].filter((li) => li.getBoundingClientRect().top > wall.top + 60 && li.getBoundingClientRect().bottom < wall.bottom - 60).find((li) => new RegExp(which).test(li.firstChild.hash)).dataset.n;

            }, which);
            const one = await row("^#/player/"), id = await tab.evaluate((n) => (seen.file = {}, addEventListener("click", () => (seen.click = performance.now()), {once: true, capture: true}), document.querySelector(`.ld-list [data-n="${n}"] a`).hash), one);
            await press(`.ld-list [data-n="${one}"] a`);
            expect(await until(tab, (h) => location.hash === h && seen.file.open, id), `${name}: the player picked doesn't bring their file`);
            console.log(`${name}: the file lies open after ${(await tab.evaluate(() => seen.file.open - seen.click) / 1000).toFixed(2)} s`);
            await press(".desk-back");
            expect(await there(tab) && await until(tab, (n) => location.hash === "#/leaderboard" && document.activeElement.closest("li")?.dataset.n === n, one) && await pulled(tab) === y, `${name}: back at the wall the keyboard is on ${await on(tab)}, not ${one}, and the list at ${await pulled(tab)}, not ${y}`);
            await rest(tab, 0);
            expect(await tab.evaluate(() => !document.querySelector(".ld.picking, .ld.away, .ld.bent")), `${name}: the wall is still put away`);
            const other = await row("^#/players/");
            await press(`.ld-list [data-n="${other}"] a`);
            expect(await until(tab, () => /^#\/players\/Leader/.test(location.hash) && /cabinet|drawer/.test(document.body.dataset.at)), `${name}: a name that several have isn't looked up`);
            await tab.goBack();
            expect(await there(tab) && await pulled(tab) === y, `${name}: back from the cabinet the list is at ${await pulled(tab)}, not ${y}`);
            if(!touch) {

                await rest(tab, 0);
                await tab.keyboard.press("Escape");
                expect(await place(tab, "board") && await until(tab, () => document.querySelector(".ld").matches(".gone")), "Escape doesn't lead to the board, or the wall stays there");

            }
            expect(!errors.length, `${name}: ${errors}`);
            await own.close();

        };

        // a name typed, the keyboard, one hero's ladder, an old address
        const hands = async () => {

            const {tab, own, errors} = await open("#/leaderboard?region=Asia", {size: [1200, 750]}), press = async (key) => (await tab.keyboard.press(key), tab.waitForTimeout(80));
            await room(tab);
            await there(tab);
            await rest(tab, 0);
            expect(await on(tab) === "search", `the keyboard is on ${await on(tab)}, not in the field`);
            await pull(tab, 1000);
            const y = await pulled(tab);
            await tab.keyboard.type("player 11");
            expect(await tab.evaluate(() => document.querySelectorAll(".ld-list li").length === 10 && /10 of 120/.test(document.querySelector(".ld .sf-foot").textContent)), `a typed name finds ${await tab.evaluate(() => document.querySelectorAll(".ld-list li").length)}`);
            await press("Escape");
            expect(await pulled(tab) === y && await tab.evaluate(() => location.hash === "#/leaderboard?region=Asia" && document.querySelectorAll(".ld-list li").length === 117), "Escape doesn't clear the name first, or the place is lost");
            await tab.keyboard.type("телефон");
            expect(await tab.evaluate(() => document.querySelector(".ld-list li").dataset.n === "7"), "a Cyrillic name isn't found");
            await press("Escape");
            await tab.keyboard.type("zzz");
            expect(/Nobody here has/.test(await tab.textContent(".ld .ls-find p")) && await tab.getAttribute(".ld .ls-find p a", "href") === "#/players/zzz", "a name nobody has isn't told, or can't be looked for elsewhere");
            await press("Escape");
            await press("ArrowDown");
            expect(await on(tab) === "1", "the arrow down doesn't lead to the first");
            await press("ArrowRight");
            await press("ArrowDown");
            await press("ArrowDown");
            expect(await on(tab) === "4", `the arrows lead to ${await on(tab)}, not to the fourth`);
            await press("End");
            expect(await on(tab) === "120" && await tab.evaluate(() => document.activeElement.getBoundingClientRect().bottom <= innerHeight - 30), "End doesn't lead to the last");
            await press("Home");
            await press("ArrowUp");
            expect(await on(tab) === "search", "the arrow up doesn't lead back to the field");
            // the wheel over the stones slides the list
            await pull(tab, 0);
            await tab.hover('.ld-top [data-n="1"]');
            await tab.mouse.wheel(0, 300);
            expect(await until(tab, () => document.querySelector(".ld-list").scrollTop === 300), "the wheel over the stones moves nothing");
            // one hero's ladder, and all heroes again
            const slug = await tab.evaluate(() => document.querySelector(".ld select option:nth-child(3)").value);
            await tab.selectOption(".ld select", slug);
            expect(await until(tab, (s) => location.hash === `#/leaderboard?region=Asia&hero=${s}` && document.body.dataset.ladder === `Asia|${s}` && document.querySelectorAll(".ld-list li").length === 147 && !document.querySelector(".changing"), slug), "one hero's ladder isn't shown");
            await tab.selectOption(".ld select", "");
            expect(await until(tab, () => document.body.dataset.ladder === "Asia|"), "all heroes don't come back");
            expect(!errors.length, `hands: ${errors}`);
            await own.close();
            const old = await open("#/leaderboard?page=1", {size: [1200, 750], more: "&nogl"});
            expect(await until(old.tab, () => document.querySelector('.ld-list [data-n="101"]').getBoundingClientRect().top - document.querySelector(".ld-list").getBoundingClientRect().top === 0), "an old address doesn't begin at its page");
            await old.own.close();

        };

        // no room at all, and one that goes; a hero's ladder that doesn't answer
        const alone = async () => {

            const flat = await open("#/leaderboard", {more: "&nogl"});
            await flat.tab.waitForTimeout(400);
            expect(!flat.asked().some((n) => /\/engine\/|index\.pck/.test(n)) && await flat.tab.evaluate(() => /gradient/.test(getComputedStyle(document.querySelector(".ld-wall")).backgroundImage)), "without 3D there is no wall, or the engine is fetched");
            await pull(flat.tab, 1200);
            const n = await flat.tab.evaluate(() => (document.elementFromPoint(1100, 400).closest("li").nextSibling.firstChild.click(), new Promise((r) => setTimeout(() => r(0), 300)))) || 0, y = 1200;
            expect(await flat.tab.evaluate(() => !document.querySelector(".ld").checkVisibility()), "without 3D the wall stays over the file");
            await flat.tab.goBack();
            expect(await until(flat.tab, () => document.activeElement.closest(".ld-list li")) && await pulled(flat.tab) === y + n, "without 3D there is no way back to the same place");
            expect(!flat.errors.length, `alone: ${flat.errors}`);
            await flat.own.close();
            const lost = await open("#/leaderboard", {size: [1000, 625]});
            await room(lost.tab);
            await there(lost.tab);
            await lost.tab.evaluate(() => document.querySelector("#office canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
            expect(await room(lost.tab, "gone") && await lost.tab.evaluate(() => document.querySelector(".ld-top a").checkVisibility({visibilityProperty: true, opacityProperty: true})), "when the room is lost the wall goes with it");
            await lost.own.close();

        };

        // SOME=wide,phone,tall,large,mouse,touch,hands,alone takes fewer
        const all = {wide: () => screen([1440, 900]), phone: () => screen([390, 844]), tall: () => screen([768, 1024]), large: () => screen([1920, 1080]), mouse: () => pick(false), touch: () => pick(true), hands, alone};
        for(const [name, f] of Object.entries(all))
            if(!process.env.SOME || process.env.SOME.split(",").includes(name))
                await f();
        Object.assign(now, {instead: {}, pictures: false});

    },
    // the pros' report: the heroes in order and as high as they win, one request for another group or hero and none for a longer time, the place kept on the
    // way to a file and back, the keyboard, old addresses, answers that don't come, and without a room
    async report() {

        now.pictures = true;
        // the hourly job takes some runs until it has asked for the builds
        if(!process.env.FILES) {

            now.data = `${data}-whole`;
            fs.cpSync(data, now.data, {recursive: true});
            for(let i = 0; i < 6; i++)
                await hourly(now.data);

        }
        const until = (tab, f, arg) => tab.waitForFunction(f, arg, {timeout: 15000}).then(() => true, () => false);
        const there = (tab) => until(tab, () => (document.body.dataset.at === "wire" || document.body.dataset.room !== "ready") && !!document.querySelector(".rp:not(.bent, .away, .changing) .rp-row li"));
        const asks = (asked) => asked().filter((n) => /^\/(raw|api)\//.test(n));
        const open = async (hash, options = {}) => {

            const v = await visit(hash, options);
            expect(await until(v.tab, () => document.querySelector(".rp .rp-row li")), `${hash}: no report`);
            return v;

        };
        // presses something and says how long until the report is another one, with its builds, and what it asked for
        const press = async ({tab, asked}, css, key) => {

            const before = asks(asked).length;
            await tab.evaluate((css) => (seen.from = performance.now(), document.querySelector(css).click()), css);
            const ok = await until(tab, (key) => new RegExp(key).test(document.body.dataset.report) && !document.querySelector(".rp.changing") && !!document.querySelector(".rp-builds li, .rp-none:not(:empty)") && !/Bringing/.test(document.querySelector(".rp-wins").textContent) && (seen.took = performance.now() - seen.from), key);
            return {ok, took: await tab.evaluate(() => seen.took), asks: asks(asked).slice(before)};

        };
        const faultsOf = (tab) => tab.evaluate(() => [...document.querySelectorAll(".rp-head > *, .rp-head a, .rp .sf-foot p, .rp .sf-foot a")].map((el) => [el.className || el.textContent, el.getBoundingClientRect()]).filter(([, b]) => b.width && (b.x < -1 || b.right > innerWidth + 1 || b.y < -1 || b.bottom > innerHeight + 1)).map(([n]) => `out: ${n}`)
            .concat([...document.querySelectorAll(".rp-row li")].flatMap((li) => {

                const stone = li.querySelector(".rp-stone").getBoundingClientRect(), img = li.querySelector("img").getBoundingClientRect(), wall = document.querySelector(".rp-row").getBoundingClientRect();
                return [...[...li.querySelectorAll("strong, b, .rp-stone > small")].filter((el) => el.scrollWidth > stone.width + 1 || el.getBoundingClientRect().bottom > stone.bottom + 1).map((el) => `cut on the stone: ${el.textContent}`), img.bottom > stone.top + 1 || img.top < wall.top - 1 ? `a hero isn't whole: ${li.textContent}` : ""].filter(Boolean);

            }), [...document.querySelectorAll(".rp-more > *, .rp-builds li, .rp-builds button, .rp-two section")].filter((el) => el.getBoundingClientRect().right > innerWidth + 1).map((el) => `wide: ${el.className || el.tagName}`),
            // two rows of tabs run into each other
            ...[document.querySelector(".rp-ranges").getBoundingClientRect()].map((b) => (b.x < document.querySelector(".rp-groups").lastElementChild.getBoundingClientRect().right + 8 && Math.abs(b.y - document.querySelector(".rp-groups").getBoundingClientRect().y) < 8 ? ["the tabs touch"] : [])).flat(),
            [...document.querySelectorAll(".rp :is(.rp-head a, .rp-who button, summary)")].filter((el) => el.offsetHeight && el.offsetHeight < 32).map((el) => `low: ${el.textContent}`)));

        const screen = async (size) => {

            const name = size.join("x"), w = size[0], v = await open("#/pro", {size, hasTouch: w < 900, pictures: true}), {tab, own, errors, asked} = v, first = asks(asked);
            expect(first.length === 3 && first.some((n) => /\/pro\/pro\./.test(n)), `${name}: the report asks for ${first}`);
            expect(await room(tab) && await there(tab), `${name}: no report in the room`);
            await rest(tab, 0);
            const row = await tab.evaluate(() => [...document.querySelectorAll(".rp-row li")].map((li) => ({games: parseInt(li.querySelector(".rp-stone > small").textContent.replace(/,/g, "")), won: parseInt(li.querySelector("strong").textContent), high: li.querySelector(".rp-stone").offsetHeight})));
            expect(row.length > 5 && row.every((x, i) => !i || x.games <= row[i - 1].games), `${name}: not the most played first`);
            expect(row.every((x) => row.every((y) => x.won <= y.won || x.high >= y.high)) && new Set(row.map((x) => x.high)).size > 3, `${name}: the stones aren't as high as the heroes win`);
            const over = await faultsOf(tab);
            expect(!over.length && await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: ${over}`);
            expect(await until(tab, () => [...document.querySelectorAll(".rp-row li")].filter((li) => li.getBoundingClientRect().right < innerWidth).every((li) => li.querySelector("img.in"))) && await tab.evaluate(() => document.querySelectorAll(".rp img[data-src]:not([src])").length > 5), `${name}: heroes in view have no picture, or all pictures are asked for at once`);
            // a longer time: the same file; another group: one; a hero: one at most
            const month = await press(v, '[data-range="30"]', "^pro\\|30");
            expect(month.ok && !month.asks.length, `${name}: a longer time asks for ${month.asks}`);
            const group = await press(v, '.rp [data-c="e6"]', "^e6\\|30");
            expect(group.ok && group.asks.length === 1 && group.took < 800, `${name}: another group asks for ${group.asks}, after ${group.took} ms`);
            const hero = await press(v, ".rp-row li:nth-child(2) a", "^e6\\|30\\|.+");
            expect(hero.ok && hero.asks.length <= 1 && hero.took < 800 && await tab.evaluate(() => document.querySelector(".rp-row li:nth-child(2) a").getAttribute("aria-current") === "true" && document.querySelector(".rp-wins h3").textContent.includes(document.querySelector(".rp-row li:nth-child(2) b").textContent)), `${name}: a hero asks for ${hero.asks}, after ${hero.took} ms`);
            console.log(`${name}: another group after ${(group.took / 1000).toFixed(2)} s, a hero's builds after ${(hero.took / 1000).toFixed(2)} s`);
            const all = await press(v, ".rp-row li:nth-child(2) a", "^e6\\|30\\|$");
            expect(all.ok && !all.asks.length, `${name}: pressed again the hero stays chosen`);
            // nothing is drawn while it is read
            const still = await rest(tab, 500);
            expect(!still.draws && !still.turns, `${name}: the report keeps the room awake: ${JSON.stringify(still)}`);
            const quiet = await drawn(tab);
            await tab.evaluate(() => (document.querySelector(".rp-page").scrollTop = 600));
            await tab.waitForTimeout(300);
            expect((await drawn(tab)).draws === quiet.draws, `${name}: sliding the report wakes the room`);
            // a build unfolded, and its id
            await tab.evaluate(() => (document.querySelector(".rp-builds details").open = true));
            const wide = await faultsOf(tab);
            expect(!wide.length && await tab.evaluate(() => document.querySelector(".rp-builds details .case").offsetHeight > 60 && document.documentElement.scrollWidth <= innerWidth), `${name}: unfolded: ${wide}`);
            await tab.screenshot({path: path.join(shots, `report-build-${w}.png`)});
            expect(!errors.length, `${name}: ${errors}`);
            await own.close();

        };

        // from the board, further down, to a hero's file and back, then home
        const ways = async () => {

            const {tab, own, errors} = await visit("#/", {size: [1000, 700]});
            await room(tab);
            await tab.click('[data-clue="pro"]');
            expect(await there(tab), "the board's lead doesn't end at the report");
            await rest(tab, 0);
            await tab.click(".rp-row li:nth-child(3) a");
            expect(await until(tab, () => document.querySelector(".rp-wins h3 a")), "a hero pressed isn't chosen");
            await tab.evaluate(() => (document.querySelector(".rp-page").scrollTop = 200));
            await tab.click(".rp-wins h3 a");
            expect(await until(tab, () => /^#\/hero\//.test(location.hash) && document.querySelector(".at-desk .page[data-sheet]")), "the hero's file doesn't open");
            await tab.goBack();
            expect(await there(tab) && await until(tab, () => document.activeElement.closest(".rp-wins h3")) && await tab.evaluate(() => document.querySelector(".rp-page").scrollTop === 200), "back from the file the place or the keyboard is lost");
            await rest(tab, 0);
            await tab.focus(".rp-row li:nth-child(3) a");
            for(const [key, at] of [["ArrowRight", 4], ["ArrowLeft", 3], ["Home", 1]]) {

                await tab.keyboard.press(key);
                expect(await tab.evaluate((at) => document.activeElement.parentNode === document.querySelector(`.rp-row li:nth-child(${at})`), at), `${key} doesn't lead to the hero at ${at}`);

            }
            await tab.keyboard.press("End");
            expect(await until(tab, () => !document.activeElement.parentNode.nextSibling && document.activeElement.getBoundingClientRect().right <= innerWidth + 1), "End doesn't bring the last hero into view");
            await tab.keyboard.press("Enter");
            expect(await until(tab, () => /hero=/.test(location.hash) && document.activeElement.closest(".rp-row")), "a hero chosen by key loses the keyboard");
            // a column of the table
            await tab.evaluate(() => document.querySelector('.rp-all [data-sort="wr"]').click());
            expect(await until(tab, () => /sort=wr/.test(location.hash) && ((all) => all.length > 5 && all.every((x, i) => !i || x <= all[i - 1]))([...document.querySelectorAll(".rp-all tbody tr")].map((r) => parseFloat(r.children[2].textContent)))), "the table isn't sorted by win rate");
            await tab.keyboard.press("Escape");
            expect(await place(tab, "board") && await until(tab, () => document.querySelector(".rp").matches(".gone")), "Escape doesn't lead to the board, or the report stays there");
            expect(!errors.length, `ways: ${errors}`);
            await own.close();

        };

        // old addresses, builds that don't come, no room and one that goes
        const alone = async () => {

            const flat = await open("#/pro?c=e6&range=30&sort=wr", {more: "&nogl"}), last = await flat.tab.evaluate(() => document.querySelector(".rp-row li:last-child a").dataset.hero);
            expect(await flat.tab.evaluate(() => /^e6\|30\|/.test(document.body.dataset.report) && document.querySelector('.rp [data-c="e6"]').getAttribute("aria-current") && /gradient/.test(getComputedStyle(document.querySelector(".rp-page")).backgroundImage)) && !flat.asked().some((n) => /\/engine\/|index\.pck/.test(n)), "without 3D an old address doesn't bring its report, or the engine is fetched");
            await flat.own.close();
            now.missing = /\/builds\//;
            const one = await open(`#/pro?hero=${last}`, {more: "&nogl", size: [390, 844]});
            expect(await until(one.tab, () => ((b) => b && b.x >= 0 && b.right <= innerWidth)(document.querySelector('.rp-row [aria-current="true"]')?.getBoundingClientRect())), "the hero of an address isn't in view");
            expect(!one.errors.length, `alone: ${one.errors}`);
            await one.own.close();
            now.missing = /\/raw\//;
            const none = await visit("#/pro", {more: "&nogl"});
            expect(await until(none.tab, () => document.querySelector(".rp-row li") || /No data|Reload/.test(document.querySelector(".rp .ls-none")?.textContent)), "without any file nothing is said");
            await none.own.close();
            now.missing = null;
            const lost = await open("#/pro", {size: [1000, 625]});
            await room(lost.tab);
            await there(lost.tab);
            await lost.tab.evaluate(() => document.querySelector("#office canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
            expect(await room(lost.tab, "gone") && await lost.tab.evaluate(() => document.querySelector(".rp-row a").checkVisibility({visibilityProperty: true, opacityProperty: true})), "when the room is lost the report goes with it");
            await lost.own.close();

        };

        // SOME=wide,phone,tall,side,ways,alone takes fewer
        const all = {wide: () => screen([1440, 900]), phone: () => screen([390, 844]), tall: () => screen([768, 1024]), side: () => screen([844, 390]), ways, alone};
        for(const [name, f] of Object.entries(all))
            if(!process.env.SOME || process.env.SOME.split(",").includes(name))
                await f();
        if(now.data)
            fs.rmSync(now.data, {recursive: true, force: true});
        Object.assign(now, {missing: null, pictures: false, data: null});

    },
    // the patch notes: the newest that changes the game, all of it there while its name is typed, a click ends that; one request at most for another patch,
    // its place kept, the row of faces of a long one, one that was cut, the keyboard, answers that don't come, and without a room
    async notes() {

        now.pictures = true;
        const until = (tab, f, arg) => tab.waitForFunction(f, arg, {timeout: 15000}).then(() => true, () => false);
        const there = (tab) => until(tab, () => (document.body.dataset.at === "typewriter" || document.body.dataset.room !== "ready") && !!document.querySelector(".nt:not(.bent, .away) .nt-group li"));
        const asks = (asked) => asked().filter((n) => /^\/(raw|api)\//.test(n));
        const open = async (hash, options = {}) => {

            const v = await visit(hash, options);
            expect(await until(v.tab, () => document.querySelector(".nt .nt-group li")), `${hash}: no patch notes`);
            return v;

        };
        const press = async ({tab, asked}, p) => {

            const before = asks(asked).length;
            await tab.evaluate((p) => (seen.from = performance.now(), document.querySelector(`.nt-list [data-p="${p}"]`).click()), p);
            const ok = await until(tab, (p) => location.hash === `#/patches?p=${p}` && document.querySelector(`.nt-list [data-p="${p}"]`).getAttribute("aria-current") && document.querySelector(".nt-group li") && document.querySelector(".nt-top h3").textContent === document.querySelector(`.nt-list [data-p="${p}"] span`).textContent && (seen.took = performance.now() - seen.from), p);
            return {ok, took: await tab.evaluate(() => seen.took), asks: asks(asked).slice(before)};

        };
        const faultsOf = (tab) => tab.evaluate(() => [...document.querySelectorAll(".nt .ls-head > *, .nt-list, .nt-sheet, .nt-sheet *")].filter((el) => el.checkVisibility()).map((el) => [el.className || el.textContent.slice(0, 40), el.getBoundingClientRect()]).filter(([, b]) => b.x < -1 || b.right > innerWidth + 1).map(([n]) => `out: ${n}`)
            .concat([...document.querySelectorAll(".nt-sheet li, .nt-sheet p")].filter((el) => parseFloat(getComputedStyle(el).fontSize) < 14).map((el) => `small: ${el.textContent.slice(0, 40)}`),
                [...document.querySelectorAll(".nt-list a, .nt-index button, .nt .ls-back")].filter((el) => el.offsetHeight < 43 || el.offsetWidth < 39).map((el) => `low: ${el.textContent} ${el.offsetWidth} x ${el.offsetHeight}`)));

        const screen = async (size) => {

            const name = size.join("x"), w = size[0], v = await open("#/patches", {size, hasTouch: w < 900, pictures: true}), {tab, own, errors, asked} = v, first = asks(asked);
            expect(first.length === 3 && first.some((n) => /\/patches\./.test(n)), `${name}: the notes ask for ${first}`);
            expect(await tab.evaluate(() => document.querySelector('.nt-list [aria-current]').dataset.p) === "0" && await tab.evaluate(() => Number(document.querySelector(".nt-top strong").textContent) === document.querySelectorAll(".nt-group li").length), `${name}: not the newest patch, or not all of its changes`);
            expect(await room(tab) && await there(tab), `${name}: no patch notes in the room`);
            await rest(tab, 0);
            const over = await faultsOf(tab);
            expect(!over.length && await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: ${over}`);
            const next = await press(v, 1);
            expect(next.ok && !next.asks.length && next.took < 800, `${name}: another patch asks for ${next.asks}, after ${next.took} ms`);
            // the name is typed, but all of it is on the page, and a press ends it
            const typing = await tab.evaluate(async () => {

                document.querySelector('.nt-list [data-p="2"]').click();
                const sheet = document.querySelector(".nt-sheet");
                for(let i = 0; i < 50 && !/old 1$/.test(sheet.querySelector("h3").textContent); i++)
                    await new Promise((r) => setTimeout(r, 5));
                const at = sheet.matches(".typing"), all = [...sheet.querySelectorAll("li")].every((li) => getComputedStyle(li).visibility === "visible"), running = sheet.getAnimations({subtree: true}).length;
                sheet.dispatchEvent(new PointerEvent("pointerdown", {bubbles: true}));
                return [at, all, running > 0, !sheet.matches(".typing"), !sheet.getAnimations({subtree: true}).length];

            });
            expect(typing.every(Boolean), `${name}: typed, all there, moving, ended by a press, still: ${typing}`);
            const long = await press(v, 6);
            expect(long.ok && long.asks.length <= 1 && long.took < 800 && await tab.evaluate(() => document.querySelectorAll(".nt-group li").length === 72), `${name}: a long patch asks for ${long.asks}, after ${long.took} ms`);
            console.log(`${name}: another patch after ${(next.took / 1000).toFixed(2)} s, a long one after ${(long.took / 1000).toFixed(2)} s`);
            const more = await faultsOf(tab);
            expect(!more.length, `${name}, long: ${more}`);
            // pulled down, another one, and back: the same place
            await tab.evaluate(() => (document.querySelector(".nt-sheet").scrollTop = 300));
            await tab.waitForTimeout(100);
            const y = await tab.evaluate(() => document.querySelector(".nt-sheet").scrollTop);
            await press(v, 1);
            expect(await tab.evaluate(() => document.querySelector(".nt-sheet").scrollTop) === 0, `${name}: another patch doesn't begin at its top`);
            const again = await press(v, 6);
            expect(!again.asks.length && y > 0 && await tab.evaluate(() => document.querySelector(".nt-sheet").scrollTop) === y, `${name}: the place in a patch is lost, or it is asked for again: ${again.asks}`);
            const still = await rest(tab, 500);
            expect(!still.draws && !still.turns, `${name}: the notes keep the room awake: ${JSON.stringify(still)}`);
            const quiet = await drawn(tab);
            await tab.evaluate(() => (document.querySelector(".nt-sheet").scrollTop = 500));
            await tab.waitForTimeout(300);
            expect((await drawn(tab)).draws === quiet.draws, `${name}: sliding the sheet wakes the room`);
            expect(!errors.length, `${name}: ${errors}`);
            await own.close();

        };

        // from the board, by keyboard, to a hero's file and back
        const ways = async () => {

            const {tab, own, errors} = await visit("#/", {size: [1000, 700]});
            await room(tab);
            await tab.click('[data-clue="patches"]');
            expect(await there(tab), "the board's lead doesn't end at the patch notes");
            await rest(tab, 0);
            expect(await tab.evaluate(() => document.activeElement.matches(".nt-sheet")), "the keyboard isn't on the sheet");
            await tab.focus('.nt-list [aria-current]');
            await tab.keyboard.press("ArrowDown");
            await tab.keyboard.press("Enter");
            expect(await until(tab, () => location.hash === "#/patches?p=1" && document.activeElement.dataset.p === "1"), "the arrow and Enter don't open the next patch, or the keyboard is lost");
            await tab.evaluate(() => document.querySelector('.nt-list [data-p="0"]').click());
            await until(tab, () => /12-01/.test(document.querySelector(".nt-top").textContent) || document.querySelector('.nt-list [data-p="0"]').getAttribute("aria-current"));
            const to = await tab.evaluate(() => document.querySelector(".nt-group h4 a").hash);
            await tab.click(".nt-group h4 a");
            expect(await until(tab, (h) => location.hash === h && document.querySelector(".at-desk .page[data-sheet]"), to), "a hero's name doesn't open their file");
            await tab.goBack();
            expect(await there(tab) && await until(tab, (h) => document.activeElement.hash === h, to), "back from the file the keyboard is lost");
            await rest(tab, 0);
            await tab.keyboard.press("Escape");
            expect(await place(tab, "board") && await until(tab, () => document.querySelector(".nt").matches(".gone")), "Escape doesn't lead to the board, or the notes stay there");
            expect(!errors.length, `ways: ${errors}`);
            await own.close();

        };

        const alone = async () => {

            // an old address, one that was cut off, and an address nobody made
            const flat = await open("#/patches?p=3", {more: "&nogl"});
            expect(await flat.tab.evaluate(() => document.querySelector(".nt-list [aria-current]").dataset.p === "3") && !flat.asked().some((n) => /\/engine\/|index\.pck/.test(n)), "an old address doesn't open its patch, or the engine is fetched without 3D");
            const cut = await flat.tab.evaluate(() => [...document.querySelectorAll(".nt-list a")].find((a) => /or more/.test(a.textContent))?.dataset.p);
            await press(flat, cut);
            expect(await flat.tab.evaluate(() => /The first changes only/.test(document.querySelector(".nt-top").textContent) && !document.querySelector(".nt-top strong") && /playdeadlock/.test(document.querySelector(".nt-top p a").href) && !/\.\.\./.test(document.querySelector(".nt-sheet").textContent)), "a patch that was cut off isn't told, or shows half a line");
            expect(!flat.errors.length, `alone: ${flat.errors}`);
            await flat.own.close();
            // reduced motion: nothing is typed
            const calm = await open("#/patches", {more: "&nogl", reducedMotion: "reduce"});
            expect(await calm.tab.evaluate(() => !document.querySelector(".nt-sheet").getAnimations({subtree: true}).length), "with reduced motion the name is typed");
            await calm.own.close();
            // the file of a long one doesn't come: its name stands there; and none at all
            now.missing = /\/raw\/(?!.*(index|boot))/;
            const none = await visit("#/patches", {more: "&nogl"});
            expect(await until(none.tab, () => document.querySelector(".nt-group li") || /Ask again/.test(document.querySelector(".nt .ls-none").textContent)), "without the file nothing is said, and the feed isn't asked");
            await none.own.close();
            now.missing = null;
            const lost = await open("#/patches", {size: [1000, 625]});
            await room(lost.tab);
            await there(lost.tab);
            await lost.tab.evaluate(() => document.querySelector("#office canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
            expect(await room(lost.tab, "gone") && await lost.tab.evaluate(() => document.querySelector(".nt-group a").checkVisibility({visibilityProperty: true, opacityProperty: true})), "when the room is lost the notes go with it");
            await lost.own.close();

        };

        // SOME=wide,phone,tall,side,ways,alone takes fewer
        const all = {wide: () => screen([1440, 900]), phone: () => screen([390, 844]), tall: () => screen([768, 1024]), side: () => screen([844, 390]), ways, alone};
        for(const [name, f] of Object.entries(all))
            if(!process.env.SOME || process.env.SOME.split(",").includes(name))
                await f();
        Object.assign(now, {missing: null, pictures: false});

    },
    async table() {

        const until = (tab, f, arg) => tab.waitForFunction(f, arg, {timeout: 15000}).then(() => true, () => false);
        const there = (tab) => until(tab, () => (document.body.dataset.at === "table" || document.body.dataset.room !== "ready") && !!document.querySelector(".tb:not(.bent, .away) .tb-hero img"));
        const kept = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem("dl-board-v1")));
        const laid = (tab) => tab.evaluate(() => {

            const m = document.querySelector(".tb-map").getBoundingClientRect();
            return {on: [...document.querySelectorAll(".ms-piece")].map((b) => {

                const r = b.querySelector("i").getBoundingClientRect();
                return b.checkVisibility() ? [(r.x + r.width / 2 - m.x) / m.width, (r.y + r.height / 2 - m.y) / m.width].map((v) => +v.toFixed(3)) : null;

            }), names: [...document.querySelectorAll(".tb-hero")].sort((a, b) => a.dataset.i - b.dataset.i).map((b) => b.textContent), ink: document.querySelectorAll(".ms-ink g").length};

        });
        const open = async (options = {}, plan = null, hash = "#/board") => {

            const own = await browser.newContext({viewport: {width: options.size?.[0] || 1440, height: options.size?.[1] || 900}, hasTouch: !!options.touch});
            if(plan)
                await own.addInitScript((p) => localStorage.getItem("dl-board-v1") ?? localStorage.setItem("dl-board-v1", p), JSON.stringify(plan));
            const v = await visit(hash, {...options, context: own});
            expect(hash !== "#/board" || await until(v.tab, () => document.querySelector(".tb-hero img")), "no heroes at the map table");
            return v;

        };
        // a hand of its own kind: mouse or finger, along points of the window
        const hand = async (tab, touch) => {

            if(!touch)
                return {down: (x, y) => tab.mouse.move(x, y).then(() => tab.mouse.down()), to: (x, y) => tab.mouse.move(x, y), up: () => tab.mouse.up()};
            const line = await tab.context().newCDPSession(tab), send = (type, ...p) => line.send("Input.dispatchTouchEvent", {type, touchPoints: p.length ? [{x: p[0], y: p[1]}] : []});
            return {down: (x, y) => send("touchStart", x, y), to: (x, y) => send("touchMove", x, y), up: () => send("touchEnd")};

        };

        const draws = async (size, touch) => {

            const name = `${size.join("x")}${touch ? " by finger" : ""}`, {tab, own, errors, asked} = await open({size, touch});
            expect(await room(tab) && await there(tab), `${name}: no map on the room's table`);
            await rest(tab, 0);
            const map = await tab.locator(".tb-map").boundingBox(), h = await hand(tab, touch), at = (x, y) => [map.x + x * map.width, map.y + y * map.width];
            const over = await tab.evaluate(() => [...document.querySelectorAll(".tb > :not(dialog, .sr-only), .tb-bar button, .tb-hero")].filter((el) => {

                const b = el.getBoundingClientRect();
                return b.x < -1 || b.right > innerWidth + 1 || b.y < -1 || b.bottom > innerHeight + 1;

            }).map((el) => el.className || el.textContent).concat([...document.querySelectorAll(".tb-bar button, .tb-hero, .tb-head a")].filter((el) => el.offsetHeight < 43 || el.offsetWidth < 39).map((el) => `small: ${el.textContent || el.dataset.ink} ${el.offsetWidth} x ${el.offsetHeight}`)));
            expect(!over.length, `${name}: ${over}`);
            expect((await laid(tab)).on.every((x) => !x), `${name}: someone new finds heroes on the map already`);

            // pulled from beside the map to a guardian: right under the hand with every picture
            await tab.evaluate(() => {

                window.hand = {off: [], took: [], last: null};
                addEventListener("pointermove", (e) => (hand.last = [e.clientX, e.clientY], hand.start = performance.now()), true);
                addEventListener("pointermove", () => hand.took.push(performance.now() - hand.start));
                const look = () => {

                    const held = document.querySelector(".ms-piece.held"), b = held?.getBoundingClientRect();
                    if(held && hand.last)
                        hand.off.push(Math.hypot(b.x + b.width / 2 - hand.last[0], b.y + b.height / 2 - hand.last[1]));
                    if(!hand.end)
                        requestAnimationFrame(look);

                };
                look();

            });
            const slot = await tab.locator(".tb-hero[data-i='0']").boundingBox(), from = [slot.x + slot.width / 2, slot.y + slot.height / 2], goal = at(0.3, 0.7);
            await h.down(...from);
            for(let i = 1; i <= 40; i++)
                await h.to(from[0] + (goal[0] - from[0]) * i / 40, from[1] + (goal[1] - from[1]) * i / 40);
            await tab.waitForTimeout(60);
            await h.up();
            await tab.waitForTimeout(60);
            const seen_ = await tab.evaluate(() => (hand.end = true, hand)), one = await laid(tab), worst = Math.max(...seen_.off), slow = Math.max(...seen_.took);
            console.log(`${name}: a hero in the hand is at most ${worst.toFixed(1)} px from it in ${seen_.off.length} pictures, ${(seen_.took.reduce((a, b) => a + b, 0) / seen_.took.length).toFixed(2)} ms a move (worst ${slow.toFixed(1)})`);
            expect(seen_.off.length > 5 && worst < 1.5, `${name}: the hero isn't in the hand: ${worst.toFixed(1)} px off`);
            expect(one.on[0] && Math.hypot(one.on[0][0] - 0.3, one.on[0][1] - 0.7) < 0.01 && one.on.filter(Boolean).length === 1 && !await tab.evaluate(() => document.querySelector("dialog").open), `${name}: the hero isn't where they were let go: ${one.on[0]}`);
            // moved on the map; the hand keeps hold of where it took them
            await h.down(...at(0.31, 0.69));
            await h.to(...at(0.4, 0.6));
            await h.to(...at(0.51, 0.59));
            await h.up();
            await tab.waitForTimeout(60);
            expect(Math.hypot(...(await laid(tab)).on[0].map((v, i) => v - [0.5, 0.6][i])) < 0.012, `${name}: moved on the map a hero lands at ${(await laid(tab)).on[0]}`);

            // an arrow, a line, a pin, and back with Undo
            const press = (css) => (touch ? tab.tap(css) : tab.click(css));
            const pull = async (...points) => {

                await h.down(...at(...points[0]));
                for(const p of points.slice(1))
                    await h.to(...at(...p));
                await h.up();
                await tab.waitForTimeout(50);

            };
            await press("[data-tool=arrow]");
            await pull([0.5, 0.6], [0.55, 0.55], [0.62, 0.5]);
            const arrow = (await kept(tab)).ink;
            expect(arrow.length === 1 && arrow[0].k === "arrow" && arrow[0].c === "red" && arrow[0].p.length === 2 && Math.hypot(arrow[0].p[1][0] - 0.62, arrow[0].p[1][1] - 0.5) < 0.005 && (await laid(tab)).on.filter(Boolean).length === 1, `${name}: the arrow isn't kept as drawn, or a hero went with it: ${JSON.stringify(arrow)}`);
            await press("[data-act=undo]");
            expect(!(await laid(tab)).ink && !(await kept(tab)).ink.length && (await laid(tab)).on[0], `${name}: Undo doesn't take the arrow back, or takes more`);
            await press("[data-tool=pen]");
            await press("[data-ink=t0]");
            await pull(...Array.from({length: 12}, (_, i) => [0.2 + i * 0.02, 0.4 + Math.sin(i) * 0.02]));
            await press("[data-tool=pin]");
            await pull([0.7, 0.3]);
            const two = (await kept(tab)).ink;
            expect(two.length === 2 && two[0].k === "pen" && two[0].c === "t0" && two[0].p.length > 8 && two[1].k === "pin", `${name}: line and pin aren't kept: ${JSON.stringify(two).slice(0, 200)}`);
            await press("[data-tool=erase]");
            await pull([0.9, 0.9], [0.7, 0.3]);
            expect((await laid(tab)).ink === 1 && (await kept(tab)).ink[0].k === "pen", `${name}: the rubber leaves the pin, or takes the line`);

            // let go beside the map they are back; undone, they are on it again
            await press("[data-tool=move]");
            await pull([0.5, 0.6], [0.5, 0.9], [0.5, touch ? -0.1 : 1.2], touch ? [0.5, -0.1] : [1.2, 0.5]);
            expect(!(await laid(tab)).on[0] && (await kept(tab)).toks[0].off === 1, `${name}: a hero let go beside the map isn't back`);
            await press("[data-act=undo]");
            const after = await laid(tab);
            expect(after.on[0] && after.ink === 1, `${name}: undone, the hero isn't on the map again`);

            // another hero in a place: who stands elsewhere already changes places
            await tab.waitForTimeout(500);
            await press(".tb-hero[data-i='1']");
            expect(await until(tab, () => document.querySelector("dialog").open && document.querySelectorAll("dialog [data-hero]").length > 11), `${name}: no heroes to choose from`);
            const [mine, other] = [after.names[1], after.names[7]];
            await tab.evaluate((n) => [...document.querySelectorAll("dialog [data-hero]")].find((b) => b.textContent === n).click(), other);
            const swapped = (await laid(tab)).names;
            expect(swapped[1] === other && swapped[7] === mine && new Set(swapped).size === 12, `${name}: ${other} for ${mine} gives ${swapped}`);

            // it is all there the next time, and nothing of it woke the room
            const was = await laid(tab), quiet = await rest(tab, 300);
            expect(!quiet.draws && !quiet.turns, `${name}: the table keeps the room awake`);
            await tab.reload();
            await there(tab);
            await room(tab);
            expect(JSON.stringify(await laid(tab)) === JSON.stringify(was), `${name}: the plan isn't the same after a reload`);
            expect(!asked().some((n) => /^\/api\//.test(n)), `${name}: the table asks the API: ${asked().filter((n) => /^\/api\//.test(n))}`);
            expect(!errors.length, `${name}: ${errors}`);
            await own.close();

        };

        // a plan drawn in the three.js office: every hero and line where it was, and not a letter of it changed by looking at it
        const old = async () => {

            const {tab, own, errors} = await open({size: [1200, 750]}), known = await tab.evaluate(() => [...document.querySelectorAll(".tb-hero")].map((b) => Number(b.dataset.hero)));
            await own.close();
            const plan = {toks: PLAN.toks.map((t, i) => ({...t, h: known[(i + 3) % 12]})), ink: PLAN.ink}, v = await open({size: [1200, 750]}, plan);
            await room(v.tab);
            await there(v.tab);
            const got = await laid(v.tab), heroes_ = await v.tab.evaluate(() => [...document.querySelectorAll(".tb-hero")].sort((a, b) => a.dataset.i - b.dataset.i).map((b) => Number(b.dataset.hero)));
            expect(got.ink === 5 && plan.toks.every((t, i) => got.on[i] && Math.hypot(got.on[i][0] - t.x, got.on[i][1] - t.y) < 0.003 && heroes_[i] === t.h), `an old plan opens changed: ${JSON.stringify(got)}`);
            expect(JSON.stringify(await kept(v.tab)) === JSON.stringify(plan), "looking at an old plan changes what is kept");
            // everyone off the map, and back
            await v.tab.click("[data-act=heroes]");
            expect((await laid(v.tab)).on.every((x) => !x) && (await kept(v.tab)).toks.every((t, i) => t.off && t.h === plan.toks[i].h), "Clear heroes leaves some");
            await v.tab.keyboard.press("Control+z");
            expect(JSON.stringify(await kept(v.tab)) === JSON.stringify(plan), "Ctrl+Z doesn't bring the old plan back whole");
            // the room has its own word on where the map lies: the window's size changes, and it follows
            await v.tab.setViewportSize({width: 800, height: 1000});
            await rest(v.tab, 0);
            const small = await laid(v.tab);
            expect(small.on.every((p, i) => Math.hypot(p[0] - got.on[i][0], p[1] - got.on[i][1]) < 0.004), "in another window the heroes stand elsewhere");
            expect(!errors.length && !v.errors.length, `old: ${[...errors, ...v.errors]}`);
            await v.own.close();

        };

        // from the board by its lead, everything by the keyboard, and Escape back
        const keys = async () => {

            const {tab, own, errors} = await open({size: [1200, 750]}, null, "#/"), on = () => tab.evaluate(() => (document.activeElement.className || document.activeElement.tagName).toString());
            await room(tab);
            await tab.click('[data-clue="board"]');
            expect(await there(tab) && await place(tab, "table"), "the board's lead doesn't end at the map");
            await rest(tab, 0);
            expect(await on() === "H2", `the keyboard is on ${await on()}, not on the title`);
            await tab.locator(".tb-hero[data-i='2']").focus();
            await tab.keyboard.press("ArrowUp");
            await tab.keyboard.press("Shift+ArrowUp");
            await tab.keyboard.press("ArrowRight");
            const one = await laid(tab);
            expect(one.on[2] && /ms-piece/.test(await on()), `the arrow keys don't bring a hero onto the map: ${await on()}`);
            await tab.keyboard.press("Delete");
            expect(!(await laid(tab)).on[2] && /tb-hero/.test(await on()), "Delete doesn't take a hero off the map");
            await tab.keyboard.press("Enter");
            expect(await until(tab, () => document.querySelector("dialog").open && document.activeElement.matches("[data-hero][aria-current]")), "Enter doesn't open the choice at who is there");
            await tab.keyboard.press("Escape");
            await tab.waitForTimeout(100);
            expect(await tab.evaluate(() => !document.querySelector("dialog").open && location.hash === "#/board") && /tb-hero/.test(await on()), "Escape in the choice leaves the table too, or loses the keyboard");
            // Escape with a hero in the hand puts them back
            const s = await tab.locator(".tb-hero[data-i='3']").boundingBox(), m = await tab.locator(".tb-map").boundingBox();
            await tab.mouse.move(s.x + 20, s.y + 20);
            await tab.mouse.down();
            await tab.mouse.move(m.x + 200, m.y + 200, {steps: 3});
            await tab.keyboard.press("Escape");
            await tab.mouse.up();
            expect(!(await laid(tab)).on[3] && await tab.evaluate(() => location.hash === "#/board" && !document.querySelector(".pulling")), "Escape doesn't let go of a hero");
            await tab.keyboard.press("Escape");
            expect(await place(tab, "board") && await until(tab, () => !document.querySelector(".tb").checkVisibility()), "Escape doesn't lead to the board, or the map stays there");
            expect(!errors.length, `keys: ${errors}`);
            await own.close();

        };

        // without 3D, and when the room goes
        const alone = async () => {

            const flat = await open({more: "&nogl"}, PLAN);
            expect(!flat.asked().some((n) => /\/engine\/|index\.pck/.test(n)) && (await laid(flat.tab)).ink === 5, "without 3D there is no map table, or the engine is fetched");
            await flat.own.close();
            // no numbers at all: the map and the lines are there, and it says why nobody else is
            now.missing = /^\/raw\//;
            const bare = await visit("#/board", {more: "&nogl"});
            expect(await until(bare.tab, () => /No heroes came in/.test(document.querySelector(".tb > p")?.textContent) && /map|svg/.test(getComputedStyle(document.querySelector(".ms-streets")).backgroundImage)), "without numbers the map table doesn't say why nobody is there");
            now.missing = null;
            await bare.own.close();
            const lost = await open({size: [1000, 625]}, PLAN);
            await room(lost.tab);
            await there(lost.tab);
            await lost.tab.evaluate(() => document.querySelector("#office canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
            expect(await room(lost.tab, "gone") && await lost.tab.evaluate(() => document.querySelector(".tb-map").checkVisibility({visibilityProperty: true, opacityProperty: true}) && /gradient/.test(getComputedStyle(document.querySelector(".tb")).backgroundImage)), "when the room is lost the map goes with it");
            expect(!flat.errors.length && !lost.errors.length, `alone: ${[...flat.errors, ...lost.errors]}`);
            await lost.own.close();

        };

        // SOME=wide,phone,tall,low,small,old,keys,alone takes fewer
        const all = {wide: () => draws([1440, 900], false), phone: () => draws([390, 844], true), tall: () => draws([768, 1024], true), low: () => draws([844, 390], true), small: () => draws([1000, 625], false), old, keys, alone};
        for(const [name, f] of Object.entries(all))
            if(!process.env.SOME || process.env.SOME.split(",").includes(name))
                await f();

    },
    // a match on the map table: links of its file land on their second with the heroes marked and Back returns to the sheet; one press on the timeline goes to
    // any second; it plays, holds and jumps by mouse, finger and keyboard; a crowd comes apart; the room sleeps meanwhile; a moment becomes the plan
    async match() {

        const FILE = "#/match/110000005", until = (tab, f, arg) => tab.waitForFunction(f, arg, {timeout: 15000}).then(() => true, () => false);
        const there = (tab) => until(tab, () => (document.body.dataset.at === "table" || document.body.dataset.room !== "ready") && !!document.querySelector(".mp:not(.bent, .away, .none) .mp-hero img"));
        const at = (tab) => tab.evaluate(() => {

            const m = document.querySelector(".mp .tb-map").getBoundingClientRect(), [a, b] = document.querySelector(".mp-now b").textContent.split(":").map(Number);
            const pieces = [...document.querySelectorAll(".mp .ms-piece:not(.off)")].map((p) => {

                const r = p.querySelector("i").getBoundingClientRect();
                return {x: r.x + r.width / 2, y: r.y + r.height / 2, s: r.width, team: +p.classList.contains("t1"), dead: p.classList.contains("dead"), in: r.x > m.x - 2 && r.right < m.right + 2 && r.y > m.y - 2 && r.bottom < m.bottom + 2};

            });
            // how near the two nearest are, as a share of what they need
            const close = Math.min(9, ...pieces.flatMap((p, i) => pieces.slice(0, i).map((q) => Math.hypot((p.x - q.x) / 0.94, (p.y - q.y) / 1.16) / ((p.s + q.s) / 2))));
            return {t: a * 60 + b, on: Number(new URLSearchParams(location.hash.split("?")[1]).get("t") || 0), pieces: pieces.length, close, out: pieces.filter((p) => !p.in).length, marked: document.querySelectorAll(".mp-hero[aria-pressed=true]").length,
                words: document.querySelector(".mp-now span").textContent, dead: document.querySelectorAll(".mp-hero.dead").length, alive: [0, 1].map((k) => +document.querySelector(`[data-r=a${k}]`).textContent)};

        });
        const open = async (size, touch, hash, more = "") => {

            const own = await browser.newContext({viewport: {width: size[0], height: size[1]}, hasTouch: touch});
            return visit(hash, {size, context: own, more});

        };

        const plays = async (size, touch) => {

            const name = `${size.join("x")}${touch ? " by finger" : ""}`, {tab, own, errors} = await open(size, touch, FILE + "?tab=fights"), press = (css) => (touch ? tab.tap(css) : tab.click(css));
            expect(await room(tab) && await place(tab, "desk") && await paper(tab, ".ms-at"), `${name}: no fights in the match's file`);
            await rest(tab, 0);
            const link = await tab.evaluate(() => (document.querySelector(".folder-sheet .ms-at").scrollIntoView({block: "center"}), document.querySelector(".folder-sheet .ms-at").getAttribute("href"))), q = new URLSearchParams(link.split("?")[1]);
            await press(".folder-sheet .ms-at");
            expect(await there(tab), `${name}: a fight's time doesn't lead to the map`);
            await rest(tab, 0);
            const one = await at(tab);
            expect(one.t === Number(q.get("t")) && one.marked === q.get("m").split(".").length, `${name}: the link to ${q} lands at ${one.t} with ${one.marked} marked`);
            const over = await tab.evaluate(() => [...document.querySelectorAll(".mp > :not(.sr-only), .mp button:not(.ms-piece)")].filter((el) => {

                const b = el.getBoundingClientRect();
                return el.checkVisibility() && (b.x < -1 || b.right > innerWidth + 1 || b.y < -1 || b.bottom > innerHeight + 1);

            }).map((el) => el.className || el.textContent).concat([...document.querySelectorAll(".mp-keys button, .mp-hero, .mp-plan, .mp .ls-back")].filter((el) => el.offsetHeight < 39 || el.offsetWidth < 39).map((el) => `small: ${el.className} ${el.textContent} ${el.offsetWidth} x ${el.offsetHeight}`)));
            expect(!over.length, `${name}: ${over}`);

            // one press goes anywhere: from the hand to all of it laid out, script, style and layout, without what the canvas costs drawn in software
            const box = await tab.locator(".mp-graph").boundingBox(), end = await tab.evaluate(() => +document.querySelector(".mp-graph").getAttribute("aria-valuemax"));
            const spot = (k) => [box.x + box.width * k, box.y + box.height * 0.4];
            await (touch ? tab.touchscreen.tap(...spot(0.6)) : tab.mouse.click(...spot(0.6)));
            await tab.waitForTimeout(400);
            const two = await at(tab);
            expect(Math.abs(two.t - end * 0.6) <= end / box.width + 1 && two.on === two.t, `${name}: a press at 60% of ${end} s lands at ${two.t}, the address says ${two.on}`);
            const took = await tab.evaluate(async () => {

                const el = document.querySelector(".mp-graph"), b = el.getBoundingClientRect(), all = [], bad = [];
                const send = (type, x) => el.dispatchEvent(new PointerEvent(type, {pointerId: 1, clientX: x, clientY: b.y + 20, bubbles: true}));
                el.setPointerCapture = () => {};
                for(let i = 0; i < 150; i++) {

                    const x = b.x + b.width * ((i * 0.618) % 1), from = performance.now();
                    send("pointerdown", x);
                    send("pointerup", x);
                    document.body.offsetHeight;
                    all.push(performance.now() - from);
                    if(i % 15 === 0)
                        await new Promise((r) => requestAnimationFrame(r));

                }
                delete el.setPointerCapture;
                all.sort((x, y) => x - y);
                return {half: all[75], worst: all.at(-1), bad};

            });
            console.log(`${name}: any second is there after ${took.half.toFixed(1)} ms (worst of 150: ${took.worst.toFixed(1)})`);
            expect(took.worst < 50, `${name}: a second takes ${took.worst.toFixed(1)} ms`);

            // all through the match everyone who is seen is on the map, and nobody covers another
            const all = [];
            for(let i = 0; i <= 24; i++) {

                await tab.evaluate(([k]) => {

                    const el = document.querySelector(".mp-graph"), b = el.getBoundingClientRect();
                    el.setPointerCapture = () => {};
                    for(const type of ["pointerdown", "pointerup"])
                        el.dispatchEvent(new PointerEvent(type, {pointerId: 1, clientX: b.x + b.width * k, clientY: b.y + 20, bubbles: true}));
                    delete el.setPointerCapture;

                }, [i / 24]);
                all.push(await at(tab));

            }
            const near = Math.min(...all.map((x) => x.close));
            expect(all.every((x) => !x.out && x.alive[0] + x.alive[1] + x.dead === 12) && near > 0.75, `${name}: in a crowd two stand at ${near.toFixed(2)} of the room they need, or someone is off the map: ${JSON.stringify(all.find((x) => x.out || x.alive[0] + x.alive[1] + x.dead !== 12))}`);

            // it plays, with a picture for each of the screen's, holds, and the room sleeps
            await press(".mp-keys [data-jump='-1']");
            await tab.waitForTimeout(300);
            await press("[data-speed='30']");
            await (touch ? tab.touchscreen.tap(...spot(0.3)) : tab.mouse.click(...spot(0.3)));
            await rest(tab, 0);
            const from = await at(tab), was = await drawn(tab);
            await tab.evaluate(() => {

                window.pace = [];
                let last = 0;
                const real = window.requestAnimationFrame;
                window.requestAnimationFrame = (f) => real((t) => {

                    const a = performance.now();
                    f(t);
                    pace.push([t - last, performance.now() - a]);
                    last = t;

                });

            });
            await press("[data-act=play]");
            await tab.waitForTimeout(3000);
            await press("[data-act=play]");
            await tab.waitForTimeout(350);
            const to = await at(tab), now_ = await drawn(tab), pace = (await tab.evaluate(() => pace)).slice(2, -1), work = pace.map((x) => x[1]).sort((a, b) => a - b), gaps = pace.map((x) => x[0]).sort((a, b) => a - b);
            console.log(`${name}: ${pace.length} pictures in 3 s, one every ${gaps[gaps.length >> 1].toFixed(1)} ms (one in twenty after ${gaps[Math.floor(gaps.length * 0.95)].toFixed(1)}); its script takes ${work[work.length >> 1].toFixed(2)} ms of each (one in a hundred ${work[Math.floor(work.length * 0.99)].toFixed(1)})`);
            expect(to.t - from.t > 45 && to.t - from.t < 110 && to.on === to.t, `${name}: 3 s at 30 times bring it from ${from.t} to ${to.t}, the address says ${to.on}`);
            expect(now_.draws === was.draws, `${name}: the room draws while the match plays`);
            expect(work[Math.floor(work.length * 0.95)] < 6, `${name}: the script of a picture takes ${work[Math.floor(work.length * 0.95)].toFixed(1)} ms`);
            await tab.waitForTimeout(300);
            expect((await at(tab)).t === to.t, `${name}: it goes on after Pause`);

            // who is pressed is marked, on the map as well
            const count = to.marked;
            await press(".mp-hero");
            expect(Math.abs((await at(tab)).marked - count) === 1 && await tab.evaluate(() => document.querySelectorAll(".mp .ms-piece.marked").length === document.querySelectorAll(".mp-hero[aria-pressed=true]").length), `${name}: a hero pressed isn't marked`);

            // back to the sheet it came from, by the arrow; and by the browser after going forward again
            await tab.waitForTimeout(350);
            const long = await tab.evaluate(() => history.length);
            await press(".mp .ls-back");
            expect(await until(tab, (h) => location.hash === h && document.querySelector(".at-desk .folder-sheet .ms-at")?.checkVisibility(), FILE + "?tab=fights"), `${name}: the arrow doesn't lead back to the fights: ${await tab.evaluate(() => location.hash)}`);
            expect(await tab.evaluate(() => history.length) === long && await until(tab, () => !document.querySelector(".mp").checkVisibility()), `${name}: Back makes the history longer, or leaves the map there`);
            await tab.goForward();
            expect(await there(tab) && (await at(tab)).t === to.t, `${name}: forward doesn't lead to the second it was left at`);
            await tab.goBack();
            expect(await until(tab, (h) => location.hash === h, FILE + "?tab=fights"), `${name}: the browser's Back doesn't return to the file`);
            expect(!errors.length, `${name}: ${errors}`);
            await own.close();

        };

        // opened by its address, everything by the keyboard
        const keys = async () => {

            const {tab, own, errors} = await open([1200, 750], false, FILE + "?tab=board&t=300&c=fights&m=1.7&f=fights"), t = async () => (await at(tab)).t;
            expect(await room(tab) && await there(tab), "an address of a match's Board doesn't open the map");
            await rest(tab, 0);
            expect(await t() === 300 && (await at(tab)).marked === 2 && /^The fight you opened, 5:00$/.test(await tab.textContent(".mp-story")), "the address's second, heroes or finding is lost");
            await tab.keyboard.press("ArrowRight");
            await tab.keyboard.press("Shift+ArrowRight");
            expect(await t() === 311, `the arrow keys go to ${await t()}, not 311`);
            await tab.keyboard.press("PageDown");
            const next = await t();
            await tab.keyboard.press("PageUp");
            expect(next > 311 && await t() < next, `Page down and up: ${next}, ${await t()}`);
            await tab.keyboard.press("End");
            expect(/wins the match|souls|Fight|falls|takes/.test((await at(tab)).words), `at the end it says "${(await at(tab)).words}"`);
            await tab.keyboard.press("Home");
            expect(await t() === 0, "Home doesn't go to the start");
            await tab.keyboard.press(" ");
            await tab.waitForTimeout(700);
            expect(await tab.evaluate(() => document.querySelector("[data-act=play]").getAttribute("aria-label")) === "Pause", "Space doesn't play");
            await tab.keyboard.press(" ");
            const held = await t();
            await tab.waitForTimeout(400);
            expect(held > 0 && await t() === held && await tab.evaluate(() => document.querySelector(".mp-graph").getAttribute("aria-valuetext").startsWith(document.querySelector(".mp-now b").textContent)), "Space doesn't hold, or the slider says another time");
            await tab.keyboard.press("Escape");
            expect(await until(tab, (h) => location.hash === h && document.querySelector(".at-desk .folder-sheet .page"), FILE + "?tab=fights"), "Escape doesn't lead to the file");
            expect(!errors.length, `keys: ${errors}`);
            await own.close();

        };

        // a moment becomes the plan, and Undo brings the old plan back
        const planned = async () => {

            const own = await browser.newContext({viewport: {width: 1200, height: 750}});
            await own.addInitScript((p) => localStorage.getItem("dl-board-v1") ?? localStorage.setItem("dl-board-v1", p), JSON.stringify(PLAN));
            const {tab, errors} = await visit(FILE + "?tab=board&t=200", {context: own, more: "&nogl"}), kept = () => tab.evaluate(() => JSON.parse(localStorage.getItem("dl-board-v1")));
            expect(await there(tab), "no match without 3D");
            const old = await kept();
            await tab.click(".mp-plan");
            expect(await until(tab, () => location.hash === "#/board" && document.querySelectorAll(".tb:not(.mp) .ms-piece:not(.off)").length && !document.querySelector(".mp").checkVisibility()), "Plan from here doesn't open the plan");
            const plan = await kept();
            expect(plan.toks.length === 12 && !plan.ink.length && plan.toks.filter((x) => !x.off).length > 6, `the moment isn't the plan: ${JSON.stringify(plan).slice(0, 200)}`);
            await tab.click("[data-act=undo]");
            const again = await kept();
            expect(JSON.stringify(again.ink) === JSON.stringify(old.ink) && again.toks.every((x, i) => Math.abs(x.x - old.toks[i].x) < 0.001 && !x.off), "Undo doesn't bring the old plan back");
            await tab.goBack();
            expect(await until(tab, () => document.querySelector(".mp:not(.away)") && !document.querySelector(".tb:not(.mp)").checkVisibility()), "Back from the plan doesn't lead to the match");
            expect(!errors.length, `plan: ${errors}`);
            await own.close();

        };

        // a match nobody knows says so on its sheet; and when the room is lost the match stays
        const alone = async () => {

            const none = await open([1000, 700], false, "#/match/99999999?tab=board&t=5", "&nogl");
            expect(await until(none.tab, () => /does not have this match|couldn't be fetched/.test(document.querySelector(".folder-sheet").textContent) && document.querySelector(".folder-sheet").checkVisibility() && !document.querySelector(".mp:not(.gone)")), "a match nobody knows isn't told on its Board");
            await none.own.close();
            const lost = await open([1000, 625], false, FILE + "?tab=board&t=600");
            await room(lost.tab);
            await there(lost.tab);
            await lost.tab.evaluate(() => document.querySelector("#office canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
            expect(await room(lost.tab, "gone") && await there(lost.tab) && (await at(lost.tab)).pieces > 6, "when the room is lost the match goes with it");
            expect(!none.errors.length && !lost.errors.length, `alone: ${[...none.errors, ...lost.errors]}`);
            await lost.own.close();

        };

        // SOME=wide,phone,tall,low,keys,planned,alone takes fewer
        const all = {wide: () => plays([1440, 900], false), phone: () => plays([390, 844], true), tall: () => plays([768, 1024], true), low: () => plays([844, 390], true), keys, planned, alone};
        for(const [name, f] of Object.entries(all))
            if(!process.env.SOME || process.env.SOME.split(",").includes(name))
                await f();

    },
    async desk() {

        const until = (tab, f, arg) => tab.waitForFunction(f, arg, {timeout: 15000}).then(() => true, () => false);
        const open = (tab) => until(tab, () => document.querySelector(".at-desk .page[data-sheet]") && !document.querySelector(".pl-file.carried") && document.body.dataset.at === "desk");
        const box = (tab) => tab.evaluate(() => [".folder-sheet", ".folder-cover"].map((s) => document.querySelector(s).getBoundingClientRect().toJSON()));
        const laid = (tab, n) => until(tab, (n) => document.querySelectorAll(".cab-tab.laid").length === n, n);
        // with the ink off: the room's own paper is as large as the page's and right under it (bright inside its edge, darker outside)
        const under = async (tab) => {

            const style = await tab.addStyleTag({content: ".plain { opacity: 0 !important } .office::before, .office::after { display: none }"});
            const png = (await tab.screenshot()).toString("base64");
            await style.evaluate((el) => el.remove());
            return tab.evaluate(async (data) => {

                const picture = await createImageBitmap(await (await fetch("data:image/png;base64," + data)).blob());
                const c = new OffscreenCanvas(picture.width, picture.height).getContext("2d");
                c.drawImage(picture, 0, 0);
                const all = c.getImageData(0, 0, picture.width, picture.height), k = picture.width / innerWidth, el = document.querySelector(".folder-sheet");
                const t = getComputedStyle(el).transform, m = t === "none" ? new DOMMatrix() : new DOMMatrix(t), w = el.offsetWidth, h = el.offsetHeight;
                const light = (x, y) => {

                    const p = m.transformPoint(new DOMPoint(x, y)), at = [p.x / p.w + el.offsetLeft, p.y / p.w + el.offsetTop];
                    return at[0] < 0 || at[1] < 0 || at[0] >= innerWidth || at[1] >= innerHeight ? null : all.data[(Math.round(at[1] * k) * all.width + Math.round(at[0] * k)) * 4];

                };
                const off = [];
                for(let i = 1; i < 10; i++)
                    for(const [name, inside, outside] of [["left", [6, h * i / 10], [-7, h * i / 10]], ["right", [w - 6, h * i / 10], [w + 7, h * i / 10]], ["top", [w * i / 10, 6], [w * i / 10, -7]], ["bottom", [w * i / 10, h - 6], [w * i / 10, h + 7]]]) {

                        const a = light(...inside), b = light(...outside);
                        if(a !== null && b !== null && a < b + 25)
                            off.push(`${name} ${i}: ${a} inside, ${b} outside`);

                    }
                // (on the right the folder's tab sticks out along half of it)
                const right = off.filter((x) => x.startsWith("right"));
                return right.length > 5 ? off : off.filter((x) => !right.includes(x));

            }, png);

        };

        // out of the drawer by mouse, read, turned to other sheets, and back into its place
        const drawer = async (size) => {

            const name = size.join("x"), {tab, own, errors} = await visit("#/players/anem", {size, hasTouch: size[0] < 600});
            await room(tab);
            expect(await laid(tab, 12), `${name}: no twelve folders`);
            await rest(tab, 0);
            const third = await tab.locator(".cab-tab").nth(3).boundingBox();
            await tab.evaluate(() => (seen.file = {}, seen.click = performance.now()));
            await tab.mouse.click(third.x + third.width / 2, third.y + third.height / 2);
            expect(await until(tab, () => seen.file.open) && await open(tab), `${name}: the file doesn't open on the desk`);
            const t = await tab.evaluate(() => [seen.file.read - seen.click, seen.file.open - seen.click]);
            console.log(`${name}: a file can be read ${(t[0] / 1000).toFixed(2)} s after the click, and its folder is open after ${(t[1] / 1000).toFixed(2)} s`);
            expect(t[0] <= t[1] + 1, `${name}: the folder is open before the paper can be read: ${t}`);
            expect(await tab.evaluate(() => document.activeElement.matches(".folder-sheet h2")), `${name}: the keyboard isn't on the file's heading`);
            let still = await rest(tab, 500);
            expect(!still.draws && !still.turns, `${name}: an open file keeps the room awake: ${JSON.stringify(still)}`);
            const off = await under(tab), [sheet, cover] = await box(tab);
            expect(!off.length, `${name}: the paper of the room isn't under the page's: ${off.slice(0, 4)}`);
            expect(sheet.x >= 0 && sheet.right <= size[0] && sheet.bottom <= size[1] && sheet.width >= Math.min(size[0] * 0.44, 380), `${name}: the sheet is ${JSON.stringify(sheet)}`);
            expect(size[0] < 900 ? !cover.width : cover.width > 300 && cover.right < sheet.x, `${name}: the card is ${JSON.stringify(cover)}`);
            await tab.screenshot({path: path.join(shots, `desk-${size[0]}.png`)});
            await tab.evaluate(() => (document.querySelector(".folder-sheet").scrollTop = 120));
            expect(await tab.evaluate(() => document.querySelector(".folder-sheet").scrollTop > 60 && scrollY === 0), `${name}: the sheet doesn't scroll by itself`);
            // a tab stays in the file: one step back is the drawer
            await tab.click('.index-tabs a:has-text("Heroes")');
            expect(await until(tab, () => /tab=heroes/.test(location.hash) && document.querySelector(".folder-sheet").dataset.sheet === "heroes"), `${name}: the tab doesn't turn the page`);
            await tab.click(".desk-back");
            expect(await until(tab, () => location.hash === "#/players/anem") && await laid(tab, 12), `${name}: put away, there aren't twelve folders again`);
            expect(await until(tab, () => document.activeElement.dataset.id === "1003"), `${name}: the keyboard isn't on the folder that was open`);
            await rest(tab, 0);
            const again = await tab.locator(".cab-tab").nth(3).boundingBox();
            expect(Math.abs(again.y - third.y) < 12, `${name}: the folder isn't back in its place`);
            expect(!errors.length, `${name}: ${errors}`);
            await own.close();

        };

        // the player's first screen: how good they are, and with whom, without scrolling; nothing cut off on any sheet
        const first = async (size) => {

            now.pictures = true;
            const name = size.join("x"), {tab, own, errors} = await visit("#/player/1002", {size, more: "&nogl", pictures: true});
            expect(await until(tab, () => document.body.dataset.file === "ready" && document.querySelector(".case-big")), `${name}: no first screen`);
            await tab.addStyleTag({content: `.pl-nav, .as-of { display: none } .plain { padding: 54px 8px !important }`});
            const got = await tab.evaluate(async () => {

                await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
                const box = (el) => el.getBoundingClientRect(), scale = document.querySelector(".case-scale"), size = (el) => parseFloat(getComputedStyle(el).fontSize);
                const art = [...document.querySelectorAll(".case-cover img, .case-art")].filter((i) => i.offsetWidth), big = size(document.querySelector(".case-big"));
                const written = [...document.querySelectorAll(".case *")].filter((el) => el.offsetWidth && [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()));
                return {rows: scale.querySelectorAll("li").length, low: box(scale).bottom, scores: [...scale.querySelectorAll("strong")].every((x) => /^\d+$/.test(x.textContent)),
                    art: art.map((i) => [i.naturalWidth, Math.abs(i.offsetWidth / i.offsetHeight - 280 / 380) < 0.02]), big, others: Math.max(...written.filter((el) => !el.matches(".case-big")).map(size)), least: Math.min(...written.map(size))};

            });
            expect(got.rows === 5 && got.scores && got.low <= size[1], `${name}: the score and five heroes aren't on the first screen: ${JSON.stringify(got)}`);
            expect(got.art.length === 1 && got.art[0][0] === 280 && got.art[0][1], `${name}: the hero isn't there once and whole: ${JSON.stringify(got.art)}`);
            expect(got.big >= 1.9 * got.others && got.least >= 12, `${name}: letters from ${got.least} px, the largest ${got.big} against ${got.others}`);
            // each other sheet answers its question at its top, in the largest letters there are, and what it folds away opens
            for(const sheet of ["", "?tab=heroes", "?tab=performance", "?tab=laning", "?tab=analysis", "?tab=economy", "?tab=builds"]) {

                await tab.evaluate((q) => (location.hash = "#/player/1002" + q), sheet);
                await until(tab, (q) => document.querySelector(".index-tabs [aria-current]")?.hash === "#/player/1002" + q && !document.querySelector(".case > .pending, .page > .pending"), sheet);
                const wrong = await tab.evaluate(() => {

                    const paper = document.querySelector(".folder-sheet"), nav = document.querySelector(".index-tabs").getBoundingClientRect(), on = document.querySelector(".index-tabs [aria-current]").getBoundingClientRect();
                    return {wide: Math.max(document.documentElement.scrollWidth - innerWidth, paper.scrollWidth - paper.clientWidth), tab: on.left < nav.left - 1 || on.right > nav.right + 1};

                });
                expect(wrong.wide <= 1 && !wrong.tab, `${name} ${sheet || "overview"}: too wide, or its tab out of sight: ${JSON.stringify(wrong)}`);
                const top = await tab.evaluate(() => {

                    const size = (el) => parseFloat(getComputedStyle(el).fontSize), seen = [...document.querySelectorAll(".page *")].filter((el) => el.offsetWidth && !el.closest("details:not([open]) > :not(summary)") && [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()));
                    const answer = document.querySelector(".page .case-big, .case-usual strong"), folds = document.querySelectorAll(".page details").length;
                    document.querySelectorAll(".page details").forEach((d) => (d.open = true));
                    const paper = document.querySelector(".folder-sheet"), wide = paper.scrollWidth - paper.clientWidth;
                    document.querySelectorAll(".page details").forEach((d) => (d.open = false));
                    return {low: answer?.getBoundingClientRect().bottom, large: answer && size(answer), others: Math.max(...seen.filter((el) => el !== answer && !answer?.contains(el)).map(size)), least: Math.min(...seen.map(size)), folds, wide};

                });
                // (the fake player has no lanes)
                expect(sheet === "?tab=laning" || top.low < size[1] / 2 && top.large > 1.1 * top.others && top.least >= 12, `${name} ${sheet || "overview"}: no large answer at its top: ${JSON.stringify(top)}`);
                expect(top.wide <= 1 && (top.folds || !/heroes|builds/.test(sheet)), `${name} ${sheet || "overview"}: nothing folded, or too wide when it is open: ${JSON.stringify(top)}`);

            }
            expect(!errors.length, `${name}: ${errors}`);
            await own.close();
            now.pictures = false;

        };

        // the other sheets' script doesn't come: the sheet says so, and asks again
        const lost = async () => {

            now.missing = /\/sheets\.\w+\.js$/;
            const {tab, own} = await visit("#/player/1002?tab=economy", {more: "&nogl"});
            expect(await until(tab, () => document.querySelector(".page .retry")), "a sheet whose script is gone doesn't say so");
            await tab.evaluate(() => (location.hash = "#/player/1002"));
            expect(await until(tab, () => document.querySelector(".page .case-games")), "without the other sheets' script the first one is gone too");
            now.missing = null;
            await tab.evaluate(() => (location.hash = "#/player/1002?tab=economy"));
            await until(tab, () => document.querySelector(".page .retry"));
            await tab.click(".page .retry");
            expect(await until(tab, () => /souls/.test(document.querySelector(".page .case-lead strong")?.textContent)), "a sheet asked for again doesn't come");
            await own.close();
            // the same for a match: its first sheet stands without them
            now.missing = /\/matchsheets\.\w+\.js$/;
            const match = await visit("#/match/110000005?tab=fights", {more: "&nogl"});
            expect(await until(match.tab, () => document.querySelector(".page .retry")), "a match's sheet whose script is gone doesn't say so");
            await match.tab.evaluate(() => (location.hash = "#/match/110000005"));
            expect(await until(match.tab, () => document.querySelector(".page .mf-player")), "without the other sheets' script a match's first one is gone too");
            now.missing = null;
            await match.tab.evaluate(() => (location.hash = "#/match/110000005?tab=fights"));
            await until(match.tab, () => document.querySelector(".page .retry"));
            await match.tab.click(".page .retry");
            expect(await until(match.tab, () => document.querySelector(".page .ms-fightlist")), `a match's sheet asked for again doesn't come: ${await match.tab.evaluate(() => document.querySelector(".page").textContent.slice(0, 200))}`);
            await match.own.close();

        };

        // the Builds sheet opened directly: it stands before the other answers are in and doesn't move when they come; the slow times
        // of the same build are asked for only on a press, for that one hero, where the reader is, and once a day
        const buys = async () => {

            for(const size of [[1440, 900], [390, 844]]) {

                const name = `${size.join("x")}, Builds`, {tab, own, errors} = await visit("#/player/1002?tab=builds", {size, more: "&nogl"});
                let lookups = 0;
                tab.on("request", (r) => (lookups += /item-stats/.test(r.url())));
                const lies = () => tab.evaluate(() => [...document.querySelectorAll(".page > *, .case-usual > *")].map((el) => Math.round(el.getBoundingClientRect().top + scrollY)).join());
                expect(await until(tab, () => document.querySelector(".case-usual .case-goods")), `${name}: no build`);
                const before = await lies();
                await until(tab, () => document.body.dataset.file === "ready");
                await tab.waitForTimeout(400);
                expect(await lies() === before, `${name}: the sheet moves as the rest comes: ${before}, then ${await lies()}`);
                expect(!lookups, `${name}: ${lookups} slow lookups before anyone asked`);
                // another of their builds, unfolded
                const link = `.case-fold a[data-turn^="timing-"]`;
                expect(await tab.evaluate(() => [...document.querySelectorAll(".case-fold.faced")].some((d) => d.open = !!d.querySelector(`a[data-turn^="timing-"]`))), `${name}: no other build to hold against the same one`);
                await tab.locator(link).first().scrollIntoViewIfNeeded();
                const [y, hero] = await tab.evaluate((l) => [scrollY, document.querySelector(l).dataset.turn], link);
                await tab.click(link);
                expect(await until(tab, (h) => /in the same order: \d/.test(document.querySelector(`p[data-turn="${h}"]`)?.textContent), hero), `${name}: the times of the same build don't come`);
                const got = await tab.evaluate((h) => ({y: scrollY, open: document.querySelector(`p[data-turn="${h}"]`).closest("details").open, on: document.activeElement.dataset.turn === h, hash: location.hash, asks: document.querySelectorAll(`a[data-turn^="timing-"]`).length,
                    heads: document.querySelector(`p[data-turn="${h}"]`).closest("details").querySelector("thead").textContent}), hero);
                expect(got.y === y && got.open && got.on && got.asks && got.hash === `#/player/1002?tab=builds&timing=${hero.slice(7)}` && /Same build/.test(got.heads), `${name}: after the press: ${JSON.stringify({...got, was: y})}`);
                expect(lookups > 1 && lookups <= 24, `${name}: ${lookups} lookups for one hero`);
                await tab.waitForTimeout(600);
                lookups = 0;
                await tab.goto(at("#/player/1002?tab=builds", "&nogl&again"));
                expect(await until(tab, (h) => /in the same order: \d/.test(document.querySelector(`p[data-turn="${h}"]`)?.textContent), hero) && !lookups, `${name}: the same day they are asked for again: ${lookups}`);
                expect(!errors.length, `${name}: ${errors}`);
                await own.close();

            }

        };

        // the other files' first screens answer their question without scrolling, in the game's own pictures; nothing is cut off on any sheet
        const answers = async (size) => {

            now.pictures = true;
            const name = size.join("x"), {tab, own, errors} = await visit("#/hero/test-hero-3", {size, more: "&nogl", pictures: true});
            const until2 = (css) => until(tab, (c) => document.body.dataset.file === "ready" && document.querySelector(c), css);
            const files = {
                hero: {at: "#/hero/test-hero-3", large: ".case-big", low: [".case-lead .track", ".case-build"], art: size[0] < 900 || size[0] < size[1] ? ".case-art" : ".case-cover img", sheets: ["?tab=against", "?tab=time"]},
                match: {at: "#/match/110000005", large: ".case-head h2", low: [".case-six", ".case-why strong", ".case-swing", ".case-versus"], art: ".case-six img", sheets: ["decided", "mistakes", "fights", "souls", "time", "deaths"].map((k) => "?tab=" + k)},
                item: {at: "#/item/test-item-2", large: ".case-big", low: [".case-lead .track", ".case-figs"], art: null, sheets: ["?sort=vs"]},
            };
            for(const [kind, {at: address, large, low, art, sheets}] of Object.entries(files)) {

                await tab.evaluate((h) => (location.hash = h), address);
                expect(await until2(`.case.${kind} .page`), `${name}: no first screen of a ${kind}`);
                await tab.addStyleTag({content: `.pl-nav, .as-of { display: none } .plain { padding: 54px 8px !important }`});
                const got = await tab.evaluate(async ([large, low, art]) => {

                    const size = (el) => parseFloat(getComputedStyle(el).fontSize), written = [...document.querySelectorAll(".case *")].filter((el) => el.offsetWidth && [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()));
                    const pictures = art ? [...document.querySelectorAll(art)] : [];
                    await Promise.all(pictures.map((i) => i.decode().catch(() => {})));
                    return {low: low.map((c) => document.querySelector(c)?.getBoundingClientRect().bottom ?? "missing"), art: pictures.map((i) => [i.naturalWidth, Math.abs(i.offsetWidth / i.offsetHeight - 280 / 380) < 0.03]),
                        large: size(document.querySelector(large)), others: Math.max(...written.filter((el) => !el.closest(large) && !el.closest("details:not([open]) > :not(summary)")).map(size)), least: Math.min(...written.map(size))};

                }, [large, low, art]);
                expect(got.low.every((y) => y <= size[1]), `${name}: a ${kind}'s answer isn't on the first screen: ${got.low}`);
                expect(got.art.every(([w, whole]) => w === 280 && whole) && got.art.length === (kind === "match" ? 6 : art ? 1 : 0), `${name}: a ${kind}'s pictures: ${JSON.stringify(got.art)}`);
                expect(got.large > got.others && got.least >= 12, `${name}: a ${kind}'s letters go from ${got.least} px, the largest ${got.large} against ${got.others}`);
                for(const sheet of ["", ...sheets]) {

                    await tab.evaluate((h) => (location.hash = h), address + sheet);
                    await tab.waitForTimeout(150);
                    await until2(`.case.${kind} .page`);
                    const wide = await tab.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, document.querySelector(".folder-sheet").scrollWidth - document.querySelector(".folder-sheet").clientWidth));
                    expect(wide <= 1, `${name}: a ${kind}'s ${sheet || "first"} sheet is ${wide} px too wide`);
                    if(kind !== "match" || !sheet)
                        continue;
                    // each of the match's other sheets answers one question at its top, in its largest letters, and what it folds away opens
                    await until(tab, (k) => document.querySelector(".page[data-sheet], .folder-sheet[data-sheet]")?.dataset.sheet === k && document.querySelector(".page .case-big, .page .case-lead"), sheet.slice(5));
                    const top = await tab.evaluate(() => {

                        const size = (el) => parseFloat(getComputedStyle(el).fontSize), seen = [...document.querySelectorAll(".page *")].filter((el) => el.offsetWidth && !el.closest("svg") && !el.closest("details:not([open]) > :not(summary)") && [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()));
                        const answer = document.querySelector(".page .case-big"), folds = [...document.querySelectorAll(".page details")], paper = document.querySelector(".folder-sheet");
                        folds.forEach((d) => (d.open = true));
                        const wide = paper.scrollWidth - paper.clientWidth;
                        folds.forEach((d) => (d.open = false));
                        return {low: answer?.getBoundingClientRect().bottom, large: answer && size(answer), others: Math.max(...seen.filter((el) => el !== answer && !answer?.contains(el)).map(size)), least: Math.min(...seen.map(size)), wide};

                    });
                    expect(top.low < size[1] / 2 && top.large > 1.1 * top.others && top.least >= 12 && top.wide <= 1, `${name}: a match's ${sheet} has no large answer at its top: ${JSON.stringify(top)}`);

                }

            }
            // a player's line opens, stays open when the numbers come in again, and leads to their file
            await tab.evaluate(() => (location.hash = "#/match/110000005"));
            await until2(".mf-player");
            await tab.click(".mf-player summary");
            expect(await tab.evaluate(() => document.querySelector(".mf-player details").open && document.querySelectorAll(".mf-player details[open] .case-goods li").length > 3 && /^#\/player\//.test(document.querySelector(".mf-player .case-links a").getAttribute("href"))), `${name}: a player's line doesn't open`);
            expect(!errors.length, `${name}: ${errors}`);
            await own.close();
            now.pictures = false;

        };

        // on the way the paper lies on the folder too
        const underway = async () => {

            const {tab, own} = await visit("#/players/anem", {size: [1000, 625]});
            await room(tab);
            await laid(tab, 12);
            await rest(tab, 0);
            await tab.evaluate(() => (seen.until = () => document.querySelector(".carried .folder-sheet.laid")));
            await patient(tab);
            expect(await tab.evaluate(() => document.activeElement.dataset.id) === "1000", "a search's address: the keyboard isn't on the first folder");
            await tab.keyboard.press("Enter");
            // (nothing asks for a picture any more once it stops, so this is asked by the clock)
            expect(await tab.waitForFunction(() => seen.stop, null, {timeout: 15000, polling: 100}).then(() => true, () => false), `on the way: no paper to be read: ${await tab.evaluate(() => JSON.stringify([location.hash, document.querySelector(".pl-file").className, document.querySelector(".folder-sheet").className, seen.file, seen.stop]))}`);
            const off = await under(tab);
            expect(off.length < 8, `on the way: the paper isn't on the folder: ${off.length} of 36, ${off.slice(0, 5)}`);
            await own.close();

        };

        // hero, match and item on the same desk; one in the place of the other; an address opened directly doesn't move when the room comes
        const others = async () => {

            now.held = true;
            const {tab, own, errors} = await visit("#/hero/test-hero-3", {size: [1000, 625]});
            expect(await until(tab, () => document.querySelector(".at-desk .page[data-sheet]")), "a hero's address: no paper before the room");
            await tab.evaluate(() => (document.querySelector(".folder-sheet").scrollTop = 90));
            const before = JSON.stringify(await box(tab));
            now.held = false;
            await room(tab);
            expect(await open(tab), "a hero's address: the desk isn't there");
            await rest(tab, 0);
            expect(JSON.stringify(await box(tab)) === before && await tab.evaluate(() => document.querySelector(".folder-sheet").scrollTop === 90), "the paper moves when the room comes");
            let off = await under(tab);
            expect(!off.length, `a hero's address: the room's paper isn't under the page's: ${off.slice(0, 5)}`);
            await tab.screenshot({path: path.join(shots, "desk-hero-1000.png")});
            for(const [hash, css] of [["#/item/test-item-2", ".folder-sheet h2"], ["#/match/110000005", ".mf-player"], ["#/player/1002", ".page[data-sheet]"]]) {

                await tab.evaluate((h) => (seen.file = {}, location.hash = h), hash);
                expect(await until(tab, () => seen.file.open) && await paper(tab, `.at-desk ${css}`), `${hash} in the place of another file doesn't open`);
                await rest(tab, 0);
                await tab.screenshot({path: path.join(shots, `desk-${hash.split("/")[1]}-1000.png`)});

            }
            // Back goes the way it came, Escape too
            expect(await tab.textContent(".desk-back") === "← The file before", "the way back isn't named");
            await tab.waitForTimeout(600);
            await tab.keyboard.press("Escape");
            expect(await until(tab, () => location.hash === "#/match/110000005"), "Escape doesn't go to the file before");
            await tab.evaluate(() => (location.hash = "#/"));
            expect(await place(tab, "board") && await tab.evaluate(() => !document.documentElement.classList.contains("at-desk")), "from a file to the board: the desk's page stays");
            const still = await rest(tab, 500);
            expect(!still.draws && !still.turns, "after the files the room doesn't come to rest");
            // another window: the paper of the room follows
            await tab.evaluate(() => (location.hash = "#/hero/test-hero-3"));
            await open(tab);
            await rest(tab, 0);
            await tab.setViewportSize({width: 1300, height: 700});
            await tab.waitForTimeout(500);
            await rest(tab, 0);
            off = await under(tab);
            expect(!off.length, `another window size: ${off.slice(0, 3)}`);
            // the room lost under an open file: the plain page's layout
            await tab.evaluate(() => document.querySelector("#office canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
            expect(await room(tab, "gone") && await tab.evaluate(() => !document.documentElement.classList.contains("at-desk") && getComputedStyle(document.querySelector(".folder-sheet")).position === "static" && !!document.querySelector(".folder-sheet h2")), "without the room the file isn't on the plain page");
            expect(!errors.length, `others: ${errors}`);
            await own.close();
            // a room that stops in the middle of it holds nothing up
            const stuck = await visit("#/players/anem", {size: [1000, 625]});
            await room(stuck.tab);
            await laid(stuck.tab, 12);
            await stuck.tab.evaluate(() => (seen.stop = true));
            await stuck.tab.evaluate(() => document.querySelector(".cab-tab").click());
            await stuck.tab.waitForTimeout(3000);
            expect(await stuck.tab.evaluate(() => !!document.querySelector(".at-desk .pl-file:not(.carried) .page[data-sheet]")), "a room that stops keeps the paper away");
            await stuck.own.close();
            const calm = await visit("#/players/anem", {size: [1000, 625], reducedMotion: "reduce"});
            await room(calm.tab);
            await laid(calm.tab, 12);
            await calm.tab.evaluate(() => document.querySelector(".cab-tab").click());
            expect(await open(calm.tab) && await calm.tab.evaluate(() => !seen.file.carried), "reduced motion: the folder is carried");
            await calm.own.close();

        };

        // SOME=first,answers,drawer,phone,underway,others takes fewer
        const all = {first: async () => (await first([1440, 900]), await first([390, 844]), await first([1024, 768])), answers: async () => (await answers([1440, 900]), await answers([390, 844]), await answers([1024, 768])), lost, buys, drawer: () => drawer([1440, 900]), phone: () => drawer([390, 844]), low: () => drawer([844, 390]), underway, others};
        for(const [name, f] of Object.entries(all))
            if(!process.env.SOME || process.env.SOME.split(",").includes(name))
                await f();

    },

    // no test of this machine's speed: how long from the last letter typed until every name can be read. The room is drawn in
    // software here, so what a picture takes (`turns`) is far more than on a real machine
    async found() {

        for(const [who, key] of [["Enter right after the last letter", 60], ["half a second later", 500]])
            for(const answer of [100, 400]) {

                now.search = answer;
                const {tab, own} = await visit("#/players", {size: [640, 400]});
                await room(tab);
                await place(tab, "cabinet");
                await rest(tab, 0);
                await tab.keyboard.type("ane", {delay: 90});
                await tab.keyboard.press("m");
                const last = await tab.evaluate(() => (seen.laid = {}, seen.from = seen.turns, performance.now()));
                await tab.waitForTimeout(key);
                await tab.keyboard.press("Enter");
                await tab.waitForFunction(() => document.querySelectorAll(".cab-tab.laid").length === 12, null, {timeout: 15000});
                const t = await tab.evaluate(() => ({laid: seen.laid, turns: seen.turns - seen.from}));
                console.log(`${who}, an answer that takes ${answer} ms: first names ${((Math.min(...Object.values(t.laid)) - last) / 1000).toFixed(2)} s, all ${((t.laid[12] - last) / 1000).toFixed(2)} s after the last letter (${t.turns} pictures)`);
                await own.close();

            }
        now.search = 150;

    },

    async room() {

        const mb = (gzipSync(fs.readFileSync(path.join(site, "deadlock/engine/index.js"))).length + fs.statSync(path.join(site, "deadlock/engine/index.wasm.gz")).size) / 1e6;
        expect(mb < 5.5, `the engine is ${mb.toFixed(2)} MB gzipped`);
        console.log(`engine ${mb.toFixed(2)} MB gzipped, the room ${(fs.statSync(path.join(site, "deadlock/web/index.pck.gz")).size / 1000).toFixed(0)} KB`);

        for(const size of [[1440, 900], [390, 844]]) {

            const w = size[0], {tab, errors, own, asked} = await visit("#/heroes", {size});
            expect(await paper(tab, ".line-sheet table, .line-sheet ol"), `${w}px: no line-up on paper`);
            const early = await tab.evaluate(() => performance.getEntriesByType("resource").filter((r) => /\/(engine|web)\//.test(r.name) && r.startTime < seen.paper).map((r) => r.name));
            expect(!early.length, `${w}px: fetched before the first paper: ${early}`);
            expect(await room(tab), `${w}px: no room`);
            await tab.waitForTimeout(900);
            const s = await look(tab);
            expect(s.colour <= 2, `${w}px: the room isn't grey (${s.colour})`);
            expect(s.brightest > 90 && s.darkest < 40, `${w}px: no light in the room (${s.darkest} to ${s.brightest})`);
            expect(await tab.evaluate(() => {

                const c = document.querySelector("#office canvas"), r = c.getBoundingClientRect();
                return r.width === innerWidth && r.height === innerHeight && c.tabIndex === -1 && getComputedStyle(document.getElementById("office")).opacity === "1";

            }), `${w}px: the canvas doesn't fill the window behind the papers`);
            await tab.screenshot({path: path.join(shots, `godot-heroes-${w}.png`)});
            // the paper is on top: a link on it can be pressed
            await tab.click(".ls-list");
            await tab.click(".pl-up");
            await tab.evaluate(() => (location.hash = "#/players"));
            expect(await place(tab, "cabinet"), `${w}px: the room wasn't told of a click on the page`);
            expect(await paper(tab, ".cab-card.laid"), `${w}px: the search doesn't open in the room`);
            expect(!errors.length, `${w}px: ${errors}`);
            // (engine, its script, the room and its two pictures, and the wall of the line-up, as this is where it opened; and the badges, only since the cabinet)
            expect(asked().filter((n) => /\/(engine|web)\//.test(n)).length === 7 && asked().filter((n) => n.endsWith("/ranks.webp")).length === 1, `${w}px: engine files asked for: ${asked().filter((n) => /\/(engine|web)\//.test(n))}`);
            await own.close();

        }

        // a file that is still on its way comes first: neither the fetching nor the starting holds it up
        now.slow = true;
        const {tab, own, asked} = await visit("#/player/123456");
        await tab.waitForFunction(() => document.body.dataset.file === "loading", null, {timeout: 8000}).catch(() => expect(false, "no player's file on its way"));
        await tab.waitForTimeout(1200);
        expect(!asked().some((n) => /\/(engine|web)\//.test(n)), "the engine is fetched while the first paper still waits");
        now.slow = false;
        expect(await room(tab), "no room after a file that came late");
        await own.close();

    },

    async rest() {

        const {tab, errors, own} = await visit("#/");
        expect(await room(tab), "no room at the board");
        let still = await rest(tab, 3000);
        expect(!still.draws && !still.turns, `at rest: ${still.draws} draws, ${still.turns} turns of the loop in 3 s`);
        const board = await look(tab);
        await tab.screenshot({path: path.join(shots, "godot-board-1440.png")});

        // a walk to the desk and back into rest
        let before = await drawn(tab);
        await tab.evaluate(() => (location.hash = "#/hero/test-hero-3"));
        expect(await paper(tab, '.page[data-sheet], .folder-sheet h2'), "a hero's file doesn't open over the room");
        expect(await place(tab, "desk"), "the camera didn't arrive at the desk");
        let after = await drawn(tab);
        const calls = (after.draws - before.draws) / Math.max(1, after.turns - before.turns);
        console.log(`a walk: ${after.turns - before.turns} pictures, ${calls.toFixed(0)} draw calls each`);
        expect(calls < 60, `${calls.toFixed(0)} draw calls a picture`);
        expect(after.turns - before.turns > 5, `the walk was ${after.turns - before.turns} pictures`);
        still = await rest(tab);
        expect(!still.draws && !still.turns, `after a walk: ${still.draws} draws, ${still.turns} turns in 2 s`);
        const desk = await look(tab);
        expect(desk.light.some((x, i) => Math.abs(x - board.light[i]) > 25), "the desk looks like the board");

        // turned round halfway, the last address wins
        await tab.evaluate(() => (location.hash = "#/"));
        await tab.waitForTimeout(250);
        await tab.evaluate(() => (location.hash = "#/desk"));
        await tab.waitForTimeout(250);
        await tab.evaluate(() => (location.hash = "#/"));
        expect(await place(tab, "board"), "turned round halfway: the board isn't reached");
        await rest(tab, 200);
        const again = await look(tab);
        expect(again.light.every((x, i) => Math.abs(x - board.light[i]) < 4), "back at the board the picture is another one");

        // the pointer over the board leaves the room at rest again; another window size draws, and stops
        await tab.mouse.move(300, 300);
        await tab.mouse.move(900, 500, {steps: 10});
        still = await rest(tab, 500);
        expect(!still.draws && !still.turns, "the pointer keeps the room awake");
        await tab.mouse.move(720, 850);
        await rest(tab, 0);
        before = await drawn(tab);
        await tab.setViewportSize({width: 1000, height: 700});
        await tab.waitForTimeout(500);
        still = await rest(tab);
        after = await drawn(tab);
        expect(after.draws > before.draws && !still.draws && !still.turns, `another window size: ${after.draws - before.draws} draws, then ${still.draws}`);
        expect(await tab.evaluate(() => document.querySelector("#office canvas").width === 1000 * devicePixelRatio), "the canvas keeps the old window's size");
        expect((await look(tab)).brightest > 90, "another window size leaves the room dark");
        expect(!errors.length, `rest: ${errors}`);
        await own.close();

        const calm = await visit("#/", {reducedMotion: "reduce", air: true});
        await room(calm.tab);
        await rest(calm.tab, 100);
        before = await drawn(calm.tab);
        await calm.tab.evaluate(() => (location.hash = "#/desk"));
        await place(calm.tab, "desk");
        after = await drawn(calm.tab);
        expect(after.turns - before.turns <= 6, `reduced motion: a walk of ${after.turns - before.turns} pictures`);
        await calm.own.close();

    },

    async faults() {

        const hang = "window.Godot = () => new Promise(() => {});";
        const cases = {
            "the engine blocked": {missing: /\/engine\//},
            "the room's file missing": {missing: /\/web\//},
            "the room's light missing": {missing: /light\.webp/},
            "a browser that makes pictures up": {noise: true},
            "a browser without WebGL": {blind: true},
            "a broken engine": {instead: {"index.wasm": "not a program"}},
            "a broken room": {instead: {"index.pck": "not a room"}, patience: true},
            "an engine that hangs": {instead: {"engine/index.js": hang}, patience: true},
        };
        for(const [name, fault] of Object.entries(cases)) {

            Object.assign(now, {missing: null, instead: {}}, fault);
            const context = await browser.newContext({viewport: {width: 1440, height: 900}});
            if(fault.noise)
                await context.addInitScript(() => {

                    const real = OffscreenCanvasRenderingContext2D.prototype.getImageData;
                    OffscreenCanvasRenderingContext2D.prototype.getImageData = function(...a) {

                        const got = real.apply(this, a);
                        got.data.forEach((v, i, all) => (all[i] = (i * 97) % 256));
                        return got;

                    };

                });
            if(fault.blind)
                await context.addInitScript(() => {

                    const real = HTMLCanvasElement.prototype.getContext;
                    HTMLCanvasElement.prototype.getContext = function(kind, ...a) {

                        return /webgl/.test(kind) ? null : real.call(this, kind, ...a);

                    };

                });
            // fifteen seconds of patience, in one
            if(fault.patience)
                await context.addInitScript(() => {

                    const real = window.setTimeout;
                    window.setTimeout = (f, ms, ...a) => real(f, ms === 15000 ? 1000 : ms, ...a);

                });
            const warned = [], {tab, errors} = await visit("#/heroes", {context});
            tab.on("console", (m) => warned.push(m.text()));
            expect(await paper(tab, ".line-sheet table, .line-sheet ol"), `${name}: no paper`);
            await tab.waitForFunction(() => document.body.dataset.room !== "ready" && !document.querySelector("#office canvas"), null, {timeout: 8000}).catch(() => {});
            await tab.waitForTimeout(fault.patience ? 2500 : 700);
            await tab.evaluate(() => (location.hash = "#/hero/test-hero-3"));
            expect(await paper(tab, ".folder-sheet h2"), `${name}: the next paper doesn't open`);
            const s = await tab.evaluate(() => ({room: document.body.dataset.room, canvas: !!document.querySelector("#office canvas"), turns: seen.turns}));
            expect(s.room !== "ready" && !s.canvas, `${name}: ${JSON.stringify(s)}`);
            expect(warned.some((x) => x.startsWith("no room:")), `${name}: nothing said in the console (${warned})`);
            expect(!errors.length, `${name}: ${errors}`);
            await tab.waitForTimeout(300);
            expect(await tab.evaluate(() => seen.turns) === s.turns, `${name}: a loop keeps turning`);
            await context.close();

        }
        // the same in a tab nobody looks at: it may only be waiting to be seen
        now.missing = null;
        now.instead = {"engine/index.js": hang};
        const behind = await browser.newContext();
        await behind.addInitScript(() => {

            const real = window.setTimeout;
            window.setTimeout = (f, ms, ...a) => real(f, ms === 15000 ? 500 : ms, ...a);
            Object.defineProperty(document, "hidden", {get: () => !window.looked});

        });
        const unseen = await visit("#/", {context: behind});
        await unseen.tab.waitForSelector("#office canvas", {state: "attached"});
        await unseen.tab.waitForTimeout(1000);
        expect(await unseen.tab.evaluate(() => document.body.dataset.room) === undefined, "a tab in the background gives the room up");
        await unseen.tab.evaluate(() => (window.looked = true, document.dispatchEvent(new Event("visibilitychange"))));
        expect(await room(unseen.tab, "gone"), "a tab looked at again waits for its room for good");
        await behind.close();
        Object.assign(now, {missing: null, instead: {}});

        // the graphics card takes the room away
        const lost = await visit("#/heroes");
        await room(lost.tab);
        await lost.tab.evaluate(() => document.querySelector("#office canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
        expect(await room(lost.tab, "gone"), "a lost graphics card isn't noticed");
        await lost.tab.evaluate(() => (location.hash = "#/hero/test-hero-3"));
        expect(await paper(lost.tab, ".folder-sheet h2") && !lost.errors.length, `after the graphics card was lost: ${lost.errors}`);
        await lost.own.close();

        const flat = await visit("#/heroes", {more: "&nogl"});
        await paper(flat.tab, ".line-sheet table, .line-sheet ol");
        await flat.tab.waitForTimeout(1000);
        expect(!flat.asked().some((n) => /\/(engine|web)\//.test(n)), "?nogl fetches the engine");
        await flat.own.close();

        // a server that marks .gz as a compressed answer: the browser unpacks it
        now.unpacks = true;
        const unpacked = await visit("#/");
        expect(await room(unpacked.tab), "no room from a server that unpacks .gz");
        await unpacked.own.close();
        now.unpacks = false;

    },

    // not a test of this machine's speed: the pictures are drawn in software
    // Every link that ever led to the Deadlock tab (addresses.mjs), each opened on a page of its own: with the room and without it, wide and on a phone.
    // FLAT=1: only without the room, 0: only with it; SIZES=390x844; AT=match: only some; HALF=1 or 2: every other one; SHOOT=1: a picture of each
    async addresses() {

        const seenBy = new Map(), all = ADDRESSES.filter((a, i) => (a.at ?? a.page).includes(process.env.AT || "") && (!process.env.HALF || i % 2 === process.env.HALF % 2));
        // (a name that several accounts have leads to the search for it; the flat site left it out)
        const firsts = (tab, css, from = 0) => tab.evaluate(([css, from]) => [...document.querySelectorAll(css)].slice(from).map((e) => (e.dataset.href || e.getAttribute("href")).split("?")[0]).filter((x) => !x.startsWith("#/players/")).slice(0, 8).join(), [css, from]);
        // what the flat site lists there
        const listed = (a) => seenBy.get(a.at) || seenBy.set(a.at, (async () => {

            const tab = await browser.newPage();
            await tab.goto(`${base}/deadlock/old.html?data=${base}/raw/snapshot.json&api=${base}/api${a.at}`);
            await tab.waitForSelector(a.same[0], {timeout: 30000}).catch(() => {});
            const got = await firsts(tab, a.same[0]);
            await tab.close();
            return got;

        })()).get(a.at);
        // In the page: all of it that is missing
        const look = (want) => {

            const seen = (e) => !e.closest("[hidden], .away, .gone") && getComputedStyle(e).visibility !== "hidden", all = (css) => [...document.querySelectorAll(css)].filter(seen), miss = [];
            const {dataset} = document.body, words = (e) => e.textContent.trim().replace(/\s+/g, " ");
            if(location.hash !== want.hash || !/\/deadlock\/(index\.html)?$/.test(location.pathname))
                miss.push(`the address is ${location.pathname}${location.hash}`);
            if(want.flat ? dataset.room === "ready" : dataset.room !== "ready" || dataset.at !== want.place || document.body.hasAttribute("data-walk"))
                miss.push(`the room is ${dataset.room} at ${dataset.at}`);
            if(["loading"].includes(dataset.data) || dataset.file === "loading")
                miss.push("it is still loading");
            if(want.sees && !new RegExp(want.sees, want.flags).test(document.body.innerText))
                miss.push(`it doesn't show ${want.sees}`);
            if(want.on && !all("[aria-current]").some((e) => words(e) === want.on))
                miss.push(`"${want.on}" isn't the one marked (${all("[aria-current]").map(words)})`);
            if(want.picked && !all("select").some((e) => e.value === want.picked || words(e.selectedOptions[0]) === want.picked))
                miss.push(`"${want.picked}" isn't picked`);
            if(want.clock && !document.body.innerText.includes(want.clock))
                miss.push(`the clock isn't at ${want.clock}`);
            if(want.link && !all("a").some((e) => (e.getAttribute("href") || "").startsWith(want.link)))
                miss.push(`nothing leads to ${want.link}`);
            if(want.holds && !all("button").some((e) => e.dataset.id === String(want.holds)))
                miss.push(`${want.holds} isn't among the folders`);
            if(want.slip != null && [...document.querySelectorAll(".nt-list li")].findIndex((e) => e.querySelector("[aria-current]")) !== want.slip)
                miss.push(`patch ${want.slip} isn't the open one`);
            if(!document.querySelector('#plain:not([hidden]), #clues'))
                miss.push("there is nothing");
            const back = [...document.querySelectorAll("a[href]")].map((e) => e.getAttribute("href")).filter((x) => /(old|office|godot|player)\.html/.test(x));
            if(back.length)
                miss.push(`it leads to an older page: ${back.slice(0, 3)}`);
            if(document.documentElement.scrollWidth > innerWidth + 1)
                miss.push("the page slides sideways");
            return miss;

        };
        for(const flat of process.env.FLAT ? [process.env.FLAT === "1"] : [true, false])
            for(const size of (process.env.SIZES || "1440x900,390x844").split(",").map((x) => x.split("x").map(Number)))
                // (the pages that send one on drop what they are asked, "?nogl" too)
                await inTurns(flat ? 4 : 2, all.filter((a) => !flat || a.at != null).map((a) => async () => {

                    const it = {...a, ...a.now}, what = `${size[0]} px${flat ? ", no room" : ""}: ${a.at ?? a.page}`, own = await browser.newContext({viewport: {width: size[0], height: size[1]}, hasTouch: size[0] < 500});
                    const tab = await own.newPage(), errors = [];
                    tab.on("pageerror", (e) => errors.push(e.message));
                    await tab.addInitScript(count);
                    await tab.addInitScript(() => (window.officeAir = {never: true}));
                    // a page that is opened as a visitor does finds the numbers where they really are
                    await tab.route(/^https:\/\/(api\.deadlock-api\.com|raw\.githubusercontent\.com)\//, async (route) => {

                        const q = route.request(), to = q.url().replace(/^https:\/\/api[^/]+/, base + "/api").replace(/^https:\/\/raw.*?\/deadlock-data/, base + "/raw");
                        const got = await fetch(to, {method: q.method(), body: q.postData() || undefined});
                        await route.fulfill({status: got.status, headers: {"access-control-allow-origin": "*", "content-type": "application/json"}, body: await got.text()}).catch(() => {});

                    });
                    await tab.goto(a.at != null ? at(a.at, flat ? "&nogl" : "") : `${base}/deadlock/${a.page}`).catch(() => {});
                    const want = {hash: a.to ?? a.at, place: a.place, sees: it.sees?.source, flags: it.sees?.flags, on: it.on, picked: it.picked, clock: it.clock, slip: it.slip, link: it.link, holds: it.holds, flat};
                    await tab.waitForFunction(`(${look})(${JSON.stringify(want)}).length === 0`, null, {timeout: 40000, polling: 200}).catch(() => {});
                    // and still so once late answers are in
                    await tab.waitForTimeout(500);
                    const miss = await tab.evaluate(look, want);
                    expect(!miss.length && !errors.length, `${what}: ${[...miss, ...errors].join("; ")}`);
                    if(a.same) {

                        const [was, is] = [await listed(a), await firsts(tab, a.same[2], a.from)];
                        expect(was && was === is, `${what}: the flat site lists ${was}, this page ${is}`);
                        // (the whole ladder is one list now: a later page of it is the place it is pulled to)
                        if(a.from)
                            expect(await tab.evaluate(([css, from]) => { const r = document.querySelectorAll(css)[from].getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; }, [a.same[2], a.from]), `${what}: number ${a.from + 1} isn't in view`);

                    }
                    if(process.env.SHOOT)
                        await tab.screenshot({path: path.join(shots, `address-${size[0]}${flat ? "-plain" : ""}-${(a.at ?? a.page).replace(/[^a-z0-9]+/gi, "-").slice(0, 60)}.png`)});
                    await own.close();

                }));
        // the site's own menu leads here, and there is a way back to it
        if(!process.env.AT && process.env.FLAT !== "0") {

            const tab = await browser.newPage();
            await tab.goto(`${base}/index.html`);
            await tab.click('.nav a[href="./deadlock/index.html"]');
            expect(await tab.waitForSelector(".clue", {timeout: 20000}).then(() => true, () => false), "the site's menu doesn't open the board");
            await tab.locator('a[href="../index.html"]:visible').first().click({timeout: 5000}).catch(() => {});
            expect(new URL(tab.url()).pathname === "/index.html", `no way back from the board to the site: ${tab.url()}`);
            await tab.close();

        }

    },

    async line() {

        for(const [name, [down, delay, slower]] of Object.entries({"a PC at 50 Mbit/s": [50, 20, 1], "a phone at 12 Mbit/s, CPU 4 times slower": [12, 150, 4]})) {

            const context = await browser.newContext({viewport: slower > 1 ? {width: 390, height: 844} : {width: 1440, height: 900}});
            const got = [];
            for(const turn of ["first", "again"]) {

                const page = await context.newPage(), cdp = await context.newCDPSession(page);
                await cdp.send("Network.enable");
                await cdp.send("Network.emulateNetworkConditions", {offline: false, latency: delay, downloadThroughput: down * 1e6 / 8, uploadThroughput: 1e6});
                await cdp.send("Emulation.setCPUThrottlingRate", {rate: slower});
                await page.addInitScript(count);
                sent = [];
                await page.goto(at("#/heroes"));
                expect(await room(page), `${name}, ${turn} visit: no room`);
                const t = await page.evaluate(() => ({paper: seen.paper, room: seen.room, gl: seen.gl, memory: seen.memory.buffer.byteLength}));
                expect(t.gl > t.paper - 5, `${name}, ${turn} visit: WebGL is tried ${(t.paper - t.gl).toFixed(0)} ms before the first paper can be read`);
                const engine = sent.filter((x) => /\/(engine|web)\//.test(x.name)).reduce((n, x) => n + x.bytes, 0);
                got.push(`${turn}: paper ${(t.paper / 1000).toFixed(1)} s, room ${(t.room / 1000).toFixed(1)} s, ${(engine / 1e6).toFixed(1)} MB fetched`);
                if(turn === "again")
                    expect(!engine, `${name}: the next visit fetches the engine again`);
                else
                    console.log(`${name}: the engine's own memory ${(t.memory / 1048576).toFixed(0)} MB`);
                await page.close();

            }
            console.log(`${name}: ${got.join("; ")}`);
            await context.close();

        }

        // the whole browser, with the room and without: what the system gives its processes
        const whole = await browser.newBrowserCDPSession(), used = {};
        for(const more of ["&nogl", ""]) {

            const {tab, own} = await visit("#/heroes", {more});
            await (more ? paper(tab, ".line-sheet table, .line-sheet ol") : room(tab));
            await tab.waitForTimeout(1500);
            const {processInfo} = await whole.send("SystemInfo.getProcessInfo");
            for(const {type, id} of processInfo) {

                const kb = fs.existsSync(`/proc/${id}/status`) ? Number(/^VmRSS:\s*(\d+)/m.exec(fs.readFileSync(`/proc/${id}/status`, "utf8"))?.[1] || 0) : 0;
                used[type] ||= {"&nogl": 0, "": 0};
                used[type][more] += kb / 1024;

            }
            await own.close();

        }
        console.log("memory in use, MB, papers alone and with the room: " + Object.entries(used).map(([type, x]) => `${type} ${Math.round(x["&nogl"])} -> ${Math.round(x[""])}`).join(", "));

    },

    // every screen under a thumb (`thumb`), without the room as far down as it goes; the way back over each; marks on Turning point's rows apart, the
    // nearest one opened; a small phone that comes into the room by a tap. SIZES= as in `phones`
    async touch() {

        now.pictures = true;
        const phone = {size: (process.env.SIZES || "390x844").split("x").map(Number), hasTouch: true, isMobile: true};
        // (a hero on the map is as large as the map allows, and stands beside it once more; "Won a fight" has its place on the timeline. A shelf's name has 38 px between
        // the prices and the first item; and the made-up heroes have longer names than the real ones)
        const allowed = /ms-piece|mp-story|sf-name|in mp-hero/;
        await inTurns(3, SCREENS.map(([name, hash, there]) => async () => {

            const {tab, own, errors} = await visit(hash, {...phone, pictures: true, air: true, more: "&nogl"});
            expect(await paper(tab, there), `${name}: nothing there`);
            await tab.waitForTimeout(500);
            const found = (await tab.evaluate(thumb)).filter((x) => !allowed.test(x));
            expect(!found.length, `${name}: ${found.join("; ")}`);
            const ways = await tab.evaluate(() => [...document.querySelectorAll("a, button")].filter((x) => /^\u2190/.test(x.textContent.trim()) && x.checkVisibility({opacityProperty: true, visibilityProperty: true})).map((x) => x.getBoundingClientRect()).filter((r) => r.width && r.y < 60).map((r) => r.height));
            expect(name === "board" || (ways.length === 1 && ways[0] >= 44), `${name}: not one way back, but ${JSON.stringify(ways)}`);
            if(name === "match-decided") {

                const over = await tab.evaluate(() => [...document.querySelectorAll(".ms-fights, .ms-took")].flatMap((row) => {

                    const r = [...row.querySelectorAll(".ms-bar, .ms-fell")].map((x) => x.getBoundingClientRect()), box = row.getBoundingClientRect();
                    return r.flatMap((a, i) => [...(a.x < box.x - 4 || a.right > box.right + 4 ? ["outside"] : []), ...r.slice(i + 1).filter((b) => a.x < b.right - 0.5 && b.x < a.right - 0.5 && a.y < b.bottom - 0.5 && b.y < a.bottom - 0.5).map((b) => `${Math.round(a.x)} on ${Math.round(b.x)}`)]);

                }));
                expect(!over.length, `Turning point: marks lie over each other: ${over}`);
                await tab.locator(".ms-fights").scrollIntoViewIfNeeded();
                const [x, y, to] = await tab.evaluate(() => { const a = document.querySelector("a.ms-bar"), r = a.getBoundingClientRect(), row = a.parentElement.getBoundingClientRect(); return [r.x + r.width / 2 + 2, row.bottom - 6, a.getAttribute("href")]; });
                await tab.touchscreen.tap(x, y);
                expect(await tab.waitForFunction((to) => location.hash === to, to, {timeout: 3000}).then(() => true, () => false), "Turning point: a tap beside a fight doesn't open it");

            }
            expect(!errors.length, `${name}: ${errors}`);
            await own.close();

        }));
        now.pictures = false;

        // little memory: no engine until it is asked for, then the room
        const own = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, deviceScaleFactor: 3});
        await own.addInitScript(() => Object.defineProperty(navigator, "deviceMemory", {get: () => 4}));
        const {tab, asked} = await visit("#/", {context: own, air: true});
        expect(await paper(tab, ".enter"), "a small phone isn't offered the room");
        await tab.waitForTimeout(1500);
        expect(!asked().some((n) => /\/engine\//.test(n)), "a small phone fetches the engine by itself");
        await tab.tap(".enter");
        expect(await room(tab) && !await tab.locator(".enter").count(), "a small phone's tap brings no room");
        // (three points a pixel are two: less than half the work)
        expect(await tab.evaluate(() => document.getElementById("room").width) === 780, "the room is drawn at more than two points a pixel");
        await own.close();

    },

    // the room at rest: dust and a car at the board only, never over the leads, everything still after 20 s; none of it with reduced motion;
    // the sounds behind their switch
    async air() {

        // (a small window: this machine draws it often enough to see the car)
        const {tab, own, errors, asked} = await visit("#/", {size: [900, 560], air: true});
        expect(await room(tab), "no room");
        expect(await tab.waitForFunction(() => window.officeAir?.on && document.querySelector(".air").getAnimations({subtree: true}).length > 10, null, {timeout: 8000}).then(() => true, () => false), "no dust at the board");
        const over = await tab.evaluate(() => [...document.querySelectorAll(".air i")].filter((i) => { const b = i.getBoundingClientRect(); return [...document.querySelectorAll(".clue")].some((c) => { const r = c.getBoundingClientRect(); return b.x < r.right + 24 && b.right > r.x - 24 && b.y - 36 < r.bottom && b.bottom + 2 > r.y; }); }).length);
        expect(!over, `${over} dots can drift over a lead`);
        expect(!asked().some((n) => /sound\./.test(n)), "the sounds are fetched before anyone wants them");
        // the car: light on the wall, none on the linen. Read off the canvas in the very turn it is drawn: a screenshot takes seconds of a walk here
        expect(await tab.evaluate(() => {

            const room = document.getElementById("room"), c = new OffscreenCanvas(90, 56).getContext("2d", {willReadFrequently: true}), before = seen.draws;
            const mean = (x, y, w, h) => { const d = c.getImageData(x, y, w, h).data; let sum = 0; for(let i = 0; i < d.length; i += 4) sum += d[i]; return sum / d.length * 4; };
            let last = before;
            window.lit = [];
            seen.after = () => {

                if(seen.draws === last)
                    return;
                last = seen.draws;
                c.drawImage(room, 0, 0, 90, 56);
                lit.push([mean(73, 1, 16, 29), mean(12, 10, 56, 27)]);

            };
            return !window.officeAir.cars;

        }), "the first car comes too early");
        expect(await tab.waitForFunction(() => window.officeAir.cars, null, {timeout: 8000}).then(() => true, () => false), "no car passes");
        await tab.waitForTimeout(4500);
        const lit = await tab.evaluate(() => (seen.after = null, window.lit)), [first] = lit, wall = Math.max(...lit.map((x) => x[0])) - first[0], linen = Math.max(...lit.map((x) => Math.abs(x[1] - first[1])));
        console.log(`a car passes in ${lit.length} pictures: the wall ${wall.toFixed(1)} of 255 brighter, the board ${linen.toFixed(2)}`);
        expect(wall > 15, "a car's light isn't seen on the wall");
        expect(linen < 0.6, "a car's light lies on the board that is read");
        const late = await tab.waitForFunction(() => !window.officeAir.on, null, {timeout: 21000}).then(() => true, () => false);
        expect(late, "the air goes on after 20 s");
        await tab.waitForTimeout(1100);
        const quiet = await rest(tab);
        expect(!quiet.draws && !quiet.turns && await tab.evaluate(() => !document.querySelector(".air").children.length), `something still moves after 20 s: ${JSON.stringify(quiet)}`);
        // a hand on the mouse brings it back, another place ends it
        await tab.mouse.move(20, 540);
        expect(await tab.evaluate(() => window.officeAir.on), "the air doesn't come back");

        // the switch
        await tab.click(".sound");
        expect(await tab.waitForFunction(() => window.officeSounds, null, {timeout: 5000}).then(() => true, () => false), "the switch brings no sounds");
        await tab.evaluate(() => (location.hash = "#/matches"));
        expect(await tab.waitForFunction(() => !window.officeAir.on && officeSounds.includes("motor"), null, {timeout: 5000}).then(() => true, () => false), "at another place the air goes on, or its sound is missing");
        const heard = await tab.evaluate(() => officeSounds.join());
        expect(/^(car,)?step,step,step,motor$/.test(heard), `heard on the way to the projector: ${heard}`);
        await place(tab, "projector");
        await tab.evaluate(() => (location.hash = "#/"));
        await place(tab, "board");
        await tab.click(".sound");
        await tab.evaluate(() => (officeSounds.length = 0, location.hash = "#/matches"));
        await tab.waitForTimeout(1300);
        expect(await tab.evaluate(() => !officeSounds.length && localStorage.getItem("dl-office-sound") === "off"), "switched off, it is still heard");
        expect(!errors.length, errors);
        await own.close();

        const calm = await visit("#/", {reducedMotion: "reduce", air: true});
        await room(calm.tab);
        await calm.tab.waitForFunction(() => window.officeAir, null, {timeout: 8000}).catch(() => {});
        await calm.tab.mouse.move(400, 400);
        await calm.tab.waitForTimeout(5500);
        const still = await calm.tab.evaluate(() => ({...window.officeAir, moving: [...document.querySelectorAll(".air i")].length}));
        expect(still.on === false && !still.cars && !still.moving, `with reduced motion the air moves: ${JSON.stringify(still)}`);
        await calm.own.close();

    },

    // pictures a second on a phone whose processor is 4 times slower: on walks, in a list that slides, and while a car passes. The drawing itself is left out, as
    // a phone's graphics chip does it and this machine does it in software; everything the page and the engine do for a picture is in
    async frames() {

        const own = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true});
        await own.addInitScript(() => {

            for(const name of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "clear", "blitFramebuffer"])
                WebGL2RenderingContext.prototype[name] = () => {};
            window.took = [];
            const frame = window.requestAnimationFrame, tick = (t) => (took.push(t), frame(tick));
            frame(tick);

        });
        const {tab} = await visit("#/", {context: own, air: true});
        expect(await room(tab), "no room");
        const cdp = await own.newCDPSession(tab);
        await cdp.send("Emulation.setCPUThrottlingRate", {rate: 4});
        const between = async (what, act, ms) => {

            await tab.waitForTimeout(700);
            const t = await tab.evaluate(async ([act, ms]) => {

                const from = performance.now();
                new Function(act)();
                await new Promise((r) => setTimeout(r, ms));
                return took.filter((t) => t >= from);

            }, [act, ms]);
            const gaps = t.slice(1).map((x, i) => x - t[i]).sort((a, b) => a - b), rate = 1000 * gaps.length / (t.at(-1) - t[0]);
            console.log(`${what.padEnd(28)} ${rate.toFixed(0)} pictures a second, 95 of 100 within ${gaps[Math.floor(gaps.length * 0.95)].toFixed(0)} ms, the longest ${gaps.at(-1).toFixed(0)}`);
            expect(rate >= 30, `${what}: ${rate.toFixed(0)} pictures a second`);

        };
        await tab.waitForFunction(() => window.officeAir?.cars, null, {timeout: 15000});
        await between("a car passes, with dust", "", 2500);
        // (each twice: what a place needs is fetched and read the first time)
        for(const turn of ["first", "again"])
            for(const [name, hash] of (process.env.TO ? [[process.env.TO, process.env.TO], ["the board", "#/"]] : [["the cabinet", "#/players"], ["the line-up", "#/heroes"], ["the matches", "#/matches"], ["the map", "#/board"], ["the shelf", "#/items"], ["the wall", "#/leaderboard"], ["the pros", "#/pro"], ["the patches", "#/patches"], ["a hero's file", `#/hero/${HAZE}`], ["the board", "#/"]]))
                await between(`to ${name}, ${turn}`, `location.hash = ${JSON.stringify(hash)}`, 1300);
        await own.close();

    },

    // where the room's first seconds go
    async where() {

        // in the page: what the engine asks of WebGL, by name; when each of its steps began and ended
        const spy = (blind) => {

            const got = window.where = {gl: {}, marks: [], long: []};
            const mark = window.wmark = (name) => got.marks.push([name, performance.now()]);
            const P = WebGL2RenderingContext.prototype;
            for(const name of Object.getOwnPropertyNames(P)) {

                const d = Object.getOwnPropertyDescriptor(P, name);
                if(typeof d.value !== "function")
                    continue;
                const nothing = blind && /^(draw|clear$|blitFramebuffer|generateMipmap)/.test(name);
                P[name] = function(...a) {

                    const t = performance.now(), out = nothing ? undefined : d.value.apply(this, a), x = got.gl[name] ||= [0, 0];
                    x[0]++;
                    x[1] += performance.now() - t;
                    return out;

                };

            }
            for(const name of ["compileStreaming", "instantiate"]) {

                const real = WebAssembly[name];
                WebAssembly[name] = async (...a) => {

                    mark(name + " <");
                    const out = await real(...a);
                    mark(name + " >");
                    return out;

                };

            }
            let hears = null;
            Object.defineProperty(window, "room", {configurable: true, get: () => hears, set(r) {

                hears = r;
                const {hear, listen} = r;
                r.listen = (f) => (mark("bridge listens"), listen(f));
                r.hear = (l) => (mark("room: " + JSON.parse(l).is), hear(l));

            }});
            const frame = window.requestAnimationFrame;
            window.requestAnimationFrame = (f) => frame((t) => {

                const from = performance.now();
                f(t);
                const took = performance.now() - from;
                if(took > 20)
                    got.long.push([from, took]);

            });

        };
        const lines = {pc: [50, 20, 1, 1440, 900], phone: [12, 150, 4, 390, 844]};
        for(const name of (process.env.LINES || "pc,phone").split(",")) {

            const [down, delay, slower, width, height] = lines[name], context = await browser.newContext({viewport: {width, height}});
            for(const turn of ["first", "again"]) {

                const page = await context.newPage(), cdp = await context.newCDPSession(page);
                await cdp.send("Network.enable");
                await cdp.send("Network.emulateNetworkConditions", {offline: false, latency: delay, downloadThroughput: down * 1e6 / 8, uploadThroughput: 1e6});
                await cdp.send("Emulation.setCPUThrottlingRate", {rate: slower});
                await page.addInitScript(count);
                await page.addInitScript(spy, !!process.env.BLIND);
                if(process.env.PROFILE) {

                    await cdp.send("Profiler.enable");
                    await cdp.send("Profiler.setSamplingInterval", {interval: 500});
                    await cdp.send("Profiler.start");

                }
                await page.goto(at(process.env.HASH || "#/heroes"));
                expect(await room(page), `${name}, ${turn}: no room`);
                if(process.env.PROFILE)
                    fs.writeFileSync(`${process.env.PROFILE}-${name}-${turn}.cpuprofile`, JSON.stringify((await cdp.send("Profiler.stop")).profile));
                const t = await page.evaluate(() => ({...window.where, paper: seen.paper, room: seen.room, files: performance.getEntriesByType("resource").filter((r) => /\/(engine|web|pack)\//.test(r.name)).map((r) => [r.name.replace(/.*\/deadlock\/|\?.*/g, ""), r.startTime, r.responseEnd])}));
                const ms = (n) => String(Math.round(n)).padStart(6);
                console.log(`\n${name}, ${turn} visit: paper ${ms(t.paper)}, room ${ms(t.room)}`);
                const all = [...t.files.filter(([n]) => !/heroes|items/.test(n)).flatMap(([n, a, b]) => [[`${n} <`, a], [`${n} >`, b]]), ...t.marks, ...t.long.map(([a, b]) => [`a turn of ${Math.round(b)} ms`, a])].filter(([, a]) => a <= t.room + 1).sort((a, b) => a[1] - b[1]);
                console.log(all.map(([n, a]) => `${ms(a)}  ${n}`).join("\n"));
                console.log("WebGL, ms: " + Object.entries(t.gl).filter(([, [, b]]) => b > 5).sort((a, b) => b[1][1] - a[1][1]).map(([n, [k, b]]) => `${n} ${Math.round(b)} (${k})`).join(", ") + `; programs ${t.gl.linkProgram?.[0]}`);
                // (engine.js keeps the pictures it has read for the next visit)
                if(turn === "first")
                    for(let i = 0; i < 15 && !await page.evaluate(() => caches.open("dl-room-2").then((c) => c.keys()).then((k) => k.length > 1)); i++)
                        await page.waitForTimeout(1000);
                await page.close();

            }
            await context.close();

        }

    },

};

try {

    fs.mkdirSync(shots, {recursive: true});
    await files();
    for(const [name, part] of Object.entries(parts))
        if(!process.env.ONLY ? !["pictures", "still", "visitor", "search", "carry", "wall", "reel", "rack", "posters", "dispatch", "typing", "plan", "moment", "phones", "passing", "where", "addresses"].includes(name) : process.env.ONLY.split(",").includes(name)) {

            const from = Date.now();
            await part();
            console.log(`${name}: ${((Date.now() - from) / 1000).toFixed(0)} s`);

        }

}
finally {

    await browser.close();
    server.close();
    mock?.kill();
    if(!process.env.FILES)
        fs.rmSync(data, {recursive: true, force: true});

}
console.log(failed ? `${failed} failed, ${passed} passed` : `ok: ${passed} checks`);
process.exit(failed ? 1 : 0);
