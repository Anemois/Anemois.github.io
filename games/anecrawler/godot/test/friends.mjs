// Two players in two browser tabs, over a relay on this machine: does the shared game hold together?
//
//   node games/anecrawler/godot/test/friends.mjs [steps] [--host "at=husk"] [--guest ""] [--both "god=1&bot=1"]
//                                                [--lag 80] [--size 1280x720] [--out folder]
//
// Tab 1 hosts, tab 2 joins with the code. Then the steps run, in the syntax of dev/godot/play.mjs (tab 2; shot name;
// press e; wait 1 ...) and these besides:
//     same            both tabs show the same floor, foes, heroes and flame
//     close <tab>     that player closes the tab; the others have to play on
//     join            another tab comes in with the code
//     hide <tab>      the browser stops drawing that tab, as when its player looks at another one;  look <tab> ends it
//     say             print what each tab knows
//
// Without steps it goes through all of that by itself. --lag is in ms, each way. Fails on script errors too.

import {fileURLToPath} from "node:url";
import {launch, openGame, perform} from "../../../../dev/godot/play.mjs";

const STORY = "same; tab 1; shot host; tab 2; shot guest; hide 1; wait 3; same; look 1; close 2; join; same; close 1; wait 2; say";


function option(args, name, otherwise = ""){

    const at = args.indexOf(`--${name}`);

    return at < 0 ? otherwise : args.splice(at, 2)[1];

}


function facts(page){

    return page.evaluate(() => window.ane ?? {});

}


// Waits until ask() is true for a page's facts.
async function until(page, what, ask, seconds = 20){

    for(let i = 0; i < seconds * 5; i++){

        const now = await facts(page);

        if(ask(now))
            return now;

        await page.waitForTimeout(200);

    }

    throw new Error(`waited ${seconds} s for: ${what}. Last seen: ${JSON.stringify(await facts(page))}`);

}


// Both tabs tell what they see a few times a second, not at the same moment, so moving things may be a little apart.
async function compare(pages){

    const open = pages.filter(page => !page.isClosed());
    let trouble = "";

    for(let i = 0; i < 25; i++){

        const [a, b] = (await Promise.all(open.slice(0, 2).map(facts))).map(one => one.now);
        const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
        const others = b.foes.filter(foe => !a.foes.some(other => other[0] === foe[0] && far(other.slice(2), foe.slice(2)) < 160));

        trouble = [
            a.depth !== b.depth && `floors ${a.depth} and ${b.depth}`,
            a.heroes.length !== b.heroes.length && `${a.heroes.length} and ${b.heroes.length} heroes`,
            a.heroes.some((hero, n) => far(hero.slice(1), b.heroes[n]?.slice(1) ?? [0, 0]) > 200) && "heroes stand elsewhere",
            a.foes.length !== b.foes.length && `${a.foes.length} and ${b.foes.length} foes`,
            others.length > 0 && `foes elsewhere: ${JSON.stringify(others)}`,
            (a.flame[0] !== b.flame[0] || a.flame[1] !== b.flame[1]) && `flame ${a.flame} and ${b.flame}`
        ].filter(Boolean).join(", ");

        if(!trouble){

            console.log(`same: floor ${a.depth}, ${a.heroes.length} heroes, ${a.foes.length} foes, flame ${a.flame[0]} of hero ${a.flame[1]}; `
                + `the guest is ${Math.round(Math.max(a.delay, b.delay) * 1000)} ms behind, a message has ${Math.max(a.sent, b.sent)} bytes`);

            return;

        }

        await open[0].waitForTimeout(200);

    }

    throw new Error(`the tabs differ: ${trouble}`);

}


// What a browser does with a hidden tab: no more frames, and the page is told.
async function hide(page, hidden){

    await page.evaluate(on => {

        const draw = window.realFrame ??= window.requestAnimationFrame.bind(window);

        window.waiting ??= [];
        Object.defineProperty(document, "hidden", {configurable: true, get: () => on});
        window.requestAnimationFrame = on ? tick => window.waiting.push(tick) : draw;
        document.dispatchEvent(new Event("visibilitychange"));

        if(!on)
            window.waiting.splice(0).forEach(tick => draw(tick));

    }, hidden);

}


async function main(){

    const args = process.argv.slice(2);
    const size = option(args, "size", "1280x720").split("x").map(Number);
    const lag = option(args, "lag", "80");
    const out = option(args, "out", "/tmp/godot-shots");
    const both = [option(args, "both", "god=1&bot=1"), `lag=${lag}`].filter(Boolean).join("&");
    const forHost = option(args, "host", "at=husk&seed=5");
    const forGuest = option(args, "guest");
    const site = await launch({relay: true});
    const pages = [];
    const enter = async query => {

        pages.push(await openGame(site, "anecrawler", {size, query: [query, both].filter(Boolean).join("&")}));

        return pages.at(-1);

    };
    let failure = "";

    try{

        const host = await enter(`play=1&host=1&${forHost}`);
        const {code} = await until(host, "a room code", now => now.code);
        const come = async () => {

            const guest = await enter(`join=${code}&${forGuest}`);

            await until(guest, "the guest to arrive", now => now.now?.mirror && now.now.page === "");

        };

        console.log(`room ${code}`);
        await come();

        let tab = 1;

        for(const step of (args[0] ?? STORY).split(";").map(part => part.trim()).filter(Boolean)){

            const [what, which] = step.split(/\s+/);
            const page = pages[Number(which) - 1];

            if(what === "same")
                await compare(pages);
            else if(what === "join")
                await come();
            else if(what === "hide" || what === "look")
                await hide(page, what === "hide");
            else if(what === "say"){

                for(const one of pages.filter(one => !one.isClosed()))
                    console.log(JSON.stringify((await facts(one)).now));

            }
            else if(what === "close"){

                await page.close();

                if(tab === Number(which))
                    tab = pages.findIndex(one => !one.isClosed()) + 1;

                for(const one of pages.filter(one => !one.isClosed())){

                    // the world has to go on: its clock runs and the other hero is gone
                    const left = pages.filter(other => !other.isClosed()).length;
                    const {now} = await until(one, "the friend to be gone", ({now}) => now.heroes.length === left);

                    await until(one, "the world to go on", ({now: later}) => later.time > now.time + 0.5 || later.depth !== now.depth || later.over);
                    console.log(`tab ${pages.indexOf(one) + 1} plays on without tab ${which}`);

                }

            }
            else{

                if(what === "tab")
                    tab = Number(which);

                await perform(pages, `tab ${tab}; ${step}`, out);

            }

        }

    }
    catch(error){

        failure = error.message;

    }

    const problems = pages.flatMap((page, i) => page.problems.map(text => `tab ${i + 1}: ${text}`));

    await site.close();

    if(failure || problems.length){

        console.log([failure, ...new Set(problems)].filter(Boolean).slice(0, 20).join("\n"));
        process.exit(1);

    }

    console.log("anecrawler: friends hold together");

}


if(process.argv[1] === fileURLToPath(import.meta.url))
    await main();
