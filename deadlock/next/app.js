// The office page: draws the 3D office, or the plain list of leads when 3D isn't available.
// Each place in the room has an address (#/, #/players, #/desk); Back, Escape and the back
// button return to the board. The leads on the board are the menu: one walks to the cabinet, the
// others open today's pages until their stations are built. Add ?nogl to see the plain page.
// The snapshot and the API client come from casefile.js, loaded alongside the room.

import { LEADS } from "./leads.js";
import { openCaseFile } from "./casefile.js";

const officeHost = document.getElementById("office");
const plain = document.getElementById("plain");
const backButton = document.getElementById("back");
const leadNav = document.getElementById("leads");

// address -> place in the room, and back
const PLACES = {"": "board", "players": "cabinet", "desk": "desk"};
const ADDRESS = {board: "#/", cabinet: "#/players", desk: "#/desk"};
const reduced = matchMedia("(prefers-reduced-motion: reduce)");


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


function showPlain() {

    officeHost.hidden = true;
    plain.hidden = false;
    document.body.dataset.office = "plain";

}


// the place the address names; anything unknown is the board
function placeFromHash() {

    const key = location.hash.replace(/^#\/?/, "").split("/")[0];
    return PLACES[key] ?? "board";

}


// wire the office to the address bar, the keyboard and the back button
function connect(office) {

    const show = (instant) => {

        const place = placeFromHash();
        // a lead lifted by the click that left the board lies back down
        if(place !== "board")
            office.hover(null);
        office.go(place, {instant: instant || reduced.matches});
        backButton.hidden = place === "board";
        document.body.dataset.place = place;

    };
    // going somewhere adds a step to the history, so Back returns
    const visit = (place) => {

        if(place === placeFromHash())
            return;
        history.pushState({office: true}, "", ADDRESS[place]);
        show(false);

    };
    // back to the board: undo our own step if there is one, otherwise replace the address
    const leave = () => {

        if(placeFromHash() === "board")
            return;
        if(history.state?.office)
            history.back();
        else {

            history.replaceState(null, "", ADDRESS.board);
            show(false);

        }

    };

    window.addEventListener("hashchange", () => show(false));
    window.addEventListener("keydown", (e) => {

        // any key during a move finishes it first; Escape only does that, too
        if(office.moving) {

            office.finish();
            if(e.key === "Escape")
                e.preventDefault();
            return;

        }
        if(e.key === "Escape")
            leave();

    });
    backButton.addEventListener("click", leave);
    show(true);
    return visit;

}


async function start() {

    // the snapshot loads while the room builds; the page says which it has, for the tests
    const caseFile = openCaseFile({onChange: (f) => {

        document.body.dataset.data = f.info.status;

    }});
    window.officeData = caseFile.info;
    if(!hasWebGL())
        return showPlain();
    try {

        const [{ createOffice }, { createLabels }] = await Promise.all([import("./office/room.js"), import("./office/labels.js")]);
        // a click on the cabinet or the desk goes there, the same as following its address; a
        // click on a lead follows it
        let visit = null;
        const follow = (lead) => {

            if(lead.place)
                return visit?.(lead.place);
            // the lead lifts for a moment, so a tap shows what it hit, then today's page opens
            office.hover(lead.id);
            setTimeout(() => location.assign(lead.href), 160);

        };
        const office = createOffice(officeHost, {onPick: (name) => {

            if(name.startsWith("lead:"))
                return follow(LEADS.find((l) => l.id === name.slice(5)));
            visit?.(name);

        }});
        createLabels(leadNav, office, LEADS, follow);
        visit = connect(office);
        // for the browser test: frame and draw-call counts, the place and whether a move runs
        window.office = office.info;
        window.officeControl = office;
        document.body.dataset.office = "ready";

    }
    catch(err) {

        console.error(err);
        showPlain();

    }

}


start();
