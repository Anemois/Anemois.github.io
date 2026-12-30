// A visitor's stored page meets an update of the site: the Deadlock page in a browser with its cache on, on a
// server that changes from one version of the packed files (deadlock/pack/) to the next.
//   - a page left open, and one stored from the last visit, whose next script is gone: opened again once, at the
//     same address, wholly in the new version,
//   - a page that is stored without its scripts, and one whose new files aren't there yet or never come: no
//     circle of reloads, and the page says so,
//   - the line cut: the page stays, and "Try again" brings the file,
//   - no page ever runs scripts or styles of two versions; ?src runs on the sources.
//
//   node dev/deadlock/update.mjs                  index.html and office.html, side by side
//   BEFORE=<folder> node dev/deadlock/update.mjs  also from the page of an older version of the site to today's (git archive <commit> deadlock | tar -x -C <folder>)
//
// The second version is the first with other names, so nothing has to be packed. No data is served: the papers
// only say that none came. Needs Playwright (PLAYWRIGHT_DIR, dev/readme.md).

import fs from "node:fs";
import http from "node:http";
import {createRequire} from "node:module";
import path from "node:path";
import {fileURLToPath} from "node:url";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
let failed = 0, passed = 0;


// ------------------------------------------------------------ two versions of the site

// one version: its files by address, each script and style saying whose it is. `as`: names and what names them, changed
function version(folder, page, v, as = (x) => x) {

    const files = new Map(), pack = path.join(folder, "deadlock/pack");
    files.set("page", as(fs.readFileSync(path.join(folder, "deadlock", page), "utf8")));
    for(const n of fs.readdirSync(pack).filter((x) => x !== "made.json"))
        files.set("/deadlock/pack/" + as(n), as(fs.readFileSync(path.join(pack, n), "utf8")) + (n.endsWith(".css") ? `:root{--version:${v}}` : `\n(window.ran ||= []).push("${v} ${n.split(".")[0]}");`));
    return files;

}
const names = fs.readdirSync(path.join(site, "deadlock/pack")).filter((n) => n !== "made.json");
const other = (text) => names.reduce((s, n) => s.replaceAll(n, n.replace(/[0-9a-f]{8}/, (h) => [...h].reverse().join(""))), text);
// what the board says once the scripts have run, the links over a paper, and the scripts that come by themselves
const TODAY = {board: "#plain:not([hidden]) .pl-nav", links: 2, all: ["start", "player", "study", "hero", "matchcase", "item", "air"]};
const OFFICE = {board: ".pl-doc .leads", links: 10, all: ["start", "plain", "player", "study", "hero", "match", "item"]};
const before = process.env.BEFORE && path.resolve(process.env.BEFORE), old = before && (/window\.godot/.test(fs.readFileSync(path.join(before, "deadlock/index.html"), "utf8")) ? TODAY : OFFICE);
const TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml"};


// a server that changes from the first of `versions` to the second
async function open(versions) {

    // what it has: the page of one version, the scripts and styles of some
    const now = {page: 1, files: [1], cut: false, scripts: "max-age=86400", fetched: null, pages: 0};
    const server = http.createServer((req, res) => {

        if(now.cut)
            return res.destroy();
        const name = decodeURIComponent(new URL(req.url, "http://x").pathname), page = name === "/deadlock/index.html";
        now.pages += page;
        const v = page && req.headers["sec-fetch-dest"] === "empty" && now.fetched ? now.fetched : now.page;
        const text = page ? versions[v - 1].get("page") : now.files.map((x) => versions[x - 1].get(name)).find(Boolean)
            ?? (/^\/(deadlock\/(next|core|web)|lib)/.test(name) && fs.existsSync(site + name) ? fs.readFileSync(site + name) : undefined);
        if(text === undefined)
            return res.writeHead(404).end();
        // stored for a day without a question, as a server that names no time may have it
        res.writeHead(200, {"content-type": TYPES[path.extname(name)] || "application/octet-stream", "cache-control": page ? "max-age=86400" : now.scripts}).end(text);

    });
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    return {now, server, base: `http://127.0.0.1:${server.address().port}`};

}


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


// ------------------------------------------------------------ the visits

const browser = await launch();


// everything that can happen between the versions `from` and `to`; `first`, `second`: what each page looks like
async function meet(name, [from, to], first, second = first) {

    const {now, server, base} = await open([from, to]);
    const at = (hash, more = "") => `${base}/deadlock/index.html?nogl${more}&api=${base}/api&data=${base}/raw/snapshot.json${hash}`;
    const expect = (ok, msg) => (ok ? passed++ : (failed++, console.error(`FAIL: ${name}: ${msg}`)));

    async function visitor(run) {

        Object.assign(now, {page: 1, files: [1], cut: false, scripts: "max-age=86400", fetched: null});
        const context = await browser.newContext(), tab = await context.newPage();
        await run({
            context, tab,
            // what the page runs on: the versions of its scripts and style, and the scripts' names
            has: () => tab.evaluate(() => ({ran: (window.ran || []).map((x) => x.split(" ")[1]), versions: [...new Set([...(window.ran || []).map((x) => Number(x[0])), Number(getComputedStyle(document.documentElement).getPropertyValue("--version"))])].filter(Boolean)})),
            paper: (what) => tab.waitForSelector(what, {timeout: 8000}).then(() => true, () => false),
            rest: (ms = 1500) => tab.waitForTimeout(ms),
        });
        await context.close();

    }
    const HERO = ".pl-file:not([hidden]) .folder-sheet h2";


    // a page left open through the update, before its other scripts were in
    await visitor(async ({tab, has, paper, rest}) => {

        await tab.goto(at("#/"));
        expect(await paper(first.board), "the first page never shows");
        now.page = 2, now.files = [2];
        const was = now.pages;
        await tab.evaluate(() => (location.hash = "#/hero/haze"));
        expect(await paper(HERO), "an open page after the update: no hero");
        await rest();
        const got = await has();
        expect(got.versions.join() === "2" && got.ran.includes("hero") && tab.url().endsWith("#/hero/haze"), `an open page after the update runs on ${JSON.stringify(got)} at ${tab.url()}`);
        expect(now.pages - was === 2, `an open page after the update: the page asked for ${now.pages - was} times, not twice (once to look, once to open)`);

    });

    // a page left open after everything was in: it stays as it is
    await visitor(async ({tab, has, paper, rest}) => {

        await tab.goto(at("#/"));
        await paper(first.board);
        await tab.waitForFunction((all) => all.every((x) => window.ran?.some((y) => y.endsWith(" " + x))), first.all, {timeout: 9000}).catch(() => expect(false, "the other kinds' scripts never come by themselves"));
        now.page = 2, now.files = [2];
        await tab.evaluate(() => (location.hash = "#/hero/haze"));
        expect(await paper(HERO), "an open page that has everything: no hero");
        await rest(500);
        expect((await has()).versions.join() === "1", "an open page that has everything opened itself again");

    });

    // the page as the browser stored it, with the scripts it had
    await visitor(async ({context, tab, paper}) => {

        await tab.goto(at("#/"));
        await paper(first.board);
        await tab.close();
        now.page = 2, now.files = [2];
        for(const [hash, what, want] of [["#/", first.board, "1"], ["#/hero/haze", HERO, "2"]]) {

            const again = await context.newPage();
            await again.goto(at(hash));
            expect(await again.waitForSelector(what, {timeout: 8000}).then(() => true, () => false), `a stored page at ${hash} never shows`);
            await again.waitForTimeout(500);
            const got = await again.evaluate(() => [...new Set(window.ran.map((x) => x[0]))].join());
            expect(got === want, `a stored page at ${hash} runs on version ${got}, not ${want}`);
            await again.close();

        }

    });

    // the page stored, its scripts not
    await visitor(async ({context, tab, paper}) => {

        now.scripts = "no-store";
        await tab.goto(at("#/"));
        await paper(first.board);
        await tab.close();
        now.page = 2, now.files = [2];
        const again = await context.newPage();
        await again.goto(at("#/hero/haze"));
        expect(await again.waitForSelector(HERO, {timeout: 8000}).then(() => true, () => false), "a page stored without its scripts never shows");
        expect(await again.evaluate(() => [...new Set(window.ran.map((x) => x[0]))].join()) === "2", "a page stored without its scripts runs on two versions");

    });

    // halfway through an update: the new page is there, its files aren't
    await visitor(async ({tab, paper, rest}) => {

        now.page = 2;
        const was = now.pages;
        await tab.goto(at("#/"));
        expect(await paper("#plain:not([hidden]) .nothing a"), "halfway through an update: the page doesn't say so");
        await rest();
        expect(now.pages - was <= 3, `halfway through an update: the page asked for ${now.pages - was} times`);
        now.files = [1, 2];
        await tab.click("#plain .nothing a");
        expect(await paper(second.board), "halfway through an update: the link doesn't open the page");

    });

    // something on the way keeps giving the old page
    await visitor(async ({tab, paper, rest}) => {

        now.files = [2], now.fetched = 2;
        const was = now.pages;
        await tab.goto(at("#/"));
        expect(await paper("#plain:not([hidden]) .nothing a"), "an old page that stays: nothing is said");
        await rest(3000);
        expect(now.pages - was <= 5, `an old page that stays: asked for ${now.pages - was} times, a circle`);

    });

    // the line cut before a kind's script was in
    await visitor(async ({tab, has, paper}) => {

        await tab.goto(at("#/"));
        await paper(first.board);
        now.cut = true;
        await tab.evaluate(() => (location.hash = "#/hero/haze"));
        expect(await paper(".folder-sheet button.retry"), "a cut line: no way to try again");
        expect(await tab.evaluate(() => document.querySelectorAll(".pl-nav a").length) === first.links, "a cut line: the page is gone");
        now.cut = false;
        await tab.click(".folder-sheet button.retry");
        expect(await paper(HERO), "a cut line: trying again doesn't bring the hero");
        expect((await has()).versions.join() === "1", "a cut line: two versions");

    });

    // the sources as they are, for whoever works on them
    await visitor(async ({tab, has, paper}) => {

        const errors = [];
        tab.on("pageerror", (e) => errors.push(e.message));
        await tab.goto(at("#/hero/haze", "&src"));
        expect(await paper(HERO) && !(await has()).ran.length && !errors.length, `?src: ${JSON.stringify(await has())} ${errors}`);

    });

    server.close();

}


await Promise.all([
    meet("index.html", [version(site, "index.html", 1), version(site, "index.html", 2, other)], TODAY),
    meet("office.html", [version(site, "office.html", 1), version(site, "office.html", 2, other)], OFFICE),
    before && meet("from the older page", [version(before, "index.html", 1), version(site, "index.html", 2)], old, TODAY),
]);
await browser.close();
console.log(`update: ${passed} checks${failed ? `, ${failed} failed` : ", all good"}`);
process.exit(failed ? 1 : 0);
