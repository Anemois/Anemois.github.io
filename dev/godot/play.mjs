// Plays a built Godot game (games/<game>/web) in a headless browser and reports what went wrong.
//
//   node dev/godot/play.mjs <game> [steps] [--out folder] [--tabs 2] [--size 1280x720] [--query "a=b"] [--card]
//
// steps is a small script, separated by ";", for example
//   "wait 2; shot start; click 640 360; hold d 800; press Space; tab 2; shot guest"
//     wait <seconds>        click <x> <y>        move <x> <y>       drag <x> <y> <x2> <y2>
//     press <key>           hold <key> <ms>      type <text>        shot <name>      tab <n>
// --card opens the game through its card on the homepage instead of its own page.
// --tabs 2 opens two players at once and starts the multiplayer relay (server/) on ws://localhost:8787/ws.
//
// It fails (exit 1) on script errors, a page error, or a game that never starts. Pictures go to
// /tmp/godot-shots. The frame rate is of a slow software renderer: compare it with an earlier run, not with 60.
// For a longer test, import {launch, openGame, perform} from here.

import {spawn} from "node:child_process";
import {createRequire} from "node:module";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import {fileURLToPath} from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

const TYPES = {
    ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
    ".wasm": "application/wasm", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
    ".svg": "image/svg+xml", ".pck": "application/octet-stream"
};

const BAD = /SCRIPT ERROR|USER ERROR|Parse Error|^ERROR:|Invalid (call|access|operands|assignment)/;


// Serves the site, starts the browser (and the relay when asked). Call close() at the end.
export async function launch({relay = false} = {}){

    const server = http.createServer((request, response) => {

        const name = decodeURIComponent(new URL(request.url, "http://x").pathname);
        const file = path.join(root, name.endsWith("/") ? name + "index.html" : name);

        if(!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()){

            response.writeHead(404).end();

            return;

        }

        response.writeHead(200, {"content-type": TYPES[path.extname(file)] ?? "application/octet-stream"});
        fs.createReadStream(file).pipe(response);

    });

    await new Promise(done => server.listen(0, "127.0.0.1", done));

    const helper = relay ? spawn(process.execPath, [path.join(root, "server/server.js")], {stdio: "ignore"}) : null;
    const browser = await findPlaywright().chromium.launch({
        args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"]
    });

    return {

        browser,
        url: `http://localhost:${server.address().port}`,
        close: async () => {

            await browser.close();
            helper?.kill();
            server.close();

        }

    };

}


// Opens one player's page and waits until Godot runs. page.problems collects its errors.
export async function openGame(site, game, {size = [1280, 720], query = "", card = false} = {}){

    // a context of its own, so two players don't share a save
    const context = await site.browser.newContext({viewport: {width: size[0], height: size[1]}});
    const page = await context.newPage();

    page.problems = [];
    page.on("pageerror", error => page.problems.push(`page error: ${error.message}`));
    page.on("console", message => {

        const text = message.text();

        if(BAD.test(text))
            page.problems.push(text.slice(0, 600));

        if(process.env.VERBOSE)
            console.log("   ", text);

    });

    if(card){

        await page.goto(`${site.url}/?dev`);
        await page.waitForSelector("#games-wrapper.ready", {state: "attached", timeout: 60000});
        await page.click(`[data-game="${game}"] .game-toggle`);
        await page.waitForTimeout(500);
        await page.locator(`[data-game="${game}"] button:visible`, {hasText: /play/i}).first().click();
        await page.waitForSelector(`[data-game="${game}"] iframe`, {timeout: 15000});

    }
    else
        await page.goto(`${site.url}/games/${game}/web/index.html${query ? "?" + query : ""}`);

    const frame = card
        ? await (await page.$(`[data-game="${game}"] iframe`)).contentFrame()
        : page.mainFrame();

    // the exported page removes #status once the engine runs
    await frame.waitForFunction(() => document.querySelector("canvas") && !document.querySelector("#status"), null, {timeout: 90000})
        .catch(() => page.problems.push("the game never started"));

    return page;

}


// Runs the steps described at the top.
export async function perform(pages, steps, out = "/tmp/godot-shots"){

    fs.mkdirSync(out, {recursive: true});

    let page = pages[0];

    for(const step of steps.split(";").map(part => part.trim()).filter(Boolean)){

        const [what, ...rest] = step.split(/\s+/);
        const n = rest.map(Number);

        if(what === "wait")
            await page.waitForTimeout(n[0] * 1000);
        else if(what === "click")
            await page.mouse.click(n[0], n[1], {delay: 60});
        else if(what === "move")
            await page.mouse.move(n[0], n[1], {steps: 5});
        else if(what === "drag"){

            await page.mouse.move(n[0], n[1]);
            await page.mouse.down();
            await page.mouse.move(n[2], n[3], {steps: 12});
            await page.mouse.up();

        }
        else if(what === "press")
            await page.keyboard.press(rest[0], {delay: 60});
        else if(what === "hold"){

            await page.keyboard.down(rest[0]);
            await page.waitForTimeout(n[1]);
            await page.keyboard.up(rest[0]);

        }
        else if(what === "type")
            await page.keyboard.type(rest.join(" "), {delay: 40});
        else if(what === "shot"){

            const file = path.join(out, `${rest[0]}.png`);

            await page.screenshot({path: file});
            console.log(`picture: ${file}`);

        }
        else if(what === "tab"){

            page = pages[n[0] - 1];
            await page.bringToFront();

        }
        else
            throw new Error(`unknown step: ${step}`);

    }

}


export function frameRate(page){

    return page.evaluate(() => new Promise(done => {

        const start = performance.now();
        let frames = 0;

        requestAnimationFrame(function tick(){

            frames++;

            const time = performance.now() - start;

            time < 2000 ? requestAnimationFrame(tick) : done(Math.round(frames * 1000 / time));

        });

    }));

}


function findPlaywright(){

    const places = [root + "/", process.env.PLAYWRIGHT_DIR, "/opt/npm-tools/", "/home/claude/.npm-global/lib/", "/usr/local/lib/"];

    for(const place of places.filter(Boolean)){

        try{

            return createRequire(path.join(place, "x.js"))("playwright");

        }
        catch{}

    }

    throw new Error("Playwright is missing: npm i -g playwright, or name its folder in PLAYWRIGHT_DIR");

}


async function main(){

    const args = process.argv.slice(2);
    const option = name => {

        const at = args.indexOf(`--${name}`);

        return at < 0 ? undefined : args.splice(at, 2)[1];

    };

    const card = args.includes("--card") && args.splice(args.indexOf("--card"), 1).length > 0;
    const out = option("out") ?? "/tmp/godot-shots";
    const tabs = Number(option("tabs") ?? 1);
    const size = (option("size") ?? "1280x720").split("x").map(Number);
    const query = option("query") ?? "";
    const [game, steps = "wait 3; shot start"] = args;

    if(!game){

        console.log("usage: node dev/godot/play.mjs <game> [steps] (see the top of the file)");
        process.exit(1);

    }

    const site = await launch({relay: tabs > 1});
    const pages = [];

    for(let i = 0; i < tabs; i++)
        pages.push(await openGame(site, game, {size, query, card}));

    await perform(pages, steps, out);

    console.log(`frame rate (software renderer): ${await frameRate(pages[0])}`);

    const problems = pages.flatMap((page, i) => page.problems.map(text => tabs > 1 ? `player ${i + 1}: ${text}` : text));

    await site.close();

    if(problems.length){

        console.log(`${problems.length} problem(s):\n` + [...new Set(problems)].slice(0, 20).join("\n"));
        process.exit(1);

    }

    console.log(`${game}: runs without errors`);

}


if(process.argv[1] === fileURLToPath(import.meta.url))
    await main();
