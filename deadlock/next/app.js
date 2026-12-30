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


// whether this browser can draw WebGL at all, without keeping the test context
function hasWebGL() {

    if(new URLSearchParams(location.search).has("nogl"))
        return false;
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
    // godot.html: the plain page's papers, with the Godot room behind them once the first one is typed
    const has3D = hasWebGL(), godot = has3D && window.godot, with3D = has3D && !godot;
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
        if(godot && canRoom())
            shown.typed.then(() => part(() => import("./bridge.js"))).then((m) => m.openRoom({host, files: godot, whole: shown.whole, pages: shown, caseFile})).catch((e) => {

                console.warn("no room:", e.message);
                shown.desk?.close();

            });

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
