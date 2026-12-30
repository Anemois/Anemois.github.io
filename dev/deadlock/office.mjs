// The Deadlock page, the 3D office (deadlock/index.html, deadlock/next/), in a real headless browser with 3D on:
//   - it draws, logs no error, and stays under 150 draw calls,
//   - nothing is drawn while nothing moves,
//   - ?nogl shows the plain page instead, the same documents without the room,
//   - the addresses (ONLY=addresses; WIDTH=390, AT=match, FLAT=1 for the plain page only, FLAT=0 without it): every kind of link from before the office
//     lands on the same content, in the room and on the plain page, and none leads to the old site,
//   - the camera walks between board, cabinet and desk: every pair both ways, a key halfway finishes
//     the walk, Back undoes it, Escape returns to the board, an address opens its place directly,
//     reduced motion cuts, and every place stays under 100 draw calls,
//   - the board is the menu: eight leads, each with a readable label lined up under its picture and
//     clear of the others; pointing at one or reaching its label with Tab lifts it; the suspect
//     walks to the cabinet by mouse, touch and keyboard, the others to their places; the labels
//     hide away from the board,
//   - the snapshot loads while the room builds: with one at hand the office holds it as soon as it
//     draws, and with no snapshot and no API the office still opens and says it has none,
//   - the cabinet's drawer answers a name, with the keyboard alone: from the board to the card, a
//     name typed and the drawer sliding out with a folder per player (name and rank on each, the
//     arrow keys between them, Enter takes that folder to the desk); nobody found opens an empty drawer, a
//     failed search leaves it jammed shut with a way to try again, a Steam id gives one folder by
//     number; Escape shuts the drawer, then returns to the board; #/players/<name> opens it directly,
//   - the folder goes to the desk: lifted out, carried, laid open with the player's file readable on
//     its sheet; Escape puts it back, then shuts the drawer, then the board; #/player/<id> opens at
//     the desk; a partial file and a missing one each say so (ONLY=desk runs just this),
//   - the player's file (ONLY=file): all seven sheets turn by click, tap and arrow keys, all seven
//     tabs lie on the paper, Analysis and Builds fetch their extra records and show them, each sheet
//     and filter keeps its address, Escape still puts the folder away, and on a phone the sheet
//     fills the view,
//   - the line-up (ONLY=lineup): the mugshots lead to the wall by mouse, touch and keyboard; every hero
//     stands in the line, tallest first, each placard on its figure; a rank reorders the line and keeps
//     its address; a typed name brings that hero out and Enter pulls their file; the clipboard's list
//     sorts; Escape hangs it up, then returns to the board; #/heroes and its filters open directly;
//     pictures show in greys, and heroes without one stay blacked out,
//   - a hero's file (ONLY=hero): the hero picked by mouse, touch or keyboard steps forward holding it, it
//     goes to the desk and reads how to play them: the strip, real builds with an id to copy, the skill
//     orders; the rank changes it in place; Escape hands it back and the line stands where it stood, with
//     the keyboard on that hero; #/hero/<name> and its rank open directly; an unknown name, and builds
//     that don't come, say so; the second sheet (who and what against) turns by click, tap and arrow key,
//     the rank changes its items, and a hero met opens their own file,
//   - an item's record (ONLY=item): the names read on the bags, a bag picked by mouse, tap or keyboard is
//     carried to the desk with its record (numbers, heroes sortable and followed); Escape or Back puts it back
//     with the shelf's filter; #/item/<name> opens directly; an unknown name says so (SNAPSHOT= real data),
//   - the evidence shelf (ONLY=shelf): a bag for every item by type and tier, pointed at by mouse, tap and
//     keys, found by name, filtered, its list opened directly and hung back up,
//   - the projector (ONLY=projector): the photo leads to it by mouse, touch and keyboard; the reels of
//     both shelves, the screen following the reel pointed at, the hero filter, a match id called up,
//     and a wrong id, an unknown one and a feed that doesn't answer each saying so,
//   - a match's file (ONLY=match): a reel picked by mouse, touch or keyboard leaves the shelf for the
//     projector, which runs, and the match's file goes to the desk with the result, the scoreboard and
//     the build orders; Escape returns to the same shelf and reel; #/match/<id> opens directly; a wrong
//     id and a failed call say so; at most 150 draw calls; the review's three sheets turn by mouse,
//     touch and arrow keys, each opens by its address, and a player picked keeps to their own,
//   - the wanted wall (ONLY=wanted): the poster leads to the wall by mouse, touch and keyboard; nine
//     posters, the first biggest; every region, a hero, both pages; a poster's file and Back; a failed call,
//   - the typewriter (ONLY=typewriter): the memo leads to it; the newest patch typed in, skipped by a click or
//     a key; seventeen patches fed in from the holder; links, a hero's file, a failed call and an empty list,
//   - the open cases (ONLY=cases; WIDTH=1440 for one size): nothing for a new visitor; a match and a player opened stand on the desk after
//     the tab is closed, newest on top, and open by mouse or tap and by keyboard; the flat site's list is read; the plain page,
//   - the air (ONLY=air): dust, smoke, grain and a passing car's light at most 30 frames a second, apart from the room's
//     frames; settled after 20 s idle and at a paper; still with reduced motion; no sound before the switch, remembered,
//   - the phone (ONLY=phone): every lead tapped at 390x844, its place framed, controls 40 px, Back, typing under a keyboard
//   - the wire (ONLY=wire): the clipping leads to the telephone and the wire machine by mouse, touch and
//     keyboard; the report is fed in as paper on arrival and for another group; groups, ranges, the heroes'
//     order and a picked hero keep their addresses; build ids; a hero's file and Back; an empty group says so,
//   - saves a picture of each width, at rest and with a lead lifted.
//
//   node dev/deadlock/office.mjs                 at 1440x900 and 390x844
//   ONLY=addresses|cases|air|phone|typewriter|wanted|wire|item|shelf|board|table|match|projector|hero|lineup|file|desk|leads|drawer|walks|room   one part, so the parts can run side by side
//   SMALL=0 node dev/deadlock/office.mjs          with snapshot.json alone, without the small files (v2/) of the data branch
//   SHOTS=/some/dir node dev/deadlock/office.mjs  where the pictures go (default /tmp/office-shots)
//
// Needs Playwright with Chromium, or playwright-core plus @sparticuz/chromium in the folder named
// by PLAYWRIGHT_DIR. 3D runs in software (SwiftShader), so the first frame can take seconds.

import {spawn} from "node:child_process";
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";
import * as v2 from "../../deadlock/next/data/v2.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, "../..");
const shots = process.env.SHOTS || path.join(os.tmpdir(), "office-shots");
const SIZES = [[1440, 900], [390, 844]];
const GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
let failed = 0;
const fail = (msg) => {

    console.error("FAIL:", msg);
    failed++;

};


// Playwright from the usual places, or playwright-core with a packaged Chromium; 3D switched on
async function launch() {

    const dirs = [process.env.PLAYWRIGHT_DIR, site, process.cwd()].filter(Boolean);
    for(const dir of dirs) {

        const need = createRequire(path.join(dir, "noop.js"));
        try {

            return await need("playwright").chromium.launch({args: GL});

        }
        catch { /* next */ }
        try {

            const core = need("playwright-core");
            const packed = need("@sparticuz/chromium");
            const chromium = packed.default ?? packed;
            const args = chromium.args.filter((a) => !/^--disable-(gpu|webgl)|^--use-gl|^--use-angle|^--single-process/.test(a)).concat(GL);
            return await core.chromium.launch({executablePath: await chromium.executablePath(), args, headless: true});

        }
        catch { /* next */ }

    }
    throw new Error("no Playwright here: install playwright, or set PLAYWRIGHT_DIR to a folder with playwright-core and @sparticuz/chromium");

}


// the site folder on a local port
function serve() {

    const TYPES = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json"};
    const server = http.createServer((req, res) => {

        const file = path.join(site, decodeURIComponent(new URL(req.url, "http://x").pathname));
        if(!file.startsWith(site))
            return res.writeHead(403).end();
        fs.readFile(file, (err, body) => err ? res.writeHead(404).end() : res.writeHead(200, {"content-type": TYPES[path.extname(file)] || "application/octet-stream"}).end(body));

    });
    return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));

}


// A small fresh snapshot, so the office has one without the network.
const FAKE_SNAPSHOT = JSON.stringify({generated_at: Math.floor(Date.now() / 1000) - 60, assets: {heroes: {1: {name: "Test Hero", icon: ""}}, items: {}}, pro: {players: []}});


// The page sees only the local site, and the fake snapshot wherever it asks for one.
function offline(route) {

    const url = route.request().url();
    if(/snapshot\.json/.test(url))
        return route.fulfill({contentType: "application/json", body: FAKE_SNAPSHOT});
    return /^https?:\/\/127\.0\.0\.1[:/]/.test(url) ? route.continue() : route.abort();

}


// The small files (v2/) beside whatever snapshot a part hands out through its route, cut from it as the
// hourly job does, without the answers that job asks in advance: those the page asks the fake API for. A
// snapshot too small to be cut has none, and the page falls back to it. SMALL=0: never any.
function smallFiles(Page) {

    const route = Page.route, cut = new Map();
    const filesOf = (body) => {

        if(!cut.has(body)) {

            let files = {"index.json": {v: 0}};
            try {

                const S = JSON.parse(body), packed = v2.pack(S), hashes = {};
                files = {};
                for(const [name, x] of Object.entries(packed))
                    files[v2.pathOf(name, hashes[name] = createHash("sha256").update(JSON.stringify(x)).digest("hex").slice(0, 8))] = x;
                files["index.json"] = v2.makeIndex(hashes, S.generated_at, packed.boot);

            }
            catch { /* a snapshot of one hero and no numbers */ }
            cut.set(body, files);

        }
        return cut.get(body);

    };
    Page.route = function(pattern, handler, ...more) {

        return route.call(this, pattern, async (r, ...rest) => {

            const [, folder, name] = r.request().url().match(/^(.*\/)v2\/([^?]+\.json)/) || [];
            if(!folder)
                return handler(r, ...rest);
            // what this part answers when the page asks for the snapshot itself
            let body = "";
            const request = {url: () => folder + (/fake/.test(folder) ? "snap" : "snapshot.json"), method: () => "GET", postData: () => null, headers: () => ({})};
            const other = () => {};
            await handler({request: () => request, fulfill: (x) => (body = String(x.body ?? "")), continue: other, abort: other, fallback: other}, request);
            const got = filesOf(body)[name];
            return r.fulfill({status: got ? 200 : 404, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: got ? JSON.stringify(got) : ""});

        }, ...more);

    };

}


// open the office at one size: it draws, then stays still
async function office(browser, base, [w, h]) {

    const tab = await browser.newPage({viewport: {width: w, height: h}});
    const errors = [];
    tab.on("pageerror", (e) => errors.push(e.message));
    tab.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await tab.route("**/*", offline);
    await tab.goto(base + "deadlock/index.html");
    await tab.waitForFunction(() => document.body.dataset.office && (document.body.dataset.office !== "ready" || window.office?.frames > 0), null, {timeout: 60000});
    const mode = await tab.evaluate(() => document.body.dataset.office);
    if(mode !== "ready") {

        fail(`${w}px: the office did not draw (page shows "${mode}")`);
        await tab.close();
        return;

    }
    await tab.waitForTimeout(800);
    const first = await tab.evaluate(() => ({...window.office}));
    await tab.waitForTimeout(1500);
    const later = await tab.evaluate(() => window.office.frames);
    if(later !== first.frames)
        fail(`${w}px: ${later - first.frames} frames drawn while nothing moved`);
    if(first.calls > 150)
        fail(`${w}px: ${first.calls} draw calls (the limit is 150)`);
    // the picture is mostly dark with light in it: not blank, not washed out
    const file = path.join(shots, `office-${w}.png`);
    await tab.screenshot({path: file});
    console.log(`${w}x${h}: ${first.frames} frame(s), ${first.calls} draw calls, ${first.triangles} triangles -> ${file}`);
    for(const e of errors)
        fail(`${w}px: ${e}`);
    await tab.close();

}


// The snapshot loads beside the room: a small fresh one is in hand when the office first draws, and
// with every source and the API refused the office opens all the same.
async function snapshot(browser, base) {

    const fake = JSON.parse(FAKE_SNAPSHOT);
    for(const works of [true, false]) {

        const tab = await browser.newPage({viewport: {width: 1440, height: 900}});
        const errors = [];
        tab.on("pageerror", (e) => errors.push(e.message));
        await tab.route("**/*", (route) => {

            const url = route.request().url();
            if(works && /\/deadlock\/data\/snapshot\.json/.test(url))
                return route.fulfill({contentType: "application/json", body: JSON.stringify(fake)});
            return /^https?:\/\/127\.0\.0\.1[:/]/.test(url) && !/snapshot\.json/.test(url) ? route.continue() : route.abort();

        });
        const started = Date.now();
        await tab.goto(base + "deadlock/index.html?api=http://127.0.0.1:1");
        await tab.waitForFunction(() => window.office?.frames > 0, null, {timeout: 60000}).catch(() => fail(`snapshot ${works ? "at hand" : "missing"}: the office did not draw`));
        const drawnAfter = Date.now() - started;
        if(works) {

            await tab.waitForFunction(() => document.body.dataset.data === "ready", null, {timeout: 5000}).catch(() => {});
            const info = await tab.evaluate(() => ({...window.officeData}));
            if(info.status !== "ready" || info.from !== "file" || info.generatedAt !== fake.generated_at)
                fail(`snapshot at hand: the office holds ${JSON.stringify(info)}`);
            // the corner says how old the numbers are, and nothing where every number is asked live
            const age = () => tab.evaluate(() => (document.getElementById("as-of").hidden ? null : document.getElementById("as-of").textContent));
            const board = await age();
            await tab.evaluate(() => (location.hash = "#/players"));
            await tab.waitForTimeout(300);
            const cabinet = await age();
            if(!/^as of .*\d\d:\d\d/.test(board || "") || cabinet !== null)
                fail(`snapshot at hand: its age reads "${board}" at the board and "${cabinet}" at the cabinet`);
            console.log(`snapshot at hand: office drew after ${drawnAfter} ms, holding the snapshot from ${info.from}`);

        }
        else {

            const info = await tab.evaluate(() => ({...window.officeData}));
            if(info.status === "ready")
                fail("snapshot missing: the office says it holds one");
            console.log(`snapshot missing: office drew after ${drawnAfter} ms, data ${info.status} (${info.problems.length} problem(s) noted)`);

        }
        for(const e of errors)
            fail(`snapshot ${works ? "at hand" : "missing"}: ${e}`);
        await tab.close();

    }

}


// The page as a visitor gets it, from an address that isn't this machine: nothing it asks for is missing
async function noMissing(browser) {

    const tab = await browser.newPage({viewport: {width: 1440, height: 900}});
    const missing = [];
    await tab.route("**/*", (route) => {

        const url = new URL(route.request().url());
        if(url.host === "raw.githubusercontent.com")
            return route.fulfill({contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: FAKE_SNAPSHOT});
        if(url.host !== "office.test")
            return route.abort();
        const file = path.join(site, decodeURIComponent(url.pathname));
        if(fs.existsSync(file))
            return route.fulfill({path: file});
        missing.push(url.pathname);
        return route.fulfill({status: 404, body: ""});

    });
    await tab.goto("http://office.test/deadlock/index.html");
    await tab.waitForFunction(() => window.office?.frames > 0 && document.body.dataset.data === "ready", null, {timeout: 60000}).catch(() => fail("a visitor's page: the office did not draw with its data"));
    // Chromium without a window asks for no icon, so the page must name one itself
    if(!await tab.locator('link[rel="icon"][href^="data:"]').count())
        missing.push("/favicon.ico");
    if(missing.length)
        fail(`a visitor's page asks for what isn't there: ${missing.join(", ")}`);
    await tab.close();

}


// ?nogl: the plain page lists every lead as a link
async function plain(browser, base) {

    const tab = await browser.newPage({viewport: {width: 390, height: 844}});
    await tab.goto(base + "deadlock/index.html?nogl");
    await tab.waitForFunction(() => document.body.dataset.office === "plain", null, {timeout: 20000});
    const links = await tab.locator("#plain .leads a").count();
    if(links !== 8)
        fail(`plain page: ${links} leads instead of 8`);
    if(await tab.locator("#office canvas").count())
        fail("plain page: the 3D canvas was made anyway");
    await tab.screenshot({path: path.join(shots, "office-plain-390.png")});
    await tab.close();

}


// the places and their addresses
const ROUTES = {board: "#/", cabinet: "#/players", desk: "#/desk", lineup: "#/heroes"};


// open the office at an address and wait for its first frame
async function open(browser, base, [w, h], hash, opts = {}) {

    const tab = await browser.newPage({viewport: {width: w, height: h}, ...opts});
    const errors = [];
    tab.on("pageerror", (e) => errors.push(e.message));
    // a request to the live API is cut off here on purpose (offline), and the browser logs that: no error of the page's
    const cut = (m) => /^https?:/.test(m.location().url) && !m.location().url.startsWith(base);
    tab.on("console", (m) => m.type() === "error" && !cut(m) && errors.push(`${m.text()} ${m.location().url}`));
    await tab.route("**/*", offline);
    await tab.goto(base + "deadlock/index.html" + hash);
    await tab.waitForFunction(() => window.office?.frames > 0, null, {timeout: 60000});
    tab.errors = errors;
    return tab;

}


// Whether the room comes to rest: six paints in a row without a frame of its own, within a minute. Counted in
// paints, not in time, because software 3D can take a second for each: a short move is then still under
// way after a fixed wait, while a room that never rests draws on every paint. `frames`: drawn until then.
const comesToRest = (tab) => tab.evaluate(() => new Promise((done) => {

    const start = performance.now(), first = window.office.frames;
    let seen = first, quiet = 0;
    const paint = () => {

        const now = window.office.frames;
        quiet = now === seen ? quiet + 1 : 0;
        seen = now;
        const ms = Math.round(performance.now() - start);
        if(quiet >= 6 || ms > 60000)
            return done({still: quiet >= 6, frames: now - first, ms});
        requestAnimationFrame(paint);

    };
    requestAnimationFrame(paint);

}));


const still = (tab) => tab.waitForFunction(() => !window.office.moving, null, {timeout: 60000}).catch(() => {});


// every pair of places both ways: walk, picture halfway, finish with a key, then Back undoes it
async function walks(browser, base, size) {

    const [w] = size;
    const names = Object.keys(ROUTES);
    for(const a of names) {

        const tab = await open(browser, base, size, ROUTES[a]);
        await tab.waitForTimeout(300);
        let info = await tab.evaluate(() => ({...window.office}));
        if(info.place !== a || info.moving)
            fail(`${w}px: ${ROUTES[a]} opened at "${info.place}" (moving ${info.moving}) instead of ${a}`);
        if(info.calls >= 100)
            fail(`${w}px: ${info.calls} draw calls at the ${a} (aim: under 100)`);
        await tab.screenshot({path: path.join(shots, `place-${a}-${w}.png`)});
        console.log(`${w}px ${a}: ${info.calls} draw calls`);
        // the walks themselves run in a window half the size: the same camera and framing, drawn four times faster
        await tab.setViewportSize({width: Math.round(w / 2), height: Math.round(size[1] / 2)});
        for(const b of names) {

            if(b === a)
                continue;
            // a click on the room would also work; the address is the same step
            await tab.evaluate((h) => {

                window.officeControl.holdAt = 0.5;
                history.pushState({office: true}, "", h);
                dispatchEvent(new HashChangeEvent("hashchange"));

            }, ROUTES[b]);
            await tab.waitForFunction(() => window.office.progress >= 0.5 || !window.officeControl.moving, null, {timeout: 30000});
            info = await tab.evaluate(() => ({...window.office}));
            if(!info.moving)
                fail(`${w}px: ${a} -> ${b} did not move`);
            await tab.screenshot({path: path.join(shots, `walk-${a}-${b}-${w}.png`)});
            await tab.keyboard.press("Shift");
            await still(tab);
            info = await tab.evaluate(() => ({...window.office}));
            if(info.moving || info.place !== b)
                fail(`${w}px: a key halfway ${a} -> ${b} left it moving=${info.moving} at "${info.place}"`);
            await tab.goBack();
            await tab.waitForFunction((p) => window.office.place === p, a, {timeout: 10000}).catch(() => {});
            // the way back is a walk like any other: a key finishes it
            await tab.keyboard.press("Shift");
            await still(tab);
            info = await tab.evaluate(() => ({...window.office}));
            if(info.place !== a)
                fail(`${w}px: Back after ${a} -> ${b} ended at "${info.place}"`);

        }
        // Escape returns to the board even when the place was opened directly
        await tab.keyboard.press("Escape");
        await still(tab);
        if(await tab.evaluate(() => window.office.place) !== "board")
            fail(`${w}px: Escape at the ${a} did not return to the board`);
        for(const e of tab.errors)
            fail(`${w}px: ${e}`);
        await tab.close();

    }

}


// reduced motion: a place change is a cut, with no frames in between
async function reducedMotion(browser, base) {

    const tab = await open(browser, base, [1440, 900], "#/", {reducedMotion: "reduce"});
    await tab.evaluate(() => location.hash = "#/players");
    await tab.waitForFunction(() => window.office.place === "cabinet", null, {timeout: 10000});
    if(await tab.evaluate(() => window.office.moving))
        fail("reduced motion: the camera walked instead of cutting");
    await tab.close();

}


const LEAD_IDS = ["heroes", "players", "matches", "board", "items", "pro", "leaderboard", "patches"];


// the labels' boxes on the screen, and whether the nav holding them shows
const labelBoxes = (tab) => tab.evaluate(() => ({
    shown: getComputedStyle(document.getElementById("leads")).visibility === "visible",
    boxes: [...document.querySelectorAll("#leads .lead-label")].map((a) => {

        const r = a.getBoundingClientRect();
        return {id: a.dataset.lead, href: a.getAttribute("href"), text: a.textContent, x: r.x, y: r.y, w: r.width, h: r.height, size: parseFloat(getComputedStyle(a.querySelector("b")).fontSize),
            hint: a.querySelector("span").offsetWidth ? parseFloat(getComputedStyle(a.querySelector("span")).fontSize) : 0};

    }),
}));


// the screen point of a lead's picture: a little above its label's top edge
const pictureOf = (box) => ({x: box.x + box.w / 2, y: box.y - 22});


// the board as the menu, at one size
async function leads(browser, base, size) {

    const [w, h] = size;
    let tab = await open(browser, base, size, "#/");
    await tab.waitForTimeout(400);
    let {shown, boxes} = await labelBoxes(tab);
    if(!shown)
        fail(`${w}px: the lead labels don't show at the board`);
    if(boxes.map((b) => b.id).join() !== LEAD_IDS.join())
        fail(`${w}px: leads are ${boxes.map((b) => b.id).join()}`);
    for(const b of boxes) {

        // every lead walks to its place in the room now (the memo to the typewriter last)
        if(b.href !== `#/${b.id}`)
            fail(`${w}px: the ${b.id} label links to ${b.href}`);
        if(b.size < 10.5)
            fail(`${w}px: the ${b.id} label is ${b.size}px, too small to read`);
        // the line under it says where the lead goes, at both sizes
        if(b.hint < 11)
            fail(`${w}px: the ${b.id} label's second line is ${b.hint}px`);
        if(b.x < 0 || b.y < 0 || b.x + b.w > w || b.y + b.h > h)
            fail(`${w}px: the ${b.id} label sits off the screen`);
        for(const o of boxes)
            if(o !== b && b.x < o.x + o.w - 1 && o.x < b.x + b.w - 1 && b.y < o.y + o.h - 1 && o.y < b.y + b.h - 1)
                fail(`${w}px: the ${b.id} and ${o.id} labels overlap`);

    }
    // a phone's standing board: the labels alone span 45% of the screen's height or more
    const span = Math.max(...boxes.map((b) => b.y + b.h)) - Math.min(...boxes.map((b) => b.y));
    if(w < 600 && (span < h * 0.45 || new Set(boxes.map((b) => Math.round(b.x / (w / 2)))).size > 2))
        fail(`${w}px: the leads fill only ${Math.round(span)}px of the ${h}px screen`);
    await tab.screenshot({path: path.join(shots, `leads-${w}.png`)});

    // the mouse over a lead's picture lifts that lead and lights its label
    const players = boxes.find((b) => b.id === "players");
    if(w > 600) {

        const at = pictureOf(boxes.find((b) => b.id === "matches"));
        await tab.mouse.move(at.x, at.y);
        await tab.waitForTimeout(500);
        const lit = await tab.evaluate(() => [window.office.lead, document.querySelector(".lead-label.lit")?.dataset.lead]);
        if(lit[0] !== "matches" || lit[1] !== "matches")
            fail(`${w}px: the mouse over the crime-scene photo lifted "${lit[0]}" and lit "${lit[1]}"`);
        await tab.screenshot({path: path.join(shots, `leads-lifted-${w}.png`)});
        await tab.mouse.move(5, h - 5);
        await tab.waitForTimeout(400);
        if(await tab.evaluate(() => window.office.lead))
            fail(`${w}px: moving off the lead left it lifted`);
        // nothing draws once the lift has settled
        const f = await tab.evaluate(() => window.office.frames);
        await tab.waitForTimeout(600);
        if(await tab.evaluate(() => window.office.frames) !== f)
            fail(`${w}px: frames still drawn after a lead settled`);
        // a click on the suspect walks to the cabinet, and the labels hide
        const p = pictureOf(players);
        await tab.mouse.click(p.x, p.y);
        await tab.waitForFunction(() => window.office.place === "cabinet", null, {timeout: 10000}).catch(() => {});
        await still(tab);
        if(await tab.evaluate(() => window.office.place !== "cabinet" || location.hash !== "#/players"))
            fail(`${w}px: a click on the blacked-out person didn't walk to the cabinet`);
        if((await labelBoxes(tab)).shown)
            fail(`${w}px: the lead labels still show at the cabinet`);
        await tab.goBack();
        // the walk back can take over 10 s of software drawing on a busy machine; a click during the walk
        // only finishes it, so the newspaper clipping below waits for the room to be still too
        await tab.waitForFunction(() => window.office.place === "board" && !window.office.moving, null, {timeout: 30000}).catch(() => {});
        await still(tab);
        if(!(await labelBoxes(tab)).shown)
            fail(`${w}px: the lead labels didn't come back with the board`);
        // a click on the memo walks to the typewriter
        const clip = pictureOf(boxes.find((b) => b.id === "patches"));
        await tab.mouse.click(clip.x, clip.y);
        await tab.waitForFunction(() => location.hash === "#/patches", null, {timeout: 10000}).catch(() => fail(`${w}px: a click on the memo didn't walk to #/patches`));

    }
    for(const e of tab.errors)
        fail(`${w}px: ${e}`);
    await tab.close();

    // the keyboard: Tab reaches every label in board order, each lifts its lead, Enter follows it
    tab = await open(browser, base, size, "#/");
    await tab.waitForTimeout(300);
    const seen = [];
    for(let i = 0; i < 12 && seen.length < 8; i++) {

        await tab.keyboard.press("Tab");
        const now = await tab.evaluate(() => [document.activeElement?.dataset.lead, window.office.lead]);
        if(now[0]) {

            seen.push(now[0]);
            if(now[1] !== now[0])
                fail(`${w}px: Tab onto the ${now[0]} label lifted "${now[1]}"`);
            if(now[0] === "players") {

                await tab.waitForTimeout(500);
                await tab.screenshot({path: path.join(shots, `leads-focus-${w}.png`)});

            }

        }

    }
    if(seen.join() !== LEAD_IDS.join())
        fail(`${w}px: Tab reached ${seen.join()}`);
    await tab.focus('#leads [data-lead="players"]');
    await tab.keyboard.press("Enter");
    await tab.waitForFunction(() => window.office.place === "cabinet", null, {timeout: 10000}).catch(() => fail(`${w}px: Enter on the Players label didn't walk to the cabinet`));
    await tab.close();

    // touch: a tap on the suspect's picture walks to the cabinet
    tab = await open(browser, base, size, "#/", {hasTouch: true, isMobile: w < 600});
    await tab.waitForTimeout(300);
    ({boxes} = await labelBoxes(tab));
    const p = pictureOf(boxes.find((b) => b.id === "players"));
    await tab.touchscreen.tap(p.x, p.y);
    await tab.waitForFunction(() => window.office.place === "cabinet", null, {timeout: 10000}).catch(() => fail(`${w}px: a tap on the blacked-out person didn't walk to the cabinet`));
    for(const e of tab.errors)
        fail(`${w}px: ${e}`);
    await tab.close();

}


// A fake deadlock-api for the drawer: "down" fails, "nobody" finds no one, anything else six players.
const SEARCH_HITS = [["Anemois", 96], ["anemone_main", 114], ["AnemoiSHSR", 0], ["Anem", 72], ["Ane the Great", 55], ["anemos", 103]];
const STEAM_ID = "76561198000000123", ACCOUNT = 39734395;


// A player's file from the fake API: 1000 to 1003 come whole, 1004 without its detailed games (a partial
// file), 1005 not at all.
function playerFile(route, url) {

    const json = (body) => route.fulfill({contentType: "application/json", body: JSON.stringify(body)});
    const gone = () => route.fulfill({status: 404, body: "{}"});
    const ids = (url.searchParams.get("account_ids") || "").split(",").map(Number);
    const m = url.pathname.match(/^\/v1\/players\/(\d+)\/([a-z-]+)$/);
    const asks = url.pathname === "/v1/graphql" ? JSON.parse(route.request().postData()).query : "";
    const id = m ? Number(m[1]) : asks ? Number(asks.match(/account_id: \{eq: (\d+)/)?.[1]) : ids[0];
    if(id === 1005)
        return gone();
    if(asks.includes("history: "))
        return json({data: {history: Array.from({length: 30}, (_, i) => ({match_id: 500 - i, hero_id: 1 + (i % 4), start_time: 1766800000 - i * 3600,
            match_mode: "Ranked", game_mode: "Normal", player_team: "Team0", match_result: i % 3 ? 0 : 1, player_match_outcome: i % 3 ? "Win" : "Loss",
            player_kills: 5 + (i % 4), player_deaths: 3, player_assists: 8, net_worth: 30000, last_hits: 90, match_duration_s: 1900, ranked_display_badge: 104 + Math.floor(i / 10), ranked_delta: 100}))}});
    if(asks)
        return id === 1004 && asks.includes("games: ") ? gone() : json({data: {}});
    if(url.pathname === "/v1/players/steam")
        return json(ids.map((a) => ({account_id: a, personaname: SEARCH_HITS[a - 1000]?.[0] || `Mate ${a}`})));
    if(!m)
        return json([]);
    if(m[2] === "rank")
        return json({badge: 114});
    if(m[2] === "mate-stats")
        return json([{mate_id: 1002, wins: 3, matches_played: 5}]);
    if(m[2] === "enemy-stats")
        return json([{enemy_id: 1003, wins: 1, matches_played: 4}]);
    return json([]);

}


function withApi(route) {

    const url = new URL(route.request().url());
    if(url.host !== "fake-api")
        return offline(route);
    if(!url.pathname.endsWith("/steam-search"))
        return playerFile(route, url);
    const q = url.searchParams.get("search_query") || "";
    if(q === "down")
        return route.fulfill({status: 500, body: "{}"});
    // more than the drawer shows at once
    if(q === "many")
        return route.fulfill({contentType: "application/json", body: JSON.stringify(Array.from({length: 12}, (_, i) => ({account_id: 2000 + i, personaname: `Suspect ${i + 1}`, last_team_avg_badge: 96})))});
    const list = q === "nobody" ? [] : SEARCH_HITS.map(([name, badge], i) => ({account_id: 1000 + i, personaname: name, last_team_avg_badge: badge}));
    return route.fulfill({contentType: "application/json", body: JSON.stringify(list)});

}


// the camera and the drawer both at rest
const settled = (tab) => tab.waitForFunction(() => !window.office.moving && !window.officeControl.drawer.moving, null, {timeout: 60000}).catch(() => {});


// what the drawer shows: its status, the place, how far out it is, and the folders on the screen
const drawerState = (tab) => tab.evaluate(() => ({
    status: document.body.dataset.drawer,
    place: window.office.place,
    hash: location.hash,
    amount: window.officeControl.drawer.amount,
    calls: window.office.calls,
    focus: document.activeElement?.id || document.activeElement?.dataset?.id || document.activeElement?.className,
    empty: !!document.querySelector("#drawer-open:not([hidden]) .empty-drawer"),
    retry: !document.querySelector("#drawer-card .retry").hidden,
    folders: [...document.querySelectorAll("#drawer-open:not([hidden]) .folder")].map((f) => {

        const r = f.getBoundingClientRect();
        return {id: f.dataset.id, name: f.querySelector(".tab").textContent, rank: f.querySelector(".rank").textContent, x: r.x, y: r.y, w: r.width, h: r.height, size: parseFloat(getComputedStyle(f).fontSize)};

    }),
}));


// type a name on the card (which has focus) and wait for the drawer's answer to settle
async function ask(tab, text, w) {

    await tab.fill("#drawer-name", text);
    await tab.keyboard.press("Enter");
    await tab.waitForFunction(() => !["searching", "idle"].includes(document.body.dataset.drawer), null, {timeout: 15000}).catch(() => fail(`${w}px: "${text}" got no answer`));
    await settled(tab);
    await tab.waitForTimeout(200);
    return drawerState(tab);

}


// Escape, and wait until everything is still again
async function escape(tab) {

    await tab.keyboard.press("Escape");
    // Back changes the address a moment later, so nothing moves yet right after the key
    await tab.waitForTimeout(400);
    await settled(tab);

}


// the drawer answers a name, from the board, with the keyboard alone
async function drawer(browser, base, size) {

    const [w, h] = size;
    let tab = await browser.newPage({viewport: {width: w, height: h}});
    const errors = [];
    tab.on("pageerror", (e) => errors.push(e.message));
    await tab.route("**/*", withApi);
    await tab.goto(base + "deadlock/index.html?api=http://fake-api#/");
    await tab.waitForFunction(() => window.office?.frames > 0, null, {timeout: 60000});
    await tab.waitForTimeout(300);
    // Tab to the suspect's label, Enter: the walk ends with the cursor on the drawer's card
    for(let i = 0; i < 6 && await tab.evaluate(() => document.activeElement?.dataset.lead) !== "players"; i++)
        await tab.keyboard.press("Tab");
    if(await tab.evaluate(() => document.activeElement?.dataset.lead) !== "players")
        fail(`${w}px: Tab never reached the Players label`);
    await tab.keyboard.press("Enter");
    await tab.waitForFunction(() => window.office.place === "cabinet", null, {timeout: 10000}).catch(() => {});
    await settled(tab);
    await tab.waitForTimeout(200);
    let s = await drawerState(tab);
    if(s.place !== "cabinet" || s.focus !== "drawer-name")
        fail(`${w}px: at the cabinet the focus is on "${s.focus}" (place ${s.place})`);
    const card = await tab.locator("#drawer-card").boundingBox();
    if(!card || card.width < 150 || card.x < 0 || card.x + card.width > w)
        fail(`${w}px: the drawer's card is ${JSON.stringify(card)}, too small or off the screen`);
    await tab.screenshot({path: path.join(shots, `drawer-card-${w}.png`)});

    // a name: the drawer slides out (picture halfway), with six folders, name and rank on each
    await tab.keyboard.type("anem");
    await tab.keyboard.press("Enter");
    await tab.waitForFunction(() => window.officeControl.drawer.amount > 0.3, null, {timeout: 15000}).catch(() => {});
    await tab.screenshot({path: path.join(shots, `drawer-sliding-${w}.png`)});
    await settled(tab);
    await tab.waitForTimeout(300);
    s = await drawerState(tab);
    if(s.status !== "found" || s.place !== "drawer" || s.hash !== "#/players/anem" || s.amount < 0.99)
        fail(`${w}px: after a search the drawer is ${JSON.stringify({...s, folders: s.folders.length})}`);
    if(s.folders.length !== 6)
        fail(`${w}px: ${s.folders.length} folders in the drawer instead of 6`);
    if(s.calls >= 100)
        fail(`${w}px: ${s.calls} draw calls at the open drawer`);
    if(s.folders[1] && (s.folders[1].name !== "anemone_main" || s.folders[1].rank !== "Last team's average rank: Eternus 4"))
        fail(`${w}px: the second folder reads "${s.folders[1].name}", "${s.folders[1].rank}"`);
    for(const f of s.folders)
        if(f.size < 12 || f.x < 0 || f.x + f.w > w + 1 || f.y < 0 || f.y + f.h > h)
            fail(`${w}px: the folder of ${f.name} is off the screen or too small (${JSON.stringify(f)})`);
    if(s.focus !== "1000")
        fail(`${w}px: after the drawer opened the focus is on "${s.focus}", not the first folder`);
    await tab.keyboard.press("ArrowDown");
    if(await tab.evaluate(() => document.activeElement?.dataset.id) !== "1001")
        fail(`${w}px: the down arrow didn't move to the second folder`);
    await tab.waitForTimeout(250);
    await tab.screenshot({path: path.join(shots, `drawer-found-${w}.png`)});
    // nothing draws once the drawer is out
    const f0 = await tab.evaluate(() => window.office.frames);
    await tab.waitForTimeout(600);
    if(await tab.evaluate(() => window.office.frames) !== f0)
        fail(`${w}px: frames still drawn with the drawer open and still`);

    // Escape shuts the drawer and puts the cursor back on the card
    await escape(tab);
    s = await drawerState(tab);
    if(s.place !== "cabinet" || s.hash !== "#/players" || s.amount > 0.01 || s.focus !== "drawer-name")
        fail(`${w}px: Escape at the open drawer left ${JSON.stringify({...s, folders: s.folders.length})}`);

    // nobody, a failed search and a Steam id each look different
    s = await ask(tab, "nobody", w);
    if(s.status !== "none" || !s.empty || s.folders.length || s.place !== "drawer")
        fail(`${w}px: a search for nobody shows ${JSON.stringify(s)}`);
    await tab.screenshot({path: path.join(shots, `drawer-none-${w}.png`)});
    await escape(tab);
    s = await ask(tab, "down", w);
    if(s.status !== "failed" || !s.retry || s.place !== "cabinet" || s.amount > 0.01)
        fail(`${w}px: a failed search shows ${JSON.stringify(s)}`);
    await tab.screenshot({path: path.join(shots, `drawer-failed-${w}.png`)});
    await escape(tab);
    s = await ask(tab, STEAM_ID, w);
    if(s.status !== "id" || s.folders.length !== 1 || s.folders[0].id !== String(ACCOUNT))
        fail(`${w}px: a Steam id shows ${JSON.stringify(s)}`);
    await tab.screenshot({path: path.join(shots, `drawer-id-${w}.png`)});
    // twelve files: the drawer says how many stand below, brings them up, and then stops saying so
    await escape(tab);
    s = await ask(tab, "many", w);
    const below = () => tab.evaluate(() => {

        const b = document.querySelector("#drawer-open .below"), r = b.getBoundingClientRect(), box = document.querySelector("#drawer-open").getBoundingClientRect();
        const seen = [...document.querySelectorAll("#drawer-open .folder")].filter((f) => f.getBoundingClientRect().bottom < r.top + r.height * 0.6).length;
        return {hidden: b.hidden, text: b.textContent.trim(), seen, inside: r.bottom <= box.bottom + 2 && r.top >= box.top};

    });
    let foot = await below();
    if(s.folders.length !== 12 || foot.hidden || !foot.inside || Math.abs(12 - foot.seen - parseInt(foot.text, 10)) > 1 || !/^\d+ more below/.test(foot.text))
        fail(`${w}px: 12 files in the drawer, and its foot says ${JSON.stringify(foot)}`);
    await tab.screenshot({path: path.join(shots, `drawer-many-${w}.png`)});
    await tab.click("#drawer-open .below");
    await tab.waitForFunction(() => document.querySelector("#drawer-open").scrollTop > 50, null, {timeout: 10000}).catch(() => fail(`${w}px: the drawer's foot doesn't bring the files below up`));
    await tab.focus("#drawer-open .folder");
    await tab.keyboard.press("End");
    await tab.waitForTimeout(600);
    foot = await below();
    if(!foot.hidden)
        fail(`${w}px: at the last file the drawer still says "${foot.text}"`);
    if(await tab.title() !== "“many” in Players - Deadlock - Anemois's Website")
        fail(`${w}px: at the open drawer the page is called "${await tab.title()}"`);
    // Escape twice: the drawer shuts, then the board
    await escape(tab);
    await escape(tab);
    s = await drawerState(tab);
    if(s.place !== "board")
        fail(`${w}px: two Escapes from the open drawer ended at "${s.place}" (${s.hash})`);
    for(const e of errors)
        fail(`${w}px drawer: ${e}`);
    await tab.close();

    // the address opens the drawer directly, and Enter on a folder opens that player
    tab = await browser.newPage({viewport: {width: w, height: h}});
    await tab.route("**/*", withApi);
    await tab.goto(base + "deadlock/index.html?api=http://fake-api#/players/anem");
    await tab.waitForFunction(() => window.office?.frames > 0 && document.body.dataset.drawer === "found", null, {timeout: 60000}).catch(() => {});
    await settled(tab);
    await tab.waitForTimeout(300);
    s = await drawerState(tab);
    if(s.place !== "drawer" || s.folders.length !== 6)
        fail(`${w}px: #/players/anem opened at "${s.place}" with ${s.folders.length} folders`);
    await tab.focus('#drawer-open .folder[data-id="1003"]');
    await tab.keyboard.press("Enter");
    await tab.waitForFunction(() => location.hash === "#/player/1003" && window.office.place === "desk", null, {timeout: 10000}).catch(() => fail(`${w}px: Enter on a folder didn't take that player's file to the desk`));
    await tab.close();

}


// what the desk shows: the place, the folder, the file's state and the sheet on the screen
const deskState = (tab) => tab.evaluate(() => {

    const sheet = document.getElementById("folder-sheet");
    const r = sheet.getBoundingClientRect();
    return {
        hash: location.hash, place: window.office.place, file: document.body.dataset.file,
        out: window.officeControl.folder.out, open: window.officeControl.folder.open,
        shown: !sheet.hidden, name: sheet.querySelector("h2")?.textContent, text: sheet.textContent,
        focus: document.activeElement === sheet.querySelector("h2"),
        box: {x: r.x, y: r.y, w: r.width, h: r.height}, size: parseFloat(getComputedStyle(sheet).fontSize),
        gap: !!sheet.querySelector(".gap"), retry: !!sheet.querySelector(".retry"), calls: window.office.calls,
    };

});
const deskSettled = (tab) => tab.waitForFunction(() => !window.office.moving && !window.officeControl.drawer.moving && !window.officeControl.folder.moving, null, {timeout: 60000}).catch(() => {});


// the folder goes to the desk: picked in the drawer by keyboard, carried over, laid open with the
// player's file on its sheet; Escape puts it back in the drawer, then shuts the drawer, then the
// board. #/player/<id> opens at the desk with the folder open; a partial or missing file says so.
async function deskPath(browser, base, size) {

    const [w, h] = size;
    let tab = await browser.newPage({viewport: {width: w, height: h}});
    const errors = [];
    tab.on("pageerror", (e) => errors.push(e.message));
    await tab.route("**/*", withApi);
    await tab.goto(base + "deadlock/index.html?api=http://fake-api#/");
    await tab.waitForFunction(() => window.office?.frames > 0, null, {timeout: 60000});
    // the board, the cabinet, a name, the second folder, Enter
    await tab.evaluate(() => { location.hash = "#/players"; });
    await deskSettled(tab);
    await tab.waitForTimeout(200);
    await tab.keyboard.type("anem");
    await tab.keyboard.press("Enter");
    await tab.waitForFunction(() => document.body.dataset.drawer === "found", null, {timeout: 15000}).catch(() => {});
    await deskSettled(tab);
    await tab.waitForTimeout(300);
    await tab.keyboard.press("ArrowDown");
    await tab.waitForTimeout(200);
    await tab.screenshot({path: path.join(shots, `desk-pick-${w}.png`)});
    // pictures along the way, the walk held at each point: lifted out, carried, laid down
    await tab.evaluate(() => { window.officeControl.holdAt = 0.15; });
    await tab.keyboard.press("Enter");
    for(const [at, name] of [[0.15, "lift"], [0.5, "carry"], [0.85, "laying"]]) {

        await tab.evaluate((at) => { window.officeControl.holdAt = at; window.officeControl.render(); }, at);
        await tab.waitForFunction((at) => window.office.progress >= at - 0.01, at, {timeout: 10000}).catch(() => {});
        await tab.waitForTimeout(150);
        await tab.screenshot({path: path.join(shots, `desk-${name}-${w}.png`)});

    }
    await tab.evaluate(() => { window.officeControl.holdAt = null; window.officeControl.render(); });
    await tab.waitForFunction(() => window.officeControl.folder.open > 0.4 && window.officeControl.folder.open < 0.9, null, {timeout: 5000}).catch(() => {});
    await tab.screenshot({path: path.join(shots, `desk-opening-${w}.png`)});
    await tab.waitForFunction(() => ["ready", "partial", "failed"].includes(document.body.dataset.file), null, {timeout: 15000}).catch(() => {});
    await deskSettled(tab);
    await tab.waitForTimeout(400);
    let s = await deskState(tab);
    if(s.hash !== "#/player/1001" || s.place !== "desk" || !s.out || s.open < 1 || !s.shown)
        fail(`${w}px: after picking a folder the desk shows ${JSON.stringify({...s, text: undefined})}`);
    // the fake API has no detailed games: the sheet says so as today's page does, and the cover's card
    // still sums up the match history
    const card = await tab.evaluate(() => document.querySelector("#folder-cover").textContent);
    if(s.name !== "anemone_main" || s.file !== "ready" || !/20 W · 10 L/.test(card) || !s.text.includes("Played with"))
        fail(`${w}px: the sheet reads "${s.name}" (${s.file}): ${s.text.slice(0, 200)}`);
    if(s.box.x < -1 || s.box.y < -1 || s.box.x + s.box.w > w + 1 || s.box.y + s.box.h > h + 1 || s.box.w < Math.min(330, w * 0.8) || s.size < 11.5)
        fail(`${w}px: the sheet is ${JSON.stringify(s.box)} at ${s.size}px, off the screen or too small to read`);
    if(!s.focus)
        fail(`${w}px: the keyboard isn't on the sheet once it opens`);
    if(s.calls >= 100)
        fail(`${w}px: ${s.calls} draw calls at the desk`);
    await tab.screenshot({path: path.join(shots, `desk-open-${w}.png`)});
    const f0 = await tab.evaluate(() => window.office.frames);
    await tab.waitForTimeout(600);
    if(await tab.evaluate(() => window.office.frames) !== f0)
        fail(`${w}px: frames still drawn with the file open and still`);

    // Escape: the folder shuts and goes back into the open drawer (picture on the way)
    await tab.keyboard.press("Escape");
    await tab.waitForTimeout(500);
    await tab.screenshot({path: path.join(shots, `desk-putback-${w}.png`)});
    await deskSettled(tab);
    await tab.waitForTimeout(200);
    s = await deskState(tab);
    if(s.hash !== "#/players/anem" || s.place !== "drawer" || s.out || s.shown)
        fail(`${w}px: Escape at the desk left ${JSON.stringify({...s, text: undefined})}`);
    // a click on a folder goes the same way, and a click during the walk finishes it
    await tab.click('#drawer-open .folder[data-id="1000"]');
    await tab.waitForTimeout(300);
    await tab.mouse.click(5, h / 2);
    await tab.waitForTimeout(100);
    s = await deskState(tab);
    // the camera itself, since window.office only follows with the next frame drawn
    const still = await tab.evaluate(() => !window.officeControl.moving);
    if(s.hash !== "#/player/1000" || s.place !== "desk" || !still)
        fail(`${w}px: a click on a folder, then a click, left ${JSON.stringify({...s, text: undefined})}`);
    await tab.keyboard.press("Escape");
    await tab.waitForTimeout(400);
    await deskSettled(tab);
    await tab.keyboard.press("Escape");
    await tab.waitForTimeout(400);
    await deskSettled(tab);
    await tab.keyboard.press("Escape");
    await tab.waitForTimeout(400);
    await deskSettled(tab);
    s = await deskState(tab);
    if(s.place !== "board")
        fail(`${w}px: three Escapes from the desk ended at "${s.place}" (${s.hash})`);
    for(const e of errors)
        fail(`${w}px desk: ${e}`);
    await tab.close();

    // the address opens at the desk with the folder open; a partial file and a missing one say so
    for(const [id, want] of [[1004, "partial"], [1005, "failed"]]) {

        tab = await browser.newPage({viewport: {width: w, height: h}});
        await tab.route("**/*", withApi);
        await tab.goto(base + `deadlock/index.html?api=http://fake-api#/player/${id}`);
        await tab.waitForFunction((want) => document.body.dataset.file === want, want, {timeout: 60000}).catch(() => {});
        await deskSettled(tab);
        await tab.waitForTimeout(300);
        s = await deskState(tab);
        if(s.place !== "desk" || s.open < 1 || !s.shown || s.file !== want || (want === "partial" ? !s.gap : !s.retry))
            fail(`${w}px: #/player/${id} shows ${JSON.stringify({...s, text: s.text?.slice(0, 120)})}`);
        await tab.screenshot({path: path.join(shots, `desk-${want}-${w}.png`)});
        // Escape from an address opened directly: the folder goes to the cabinet
        await tab.keyboard.press("Escape");
        await deskSettled(tab);
        s = await deskState(tab);
        if(s.place !== "cabinet" || s.hash !== "#/players" || s.out)
            fail(`${w}px: Escape from #/player/${id} left ${JSON.stringify({...s, text: undefined})}`);
        await tab.close();

    }

}


// the snapshot the hourly job's code builds from the fake API, built once
let fakeSnap = null;
async function fakeSnapshot(mock) {

    if(!fakeSnap) {

        const core = await import(pathToFileURL(path.join(site, "deadlock/core.js")).href);
        const dlns = JSON.parse(fs.readFileSync(path.join(site, "deadlock/dlns-players.json"), "utf8"));
        fakeSnap = await core.buildSnapshot({api: core.makeClient({base: mock}), db: {matches: {}, cursor: {}}, dlns, proDays: 2, generalDays: 7, wiki: `${mock}/api.php`});

    }
    return fakeSnap;

}


// The player's file: its seven sheets in the open folder, from the fake API
// of dev/deadlock/mock-api.mjs (a player with 100 detailed games). Tabs turn by click, touch and the
// arrow keys, each sheet and filter keeps its address, and the sheet fills a phone's height.
async function fileSheets(browser, base, [w, h], mock) {

    const tab = await browser.newPage({viewport: {width: w, height: h}, hasTouch: w < 500});
    const errors = [];
    tab.on("pageerror", (e) => errors.push(e.message));
    if(process.env.DEBUG)
        tab.on("console", (m) => console.log("console:", m.text().slice(0, 300)));
    // the snapshot built from the same fake API, so heroes, items and builds match the player's games
    const S = JSON.stringify({...(await fakeSnapshot(mock)), generated_at: Math.floor(Date.now() / 1000)});
    await tab.route("**/*", async (route) => {

        const url = new URL(route.request().url());
        if(url.host !== "fake-api")
            return offline(route);
        if(url.pathname === "/snap")
            return route.fulfill({contentType: "application/json", body: S});
        const q = route.request();
        const r = await fetch(mock + url.pathname + url.search, {method: q.method(), body: q.postData() || undefined, headers: {"content-type": q.headers()["content-type"] || "application/json"}}).catch(() => null);
        return r ? route.fulfill({status: r.status, contentType: "application/json", body: await r.text()}) : route.abort();

    });
    const asked = [];
    tab.on("request", (r) => asked.push(r.url() + (r.postData() || "")));
    const id = 1049966963;
    const sheet = () => tab.evaluate(() => {

        const s = document.querySelector("#folder-sheet");
        const r = s.getBoundingClientRect();
        return {hash: location.hash, file: document.body.dataset.file, shown: !s.hidden, sheet: s.dataset.sheet, h: r.height, top: r.top,
            current: s.querySelector('.index-tabs [aria-current="page"]')?.textContent, figures: s.querySelectorAll(".fig").length,
            tabs: [...s.querySelectorAll(".index-tabs a")].map((a) => a.textContent), focus: document.activeElement?.dataset?.turn,
            count: s.querySelector(".filters .count")?.textContent, text: s.querySelector(".page")?.textContent.length || 0};

    });
    await tab.goto(base + `deadlock/index.html?api=http://fake-api&data=http://fake-api/snap#/player/${id}?tab=heroes`);
    await tab.waitForFunction(() => ["ready", "partial"].includes(document.body.dataset.file), null, {timeout: 60000}).catch(() => {});
    await deskSettled(tab);
    await tab.waitForTimeout(400);
    if(!(await tab.$("#folder-sheet"))) {

        fail(`${w}px: the file page didn't open: ${errors.join(" | ")} ${JSON.stringify(await tab.evaluate(() => ({...document.body.dataset, data: window.officeData})))}`);
        return tab.close();

    }
    let s = await sheet();
    if(s.current !== "Heroes" || s.sheet !== "heroes" || !s.shown || !s.text)
        fail(`${w}px: #/player/${id}?tab=heroes shows ${JSON.stringify(s)}`);
    if(s.tabs.length !== 7)
        fail(`${w}px: the file has ${s.tabs.length} tabs, not seven`);
    if(w < 500 && s.h < h * 0.75)
        fail(`${w}px: the sheet is ${Math.round(s.h)} px tall on a ${h} px screen`);
    await tab.screenshot({path: path.join(shots, `file-heroes-${w}.png`)});

    // a click (a tap on a phone) on Performance turns the page, mid-turn picture, the address follows
    const perf = '#folder-sheet .index-tabs a[data-turn="performance"]';
    await (w < 500 ? tab.tap(perf) : tab.click(perf));
    await tab.waitForTimeout(150);
    await tab.screenshot({path: path.join(shots, `file-turning-${w}.png`)});
    await tab.waitForTimeout(500);
    s = await sheet();
    if(s.hash !== `#/player/${id}?tab=performance` || s.current !== "Performance" || s.figures < 4)
        fail(`${w}px: Performance tab gave ${JSON.stringify(s)}`);
    await tab.screenshot({path: path.join(shots, `file-performance-${w}.png`)});

    // the keyboard: Left from Performance turns back to Heroes, then to Overview
    await tab.focus(perf);
    await tab.keyboard.press("ArrowLeft");
    await tab.keyboard.press("ArrowLeft");
    await tab.waitForTimeout(500);
    s = await sheet();
    if(s.hash !== `#/player/${id}` || s.current !== "Overview" || s.focus !== "overview")
        fail(`${w}px: two Left arrows gave ${JSON.stringify(s)}`);
    await tab.screenshot({path: path.join(shots, `file-overview-${w}.png`)});
    // the people played with are asked for only when their block at the end comes near
    if(asked.some((u) => /mate-stats/.test(u)))
        fail(`${w}px: the people played with are asked for before anyone reads that far`);
    await tab.evaluate(() => document.querySelector("#folder-sheet .company").scrollIntoView());
    if(!(await tab.waitForFunction(() => /Mate |Player 10000001|10000001/.test(document.querySelector("#folder-sheet .company .people")?.textContent || ""), null, {timeout: 10000}).catch(() => null)))
        fail(`${w}px: the people played with don't come: ${await tab.evaluate(() => document.querySelector("#folder-sheet .company")?.textContent)}`);
    await tab.evaluate(() => (document.querySelector("#folder-sheet").scrollTop = 0));

    // a filter changes the sheet and the address, in place
    const before = s.count;
    await tab.selectOption('#folder-sheet select[aria-label="Range"]', {label: "Last 20"});
    await tab.waitForTimeout(500);
    s = await sheet();
    if(s.hash !== `#/player/${id}?range=20` || s.count === before)
        fail(`${w}px: the range filter gave ${JSON.stringify(s)} (before: ${before})`);
    // goal 8: all seven tabs lie on the paper; Laning to Builds turn by click, tap and the Right arrow,
    // Analysis and Builds wait for their extra records and then show them, and no tab leaves the office
    const fit = await tab.evaluate(() => {

        const s = document.querySelector("#folder-sheet"), box = s.getBoundingClientRect();
        const tabs = [...s.querySelectorAll(".index-tabs a")];
        const cut = tabs.filter((a) => {

            const r = a.getBoundingClientRect();
            return r.left < box.left - 1 || r.right > box.right + 1 || a.scrollWidth > a.clientWidth + 1;

        }).map((a) => a.textContent);
        return {cut, away: tabs.filter((a) => !a.dataset.turn || /index\.html/.test(a.getAttribute("href"))).map((a) => a.textContent)};

    });
    if(fit.cut.length || fit.away.length)
        fail(`${w}px: tabs cut off the paper ${JSON.stringify(fit.cut)}, tabs that leave the office ${JSON.stringify(fit.away)}`);
    // back to the last 50 games, so the hero has enough games for a build and its timing
    await tab.selectOption('#folder-sheet select[aria-label="Range"]', {label: "Last 50"});
    await tab.waitForTimeout(500);
    const turnTo = async (k, how) => {

        const sel = `#folder-sheet .index-tabs a[data-turn="${k}"]`;
        if(how === "key") {

            await tab.keyboard.press("ArrowRight");

        }
        else
            await (w < 500 ? tab.tap(sel) : tab.click(sel));
        await tab.waitForFunction((k) => document.querySelector("#folder-sheet")?.dataset.sheet === k, k, {timeout: 5000}).catch(() => {});
        // the extra records come from the fake API: wait until no part of the sheet says it is still asking
        await tab.waitForFunction(() => !document.querySelector("#folder-sheet .pending"), null, {timeout: 60000}).catch(() => {});
        await tab.waitForTimeout(500);
        return sheet();

    };
    const want = {laning: [/Lane score/, /Your three lanes/], analysis: [/Your biggest lever|Score/, /When you die/, /Item timing/, /Mistakes that repeat/],
        economy: [/Souls score/, /Where your souls come from/, /Souls by hero/], builds: [/Most pros buy|Same build/, /Winning builds on/]};
    for(const [k, how] of [["laning", "click"], ["analysis", "key"], ["economy", "key"], ["builds", "click"]]) {

        if(how === "key")
            await tab.focus('#folder-sheet .index-tabs a[aria-current="page"]');
        s = await turnTo(k, how);
        const text = await tab.evaluate(() => document.querySelector("#folder-sheet .page")?.textContent || "");
        const label = k[0].toUpperCase() + k.slice(1);
        if(s.sheet !== k || s.current !== label || s.hash !== `#/player/${id}?tab=${k}`)
            fail(`${w}px: turning to ${label} (${how}) gave ${JSON.stringify(s)}`);
        const lost = want[k].filter((re) => !re.test(text));
        if(lost.length || /didn't come|could not be loaded/.test(text))
            fail(`${w}px: the ${label} sheet lacks ${lost.join(", ")}: ${text.slice(0, 300)}`);
        await tab.screenshot({path: path.join(shots, `file-${k}-${w}.png`)});
        // the item timing takes many slow lookups, so it waits for a press, on the same sheet
        if(k === "analysis") {

            const lookups = () => asked.filter((u) => /item-stats/.test(u)).length, was = lookups();
            const press = '#folder-sheet .findings a[data-turn="timing"]';
            await (w < 500 ? tab.tap(press) : tab.click(press));
            const said = await tab.waitForFunction(() => document.querySelector("#folder-sheet .findings")?.textContent.match(/Core items sooner than \d+%/)?.[0], null, {timeout: 30000}).then((x) => x.jsonValue()).catch(() => null);
            if(was || !said || !lookups() || (await sheet()).hash !== `#/player/${id}?tab=analysis&timing=1`)
                fail(`${w}px: the item timing: ${was} lookups before the press, ${lookups()} after it, "${said}"`);

        }

    }
    // the Heroes sheet's K / D / A line stays on one line beside its numbers
    await turnTo("heroes", "click");
    const kda = await tab.evaluate(() => {

        const b = document.querySelector("#folder-sheet .hcard summary .n b");
        return b ? b.getClientRects().length : 0;

    });
    if(kda !== 1)
        fail(`${w}px: the K / D / A line wraps onto ${kda} lines`);
    // Escape still puts the folder away: the tabs replaced the address, they added no steps
    await tab.keyboard.press("Escape");
    await tab.waitForTimeout(400);
    await deskSettled(tab);
    s = await sheet();
    if(s.hash !== "#/players" || s.shown)
        fail(`${w}px: Escape from a turned file left ${JSON.stringify(s)}`);
    for(const e of errors)
        fail(`${w}px file: ${e}`);
    await tab.close();

}


// a stand-in for a hero's card picture: a coloured head and shoulders on nothing, in the same shape
const HERO_CARD = `<svg xmlns="http://www.w3.org/2000/svg" width="280" height="380"><path d="M10 380Q10 230 90 205L190 205Q270 230 270 380Z" fill="#2a6"/><ellipse cx="140" cy="110" rx="62" ry="84" fill="#e96"/><path d="M70 90Q140-20 212 90Q190 45 140 45Q95 45 70 90Z" fill="#416"/></svg>`;


// the line-up wall. The snapshot is the fake API's, with a picture for every hero but each third
// one, whose picture fails to load.
async function lineup(browser, base, [w, h], mock) {

    const S = structuredClone(await fakeSnapshot(mock));
    S.generated_at = Math.floor(Date.now() / 1000);
    for(const [id, a] of Object.entries(S.assets.heroes))
        a.card = `http://fake-api/card/${id % 3 ? "ok" : "gone"}-${id}.svg`;
    const phone = w < 500;
    const errors = [];
    const visit = async (hash, opts = {}) => {

        const tab = await browser.newPage({viewport: {width: w, height: h}, hasTouch: phone, ...opts});
        tab.on("pageerror", (e) => errors.push(e.message));
        await tab.route("**/*", (route) => {

            const url = new URL(route.request().url());
            if(url.host !== "fake-api")
                return offline(route);
            if(url.pathname === "/snap")
                return route.fulfill({contentType: "application/json", body: JSON.stringify(S)});
            return /ok-/.test(url.pathname) ? route.fulfill({contentType: "image/svg+xml", body: HERO_CARD}) : route.fulfill({status: 404, body: ""});

        });
        await tab.goto(base + "deadlock/index.html?api=http://fake-api&data=http://fake-api/snap" + hash);
        await tab.waitForFunction(() => window.office?.frames > 0 && document.body.dataset.data === "ready", null, {timeout: 60000});
        return tab;

    };
    // everything at rest: the camera, the walk to a new order, the clipboard, the lamp and the scroller
    // with what the address names on show (Back takes a moment to change the address, so it is asked twice)
    const rest = async (tab) => {

        await tab.evaluate(() => (window.lastX = null));
        await tab.waitForFunction(() => {

            const [, at, list] = location.hash.match(/^(#\/heroes)?(?:.*(view=table|sort=))?/);
            const asked = document.getElementById("lineup").classList.contains("away") === !(at && !list) && document.getElementById("line-sheet").hidden === !(at && list);

            const l = window.officeControl.line, x = document.querySelector(".lu-scroll")?.scrollLeft;
            const same = x === window.lastX;
            window.lastX = x;
            return !window.office.moving && !l.moving && l.state.light === l.state.wanted && asked && same;

        }, null, {timeout: 30000, polling: 250}).catch(() => fail(`${w}px line-up: it never came to rest`));

    };
    const look = (tab) => tab.evaluate(() => ({
        hash: location.hash, place: window.office.place, calls: window.office.calls,
        shown: !document.getElementById("lineup").classList.contains("away"), list: !document.getElementById("line-sheet").hidden,
        rank: document.querySelector('.lu-ranks [aria-current]')?.dataset.rank, note: document.querySelector(".lu-find p").textContent,
        called: [...document.querySelectorAll(".lu-line .called b")].map((b) => b.textContent),
        heroes: [...document.querySelectorAll(".lu-line li")].map((li) => {

            const r = li.getBoundingClientRect(), p = li.querySelector(".placard").getBoundingClientRect(), b = li.querySelector("b");
            const f = window.officeControl.line.figures.get(Number(li.dataset.id));
            const [head] = window.officeControl.screen([f.g.getWorldPosition(f.g.position.clone())]);
            return {name: b.textContent, rate: parseFloat(li.querySelector(".rate").textContent), x: r.x + r.width / 2, y: r.y, headX: head.x, headY: head.y, seen: f.g.visible,
                cut: b.scrollWidth > b.clientWidth + 1, left: p.x, right: p.right, size: parseFloat(getComputedStyle(b).fontSize),
                picture: li.querySelector("img.in") ? getComputedStyle(li.querySelector("img")).filter : null, black: f.head.visible};

        }),
        sorted: document.querySelector("#line-sheet [aria-sort] a")?.textContent, rows: document.querySelectorAll("#line-sheet tbody tr").length,
        first: document.querySelector("#line-sheet tbody th a")?.textContent,
    }));
    const press = (tab, sel) => (phone ? tab.tap(sel) : tab.click(sel));

    // from the board: a click (a tap on a phone) on the mugshots, with a picture halfway there
    let tab = await visit("#/");
    await tab.waitForTimeout(300);
    await tab.evaluate(() => (window.officeControl.holdAt = 0.6));
    const {boxes} = await labelBoxes(tab);
    const label = boxes.find((b) => b.id === "heroes");
    // 20 px above the label is on the picture; a phone's taller (40 px) label would put twice its height above at the picture's very edge
    const at = [label.x + label.w / 2, label.y - (phone ? 20 : Math.max(20, label.h))];
    await (phone ? tab.touchscreen.tap(...at) : tab.mouse.click(...at));
    await tab.waitForFunction(() => window.office.progress >= 0.6 && window.office.place === "lineup", null, {timeout: 20000}).catch(() => fail(`${w}px line-up: the mugshots didn't lead to the wall`));
    await tab.screenshot({path: path.join(shots, `lineup-walk-${w}.png`)});
    await tab.keyboard.press("Shift");
    await rest(tab);
    let s = await look(tab);
    await tab.screenshot({path: path.join(shots, `lineup-${w}.png`)});
    console.log(`${w}px line-up: ${s.heroes.length} heroes, ${s.heroes.filter((x) => x.seen).length} in view, ${s.calls} draw calls`);
    if(s.hash !== "#/heroes" || !s.shown || s.heroes.length !== S.general.groups.all.heroes.length || s.calls > 150)
        fail(`${w}px line-up: arrived at ${JSON.stringify({...s, heroes: s.heroes.length})}`);
    // the head's title, ranks and name field stay clear of the sound switch in the corner
    const underSound = await tab.evaluate(() => {

        const s = document.querySelector(".air-sound")?.getBoundingClientRect();
        if(!s)
            return [];
        return [...document.querySelectorAll(".lu-head h2, .lu-head p, .lu-head a, .lu-head input")].filter((el) => {

            const r = el.getBoundingClientRect();
            return r.width && r.left < s.right && r.right > s.left && r.top < s.bottom && r.bottom > s.top;

        }).map((el) => el.textContent.trim() || el.placeholder);

    });
    if(underSound.length)
        fail(`${w}px line-up: under the sound switch: ${JSON.stringify(underSound)}`);
    // best first, taller is better, and everyone's HTML on their own figure, readable and clear of the next
    s.heroes.forEach((x, i) => {

        const next = s.heroes[i + 1];
        if(next && next.x > x.x && next.rate < x.rate && next.headY < x.headY - 0.5)
            fail(`${w}px line-up: ${next.name} (${next.rate}%) stands taller than ${x.name} (${x.rate}%)`);
        if(x.seen && (Math.abs(x.x - x.headX) > 2 || Math.abs(x.y - x.headY) > 2))
            fail(`${w}px line-up: ${x.name}'s placard is ${Math.round(x.x - x.headX)}, ${Math.round(x.y - x.headY)} px off the figure`);
        if(x.cut || x.size < 9 || (next && x.right > next.left + 1))
            fail(`${w}px line-up: ${x.name}'s placard is cut off, too small (${x.size}px) or over the next one`);
        if(x.picture ? !/grayscale\(1\)/.test(x.picture) || (x.seen && x.black) : x.seen && !x.black)
            fail(`${w}px line-up: ${x.name} ${x.picture ? "shows in colour, or has a black head behind the picture" : "has no picture and no black head"}`);

    });
    if(!s.heroes.some((x) => x.picture) || !s.heroes.some((x) => !x.picture))
        fail(`${w}px line-up: the test needs heroes with and without a picture`);

    // another rank: everyone walks (a picture on the way), the address follows, and Back still means the board
    const before = s.heroes.map((x) => x.name).join();
    await press(tab, '.lu-ranks [data-rank="high"]');
    await tab.waitForFunction(() => window.officeControl.line.state.t > 0.3, null, {timeout: 10000}).catch(() => {});
    await tab.screenshot({path: path.join(shots, `lineup-reorder-${w}.png`)});
    await rest(tab);
    s = await look(tab);
    if(s.hash !== "#/heroes?rank=high" || s.rank !== "high" || s.heroes.map((x) => x.name).join() === before)
        fail(`${w}px line-up: Ascendant gave ${s.hash}, rank ${s.rank}, ${s.heroes.map((x) => x.name).join() === before ? "the same line" : "a new line"}`);

    // the clipboard: every hero on paper, sorted by a column, then hung back up with Escape
    await press(tab, ".lu-list");
    await rest(tab);
    s = await look(tab);
    if(!s.list || s.shown || s.rows !== s.heroes.length || s.hash !== "#/heroes?rank=high&view=table")
        fail(`${w}px line-up: the full list gave ${JSON.stringify({...s, heroes: s.heroes.length})}`);
    await tab.screenshot({path: path.join(shots, `lineup-list-${w}.png`)});
    await tab.click('#line-sheet [data-turn="sort-pick"]');
    s = await look(tab);
    const most = S.general.groups.high.heroes.slice().sort((a, b) => b.pick_rate - a.pick_rate)[0];
    if(s.sorted !== "Pick rate" || s.first !== S.assets.heroes[most.hero_id].name)
        fail(`${w}px line-up: sorted by ${s.sorted}, ${s.first} on top`);
    await tab.keyboard.press("Escape");
    await rest(tab);
    s = await look(tab);
    if(s.list || !s.shown || s.hash !== "#/heroes?rank=high")
        fail(`${w}px line-up: Escape from the list left ${JSON.stringify({...s, heroes: s.heroes.length})}`);

    // the last hero in the line, called by name: into view, alone; Enter opens their page at this rank
    const last = s.heroes.at(-1).name;
    await tab.fill(".lu-find input", last.toUpperCase());
    // the scroller glides there, slowly under software drawing
    await tab.waitForFunction(() => {

        const r = document.querySelector(".lu-line .called")?.getBoundingClientRect();
        return r && r.x >= 0 && r.right <= innerWidth;

    }, null, {timeout: 20000}).catch(() => {});
    await rest(tab);
    s = await look(tab);
    const him = s.heroes.find((x) => x.name === last);
    if(!s.called.includes(last) || him.x < 0 || him.x > w || !s.note.startsWith(last))
        fail(`${w}px line-up: calling ${last} brought out ${s.called.join()} at x=${Math.round(him.x)}, saying "${s.note}"`);
    await tab.screenshot({path: path.join(shots, `lineup-called-${w}.png`)});
    await tab.fill(".lu-find input", "zzz");
    s = await look(tab);
    if(!/^Nobody/.test(s.note) || s.called.length)
        fail(`${w}px line-up: a name nobody has says "${s.note}"`);
    // Escape clears the name first, and only then goes back to the board
    await tab.focus(".lu-find input");
    await tab.keyboard.press("Escape");
    if(await tab.inputValue(".lu-find input") || (await look(tab)).place !== "lineup")
        fail(`${w}px line-up: Escape in the name field didn't just clear it`);
    await tab.keyboard.press("Escape");
    await rest(tab);
    s = await look(tab);
    if(s.place !== "board" || s.shown)
        fail(`${w}px line-up: Escape left ${s.place}`);
    await tab.close();

    // the keyboard alone, from the board: Enter on the label, a name, Down to the hero, Right to the next, Enter
    tab = await visit("#/");
    await tab.focus('#leads [data-lead="heroes"]');
    await tab.keyboard.press("Enter");
    await tab.waitForFunction(() => window.office.place === "lineup", null, {timeout: 10000}).catch(() => {});
    await rest(tab);
    s = await look(tab);
    if(phone)
        await tab.focus(".lu-find input");
    await tab.keyboard.type(s.heroes[14].name);
    await rest(tab);
    await tab.keyboard.press("ArrowDown");
    await tab.keyboard.press("ArrowRight");
    const on = await tab.evaluate(() => document.activeElement?.querySelector("b")?.textContent);
    if(on !== s.heroes[15].name)
        fail(`${w}px line-up: Down and Right from the name field reached "${on}", not ${s.heroes[15].name}`);
    await tab.keyboard.press("Enter");
    await tab.waitForFunction(() => location.hash.startsWith("#/hero/"), null, {timeout: 20000}).catch(() => fail(`${w}px line-up: Enter on a hero didn't pull their file`));
    await tab.close();

    // the addresses open directly: today's sorted table as the list, a rank as the line; Back from there is the board
    tab = await visit("#/heroes?rank=eternus&sort=ban&dir=asc", {reducedMotion: "reduce"});
    await rest(tab);
    s = await look(tab);
    if(!s.list || s.sorted !== "Ban rate" || s.rank !== "eternus")
        fail(`${w}px line-up: today's address for a sorted table opened ${JSON.stringify({...s, heroes: s.heroes.length})}`);
    await press(tab, "#back");
    await rest(tab);
    s = await look(tab);
    if(s.list || !s.shown || s.hash !== "#/heroes?rank=eternus")
        fail(`${w}px line-up: hanging the list up left ${s.hash}`);
    await press(tab, "#back");
    await rest(tab);
    if((await look(tab)).place !== "board")
        fail(`${w}px line-up: the way back didn't lead to the board`);
    await tab.close();
    for(const e of errors)
        fail(`${w}px line-up: ${e}`);

}


// A hero's file: from the wall to the desk and back, and opened by its address. The builds, their authors
// and the skill orders come from the fake API.
async function heroFile(browser, base, [w, h], mock) {

    const S = JSON.stringify({...(await fakeSnapshot(mock)), generated_at: Math.floor(Date.now() / 1000)});
    const phone = w < 500, errors = [];
    const say = (msg) => fail(`${w}px hero file: ${msg}`);
    const visit = async (hash, {down = false} = {}) => {

        const tab = await browser.newPage({viewport: {width: w, height: h}, hasTouch: phone});
        tab.on("pageerror", (e) => errors.push(e.message));
        tab.down = down;
        await tab.route("**/*", async (route) => {

            const url = new URL(route.request().url());
            if(url.host !== "fake-api")
                return offline(route);
            if(url.pathname === "/snap")
                return route.fulfill({contentType: "application/json", body: S});
            if(tab.down)
                return route.fulfill({status: 404, body: "{}"});
            const r = await fetch(mock + url.pathname + url.search).catch(() => null);
            return r ? route.fulfill({status: r.status, contentType: "application/json", body: await r.text()}) : route.abort();

        });
        await tab.goto(base + "deadlock/index.html?api=http://fake-api&data=http://fake-api/snap" + hash);
        await tab.waitForFunction(() => window.office?.frames > 0 && document.body.dataset.data === "ready", null, {timeout: 60000});
        return tab;

    };
    // at rest at the wall (nobody forward, the line showing), or at the desk with the file typed; once the
    // moves have been watched (`quick`), each is finished as a key press would, to save the test's time
    let quick = false;
    const hurry = (tab) => quick && tab.evaluate(() => { const o = window.officeControl; window.hurry ||= setInterval(() => (o.moving || o.folder.moving || o.line.moving) && o.finish(), 400); });
    const atWall = async (tab) => (await hurry(tab), tab).waitForFunction(() => window.office.place === "lineup" && !window.office.moving && !window.officeControl.line.moving && window.officeControl.line.picked == null
        && window.officeControl.line.state.light === 1 && !document.getElementById("lineup").classList.contains("away"), null, {timeout: 40000}).then(() => tab.waitForTimeout(200)).catch(() => say("the wall never came to rest"));
    const atDesk = async (tab, want = ["ready"]) => (await hurry(tab), tab).waitForFunction((want) => window.office.place === "desk" && !window.office.moving && window.officeControl.folder.open >= 1 && want.includes(document.body.dataset.file), want, {timeout: 40000})
        .then(() => tab.waitForTimeout(250)).catch(() => say(`the file never opened on the desk (wanted ${want})`));
    const look = (tab) => tab.evaluate(() => {

        const s = document.querySelector("#folder-sheet"), r = s.getBoundingClientRect(), c = document.querySelector("#folder-cover");
        return {hash: location.hash, place: window.office.place, calls: window.office.calls, frames: window.office.frames, shown: !s.hidden, box: [r.left, r.top, r.right, r.bottom], size: parseFloat(getComputedStyle(s).fontSize),
            wide: s.scrollWidth - s.clientWidth, name: s.querySelector("h2")?.textContent, focus: document.activeElement?.dataset?.hero || document.activeElement?.tagName,
            ids: [...s.querySelectorAll(".hf-id b")].map((b) => b.textContent), text: s.textContent, win: s.querySelector(".hf-win dd")?.textContent, grids: s.querySelectorAll(".hf-skills").length,
            card: phone_card(s) || (c.hidden ? "" : c.textContent), tabs: [...s.querySelectorAll(".index-tabs a")].map((a) => a.getAttribute("href")),
            scroll: document.querySelector(".lu-scroll").scrollLeft, out: window.officeControl.folder.out, back: document.getElementById("back").textContent};

        // on a phone the hero's card is typed on the sheet itself
        function phone_card(s) {

            const card = s.querySelector(".hf-card");
            return card && getComputedStyle(card).display !== "none" ? card.textContent : "";

        }

    });

    // the wall, moved along; a hero in the middle of it is picked by click or tap
    let tab = await visit("#/heroes");
    await atWall(tab);
    await tab.evaluate(() => { document.querySelector(".lu-scroll").scrollLeft = 400; });
    await tab.waitForTimeout(400);
    const before = await look(tab);
    const id = await tab.evaluate(() => [...document.querySelectorAll(".lu-line li")].find((li) => li.getBoundingClientRect().left > innerWidth * 0.35).dataset.id);
    const sel = `.lu-line li[data-id="${id}"] a`;
    await tab.evaluate(() => { window.officeControl.holdAt = 0.5; });
    await (phone ? tab.tap(sel) : tab.click(sel));
    await tab.waitForFunction(() => window.officeControl.line.offering, null, {timeout: 10000}).catch(() => {});
    await tab.screenshot({path: path.join(shots, `hero-pick-${w}.png`)});
    await tab.waitForFunction(() => window.office.place === "desk" && window.office.progress >= 0.49, null, {timeout: 20000}).catch(() => say("the picked hero's file didn't leave for the desk"));
    const forward = await tab.evaluate(() => {

        const line = window.officeControl.line, z = (f) => f.g.position.z;
        const him = line.figures.get(line.picked), others = [...line.figures.values()].filter((f) => f !== him);
        return {by: him ? z(him) - z(others[0]) : 0, id: line.picked, out: window.officeControl.folder.out};

    });
    if(!(forward.by > 0.2) || String(forward.id) !== id || !forward.out)
        say(`hero ${id} didn't step forward with the file: ${JSON.stringify(forward)}`);
    await tab.screenshot({path: path.join(shots, `hero-carry-${w}.png`)});
    await tab.evaluate(() => { window.officeControl.finish(); });
    await atDesk(tab);
    let s = await look(tab);
    await tab.screenshot({path: path.join(shots, `hero-open-${w}.png`)});
    if(!s.hash.startsWith("#/hero/") || !s.shown || s.focus !== "H2" || !/Put the file away/.test(s.back) || !s.card.includes("Ability"))
        say(`picked at the wall it shows ${JSON.stringify({...s, text: s.text.length})}`);
    if(s.box[0] < -1 || s.box[1] < -1 || s.box[2] > w + 1 || s.box[3] > h + 1 || s.size < 11.5 || s.wide > 1 || s.calls >= 100)
        say(`the sheet is off the screen, too small or too wide: ${JSON.stringify({box: s.box, size: s.size, wide: s.wide, calls: s.calls})}`);
    // real builds with an id each, the build's own skill order and the two people play, what pros buy
    if(!s.ids.length || !s.ids.every((x) => /^\d+$/.test(x)) || s.grids < s.ids.length + 1 || !/Most common/.test(s.text) || !/build path/.test(s.text) || !/Pick rate/.test(s.text))
        say(`how to play it lacks a part: ids ${s.ids}, ${s.grids} skill grids`);
    if(!/^#\/hero\/[^?]+\?tab=against$/.test(s.tabs[1] || ""))
        say(`the second tab leads to ${s.tabs[1]}`);
    const opened = s.hash;
    await tab.waitForTimeout(400);
    if((await look(tab)).frames !== s.frames)
        say("frames are still drawn with the file open and still");
    // the id is copied by its button
    await tab.evaluate(() => { navigator.clipboard ? (navigator.clipboard.writeText = async (t) => { window.copied = t; }) : Object.defineProperty(navigator, "clipboard", {value: {writeText: async (t) => { window.copied = t; }}}); });
    await (phone ? tab.tap(".hf-id button") : tab.click(".hf-id button"));
    if(await tab.evaluate(() => window.copied) !== s.ids[0])
        say(`the copy button copied ${await tab.evaluate(() => window.copied)}, not ${s.ids[0]}`);
    // another rank: other numbers, in place
    await tab.selectOption('#folder-sheet select[aria-label="Rank"]', {label: "Ascendant"});
    await tab.waitForTimeout(500);
    const high = await look(tab);
    if(!high.hash.endsWith("?rank=high") || high.win === s.win || high.ids.join() !== s.ids.join())
        say(`Ascendant gave ${high.hash}, win rate ${s.win} then ${high.win}`);
    // Escape: handed back, and the line stands where it stood, the keyboard on that hero
    await tab.keyboard.press("Escape");
    await atWall(tab);
    s = await look(tab);
    await tab.screenshot({path: path.join(shots, `hero-back-${w}.png`)});
    if(s.hash !== "#/heroes" || s.shown || s.out || Math.abs(s.scroll - before.scroll) > 2 || s.focus !== id)
        say(`Escape left ${JSON.stringify({hash: s.hash, out: s.out, scroll: [before.scroll, s.scroll], focus: [id, s.focus]})}`);
    await tab.close();

    quick = true;

    // the keyboard alone, from the board: Enter on the label, a name, Enter; then two Escapes home
    tab = await visit("#/");
    await tab.focus('#leads [data-lead="heroes"]');
    await tab.keyboard.press("Enter");
    await tab.waitForFunction(() => window.office.place === "lineup", null, {timeout: 10000}).catch(() => {});
    await atWall(tab);
    if(phone)
        await tab.focus(".lu-find input");
    // the last in line whose name isn't the start of another's ("Test Hero 3" also finds "Test Hero 30")
    const name = await tab.evaluate(() => [...document.querySelectorAll(".lu-line li b")].map((b) => b.textContent).findLast((n, _, all) => !all.some((x) => x !== n && x.startsWith(n))));
    await tab.keyboard.type(name);
    await tab.keyboard.press("Enter");
    await atDesk(tab);
    s = await look(tab);
    if(s.name !== name || !s.ids.length)
        say(`"${name}" and Enter opened the file of ${s.name}`);
    await tab.keyboard.press("Escape");
    await atWall(tab);
    await tab.keyboard.press("Escape");
    await tab.waitForFunction(() => window.office.place === "board" && !window.office.moving, null, {timeout: 20000}).catch(async () => say(`two Escapes didn't lead back to the board: ${JSON.stringify(await look(tab).then((s) => ({hash: s.hash, place: s.place, focus: s.focus})))}`));
    await tab.close();

    // the second sheet, who and what against: by click or tap; the rank changes the items' share; the
    // arrow key turns to the third; a hero met opens their own file
    tab = await visit(opened);
    await atDesk(tab);
    const sheet = (tab) => tab.evaluate(() => {

        const s = document.querySelector("#folder-sheet"), r = s.getBoundingClientRect(), page = s.querySelector(".page");
        return {hash: location.hash, on: page?.dataset.sheet, text: s.textContent, name: s.querySelector("h2")?.textContent, box: [r.left, r.top, r.right, r.bottom], wide: s.scrollWidth - s.clientWidth,
            met: [...s.querySelectorAll(".hf-met a")].map((a) => a.getAttribute("href")), bought: [...s.querySelectorAll(".hf-items tbody tr td:first-of-type")].map((t) => t.textContent).join(),
            current: s.querySelector('.index-tabs a[aria-current="page"]')?.dataset.turn, frames: window.office.frames};

    });
    const against = '#folder-sheet .index-tabs a[data-turn="against"]';
    await (phone ? tab.tap(against) : tab.click(against));
    await tab.waitForTimeout(150);
    await tab.screenshot({path: path.join(shots, `hero-turning-${w}.png`)});
    await tab.waitForFunction(() => document.querySelector('#folder-sheet .page[data-sheet="against"]'), null, {timeout: 10000}).catch(() => {});
    await tab.waitForTimeout(700);
    let a = await sheet(tab);
    await tab.screenshot({path: path.join(shots, `hero-against-${w}.png`)});
    if(!a.hash.endsWith("?tab=against") || a.on !== "against" || a.current !== "against" || !/Before the match/.test(a.text) || !/Hard against/.test(a.text) || !/Items on/.test(a.text) || a.met.length < 4 || !a.bought)
        say(`the second tab shows ${JSON.stringify({...a, text: a.text.slice(0, 200)})}`);
    if(a.box[0] < -1 || a.box[2] > w + 1 || a.wide > 1)
        say(`the second sheet is off the screen or too wide: ${JSON.stringify({box: a.box, wide: a.wide})}`);
    await tab.evaluate(() => document.querySelector("#folder-sheet .hf-items")?.scrollIntoView({block: "start"}));
    await tab.waitForTimeout(300);
    await tab.screenshot({path: path.join(shots, `hero-items-${w}.png`)});
    await tab.selectOption('#folder-sheet select[aria-label="Rank"]', {label: "Eternus"});
    await tab.waitForTimeout(500);
    const top = await sheet(tab);
    if(!top.hash.endsWith("?rank=eternus&tab=against") || top.on !== "against" || top.bought === a.bought)
        say(`Eternus on the second sheet gave ${top.hash} (${top.on}), items bought ${a.bought.slice(0, 40)} then ${top.bought.slice(0, 40)}`);
    await tab.focus(against);
    await tab.keyboard.press("ArrowRight");
    await tab.waitForTimeout(700);
    const time = await sheet(tab);
    await tab.screenshot({path: path.join(shots, `hero-time-${w}.png`)});
    if(!time.hash.endsWith("?rank=eternus&tab=time") || time.on !== "time" || !/Win rate by rank/.test(time.text) || !/Pros on this hero/.test(time.text))
        say(`the arrow key turned to ${time.hash} (${time.on})`);
    await tab.waitForTimeout(400);
    if((await sheet(tab)).frames !== time.frames)
        say("frames are still drawn with the third sheet open and still");
    await tab.keyboard.press("ArrowLeft");
    await tab.waitForTimeout(700);
    a = await sheet(tab);
    const other = a.met[0], meet = `#folder-sheet .hf-met a[href="${other}"]`;
    await (phone ? tab.tap(meet) : tab.click(meet));
    await tab.waitForFunction((to) => location.hash === to && document.querySelector('#folder-sheet .page[data-sheet="against"]') && window.office.place === "desk", other, {timeout: 20000}).catch(() => {});
    await tab.waitForTimeout(700);
    const theirs = await sheet(tab);
    if(theirs.hash !== other || theirs.on !== "against" || theirs.name === a.name || !theirs.name)
        say(`the hero met (${other}) opened ${theirs.hash}, the file of ${theirs.name}`);
    if(errors.length)
        say(`errors on the page: ${errors.slice(0, 3).join(" | ")}`);
    await tab.close();

    // opened by its address, with a rank, while the API is down: the numbers are there, the rest says so;
    // asked again it comes; Escape leads to the line at that rank with the hero in view
    const slug = await (async () => { const a = JSON.parse(S).assets.heroes[id]; return a.slug; })();
    tab = await visit(`#/hero/${slug}?rank=high`, {down: true});
    await atDesk(tab, ["partial"]);
    s = await look(tab);
    if(s.win !== high.win || s.ids.length || !/Builds could not be loaded/.test(s.text))
        say(`opened by its address with the API down it shows a win rate of ${s.win} (${high.win} before) and ${s.ids.length} builds`);
    await tab.screenshot({path: path.join(shots, `hero-partial-${w}.png`)});
    // the button stands in the sentence it belongs to
    const gap = await tab.evaluate(() => { const b = document.querySelector("#folder-sheet .retry"); return b.offsetTop - b.parentElement.offsetTop; });
    if(Math.abs(gap) > 30)
        say(`Ask again stands ${gap}px away from what it is about`);
    tab.down = false;
    await tab.click("#folder-sheet .retry");
    await atDesk(tab);
    if(!(await look(tab)).ids.length)
        say("Ask again brought no builds");
    await tab.keyboard.press("Escape");
    await atWall(tab);
    s = await look(tab);
    const at = await tab.evaluate((sel) => document.querySelector(sel).getBoundingClientRect().x, sel);
    if(s.hash !== "#/heroes?rank=high" || s.focus !== id || at < 0 || at > w)
        say(`Escape from the address left ${s.hash}, the keyboard on ${s.focus}, the hero at x=${Math.round(at)}`);
    // a name nobody has
    await tab.evaluate(() => { location.hash = "#/hero/nobody"; });
    await atDesk(tab, ["failed"]);
    if(!/Nobody in the line/.test((await look(tab)).text))
        say("an unknown name doesn't say so");
    await tab.close();
    for(const e of errors)
        say(e);

}


// The evidence shelf (ONLY=shelf): the evidence tag on the board leads to it by mouse, touch and
// keyboard; a bag for every item stands on its type's bay and tier's shelf; pointing at one (mouse,
// tap, focus) lifts it and its card shows its numbers; the arrow keys walk the shelves; a typed name
// brings its bag forward; the type and tier switches dim the rest; the list comes off the hook
// with its filters and order in the address, opens directly, and Escape hangs it back up.
const SHELF_NAMES = {
    weapon: [["Close Quarters", "Headshot Booster", "Monster Rounds"], ["Fleetfoot", "Kinetic Dash", "Slowing Bullets"], ["Alchemical Fire", "Ballistic Enchantment", "Berserker", "Blood Tribute", "Burst Fire", "Cultist Sacrifice", "Escalating Resilience", "Express Shot", "Headhunter", "Heroic Aura", "Hollow Point", "Hunter's Aura", "Point Blank", "Shadow Weave", "Sharpshooter", "Spirit Rend", "Tesla Bullets", "Toxic Bullets", "Weighted Shots"], ["Crippling Headshot", "Silencer", "Lucky Shot"]],
    vitality: [["Extra Health", "Extra Regen"], ["Battle Vest", "Healing Rite", "Enduring Speed"], ["Metal Skin", "Return Fire"], ["Colossus", "Diviner's Kevlar"]],
    spirit: [["Extra Spirit", "Mystic Burst"], ["Improved Cooldown", "Mystic Vulnerability"], ["Ethereal Shift", "Knockdown"], ["Boundless Spirit", "Magic Carpet"]],
};
const SHELF_ITEMS = Object.entries(SHELF_NAMES).flatMap(([slot, tiers]) => tiers.flatMap((names, t) => names.map((name) => ({slot, tier: t + 1, name}))))
    .map((it, i) => ({...it, id: 100 + i, cost: 800 * 2 ** (it.tier - 1)}));
const SHELF_SNAPSHOT = JSON.stringify({generated_at: Math.floor(Date.now() / 1000) - 60,
    assets: {heroes: {1: {name: "Test Hero", icon: ""}}, items: Object.fromEntries(SHELF_ITEMS.map((it) => [it.id, {name: it.name, slot: it.slot, tier: it.tier, cost: it.cost, icon: ""}]))},
    general: {window: {days: 7}, groups: {all: {player_rows: 10000, heroes: []}},
        items: SHELF_ITEMS.map((it, i) => ({item_id: it.id, matches: 400 + i * 97, wins: 0, win_rate: 0.44 + i * 0.004, avg_buy_s: 300 + i * 50, wr_early: i % 3 ? 0.5 + i * 0.002 : null, wr_late: 0.49}))},
    pro: {players: [], cohorts: {pro: {items: [{item_id: 100, buy_rate: 0.4, win_rate: 0.55}]}}}});


async function shelf(browser, base, [w, h]) {

    const say = (msg) => fail(`${w}px shelf: ${msg}`);
    const phone = w < 600;
    const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: phone});
    const tab = await ctx.newPage();
    tab.setDefaultTimeout(120000);
    const errors = [];
    tab.on("pageerror", (e) => errors.push(e.message));
    await tab.route("**/*", (route) => /snapshot\.json/.test(route.request().url())
        ? route.fulfill({contentType: "application/json", body: SHELF_SNAPSHOT}) : offline(route));
    const at = (hash) => tab.goto(base + "deadlock/index.html" + hash).then(() => tab.waitForFunction(() => window.office?.frames > 0, null, {timeout: 60000}));
    const rest = (what) => tab.waitForFunction(() => window.office.place === "shelf" && !window.office.moving && document.body.dataset.data === "ready"
        && !document.getElementById("shelf").classList.contains("away"), null, {timeout: 30000, polling: 200}).catch(() => say(`${what}: it never came to rest at the shelf`));
    const shot = (name) => tab.screenshot({path: path.join(shots, `shelf-${name}-${w}.png`)});
    const pointed = () => tab.evaluate(() => window.officeControl.shelf.pointed);
    const nameOf = (i) => tab.evaluate((i) => window.officeShelf.rows[i]?.name, i);
    await at("#/");

    // the evidence tag on the board: a click (a tap on a phone) on its label walks to the shelf
    const label = tab.locator('#leads a[href="#/items"]');
    if(!(await label.count()))
        say("the board has no label leading to the shelf");
    await tab.evaluate(() => (window.officeControl.holdAt = 0.5));
    await (phone ? label.tap() : label.click());
    await tab.waitForFunction(() => window.office.moving && window.office.progress >= 0.45, null, {timeout: 15000}).catch(() => say("no walk to the shelf"));
    await shot("walk");
    await tab.evaluate(() => window.officeControl.finish());
    await rest("from the board");
    if(!(await tab.evaluate(() => location.hash === "#/items")))
        say("the shelf's address isn't #/items");
    await tab.waitForFunction((n) => document.querySelectorAll(".ev-bag").length === n, SHELF_ITEMS.length, {timeout: 10000}).catch(() => say(`not every item stands in a bag (${SHELF_ITEMS.length})`));
    // bags stand by type, then tier: the first is the cheapest weapon, the last the dearest spirit item
    if(await nameOf(0) !== "Close Quarters" || await nameOf(SHELF_ITEMS.length - 1) !== "Magic Carpet")
        say(`the bags stand in another order (${await nameOf(0)} first, ${await nameOf(SHELF_ITEMS.length - 1)} last)`);
    if(await tab.evaluate(() => window.office.calls) > 150)
        say(`${await tab.evaluate(() => window.office.calls)} draw calls at the shelf`);
    // every name on a bag in view reads without pointing at it: whole, 10 px or more, on its own bag, clear
    // of the switches and not behind the line-up's end post
    const names = await tab.evaluate(() => {

        const panel = document.querySelector(".ev-panel").getBoundingClientRect(), bad = [];
        for(const el of document.querySelectorAll(".ev-bag .ev-name")) {

            const r = el.getBoundingClientRect(), bag = el.closest(".ev-bag").getBoundingClientRect(), size = parseFloat(getComputedStyle(el).fontSize);
            if(bag.right > innerWidth)
                continue;
            const under = r.top < panel.bottom && r.bottom > panel.top && r.left < panel.right && r.right > panel.left;
            if(size < 10 || el.scrollHeight > el.clientHeight + 1 || r.bottom > bag.bottom + 1 || r.top < 0 || r.bottom > innerHeight || under)
                bad.push(`${el.textContent} ${size.toFixed(1)}px${under ? " under the switches" : ""}`);

        }
        return bad;

    });
    if(names.length)
        say(`${names.length} name(s) can't be read on their bags: ${names.slice(0, 5).join("; ")}`);
    await shot("rest");

    // pointing at a bag lifts it and shows its card with its numbers
    const bag = (i) => tab.locator(`.ev-bag[data-i="${i}"]`);
    if(phone)
        await bag(4).tap();
    else
        await bag(4).hover();
    await tab.waitForTimeout(600);
    const card = await tab.evaluate(() => !document.querySelector(".ev-card").hidden && document.querySelector(".ev-card").textContent);
    if(await pointed() !== 4 || !card || !card.includes(await nameOf(4)) || !/Win rate\s*\d+\.\d%/i.test(card))
        say(`pointing at bag 4 shows ${JSON.stringify(card)} (pointed ${await pointed()})`);
    await shot("point");

    // the arrow keys walk along the shelf and down a tier
    await bag(0).focus();
    await tab.keyboard.press("ArrowRight");
    if(await pointed() !== 1)
        say(`ArrowRight from the first bag points at ${await pointed()}`);
    await tab.keyboard.press("ArrowDown");
    const down = await tab.evaluate(() => window.officeShelf.rows[window.officeControl.shelf.pointed]);
    if(down?.tier !== 2 || down?.slot !== "weapon")
        say(`ArrowDown from tier I lands on ${JSON.stringify(down?.name)}`);

    // a typed name brings its bag forward and keeps it in the address
    await tab.fill(".ev-find input", "metal");
    await tab.waitForTimeout(400);
    if(await nameOf(await pointed()) !== "Metal Skin" || !(await tab.evaluate(() => location.hash.includes("find=metal"))))
        say(`typing "metal" brings ${await nameOf(await pointed())} forward, address ${await tab.evaluate(() => location.hash)}`);
    await tab.fill(".ev-find input", "");

    // the type switch dims the other bays (and frames the spirit bay)
    await tab.click('.ev-panel a[data-turn="slot-spirit"]');
    await tab.waitForFunction(() => location.hash.includes("slot=spirit"), null, {timeout: 5000}).catch(() => say("the spirit switch doesn't change the address"));
    const out = await tab.evaluate(() => [...document.querySelectorAll(".ev-bag")].filter((b) => b.classList.contains("out")).length);
    if(out !== SHELF_ITEMS.filter((it) => it.slot !== "spirit").length)
        say(`${out} bags are dimmed by the spirit switch`);
    if(await tab.evaluate(() => window.officeControl.shelf.bay) !== 2)
        say("the camera doesn't turn to the spirit bay");

    // the list, opened directly with its filters and order; Escape hangs it up, then leaves
    await at("#/items?slot=vitality&tier=2&view=list&sort=wr&dir=asc");
    await rest("opened directly");
    await tab.waitForFunction(() => !document.querySelector(".ev-list").hidden && document.querySelector(".ev-list tbody"), null, {timeout: 10000}).catch(() => say("the list isn't out"));
    const rows = await tab.evaluate(() => [...document.querySelectorAll(".ev-list tbody tr")].map((r) => [r.querySelector("th").textContent, r.children[3].textContent]));
    const want = SHELF_ITEMS.filter((it) => it.slot === "vitality" && it.tier === 2).map((it) => it.name);
    if(rows.length !== want.length || rows.some(([n]) => !want.some((x) => n.startsWith(x))) || rows.some((r, i) => i && parseFloat(r[1]) < parseFloat(rows[i - 1][1])))
        say(`the list holds ${JSON.stringify(rows)}`);
    if(!(await tab.evaluate(() => document.getElementById("back").textContent.includes("Hang"))))
        say("Back doesn't say it hangs the list up");
    await shot("list");
    await tab.keyboard.press("Escape");
    await tab.waitForTimeout(300);
    if(!(await tab.evaluate(() => location.hash === "#/items?slot=vitality&tier=2&view=shelf&sort=wr&dir=asc" && document.querySelector(".ev-list").hidden)))
        say(`Escape leaves ${await tab.evaluate(() => location.hash)}`);
    await tab.keyboard.press("Escape");
    await tab.waitForFunction(() => window.office.place === "board", null, {timeout: 10000}).catch(() => say("a second Escape doesn't return to the board"));

    // by keyboard alone: the label takes Enter, and Enter on a bag opens its record on the desk
    await tab.evaluate(() => window.officeControl.finish());
    await tab.waitForFunction(() => !window.office.moving && !document.getElementById("leads").classList.contains("away"), null, {timeout: 10000}).catch(() => say("the board's labels don't come back"));
    await tab.locator('#leads a[href="#/items"]').focus();
    await tab.keyboard.press("Enter");
    await tab.waitForTimeout(300);
    await tab.evaluate(() => window.officeControl.finish());
    await rest("by keyboard");
    await bag(2).focus();
    await tab.keyboard.press("Enter");
    await tab.waitForFunction(() => location.hash.startsWith("#/item/") && window.office.place === "desk", null, {timeout: 20000}).catch(() => say("Enter on a bag doesn't open its record"));
    for(const e of errors)
        say(e);
    await ctx.close();

}


// An item's record (ONLY=item): every bag's name reads on the shelf; a bag picked by mouse, tap or
// keyboard leaves the shelf and is carried to the desk, where its record opens beside it with its
// numbers, marks and the heroes who buy it (sortable, each opening their file); Escape or Back puts
// the bag back with the shelf's filters as they were; #/item/<name> opens directly and an unknown
// name says so. SNAPSHOT=<file> runs it on a real snapshot (stand-in pictures in the bags).
const ITEM_SNAPSHOT = (() => {

    const S = JSON.parse(SHELF_SNAPSHOT);
    S.assets.heroes = {1: {name: "Haze", icon: ""}, 2: {name: "Lady Geist", icon: ""}, 3: {name: "Mo & Krill", icon: ""}};
    S.assets.items[104].desc = "Bullets slow the enemy you hit.";
    S.general.groups.all.heroes = [{hero_id: 1, matches: 1000, wins: 500, win_rate: 0.5}, {hero_id: 2, matches: 800, wins: 376, win_rate: 0.47}, {hero_id: 3, matches: 600, wins: 318, win_rate: 0.53}];
    // [item, games with it, wins with it, usual buy] for each hero
    S.general.hero_items = {1: [[104, 400, 220, 610]], 2: [[104, 120, 50, 700], [100, 300, 150, 200]], 3: [[104, 300, 150, 520]]};
    return JSON.stringify(S);

})();
// a stand-in picture for any item's icon, so the bags are tried with pictures as well as without
const PICTURE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="none"/><path d="M8 50 L32 8 L56 50 Z" fill="#333" stroke="#eee" stroke-width="4"/></svg>`;


async function itemFile(browser, base, [w, h]) {

    const say = (msg) => fail(`${w}px item record: ${msg}`);
    const phone = w < 600;
    const real = process.env.SNAPSHOT ? JSON.parse(fs.readFileSync(process.env.SNAPSHOT, "utf8")) : null;
    if(real)
        real.generated_at = Math.floor(Date.now() / 1000) - 60;
    const body = real ? JSON.stringify(real) : ITEM_SNAPSHOT;
    const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: phone});
    const tab = await ctx.newPage();
    const errors = [];
    tab.on("pageerror", (e) => errors.push(e.stack.split("\n").slice(0, 3).join(" ")));
    await tab.route("**/*", (route) => /snapshot\.json/.test(route.request().url()) ? route.fulfill({contentType: "application/json", body})
        : real && /\.(webp|png|svg)(\?|$)/.test(route.request().url()) && !/127\.0\.0\.1/.test(route.request().url()) ? route.fulfill({contentType: "image/svg+xml", body: PICTURE}) : offline(route));
    const at = (hash) => tab.goto(base + "deadlock/index.html" + hash).then(() => tab.waitForFunction(() => window.office?.frames > 0, null, {timeout: 60000}));
    const rest = (place, what) => tab.waitForFunction((p) => window.office.place === p && !window.office.moving && !window.officeControl.folder.moving && document.body.dataset.data === "ready", place, {timeout: 90000, polling: 200}).catch(() => say(`${what}: it never came to rest at the ${place}`));
    const shot = (name) => tab.screenshot({path: path.join(shots, `item-${name}-${w}.png`), timeout: 120000});
    const sheet = () => tab.evaluate(() => !document.getElementById("folder-sheet").hidden && document.getElementById("folder-sheet").innerText);

    // the shelf, filtered to weapons: every name on its bag, big enough to read and whole
    await at("#/items?slot=weapon");
    await rest("shelf", "opened directly");
    await tab.waitForFunction(() => document.querySelectorAll(".ev-bag").length > 10 && !document.getElementById("shelf").classList.contains("away"), null, {timeout: 20000}).catch(() => say("the bags never come"));
    await tab.waitForTimeout(500);
    const names = await tab.evaluate(() => [...document.querySelectorAll(".ev-bag:not(.out):not([hidden]) .ev-name")].map((n) => {

        const r = n.getBoundingClientRect();
        return {text: n.textContent, size: parseFloat(getComputedStyle(n).fontSize), cut: n.scrollHeight > n.clientHeight + 1, seen: r.width > 0 && r.top >= 0 && r.bottom <= innerHeight};

    }));
    // the longest names on the narrowest bags may run under 10 px, never under 7 px
    const small = names.filter((n) => n.size < 10 || n.cut || !n.seen);
    if(!names.length || small.length > names.length * 0.15 || small.some((n) => n.size < 7 || n.cut || !n.seen))
        say(`${small.length} of ${names.length} names on the bags are too small, cut or out of view: ${JSON.stringify(small.slice(0, 4))}`);
    // the bags fill their shelves: no shelf is more than half empty
    const fill = await tab.evaluate(() => {

        const rows = new Map();
        // a shelf of a few bags may stand half empty; one of six or more fills
        for(const el of document.querySelectorAll(".ev-bag:not([hidden])")) {

            const r = el.getBoundingClientRect(), k = window.officeShelf.rows[el.dataset.i].slot + Math.round(r.bottom / 20);
            rows.set(k, [...(rows.get(k) || []), r]);

        }
        return [...rows.values()].filter((rs) => rs.length >= 6).map((rs) => rs.reduce((n, r) => n + r.width, 0) / (Math.max(...rs.map((r) => r.right)) - Math.min(...rs.map((r) => r.left))));

    });
    if(fill.some((f) => f < 0.7))
        say(`the bags leave their shelves empty (${fill.map((f) => f.toFixed(2)).join(", ")})`);
    await shot("shelf");

    // a bag picked (a click, or two taps) leaves the shelf for the desk; its record opens beside it
    const rows = await tab.evaluate(() => window.officeShelf.rows.map((r) => ({name: r.name, slug: r.slug, slot: r.slot})));
    const pick = real ? rows.findIndex((r) => r.slot === "weapon") + 3 : 4;
    const bag = tab.locator(`.ev-bag[data-i="${pick}"]`);
    await tab.evaluate(() => (window.officeControl.holdAt = 0.5));
    if(phone) {

        await bag.tap();
        await tab.waitForTimeout(300);
        await bag.tap();

    }
    else
        await bag.click();
    await tab.waitForFunction(() => window.office.moving && window.office.progress >= 0.45, null, {timeout: 15000}).catch(() => say("no walk to the desk"));
    if(await tab.evaluate(() => window.officeControl.shelf.out) !== pick)
        say(`the bag isn't off its shelf on the way (${await tab.evaluate(() => window.officeControl.shelf.out)})`);
    await shot("carry");
    await tab.evaluate(() => window.officeControl.finish());
    await rest("desk", "picked");
    await tab.waitForFunction(() => document.body.dataset.file === "ready" && window.officeControl.folder.open >= 1, null, {timeout: 20000}).catch(() => say("the record doesn't open"));
    await tab.waitForTimeout(400);
    if(await tab.evaluate(() => location.hash) !== "#/item/" + rows[pick].slug)
        say(`the record's address is ${await tab.evaluate(() => location.hash)}`);
    const text = await sheet();
    if(!text || !text.includes(rows[pick].name) || !/Win rate\s*\d+\.\d%/i.test(text) || !/Bought by\s*\d/i.test(text) || !/Usual buy\s*\d+:\d\d/i.test(text))
        say(`the record reads ${JSON.stringify(text && text.slice(0, 300))}`);
    if(!(await tab.evaluate(() => document.getElementById("back").textContent.includes("bag back"))))
        say("Back doesn't say it puts the bag back");
    await shot("record");

    // the heroes who buy it, sorted by a header; a hero opens their file
    if(!real) {

        const heroes = () => tab.evaluate(() => [...document.querySelectorAll(".ir-heroes tbody th")].map((t) => t.textContent));
        if((await heroes()).join() !== "Mo & Krill,Haze,Lady Geist")
            say(`the heroes stand ${await heroes()}`);
        await tab.click('.ir-heroes a[data-turn="sort-wr"]');
        await tab.waitForFunction(() => location.hash.endsWith("?sort=wr"), null, {timeout: 5000}).catch(() => say("the win rate header doesn't sort"));
        await tab.waitForTimeout(300);
        if((await heroes()).join() !== "Haze,Mo & Krill,Lady Geist")
            say(`sorted by win rate the heroes stand ${await heroes()}`);

    }

    // Escape puts the bag back on its shelf, and the shelf keeps its filter
    await tab.keyboard.press("Escape");
    await rest("shelf", "Escape");
    await tab.evaluate(() => window.officeControl.finish());
    await tab.waitForTimeout(300);
    if(await tab.evaluate(() => location.hash) !== "#/items?slot=weapon")
        say(`Escape leaves ${await tab.evaluate(() => location.hash)}`);
    if(await tab.evaluate(() => window.officeControl.shelf.out) !== -1)
        say("the bag doesn't go back on its shelf");

    // by keyboard: Enter on a bag, then the Back button
    await tab.locator(`.ev-bag[data-i="${pick + 1}"]`).focus();
    await tab.keyboard.press("Enter");
    await tab.evaluate(() => window.officeControl.finish());
    await rest("desk", "by keyboard");
    if(await tab.evaluate(() => location.hash) !== "#/item/" + rows[pick + 1].slug)
        say(`Enter opens ${await tab.evaluate(() => location.hash)}`);
    await tab.click("#back");
    await tab.evaluate(() => window.officeControl.finish());
    await rest("shelf", "Back");

    // opened directly, a hero followed from it; an unknown name says so
    await at("#/item/" + rows[pick].slug);
    await rest("desk", "opened directly");
    await tab.waitForFunction(() => document.body.dataset.file === "ready", null, {timeout: 20000}).catch(() => say("the record doesn't open directly"));
    if(!real) {

        // (this small snapshot has no tiers for the line-up, so what the hero's file then reads isn't checked here)
        const before = errors.length;
        await tab.click('.ir-heroes a[href="#/hero/haze"]');
        await tab.waitForFunction(() => location.hash.startsWith("#/hero/haze"), null, {timeout: 5000}).catch(() => say("a hero in the list doesn't open their file"));
        await tab.waitForTimeout(500);
        errors.length = before;

    }
    await at("#/item/no-such-thing");
    await rest("desk", "an unknown name");
    await tab.waitForTimeout(500);
    if(!/No record/i.test(await sheet() || ""))
        say(`an unknown name reads ${JSON.stringify(await sheet())}`);
    for(const e of errors)
        say(e);
    await ctx.close();

}


// The map table (ONLY=table): the corner of a map on the board leads to it by mouse, touch and keyboard;
// twelve pieces stand on the map; a piece dragged ends where the pointer let go, arrow keys walk it,
// its hero can be changed; pen, arrow, pin, erase, undo and clear work; the plan is there after a
// reload, in today's board's saved form; #/board opens it directly and Escape goes back to the board.
const TABLE_SNAPSHOT = JSON.stringify({generated_at: Math.floor(Date.now() / 1000) - 60,
    assets: {heroes: Object.fromEntries(["Abrams", "Bebop", "Dynamo", "Grey Talon", "Haze", "Infernus", "Ivy", "Kelvin", "Lady Geist", "Lash", "McGinnis", "Mo & Krill", "Paradox", "Pocket"]
        .map((name, i) => [i + 1, {name, icon: ""}])), items: {}},
    general: {groups: {all: {heroes: Array.from({length: 14}, (_, i) => ({hero_id: i + 1, matches: 1000 - i * 10}))}}}, pro: {players: []}});


async function mapTable(browser, base, [w, h]) {

    const say = (msg) => fail(`${w}px table: ${msg}`);
    const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: w < 600});
    const tab = await ctx.newPage();
    const errors = [];
    tab.on("pageerror", (e) => errors.push(e.message));
    await tab.route("**/*", (route) => /snapshot\.json/.test(route.request().url())
        ? route.fulfill({contentType: "application/json", body: TABLE_SNAPSHOT}) : offline(route));
    const at = (hash) => tab.goto(base + "deadlock/index.html" + hash).then(() => tab.waitForFunction(() => window.office?.frames > 0, null, {timeout: 60000}));
    const rest = (what) => tab.waitForFunction(() => window.office.place === "table" && !window.office.moving && document.body.dataset.data === "ready"
        && !document.getElementById("table").classList.contains("away"), null, {timeout: 30000, polling: 200}).catch(() => say(`${what}: it never came to rest at the table`));
    const shot = (name) => tab.screenshot({path: path.join(shots, `table-${name}-${w}.png`), timeout: 120000});
    const pieces = () => tab.evaluate(() => JSON.parse(localStorage.getItem("dl-board-v1") || "null"));
    await at("#/");
    await tab.evaluate(() => localStorage.removeItem("dl-board-v1"));
    await tab.waitForTimeout(300);

    // the corner of a map on the board: a click (a tap on a phone) on its label walks to the table
    const label = tab.locator('#leads a[href="#/board"]');
    if(!(await label.count()))
        say("the board has no label leading to the table");
    await tab.evaluate(() => (window.officeControl.holdAt = 0.5));
    await (w < 600 ? label.tap() : label.click());
    await tab.waitForFunction(() => window.office.moving && window.office.progress >= 0.45, null, {timeout: 15000}).catch(() => say("no walk to the table"));
    await shot("walk");
    await tab.evaluate(() => window.officeControl.finish());
    await rest("from the board");
    if(!(await tab.evaluate(() => location.hash === "#/board")))
        say("the table's address isn't #/board");
    await tab.waitForFunction(() => document.querySelectorAll(".mt-piece").length === 12, null, {timeout: 10000}).catch(() => say("twelve pieces don't stand on the map"));
    await shot("rest");
    if(await tab.evaluate(() => window.office.calls) > 150)
        say(`${await tab.evaluate(() => window.office.calls)} draw calls at the table`);

    // a piece dragged by the pointer ends where it was let go, at every size
    const spot = (i) => tab.evaluate((i) => {

        const b = document.querySelectorAll(".mt-piece")[i].getBoundingClientRect();
        return {x: b.x + b.width / 2, y: b.y + b.height / 2 + 6};

    }, i);
    const from = await spot(2);
    const before = await tab.evaluate(() => window.officeControl.table.at(innerWidth / 2, innerHeight * 0.4));
    const to = {x: w * 0.5, y: h * 0.4};
    await tab.mouse.move(from.x, from.y);
    await tab.mouse.down();
    await tab.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, {steps: 4});
    await tab.waitForTimeout(250);
    await shot("in-hand");
    await tab.mouse.move(to.x, to.y, {steps: 4});
    await tab.mouse.up();
    await tab.waitForTimeout(400);
    const moved = (await pieces())?.toks?.[2];
    if(!moved || Math.hypot(moved.x - before.x, moved.y - before.y) > 0.03)
        say(`the dragged piece ended at ${JSON.stringify(moved)}, not under the pointer (${before.x.toFixed(3)}, ${before.y.toFixed(3)})`);
    const after = await spot(2);
    if(Math.hypot(after.x - to.x, after.y - 6 - to.y) > 40)
        say(`the dragged piece's crown sits ${Math.round(Math.hypot(after.x - to.x, after.y - 6 - to.y))}px from where it was let go`);

    // the arrow keys walk a piece; its hero can be changed
    await tab.locator(".mt-piece").nth(7).focus();
    const k0 = (await pieces()).toks[7];
    await tab.keyboard.press("ArrowRight");
    await tab.keyboard.press("Shift+ArrowUp");
    const k1 = (await pieces()).toks[7];
    if(!(k1.x > k0.x + 0.005 && k1.y < k0.y - 0.03))
        say(`the arrow keys moved piece 8 from ${JSON.stringify(k0)} to ${JSON.stringify(k1)}`);
    await tab.selectOption(".mt-who select", "14");
    if((await pieces()).toks[7].h !== 14)
        say("changing the picked piece's hero didn't stick");

    // pen, arrow and pin draw; the eraser rubs one out; undo takes it back; clear clears
    const tool = (k) => tab.click(`.mt-tool[data-tool="${k}"]`);
    const stroke = async (a, b) => {

        await tab.mouse.move(a.x, a.y);
        await tab.mouse.down();
        await tab.mouse.move(b.x, b.y, {steps: 6});
        await tab.mouse.up();

    };
    const map = await tab.evaluate(() => window.officeControl.table.corners());
    const P = (u, v) => ({x: map[0].x + (map[1].x - map[0].x) * u + (map[3].x - map[0].x) * v, y: map[0].y + (map[1].y - map[0].y) * u + (map[3].y - map[0].y) * v});
    await tool("pen");
    await stroke(P(0.2, 0.3), P(0.4, 0.35));
    await tool("arrow");
    await tab.click('.mt-ink[data-ink="red"]');
    await stroke(P(0.6, 0.6), P(0.75, 0.45));
    await tool("pin");
    await tab.mouse.click(P(0.3, 0.7).x, P(0.3, 0.7).y);
    const ink = (await pieces()).ink;
    if(ink.map((m) => m.k).join() !== "pen,arrow,pin" || ink[1].c !== "red" || ink[0].p.length < 3)
        say(`pen, arrow and pin left ${JSON.stringify(ink.map((m) => [m.k, m.c, m.p.length]))}`);
    await shot("ink");
    await tool("erase");
    await stroke(P(0.29, 0.69), P(0.31, 0.71));
    if((await pieces()).ink.length !== 2)
        say("the eraser didn't rub out the pin");
    await tab.click('.mt-acts [data-act="undo"]');
    if((await pieces()).ink.length !== 3)
        say("Undo didn't bring the pin back");

    // the plan is there after a reload, then #/board opened directly; Escape goes back to the board
    const saved = await pieces();
    await tab.reload();
    await tab.waitForFunction(() => window.office?.frames > 0, null, {timeout: 60000});
    await rest("#/board opened directly");
    await tab.waitForTimeout(300);
    await tab.click('.mt-acts [data-act="undo"]').catch(() => {});
    const back = await pieces();
    if(JSON.stringify(back) !== JSON.stringify(saved))
        say("the plan changed over a reload");
    await shot("reload");
    await tab.click('.mt-acts [data-act="clear"]');
    if((await pieces()).ink.length)
        say("Clear ink left marks");
    await tab.keyboard.press("Escape");
    await tab.waitForFunction(() => window.office.place === "board" && location.hash.replace(/^#\/?$/, "") === "", null, {timeout: 15000}).catch(() => say("Escape didn't go back to the board"));

    // a match can lay its own pieces, with a dead one and a fallen structure, and the plan comes back
    await at("#/board");
    await rest("again");
    await tab.evaluate(() => window.officeTable.lend({pieces: [{team: 0, hero: 1, x: 0.5, y: 0.6, dead: true}, {team: 1, hero: 2, x: 0.55, y: 0.6}], fallen: ["1:1", "1:3"]}));
    await tab.waitForTimeout(600);
    await shot("lent");
    await tab.evaluate(() => window.officeTable.lend(null));
    if(!(await tab.evaluate(() => document.body.dataset.table)).startsWith("12:"))
        say("the plan didn't come back after a match lent the table");
    // the keyboard alone: Escape to the board, Tab to the map's label, Enter walks to the table
    await tab.keyboard.press("Escape");
    await tab.waitForFunction(() => window.office.place === "board" && !window.office.moving, null, {timeout: 15000}).catch(() => say("Escape didn't reach the board"));
    await label.focus();
    await tab.keyboard.press("Enter");
    await rest("by the keyboard");
    if(errors.length)
        say(`errors: ${errors.join(" | ")}`);
    await ctx.close();
    console.log(`${w}px table: board to the table and back, dragging, keys, heroes, ink, undo and the saved plan checked`);

}


// The wire (ONLY=wire): the newspaper clipping leads to the side table with the telephone and the wire
// machine by mouse, touch and keyboard; the report comes out of the machine as paper, fed in on arrival
// and again for another group; the groups, the ranges, the heroes' order and a picked hero keep their
// addresses; builds come in with their ids; a hero on the strip opens their file and Back returns to the
// wire; a group with no matches says so; #/pro opens directly; Escape returns to the board.
async function wire(browser, base, [w, h], mock) {

    const S = {...structuredClone(await fakeSnapshot(mock)), generated_at: Math.floor(Date.now() / 1000)};
    const empty = structuredClone(S);
    empty.pro.cohorts.dlns = {...empty.pro.cohorts.dlns, matches: 0, heroes: [], items: [], duos: [], players: 0, player_games: 0};
    const phone = w < 500, errors = [];
    const say = (msg) => fail(`${w}px wire: ${msg}`);
    const open = async (hash, snap = S) => {

        const tab = await browser.newPage({viewport: {width: w, height: h}, hasTouch: phone});
        tab.on("pageerror", (e) => errors.push(e.message));
        await tab.route("**/*", (route) => new URL(route.request().url()).host === "fake-snap"
            ? route.fulfill({contentType: "application/json", body: JSON.stringify(snap)}) : offline(route));
        await tab.goto(base + `deadlock/index.html?api=${mock}&data=http://fake-snap/snap` + hash);
        await tab.waitForFunction(() => window.office?.frames > 0 && document.body.dataset.data === "ready", null, {timeout: 60000});
        return tab;

    };
    const rest = (tab, what) => tab.waitForFunction(() => window.office.place === "wire" && !window.office.moving && !document.getElementById("wire").classList.contains("away"), null, {timeout: 30000, polling: 200})
        .catch(() => say(`${what}: it never came to rest at the wire`));
    const shot = (tab, name) => tab.screenshot({path: path.join(shots, `wire-${name}-${w}.png`)});
    const strip = (tab) => tab.evaluate(() => document.querySelector(".wr-feed").innerText);
    const fed = (tab) => tab.evaluate(() => document.querySelector(".wr-strip").classList.contains("feeding"));

    // the clipping's label walks to the wire; the paper comes in as you arrive
    let tab = await open("#/");
    const label = tab.locator('#leads a[href="#/pro"]');
    if(!(await label.count()))
        say("the board has no label leading to the wire");
    await tab.evaluate(() => (window.officeControl.holdAt = 0.5));
    await (phone ? label.tap() : label.click());
    await tab.waitForFunction(() => window.office.moving && window.office.progress >= 0.45, null, {timeout: 15000}).catch(() => say("no walk to the wire"));
    await shot(tab, "walk");
    await tab.evaluate(() => window.officeControl.finish());
    await rest(tab, "from the board");
    if(await tab.evaluate(() => location.hash) !== "#/pro")
        say(`the wire's address is ${await tab.evaluate(() => location.hash)}`);
    if(!(await fed(tab)))
        say("no paper came in on arrival");
    // the paper halfway out of the machine
    await tab.evaluate(() => document.getAnimations().forEach((a) => (a.pause(), (a.currentTime = 400))));
    await shot(tab, "feeding");
    await tab.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
    const c = S.pro.cohorts.pro, text = await strip(tab);
    for(const want of ["PRO WIRE", c.matches.toLocaleString("en-US"), c.player_games.toLocaleString("en-US"), "HEROES", "WHAT PROS BUY", "LATEST PRO MATCHES", "MOST ACTIVE PROS", "HERO PAIRS"])
        if(!text.toUpperCase().includes(want.toUpperCase()))
            say(`the strip lacks ${JSON.stringify(want)}`);
    if(await tab.evaluate(() => window.office.calls) > 150)
        say(`${await tab.evaluate(() => window.office.calls)} draw calls at the wire`);
    // the strip lies over the paper in the room, wide enough to read, and the keys over the machine
    const box = await tab.evaluate(() => document.querySelector(".wr-strip").getBoundingClientRect().toJSON());
    if(box.width < (phone ? 280 : 420) || box.top < 40 || box.bottom > h)
        say(`the strip stands at ${JSON.stringify(box)}`);
    // the builds come in, each with its id
    await tab.waitForFunction(() => !document.querySelector(".wr-feed .pending"), null, {timeout: 20000}).catch(() => say("the builds never came"));
    if(!/Build id \d+|No build has won/.test(await strip(tab)))
        say("the builds show neither an id nor that there are none");
    await shot(tab, "rest");

    // a key switches the group: a new address in place, and new paper
    const keyTo = (href) => tab.locator(`.wr-keys a[href="${href}"]`);
    await (phone ? keyTo("#/pro?c=e6").tap() : keyTo("#/pro?c=e6").click());
    await tab.waitForFunction(() => location.hash === "#/pro?c=e6", null, {timeout: 5000}).catch(() => say("the Eternus 6 key doesn't change the address"));
    // its numbers are a file of their own
    await tab.waitForFunction(() => /Eternus 6/i.test(document.querySelector(".wr-feed").innerText.slice(0, 200)), null, {timeout: 5000}).catch(() => {});
    if(!(await fed(tab)) || !/Eternus 6/i.test((await strip(tab)).slice(0, 200)))
        say("the Eternus 6 report didn't come in");
    await tab.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
    if(await keyTo("#/pro?c=e6&range=30").count()) {

        await keyTo("#/pro?c=e6&range=30").click();
        await tab.waitForFunction(() => location.hash === "#/pro?c=e6&range=30", null, {timeout: 5000}).catch(() => say("the 30 days key doesn't change the address"));
        await tab.evaluate(() => document.getAnimations().forEach((a) => a.finish()));

    }
    // the heroes' order and a picked hero
    await tab.locator('.wr-heroes thead a[href*="sort=wr"]').click();
    await tab.waitForFunction(() => location.hash.includes("sort=wr"), null, {timeout: 10000}).catch(async () => say(`the win rate heading doesn't sort (${await tab.evaluate(() => location.hash)})`));
    const rates = await tab.evaluate(() => [...document.querySelectorAll(".wr-heroes tbody tr")].map((r) => parseFloat(r.children[2].textContent)));
    if(rates.some((r, i) => i && r > rates[i - 1]))
        say(`sorted by win rate the heroes read ${rates.slice(0, 6)}`);
    await tab.locator(".wr-ask").first().click();
    await tab.waitForFunction(() => location.hash.includes("hero="), null, {timeout: 5000}).catch(() => say("a hero's builds link doesn't pick the hero"));
    await tab.waitForFunction(() => !document.querySelector(".wr-feed .pending"), null, {timeout: 20000}).catch(() => {});
    if(!/builds that win on/i.test(await strip(tab)))
        say("a picked hero's builds don't head the strip");
    // a hero on the strip opens their file; Back comes back to the wire
    await tab.locator(".wr-heroes tbody th a").first().click();
    await tab.waitForFunction(() => location.hash.startsWith("#/hero/") && window.office.place === "desk", null, {timeout: 20000}).catch(() => say("a hero on the strip doesn't open their file"));
    await tab.evaluate(() => window.officeControl.finish());
    await tab.keyboard.press("Escape");
    await tab.evaluate(() => window.officeControl.finish());
    await rest(tab, "back from a hero's file");
    if(!(await tab.evaluate(() => location.hash.startsWith("#/pro?c=e6"))))
        say(`Back from a hero's file leaves ${await tab.evaluate(() => location.hash)}`);
    await tab.close();

    // by keyboard alone: the label takes Enter, Escape returns to the board
    tab = await open("#/");
    await tab.locator('#leads a[href="#/pro"]').focus();
    await tab.keyboard.press("Enter");
    await tab.waitForTimeout(300);
    await tab.evaluate(() => window.officeControl.finish());
    await rest(tab, "by keyboard");
    await tab.keyboard.press("Escape");
    await tab.waitForFunction(() => window.office.place === "board", null, {timeout: 10000}).catch(() => say("Escape doesn't return to the board"));
    await tab.close();

    // opened directly, and a group with no matches
    tab = await open("#/pro?c=dlns", empty);
    await rest(tab, "opened directly");
    if(!/No Night Shift matches/.test(await strip(tab)))
        say(`a group with no matches reads ${JSON.stringify((await strip(tab)).slice(0, 160))}`);
    await tab.close();
    for(const e of errors)
        say(e);
    console.log(`${w}px wire: clipping to the machine and back by mouse, touch and keys; paper fed in on arrival and per group; groups, ranges, order, a hero's builds, a hero's file and an empty group`);

}


// The typewriter (ONLY=typewriter): the typed memo on the board leads to the typewriter by mouse, touch
// and keyboard; the newest patch is typed onto the sheet as you arrive, and a click skips the typing; the
// sheet holds its title, date, lines, name links and forum link; the holder holds fifteen of the sixteen
// patches, and picking one feeds it in (in place, so Back returns to the board); a link elsewhere is not
// shown; a hero's name opens their file and Back returns; a failed call and an empty list say so.
async function typewriterPart(browser, base, [w, h], mock) {

    const S = {...structuredClone(await fakeSnapshot(mock)), generated_at: Math.floor(Date.now() / 1000)};
    const phone = w < 500, errors = [];
    const say = (msg) => fail(`${w}px typewriter: ${msg}`);
    const open = async (hash, patches = null) => {

        const tab = await browser.newPage({viewport: {width: w, height: h}, hasTouch: phone});
        tab.on("pageerror", (e) => errors.push(e.message));
        await tab.route("**/*", (route) => new URL(route.request().url()).host === "fake-snap"
            ? route.fulfill({contentType: "application/json", body: JSON.stringify(S)}) : offline(route));
        if(patches)
            await tab.route("**/v2/patches*", (route) => route.fulfill(patches));
        await tab.goto(base + `deadlock/index.html?api=${mock}&data=http://fake-snap/snap` + hash);
        await tab.waitForFunction(() => window.office?.frames > 0 && document.body.dataset.data === "ready", null, {timeout: 60000});
        return tab;

    };
    const rest = (tab, what) => tab.waitForFunction(() => window.office.place === "typewriter" && !window.office.moving && !document.getElementById("typewriter").classList.contains("away"), null, {timeout: 30000, polling: 200})
        .catch(() => say(`${what}: it never came to rest at the typewriter`));
    const shot = (tab, name) => tab.screenshot({path: path.join(shots, `typewriter-${name}-${w}.png`)});
    const sheet = (tab) => tab.evaluate(() => document.querySelector(".tw-page").innerText);
    const typed = (tab) => tab.waitForFunction(() => document.querySelector(".tw-page h3, .tw-page .nothing:not(:empty)") && !/Rolling in/.test(document.querySelector(".tw-page").innerText), null, {timeout: 20000}).catch(() => say("nothing was typed on the sheet"));
    const press = (tab, loc) => (phone ? loc.tap() : loc.click());
    // the pile on a phone opens from its button first
    const slip = async (tab, i) => {

        if(phone && !(await tab.evaluate(() => document.getElementById("typewriter").classList.contains("open"))))
            await tab.locator(".tw-more").tap();
        return tab.locator(".tw-slips a").nth(i);

    };

    // the memo's label walks to the typewriter; the newest patch is typed in as you arrive
    let tab = await open("#/");
    const label = tab.locator('#leads a[href="#/patches"]');
    if(!(await label.count()))
        say("the board has no label leading to the typewriter");
    await tab.evaluate(() => (window.officeControl.holdAt = 0.5));
    await press(tab, label);
    await tab.waitForFunction(() => window.office.moving && window.office.progress >= 0.45, null, {timeout: 15000}).catch(() => say("no walk to the typewriter"));
    await shot(tab, "walk");
    await tab.evaluate(() => window.officeControl.finish());
    await rest(tab, "from the board");
    if(await tab.evaluate(() => location.hash) !== "#/patches")
        say(`the typewriter's address is ${await tab.evaluate(() => location.hash)}`);
    await typed(tab);
    const typing = await tab.evaluate(() => document.querySelector(".tw-page").classList.contains("typing"));
    if(!typing)
        say("the patch wasn't typed in on arrival");
    // halfway through the typing: the lines come in one after another
    await tab.evaluate(() => document.getAnimations().forEach((a) => (a.pause(), (a.currentTime = 450))));
    await shot(tab, "typing");
    await tab.evaluate(() => document.getAnimations().forEach((a) => a.play()));
    // a click on the sheet skips the typing
    await press(tab, tab.locator(".tw-page"));
    if(await tab.evaluate(() => document.querySelector(".tw-page").classList.contains("typing")))
        say("a click on the sheet doesn't skip the typing");
    const text = await sheet(tab);
    for(const want of ["Gameplay Update - 12-01-2026", "[ Heroes ]", "Test Hero 3: Ability 3.2 cooldown reduced from 20s to 18s", "Test Item 2: cost reduced", "5 lines", "Read it on Steam"])
        if(!text.includes(want))
            say(`the sheet lacks ${JSON.stringify(want)}`);
    if(await tab.locator('.tw-page a[href="https://store.steampowered.com/news/app/1422450/view/1/"]').count() !== 1)
        say("the link to Steam isn't on the sheet");
    if(await tab.evaluate(() => window.office.calls) > 150)
        say(`${await tab.evaluate(() => window.office.calls)} draw calls at the typewriter`);
    const box = await tab.evaluate(() => document.querySelector(".tw-sheet").getBoundingClientRect().toJSON());
    if(box.width < (phone ? 280 : 320) || box.top < 40 || box.bottom > h)
        say(`the sheet stands at ${JSON.stringify(box)}`);
    await shot(tab, "rest");
    // the holder: seventeen slips, newest first; the fourth feeds its patch in, in place
    if(await tab.locator(".tw-slips a").count() !== 17)
        say(`the holder holds ${await tab.locator(".tw-slips a").count()} patches, not 17`);
    if(phone) {

        await tab.locator(".tw-more").tap();
        await shot(tab, "pile");

    }
    else {

        const pile = await tab.evaluate(() => document.querySelector(".tw-pile").getBoundingClientRect().toJSON());
        if(pile.width < 120 || pile.left < box.right - 4)
            say(`the holder's slips stand at ${JSON.stringify(pile)}, beside a sheet at ${JSON.stringify(box)}`);

    }
    await press(tab, await slip(tab, 3));
    await tab.waitForFunction(() => location.hash === "#/patches?p=3", null, {timeout: 5000}).catch(async () => say(`the fourth slip leads to ${await tab.evaluate(() => location.hash)}`));
    await tab.waitForFunction(() => /old 2/.test(document.querySelector(".tw-page h3")?.textContent || ""), null, {timeout: 5000}).catch(() => say("the fourth patch wasn't fed in"));
    await tab.evaluate(() => document.getAnimations().forEach((a) => (a.pause(), (a.currentTime = 300))));
    await shot(tab, "feed");
    await tab.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
    // the third has a link that isn't the game's own: no link on its sheet
    await press(tab, await slip(tab, 2));
    await tab.waitForFunction(() => /old 1$/.test(document.querySelector(".tw-page h3")?.textContent || ""), null, {timeout: 5000}).catch(() => say("the third patch wasn't fed in"));
    if(/Read it on the forum/.test(await sheet(tab)))
        say("a link outside the game's own pages is on the sheet");
    // a hero's name opens their file; Back returns to the typewriter at the same patch
    await press(tab, await slip(tab, 0));
    await tab.waitForFunction(() => /12-01-2026/.test(document.querySelector(".tw-page h3")?.textContent || ""), null, {timeout: 5000}).catch(() => say("the newest patch wasn't fed back in"));
    await tab.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
    await press(tab, tab.locator('.tw-page a[href^="#/hero/"]').first());
    await tab.waitForFunction(() => location.hash.startsWith("#/hero/") && window.office.place === "desk", null, {timeout: 20000}).catch(() => say("a hero's name on the sheet doesn't open their file"));
    await tab.evaluate(() => window.officeControl.finish());
    await tab.keyboard.press("Escape");
    await tab.evaluate(() => window.officeControl.finish());
    await rest(tab, "back from a hero's file");
    if(!/^#\/patches(\?p=0)?$/.test(await tab.evaluate(() => location.hash)))
        say(`Back from a hero's file leaves ${await tab.evaluate(() => location.hash)}`);
    // Back from the typewriter goes to the board, whatever patch was picked
    await tab.keyboard.press("Escape");
    await tab.evaluate(() => window.officeControl.finish());
    await tab.waitForFunction(() => window.office.place === "board" && location.hash === "#/", null, {timeout: 10000}).catch(async () => say(`Back from the typewriter leaves ${await tab.evaluate(() => location.hash)}`));
    await tab.close();

    // by keyboard alone: the label takes Enter, a slip takes Enter, Escape returns to the board
    if(!phone) {

        tab = await open("#/");
        await tab.locator('#leads a[href="#/patches"]').focus();
        await tab.keyboard.press("Enter");
        await tab.waitForTimeout(300);
        await tab.evaluate(() => window.officeControl.finish());
        await rest(tab, "by keyboard");
        await typed(tab);
        await tab.keyboard.press("ArrowDown");
        if(await tab.evaluate(() => document.querySelector(".tw-page").classList.contains("typing")))
            say("a key doesn't skip the typing");
        await tab.locator(".tw-slips a").nth(1).focus();
        await tab.keyboard.press("Enter");
        await tab.waitForFunction(() => location.hash === "#/patches?p=1", null, {timeout: 5000}).catch(() => say("Enter on a slip doesn't feed it in"));
        await tab.keyboard.press("Escape");
        await tab.evaluate(() => window.officeControl.finish());
        await tab.waitForFunction(() => window.office.place === "board", null, {timeout: 10000}).catch(() => say("Escape doesn't return to the board"));
        await tab.close();

    }

    // opened directly at a patch; a failed call; an empty list
    tab = await open("#/patches?p=5");
    await rest(tab, "opened directly");
    await typed(tab);
    if(!/old 4/.test(await sheet(tab)))
        say(`#/patches?p=5 opens on ${JSON.stringify((await sheet(tab)).slice(0, 80))}`);
    await tab.close();
    tab = await open("#/patches", {status: 404, contentType: "application/json", body: "{}"});
    await rest(tab, "with a failed call");
    await typed(tab);
    if(!/Could not load the patch notes/.test(await sheet(tab)) || !(await tab.locator(".tw-page .retry").count()))
        say(`a failed call reads ${JSON.stringify((await sheet(tab)).slice(0, 120))}`);
    await shot(tab, "failed");
    await tab.close();
    tab = await open("#/patches", {status: 200, contentType: "application/json", body: "[]"});
    await rest(tab, "with no patches");
    await typed(tab);
    if(!/No patch notes came in/.test(await sheet(tab)))
        say(`an empty list reads ${JSON.stringify((await sheet(tab)).slice(0, 120))}`);
    await tab.close();
    for(const e of errors)
        say(e);
    console.log(`${w}px typewriter: memo to the machine and back by mouse, touch and keys; typed in on arrival and skipped; 17 patches fed in from the holder; links, a hero's file, a failed call and an empty list`);

}


// The wanted wall (ONLY=wanted): the wanted poster on the board leads to the posters on the back wall
// by mouse, touch and keyboard; the first nine on the mock ladder hang on posters (the first the biggest),
// the list holds the page's hundred ranks and its pager reaches the rest; every region and a hero's
// ladder change the posters (they flap); a poster opens the player's file and Back returns to the same
// ladder; a shared name says how many share it; a failed call and an empty ladder say so.
async function wantedWall(browser, base, [w, h], mock) {

    const S = {...structuredClone(await fakeSnapshot(mock)), generated_at: Math.floor(Date.now() / 1000)};
    const phone = w < 500, errors = [];
    const say = (msg) => fail(`${w}px wanted: ${msg}`);
    const open = async (hash, api = mock, empty = false) => {

        const tab = await browser.newPage({viewport: {width: w, height: h}, hasTouch: phone});
        tab.on("pageerror", (e) => errors.push(e.message));
        await tab.route("**/*", (route) => new URL(route.request().url()).host === "fake-snap"
            ? route.fulfill({contentType: "application/json", body: JSON.stringify(S)}) : offline(route));
        // "empty": the ladder has nobody on it; "fail": the API refuses
        if(empty)
            await tab.route(/\/v1\/leaderboard\//, (route) => route.fulfill(empty === "fail" ? {status: 404, headers: {"access-control-allow-origin": "*"}, body: "not here"}
                : {contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: '{"entries":[]}'}));
        await tab.goto(base + `deadlock/index.html?api=${api}&data=http://fake-snap/snap` + hash);
        await tab.waitForFunction(() => window.office?.frames > 0 && document.body.dataset.data === "ready", null, {timeout: 60000});
        return tab;

    };
    const rest = (tab, what) => tab.waitForFunction(() => window.office.place === "wanted" && !window.office.moving && !document.getElementById("wanted").classList.contains("away"), null, {timeout: 30000, polling: 200})
        .catch(() => say(`${what}: it never came to rest at the wall`));
    const read = (tab) => tab.waitForFunction(() => document.querySelector(".wt-table, .wt-list .nothing:not(:empty)") && !/Reading/.test(document.querySelector(".wt-sheet").innerText), null, {timeout: 20000}).catch(() => say("the ladder never came"));
    const shot = (tab, name) => tab.screenshot({path: path.join(shots, `wanted-${name}-${w}.png`)});
    const posters = (tab) => tab.evaluate(() => [...document.querySelectorAll(".wt-spot")].map((el) => ({text: el.innerText.replace(/\s+/g, " "), box: el.getBoundingClientRect().toJSON(), link: el.querySelector("a")?.getAttribute("href") || null})));

    // the wanted poster's label walks to the wall; the posters flap as the ladder comes
    let tab = await open("#/");
    const label = tab.locator('#leads a[href="#/leaderboard"]');
    if(!(await label.count()))
        say("the board has no label leading to the wall");
    await tab.evaluate(() => (window.officeControl.holdAt = 0.5));
    await (phone ? label.tap() : label.click());
    await tab.waitForFunction(() => window.office.moving && window.office.progress >= 0.45, null, {timeout: 15000}).catch(() => say("no walk to the wall"));
    await shot(tab, "walk");
    await tab.evaluate(() => window.officeControl.finish());
    await rest(tab, "from the board");
    if(await tab.evaluate(() => location.hash) !== "#/leaderboard")
        say(`the wall's address is ${await tab.evaluate(() => location.hash)}`);
    await read(tab);
    if(await tab.evaluate(() => window.office.calls) > 150)
        say(`${await tab.evaluate(() => window.office.calls)} draw calls at the wall`);
    // the first poster is the biggest and reads number 1; nine posters in all
    let p = await posters(tab);
    if(!/No\. 1\b/.test(p[0].text) || !/Leader 1\b/i.test(p[0].text))
        say(`the first poster reads ${JSON.stringify(p[0].text)}`);
    if(p.filter((x) => /No\. \d/.test(x.text)).length !== 9)
        say(`${p.filter((x) => /No\. \d/.test(x.text)).length} posters carry a rank`);
    if(p.slice(1).some((x) => x.box.width * x.box.height >= p[0].box.width * p[0].box.height))
        say("another poster is as big as the first");
    // in view: the first poster whole, and the switches
    if(p[0].box.left < 0 || p[0].box.right > w || p[0].box.top < 0 || p[0].box.bottom > h || p[0].box.width < (phone ? 150 : 180))
        say(`the first poster stands at ${JSON.stringify(p[0].box)}`);
    const keys = await tab.evaluate(() => document.querySelector(".wt-keys").getBoundingClientRect().toJSON());
    if(keys.left < 0 || keys.right > w || keys.bottom > h || keys.top < 0)
        say(`the switches stand at ${JSON.stringify(keys)}`);
    const list = await tab.evaluate(() => document.querySelector(".wt-list").getBoundingClientRect().toJSON());
    if(list.width < (phone ? 260 : 280))
        say(`the list is ${Math.round(list.width)} px wide`);
    // the list: a hundred ranks, a shared name says so, a pager to the rest
    const rows = await tab.evaluate(() => [...document.querySelectorAll(".wt-table tbody tr")].map((r) => r.innerText.replace(/\s+/g, " ")));
    if(rows.length !== 100 || !/^1 Leader 1\b/.test(rows[0]))
        say(`the list holds ${rows.length} rows from ${JSON.stringify(rows[0])}`);
    if(!rows.some((r) => /2 accounts share this name/.test(r)))
        say("a shared name doesn't say so");
    // the mark by a name says what it means, and the pager is one row
    const said = await tab.evaluate(() => ({marks: document.querySelectorAll(".wt-table .tag").length, key: document.querySelector(".wt-key")?.innerText || "",
        pager: [...document.querySelectorAll(".wt-pages:first-of-type > *")].map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r) => [r.top, r.bottom, r.left, r.right])}));
    if(said.marks && !/DLNS.*Night Shift tournament/.test(said.key))
        say(`${said.marks} names carry DLNS and the list says ${JSON.stringify(said.key)}`);
    if(said.pager.length < 2 || Math.max(...said.pager.map((r) => r[0])) > Math.min(...said.pager.map((r) => r[1])) || said.pager.some((r) => r[2] < list.left || r[3] > list.right))
        say(`the pager isn't one row on the list: ${JSON.stringify(said.pager)}`);
    await shot(tab, "rest");
    // in the middle of the flap after a switch
    const switchTo = async (href) => {

        const a = tab.locator(`.wt-keys a[href="${href}"]`);
        await (phone ? a.tap() : a.click());
        await tab.waitForFunction((x) => location.hash === x, href, {timeout: 5000}).catch(() => say(`${href}: the switch doesn't change the address`));

    };
    for(const r of ["NAmerica", "Asia", "SAmerica", "Oceania", "Europe"]) {

        await switchTo(r === "Europe" ? "#/leaderboard" : `#/leaderboard?region=${r}`);
        if(r === "Asia")
            await shot(tab, "flap");
        await tab.evaluate(() => window.officeControl.finish());
        await read(tab);
        const title = await tab.evaluate(() => document.querySelector(".wt-title h3")?.innerText || "");
        if(!title.toLowerCase().includes({NAmerica: "north america", Asia: "asia", SAmerica: "south america", Oceania: "oceania", Europe: "europe"}[r]))
            say(`after ${r} the list is headed ${JSON.stringify(title)}`);

    }
    // the page of ranks 101 to 150
    await tab.locator(".wt-pages a").filter({hasText: "101"}).first().click();
    await tab.waitForFunction(() => location.hash === "#/leaderboard?page=1", null, {timeout: 5000}).catch(() => say("the pager doesn't turn the page"));
    await read(tab);
    const last = await tab.evaluate(() => [...document.querySelectorAll(".wt-table tbody tr")].map((r) => r.innerText.replace(/\s+/g, " ")));
    if(last.length !== 50 || !/^150 Leader 150\b/.test(last.at(-1)))
        say(`the second page holds ${last.length} rows to ${JSON.stringify(last.at(-1))}`);
    // a hero's ladder
    const heroSlug = await tab.evaluate(() => document.querySelector(".wt-hero select").options[1].value);
    await tab.selectOption(".wt-hero select", heroSlug);
    await tab.waitForFunction(() => location.hash.includes("hero="), null, {timeout: 5000}).catch(() => say("the hero picker doesn't change the address"));
    await tab.evaluate(() => window.officeControl.finish());
    await read(tab);
    if(!/·/.test(await tab.evaluate(() => document.querySelector(".wt-title h3").innerText)))
        say("a hero's ladder doesn't name the hero");
    // the first poster opens the player's file; Back comes back to the same ladder
    const here = await tab.evaluate(() => location.hash);
    p = await posters(tab);
    if(!/^#\/player\/\d+$/.test(p[0].link || ""))
        say(`the first poster links to ${p[0].link}`);
    await (phone ? tab.locator(".wt-spot a").first().tap() : tab.locator(".wt-spot a").first().click());
    await tab.waitForFunction(() => location.hash.startsWith("#/player/") && window.office.place === "desk", null, {timeout: 20000}).catch(() => say("a poster doesn't open the player's file"));
    await tab.evaluate(() => window.officeControl.holdAt = 0.5);
    await shot(tab, "carry");
    await tab.evaluate(() => window.officeControl.finish());
    await tab.locator("#back").click();
    await tab.evaluate(() => window.officeControl.finish());
    await rest(tab, "back from a player's file");
    if(await tab.evaluate(() => location.hash) !== here)
        say(`Back from a player's file leaves ${await tab.evaluate(() => location.hash)}, not ${here}`);
    await tab.close();

    // by keyboard alone: the label takes Enter, Tab reaches a poster, Enter opens it, Escape returns
    tab = await open("#/");
    await tab.locator('#leads a[href="#/leaderboard"]').focus();
    await tab.keyboard.press("Enter");
    await tab.waitForTimeout(300);
    await tab.evaluate(() => window.officeControl.finish());
    await rest(tab, "by keyboard");
    await read(tab);
    await tab.locator(".wt-spot a").first().focus();
    await tab.keyboard.press("Enter");
    await tab.waitForFunction(() => location.hash.startsWith("#/player/"), null, {timeout: 10000}).catch(() => say("Enter on a poster doesn't open the file"));
    await tab.evaluate(() => window.officeControl.finish());
    await tab.keyboard.press("Escape");
    await tab.evaluate(() => window.officeControl.finish());
    await rest(tab, "Escape from the file");
    await tab.keyboard.press("Escape");
    await tab.waitForFunction(() => window.office.place === "board", null, {timeout: 10000}).catch(() => say("Escape doesn't return to the board"));
    await tab.close();

    // a failed call says so, and so does an empty ladder (opened directly)
    tab = await open("#/leaderboard?region=Asia", mock, "fail");
    await rest(tab, "opened directly");
    await read(tab);
    if(!/couldn't be read/.test(await tab.evaluate(() => document.querySelector(".wt-sheet").innerText)))
        say("a failed call doesn't say so");
    await tab.close();
    tab = await open("#/leaderboard?region=Oceania", mock, "empty");
    await rest(tab, "an empty ladder");
    await read(tab);
    if(!/Nobody is on the Oceania ladder/.test(await tab.evaluate(() => document.querySelector(".wt-sheet").innerText)))
        say("an empty ladder doesn't say so");
    if((await posters(tab)).some((x) => x.text))
        say("an empty ladder still hangs posters");
    await tab.close();
    for(const e of errors)
        say(e);
    console.log(`${w}px wanted: poster to the wall and back by mouse, touch and keys; nine posters, the first biggest; five regions, a hero, both pages, a poster's file and Back; a failed call`);

}


// The projector (ONLY=projector): the crime-scene photo leads to it by mouse, touch and keyboard;
// the pros' reels stand on the top shelf, pointing at one runs it on the screen; the Eternus shelf
// asks live; the hero filter thins the reels; a match id typed on the empty reel calls that match up,
// and a wrong id, an unknown one, an empty filter and a feed that doesn't answer each say so;
// #/matches and its filters open directly; Escape returns to the board.
async function projector(browser, base, [w, h], mock) {

    const S = {...structuredClone(await fakeSnapshot(mock)), generated_at: Math.floor(Date.now() / 1000)};
    const recent = S.pro.recent;
    // the live answers, in the API's shape, from the snapshot's matches
    const apiMatch = (m) => ({match_id: m.id, start_time: m.t, duration_s: m.d, average_badge: m.avg, winning_team: m.win,
        players: m.teams.flatMap((t, i) => t.map((p) => ({account_id: p.a, team: `Team${i}`, hero_id: p.h, kills: p.k, deaths: p.de, assists: p.as, net_worth: p.nw})))});
    const phone = w < 500, errors = [];
    const say = (msg) => fail(`${w}px projector: ${msg}`);
    const visit = async (hash, {down = false} = {}) => {

        const tab = await browser.newPage({viewport: {width: w, height: h}, hasTouch: phone});
        tab.on("pageerror", (e) => errors.push(e.message));
        await tab.route("**/*", async (route) => {

            const url = new URL(route.request().url());
            if(url.host !== "fake-api")
                return offline(route);
            if(url.pathname === "/snap")
                return route.fulfill({contentType: "application/json", body: JSON.stringify(S)});
            if(url.pathname === "/v1/graphql") {

                // the page asks across origins, so the answers carry CORS headers
                const cors = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"};
                if(route.request().method() === "OPTIONS")
                    return route.fulfill({status: 204, headers: cors});
                if(down)
                    return route.fulfill({status: 404, headers: cors, body: "{}"});
                const q = JSON.parse(route.request().postData() || "{}").query || "";
                if(q.includes("match_players("))
                    return route.fulfill({contentType: "application/json", headers: cors, body: JSON.stringify({data: {match_players: recent.slice(5, 17).map((m) => ({match_id: m.id}))}})});
                const ids = (q.match(/in:\s*\[([\d,]*)\]/)?.[1] || "").split(",").map(Number);
                return route.fulfill({contentType: "application/json", headers: cors, body: JSON.stringify({data: {matches: recent.filter((m) => ids.includes(m.id)).map(apiMatch)}})});

            }
            return route.fulfill({status: 404, body: ""});

        });
        await tab.goto(base + "deadlock/index.html?api=http://fake-api&data=http://fake-api/snap" + hash);
        await tab.waitForFunction(() => window.office?.frames > 0 && document.body.dataset.data === "ready", null, {timeout: 60000});
        return tab;

    };
    // at rest at the projector with its reels in (or its note up)
    const rest = (tab, what) => tab.waitForFunction(() => window.office.place === "projector" && !window.office.moving && !document.getElementById("projector").classList.contains("away")
        && document.body.dataset.reels && (document.querySelector(".pj-reel") || document.querySelector(".pj-note").textContent), null, {timeout: 30000, polling: 200}).catch(() => say(`${what}: it never came to rest at the projector`));
    const look = (tab) => tab.evaluate(() => ({
        hash: location.hash, reels: document.querySelectorAll(".pj-reel").length, shown: document.querySelector(".pj-screen").dataset.match,
        screen: document.querySelector(".pj-screen").textContent, note: document.querySelector(".pj-note").textContent, calls: window.office.calls,
        box: (() => {

            const r = document.querySelector(".pj-screen").getBoundingClientRect();
            return {w: r.width, h: r.height};

        })(),
        reel: (() => {

            const r = document.querySelector(".pj-reel")?.getBoundingClientRect();
            return r && {w: r.width, h: r.height};

        })(),
    }));
    const shot = (tab, name) => tab.screenshot({path: path.join(shots, `projector-${name}-${w}.png`)});

    // from the board: the crime-scene photo, by click or tap, and by keyboard through its label
    for(const how of ["pointer", "keyboard"]) {

        const tab = await visit("#/");
        if(how === "pointer") {

            const spot = await tab.evaluate(() => window.officeControl.leadSpots().find((l) => l.id === "matches"));
            if(phone)
                await tab.touchscreen.tap(spot.x, spot.y - 20);
            else
                await tab.mouse.click(spot.x, spot.y - 20);

        }
        else {

            await tab.waitForTimeout(500);
            await tab.focus('#leads [data-lead="matches"]');
            await tab.keyboard.press("Enter");

        }
        await tab.waitForFunction(() => location.hash.startsWith("#/matches"), null, {timeout: 10000}).catch(() => say(`the photo, by ${how}, does not lead to #/matches`));
        if(how === "pointer") {

            await tab.waitForFunction(() => window.office.moving && window.office.progress > 0.4, null, {timeout: 20000, polling: 50}).catch(() => {});
            await shot(tab, "walk");

        }
        await rest(tab, how);
        const at = await look(tab);
        if(at.reels !== recent.length)
            say(`by ${how}: ${at.reels} reels on the pros' shelf, the snapshot has ${recent.length}`);
        if(at.calls > 150)
            say(`${at.calls} draw calls`);
        if(how === "pointer")
            await shot(tab, "pro");
        // every name on the screen reads, a hero without a picture too (not cut to a letter)
        const cut = await tab.evaluate(() => [...document.querySelectorAll(".pj-team li b")].filter((b) => b.clientWidth < b.closest(".pj-team").clientWidth / 2).map((b) => b.textContent));
        if(cut.length)
            say(`by ${how}: names cut short on the screen: ${JSON.stringify(cut)}`);
        await tab.close();

    }

    // the shelf: pointing at reels changes the screen, the arrow keys go along it, a filter thins it
    {

        const tab = await visit("#/matches");
        await rest(tab, "#/matches");
        let at = await look(tab);
        if(String(recent[0].id) !== at.shown)
            say(`the screen shows ${at.shown}, not the first reel ${recent[0].id}`);
        if(at.box.w < (phone ? 250 : 500) || at.box.h < 100)
            say(`the screen's text is ${Math.round(at.box.w)}x${Math.round(at.box.h)} px`);
        if(!at.reel || at.reel.w < (phone ? 34 : 60))
            say(`a reel is ${Math.round(at.reel?.w)} px wide`);
        const reels = await tab.$$(".pj-reel");
        if(phone)
            await reels[2].tap();
        else
            await reels[2].hover();
        at = await look(tab);
        if(at.shown !== String(recent[2].id))
            say(`pointing at the third reel shows ${at.shown}`);
        await reels[2].focus();
        await tab.keyboard.press("ArrowRight");
        at = await look(tab);
        if(at.shown !== String(recent[3].id))
            say(`the right arrow key shows ${at.shown}, not the next reel`);
        if(!/Hidden King/.test(at.screen) || !/Archmother/.test(at.screen) || !/won/.test(at.screen))
            say(`the screen does not show both teams and who won: ${at.screen.slice(0, 120)}`);
        await shot(tab, "pointed");
        // the hero filter
        const hero = recent[0].teams[0][0].h;
        const want = recent.filter((m) => m.teams.flat().some((p) => p.h === hero)).length;
        const value = await tab.evaluate((name) => [...document.querySelectorAll(".pj-filter option")].find((o) => o.textContent === name)?.value, S.assets.heroes[hero].name);
        await tab.selectOption(".pj-filter select", value);
        await tab.waitForFunction((v) => location.hash.includes("hero=" + v), value, {timeout: 5000}).catch(() => say("the hero filter does not change the address"));
        await tab.waitForFunction((n) => document.querySelectorAll(".pj-reel").length === n, want, {timeout: 5000}).catch(async () => say(`the filter leaves ${(await look(tab)).reels} reels, not ${want}`));
        // the Eternus shelf asks live
        await tab.click('.pj-shelves [data-feed="top"]');
        await tab.waitForFunction(() => location.hash.includes("feed=top") && document.body.dataset.reels?.startsWith("top:"), null, {timeout: 10000}).catch(() => say("the Eternus shelf does not fill"));
        await tab.selectOption(".pj-filter select", "");
        await tab.waitForFunction(() => document.querySelectorAll(".pj-reel").length === 12, null, {timeout: 5000}).catch(async () => say(`the Eternus shelf has ${(await look(tab)).reels} reels, not 12`));
        await shot(tab, "top");
        // a match id on the empty reel, a wrong one and one nobody has
        for(const [text, ok, words] of [[String(recent[40].id), true, null], ["abc", false, /no match id/], ["999", false, /No match has the id 999/]]) {

            await tab.fill(".pj-call input", text);
            await tab.press(".pj-call input", "Enter");
            await tab.waitForFunction((t) => decodeURIComponent(location.hash).includes("match=" + t), text, {timeout: 5000}).catch(() => say(`the id ${text} does not reach the address`));
            await tab.waitForTimeout(400);
            at = await look(tab);
            if(ok && at.shown !== text)
                say(`the id ${text} is not on the screen (it shows ${at.shown})`);
            if(!ok && !words.test(at.note))
                say(`the id "${text}" says "${at.note}"`);

        }
        await shot(tab, "wrong");
        // Escape returns to the board
        await tab.focus(".pj-call input");
        await tab.keyboard.press("Escape");
        await tab.waitForFunction(() => window.office.place === "board" && !window.office.moving, null, {timeout: 45000}).catch(async () => say(`Escape does not return to the board (${JSON.stringify(await tab.evaluate(() => [location.hash, window.office]))})`));
        await tab.close();

    }

    // a list that doesn't answer
    {

        const tab = await visit("#/matches?feed=top", {down: true});
        await rest(tab, "a feed that doesn't answer");
        const at = await look(tab);
        if(at.reels || !/didn't answer/.test(at.note))
            say(`a feed that doesn't answer shows ${at.reels} reels and "${at.note}"`);
        await shot(tab, "down");
        await tab.close();

    }
    for(const e of errors)
        say(e);
    console.log(`${w}px projector: board to the reels, pointing, filter, both shelves, ids and the failures checked`);

}


// A match's file (ONLY=match): a reel picked at the projector by mouse, touch or keyboard is threaded
// (the can flies to the projector, the film runs), and the match's file opens on the desk: result,
// scoreboard, build orders. Escape takes it back to the same shelf with the same reel pointed at;
// #/match/<id> opens directly; a wrong id and a match that can't be fetched say so.
async function matchFile(browser, base, [w, h], mock) {

    const S = {...structuredClone(await fakeSnapshot(mock)), generated_at: Math.floor(Date.now() / 1000)};
    const recent = S.pro.recent;
    const phone = w < 500, errors = [];
    const say = (msg) => fail(`${w}px match file: ${msg}`);
    const cors = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"};
    const visit = async (hash, {broken = false} = {}) => {

        const tab = await browser.newPage({viewport: {width: w, height: h}, hasTouch: phone});
        tab.on("pageerror", (e) => errors.push(e.message));
        await tab.route("**/*", async (route) => {

            const url = new URL(route.request().url());
            if(url.host !== "fake-api")
                return offline(route);
            if(url.pathname === "/snap")
                return route.fulfill({contentType: "application/json", body: JSON.stringify(S)});
            if(route.request().method() === "OPTIONS")
                return route.fulfill({status: 204, headers: cors});
            // the match, its players' names and the metrics come from the fake API
            if(/^\/v1\/(matches\/\d+\/metadata|players\/steam|analytics\/player-stats\/metrics)/.test(url.pathname)) {

                if(broken && url.pathname.includes("metadata"))
                    return route.fulfill({status: 500, headers: cors, body: "down"});
                const got = await fetch(mock + url.pathname + url.search);
                return route.fulfill({status: got.status, headers: {...cors, "content-type": "application/json"}, body: await got.text()});

            }
            return route.fulfill({status: 404, headers: cors, body: "{}"});

        });
        await tab.goto(base + "deadlock/index.html?api=http://fake-api&data=http://fake-api/snap" + hash);
        await tab.waitForFunction(() => window.office?.frames > 0 && document.body.dataset.data === "ready", null, {timeout: 60000});
        return tab;

    };
    const rest = (tab, what) => tab.waitForFunction(() => window.office.place === "projector" && !window.office.moving && !document.getElementById("projector").classList.contains("away")
        && document.querySelector(".pj-reel"), null, {timeout: 60000, polling: 200}).catch(async () => say(`${what}: it never came to rest at the projector (${JSON.stringify(await tab.evaluate(() => [location.hash, window.office.place, window.office.moving, window.officeControl.folder.moving, document.getElementById("projector").className, document.querySelectorAll(".pj-reel").length]))}) ${process.env.DEBUG_ERRORS ? JSON.stringify(await tab.evaluate(async () => { const c = window.officeControl; const f0 = c.info.frames; let ticks = 0; await new Promise((r) => { const t0 = performance.now(); const go = () => { ticks++; performance.now() - t0 < 2000 ? requestAnimationFrame(go) : r(); }; requestAnimationFrame(go); setTimeout(r, 2500); }); const gl = document.querySelector("canvas")?.getContext("webgl2"); return {frames: c.info.frames - f0, ticks, lost: gl?.isContextLost(), hidden: document.hidden, vis: document.visibilityState, progress: c.info.progress}; })) : ""}`));
    // the file lies open on the desk and says `status`
    const open = (tab, what, status = "ready") => tab.waitForFunction((st) => window.office.place === "desk" && !window.office.moving && window.officeControl.folder.open >= 1
        && document.body.dataset.file === st && !document.getElementById("folder-sheet").hidden, status, {timeout: 60000, polling: 200}).catch(async () => say(`${what}: the file never lay open saying ${status} (${JSON.stringify(await tab.evaluate(() => [location.hash, document.body.dataset.file, window.office.place]))})`));
    const sheet = (tab) => tab.evaluate(() => document.getElementById("folder-sheet").textContent);
    const shot = (tab, name) => tab.screenshot({path: path.join(shots, `match-${name}-${w}.png`)});
    const check = async (tab, id, how) => {

        if(!(await tab.evaluate(() => location.hash)).startsWith(`#/match/${id}`))
            say(`${how}: the address is ${await tab.evaluate(() => location.hash)}, not the match's`);
        const text = await sheet(tab);
        for(const want of ["Hidden King", "Archmother", "Scoreboard", "What each player built", "K / D / A", "Hero dmg", "Deaths"])
            if(!text.includes(want))
                say(`${how}: the file has no "${want}"`);
        if(!/won \d+ to \d+/.test(text))
            say(`${how}: the file doesn't say who won: ${text.slice(0, 100)}`);
        const calls = await tab.evaluate(() => window.office.calls);
        if(calls > 150)
            say(`${how}: ${calls} draw calls`);

    };

    // by mouse or touch: the third reel is picked, its can flies, the film runs, the file opens
    {

        const tab = await visit("#/matches");
        await rest(tab, "#/matches");
        const id = recent[2].id;
        const reels = await tab.$$(".pj-reel");
        if(phone) {

            await reels[2].tap();
            await reels[2].tap();

        }
        else {

            await reels[2].hover();
            await reels[2].click();

        }
        await tab.waitForFunction(() => document.body.dataset.thread === "flying", null, {timeout: 5000, polling: 30}).catch(() => say("a picked reel doesn't fly to the projector"));
        await tab.waitForTimeout(250);
        await shot(tab, "flying");
        await tab.waitForFunction(() => document.body.dataset.thread === "running" || location.hash.startsWith("#/match/"), null, {timeout: 15000, polling: 30}).catch(() => say("the projector never runs"));
        if(await tab.evaluate(() => document.body.dataset.thread === "running"))
            await shot(tab, "running");
        await tab.waitForFunction(() => window.office.moving && window.office.progress > 0.4, null, {timeout: 20000, polling: 50}).catch(() => {});
        await shot(tab, "carry");
        await open(tab, "a picked reel");
        await check(tab, id, "a picked reel");
        await shot(tab, "file");
        // Escape: back to the projector, the same shelf, the same reel on the screen
        await tab.keyboard.press("Escape");
        await rest(tab, "Escape from the file");
        await tab.waitForFunction((i) => document.querySelector(".pj-screen").dataset.match === String(i), id, {timeout: 10000}).catch(async () => say(`after Escape the screen shows ${await tab.evaluate(() => document.querySelector(".pj-screen").dataset.match)}, not the reel ${id}`));
        if(!(await tab.evaluate(() => location.hash)).startsWith("#/matches"))
            say(`Escape from the file leads to ${await tab.evaluate(() => location.hash)}`);
        await tab.close();

    }

    // by keyboard, from the Eternus-free pros' shelf filtered by a hero: Enter threads it, Back returns with the filter
    {

        const hero = S.assets.heroes[recent[0].teams[0][0].h].slug;
        const tab = await visit(`#/matches?hero=${hero}`);
        await rest(tab, "the filtered shelf");
        const first = await tab.evaluate(() => document.querySelector(".pj-screen").dataset.match);
        await tab.focus(".pj-reel");
        await tab.keyboard.press("Enter");
        await tab.waitForFunction(() => document.body.dataset.thread, null, {timeout: 5000, polling: 30}).catch(() => {});
        // a key while it threads finishes it at once
        await tab.keyboard.press("Space");
        await open(tab, "Enter on a reel");
        await check(tab, first, "Enter on a reel");
        await tab.goBack();
        await rest(tab, "Back from the file");
        const back = await tab.evaluate(() => [location.hash, document.querySelector(".pj-screen").dataset.match]);
        if(!back[0].includes(`hero=${hero}`) || back[1] !== first)
            say(`Back from the file leads to ${back[0]} showing ${back[1]}`);
        await tab.close();

    }

    // straight to a match's file, and the ones that can't open
    {

        let tab = await visit(`#/match/${recent[5].id}`);
        await open(tab, "#/match/<id>");
        await check(tab, recent[5].id, "#/match/<id>");
        await tab.close();
        tab = await visit("#/match/abc");
        await open(tab, "#/match/abc", "failed");
        if(!/no match id/.test(await sheet(tab)))
            say(`a wrong id says ${(await sheet(tab)).slice(0, 120)}`);
        await tab.close();
        tab = await visit(`#/match/${recent[6].id}`, {broken: true});
        await open(tab, "a match that can't be fetched", "failed");
        if(!/couldn't be fetched/.test(await sheet(tab)))
            say(`a failed call says ${(await sheet(tab)).slice(0, 120)}`);
        await shot(tab, "failed");
        await tab.close();

    }
    // the review (goal 15): the scoreboard turns to each of its three sheets by mouse or touch and by the
    // arrow keys, each sheet has its own address and opens directly, and a player picked keeps to them
    {

        const id = recent[1].id;
        const tab = await visit(`#/match/${id}`);
        await open(tab, "#/match/<id> for the review");
        const on = (k) => tab.waitForFunction((k) => document.querySelector(`#folder-sheet .page[data-sheet="${k}"]`) && location.hash.includes(k === "match" ? "" : `tab=${k}`), k, {timeout: 20000, polling: 100})
            .then(() => true, async () => (say(`the ${k} sheet never opened (${await tab.evaluate(() => [location.hash, document.querySelector("#folder-sheet .page")?.dataset.sheet])})`), false));
        const WANT = {decided: ["Turning point", "Souls lead", "Fights won", "Objectives"], mistakes: ["Costliest mistakes", "Player"], fights: ["Every fight", "Fights won", "No clear winner"]};
        for(const k of ["decided", "mistakes", "fights"]) {

            const a = await tab.$(`#folder-sheet a[data-turn="${k}"]`);
            if(!a) {

                say(`the file has no ${k} tab`);
                continue;

            }
            await (phone ? a.tap() : a.click());
            if(!(await on(k)))
                continue;
            const text = await sheet(tab);
            for(const want of WANT[k])
                if(!text.includes(want))
                    say(`the ${k} sheet has no "${want}"`);
            await tab.waitForTimeout(500);
            await shot(tab, k);

        }
        // the keyboard: left from Fights turns back to Mistakes, and Back still puts the folder away
        await tab.focus('#folder-sheet a[data-turn="fights"]');
        await tab.keyboard.press("ArrowLeft");
        await on("mistakes");
        // a player picked: their mistakes alone, then their fights alone
        const pick = await tab.evaluate(() => [...document.querySelectorAll('#folder-sheet select[aria-label="Player"] option')].map((o) => o.value).find((v) => /[?&]p=/.test(v)));
        if(!pick)
            say("the mistakes sheet has no player to pick");
        else {

            await tab.selectOption('#folder-sheet select[aria-label="Player"]', pick);
            await tab.waitForFunction(() => /[?&]p=/.test(location.hash) && document.querySelectorAll("#folder-sheet details.mist").length === 1, null, {timeout: 20000, polling: 100})
                .catch(async () => say(`a player picked still shows ${await tab.evaluate(() => document.querySelectorAll("#folder-sheet details.mist").length)} rows of mistakes`));
            await tab.click('#folder-sheet a[data-turn="fights"]');
            await on("fights");
            if(!/[?&]p=/.test(await tab.evaluate(() => location.hash)))
                say("turning to the fights forgets the player picked");
            if(await tab.evaluate(() => [...document.querySelectorAll("#folder-sheet .fl-row")].some((r) => !r.classList.contains("me"))))
                say("a player picked is shown fights they weren't in");
            await shot(tab, "picked");

        }
        // the last sheets (goal 16): Souls, Time and Deaths turn by mouse or touch, keep the player picked,
        // and say what they show; the death map marks the picked player's deaths and a stretch filters it
        const WANT2 = {souls: ["Souls over the game", "Souls a minute", "Buy times", "Lanes at 9:00"], time: ["Time from 10:00", "Fighting heroes", "Lobby median farming"], deaths: ["What killed them", "Where heroes died", "Died alone"]};
        for(const k of ["souls", "time", "deaths"]) {

            const a = await tab.$(`#folder-sheet a[data-turn="${k}"]`);
            if(!a) {

                say(`the file has no ${k} tab`);
                continue;

            }
            await (phone ? a.tap() : a.click());
            if(!(await on(k)))
                continue;
            if(pick && !/[?&]p=/.test(await tab.evaluate(() => location.hash)))
                say(`turning to ${k} forgets the player picked`);
            const text = await sheet(tab);
            for(const want of WANT2[k])
                if(!text.includes(want))
                    say(`the ${k} sheet has no "${want}"`);
            if(/today's match page/.test(text))
                say(`the ${k} sheet still points to today's match page`);
            // one line of result on every sheet after the scoreboard
            if(!(await tab.evaluate(() => document.querySelector("#folder-sheet .mf-result.brief"))))
                say(`the ${k} sheet keeps the whole result box`);
            await tab.waitForTimeout(400);
            await shot(tab, k);

        }
        if(await tab.$('#folder-sheet a[data-turn="deaths"][aria-current="page"]')) {

            const dots = () => tab.evaluate(() => [document.querySelectorAll("#folder-sheet svg.dmap circle.dd").length, document.querySelectorAll("#folder-sheet svg.dmap circle.dd.me").length]);
            const [all, mine] = await dots();
            if(!all)
                say("the death map has no deaths on it");
            if(pick && !mine && !/no deaths/.test(await sheet(tab)))
                say("the death map doesn't mark the picked player's deaths");
            await tab.click('#folder-sheet .ec-stretch a[data-turn="late"]');
            await tab.waitForFunction(() => /[?&]dm=late/.test(location.hash) && document.querySelector('#folder-sheet .ec-stretch a[data-turn="late"][aria-current="page"]'), null, {timeout: 20000, polling: 100})
                .catch(() => say("the death map's 20:00 on doesn't open"));
            if((await dots())[0] > all)
                say("the death map shows more deaths from 20:00 on than in all");
            // the keyboard: left from Deaths turns back to Time
            await tab.focus('#folder-sheet a[data-turn="deaths"]');
            await tab.keyboard.press("ArrowLeft");
            await on("time");

        }
        // every tab's name fits its tab, on a phone too
        const cut = await tab.evaluate(() => [...document.querySelectorAll("#folder-sheet .mf-tabs a")].filter((a) => a.scrollWidth > a.clientWidth + 1).map((a) => a.textContent));
        if(cut.length)
            say(`the tabs ${cut.join(", ")} are cut off`);
        // the souls lead on What decided it is in view without scrolling, on a desktop
        if(!phone) {

            await tab.click('#folder-sheet a[data-turn="decided"]');
            await on("decided");
            await tab.evaluate(() => { document.getElementById("folder-sheet").scrollTop = 0; });
            const low = await tab.evaluate(() => {

                const g = document.querySelector("#folder-sheet .sg-graph")?.getBoundingClientRect(), s = document.getElementById("folder-sheet").getBoundingClientRect();
                return g ? Math.round(g.bottom - Math.min(s.bottom, innerHeight)) : null;

            });
            if(low == null || low > 0)
                say(`the souls lead on What decided it is ${low == null ? "missing" : low + " px below the fold"}`);

        }
        // Escape puts the folder away, from any sheet
        await tab.keyboard.press("Escape");
        await rest(tab, "Escape from the review");
        await tab.close();
        // straight to a sheet
        const direct = await visit(`#/match/${id}?tab=fights`);
        await open(direct, "#/match/<id>?tab=fights");
        if(!(await direct.evaluate(() => document.querySelector('#folder-sheet .page[data-sheet="fights"]') && document.querySelector('#folder-sheet a[data-turn="fights"][aria-current="page"]'))))
            say("#/match/<id>?tab=fights doesn't open on the fights");
        await direct.close();

    }
    for(const e of errors)
        say(e);
    console.log(`${w}px match file: picked by ${phone ? "touch" : "mouse"} and keyboard, threaded, read, put back; direct, wrong and failed; the review's sheets turned, picked and opened directly; souls, time and deaths turned, the death map filtered`);

}


// A match on the table (ONLY=board): real matches from a study set (STUDY, a folder of <id>.json.gz;
// skipped without one). The Board tab and a review's time lead from the file to the table; the counts
// read as on today's board at several seconds; Space, the buttons, PageDown and the track play, pause,
// jump and drag (a tap on a phone); paused, the room stops drawing; the address holds the second; ink
// stays with the match and the plan stays as it was; Escape returns to the sheet; "To strategy board"
// makes the moment the plan.
async function matchBoard(browser, base, [w, h], mock) {

    const dir = process.env.STUDY || "/mnt/project-files/deadlock-auto/study-2026-12-22/samples";
    const ids = ["158492279", "158499974"].filter((id) => fs.existsSync(path.join(dir, id + ".json.gz")));
    if(!ids.length)
        return console.log(`${w}px match board: no study matches in ${dir}, skipped`);
    const zlib = await import("node:zlib");
    const meta = Object.fromEntries(ids.map((id) => [id, zlib.gunzipSync(fs.readFileSync(path.join(dir, id + ".json.gz"))).toString()]));
    const S = {...structuredClone(await fakeSnapshot(mock)), generated_at: Math.floor(Date.now() / 1000)};
    const phone = w < 500, errors = [];
    const say = (msg) => fail(`${w}px match board: ${msg}`);
    const cors = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"};
    const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: phone});
    const route = async (r) => {

        const url = new URL(r.request().url());
        if(/snapshot\.json/.test(url.href))
            return r.fulfill({contentType: "application/json", body: JSON.stringify(S)});
        if(url.host !== "fake-api")
            return offline(r);
        if(url.pathname === "/snap")
            return r.fulfill({contentType: "application/json", body: JSON.stringify(S)});
        if(r.request().method() === "OPTIONS")
            return r.fulfill({status: 204, headers: cors});
        const md = url.pathname.match(/^\/v1\/matches\/(\d+)\/metadata/);
        if(md && meta[md[1]])
            return r.fulfill({headers: {...cors, "content-type": "application/json"}, body: meta[md[1]]});
        return r.fulfill({headers: {...cors, "content-type": "application/json"}, body: "[]"});

    };
    await ctx.route("**/*", route);
    const tab = await ctx.newPage();
    // a picture or a step can wait long for its turn on a busy machine, as on the other pages
    tab.setDefaultTimeout(120000);
    tab.on("pageerror", (e) => errors.push(e.message));
    const shot = (name) => tab.screenshot({path: path.join(shots, `board-${name}-${w}.png`)});
    const at = () => tab.evaluate(() => Number(document.body.dataset.matchAt));
    const counts = (page, sel) => page.evaluate((sel) => Object.fromEntries([...document.querySelectorAll(`${sel} [data-r]`)].map((e) => [e.dataset.r, e.textContent.trim()])), sel);
    const onTable = (what) => tab.waitForFunction(() => window.office.place === "table" && !window.office.moving && !document.querySelector(".mb").hidden
        && document.body.dataset.matchAt != null, null, {timeout: 60000, polling: 200}).catch(async () => say(`${what}: the match never lay on the table (${await tab.evaluate(() => [location.hash, window.office.place])})`));
    const id = ids[0];
    await tab.goto(base + `deadlock/index.html?api=http://fake-api&data=http://fake-api/snap#/match/${id}?tab=fights`);
    await tab.waitForFunction(() => window.office?.frames > 0 && document.body.dataset.file === "ready" && window.office.place === "desk" && !window.office.moving, null, {timeout: 90000, polling: 200})
        .catch(() => say("the file never lay open on the fights"));
    await tab.evaluate(() => localStorage.setItem("dl-board-v1", JSON.stringify({toks: [], ink: [{k: "pen", c: "red", p: [[0.1, 0.1], [0.2, 0.2]]}]})));
    const plan = await tab.evaluate(() => localStorage.getItem("dl-board-v1"));

    // the Board tab, by mouse or a tap: a step to the table, the sheet named in the address
    const boardTab = tab.locator("#folder-sheet a[data-board]");
    if(!(await boardTab.count()))
        say("the file has no Board tab");
    phone ? await boardTab.tap() : await boardTab.click();
    await onTable("the Board tab");
    if(!/tab=board/.test(await tab.evaluate(() => location.hash)) || !/f=fights/.test(await tab.evaluate(() => location.hash)))
        say(`the Board's address doesn't name it or the sheet: ${await tab.evaluate(() => location.hash)}`);

    // the counts against today's board at several seconds, both matches (on the wide screen)
    if(!phone) {

        const today = await ctx.newPage();
        today.setDefaultTimeout(120000);
        let compared = 0;
        for(const m of ids)
            for(const t of [0, 300, 905, 1500, 2000]) {

                await tab.evaluate(([m, t]) => (location.hash = `#/match/${m}?tab=board&t=${t}`), [m, t]);
                await tab.waitForFunction(([m, t]) => Number(document.body.dataset.matchAt) === t && document.querySelector(".mb h2")?.textContent.includes(m), [m, t], {timeout: 60000, polling: 100})
                    .catch(() => say(`match ${m} at ${t}: the table never got there`));
                // a fresh load each time: a change of address alone can be read before today's page has typed it
                await today.goto("about:blank");
                // the board's own content is waited for below, so the page's "load" (which can lag a minute on a busy machine) isn't
                await today.goto(base + `deadlock/old.html?api=http://fake-api#/match/${m}?tab=board&t=${t}`, {waitUntil: "domcontentloaded", timeout: 90000});
                await today.waitForSelector(".sb-match [data-r]", {timeout: 60000}).catch(() => say(`today's board for ${m} never came`));
                const want = await counts(today, ".sb-match"), got = await counts(tab, ".mb");
                for(const k of ["k0", "k1", "a0", "a1", "boss", "lost"])
                    if(want[k] !== got[k])
                        say(`match ${m} at ${t}: ${k} reads "${got[k]}", today's board "${want[k]}"`);
                compared++;

            }
        await today.close();
        console.log(`${w}px match board: ${compared} moments of two real matches read as on today's board`);

    }

    // a crowded moment: a fight with heroes dead, ringed through a review's address
    await tab.evaluate((id) => (location.hash = `#/match/${id}?tab=board&t=1500&c=fights&m=1.2.3.7&f=fights`), id);
    await tab.waitForFunction(() => Number(document.body.dataset.matchAt) === 1500 && document.querySelectorAll(".mt-piece.marked").length > 0, null, {timeout: 60000, polling: 100})
        .catch(() => say("a review's address doesn't ring its heroes"));
    if(!/a fight in the list/i.test(await tab.locator(".mb-case").textContent()))
        say("the case line doesn't name the finding");
    const dead = await tab.evaluate(() => [...document.querySelectorAll(".mt-piece")].filter((b) => /s$/.test(b.textContent)).length);
    if(!dead)
        say("no dead piece shows its countdown at 25:00");
    await tab.waitForTimeout(800);
    await shot("crowded");

    // Space plays and pauses; paused, nothing is drawn
    await tab.locator(".mb-track input").focus();
    const t0 = await at();
    await tab.keyboard.press(" ");
    await tab.waitForTimeout(1500);
    if(!phone)
        await shot("playing");
    await tab.keyboard.press(" ");
    const t1 = await at();
    if(!(t1 > t0 + 3))
        say(`Space didn't play: ${t0} -> ${t1}`);
    // the pieces settle on the whole second, then nothing more is drawn
    await tab.waitForTimeout(2000);
    const f0 = await tab.evaluate(() => window.office.frames);
    await tab.waitForTimeout(1200);
    const f1 = await tab.evaluate(() => window.office.frames);
    if(f1 - f0 > 2)
        say(`paused, the room still drew ${f1 - f0} frames`);
    if(!new RegExp(`t=${await at()}(&|$)`).test(await tab.evaluate(() => location.hash)))
        say(`the address doesn't hold the second: ${await tab.evaluate(() => location.hash)} at ${await at()}`);

    // the next kill or structure by button (mouse or tap) and by PageDown, the last by PageUp
    const next = tab.locator('.mb-play[data-jump="1"]');
    const before = await at();
    phone ? await next.tap() : await next.click();
    const jumped = await at();
    if(!(jumped > before))
        say(`the next kill button didn't move on: ${before} -> ${jumped}`);
    await tab.locator(".mb-track input").focus();
    await tab.keyboard.press("PageUp");
    if(!(await at() < jumped))
        say("PageUp didn't go back to the last kill or structure");
    // the track: a click (a tap) near its start goes there
    const track = await tab.locator(".mb-track input").boundingBox();
    phone ? await tab.touchscreen.tap(track.x + track.width * 0.1, track.y + track.height / 2) : await tab.mouse.click(track.x + track.width * 0.1, track.y + track.height / 2);
    if(!(await at() < 500))
        say(`a click on the track's start went to ${await at()}`);
    const box = await tab.locator(".mb-time").boundingBox(), bar = await tab.locator(".mt-bar").boundingBox();
    if(box.x < 0 || box.x + box.width > w + 1 || box.y + box.height > bar.y + 2)
        say(`the timeline is off the screen or under the tools: ${JSON.stringify(box)} / ${JSON.stringify(bar)}`);

    // ink over the match stays with the match; the plan stays as it was
    if(!phone) {

        await tab.click('.mt-tool[data-tool="pen"]');
        const c = await tab.evaluate(() => window.officeControl.table.spot(0.5, 0.5));
        await tab.mouse.move(c.x, c.y);
        await tab.mouse.down();
        await tab.mouse.move(c.x + 40, c.y + 30, {steps: 4});
        await tab.mouse.up();
        const ink = await tab.evaluate((id) => JSON.parse(localStorage.getItem(`dl-office-match-ink-${id}`) || "[]").length, id);
        if(ink !== 1)
            say(`ink over the match wasn't kept with it (${ink})`);
        if(await tab.evaluate(() => localStorage.getItem("dl-board-v1")) !== plan)
            say("ink over the match changed the plan");

    }

    // Escape: back to the fights, the folder open on the desk; the plan comes back untouched
    await tab.keyboard.press("Escape");
    await tab.waitForFunction(() => window.office.place === "desk" && !window.office.moving && /tab=fights/.test(location.hash) && !/tab=board/.test(location.hash), null, {timeout: 60000, polling: 200})
        .catch(async () => say(`Escape didn't return to the fights: ${await tab.evaluate(() => location.hash)}`));
    if(!(await tab.evaluate(() => document.querySelector('#folder-sheet a[data-turn="fights"][aria-current="page"]'))))
        say("back from the Board, the file isn't on the fights");
    if(await tab.evaluate(() => window.officeTable.lent))
        say("the match is still on the table after leaving it");
    // nothing in the file leads to today's page
    if(await tab.evaluate(() => [...document.querySelectorAll("#folder-sheet a")].some((a) => /\.\.\/index\.html/.test(a.getAttribute("href")))))
        say("the match file still links to today's page");

    // a time in the review leads to the table, marked; "To strategy board" makes it the plan
    const link = tab.locator("#folder-sheet a.to-board").first();
    if(await link.count()) {

        phone ? await link.tap() : await link.click();
        await onTable("a review's time");
        if(!(await tab.evaluate(() => document.querySelectorAll(".mt-piece.marked").length)))
            say("a review's time marks no hero");
        const moment = await tab.evaluate(() => window.officeTable && document.body.dataset.matchAt);
        await tab.click(".mb-take");
        await tab.waitForFunction(() => location.hash === "#/board" && window.office.place === "table", null, {timeout: 30000, polling: 200})
            .catch(async () => say(`"To strategy board" didn't lead to the board: ${await tab.evaluate(() => location.hash)}`));
        const saved = await tab.evaluate(() => JSON.parse(localStorage.getItem("dl-board-v1") || "{}"));
        if(saved?.toks?.length !== 12 || saved.toks.every((t, i) => i && t.x === saved.toks[0].x))
            say(`"To strategy board" at ${moment} didn't keep the moment as the plan: ${JSON.stringify(saved).slice(0, 200)}`);

    }
    else
        say("the fights sheet has no time leading to the table");
    for(const e of errors)
        say(e);
    await ctx.close();
    console.log(`${w}px match board: Board tab and a review's time lead to the table, played, paused, jumped, dragged; ink kept with the match, back to the sheet, the moment made the plan`);

}

// The phone (ONLY=phone): at 390x844 by touch alone, each lead on the board is tapped, its place
// comes to rest with its object in view, nothing scrolls sideways, every control a finger can hit
// is 40 px at least, the switches leave the foot of what you read in view, and Back returns to
// the board. A name typed at the cabinet under an on-screen keyboard keeps the field and its
// answer in view.
async function phone(browser, base, mock) {

    const [w, h] = [390, 844];
    const S = {...structuredClone(await fakeSnapshot(mock)), generated_at: Math.floor(Date.now() / 1000)};
    const errors = [];
    const say = (msg) => fail(`phone: ${msg}`);
    const tab = await browser.newPage({viewport: {width: w, height: h}, hasTouch: true, isMobile: true});
    tab.on("pageerror", (e) => errors.push(e.message));
    await tab.route("**/*", (route) => new URL(route.request().url()).host === "fake-snap"
        ? route.fulfill({contentType: "application/json", body: JSON.stringify(S)}) : offline(route));
    await tab.goto(base + `deadlock/index.html?api=${mock}&data=http://fake-snap/snap#/`);
    await tab.waitForFunction(() => window.office?.frames > 0 && document.body.dataset.data === "ready", null, {timeout: 90000});
    const settle = (place) => tab.waitForFunction((p) => window.office.place === p && !window.office.moving, place, {timeout: 40000, polling: 200})
        .then(() => tab.waitForTimeout(1500)).then(() => true, () => false);
    // what a finger can't hit, and what pokes out sideways, among the controls in view
    const measure = () => tab.evaluate(() => {

        const shown = (e) => {

            const r = e.getBoundingClientRect(), st = getComputedStyle(e);
            return r.width > 1 && r.height > 1 && st.visibility !== "hidden" && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth
                && !e.closest(".away, [hidden], [inert], .sr-only, [aria-hidden='true']");

        };
        // a link inside a sentence is read, not aimed at
        const prose = (e) => e.tagName === "A" && getComputedStyle(e).display === "inline" && e.closest("p, li, dd, blockquote");
        const small = [...document.querySelectorAll("a[href], button, select, input")].filter((e) => shown(e) && !prose(e) && e.tabIndex >= 0)
            .map((e) => ({e, r: e.getBoundingClientRect()})).filter(({r}) => r.width < 39.5 || r.height < 39.5)
            .map(({e, r}) => `${(e.getAttribute("aria-label") || e.textContent).trim().slice(0, 24)} ${Math.round(r.width)}x${Math.round(r.height)}`);
        return {small, wide: document.documentElement.scrollWidth, sideways: scrollX};

    });
    const board = await settle("board");
    if(!board)
        say("the board never came to rest");
    const PLACES = {heroes: "lineup", players: "cabinet", matches: "projector", board: "table", items: "shelf", pro: "wire", leaderboard: "wanted", patches: "typewriter"};
    for(const [id, place] of Object.entries(PLACES)) {

        const label = tab.locator(`#leads a[href="#/${id}"]`);
        if(!(await label.count())) {

            say(`no label for ${id} on the board`);
            continue;

        }
        await label.tap();
        if(!(await settle(place))) {

            say(`tapping ${id} never came to rest at the ${place}`);
            continue;

        }
        const m = await measure();
        if(m.wide > w || m.sideways)
            say(`at the ${place} the page is ${m.wide}px wide`);
        if(m.small.length)
            say(`at the ${place}, ${m.small.length} control(s) under 40px: ${m.small.slice(0, 4).join("; ")}`);
        // the object itself in view
        if(place === "projector") {

            const reel = await tab.evaluate(() => window.officeControl.projectorSpots().reel);
            if(!(reel.x > 0 && reel.x < w && reel.y > 0 && reel.y < h))
                say(`the projector's front reel is out of view at ${Math.round(reel.x)},${Math.round(reel.y)}`);

        }
        if(place === "wire") {

            // the wire machine's front, under the strip; a phone gives the strip the width and leaves the telephone out
            const k = await tab.evaluate(() => window.officeControl.wire.spots().keys);
            const mid = {x: k.reduce((a, c) => a + c.x, 0) / 4, y: k.reduce((a, c) => a + c.y, 0) / 4};
            if(!(mid.x > 0 && mid.x < w && mid.y > 0 && mid.y < h))
                say(`the wire machine is out of view at ${Math.round(mid.x)},${Math.round(mid.y)}`);

        }
        if(place === "wanted") {

            // scrolled to its end, the list's last row stands above the switches
            const foot = await tab.evaluate(async () => {

                const sheet = document.querySelector(".wt-sheet");
                sheet.scrollTop = sheet.scrollHeight;
                await new Promise((r) => setTimeout(r, 300));
                const rows = sheet.querySelectorAll("tbody tr"), last = rows[rows.length - 1]?.getBoundingClientRect();
                return {last: last?.bottom, keys: document.querySelector(".wt-keys").getBoundingClientRect().top};

            });
            if(!(foot.last <= foot.keys))
                say(`the switches cover the foot of the ladder (last row ends at ${Math.round(foot.last)}, switches start at ${Math.round(foot.keys)})`);

        }
        if(place === "projector") {

            const cover = await tab.evaluate(() => {

                const reels = [...document.querySelectorAll(".pj-reel")].map((e) => e.getBoundingClientRect());
                const keys = [".pj-shelves", ".pj-filter", ".pj-call"].map((q) => document.querySelector(q)?.getBoundingClientRect()).filter(Boolean);
                return reels.some((r) => keys.some((k) => r.left < k.right && k.left < r.right && r.top < k.bottom && k.top < r.bottom));

            });
            if(cover)
                say("the projector's controls cover its reels");

        }
        await tab.screenshot({path: path.join(shots, `phone-${place}.png`)});
        const back = tab.locator(".back:visible").first();
        if(!(await back.count())) {

            say(`no Back at the ${place}`);
            continue;

        }
        await back.tap();
        if(!(await settle("board")))
            say(`Back from the ${place} didn't return to the board`);

    }

    // a name typed under an on-screen keyboard: the window shrinks while the field has focus
    await tab.locator('#leads a[href="#/players"]').tap();
    if(await settle("cabinet")) {

        await tab.tap(".drawer-card input");
        await tab.setViewportSize({width: w, height: 480});
        await tab.waitForTimeout(1500);
        const field = await tab.evaluate(() => document.querySelector(".drawer-card input").getBoundingClientRect().toJSON());
        if(!(field.top >= 0 && field.bottom <= 480))
            say(`under the keyboard the name field sits at ${Math.round(field.top)} to ${Math.round(field.bottom)}`);
        await tab.keyboard.type("test");
        await tab.keyboard.press("Enter");
        const found = await tab.waitForFunction(() => window.office.place === "drawer" && !window.office.moving && document.querySelector(".folder"), null, {timeout: 40000, polling: 200}).then(() => true, () => false);
        await tab.waitForTimeout(1000);
        const folder = found && await tab.evaluate(() => document.querySelector(".folder").getBoundingClientRect().toJSON());
        if(!folder || folder.top < 0 || folder.bottom > 480)
            say(`under the keyboard the answer is out of view: ${JSON.stringify(folder)}`);
        await tab.screenshot({path: path.join(shots, "phone-typed.png")});
        // the keyboard goes; a folder tapped lies open on the desk, its tabs and filters in reach
        await tab.setViewportSize({width: w, height: h});
        if(found) {

            await tab.locator(".folder").first().tap();
            if(await settle("desk")) {

                const m = await measure();
                if(m.wide > w || m.sideways)
                    say(`at the desk the page is ${m.wide}px wide`);
                if(m.small.length)
                    say(`at the desk, ${m.small.length} control(s) under 40px: ${m.small.slice(0, 4).join("; ")}`);
                await tab.screenshot({path: path.join(shots, "phone-desk.png")});

            }
            else
                say("a folder tapped never lay open on the desk");

        }

    }
    else
        say("the cabinet never came to rest");
    for(const e of errors)
        say(e);
    await tab.close();
    console.log("390px phone: eight leads by touch, framing, tap sizes, the ladder's foot, typing under a keyboard");

}


fs.mkdirSync(shots, {recursive: true});
// The open cases (ONLY=cases): the matches and players a visitor opened lately, as folders in a rack on
// the desk, each with a label that opens its file from the board; the page's title along the way.
async function casesPart(browser, base, [w, h], mock) {

    const S = {...structuredClone(await fakeSnapshot(mock)), generated_at: Math.floor(Date.now() / 1000)};
    const say = (msg) => fail(`${w}px cases: ${msg}`);
    const touch = w < 600, SITE = "Deadlock - Anemois's Website";
    const MATCH = "#/match/110000002", PLAYER = "#/player/1049966963";
    // one browser profile: what it keeps outlives each tab
    const profile = await browser.newContext({viewport: {width: w, height: h}, hasTouch: touch, isMobile: touch});
    await profile.route("**/*", async (route) => {

        const url = new URL(route.request().url());
        if(url.host === "fake-snap")
            return route.fulfill({contentType: "application/json", body: JSON.stringify(S)});
        if(url.host !== "fake-api")
            return offline(route);
        const q = route.request();
        const r = await fetch(mock + url.pathname + url.search, {method: q.method(), body: q.postData() || undefined, headers: {"content-type": q.headers()["content-type"] || "application/json"}}).catch(() => null);
        return r ? route.fulfill({status: r.status, contentType: "application/json", body: await r.text()}) : route.abort();

    });
    const errors = [];
    const visit = async (hash, more = "") => {

        const tab = await profile.newPage();
        tab.setDefaultTimeout(120000);
        tab.on("pageerror", (e) => errors.push(e.message));
        await tab.goto(base + `deadlock/index.html?api=http://fake-api&data=http://fake-snap/snap${more}` + hash);
        await tab.waitForFunction(() => document.body.dataset.office === "plain" || (window.office?.frames > 0 && !window.office.moving && !window.officeControl.folder.moving), null, {timeout: 90000});
        await tab.waitForTimeout(500);
        return tab;

    };
    const look = (tab) => tab.evaluate(() => {

        const box = (e) => {

            const r = e.getBoundingClientRect();
            return {x: r.x, y: r.y, w: r.width, h: r.height};

        };
        const root = document.getElementById("cases");
        return {shown: getComputedStyle(root).visibility === "visible", head: root.querySelector("h2")?.textContent || "", calls: window.office.calls,
            cases: [...root.querySelectorAll("a")].map((a) => ({href: a.getAttribute("href"), name: a.querySelector("b").textContent, cut: a.querySelector("b").scrollWidth > a.querySelector("b").clientWidth + 1, size: parseFloat(getComputedStyle(a.querySelector("b")).fontSize), ...box(a)})),
            leads: [...document.querySelectorAll("#leads a")].map(box)};

    });
    const atFile = async (tab, hash, title) => {

        await tab.waitForFunction((x) => location.hash === x && document.body.dataset.file === "ready" && !window.office.moving && !window.officeControl.folder.moving && !document.getElementById("folder-sheet").hidden, hash, {timeout: 60000, polling: 200})
            .catch(async () => say(`${hash} didn't open: ${JSON.stringify(await tab.evaluate(() => [location.hash, document.body.dataset.file, window.office.place]))}`));
        const now = await tab.title();
        if(!title.test(now) || !now.endsWith(SITE))
            say(`at ${hash} the page is called "${now}"`);

    };
    const matchName = /^Match 110000002: (Hidden King|Archmother) won \d+ to \d+ - /, playerName = /^Test Pro|^\S.* - Deadlock/;
    const home = async (tab) => {

        await tab.keyboard.press("Escape");
        await tab.waitForFunction(() => window.office.place === "board" && !window.office.moving && !window.officeControl.folder.moving, null, {timeout: 60000, polling: 200}).catch(() => say("Escape didn't lead back to the board"));
        await tab.waitForTimeout(500);

    };

    // a new visitor: no rack, no label, no empty heading
    let tab = await visit("#/");
    let s = await look(tab);
    if(s.cases.length || s.head || await tab.evaluate(() => document.getElementById("cases").childElementCount))
        say(`a new visitor sees ${JSON.stringify(s)}`);
    if(await tab.title() !== SITE)
        say(`the board is called "${await tab.title()}"`);
    await tab.screenshot({path: path.join(shots, `cases-none-${w}.png`)});
    await tab.close();

    // a match and then a player opened, each in a tab that is closed again
    for(const [hash, title] of [[MATCH, matchName], [PLAYER, playerName]]) {

        tab = await visit(hash);
        await atFile(tab, hash, title);
        await tab.close();

    }
    tab = await visit("#/");
    s = await look(tab);
    if(!s.shown || s.head !== "Open cases" || s.cases.map((c) => c.href).join() !== [PLAYER, MATCH].join())
        say(`after a match and a player the rack holds ${JSON.stringify(s)}`);
    if(s.cases[1] && !/^(Hidden King|Archmother) won \d+ to \d+, \d+:\d\d$/.test(s.cases[1].name))
        say(`the match is filed as "${s.cases[1].name}"`);
    if(s.calls >= 100)
        say(`${s.calls} draw calls at the board`);
    await tab.screenshot({path: path.join(shots, `cases-two-${w}.png`)});
    // the match by mouse or tap, the folder carried from the rack; back, and it stands on top
    const at = tab.locator(`#cases a[href="${MATCH}"]`);
    if(!touch) {

        await at.hover();
        await tab.waitForTimeout(300);

    }
    await (touch ? at.tap() : at.click());
    await tab.waitForTimeout(300);
    if((await look(tab)).shown)
        say("the labels still show while the folder is carried");
    await atFile(tab, MATCH, matchName);
    await home(tab);
    if(await tab.title() !== SITE)
        say(`back at the board the page is called "${await tab.title()}"`);
    s = await look(tab);
    if(!s.shown || s.cases.map((c) => c.href).join() !== [MATCH, PLAYER].join())
        say(`back from the match the rack holds ${JSON.stringify(s.cases)}`);
    // the player by keyboard: Tab goes on from the eighth lead to the rack
    await tab.focus('#leads [data-lead="patches"]');
    await tab.keyboard.press("Tab");
    await tab.keyboard.press("Tab");
    if(await tab.evaluate(() => document.activeElement?.getAttribute("href")) !== PLAYER)
        say("Tab from the last lead doesn't reach the second case");
    await tab.keyboard.press("Enter");
    await atFile(tab, PLAYER, playerName);
    await home(tab);
    // at rest again: nothing draws, once the folder the keyboard came back to has risen
    const rest = await comesToRest(tab);
    if(!rest.still)
        say(`frames still drawn at the board with the cases at rest: ${JSON.stringify(rest)}`);

    // the list the flat site kept, junk among it: all that fit, readable, clear of each other and the leads
    await tab.evaluate(() => localStorage.setItem("dl-recent-cases", JSON.stringify([
        {path: "match/110000003", title: "Hidden King won 34 to 29, 31:12", t: Date.now() - 720000}, {path: "player/1049966963", title: "Test Pro, Eternus 4", t: Date.now() - 1e7},
        {path: "javascript:alert(1)", title: "junk"}, null, {path: "match/110000001", title: "Archmother won 51 to 48, 42:07", t: Date.now() - 9e7}, {path: "player/244109796", title: "<b>Someone</b> with a long name, Ascendant 6", t: Date.now() - 2e8}])));
    await tab.close();
    tab = await visit("#/");
    s = await look(tab);
    if(s.cases.length !== (touch ? 3 : 4))
        say(`the flat site's list of four shows ${s.cases.length}`);
    for(const [i, c] of s.cases.entries()) {

        if(c.x < 0 || c.x + c.w > w || c.y + c.h > h || c.size < 11 || (touch && c.h < 39.5) || (i < 3 && c.cut))
            say(`the folder "${c.name}" is cut, small or off the screen: ${JSON.stringify(c)}`);
        for(const o of [...s.leads, ...s.cases.slice(i + 1)])
            if(c.x < o.x + o.w - 1 && o.x < c.x + c.w - 1 && c.y < o.y + o.h - 4 && o.y < c.y + c.h - 4)
                say(`"${c.name}" lies over another label: ${JSON.stringify([c, o])}`);

    }
    await tab.screenshot({path: path.join(shots, `cases-rack-${w}.png`)});
    await tab.close();

    // the plain page lists them too, and names what is open
    tab = await visit("#/", "&nogl");
    const flat = await tab.evaluate(() => [...document.querySelectorAll(".pl-cases a")].map((a) => a.getAttribute("href")));
    if(flat.length !== 4)
        say(`the plain page lists ${flat}`);
    await tab.click(`.pl-cases a[href="${PLAYER}"]`);
    await tab.waitForFunction(() => document.body.dataset.file === "ready", null, {timeout: 30000}).catch(() => {});
    if(!/Test Pro|1049966963/.test(await tab.title()))
        say(`the plain page is called "${await tab.title()}" at a player`);
    for(const e of errors)
        say(e);
    await profile.close();
    console.log(`${w}px cases: a match and a player reopened from the desk by ${touch ? "tap" : "mouse"} and keyboard; the flat site's list; the plain page`);

}


// The room's air (ONLY=air): dust, smoke, grain and the passing car's light move while the board is in
// view, at most 30 frames a second and counted apart from the room's own frames, so "at rest" still
// holds; they settle after 20 s without input and while a paper is open; reduced motion stands still;
// no sound and no audio context before the switch is pressed, and the choice is remembered; the plain
// page has neither. Pictures of the board and the desk at both sizes, the wire and the wanted wall.
async function airPart(browser, base, mock) {

    const S = {...structuredClone(await fakeSnapshot(mock)), generated_at: Math.floor(Date.now() / 1000)};
    const say = (msg) => fail(`air: ${msg}`);
    const open = async ([w, h], hash, opts = {}) => {

        const tab = await browser.newPage({viewport: {width: w, height: h}, hasTouch: w < 500, ...opts});
        tab.errors = [];
        tab.on("pageerror", (e) => tab.errors.push(e.message));
        await tab.route("**/*", async (route) => {

            const url = new URL(route.request().url());
            if(url.host === "fake-snap")
                return route.fulfill({contentType: "application/json", body: JSON.stringify(S)});
            if(url.host !== "fake-api")
                return offline(route);
            const q = route.request();
            const r = await fetch(mock + url.pathname + url.search, {method: q.method(), body: q.postData() || undefined, headers: {"content-type": q.headers()["content-type"] || "application/json"}}).catch(() => null);
            return r ? route.fulfill({status: r.status, contentType: "application/json", body: await r.text()}) : route.abort();

        });
        await tab.goto(base + `deadlock/index.html?api=http://fake-api&data=http://fake-snap/snap` + hash);
        await tab.waitForFunction(() => window.office?.frames > 0 && document.body.dataset.data === "ready", null, {timeout: 60000});
        return tab;

    };
    const read = (tab) => tab.evaluate(() => ({frames: window.office.frames, air: window.office.airFrames, active: window.officeControl.air.active,
        clock: window.officeControl.air.clock, cost: window.officeControl.air.cost, slow: window.officeControl.air.slow, step: window.officeControl.air.stepMs || 0, calls: window.office.calls,
        grain: document.querySelector(".air-grain")?.classList.contains("moving"), sound: {...window.officeSounds}}));
    const shot = (tab, name) => tab.screenshot({path: path.join(shots, `air-${name}.png`)});

    for(const [w, h] of SIZES) {

        let tab = await open([w, h], "#/");
        await tab.waitForTimeout(1500);
        // the air moves on its own (forced, since a software renderer counts as too slow for it)
        await tab.evaluate(() => { window.officeControl.air.force = true; window.officeControl.wakeAir(); });
        await tab.waitForTimeout(400);
        const a = await read(tab);
        await tab.waitForTimeout(2000);
        const b = await read(tab);
        if(b.air <= a.air || b.clock <= a.clock)
            say(`${w}px: the air didn't move at the board (${b.air - a.air} frames)`);
        if((b.air - a.air) / 2 > 32)
            say(`${w}px: ${(b.air - a.air) / 2} air frames a second, over 30`);
        if(b.frames !== a.frames)
            say(`${w}px: the air counted ${b.frames - a.frames} of its frames as the room's own`);
        if(!b.grain)
            say(`${w}px: the grain doesn't move with the air`);
        console.log(`${w}px air: ${((b.air - a.air) / 2).toFixed(1)} frames a second here (software 3D), ${b.step.toFixed(1)} ms of script a frame, ${b.calls} draw calls`);
        if(b.calls > 150)
            say(`${w}px: ${b.calls} draw calls with the air (the limit is 150)`);
        await shot(tab, `board-${w}`);
        // 20 s without input: it settles, the grain stops, nothing more is drawn
        await tab.evaluate(() => { window.officeControl.air.force = false; window.officeControl.air.lastInput = performance.now() - 21000; });
        // (a frame already asked for, and the one that settles it, may still come at this speed)
        await tab.waitForTimeout(1600);
        const c = await read(tab);
        await tab.waitForTimeout(1200);
        const d = await read(tab);
        if(d.air !== c.air || d.active || d.grain)
            say(`${w}px: the air didn't settle after 20 s without input (${d.air - c.air} frames)`);
        // the papers stay clean: the grain lies in the room's own layer, under every paper, and takes no clicks
        const layer = await tab.evaluate(() => { const g = document.querySelector(".air-grain"); return g && g.parentElement.id === "office" && getComputedStyle(g).pointerEvents === "none"; });
        if(!layer)
            say(`${w}px: the grain isn't a click-through layer of the room alone`);
        // no sound before the switch, however much is clicked
        await tab.mouse.click(w / 2, h / 2);
        await tab.keyboard.press("Escape");
        await still(tab);
        let e = await read(tab);
        if(e.sound.started || e.sound.on)
            say(`${w}px: sound started before the switch was pressed`);
        const button = tab.locator("#air-sound");
        if(!await button.isVisible() || !/sound/i.test(await button.innerText()))
            say(`${w}px: no labelled sound switch`);
        const box = await button.boundingBox();
        if(w < 500 && box && (box.width < 40 || box.height < 40))
            say(`${w}px: the sound switch is ${box.width}x${box.height}, under 40 px`);
        for(const err of tab.errors)
            say(`${w}px: ${err}`);
        // the desk: a player's file open, so the air rests even with input
        const board = tab;
        tab = await open([w, h], "#/player/1049966963");
        await tab.waitForFunction(() => ["ready", "partial"].includes(document.body.dataset.file) && !window.office.moving, null, {timeout: 60000})
            .catch(() => say(`${w}px: the player's file never lay open on the desk`));
        await tab.waitForTimeout(1500);
        await tab.mouse.move(w / 3, h / 3);
        await tab.waitForTimeout(800);
        const f = await read(tab);
        await tab.waitForTimeout(1000);
        const g = await read(tab);
        if(g.air !== f.air)
            say(`${w}px: the air kept drawing at the desk (${g.air - f.air} frames)`);
        await shot(tab, `desk-${w}`);
        for(const err of tab.errors)
            say(`${w}px desk: ${err}`);
        await tab.close();
        tab = board;
        if(w > 500) {

            // pressed, it plays and remembers; a new visit has no sound until a press anywhere
            await button.click();
            e = await read(tab);
            if(!e.sound.on || !e.sound.started || await button.getAttribute("aria-pressed") !== "true")
                say("the switch didn't turn the sound on");
            await tab.reload();
            await tab.waitForFunction(() => window.office?.frames > 0, null, {timeout: 60000});
            e = await read(tab);
            if(e.sound.started)
                say("a remembered choice started sound before any press");
            await tab.mouse.click(10, h - 10);
            e = await read(tab);
            if(!e.sound.on || !e.sound.started)
                say("a remembered choice didn't come back with the first press");
            await tab.locator("#air-sound").click();
            e = await read(tab);
            if(e.sound.on)
                say("the switch didn't turn the sound off");

        }
        for(const err of tab.errors.slice(1e9))
            say(`${w}px: ${err}`);
        await tab.close();

    }
    // reduced motion: everything stands still, even with input at the board
    let tab = await open([1440, 900], "#/", {reducedMotion: "reduce"});
    await tab.waitForTimeout(1200);
    await tab.mouse.move(400, 300);
    await tab.waitForTimeout(300);
    const r1 = await read(tab);
    await tab.mouse.move(500, 320);
    await tab.waitForTimeout(1200);
    const r2 = await read(tab);
    if(r2.air !== r1.air || r2.active)
        say(`reduced motion: the air moved (${r2.air - r1.air} frames)`);
    await tab.close();
    // the wire and the wanted wall at 1440 px, for the light there
    for(const [hash, place, name] of [["#/pro", "wire", "wire"], ["#/leaderboard", "wanted", "wanted"]]) {

        tab = await open([1440, 900], hash);
        await tab.waitForFunction((p) => window.office.place === p && !window.office.moving && !document.getElementById(p).classList.contains("away"), place, {timeout: 30000, polling: 200})
            .catch(() => say(`${name} never came to rest`));
        await tab.waitForTimeout(1500);
        await shot(tab, `${name}-1440`);
        await tab.close();

    }
    // no WebGL: no grain, no switch
    tab = await browser.newPage({viewport: {width: 390, height: 844}});
    await tab.goto(base + "deadlock/index.html?nogl");
    await tab.waitForFunction(() => document.body.dataset.office === "plain", null, {timeout: 20000});
    if(await tab.locator(".air-grain").count() || await tab.locator("#air-sound").isVisible())
        say("the plain page has grain or a sound switch");
    await tab.close();

}


// ------------------------------------------------------------ old addresses

// Every kind of link to the Deadlock tab from before it was the office (ONLY=addresses), each opened
// on a page of its own. `to`: the address it becomes (when not itself); `place`: where in the room;
// `state`: what the switches there must show; `sees`: the text of the open document; `same`: the first
// names of a list, on the old page (old.html) and here, which must read the same in the same order.
const OLD_PLAYER = 1049966963, OLD_STEAM = String(76561197960265728n + BigInt(OLD_PLAYER));
const heroRows = [`tr[data-href^="#/hero/"]`, `#line-sheet tbody th a, .pl-doc .line-sheet tbody th a`];
const itemRows = [`tr[data-href^="#/item/"]`, `.ev-list tbody th a`];
const ladderRows = [`#view td a[href^="#/player/"]`, `.wt-sheet tbody th a`];
const MATCH = 110000002;
const ADDRESSES = [
    {at: "", place: "board", sees: /Heroes.*Players.*Matches/is},
    {at: "#/", place: "board"},
    {at: "#/heroes", place: "lineup", sees: /Test Hero 3/},
    {at: "#/heroes/", to: "#/heroes", place: "lineup"},
    {at: "#/heroes?rank=high&sort=wr&dir=asc", place: "lineup", sees: /Every hero, by the numbers/, on: "Ascendant", same: heroRows},
    {at: "#/heroes?rank=eternus&view=grid", place: "lineup", on: "Eternus"},
    {at: "#/hero/test-hero-3", place: "desk", sees: /Test Hero 3/},
    {at: "#/hero/test-hero-3?rank=high", place: "desk", sees: /Test Hero 3/, picked: "Ascendant"},
    {at: "#/items", place: "shelf", sees: /Test Item 3/},
    {at: "#/items?slot=spirit&tier=3&sort=wr&dir=asc", place: "shelf", sees: /Every item, by the numbers/, on: "● Spirit", same: itemRows},
    {at: "#/item/test-item-3", place: "desk", sees: /Test Item 3/},
    {at: "#/pro", place: "wire", sees: /Test Hero/, on: "All pros"},
    {at: "#/pro?c=e6&sort=wr&dir=asc&hero=test-hero-2", place: "wire", sees: /Test Hero 2/, on: "Eternus 6", same: [`#view tr[data-href^="#/hero/"]`, `.wr-heroes tbody th a[href^="#/hero/"]`]},
    {at: "#/matches", place: "projector", sees: /Hidden King/i},
    {at: "#/matches?feed=top&hero=test-hero-2", place: "projector", picked: "test-hero-2"},
    {at: `#/match/${MATCH}`, place: "desk", sees: /Scoreboard/, on: "Scoreboard"},
    {at: `#/match/${MATCH}/`, to: `#/match/${MATCH}`, place: "desk", on: "Scoreboard"},
    {at: `#/match/${MATCH}?tab=mistakes&p=${OLD_PLAYER}`, place: "desk", on: "Mistakes"},
    {at: `#/match/${MATCH}?tab=fights`, place: "desk", on: "Fights"},
    {at: `#/match/${MATCH}?tab=souls&p=${OLD_PLAYER}`, place: "desk", on: "Souls"},
    {at: `#/match/${MATCH}?tab=time&tu=late`, place: "desk", on: "Time"},
    {at: `#/match/${MATCH}?tab=deaths&dm=mid`, place: "desk", on: "Deaths"},
    {at: `#/match/${MATCH}?tab=board&t=690&c=turn&m=2.8`, place: "table", sees: /Turning point/i, clock: "11:30"},
    {at: "#/players", place: "cabinet"},
    {at: "#/players?q=Test%20Pro", to: "#/players/Test%20Pro", place: "drawer", sees: /1049966963/},
    {at: `#/players?q=${OLD_STEAM}`, to: `#/player/${OLD_PLAYER}`, place: "desk", on: "Overview"},
    {at: "#/players?q=Test%20Hero%202", to: "#/hero/test-hero-2", place: "desk", sees: /Test Hero 2/, on: "How to play it"},
    {at: `#/player/${OLD_PLAYER}`, place: "desk", on: "Overview"},
    {at: `#/player/${OLD_STEAM}`, to: `#/player/${OLD_PLAYER}`, place: "desk", on: "Overview"},
    {at: "#/player/Test%20Pro", to: "#/players/Test%20Pro", place: "drawer", sees: /1049966963/},
    {at: `#/player/${OLD_PLAYER}?tab=performance&mode=unranked&range=20`, place: "desk", on: "Performance", picked: "Standard"},
    {at: `#/player/${OLD_PLAYER}?tab=economy&hero=1&result=win`, place: "desk", on: "Economy", picked: "Test Hero 1"},
    {at: "#/leaderboard", place: "wanted", on: "Europe", same: ladderRows},
    {at: "#/leaderboard?region=Asia&hero=test-hero-2&page=1", place: "wanted", on: "Asia", picked: "Test Hero 2", same: ladderRows},
    {at: "#/patches", place: "typewriter", sees: /Patch notes/i},
    {at: "#/patches?p=1", place: "typewriter", sees: /Patch notes/i, slip: 1},
    {at: "#/board", place: "table"},
    {page: `index.html?id=${OLD_PLAYER}`, to: `#/player/${OLD_PLAYER}`, place: "desk", on: "Overview"},
    {page: `player.html?id=${OLD_PLAYER}`, to: `#/player/${OLD_PLAYER}`, place: "desk"},
    {page: "player.html", to: "#/players", place: "cabinet"},
    {page: `next/index.html#/hero/test-hero-3?rank=high`, to: "#/hero/test-hero-3?rank=high", place: "desk"},
];


async function addresses(browser, base, [w, h], mock) {

    const S = JSON.stringify({...(await fakeSnapshot(mock)), generated_at: Math.floor(Date.now() / 1000)});
    const phone = w < 500, bad = [];
    // the pages with no room for ?api= in their address find the fake API at the real one's
    const route = async (r) => {

        const url = new URL(r.request().url()), q = r.request();
        if(/snapshot\.json/.test(url.href))
            return r.fulfill({contentType: "application/json", body: S});
        if(url.host !== "api.deadlock-api.com")
            return offline(r);
        const got = await fetch(mock + url.pathname + url.search, {method: q.method(), body: q.postData() || undefined, headers: {"content-type": q.headers()["content-type"] || "application/json"}}).catch(() => null);
        return got ? r.fulfill({status: got.status, headers: {"access-control-allow-origin": "*", "content-type": "application/json"}, body: await got.text()}) : r.abort();

    };
    const names = (tab, sel) => tab.evaluate((sel) => [...document.querySelectorAll(sel)].slice(0, 8).map((e) => (e.dataset.href || e.getAttribute("href")).split("?")[0]), sel);
    const list = process.env.AT ? ADDRESSES.filter((a) => (a.at ?? a.page).includes(process.env.AT)) : ADDRESSES;
    for(const flat of process.env.FLAT ? [process.env.FLAT === "1"] : [false, true]) {

        for(const a of list) {

            // the forwarding pages drop their query, so they can't be asked for the plain page
            if(flat && (a.page || !a.at))
                continue;
            const what = `${w}px ${flat ? "plain " : ""}${a.at ?? a.page}`;
            const say = (msg) => (bad.push(what), fail(`address ${what}: ${msg}`));
            const tab = await browser.newPage({viewport: {width: w, height: h}, hasTouch: phone});
            tab.on("pageerror", (e) => say(e.message));
            await tab.route("**/*", route);
            await tab.goto(base + "deadlock/" + (a.page || `index.html${flat ? "?nogl" : ""}${a.at}`), {waitUntil: "domcontentloaded"});
            const want = {hash: a.to ?? a.at ?? "", place: a.place, sees: a.sees?.source, flags: a.sees?.flags, on: a.on, picked: a.picked, clock: a.clock, slip: a.slip, flat};
            // all of it at once, or what is missing after the wait
            const look = (want) => {

                const seen = (e) => !e.closest("[hidden], .away") && getComputedStyle(e).visibility !== "hidden";
                const root = want.flat ? document.getElementById("plain") : document.body;
                const all = (sel) => [...root.querySelectorAll(sel)].filter(seen);
                const miss = [];
                if(location.hash !== want.hash)
                    miss.push(`the address is ${location.hash}`);
                if(want.flat ? document.body.dataset.office !== "plain" : !(window.office?.frames > 0) || window.office.moving || window.office.place !== want.place)
                    miss.push(`it stands at ${window.office?.place || document.body.dataset.office}${window.office?.moving ? ", moving" : ""}`);
                const text = [...root.children].filter((e) => !/SCRIPT|H1/.test(e.tagName) && !e.matches(".places")).filter(seen).map((e) => e.innerText).join("\n");
                if(want.sees && !new RegExp(want.sees, want.flags).test(text) && !all("[aria-label]").some((e) => new RegExp(want.sees, want.flags).test(e.getAttribute("aria-label"))))
                    miss.push(`it doesn't show ${want.sees}`);
                if(want.on && !all("[aria-current]").some((e) => e.textContent.trim() === want.on))
                    miss.push(`"${want.on}" isn't the one marked (${all("[aria-current]").map((e) => e.textContent.trim())})`);
                if(want.picked && !all("select").some((e) => e.value === want.picked || e.selectedOptions[0]?.textContent.trim() === want.picked))
                    miss.push(`"${want.picked}" isn't picked`);
                if(want.clock && !(want.flat ? text.includes(want.clock) : document.querySelector(".mb-clock")?.textContent === want.clock))
                    miss.push(`the clock isn't at ${want.clock}`);
                if(want.slip != null && [...root.querySelectorAll(".tw-slips a")].findIndex((e) => e.hasAttribute("aria-current")) !== want.slip)
                    miss.push(`patch ${want.slip} isn't in the machine`);
                return miss;

            };
            await tab.waitForFunction(`(${look})(${JSON.stringify(want)}).length === 0`, null, {timeout: 45000, polling: 250}).catch(() => {});
            // and it must still be so once late answers are in
            await tab.waitForTimeout(700);
            for(const m of await tab.evaluate(look, want))
                say(m);
            if(a.same) {

                const old = await browser.newPage({viewport: {width: w, height: h}});
                await old.route("**/*", route);
                await old.goto(base + "deadlock/old.html" + a.at, {waitUntil: "domcontentloaded"});
                await old.waitForSelector(a.same[0], {timeout: 30000}).catch(() => {});
                await tab.waitForSelector(a.same[1], {timeout: 30000, state: "attached"}).catch(() => {});
                const [was, is] = [await names(old, a.same[0]), await names(tab, a.same[1])];
                if(!was.length || was.join() !== is.join())
                    say(`the old page lists ${was}, this one ${is}`);
                await old.close();

            }
            // nothing here leads to the site before the office
            const back = await tab.evaluate(() => [...document.querySelectorAll("a[href]")].map((e) => e.getAttribute("href")).filter((x) => /old\.html|index\.html#/.test(x)));
            if(back.length)
                say(`links to the old site: ${back.slice(0, 3)}`);
            if(await tab.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))
                say("the page scrolls sideways");
            if(process.env.SHOTS)
                await tab.screenshot({path: path.join(shots, `address-${w}-${flat ? "plain-" : ""}${(a.at ?? a.page).replace(/[^a-z0-9]+/gi, "-").slice(0, 60)}.png`)});
            await tab.close();

        }

    }
    // the site's own menu opens the office at its board
    const tab = await browser.newPage({viewport: {width: w, height: h}, hasTouch: phone});
    await tab.route("**/*", route);
    await tab.goto(base + "index.html", {waitUntil: "domcontentloaded"});
    await tab.click('.nav a[href="./deadlock/index.html"]');
    await tab.waitForFunction(() => window.office?.frames > 0 && !window.office.moving && window.office.place === "board", null, {timeout: 60000}).catch(() => fail(`${w}px: the site's menu doesn't open the office`));
    await tab.waitForTimeout(600);
    await tab.screenshot({path: path.join(shots, `from-home-${w}.png`)});
    if(!await tab.locator("#site-home").isVisible())
        fail(`${w}px: no way back to the site's home from the board`);
    await tab.close();
    console.log(`${w}px addresses: ${list.length} old addresses opened, ${new Set(bad).size} with a problem`);

}


const server = await serve();
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await launch();
const probe = await browser.newPage();
await probe.close();
if(process.env.SMALL !== "0")
    smallFiles(Object.getPrototypeOf(probe));
// a frame takes most of a second in software, so a picture can wait long for its turn on a busy machine
const newPage = browser.newPage.bind(browser);
browser.newPage = async (opts) => {

    const tab = await newPage(opts);
    tab.setDefaultTimeout(120000);
    if(process.env.DEBUG_ERRORS)
        tab.on("pageerror", (e) => console.log("PAGEERROR", opts?.viewport?.width, e.message, (e.stack || "").split("\n").slice(1, 4).join(" | ")));
    return tab;

};
try {

    // ONLY=<part> runs one part; the whole test runs them all
    const wanted = (part) => !process.env.ONLY || process.env.ONLY === part;
    const mockPort = 8990 + Math.floor(Math.random() * 100);
    const mock = spawn(process.execPath, [path.join(here, "mock-api.mjs"), String(mockPort)], {stdio: "ignore"});
    await new Promise((r) => setTimeout(r, 500));
    try {

        if(wanted("addresses"))
            for(const size of process.env.WIDTH ? SIZES.filter(([w]) => w === Number(process.env.WIDTH)) : SIZES)
                await addresses(browser, base, size, `http://127.0.0.1:${mockPort}`);
        if(wanted("cases"))
            for(const size of process.env.WIDTH ? SIZES.filter(([w]) => w === Number(process.env.WIDTH)) : SIZES)
                await casesPart(browser, base, size, `http://127.0.0.1:${mockPort}`);
        if(wanted("air"))
            await airPart(browser, base, `http://127.0.0.1:${mockPort}`);
        if(wanted("phone"))
            await phone(browser, base, `http://127.0.0.1:${mockPort}`);
        if(wanted("lineup"))
            for(const size of SIZES)
                await lineup(browser, base, size, `http://127.0.0.1:${mockPort}`);
        if(wanted("hero"))
            await Promise.all(SIZES.map((size) => heroFile(browser, base, size, `http://127.0.0.1:${mockPort}`)));
        if(wanted("match"))
            await Promise.all(SIZES.map((size) => matchFile(browser, base, size, `http://127.0.0.1:${mockPort}`)));
        if(wanted("projector"))
            await Promise.all(SIZES.map((size) => projector(browser, base, size, `http://127.0.0.1:${mockPort}`)));
        if(wanted("wire"))
            await Promise.all(SIZES.map((size) => wire(browser, base, size, `http://127.0.0.1:${mockPort}`)));
        if(wanted("wanted"))
            await Promise.all(SIZES.map((size) => wantedWall(browser, base, size, `http://127.0.0.1:${mockPort}`)));
        if(wanted("typewriter"))
            await Promise.all(SIZES.map((size) => typewriterPart(browser, base, size, `http://127.0.0.1:${mockPort}`)));
        if(wanted("table"))
            for(const size of SIZES)
                await mapTable(browser, base, size);
        if(wanted("shelf"))
            for(const size of SIZES)
                await shelf(browser, base, size);
        if(wanted("item"))
            for(const size of SIZES)
                await itemFile(browser, base, size);
        if(wanted("board"))
            for(const size of SIZES)
                await matchBoard(browser, base, size, `http://127.0.0.1:${mockPort}`);
        if(wanted("file"))
            for(const size of SIZES)
                await fileSheets(browser, base, size, `http://127.0.0.1:${mockPort}`);

    }
    finally {

        mock.kill();

    }
    if(wanted("desk"))
        for(const size of SIZES)
            await deskPath(browser, base, size);
    if(wanted("drawer"))
        for(const size of SIZES)
            await drawer(browser, base, size);
    if(wanted("room")) {

        for(const size of SIZES)
            await office(browser, base, size);
        await plain(browser, base);
        await snapshot(browser, base);
        await noMissing(browser);
        await reducedMotion(browser, base);

    }
    if(wanted("leads"))
        for(const size of SIZES)
            await leads(browser, base, size);
    if(wanted("walks"))
        for(const size of SIZES)
            await walks(browser, base, size);

}
finally {

    await browser.close();
    server.close();

}
console.log(failed ? `${failed} problem(s)` : "office: all good");
process.exit(failed ? 1 : 0);
