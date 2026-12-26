// Plays the web build by hand, one move at a time, for a player who needs a while to think: the game stands still between
// two moves. The browser stays open in the background.
//
//   node games/anecrawler/godot/test/hand.mjs open "play=1&at=rift&seed=5150" [--tabs 2] [--size 960x540] &
//   node games/anecrawler/godot/test/hand.mjs do "aim 700 300; hold d 600; tap e; wait 1"
//   node games/anecrawler/godot/test/hand.mjs close
//
// Each "do" ends with a picture of every tab: /tmp/ane-hand/<number>-tab<n>.png. Steps:
//     wait <seconds>       hold <key> <ms>     several keys: hold w+d 400
//     tap <key>            down <key>, up <key>                 (Space for a dash, e to set down or use)
//     aim <x> <y>          left, right         click at the place aimed at: strike, throw or take
//     tab <n>              the steps after it are for that player      shot   one more picture, in between
// With two tabs both games run while either moves. x and y are in the picture. The clock of the game is the browser's, so
// a second of waiting is a second in the game, or a little less when the drawing is slow.

import fs from "node:fs";
import http from "node:http";
import {launch, openGame} from "../../../../dev/godot/play.mjs";

const PORT = 8791;
const OUT = "/tmp/ane-hand";


// In the page: no new frame and no passing time while it is frozen.
function freezable(){

    const clock = performance.now.bind(performance);
    const draw = window.requestAnimationFrame.bind(window);
    const waiting = [];
    let lost = 0;
    let since = null;

    performance.now = () => (since ?? clock()) - lost;
    window.requestAnimationFrame = tick => since === null ? draw(() => since === null ? tick(performance.now()) : waiting.push(tick)) : waiting.push(tick);

    window.freeze = on => {

        if(on && since === null)
            since = clock();
        else if(!on && since !== null){

            lost += clock() - since;
            since = null;
            waiting.splice(0).forEach(tick => window.requestAnimationFrame(tick));

        }

    };

}


function option(args, name, otherwise = ""){

    const at = args.indexOf(`--${name}`);

    return at < 0 ? otherwise : args.splice(at, 2)[1];

}


async function open(args){

    const tabs = Number(option(args, "tabs", "1"));
    const size = option(args, "size", "960x540").split("x").map(Number);
    const query = args[0] ?? "";
    const site = await launch({relay: tabs > 1});
    const pages = [];
    const context = site.browser.newContext.bind(site.browser);

    site.browser.newContext = async options => {

        const made = await context(options);

        await made.addInitScript(freezable);

        return made;

    };

    const all = ask => Promise.all(pages.map(ask));
    const freeze = on => all(page => page.evaluate(state => window.freeze(state), on));

    pages.push(await openGame(site, "anecrawler", {size, query: tabs > 1 ? `host=1&${query}` : query}));

    for(let i = 1; i < tabs; i++){

        let code;

        while(!(code = await pages[0].evaluate(() => window.ane?.code)))
            await pages[0].waitForTimeout(200);

        pages.push(await openGame(site, "anecrawler", {size, query: `join=${code}`}));

        while(!await pages[i].evaluate(() => window.ane?.now?.mirror && window.ane.now.page === ""))
            await pages[i].waitForTimeout(200);

    }

    let shots = 0;
    let at = 0;

    const picture = async () => {

        shots++;

        return all(async (page, i) => {

            const file = `${OUT}/${String(shots).padStart(3, "0")}-tab${i + 1}.png`;

            await page.screenshot({path: file});

            return file;

        });

    };

    const act = async steps => {

        const files = [];

        await freeze(false);

        for(const step of steps.split(";").map(part => part.trim()).filter(Boolean)){

            const [what, one, two] = step.split(/\s+/);
            const page = pages[at];
            const keys = (one ?? "").split("+");

            if(what === "wait")
                await page.waitForTimeout(one * 1000);
            else if(what === "hold"){

                for(const key of keys)
                    await page.keyboard.down(key);

                await page.waitForTimeout(Number(two));

                for(const key of keys)
                    await page.keyboard.up(key);

            }
            else if(what === "tap")
                await page.keyboard.press(one, {delay: 130});
            else if(what === "down" || what === "up")
                await page.keyboard[what](one);
            else if(what === "aim")
                await page.mouse.move(Number(one), Number(two));
            else if(what === "left" || what === "right"){

                await page.mouse.down({button: what});
                await page.waitForTimeout(130);
                await page.mouse.up({button: what});

            }
            else if(what === "tab")
                at = one - 1;
            else if(what === "shot")
                files.push(...await picture());
            else
                throw new Error(`unknown step: ${step}`);

        }

        await freeze(true);

        return [...files, ...await picture(), ...pages.flatMap(page => page.problems.splice(0))].join("\n");

    };

    fs.rmSync(OUT, {recursive: true, force: true});
    fs.mkdirSync(OUT, {recursive: true});
    await freeze(true);

    const server = http.createServer(async (request, response) => {

        let steps = "";

        for await (const part of request)
            steps += part;

        if(steps === "close"){

            response.end("closed");
            await site.close();
            process.exit(0);

        }

        response.end(await act(steps).catch(error => error.message));

    });

    server.listen(PORT, "127.0.0.1");

}


async function send(text){

    // the browser may still be opening
    for(let i = 0; i < 120; i++){

        try{

            return console.log(await (await fetch(`http://127.0.0.1:${PORT}`, {method: "POST", body: text})).text());

        }
        catch{

            await new Promise(done => setTimeout(done, 500));

        }

    }

    console.log("nothing is open: start it with open");

}


const [what, ...args] = process.argv.slice(2);

if(what === "open")
    await open(args);
else
    await send(what === "do" ? args.join(" ") : "close");
