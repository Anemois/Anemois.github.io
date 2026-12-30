// How fast the Deadlock page gets its data, screen by screen: requests, bytes, how many had to wait
// for each other, seconds until something useful shows and until everything is in, and computing.
// Every screen is opened cold (new visitor) and warm (the same visitor again), once with an hourly
// file that is 10 minutes old and once with one that is 5 hours old.
//
//   node dev/deadlock/speed.mjs                      the table, on stdout
//   ONLY=player,match AGES=stale node dev/deadlock/speed.mjs
//   SLOW=1 node dev/deadlock/speed.mjs               a phone's line: 150 ms and 12 Mbit/s more, CPU 4x slower
//   PAGE=deadlock/index.html?nogl  FILES=<folder>    another page (deadlock/godot.html has the engine in its
//                                                    last column), or data files from a folder instead of the branch
//                                                    (record.mjs fills one); HIDE=/v2/ answers 404 for those names
//   LATER=20                                         a third visit, the page's clock 20 minutes on: what an hour's or a player's
//                                                    newer answers cost
//   NOGL=1                                           without the software that stands in for a graphics card: its first drawing
//                                                    of a long sheet takes up to 0.9 s, and answers in that time count late
//   LIST=1                                           the page files before something useful, and every request for data
//   JSON=out.json                                    every number, for comparing two versions
//
// Answers from deadlock-api.com and the data branch are recorded the first time (TAPE=<folder>,
// default /tmp/deadlock-speed) and played back after that with the time each one took, so runs can be
// compared and the API is asked once. Delete the folder for fresh answers. The page runs without 3D
// (?nogl): the same documents and data code, and no software-drawn room in the numbers.
//
// Needs Playwright with Chromium, or PLAYWRIGHT_DIR (dev/readme.md), openssl, and a network for new
// recordings (behind a proxy: NODE_USE_ENV_PROXY=1).

import {execFileSync} from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import http2 from "node:http2";
import {createRequire} from "node:module";
import os from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";
import zlib from "node:zlib";
import {API, count, recording, tape} from "./tape.mjs";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const RAW = "https://raw.githubusercontent.com/Anemois/Anemois.github.io/deadlock-data";
const PAGE = process.env.PAGE || "deadlock/index.html?nogl";
const AGE = {fresh: 600, stale: 5 * 3600};
const ages = (process.env.AGES || "fresh,stale").split(",");
const LIMIT_MS = 120000;
// the page is quiet when nothing was asked or answered for this long
const QUIET_MS = 1500;
// a browser's first question to the API waits until the line there is open: name, connection and encryption, two or three
// ways there and back
const CONNECT_MS = process.env.SLOW ? 450 : 100;


// ------------------------------------------------------------ the recorded servers

const TYPES = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".wasm": "application/wasm"};
const br = (body) => zlib.brotliCompressSync(body, {params: {[zlib.constants.BROTLI_PARAM_QUALITY]: 5}});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let asked = 0;


// a certificate for this run only, for localhost only: browsers speak HTTP/2 only over TLS, and
// without it six requests at a time would be the limit, which the real servers don't have
function ownCertificate() {

    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "speed-"));
    execFileSync("openssl", ["req", "-x509", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1", "-nodes", "-days", "2", "-subj", "/CN=localhost",
        "-addext", "subjectAltName=DNS:localhost", "-keyout", dir + "/k.pem", "-out", dir + "/c.pem"], {stdio: "ignore"});
    const key = fs.readFileSync(dir + "/k.pem"), cert = fs.readFileSync(dir + "/c.pem");
    fs.rmSync(dir, {recursive: true});
    const pin = crypto.createHash("sha256").update(new crypto.X509Certificate(cert).publicKey.export({type: "spki", format: "der"})).digest("base64");
    return {key, cert, pin};

}


// one server on a port of its own: the site (/site/...), the API (/api/...) or the data branch (/raw/...),
// which are other origins for the page, as they really are: a GraphQL call then asks for permission first.
// `connect`: ms from when the browser calls until its first question is heard
function serve(own, handle, connect = 0) {

    const server = http2.createSecureServer({key: own.key, cert: own.cert});
    server.on("session", (session) => (session.open = wait(connect)));
    server.on("stream", async (stream, head) => {

        stream.on("error", () => {});
        await stream.session?.open;
        const cors = {"access-control-allow-origin": "*", "access-control-allow-headers": "content-type,accept", "access-control-max-age": "86400", "timing-allow-origin": "*"};
        if(head[":method"] === "OPTIONS" && await wait(100) === undefined)
            return stream.respond({":status": 204, ...cors}, {endStream: true});
        let body = "";
        for await(const part of stream)
            body += part;
        const got = await handle(head[":path"], head[":method"], body, head).catch((e) => ({status: 502, data: Buffer.from(String(e)), type: "text/plain"}));
        if(stream.destroyed)
            return;
        if(got.etag && head["if-none-match"] === got.etag)
            return stream.respond({":status": 304, etag: got.etag, ...cors}, {endStream: true});
        const zip = got.data.length > 200 && got.type !== "application/octet-stream";
        stream.respond({":status": got.status, "content-type": got.type || "application/json", ...(zip ? {"content-encoding": "br"} : {}), "cache-control": got.cache || "no-cache", ...(got.etag ? {etag: got.etag} : {}), ...cors});
        stream.end(zip ? br(got.data) : got.data);

    });
    return new Promise((r) => server.listen(0, "127.0.0.1", () => r(server)));

}


let age = "fresh";
// the time in snapshot.json, or in the small files' index (v2/), moved to the age wanted
const aged = (data) => Buffer.from(String(data).replace(/("generated_at":\s*|^\{"v":\d+,"t":)\d+/, `$1${Math.floor(Date.now() / 1000 / 60) * 60 - AGE[age]}`));
const etagOf = (data) => `"${crypto.createHash("sha1").update(data).digest("hex").slice(0, 12)}"`;


async function fromSite(url) {

    const file = path.join(site, decodeURIComponent(url.split("?")[0]));
    if(!file.startsWith(site) || !fs.existsSync(file) || fs.statSync(file).isDirectory())
        return {status: 404, data: Buffer.from(""), type: "text/plain"};
    const data = fs.readFileSync(file);
    return {status: 200, data, type: TYPES[path.extname(file)] || "application/octet-stream", etag: etagOf(data), cache: "max-age=600"};

}


async function fromElsewhere(url, method, body) {

    asked++;
    if(url.startsWith("/raw/")) {

        const name = url.slice(4).split("?")[0];
        const local = process.env.FILES && path.join(process.env.FILES, name);
        if(local) {

            await wait(110);
            if(!fs.existsSync(local) || (process.env.HIDE && new RegExp(process.env.HIDE).test(name)))
                return {status: 404, data: Buffer.from("")};
            const data = aged(fs.readFileSync(local));
            return {status: 200, data, etag: etagOf(data), cache: "max-age=300"};

        }
        const got = await recording(RAW + name, method, body);
        await wait(got.ms);
        return {...got, data: aged(got.data), cache: "max-age=300"};

    }
    const got = await recording(API + url.slice(4), method, body);
    await wait(got.ms);
    return got;

}


// ------------------------------------------------------------ the browser

async function launch(pin) {

    // everything else is out of reach on purpose (blocking it by Playwright's routes would switch the HTTP cache off)
    const args = ["--ignore-certificate-errors-spki-list=" + pin, "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost", ...(process.env.NOGL ? ["--disable-gpu"] : [])];
    for(const dir of [process.env.PLAYWRIGHT_DIR, site, process.cwd()].filter(Boolean)) {

        const need = createRequire(path.join(dir, "noop.js"));
        try {

            return await need("playwright").chromium.launch({args});

        }
        catch { /* next */ }
        try {

            const packed = need("@sparticuz/chromium"), chromium = packed.default ?? packed;
            return await need("playwright-core").chromium.launch({executablePath: await chromium.executablePath(), headless: true,
                args: chromium.args.filter((a) => !/^--single-process|^--ignore-certificate|^--disable-web-security/.test(a)).concat(args)});

        }
        catch { /* next */ }

    }
    throw new Error("no Playwright here: see PLAYWRIGHT_DIR in dev/readme.md");

}


// In the page: the first moment each test holds, in ms since the visit began
function watch([useful, whole]) {

    const seen = window.__seen = {useful: null, whole: null};
    const tests = {useful: new Function("return " + useful), whole: new Function("return " + whole)};
    const look = () => {

        for(const k of Object.keys(tests))
            if(seen[k] === null)
                try {

                    if(tests[k]())
                        seen[k] = performance.now();

                }
                catch { /* not there yet */ }

    };
    new MutationObserver(look).observe(document, {childList: true, subtree: true, attributes: true});
    // a picture or a style that came
    document.addEventListener("load", () => setTimeout(look), true);

}


// the most requests that each began after another had ended: the length of the queue
function inARow(list) {

    let n = 0, free = -1;
    for(const r of list.slice().sort((a, b) => a.end - b.end))
        if(r.start >= free) {

            n++;
            free = r.end;

        }
    return n;

}


async function visit(context, base, hash, tests, minutes = 0) {

    const page = await context.newPage();
    if(minutes)
        await page.addInitScript((ms) => {

            const now = Date.now;
            Date.now = () => now() + ms;

        }, minutes * 60000);
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Performance.enable");
    if(process.env.SLOW) {

        await cdp.send("Network.emulateNetworkConditions", {offline: false, latency: 150, downloadThroughput: 12e6 / 8, uploadThroughput: 5e6 / 8});
        await cdp.send("Emulation.setCPUThrottlingRate", {rate: 4});

    }
    const all = new Map();
    // `last`: when anything was asked or came; `lastData`: the same for the numbers alone
    let last = Date.now(), lastData = last;
    cdp.on("Network.requestWillBeSent", (e) => {

        last = Date.now();
        const from = [base.site, base.data, base.raw].find((o) => e.request.url.startsWith(o + "/"));
        if(from)
            all.set(e.requestId, {url: (e.type === "Preflight" ? "/api preflight " : "") + e.request.url.slice(from.length), start: e.timestamp, end: null, bytes: 0});
        else if(/^https?:/.test(e.request.url))
            pictures++;

    });
    cdp.on("Network.requestServedFromCache", (e) => all.get(e.requestId) && (all.get(e.requestId).kept = true));
    cdp.on("Network.responseReceived", (e) => e.response.fromDiskCache && all.get(e.requestId) && (all.get(e.requestId).kept = true));
    const done = (e) => {

        last = Date.now();
        const r = all.get(e.requestId);
        if(r)
            Object.assign(r, {end: e.timestamp, bytes: e.encodedDataLength || 0});
        if(r && /^\/(api|raw)\b/.test(r.url) && !r.kept)
            lastData = last;

    };
    cdp.on("Network.loadingFinished", done);
    cdp.on("Network.loadingFailed", done);
    let pictures = 0;
    await page.addInitScript(watch, tests);
    const from = Date.now();
    await page.goto(base.page + hash, {waitUntil: "commit"});
    const open = () => [...all.values()].some((r) => r.end === null);
    while(Date.now() - from < LIMIT_MS && (open() || Date.now() - last < QUIET_MS))
        await wait(100);
    const seen = await page.evaluate(() => window.__seen);
    const {metrics} = await cdp.send("Performance.getMetrics");
    const metric = (n) => metrics.find((m) => m.name === n)?.value || 0;
    await page.close();
    const begun = Math.min(...[...all.values()].map((r) => r.start));
    // a preflight is a round trip of its own, and counts
    const asks = [...all.values()].filter((r) => !r.kept && r.end !== null);
    const data = asks.filter((r) => /^\/(api|raw)\b/.test(r.url));
    // the page's own files, and the ones asked for before there was something useful
    const own = asks.filter((r) => !data.includes(r)), first = own.filter((r) => seen.useful === null || (r.start - begun) * 1000 < seen.useful);
    const sum = (list) => Math.round(list.reduce((n, r) => n + r.bytes, 0) / 1024);
    return {
        site: own.length, siteKB: sum(own), first: first.length, firstKB: sum(first), data: data.length, dataKB: sum(data), row: inARow(data),
        useful: seen.useful && Math.round(seen.useful), whole: seen.whole && Math.round(seen.whole), quiet: Math.max(0, lastData - from), work: Math.round(metric("ScriptDuration") * 1000), pictures,
        files: first.map((r) => `at ${(r.start - begun).toFixed(2)} s, ${(r.bytes / 1024).toFixed(1)} KB  ${r.url.replace(/^\/site\/|\?.*/g, "")}`),
        urls: data.map((r) => `at ${(r.start - begun).toFixed(2)} s for ${(r.end - r.start).toFixed(2)} s, ${Math.round(r.bytes / 1024)} KB  ${r.url.slice(0, 110)}`),
    };

}


// ------------------------------------------------------------ the table

const own = ownCertificate();
const servers = await Promise.all([serve(own, (url) => fromSite(url.slice(6))), serve(own, fromElsewhere, CONNECT_MS), serve(own, fromElsewhere)]);
const base = {};
[base.site, base.data, base.raw] = servers.map((x) => `https://localhost:${x.address().port}`);
base.page = `${base.site}/site/${PAGE}${PAGE.includes("?") ? "&" : "?"}api=${base.data}/api&data=${base.raw}/raw/snapshot.json`;

// a player and a match everyone can check: the busiest Eternus player and the newest pro match of the recorded file
const S = JSON.parse(process.env.FILES ? fs.readFileSync(path.join(process.env.FILES, "snapshot.json")) : (await recording(RAW + "/snapshot.json", "GET", "")).data);
const file = (k) => `document.body.dataset.file ${k}`;
const READY = `["ready", "partial"].includes(${file("")})`;
const PLAYER = process.env.PLAYER || S.pro.players.find((p) => p.e6).account_id, MATCH = process.env.MATCH || S.pro.recent[0].id;
const BOARD = `document.querySelector(".clue") ? getComputedStyle(document.querySelector(".clue")).visibility === "visible" && performance.getEntriesByType("resource").some((r) => /still-/.test(r.name) && r.responseEnd) : document.querySelector(".pl-doc a, #leads a")`;
// (not while it only says that it is on its way)
const SHEET = `document.querySelector(".page[data-sheet] > :not(.pending)")`;
const SCREENS = {
    // godot.html: the leads over the board's still picture, once that is here too
    board: ["#/", BOARD, BOARD],
    heroes: ["#/heroes", `document.querySelector(".line-sheet table, .line-sheet ol")`, `document.querySelector(".line-sheet table, .line-sheet ol")`],
    hero: ["#/hero/haze", `document.querySelector(".pl-file .folder-cover")?.children.length`, READY],
    // the sheet is typed from the short list of games first (before Dec 29: only once everything was in)
    player: [`#/player/${PLAYER}`, `document.querySelector(".page[data-sheet]")`, READY],
    playerheroes: [`#/player/${PLAYER}?tab=heroes`, SHEET, READY],
    // the sheets that ask for more once their file is open: read "quiet" for when the last answer came
    analysis: [`#/player/${PLAYER}?tab=analysis`, SHEET, READY],
    timing: [`#/player/${PLAYER}?tab=analysis&timing=1`, SHEET, READY],
    builds: [`#/player/${PLAYER}?tab=builds`, SHEET, READY],
    // read once the scoreboard stands; names and scores may still be on their way
    match: [`#/match/${MATCH}`, `document.querySelector(".mf-player")`, READY],
    // a match on the map table: everyone on it, with their names and faces (before goal 20: one drawing)
    play: [`#/match/${MATCH}?tab=board&t=600`, `document.querySelector(".pl-map, .mp:not(.none) .ms-piece:not(.off)")`, `document.querySelector(".pl-map, .mp:not(.none) .mp-hero img")`],
    souls: [`#/match/${MATCH}?tab=souls`, `document.querySelector(".page[data-sheet]")`, READY],
    matches: ["#/matches", `document.querySelector(".rl-match, .pl-reels li")`, `document.querySelector(".rl-match, .pl-reels li")`],
    // the map, then the heroes beside it (before goal 19: one drawing of both)
    table: ["#/board", `document.querySelector(".pl-map") || document.querySelector(".ms-streets")`, `document.querySelector(".pl-map, .tb-hero img")`],
    // the heroes with their numbers, and the builds (before goal 23 in godot.html, and in index.html: the strip)
    pro: ["#/pro", `document.querySelector(".wr-strip, .rp:not(.away) .rp-row li")`, `document.querySelector(".wr-strip, .rp:not(.away) .rp-builds li")`],
    progroup: ["#/pro?c=e6&range=30", `document.querySelector(".wr-strip, .rp:not(.away) .rp-row li")`, `document.querySelector(".wr-strip, .rp:not(.away) .rp-builds li")`],
    ladder: ["#/leaderboard", `document.querySelector(".wt-sheet a, .wt-sheet li, .wt-sheet tr, .ld:not(.away) .ld-list li")`, `document.querySelector(".wt-sheet a, .wt-sheet li, .wt-sheet tr, .ld:not(.away) .ld-list li")`],
    // the items with names and numbers, then with every picture in view (before goal 21 in godot.html, and in index.html: the list)
    shelf: ["#/items", `document.querySelector(".ev-list table, .sf-row li")`, `document.querySelector(".ev-list table") || (document.querySelector(".sf-row img.in") && !document.querySelector(".sf-row img[src]:not(.in)"))`],
    item: ["#/item/toxic-bullets", READY, READY],
    patches: ["#/patches", `document.querySelector(".tw-lines li, .nt:not(.away) .nt-sheet li")`, `document.querySelector(".tw-lines a, .nt:not(.away) .nt-group a") || document.querySelector(".tw-lines li")`],
    // a long one of the older ones, whose lines have a file of their own
    patch: ["#/patches?p=6", `document.querySelector(".tw-lines li, .nt:not(.away) .nt-sheet li")`, `document.querySelector(".tw-lines a, .nt:not(.away) .nt-group a") || document.querySelector(".tw-lines li")`],
};
const only = process.env.ONLY?.split(",") || Object.keys(SCREENS);
const browser = await launch(own.pin);
const out = [];
const s = (ms) => (ms === null ? "never" : (ms / 1000).toFixed(1));
console.log(`| screen | hourly file | visit | data requests | in a row | data KB | useful s | all in s | quiet s | script ms | site files before useful (KB) | all site files (KB) |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |`);
for(const name of only)
    for(age of ages) {

        const context = await browser.newContext({viewport: {width: 1440, height: 900}});
        // the first visit fills the recording; its times would hold the live network's
        const before = count.recorded;
        let first = null;
        for(const turn of ["cold", "warm", ...(process.env.LATER ? ["later"] : [])]) {

            let r = turn === "later" ? await visit(first || context, base, SCREENS[name][0], SCREENS[name].slice(1), Number(process.env.LATER)) : await visit(context, base, SCREENS[name][0], SCREENS[name].slice(1));
            if(turn === "cold" && count.recorded > before) {

                await context.clearCookies();
                const again = await browser.newContext({viewport: {width: 1440, height: 900}});
                r = await visit(again, base, SCREENS[name][0], SCREENS[name].slice(1));
                first = again;

            }
            else if(turn === "warm" && first)
                r = await visit(first, base, SCREENS[name][0], SCREENS[name].slice(1));
            out.push({screen: name, age, turn, ...r});
            console.log(`| ${name} | ${age} | ${turn} | ${r.data} | ${r.row} | ${r.dataKB} | ${s(r.useful)} | ${s(r.whole)} | ${s(r.quiet)} | ${r.work} | ${r.first} (${r.firstKB}) | ${r.site} (${r.siteKB}) |`);
            if(process.env.LIST)
                console.log([...r.files, ...r.urls].map((u) => "      " + u).join("\n"));

        }
        await first?.close();
        await context.close();

    }
if(process.env.JSON)
    fs.writeFileSync(process.env.JSON, JSON.stringify(out, null, 1));
await browser.close();
servers.forEach((x) => x.close());
console.error(`${asked} requests answered from ${tape}, ${count.recorded} newly recorded`);
process.exit(0);
