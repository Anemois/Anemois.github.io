// The office page: draws the 3D office, or the plain list of leads when 3D isn't available.
// Each place in the room has an address (#/, #/players, #/players/<name>, #/desk, #/player/<id>);
// Back, Escape and the back button go up one step: the open folder goes back into its drawer, the
// open drawer shuts, then the camera returns to the board. The leads on the board are the menu: one walks to the cabinet, the
// others open today's pages until their stations are built. Add ?nogl to see the plain page.
// The snapshot and the API client come from casefile.js, loaded alongside the room.

import { LEADS } from "./leads.js";
import { openCaseFile } from "./casefile.js";
import { createDrawer } from "./drawer.js";
import { createDesk } from "./casedesk.js";

const officeHost = document.getElementById("office");
const plain = document.getElementById("plain");
const backButton = document.getElementById("back");
const leadNav = document.getElementById("leads");

// address -> place in the room, and back
const PLACES = {"": "board", "players": "cabinet", "desk": "desk", "player": "desk"};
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


// the place the address names (anything unknown is the board), and the name searched for in it
function placeFromHash() {

    return PLACES[location.hash.replace(/^#\/?/, "").split("/")[0]] ?? "board";

}


function searchFromHash() {

    const m = location.hash.match(/^#\/players\/(.+)$/);
    if(!m)
        return null;
    try {

        return decodeURIComponent(m[1]).trim() || null;

    }
    catch {

        return m[1];

    }

}


// the player whose file lies open on the desk
function playerFromHash() {

    const m = location.hash.match(/^#\/player\/(\d+)/);
    return m ? Number(m[1]) : null;

}


// where one step up from here leads: the folder goes back to the cabinet, the open drawer shuts,
// then back to the board
const upFrom = () => playerFromHash() != null || searchFromHash() != null ? ADDRESS.cabinet : ADDRESS.board;


// wire the office to the address bar, the keyboard and the back button
function connect(office, drawer, desk) {

    // where the picked folder stood in the drawer, for the next move to the desk
    let pickedFrom = null;
    const show = (instant) => {

        const place = placeFromHash();
        const text = searchFromHash();
        const player = playerFromHash();
        desk.show(player, {from: pickedFrom, instant: instant || reduced.matches, query: location.hash.split("?")[1] || ""});
        pickedFrom = null;
        // a lead lifted by the click that left the board lies back down
        if(place !== "board")
            office.hover(null);
        // an open drawer stays open while the address still names its search
        if(!(text != null && office.place === "drawer"))
            office.go(place, {instant: instant || reduced.matches});
        drawer.show(place, text, {instant});
        backButton.hidden = place === "board";
        backButton.innerHTML = player != null ? "&larr; Put the file away" : text != null ? "&larr; Shut drawer" : "&larr; Board";
        document.body.dataset.place = place;

    };
    // going somewhere adds a step to the history, so Back returns
    const visit = (place) => {

        if(place === placeFromHash())
            return;
        history.pushState({office: true}, "", ADDRESS[place]);
        show(false);

    };
    // one step up: undo our own step if there is one, otherwise replace the address
    const leave = () => {

        if(placeFromHash() === "board")
            return;
        if(history.state?.office)
            history.back();
        else {

            history.replaceState(null, "", upFrom());
            show(false);

        }

    };
    // a name typed on the drawer's card: a new step, or in place of the search already open
    const searchFor = (text) => {

        const to = "#/players/" + encodeURIComponent(text);
        if(location.hash === to)
            return drawer.retry();
        if(searchFromHash() != null)
            history.replaceState(history.state, "", to);
        else
            history.pushState({office: true}, "", to);
        show(false);

    };

    // a folder picked in the drawer: a new step to that player's file on the desk
    const openFile = (id, from) => {

        pickedFrom = from;
        history.pushState({office: true}, "", `#/player/${id}`);
        show(false);

    };

    window.addEventListener("hashchange", () => show(false));
    window.addEventListener("keydown", (e) => {

        // any key during a move finishes it first; Escape only does that, too
        if(office.moving || office.folder.moving) {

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
    return {visit, searchFor, openFile};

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
        let visit = null, drawer = null;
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
            // a click on the cabinet when you're already at it puts the cursor on the card
            if(name === "cabinet" && office.place !== "board" && office.place !== "desk")
                return drawer?.focus();
            visit?.(name);

        }});
        createLabels(leadNav, office, LEADS, follow);
        // the drawer: a folder picked there is carried to the desk and laid open
        const card = document.getElementById("drawer-card");
        let wired = null;
        drawer = createDrawer({office, caseFile, card, inside: document.getElementById("drawer-open"),
            reduced: () => reduced.matches, onPick: (id, {u, v}) => wired?.openFile(id, office.drawerPoint(u, v))});
        const desk = createDesk({office, caseFile, sheet: document.getElementById("folder-sheet"), cover: document.getElementById("folder-cover"), names: (id) => drawer.nameOf(id)});
        wired = connect(office, drawer, desk);
        visit = wired.visit;
        card.addEventListener("submit", (e) => {

            e.preventDefault();
            const text = card.querySelector("input").value.trim();
            if(text)
                wired.searchFor(text);

        });
        card.querySelector(".retry").addEventListener("click", () => drawer.retry());
        // for the browser test: frame and draw-call counts, the place and whether a move runs
        window.office = office.info;
        window.officeControl = office;
        window.officeDesk = desk;
        document.body.dataset.office = "ready";

    }
    catch(err) {

        console.error(err);
        showPlain();

    }

}


start();
