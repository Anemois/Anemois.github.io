// The Godot room behind the papers (deadlock/godot.html), in a real headless browser with 3D in software:
//   - a paper is typed first, then the engine is fetched, then the room fades in behind it: grey, and lit,
//   - words go both ways: another address walks the camera (cut with reduced motion), the room says it arrived,
//   - nothing is drawn while nothing moves, and Godot's loop stands still; another window size draws again,
//   - the papers work without the room: engine or room missing, broken or hanging, ?nogl,
//   - the engine is under 5.5 MB gzipped, comes whole from a server that unpacks .gz by itself, and isn't
//     fetched again on the next visit.
//
//   ONLY=pictures node dev/deadlock/godot.mjs   no test: the bare room from every place and halfway between some, to look at
//   node dev/deadlock/godot.mjs             about a minute; pictures in /tmp/office-shots (SHOTS=)
//   ONLY=room|rest|faults|line node ...     one part; line: seconds to the first picture, and the memory it takes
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

const here = path.dirname(fileURLToPath(import.meta.url)), site = path.resolve(here, "../..");
const shots = process.env.SHOTS || path.join(os.tmpdir(), "office-shots");
const GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const TYPES = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json"};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0, passed = 0;
const expect = (ok, msg) => (ok ? passed++ : (failed++, console.error("FAIL:", msg)));


// ------------------------------------------------------------ the site, with faults on order

const data = fs.mkdtempSync(path.join(os.tmpdir(), "godot-"));
// `missing`: names that aren't there; `instead`: {part of a name: other content}; `unpacks`: .gz marked as a compressed answer;
// `slow`: the API answers only once this is false
const now = {missing: null, instead: {}, unpacks: false, slow: false};
let sent = [];
const zipped = new Map();
const small = (file, body) => zipped.get(file) || zipped.set(file, brotliCompressSync(body, {params: {[constants.BROTLI_PARAM_QUALITY]: 5}})).get(file);
const server = http.createServer(async (req, res) => {

    const name = decodeURIComponent(new URL(req.url, "http://x").pathname);
    while(now.slow && name.startsWith("/api/"))
        await wait(50);
    const file = name.startsWith("/raw/") ? path.join(data, name.slice(5)) : path.join(site, name);
    if(now.missing?.test(name) || !fs.existsSync(file) || fs.statSync(file).isDirectory())
        return res.writeHead(404).end();
    const other = Object.keys(now.instead).find((k) => name.includes(k)), body = other ? Buffer.from(now.instead[other]) : fs.readFileSync(file);
    // no word on how long it may be kept, as from a server that was never told
    const head = {"content-type": TYPES[path.extname(name)] || "application/octet-stream", "last-modified": "Tue, 01 Dec 2026 00:00:00 GMT"};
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
const at = (hash, more = "") => `${base}/deadlock/godot.html?data=${base}/raw/snapshot.json&api=${base}/api${more}${hash}`;


// the hourly job's files, from the fake API
async function files() {

    const port = 9100 + Math.floor(Math.random() * 100);
    const mock = spawn(process.execPath, [path.join(here, "mock-api.mjs"), String(port)], {stdio: "ignore"});
    await wait(700);
    const job = spawn(process.execPath, [path.join(site, "deadlock/compile.mjs"), "--out", data], {stdio: "ignore", env: {...process.env, DEADLOCK_API: `http://127.0.0.1:${port}`, DEADLOCK_WIKI: "off", NODE_USE_ENV_PROXY: ""}});
    const code = await new Promise((r) => job.on("exit", r));
    mock.kill();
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

    const seen = window.seen = {draws: 0, turns: 0, memory: null, paper: null, room: null};
    for(const name of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "clear"]) {

        const real = WebGL2RenderingContext.prototype[name];
        WebGL2RenderingContext.prototype[name] = function(...a) {

            seen.draws++;
            return real.apply(this, a);

        };

    }
    const frame = window.requestAnimationFrame;
    window.requestAnimationFrame = (f) => frame((t) => (seen.turns++, f(t)));
    const make = WebAssembly.instantiate;
    WebAssembly.instantiate = async (...a) => {

        const got = await make(...a);
        seen.memory = Object.values((got.instance || got).exports).find((x) => x instanceof WebAssembly.Memory);
        return got;

    };
    new MutationObserver(() => {

        seen.paper ??= document.querySelector("#plain table, #plain .leads, .page[data-sheet]") && performance.now();
        seen.room ??= document.body?.dataset.room === "ready" ? performance.now() : null;

    }).observe(document, {childList: true, subtree: true, attributes: true});

}


const browser = await launch();

async function visit(hash, {size = [1440, 900], more = "", context, ...options} = {}) {

    const own = context || await browser.newContext({viewport: {width: size[0], height: size[1]}, ...options});
    const tab = await own.newPage();
    const errors = [];
    tab.on("pageerror", (e) => errors.push(e.message));
    await tab.addInitScript(count);
    sent = [];
    await tab.goto(at(hash, more));
    return {tab, errors, own, asked: () => sent.map((x) => x.name)};

}

const room = (tab, state = "ready") => tab.waitForFunction((s) => document.body.dataset.room === s, state, {timeout: 40000}).then(() => true, () => false);
const place = (tab, name) => tab.waitForFunction((s) => document.body.dataset.at === s, name, {timeout: 20000}).then(() => true, () => false);
const paper = (tab, css) => tab.waitForSelector(css, {timeout: 10000}).then(() => true, () => false);
const drawn = (tab) => tab.evaluate(() => ({draws: seen.draws, turns: seen.turns}));


// draws and loop turns over `ms`, once the room had time to come to rest
async function rest(tab, ms = 2000) {

    await tab.waitForFunction(async () => {

        const before = seen.turns;
        // (longer than one picture takes here, drawn in software)
        await new Promise((r) => setTimeout(r, 900));
        return seen.turns === before;

    }, null, {timeout: 20000}).catch(() => {});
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


// ------------------------------------------------------------ the parts

// every place and an address that leads there
const PLACES = {board: "#/", cabinet: "#/players", desk: "#/desk", lineup: "#/heroes", projector: "#/matches", table: "#/board", shelf: "#/items", wire: "#/pro", wanted: "#/leaderboard", typewriter: "#/patches"};
const BARE = "body.bare > :not(.office) { visibility: hidden !important } .office { transition: none !important }";

const parts = {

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

            }
            await own.close();

        }));

    },

    async room() {

        const mb = (gzipSync(fs.readFileSync(path.join(site, "deadlock/engine/index.js"))).length + fs.statSync(path.join(site, "deadlock/engine/index.wasm.gz")).size) / 1e6;
        expect(mb < 5.5, `the engine is ${mb.toFixed(2)} MB gzipped`);
        console.log(`engine ${mb.toFixed(2)} MB gzipped, the room ${(fs.statSync(path.join(site, "deadlock/web/index.pck")).size / 1000).toFixed(0)} KB`);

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
            await tab.click('.pl-nav a[data-lead="players"]');
            expect(await place(tab, "cabinet"), `${w}px: the room wasn't told of a click on the page`);
            expect(await paper(tab, "#pl-name"), `${w}px: the search doesn't open over the room`);
            expect(!errors.length, `${w}px: ${errors}`);
            expect(asked().filter((n) => /\/(engine|web)\//.test(n)).length === 5, `${w}px: engine files asked for: ${asked().filter((n) => /\/(engine|web)\//.test(n))}`);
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

        // the pointer over the page wakes nothing; another window size draws, and stops
        await tab.mouse.move(300, 300);
        await tab.mouse.move(900, 500, {steps: 10});
        still = await rest(tab, 500);
        expect(!still.draws && !still.turns, "the pointer keeps the room awake");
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

        const calm = await visit("#/", {reducedMotion: "reduce"});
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
                const t = await page.evaluate(() => ({paper: seen.paper, room: seen.room, memory: seen.memory.buffer.byteLength}));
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

};

try {

    fs.mkdirSync(shots, {recursive: true});
    await files();
    for(const [name, part] of Object.entries(parts))
        if(!process.env.ONLY ? name !== "pictures" : process.env.ONLY.split(",").includes(name)) {

            const from = Date.now();
            await part();
            console.log(`${name}: ${((Date.now() - from) / 1000).toFixed(0)} s`);

        }

}
finally {

    await browser.close();
    server.close();
    fs.rmSync(data, {recursive: true, force: true});

}
console.log(failed ? `${failed} failed, ${passed} passed` : `ok: ${passed} checks`);
process.exit(failed ? 1 : 0);
