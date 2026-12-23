// Plays AneZ with friends in headless browsers over a local relay: one hosts, one to three join with ?room=CODE.
//
//   node games/anez/godot/test/friends.mjs "steps" [--guests 1] [--host "dev=night2&bus"] [--guest "bot"]
//        [--size 640x360] [--out folder] [--relay no]
//
// steps are those of dev/godot/play.mjs (tab 1 is the host, tab 2 the first guest), and also
//   leave <n>      closes player n's page        both <name>    a picture of every player, one right after the other
//   hide <n>       player n looks at another tab for five seconds; their game has to go on
//   keep <key>     holds a key down for the rest of the test
//   wake           starts the relay now (with --relay no)
// The host opens with ?host, everybody with ?trace. At the end it compares where host and guests had the bodies at
// the same steps. It fails (exit 1) on script errors, a room that never opens, or bodies in other places.

import {spawn} from "node:child_process";
import {fileURLToPath} from "node:url";
import {launch, openGame, perform} from "../../../../dev/godot/play.mjs";


const args = process.argv.slice(2);
const option = (name, otherwise) => {

    const at = args.indexOf(`--${name}`);

    return at < 0 ? otherwise : args.splice(at, 2)[1];

};

const guests = Number(option("guests", 1));
const hostQuery = option("host", "dev=night2&bot&calm");
const guestQuery = option("guest", "bot");
const size = option("size", "640x360").split("x").map(Number);
const out = option("out", "/tmp/godot-shots");
const relay = option("relay", "yes") === "yes";
const steps = args[0] ?? "wait 15; both fight";

const site = await launch({relay});
const newContext = site.browser.newContext.bind(site.browser);

// a headless tab never really hides, so every page gets a switch that does to it what a browser does
site.browser.newContext = async options => {

    const context = await newContext(options);

    await context.addInitScript(hideable);

    return context;

};

const pages = [];
const names = ["host", "guest", "guest2", "guest3"];
const problems = [];
let late = null;


try{

    pages.push(await openGame(site, "anez", {size, query: `host&trace&${hostQuery}`}));

    if(relay)
        await join();

    for(const step of steps.split(";").map(part => part.trim()).filter(Boolean))
        await take(step);

    compare(await Promise.all(pages.map(page => page?.evaluate(() => window.anezTrace ?? {}))));

}
catch(error){

    problems.push(error.message);

}

problems.push(...pages.flatMap((page, i) => (page?.problems ?? []).map(text => `${names[i]}: ${text}`)));
await site.close();
late?.kill();

if(problems.length){

    console.log(`${problems.length} problem(s):\n` + [...new Set(problems)].slice(0, 20).join("\n"));
    process.exit(1);

}

console.log("friends: no errors");


async function join(){

    await pages[0].waitForFunction(() => window.anezRoom, null, {timeout: 25000});

    const code = await pages[0].evaluate(() => window.anezRoom);

    console.log(`room ${code}`);

    for(let i = 0; i < guests; i++)
        pages.push(await openGame(site, "anez", {size, query: `room=${code}&trace&${guestQuery}`}));

}


async function take(step){

    const [what, value] = step.split(/\s+/);
    const page = pages[Number(value) - 1];

    if(what === "leave"){

        problems.push(...page.problems);
        await page.context().close();
        pages[Number(value) - 1] = null;

    }
    else if(what === "both"){

        for(let i = 0; i < pages.length; i++)
            if(pages[i])
                await perform([pages[i]], `shot ${value}-${names[i]}`, out);

    }
    else if(what === "hide")
        await lookAway(page, names[Number(value) - 1]);
    else if(what === "keep")
        await pages[take.tab ?? 0].keyboard.down(value);
    else if(what === "wake"){

        late = spawn(process.execPath, [fileURLToPath(new URL("../../../../server/server.js", import.meta.url))], {stdio: "ignore"});
        await join();

    }
    else{

        // play.mjs keeps its own idea of the current tab, so it is told again each time
        if(what === "tab")
            take.tab = Number(value) - 1;

        await perform([pages[take.tab ?? 0]], what === "tab" ? "wait 0" : step, out);

    }

}


function hideable(){

    const real = window.requestAnimationFrame.bind(window);
    const held = [];
    let hidden = false;

    window.requestAnimationFrame = back => real(time => hidden ? held.push(back) : back(time));

    Object.defineProperty(document, "hidden", {get: () => hidden});
    Object.defineProperty(document, "visibilityState", {get: () => hidden ? "hidden" : "visible"});

    window.anezHide = on => {

        hidden = on;
        document.dispatchEvent(new Event("visibilitychange"));

        if(!on)
            held.splice(0).forEach(back => back(performance.now()));

    };

}


async function lookAway(page, name){

    const last = () => page.evaluate(() => Math.max(0, ...Object.keys(window.anezTrace ?? {}).map(Number)));

    await page.evaluate(() => window.anezHide(true));
    await page.waitForTimeout(500);

    const before = await last();

    await page.waitForTimeout(5000);

    const during = await last() - before;

    await page.evaluate(() => window.anezHide(false));
    await page.waitForTimeout(2000);

    const after = await last() - before - during;

    console.log(`${name} looked away: ${during} steps in 5 s, then ${after} in 2 s`);

    if(during < 15 || after < 1)
        problems.push(`${name}'s game stops in a hidden tab`);

}


// Bodies at the same step of the host's world, on both screens.
function compare([host, ...others]){

    others.forEach((guest, i) => {

        if(!host || !guest)
            return;

        const far = [];
        let people = 0;

        for(const step of Object.keys(guest).filter(step => host[step])){

            for(const [uid, [x, z]] of Object.entries(guest[step].bodies)){

                const there = host[step].bodies[uid];

                if(there)
                    far.push(Math.hypot(x - there[0], z - there[1]));

            }

            const [mine, theirs] = [guest[step].people["0"], host[step].people["0"]];

            if(mine && theirs)
                people = Math.max(people, Math.hypot(mine[0] - theirs[0], mine[1] - theirs[1]));

        }

        far.sort((a, b) => a - b);

        const at = part => far[Math.floor((far.length - 1) * part)]?.toFixed(2);

        console.log(`${names[i + 1]}: ${far.length} bodies compared, half within ${at(0.5)} m, 99 % within ${at(0.99)} m, worst ${at(1)} m; the host's place off by ${people.toFixed(2)} m at most`);

        if(!far.length || far[Math.floor((far.length - 1) * 0.99)] > 1)
            problems.push(`${names[i + 1]} does not see the same crowd`);

    });

}
