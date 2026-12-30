// The Deadlock page: draws the 3D office (inroom.js), or the same documents on a plain page when 3D isn't available (plain.js).
// Each place in the room has an address (#/, #/players, #/players/<name>, #/desk, #/player/<id>,
// #/heroes with ?rank= and ?view=table, #/board (the map table), #/items (the evidence shelf) with ?slot=, ?tier=, ?view=list, #/item/<name> (its record) with ?sort=, ?dir=,
// ?sort=, ?dir= and ?find=, #/pro (the wire) with ?c=, ?range=, ?sort=, ?dir=, ?hero=, #/leaderboard (the wanted wall) with ?region=, ?hero=, ?page=, #/patches (the typewriter) with ?p=, #/hero/<name> with ?rank=, #/matches with ?feed=, ?hero=
// and ?match=, #/match/<id> with the shelf it was picked on);
// Back, Escape and the back button go up one step: the open folder goes back into its drawer or to
// the hero who held it, the open drawer shuts, then the camera returns to the board. The leads on
// the board are the menu. Links from the flat site before the office open the same content
// (data/oldlinks.js). Add ?nogl to see the plain page.
// The numbers and the API client come from casefile.js, loaded alongside the room.
// This is the page's start: what draws the address, the room or the plain page, comes as a part of its own,
// and so does each kind of file (parts.js, kinds.js).

import { openCaseFile } from "./casefile.js";
import { showAge } from "./asof.js";
import { settleAddress } from "./settle.js";
import { part } from "./parts.js";
import { allKinds } from "./kinds.js";

// the scripts of files a visitor hasn't opened yet come this long after the page is there, and only once nothing
// it shows is on its way any more
const LATER = 1500;


// whether the Godot room can come at all: otherwise the plain page keeps its own layout
const canRoom = () => !!(window.WebGL2RenderingContext && window.DecompressionStream && !navigator.connection?.saveData);


// A phone with little memory: the room takes 160 MB of it, so there it comes only when it is asked for. Not every browser says how much there is;
// then a small old screen speaks for it
const smallPhone = () => matchMedia("(pointer: coarse)").matches && (navigator.deviceMemory ? navigator.deviceMemory <= 4 : Math.min(screen.width, screen.height) <= 375 && Math.max(screen.width, screen.height) <= 667);

// the button for it, beside the board
function offer(enter) {

    const button = Object.assign(document.createElement("button"), {type: "button", className: "enter", textContent: "3D room", title: "Show the room in 3D, 4 MB"});
    button.addEventListener("click", () => {

        button.disabled = true;
        button.textContent = "Coming…";
        enter().then(() => button.remove());

    });
    document.body.append(button);

}


// whether this browser can draw WebGL at all, without keeping the test context
function hasWebGL() {

    try {

        const c = document.createElement("canvas");
        const gl = c.getContext("webgl2") || c.getContext("webgl");
        gl?.getExtension("WEBGL_lose_context")?.loseContext();
        return !!gl;

    }
    catch {

        return false;

    }

}


// Did this engine and this room start here before? Then the browser most likely still has their files. If not, they are fetched as the first time (engine.js)
const HERE = "dl-engine", nameOf = (files) => `${files.wasm} ${files.pck}`;
const engineHere = (files) => {

    try {

        return localStorage.getItem(HERE) === nameOf(files);

    }
    catch {

        return false;

    }

};
const keepEngine = (files) => {

    try {

        localStorage.setItem(HERE, nameOf(files));

    }
    catch { /* asked for again later than it could be */ }

};


// This script comes as soon as it can, to ask for the numbers. The rest waits for the page and its styles,
// which are measured to lay the papers on the room
const pageReady = () => Promise.all([window.styled, document.readyState === "loading" && new Promise((r) => document.addEventListener("DOMContentLoaded", r, { once: true }))]);


async function start() {

    // the address's files load while the room builds; the page says what it has, for the tests
    let shown = null, age = null;
    const say = (f) => (document.body.dataset.data = f.info.status);
    const caseFile = openCaseFile({onChange: (f) => {

        if(!age)
            return;
        say(f);
        shown?.refresh();
        age();

    }});
    window.officeData = caseFile.info;
    // godot.html: the plain page's papers, with the Godot room behind them once the first one is typed. The first WebGL of a page starts
    // the browser's drawing (0.35 s on a slow machine), so there it is tried only once the papers are there
    const wants3D = !new URLSearchParams(location.search).has("nogl"), godot = wants3D && window.godot, with3D = wants3D && !godot && hasWebGL();
    const drawing = with3D ? part(() => import("./inroom.js")) : part(() => import("./plain.js"));
    drawing.catch(() => {});
    await pageReady();
    age = showAge(document.getElementById("as-of"), caseFile);
    say(caseFile);
    window.addEventListener("hashchange", () => say(caseFile));

    const host = document.getElementById("office"), root = document.getElementById("plain");
    // no 3D here, or not yet: the same documents on a plain page
    const flat = async () => {

        settleAddress(caseFile, () => shown?.show());
        // (godot.html: the board's still picture is in there)
        host.hidden = !window.godot;
        root.hidden = false;
        document.body.dataset.office = "plain";
        const { openPlain } = await part(() => import("./plain.js"));
        shown = openPlain({root, caseFile, room: !!godot && canRoom()});
        window.addEventListener("hashchange", () => {

            settleAddress(caseFile, () => shown.show());
            shown.show();

        });

    };
    if(!with3D) {

        await flat();
        // The engine and the room are asked for once the first paper can be read, so they never hold it up, and before the script
        // that starts them is here. Who has them from an earlier visit (engineHere) asks no line for them: then it is at once, and beside
        // the paper they are unpacked. The engine itself waits for the whole paper in any case (bridge.js)
        const walkIn = () => (engineHere(godot) ? Promise.resolve({cache: "only-if-cached", mode: "same-origin"}) : shown.typed.then(() => ({priority: "low"}))).then((how) => {

            const coming = Object.fromEntries(["wasm", "pck", "light", "skins"].map((k) => [k, fetch(godot[k], how)]));
            Object.values(coming).forEach((x) => x.catch(() => {}));
            if(how.priority && !hasWebGL())
                throw new Error("no WebGL");
            return part(() => import("./bridge.js")).then((m) => m.openRoom({host, files: godot, coming, whole: shown.whole, pages: shown, caseFile}));

        }).then((ear) => (keepEngine(godot), ear)).catch((e) => {

            console.warn("no room:", e.message);
            shown.desk?.close();

        });
        if(window.godot) {

            // the room's ear once it is there. Dust, cars and sounds come after everything else (air.js): after the room, or without one a while after the paper
            let ear = null;
            const enter = () => walkIn().then((x) => (ear = x)), small = godot && canRoom() && smallPhone();
            const first = small ? shown.whole : godot && canRoom() ? enter() : shown.whole;
            first.then((there) => setTimeout(() => part(() => import("./air.js")).then((m) => m.openAir({room: () => ear?.() || null})).catch(() => {}), there ? 300 : LATER));
            if(small)
                offer(enter);

        }

    }
    else
        try {

            shown = (await drawing).openRoom({host, caseFile, age});

        }
        catch(err) {

            console.error(err);
            await flat();

        }
    const { dataset } = document.body;
    const calm = () => ([dataset.data, dataset.file].includes("loading") ? setTimeout(calm, LATER) : allKinds({ art: !!window.godot }));
    setTimeout(calm, LATER);

}


start().catch((e) => {

    console.error(e);
    window.lost?.();

});
