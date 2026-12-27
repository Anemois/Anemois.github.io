// The new Deadlock office (deadlock/next/) in a real headless browser with 3D on:
//   - it draws, logs no error, and stays under 150 draw calls,
//   - nothing is drawn while nothing moves,
//   - ?nogl shows the plain list of leads instead,
//   - the camera walks between board, cabinet and desk: every pair both ways, a key halfway finishes
//     the walk, Back undoes it, Escape returns to the board, an address opens its place directly,
//     reduced motion cuts, and every place stays under 70 draw calls,
//   - saves a picture of each width.
//
//   node dev/deadlock/office.mjs                 at 1440x900 and 390x844
//   SHOTS=/some/dir node dev/deadlock/office.mjs  where the pictures go (default /tmp/office-shots)
//
// Needs Playwright with Chromium, or playwright-core plus @sparticuz/chromium in the folder named
// by PLAYWRIGHT_DIR. 3D runs in software (SwiftShader), so the first frame can take seconds.

import {createRequire} from "node:module";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";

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


// open the office at one size: it draws, then stays still
async function office(browser, base, [w, h]) {

    const tab = await browser.newPage({viewport: {width: w, height: h}});
    const errors = [];
    tab.on("pageerror", (e) => errors.push(e.message));
    tab.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await tab.route("**/*", (route) => /^https?:\/\/127\.0\.0\.1[:/]/.test(route.request().url()) ? route.continue() : route.abort());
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
    await tab.route("**/*", (route) => /^https?:\/\/127\.0\.0\.1[:/]/.test(route.request().url()) ? route.continue() : route.abort());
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
        if(info.calls >= 70)
            fail(`${w}px: ${info.calls} draw calls at the ${a} (aim: under 70)`);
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


fs.mkdirSync(shots, {recursive: true});
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await launch();
try {

    for(const size of SIZES)
        await office(browser, base, size);
    await plain(browser, base);
    for(const size of SIZES)
        await walks(browser, base, size);
    await reducedMotion(browser, base);

}
finally {

    await browser.close();
    server.close();

}
console.log(failed ? `${failed} problem(s)` : "office: all good");
process.exit(failed ? 1 : 0);
