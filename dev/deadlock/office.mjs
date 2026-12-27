// The new Deadlock office (deadlock/next/) in a real headless browser with 3D on:
//   - it draws, logs no error, and stays under 150 draw calls,
//   - nothing is drawn while nothing moves,
//   - ?nogl shows the plain list of leads instead,
//   - the camera walks between board, cabinet and desk: every pair both ways, a key halfway finishes
//     the walk, Back undoes it, Escape returns to the board, an address opens its place directly,
//     reduced motion cuts, and every place stays under 100 draw calls,
//   - the board is the menu: eight leads, each with a readable label lined up under its picture and
//     clear of the others; pointing at one or reaching its label with Tab lifts it; the suspect
//     walks to the cabinet by mouse, touch and keyboard, the others open today's pages; the labels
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
//   - saves a picture of each width, at rest and with a lead lifted.
//
//   node dev/deadlock/office.mjs                 at 1440x900 and 390x844
//   SHOTS=/some/dir node dev/deadlock/office.mjs  where the pictures go (default /tmp/office-shots)
//
// Needs Playwright with Chromium, or playwright-core plus @sparticuz/chromium in the folder named
// by PLAYWRIGHT_DIR. 3D runs in software (SwiftShader), so the first frame can take seconds.

import {spawn} from "node:child_process";
import {createRequire} from "node:module";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";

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


// open the office at one size: it draws, then stays still
async function office(browser, base, [w, h]) {

    const tab = await browser.newPage({viewport: {width: w, height: h}});
    const errors = [];
    tab.on("pageerror", (e) => errors.push(e.message));
    tab.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await tab.route("**/*", offline);
    await tab.goto(base + "deadlock/next/index.html");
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
        await tab.goto(base + "deadlock/next/index.html?api=http://127.0.0.1:1");
        await tab.waitForFunction(() => window.office?.frames > 0, null, {timeout: 60000}).catch(() => fail(`snapshot ${works ? "at hand" : "missing"}: the office did not draw`));
        const drawnAfter = Date.now() - started;
        if(works) {

            await tab.waitForFunction(() => document.body.dataset.data === "ready", null, {timeout: 5000}).catch(() => {});
            const info = await tab.evaluate(() => ({...window.officeData}));
            if(info.status !== "ready" || info.from !== "file" || info.generatedAt !== fake.generated_at)
                fail(`snapshot at hand: the office holds ${JSON.stringify(info)}`);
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


// ?nogl: the plain page lists every lead as a link
async function plain(browser, base) {

    const tab = await browser.newPage({viewport: {width: 390, height: 844}});
    await tab.goto(base + "deadlock/next/index.html?nogl");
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
const ROUTES = {board: "#/", cabinet: "#/players", desk: "#/desk"};


// open the office at an address and wait for its first frame
async function open(browser, base, [w, h], hash, opts = {}) {

    const tab = await browser.newPage({viewport: {width: w, height: h}, ...opts});
    const errors = [];
    tab.on("pageerror", (e) => errors.push(e.message));
    tab.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await tab.route("**/*", offline);
    await tab.goto(base + "deadlock/next/index.html" + hash);
    await tab.waitForFunction(() => window.office?.frames > 0, null, {timeout: 60000});
    tab.errors = errors;
    return tab;

}


const still = (tab) => tab.waitForFunction(() => !window.office.moving, null, {timeout: 15000}).catch(() => {});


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
        return {id: a.dataset.lead, href: a.getAttribute("href"), text: a.textContent, x: r.x, y: r.y, w: r.width, h: r.height, size: parseFloat(getComputedStyle(a.querySelector("b")).fontSize)};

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

        if(b.href !== (b.id === "players" ? "#/players" : `../index.html#/${b.id}`))
            fail(`${w}px: the ${b.id} label links to ${b.href}`);
        if(b.size < 10.5)
            fail(`${w}px: the ${b.id} label is ${b.size}px, too small to read`);
        if(b.x < 0 || b.y < 0 || b.x + b.w > w || b.y + b.h > h)
            fail(`${w}px: the ${b.id} label sits off the screen`);
        for(const o of boxes)
            if(o !== b && b.x < o.x + o.w - 1 && o.x < b.x + b.w - 1 && b.y < o.y + o.h - 1 && o.y < b.y + b.h - 1)
                fail(`${w}px: the ${b.id} and ${o.id} labels overlap`);

    }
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
        // only finishes it, so the evidence tag below waits for the room to be still too
        await tab.waitForFunction(() => window.office.place === "board" && !window.office.moving, null, {timeout: 30000}).catch(() => {});
        await still(tab);
        if(!(await labelBoxes(tab)).shown)
            fail(`${w}px: the lead labels didn't come back with the board`);
        // a click on another lead loads today's page for it (whose own errors aren't this test's)
        for(const e of tab.errors)
            fail(`${w}px: ${e}`);
        tab.errors = [];
        const tag = pictureOf(boxes.find((b) => b.id === "items"));
        await Promise.all([tab.waitForRequest((r) => r.isNavigationRequest() && /\/deadlock\/index\.html$/.test(r.url()), {timeout: 10000}).catch(() => fail(`${w}px: a click on the evidence tag didn't open #/items`)), tab.mouse.click(tag.x, tag.y)]);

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


// A player's file from the fake API: 1000 to 1003 come whole, 1004 without its match history's
// people (a partial file), 1005 not at all.
function playerFile(route, url) {

    const json = (body) => route.fulfill({contentType: "application/json", body: JSON.stringify(body)});
    const gone = () => route.fulfill({status: 404, body: "{}"});
    const ids = (url.searchParams.get("account_ids") || "").split(",").map(Number);
    const m = url.pathname.match(/^\/v1\/players\/(\d+)\/([a-z-]+)$/);
    const id = m ? Number(m[1]) : ids[0];
    if(id === 1005)
        return gone();
    if(url.pathname === "/v1/players/steam")
        return json(ids.map((a) => ({account_id: a, personaname: SEARCH_HITS[a - 1000]?.[0] || `Mate ${a}`})));
    if(url.pathname === "/v1/graphql")
        return json({data: {match_players: []}});
    if(!m)
        return json([]);
    if(m[2] === "rank")
        return json({badge: 114});
    if(m[2] === "match-history")
        return json(Array.from({length: 30}, (_, i) => ({account_id: id, match_id: 500 - i, hero_id: 1 + (i % 4), start_time: 1766800000 - i * 3600,
            match_mode: 4, game_mode: 1, player_team: 0, match_result: i % 3 ? 0 : 1, player_match_outcome: i % 3 ? 1 : 2,
            player_kills: 5 + (i % 4), player_deaths: 3, player_assists: 8, match_duration_s: 1900, ranked_display_badge: 110 + Math.floor(i / 10)})));
    if(id === 1004)
        return gone();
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
    const list = q === "nobody" ? [] : SEARCH_HITS.map(([name, badge], i) => ({account_id: 1000 + i, personaname: name, last_team_avg_badge: badge}));
    return route.fulfill({contentType: "application/json", body: JSON.stringify(list)});

}


// the camera and the drawer both at rest
const settled = (tab) => tab.waitForFunction(() => !window.office.moving && !window.officeControl.drawer.moving, null, {timeout: 20000}).catch(() => {});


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
    await tab.waitForTimeout(100);
    await settled(tab);

}


// the drawer answers a name, from the board, with the keyboard alone
async function drawer(browser, base, size) {

    const [w, h] = size;
    let tab = await browser.newPage({viewport: {width: w, height: h}});
    const errors = [];
    tab.on("pageerror", (e) => errors.push(e.message));
    await tab.route("**/*", withApi);
    await tab.goto(base + "deadlock/next/index.html?api=http://fake-api#/");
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
    if(s.folders[1] && (s.folders[1].name !== "anemone_main" || s.folders[1].rank !== "Lobbies: Eternus 4"))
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
    await tab.goto(base + "deadlock/next/index.html?api=http://fake-api#/players/anem");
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
const deskSettled = (tab) => tab.waitForFunction(() => !window.office.moving && !window.officeControl.drawer.moving && !window.officeControl.folder.moving, null, {timeout: 20000}).catch(() => {});


// the folder goes to the desk: picked in the drawer by keyboard, carried over, laid open with the
// player's file on its sheet; Escape puts it back in the drawer, then shuts the drawer, then the
// board. #/player/<id> opens at the desk with the folder open; a partial or missing file says so.
async function deskPath(browser, base, size) {

    const [w, h] = size;
    let tab = await browser.newPage({viewport: {width: w, height: h}});
    const errors = [];
    tab.on("pageerror", (e) => errors.push(e.message));
    await tab.route("**/*", withApi);
    await tab.goto(base + "deadlock/next/index.html?api=http://fake-api#/");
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
    const still = await tab.evaluate(() => !window.office.moving);
    if(s.hash !== "#/player/1000" || s.place !== "desk" || !still)
        fail(`${w}px: a click on a folder, then a click, left ${JSON.stringify({...s, text: undefined})}`);
    await tab.keyboard.press("Escape");
    await deskSettled(tab);
    await tab.keyboard.press("Escape");
    await deskSettled(tab);
    await tab.keyboard.press("Escape");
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
        await tab.goto(base + `deadlock/next/index.html?api=http://fake-api#/player/${id}`);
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
    const id = 1049966963;
    const sheet = () => tab.evaluate(() => {

        const s = document.querySelector("#folder-sheet");
        const r = s.getBoundingClientRect();
        return {hash: location.hash, file: document.body.dataset.file, shown: !s.hidden, sheet: s.dataset.sheet, h: r.height, top: r.top,
            current: s.querySelector('.index-tabs [aria-current="page"]')?.textContent, figures: s.querySelectorAll(".fig").length,
            tabs: [...s.querySelectorAll(".index-tabs a")].map((a) => a.textContent), focus: document.activeElement?.dataset?.turn,
            count: s.querySelector(".filters .count")?.textContent, text: s.querySelector(".page")?.textContent.length || 0};

    });
    await tab.goto(base + `deadlock/next/index.html?api=http://fake-api&data=http://fake-api/snap#/player/${id}?tab=heroes`);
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
    await deskSettled(tab);
    s = await sheet();
    if(s.hash !== "#/players" || s.shown)
        fail(`${w}px: Escape from a turned file left ${JSON.stringify(s)}`);
    for(const e of errors)
        fail(`${w}px file: ${e}`);
    await tab.close();

}

fs.mkdirSync(shots, {recursive: true});
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await launch();
try {

    // ONLY=file runs just the player's file (and always runs first), ONLY=desk the desk's paths, ONLY=leads the board
    const mockPort = 8990 + Math.floor(Math.random() * 100);
    const mock = spawn(process.execPath, [path.join(here, "mock-api.mjs"), String(mockPort)], {stdio: "ignore"});
    await new Promise((r) => setTimeout(r, 500));
    try {

        for(const size of SIZES)
            await fileSheets(browser, base, size, `http://127.0.0.1:${mockPort}`);

    }
    finally {

        mock.kill();

    }
    if(process.env.ONLY === "leads")
        for(const size of SIZES)
            await leads(browser, base, size);
    if(!process.env.ONLY || process.env.ONLY === "desk")
        for(const size of SIZES)
            await deskPath(browser, base, size);
    if(!process.env.ONLY) {

        for(const size of SIZES)
            await office(browser, base, size);
        for(const size of SIZES)
            await drawer(browser, base, size);
        await plain(browser, base);
        await snapshot(browser, base);
        for(const size of SIZES)
            await leads(browser, base, size);
        for(const size of SIZES)
            await walks(browser, base, size);
        await reducedMotion(browser, base);

    }

}
finally {

    await browser.close();
    server.close();

}
console.log(failed ? `${failed} problem(s)` : "office: all good");
process.exit(failed ? 1 : 0);
