// The Deadlock pages in a real headless browser, at phone to desktop widths (a minute):
//   1. starts the fake API (mock-api.mjs) and compiles a snapshot from it,
//   2. serves the site on 127.0.0.1 and opens every view with ?api= and ?data= pointing at the fakes
//      (nothing leaves this computer: other hosts, like the wiki's pictures, are blocked),
//   3. fails when a page scrolls sideways, leaves something sticking out of the screen, breaks a
//      table row, has text too faint to read, shows undefined/NaN, or logs an error; saves a
//      picture of each page per width.
//
//   node dev/deadlock/browser.mjs                 every page at 390, 768, 1024 and 1440 px
//   node dev/deadlock/browser.mjs match player    only pages whose name contains one of these
//   SHOTS=/some/dir node dev/deadlock/browser.mjs  where the pictures go (default /tmp/deadlock-shots)
//   WIDTHS=870,940 node dev/deadlock/browser.mjs  other widths (default 390, 768, 1024 and 1440)
//
// Needs Playwright with Chromium (`npm i -D playwright` then `npx playwright install chromium`),
// or playwright-core plus @sparticuz/chromium in the folder named by PLAYWRIGHT_DIR.

import {spawn, spawnSync} from "node:child_process";
import {createRequire} from "node:module";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, "../..");
const shots = process.env.SHOTS || path.join(os.tmpdir(), "deadlock-shots");
const WIDTHS = process.env.WIDTHS ? process.env.WIDTHS.split(",").map(Number) : [390, 768, 1024, 1440];
const PLAYER = "1049966963";
let failed = 0;
const fail = (msg) => {

    console.error("FAIL:", msg);
    failed++;

};


// The case wall at desktop width: a drag moves it and opens nothing, the wheel zooms, a sheet opens
// its page, and coming back lands on the same view.
async function wallMoves(base, matchId) {

    const tab = await browser.newPage({viewport: {width: 1440, height: 900}});
    await tab.route("**/*", (route) => /^https?:\/\/127\.0\.0\.1[:/]/.test(route.request().url()) ? route.continue() : route.abort());
    await tab.goto(base + "#/");
    await tab.waitForSelector(".cw-wall[data-live]", {timeout: 30000});
    const tf = () => tab.evaluate(() => document.querySelector(".cw-world").style.transform);
    // the opening view cuts no sheet at the top of the wall (the line-up may peek in at the bottom)
    const cut = await tab.evaluate(() => {

        const v = document.querySelector(".cw-wall").getBoundingClientRect();
        return [...document.querySelectorAll(".cw-world > .cw-sheet")].filter((el) => el.getBoundingClientRect().top < v.top - 1).map((el) => el.dataset.id);

    });
    if(cut.length)
        fail("case wall: the opening view cuts off the top of " + cut.join(", "));
    const start = await tf();
    const sh = await tab.locator(".cw-sheet.cw-pro").boundingBox();
    await tab.mouse.move(sh.x + 30, sh.y + 60);
    await tab.mouse.down();
    await tab.mouse.move(sh.x - 150, sh.y + 100, {steps: 6});
    await tab.mouse.up();
    await tab.waitForTimeout(300);
    const moved = await tf();
    if(moved === start || await tab.evaluate(() => location.hash) !== "#/")
        fail("case wall: a drag from a link did not move the wall, or opened the link");
    await tab.mouse.wheel(0, -300);
    await tab.waitForTimeout(100);
    if(await tf() === moved)
        fail("case wall: the wheel does not zoom");
    await tab.click(".cw-ctl [data-z=fit]");
    await tab.waitForTimeout(400);
    const before = await tf();
    // the whole wall, to look at the strings' labels and the live notes together
    await tab.locator(".cw-wall").screenshot({path: path.join(shots, "home-wall-1440.png")});
    if(await tab.locator(".cw-sheet.cw-leaderboard .cw-ladder li").count() !== 5)
        fail("case wall: the Leaderboard note did not fill in with the live top five");
    // a label sits on open board, not on a sheet, and most strings keep theirs
    const shown = await tab.locator(".cw-label:not([hidden])").count();
    if(shown < 5)
        fail(`case wall: only ${shown} strings kept a label on open board`);
    const covered = await tab.evaluate(() => [...document.querySelectorAll(".cw-label:not([hidden])")].filter((l) => {

        const a = l.getBoundingClientRect();
        return [...document.querySelectorAll(".cw-sheet")].some((sh) => {

            const b = sh.getBoundingClientRect();
            return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

        });

    }).map((l) => l.textContent));
    if(covered.length)
        fail(`case wall: string labels over a sheet: ${covered.join(", ")}`);
    await tab.click(".cw-sheet.cw-board > header");
    await tab.waitForTimeout(700);
    if(await tab.evaluate(() => location.hash) !== "#/board")
        fail("case wall: the Strategy board sheet does not open the board");
    // the page hangs on the wall as a sheet, grown out of the one it was opened from
    await tab.waitForSelector(".dl-view.on-wall > .cw-page .cw-back", {timeout: 10000});
    await tab.waitForTimeout(500);
    if(JSON.stringify(await tab.evaluate(() => [sessionStorage.getItem("dl-wall-dive"), JSON.parse(sessionStorage.getItem("dl-wall-page") || "{}").nav])) !== '[null,"board"]')
        fail("case wall: the page did not take over from the sheet it was opened through");
    const pg = await tab.locator(".cw-page").boundingBox();
    if(!pg || pg.width < 900)
        fail("case wall: a page does not fill the view as one sheet");
    await tab.goBack();
    await tab.waitForSelector(".cw-wall[data-live]");
    await tab.waitForTimeout(800); // the wall pulls back out of the sheet
    if(await tf() !== before)
        fail("case wall: coming back does not land on the view it was left at");
    // and the pin on a page leads back to the wall
    await tab.goto(base + "#/heroes");
    await tab.waitForSelector(".cw-page .cw-back");
    await tab.click(".cw-page .cw-back");
    await tab.waitForSelector(".cw-wall[data-live]");
    if(await tab.evaluate(() => location.hash) !== "#/")
        fail("case wall: the pin on a page does not lead back to the wall");
    // a match opened goes on the wall as an open case, and its link leads back to it
    await tab.goto(base + `#/match/${matchId}`);
    await tab.waitForSelector("header.dl-matchhead[data-case]", {timeout: 30000});
    await tab.goto(base + "#/");
    await tab.waitForSelector(".cw-wall[data-live]");
    if(!await tab.locator(`.cw-sheet.cw-recent a[href="#/match/${matchId}"]`).count())
        fail("case wall: an opened match is not on the Open cases sheet");
    await tab.click(".cw-ctl [data-z=fit]");
    await tab.waitForTimeout(400);
    await tab.locator(".cw-wall").screenshot({path: path.join(shots, "home-wall-cases-1440.png")});
    await tab.close();

}


// A mugshot in the line-up pins the hero's file over the wall (wide screens) and leaves for the hero
// page on a phone; Escape, the × and the same mugshot take the file down.
async function wallFile(base) {

    const tab = await browser.newPage({viewport: {width: 1440, height: 900}});
    await tab.route("**/*", (route) => /^https?:\/\/127\.0\.0\.1[:/]/.test(route.request().url()) ? route.continue() : route.abort());
    await tab.goto(base + "#/");
    await tab.waitForSelector(".cw-wall[data-live]", {timeout: 30000});
    await tab.click(".cw-ctl [data-z=fit]");
    await tab.waitForTimeout(400);
    const mug = tab.locator(".cw-mugs a").nth(5);
    await mug.click();
    await tab.waitForTimeout(500);
    if(await tab.evaluate(() => location.hash) !== "#/" || !await tab.locator(".cw-dossier").count())
        fail("case wall: a mugshot did not pin its hero's file on the wall");
    else {

        const bad = await tab.evaluate(() => {

            const c = document.querySelector(".cw-dossier"), r = c.getBoundingClientRect(), v = document.querySelector(".cw-wall").getBoundingClientRect();
            const out = [];
            if(r.left < v.left - 2 || r.right > v.right + 2 || r.top < v.top - 2 || r.bottom > v.bottom + 2)
                out.push("the file is not in view");
            // from layout, since the file is turned a little
            const right = (el) => {

                let x = el.offsetWidth;
                for(; el && el !== c; el = el.offsetParent)
                    x += el.offsetLeft;
                return x;

            };
            if(c.scrollWidth > c.clientWidth + 1)
                out.push(`the file's text overflows it (${c.scrollWidth} > ${c.clientWidth}): ` + [...c.querySelectorAll("*")].filter((el) => el.offsetParent && right(el) > c.clientWidth + 1).map((el) => el.className || el.tagName).slice(0, 4).join(", "));
            for(const el of c.querySelectorAll(".cw-dossier-mu li, .cw-facts li"))
                if(el.scrollWidth > el.clientWidth + 1)
                    out.push("overflowing: " + el.textContent.trim().slice(0, 30));
            if(document.activeElement !== c.querySelector("h3 a"))
                out.push("focus did not move into the file");
            if(!document.querySelector(".cw-file-string path"))
                out.push("no string to the mugshot");
            return out;

        });
        for(const b of bad)
            fail("case wall: " + b);
        await tab.locator(".cw-wall").screenshot({path: path.join(shots, "home-file-1440.png")});
        await tab.keyboard.press("Escape");
        if(await tab.locator(".cw-dossier, .cw-file-string").count() || !await tab.evaluate(() => document.activeElement?.closest(".cw-mugs")))
            fail("case wall: Escape did not take the file down and return to the mugshot");
        await mug.click();
        await tab.waitForTimeout(300);
        await tab.click(".cw-dossier .cw-x");
        if(await tab.locator(".cw-dossier").count())
            fail("case wall: the file's × did not take it down");
        await mug.click();
        await tab.waitForTimeout(300);
        await tab.click(".cw-dossier .cw-dossier-more");
        await tab.waitForTimeout(800);
        if(!/^#\/hero\//.test(await tab.evaluate(() => location.hash)))
            fail("case wall: the file's link does not open the hero page");

    }
    // a pro's name on the Pro meta sheet (top right of the wall) pins their file beside the sheet
    await tab.goto(base + "#/");
    await tab.waitForSelector(".cw-wall[data-live]", {timeout: 30000});
    await tab.click(".cw-ctl [data-z=fit]");
    await tab.waitForTimeout(400);
    await tab.locator(".cw-filed a.nm").nth(1).click();
    await tab.waitForTimeout(500);
    if(await tab.evaluate(() => location.hash) !== "#/" || !await tab.locator(".cw-dossier.cw-side").count())
        fail("case wall: a pro's name did not pin their file beside the Pro meta sheet");
    else {

        const bad = await tab.evaluate(() => {

            const c = document.querySelector(".cw-dossier"), r = c.getBoundingClientRect(), v = document.querySelector(".cw-wall").getBoundingClientRect();
            const sh = document.querySelector(".cw-sheet.cw-pro").getBoundingClientRect();
            const out = [];
            if(r.left < v.left - 2 || r.right > v.right + 2 || r.top < v.top - 2 || r.bottom > v.bottom + 2)
                out.push("the pro file is not in view");
            if(r.right > sh.left + 4)
                out.push("the pro file covers the Pro meta sheet");
            // from layout (the file is turned a little), leaving out the tack that holds the string
            const right = (el) => {

                let x = el.offsetWidth;
                for(; el && el !== c; el = el.offsetParent)
                    x += el.offsetLeft;
                return x;

            };
            const over = [...c.querySelectorAll("*")].filter((el) => el.offsetParent && !el.classList.contains("cw-pin") && right(el) > c.clientWidth + 1);
            if(over.length)
                out.push("the pro file's text overflows it: " + over.map((el) => el.className || el.tagName).slice(0, 4).join(", "));
            for(const el of c.querySelectorAll(".cw-dossier-mu li, .cw-facts li"))
                if(el.scrollWidth > el.clientWidth + 1)
                    out.push("overflowing in the pro file: " + el.textContent.trim().slice(0, 30));
            if(document.activeElement !== c.querySelector("h3 a"))
                out.push("focus did not move into the pro file");
            return out;

        });
        for(const b of bad)
            fail("case wall: " + b);
        await tab.locator(".cw-wall").screenshot({path: path.join(shots, "home-profile-1440.png")});
        await tab.keyboard.press("Escape");
        if(await tab.locator(".cw-dossier").count() || !await tab.evaluate(() => document.activeElement?.closest(".cw-filed")))
            fail("case wall: Escape did not take the pro file down and return to the name");

    }
    await tab.setViewportSize({width: 390, height: 844});
    await tab.goto(base + "#/");
    await tab.waitForSelector(".cw-wall[data-live]");
    // the tier list in the phone column puts two heroes a row
    if(!await tab.evaluate(() => {

        const c = [...document.querySelectorAll(".cw-tiers .hcard")].slice(0, 2).map((el) => el.getBoundingClientRect().top);
        return c.length < 2 || Math.abs(c[0] - c[1]) < 2;

    }))
        fail("case wall: on a phone the tier list stacks one hero a row");
    await tab.locator(".cw-mugs a").nth(2).click();
    await tab.waitForTimeout(500);
    if(!/^#\/hero\//.test(await tab.evaluate(() => location.hash)))
        fail("case wall: on a phone a mugshot does not open the hero page");
    await tab.close();

}


// Playwright from the usual places, or playwright-core with a packaged Chromium
async function launch() {

    const dirs = [process.env.PLAYWRIGHT_DIR, site, process.cwd()].filter(Boolean);
    for(const dir of dirs) {

        const need = createRequire(path.join(dir, "noop.js"));
        try {

            const pw = need("playwright");
            return await pw.chromium.launch();

        }
        catch { /* next */ }
        try {

            const core = need("playwright-core");
            const packed = need("@sparticuz/chromium");
            const chromium = packed.default ?? packed;
            return await core.chromium.launch({executablePath: await chromium.executablePath(), args: chromium.args, headless: true});

        }
        catch { /* next */ }

    }
    throw new Error("no Playwright here: install playwright, or set PLAYWRIGHT_DIR to a folder with playwright-core and @sparticuz/chromium");

}


// the site folder plus the compiled snapshot at /__data/snapshot.json
function serveSite(dataDir) {

    const TYPES = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp"};
    const server = http.createServer((req, res) => {

        const url = new URL(req.url, "http://x");
        const name = decodeURIComponent(url.pathname);
        const file = name.startsWith("/__data/") ? path.join(dataDir, name.slice(8)) : path.join(site, name);
        if(!file.startsWith(site) && !file.startsWith(dataDir))
            return res.writeHead(403).end();
        fs.readFile(file, (err, body) => {

            if(err)
                return res.writeHead(404).end();
            res.writeHead(200, {"content-type": TYPES[path.extname(file)] || "application/octet-stream"}).end(body);

        });

    });
    return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));

}


// text too faint to read against what is behind it (contrast below 2:1), e.g. dark text left on a
// tab that lost its fill; skips text over pictures and gradients, where the colour behind is unknown
function faintText() {

    const lum = (c) => {

        const v = c.match(/[\d.]+/g).map(Number);
        const [r, g, b] = v.slice(0, 3).map((x) => {

            x /= 255;
            return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;

        });
        return {l: 0.2126 * r + 0.7152 * g + 0.0722 * b, a: v[3] ?? 1};

    };
    const out = [];
    for(const el of document.querySelectorAll("#view *")) {

        const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        const s = getComputedStyle(el);
        if(!own || el instanceof SVGElement || s.visibility === "hidden" || Number(s.opacity) < 0.5 || !el.getClientRects().length)
            continue;
        let behind = null;
        for(let p = el; p; p = p.parentElement) {

            const ps = getComputedStyle(p);
            if(ps.backgroundImage !== "none")
                break;
            if(lum(ps.backgroundColor).a > 0.5) {

                behind = ps.backgroundColor;
                break;

            }

        }
        if(!behind)
            continue;
        const [a, b] = [lum(s.color).l, lum(behind).l].sort((x, y) => y - x);
        const ratio = (a + 0.05) / (b + 0.05);
        if(ratio < 2)
            out.push(`"${el.textContent.trim().slice(0, 30)}" ${ratio.toFixed(1)}:1`);

    }
    return out.slice(0, 5);

}


// what sticks out past the right edge of the screen, outside anything that scrolls on its own
function overflowReport() {

    const W = document.documentElement.clientWidth;
    const out = [];
    const scrolls = (el) => {

        for(let p = el.parentElement; p; p = p.parentElement) {

            const s = getComputedStyle(p);
            if(/(auto|scroll|hidden|clip)/.test(s.overflowX) && p !== document.body && p !== document.documentElement)
                return true;

        }
        return false;

    };
    for(const el of document.querySelectorAll("#view *")) {

        const r = el.getBoundingClientRect();
        if(!r.width || r.right <= W + 1 || scrolls(el))
            continue;
        if(getComputedStyle(el).position === "fixed" || el.closest("[hidden]"))
            continue;
        out.push(`${el.tagName.toLowerCase()}.${[...el.classList].join(".")} right ${Math.round(r.right)} > ${W}`);

    }
    return {page: document.documentElement.scrollWidth - W, out: out.slice(0, 5)};

}


const mockPort = 8890 + Math.floor(Math.random() * 100);
const mock = spawn(process.execPath, [path.join(here, "mock-api.mjs"), String(mockPort)], {stdio: "ignore"});
await new Promise((r) => setTimeout(r, 500));
const data = fs.mkdtempSync(path.join(os.tmpdir(), "deadlock-data-"));
let server = null;
let browser = null;

try {

    const env = {...process.env, DEADLOCK_API: `http://127.0.0.1:${mockPort}`, DEADLOCK_WIKI: `http://127.0.0.1:${mockPort}/api.php`, PRO_DAYS: "60", BACKFILL_DAYS: "60", NO_PROXY: "127.0.0.1", no_proxy: "127.0.0.1"};
    const r = spawnSync(process.execPath, [path.join(site, "deadlock/compile.mjs"), "--out", data], {env, encoding: "utf8"});
    if(r.status !== 0)
        throw new Error("compile failed: " + r.stderr);
    const snap = JSON.parse(fs.readFileSync(path.join(data, "snapshot.json"), "utf8"));
    const matchId = snap.pro?.recent?.[0]?.id ?? snap.pro?.recent?.[0]?.match_id;

    server = await serveSite(data);
    const base = `http://127.0.0.1:${server.address().port}/deadlock/index.html?api=${encodeURIComponent(`http://127.0.0.1:${mockPort}`)}&data=/__data/snapshot.json`;
    const pages = {
        home: "#/", heroes: "#/heroes", "heroes-tiers": "#/heroes?view=grid", "hero": "#/hero/test-hero-3", items: "#/items", item: "#/item/test-item-2", pro: "#/pro",
        // the pros' winning builds alone (hero portrait, items, skill order), and the hero page's
        "pro-builds": {hash: "#/pro", shot: "section.wbuilds"}, "hero-builds": {hash: "#/hero/test-hero-3", shot: "section.wbuilds"},
        matches: "#/matches", match: `#/match/${matchId}`, "match-player": `#/match/${matchId}?p=${PLAYER}`,
        // the other tabs of the match page
        "match-mistakes-tab": `#/match/${matchId}?tab=mistakes&p=${PLAYER}`, "match-time": `#/match/${matchId}?tab=time`, "match-time-late": {hash: `#/match/${matchId}?tab=time&tu=late`, shot: "section.timeuse"}, "match-deaths": `#/match/${matchId}?tab=deaths`, "match-fights": {hash: `#/match/${matchId}?tab=fights`, shot: "section.fights"}, "match-fights-player": {hash: `#/match/${matchId}?tab=fights&p=${PLAYER}`, shot: "section.fights"},
        // the economy tab, with and without a player chosen (their line, lane opponents, buy times)
        "match-economy": `#/match/${matchId}?tab=souls`, "match-econ-player": `#/match/${matchId}?tab=souls&p=${PLAYER}`,
        // a scoreboard row opened: build order, souls by source and the score's stat bars
        "match-row": {hash: `#/match/${matchId}`, click: "tr.prow"},
        // the scoreboard alone: a table on a wide screen, a card per player on a phone
        "match-scoreboard": {hash: `#/match/${matchId}`, shot: "section.scoreboard"},
        // a mistakes row opened: the first costed player of the fake match
        "match-mistakes": {hash: `#/match/${matchId}?tab=mistakes`, click: "details.mist > summary"},
        // "What decided it" alone, to look at its notes at each width
        "match-decided": {hash: "#/match/110000002", shot: "section.decided"},
        // the lanes card alone: per lane lead and tier 3 race, each hero's row
        "match-lanes": {hash: `#/match/${matchId}?p=${PLAYER}`, shot: "section.lanes"},
        // what killed them (guns, abilities, units) and how long each hero was held
        "match-killed": {hash: "#/match/110000002?tab=deaths", shot: "section.killedby"},
        // the deaths map with a player picked and one stretch of the game chosen
        "match-map": {hash: `#/match/${matchId}?tab=deaths&p=${PLAYER}&dm=late`, shot: "section.deathmap"}, players: "#/players",
        // the strategy board, and a match's Board tab at 15:00 (tokens on the timeline)
        board: {hash: "#/board", shot: "section.sb"}, "match-board": {hash: `#/match/${matchId}?tab=board&t=900`, shot: "section.sb"},
        // the board opened from a finding in the review: its name, the moment and two heroes marked
        "match-board-case": {hash: `#/match/${matchId}?tab=board&t=900&c=turn&m=1.7`, shot: "section.sb"},
        // the score's gauge alone (its typed label, the typical player's pin over the scale)
        "player-dial": {hash: `#/player/${PLAYER}`, shot: "section.pdial"},
        player: `#/player/${PLAYER}`, "player-heroes": `#/player/${PLAYER}?tab=heroes`, "player-performance": `#/player/${PLAYER}?tab=performance`,
        "player-laning": `#/player/${PLAYER}?tab=laning`, "player-analysis": `#/player/${PLAYER}?tab=analysis`, "player-economy": `#/player/${PLAYER}?tab=souls`, "player-builds": `#/player/${PLAYER}?tab=builds`,
        leaderboard: "#/leaderboard", patches: "#/patches",
    };
    const only = process.argv.slice(2);
    const chosen = Object.entries(pages).filter(([name]) => !only.length || only.some((o) => name.includes(o)));

    fs.mkdirSync(shots, {recursive: true});
    browser = await launch();
    for(const width of WIDTHS) {

        const tab = await browser.newPage({viewport: {width, height: 900}});
        const errors = [];
        tab.on("pageerror", (e) => errors.push(e.message));
        tab.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
        // offline: only this computer is reachable
        await tab.route("**/*", (route) => /^https?:\/\/127\.0\.0\.1[:/]/.test(route.request().url()) ? route.continue() : route.abort());
        await tab.goto(base + "#/");
        await tab.waitForFunction(() => document.querySelector("#view")?.children.length && !document.querySelector("#view.loading"), null, {timeout: 30000});
        for(const [name, spec] of chosen) {

            const hash = typeof spec === "string" ? spec : spec.hash;
            errors.length = 0;
            await tab.evaluate((h) => { location.hash = h; }, hash);
            await tab.waitForTimeout(150);
            try {

                await tab.waitForFunction(() => !document.querySelector("#view.loading"), null, {timeout: 30000});

            }
            catch {

                fail(`${name} @${width}: still loading after 30 s`);

            }
            await tab.waitForTimeout(250);
            if(spec.click) {

                await tab.click(spec.click);
                await tab.waitForTimeout(200);
                // the opened part on its own, to look at without scrolling the whole page
                const open = tab.locator(spec.click).first().locator("xpath=..");
                await open.screenshot({path: path.join(shots, `${name}-${width}-open.png`)}).catch(() => {});

            }
            if(spec.shot)
                await tab.locator(spec.shot).first().screenshot({path: path.join(shots, `${name}-${width}-open.png`)}).catch((e) => fail(`${name} @${width}: ${spec.shot} not on the page (${e.message.split("\n")[0]})`));
            const text = await tab.evaluate(() => document.querySelector("#view").innerText);
            if(/undefined|NaN|\[object Object\]/.test(text))
                fail(`${name} @${width}: shows undefined, NaN or an object`);
            if(/Something went wrong/.test(text))
                fail(`${name} @${width}: the page failed`);
            const o = await tab.evaluate(overflowReport);
            if(o.page > 1 || o.out.length)
                fail(`${name} @${width}: ${o.page > 1 ? `page scrolls sideways by ${o.page}px; ` : ""}${o.out.join("; ")}`);
            // a table row styled as something else (two components sharing a class name) breaks the table;
            // a table turned into cards on purpose (the scoreboard on a phone) is no longer drawn as a table
            const rows = await tab.evaluate(() => [...document.querySelectorAll("#view tr")].filter((tr) => getComputedStyle(tr.closest("table")).display === "table" && !["table-row", "none"].includes(getComputedStyle(tr).display)).length);
            if(rows)
                fail(`${name} @${width}: ${rows} table rows are not drawn as table rows`);
            // every scoreboard number is on screen without scrolling the table (the score used to sit past a phone's edge)
            if(width <= 560) {

                const hidden = await tab.evaluate((w) => [...document.querySelectorAll("#view .dl-tbl.score tr.prow > td")].filter((td) => td.getBoundingClientRect().right > w + 1).length, width);
                if(hidden)
                    fail(`${name} @${width}: ${hidden} scoreboard cells sit past the screen's edge`);
                // a wide table scrolled to its far end keeps its first column (the name) in view
                const lost = await tab.evaluate(() => [...document.querySelectorAll("#view .dl-scroll")].filter((d) => d.scrollWidth > d.clientWidth + 4 && d.querySelector("tbody tr > td") && !d.querySelector(".pbuild-tbl")).filter((d) => {

                    const was = d.scrollLeft;
                    d.scrollLeft = d.scrollWidth;
                    const cell = d.querySelector("tbody tr > td").getBoundingClientRect();
                    const box = d.getBoundingClientRect();
                    d.scrollLeft = was;
                    return cell.left < box.left - 1;

                }).length);
                if(lost)
                    fail(`${name} @${width}: ${lost} wide tables lose their first column when scrolled`);

            }
            // a page's tab row stays on one line (a wrapped row reads as two rows of tabs)
            const wrapped = await tab.evaluate(() => [...document.querySelectorAll("#view nav.dl-tabs.ptabs")].filter((n) => new Set([...n.querySelectorAll("a")].map((a) => a.offsetTop)).size > 1).length);
            if(wrapped)
                fail(`${name} @${width}: a tab row wraps onto a second line`);
            // a card squeezed into a sliver of the column it stacks in (a class name shared with a
            // fixed-width component elsewhere): blocks and column stacks give their children full width
            const squeezed = await tab.evaluate(() => [...document.querySelectorAll("#view *")].filter((el) => {

                const up = el.parentElement;
                const ps = getComputedStyle(up);
                const stack = ps.display === "block" || (ps.display === "flex" && ps.flexDirection === "column");
                // placed on purpose (the case wall's sheets) is not stacked
                if(["absolute", "fixed"].includes(getComputedStyle(el).position))
                    return false;
                if(!stack || !["block", "flex", "grid"].includes(getComputedStyle(el).display) || el.children.length < 2 || (el.innerText ?? "").trim().length < 40)
                    return false;
                const room = up.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight);
                return room > 300 && el.getBoundingClientRect().width < room * 0.4;

            }).map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join(".")}`));
            if(squeezed.length)
                fail(`${name} @${width}: squeezed into a narrow strip: ${[...new Set(squeezed)].slice(0, 5).join(", ")}`);
            // the home column on a phone: the line-up shows its best and worst four, opens to every hero
            // and closes again, and the column stays short enough to scroll through (it was 4,200 px)
            if(name === "home" && width === 390) {

                const shown = () => tab.evaluate(() => [...document.querySelectorAll(".cw-mugs li")].filter((li) => li.offsetParent).length);
                const total = await tab.evaluate(() => document.querySelectorAll(".cw-mugs li").length);
                if(total > 8 && await shown() !== 8)
                    fail(`home @390: the line-up shows ${await shown()} heroes, not the best and worst four`);
                if(total > 8) {

                    await tab.click(".cw-allmugs");
                    if(await shown() !== total)
                        fail(`home @390: the line-up's button opened ${await shown()} of ${total} heroes`);
                    await tab.click(".cw-allmugs");
                    if(await shown() !== 8)
                        fail("home @390: the line-up's button does not close it again");

                }
                const tall = await tab.evaluate(() => document.querySelector("#view").scrollHeight);
                if(tall > 3600)
                    fail(`home @390: the column is ${tall} px tall`);

            }
            // the hero page's items table shows twelve rows, its button opens the rest and closes them again
            if(name === "hero" && width === 1440) {

                const rows = () => tab.evaluate(() => [...document.querySelectorAll(".dl-card.clip12 tbody tr")].filter((tr) => tr.offsetParent).length);
                const total = await tab.evaluate(() => document.querySelectorAll(".dl-card.clip12 tbody tr").length);
                if(total && await rows() !== 12)
                    fail(`hero @1440: the items table shows ${await rows()} rows, not 12`);
                if(total) {

                    await tab.click(".dl-card.clip12 .dl-more");
                    if(await rows() !== total)
                        fail(`hero @1440: the items button opened ${await rows()} of ${total} rows`);
                    await tab.click(".dl-card.clip12 .dl-more");
                    if(await rows() !== 12)
                        fail("hero @1440: the items button does not close the table again");

                }

            }
            const faint = await tab.evaluate(faintText);
            if(faint.length)
                fail(`${name} @${width}: text hard to read: ${faint.join("; ")}`);
            for(const e of errors)
                fail(`${name} @${width}: ${e}`);
            await tab.screenshot({path: path.join(shots, `${name}-${width}.png`), fullPage: true});

        }
        await tab.close();

    }
    if(chosen.some(([name]) => name === "home")) {

        await wallMoves(base, matchId);
        await wallFile(base);

    }
    console.log(`deadlock browser: ${failed ? failed + " problems" : "ok"} (${chosen.length} pages x ${WIDTHS.length} widths, pictures in ${shots})`);

}
catch(e) {

    fail(e.stack || e.message);

}
finally {

    await browser?.close();
    server?.close();
    mock.kill();
    fs.rmSync(data, {recursive: true, force: true});
    process.exitCode = failed ? 1 : 0;

}
