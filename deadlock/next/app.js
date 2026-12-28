// The Deadlock page: draws the 3D office, or the same documents on a plain page when 3D isn't available (plain.js).
// Each place in the room has an address (#/, #/players, #/players/<name>, #/desk, #/player/<id>,
// #/heroes with ?rank= and ?view=table, #/board (the map table), #/items (the evidence shelf) with ?slot=, ?tier=, ?view=list, #/item/<name> (its record) with ?sort=, ?dir=,
// ?sort=, ?dir= and ?find=, #/pro (the wire) with ?c=, ?range=, ?sort=, ?dir=, ?hero=, #/leaderboard (the wanted wall) with ?region=, ?hero=, ?page=, #/patches (the typewriter) with ?p=, #/hero/<name> with ?rank=, #/matches with ?feed=, ?hero=
// and ?match=, #/match/<id> with the shelf it was picked on);
// Back, Escape and the back button go up one step: the open folder goes back into its drawer or to
// the hero who held it, the open drawer shuts, then the camera returns to the board. The leads on
// the board are the menu. Links from the flat site before the office open the same content
// (data/oldlinks.js). Add ?nogl to see the plain page.
// The numbers and the API client come from casefile.js, loaded alongside the room.

import { LEADS } from "./leads.js";
import { openCaseFile } from "./casefile.js";
import { createDrawer } from "./drawer.js";
import { createDesk } from "./casedesk.js";
import { playerKind } from "./playerdesk.js";
import { heroKind } from "./herodesk.js";
import { matchKind } from "./matchdesk.js";
import { itemKind } from "./itemdesk.js";
import { createLineup } from "./heroline.js";
import { createReels } from "./reelroom.js";
import { createMapTable } from "./maptable.js";
import { createMatchTable } from "./matchtable.js";
import { createShelf } from "./shelfroom.js";
import { createWire } from "./wireroom.js";
import { createWanted } from "./wantedroom.js";
import { createTypewriter } from "./typeroom.js";
import { shelfState, shelfAddress } from "./data/items.js";
import { matchState, matchAddress, backSheet } from "./data/matchfile.js";
import { CASES } from "./match/board.js";
import { lineState, lineAddress } from "./data/heroline.js";
import { heroState } from "./data/herofile.js";
import { reelState, reelAddress } from "./data/reels.js";
import { forward } from "./data/oldlinks.js";
import { createCases } from "./cases.js";
import { nameTab } from "./title.js";
import { openPlain } from "./plain.js";
import { showAge } from "./asof.js";

const officeHost = document.getElementById("office");
const plain = document.getElementById("plain");
const backButton = document.getElementById("back");
const homeLink = document.getElementById("site-home");
const leadNav = document.getElementById("leads");
const sheetEl = document.getElementById("folder-sheet");

// address -> place in the room, and back
const PLACES = {"": "board", "players": "cabinet", "desk": "desk", "player": "desk", "heroes": "lineup", "hero": "desk", "matches": "projector", "match": "desk", "board": "table", "items": "shelf", "item": "desk", "pro": "wire", "leaderboard": "wanted", "patches": "typewriter"};
const ADDRESS = {board: "#/", cabinet: "#/players", desk: "#/desk", lineup: "#/heroes", projector: "#/matches", table: "#/board", shelf: "#/items", wire: "#/pro", wanted: "#/leaderboard", typewriter: "#/patches"};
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


function showPlain(caseFile) {

    officeHost.hidden = true;
    plain.hidden = false;
    document.body.dataset.office = "plain";
    return openPlain({root: plain, caseFile});

}


// An old link's address is changed in place for today's; `show` runs once more if the name it
// searched for turns out to be a hero's.
function settleAddress(caseFile, show = () => {}) {

    const {to, name} = forward(location.hash, location.search);
    if(to)
        history.replaceState(history.state, "", to);
    if(!name)
        return;
    const at = location.hash;
    caseFile.ready.then(() => {

        const id = caseFile.lookups?.heroByName(name);
        if(id == null || location.hash !== at)
            return;
        history.replaceState(history.state, "", `#/hero/${encodeURIComponent(caseFile.lookups.hero(id).slug)}`);
        show();

    });

}


// the place the address names (anything unknown is the board), and the name searched for in it
function placeFromHash() {

    // a match's Board lies on the map table
    if(boardFromHash())
        return "table";
    return PLACES[location.hash.replace(/^#\/?/, "").split(/[/?]/)[0]] ?? "board";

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


// the file that lies open on the desk: a player's by id, a hero's by name, a match's by id (a wrong
// one is still a match's file, which says so)
function fileFromHash() {

    const [, kind, key] = location.hash.match(/^#\/(player|hero|match|item)\/([^?]+)/) || [];
    if(kind === "match")
        return {kind, key, query: queryFromHash()};
    if(kind === "player")
        return /^\d+/.test(key) ? {kind, key: parseInt(key, 10), query: queryFromHash()} : null;
    try {

        return kind ? {kind, key: decodeURIComponent(key).toLowerCase(), query: queryFromHash()} : null;

    }
    catch {

        return null;

    }

}


const queryFromHash = () => location.hash.split("?")[1] || "";


// a match's file open on its Board (#/match/<id>?tab=board)
const boardFromHash = () => /^#\/match\/[^?]+\?(.*&)?tab=board(&|$)/.test(location.hash);


// the full list of heroes held up at the line-up: the rank it is at, or null
function listFromHash() {

    const s = lineState(queryFromHash());
    return placeFromHash() === "lineup" && s.list ? s.rank : null;

}


// where one step up from here leads: the folder goes back to where it is kept (the cabinet, or the
// line-up at the same rank), the open drawer shuts, the hero list is hung back up, then the board
function upFrom() {

    const file = fileFromHash();
    if(file?.kind === "hero")
        return lineAddress({rank: heroState(file.query).rank});
    if(file?.kind === "match" && boardFromHash()) {

        const q = matchState(file.query);
        return matchAddress(file.key, q, {tab: backSheet(q), p: q.p, tu: q.tu, dm: q.dm});

    }
    if(file?.kind === "match")
        return reelAddress(reelState(file.query));
    if(file?.kind === "item")
        return ADDRESS.shelf;
    if(listFromHash() != null)
        return lineAddress({rank: listFromHash()});
    if(placeFromHash() === "shelf" && shelfState(queryFromHash()).list)
        return shelfAddress({...shelfState(queryFromHash()), list: false});
    return file || searchFromHash() != null ? ADDRESS.cabinet : ADDRESS.board;

}


// wire the office to the address bar, the keyboard and the back button
function connect(caseFile, age, office, drawer, desk, lineup, reels, table, matchBoard, shelf, wire, wanted, typewriter, cases) {

    // where the picked folder stood in the drawer, for the next move to the desk
    let pickedFrom = null, pickedCase = null;
    const show = (instant) => {

        const place = placeFromHash();
        const text = searchFromHash();
        const file = fileFromHash();
        lineup.hold(file?.kind === "hero" ? file.key : null, file?.query);
        desk.show(file, {from: pickedFrom, place: pickedCase, instant: instant || reduced.matches});
        pickedFrom = pickedCase = null;
        // a lead lifted by the click that left the board lies back down
        if(place !== "board")
            office.hover(null);
        // an open drawer stays open while the address still names its search
        if(!(text != null && office.place === "drawer"))
            office.go(place, {instant: instant || reduced.matches});
        drawer.show(place, text, {instant});
        lineup.show(place === "lineup", queryFromHash(), {instant});
        reels.show(place === "projector", queryFromHash());
        table.show(place === "table");
        shelf.show(place === "shelf", queryFromHash());
        wire.show(place === "wire", queryFromHash());
        wanted.show(place === "wanted", queryFromHash());
        typewriter.show(place === "typewriter", queryFromHash());
        matchBoard.show(boardFromHash());
        cases.show(place);
        nameTab(sheetEl);
        backButton.hidden = place === "board";
        age();
        document.body.dataset.data = caseFile.info.status;
        homeLink.hidden = place !== "board";
        backButton.innerHTML = boardFromHash() ? `&larr; Back to ${CASES[matchState(queryFromHash()).c]?.[0].toLowerCase() || "the file"}` : listFromHash() != null || (place === "shelf" && shelfState(queryFromHash()).list) ? "&larr; Hang the list up" : file?.kind === "item" ? "&larr; Put the bag back" : file ? "&larr; Put the file away" : text != null ? "&larr; Shut drawer" : "&larr; Board";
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

    // an address inside a place: a new step, or in place of the one we're at (a filter)
    const turnTo = (address, {step}) => {

        if(location.hash === address)
            return;
        if(step)
            history.pushState({office: true}, "", address);
        else
            history.replaceState(history.state, "", address);
        show(false);

    };

    window.addEventListener("hashchange", () => {

        settleAddress(caseFile, () => show(false));
        show(false);

    });
    window.addEventListener("keydown", (e) => {

        // any key during a move finishes it first; Escape only does that, too
        if(office.moving || office.folder.moving || (office.line.moving && e.key === "Escape")) {

            office.finish();
            if(e.key === "Escape")
                e.preventDefault();
            return;

        }
        if(e.key === "Escape")
            leave();

    });
    backButton.addEventListener("click", leave);
    settleAddress(caseFile, () => show(true));
    show(true);
    // a bag picked at the shelf: a new step to its record, the bag carried from `from` (a world point)
    const openItem = (address, from) => {

        pickedFrom = from;
        history.pushState({office: true}, "", address);
        show(false);

    };

    // an open case picked on the desk: a new step to its file, the folder carried from place i of the rack
    const openCase = (address, i) => {

        pickedCase = i;
        history.pushState({office: true}, "", address);
        show(false);

    };

    return {visit, searchFor, openFile, openItem, openCase, turnTo, leave};

}


async function start() {

    // the address's files load while the room builds; the page says what it has, for the tests
    let page = null, lineup = null, desk = null, reels = null, table = null, shelf = null, wire = null, wanted = null, typewriter = null, age = null;
    const say = (f) => (document.body.dataset.data = f.info.status);
    const caseFile = openCaseFile({onChange: (f) => {

        say(f);
        lineup?.refresh();
        desk?.refresh();
        reels?.refresh();
        table?.refresh();
        shelf?.refresh();
        wire?.refresh();
        wanted?.refresh();
        typewriter?.refresh();
        page?.refresh();
        age?.();

    }});
    age = showAge(document.getElementById("as-of"), caseFile);
    window.officeData = caseFile.info;
    window.addEventListener("hashchange", () => say(caseFile));
    // no 3D here: the same documents on a plain page
    const flat = () => {

        settleAddress(caseFile, () => page?.show());
        page = showPlain(caseFile);
        window.addEventListener("hashchange", () => {

            settleAddress(caseFile, () => page.show());
            page.show();

        });

    };
    if(!hasWebGL())
        return flat();
    try {

        const [{ createOffice }, { createLabels }, { createSounds }] = await Promise.all([import("./office/room.js"), import("./office/labels.js"), import("./office/sounds.js")]);
        // a click on the cabinet or the desk goes there, the same as following its address; a
        // click on a lead follows it
        let visit = null, drawer = null;
        const follow = (lead) => visit?.(lead.place);
        const office = createOffice(officeHost, {onPick: (name) => {

            if(name.startsWith("lead:"))
                return follow(LEADS.find((l) => l.id === name.slice(5)));
            if(name === office.place && (name === "lineup" || name === "projector" || name === "table" || name === "shelf" || name === "wire" || name === "wanted" || name === "typewriter"))
                return;
            // a click on the cabinet when you're already at it puts the cursor on the card
            if(name === "cabinet" && office.place !== "board" && office.place !== "desk")
                return drawer?.focus();
            visit?.(name);

        }});
        createLabels(leadNav, office, LEADS, follow);
        // the room's sounds: a switch in the corner, off until pressed
        const soundButton = document.getElementById("air-sound");
        soundButton.hidden = false;
        const sounds = createSounds(soundButton);
        office.onGo = (place) => sounds.arrive(place);
        office.onTick = (running) => sounds.tick(running);
        window.officeSounds = sounds.state;
        // the drawer: a folder picked there is carried to the desk and laid open
        const card = document.getElementById("drawer-card");
        let wired = null;
        drawer = createDrawer({office, caseFile, card, inside: document.getElementById("drawer-open"),
            reduced: () => reduced.matches, onPick: (id, {u, v}) => wired?.openFile(id, office.drawerPoint(u, v))});
        const go = (address, how) => wired.turnTo(address, how);
        let heroes = null;
        // the map table in the near corner, its tools over it (maptable.js); a match's Board lies on it (matchtable.js)
        table = createMapTable({office, caseFile, root: document.getElementById("table")});
        window.officeTable = table;
        const matchBoard = createMatchTable({office, table, host: document.getElementById("table"), go,
            back: () => wired.leave(), plan: () => wired.turnTo(ADDRESS.table, {step: true})});
        desk = createDesk({office, sheet: sheetEl, cover: document.getElementById("folder-cover"), go, named: () => nameTab(sheetEl),
            kinds: {player: playerKind({caseFile, names: (id) => drawer.nameOf(id)}), hero: (d) => (heroes = heroKind({caseFile})(d)), match: matchKind({caseFile, board: matchBoard}),
                item: itemKind({caseFile, bagOf: (slug) => shelf?.bagOf(slug)})}});
        // the line-up of heroes on the right wall, and the list on its clipboard
        lineup = createLineup({office, caseFile, root: document.getElementById("lineup"), sheet: document.getElementById("line-sheet"),
            go, reduced: () => reduced.matches, onPick: (id) => heroes.ahead(id)});
        // the projector on the left wall, its reels on the rack under the screen
        reels = createReels({office, caseFile, root: document.getElementById("projector"), go, reduced: () => reduced.matches});
        // the evidence shelf on the right wall, a bag for every item (shelfroom.js)
        shelf = createShelf({office, caseFile, root: document.getElementById("shelf"), go, open: (address, from) => wired.openItem(address, from)});
        window.officeShelf = shelf;
        // the wire's table on the left wall: the pros' report comes out of the machine (wireroom.js)
        wire = createWire({office, caseFile, root: document.getElementById("wire"), go, reduced: () => reduced.matches});
        // the wanted posters on the back wall left of the board (wantedroom.js)
        wanted = createWanted({office, caseFile, root: document.getElementById("wanted"), go, reduced: () => reduced.matches,
            open: (id, from) => wired.openFile(id, from)});
        // the typewriter on its stand against the front wall: the patch notes on the sheet (typeroom.js)
        typewriter = createTypewriter({office, caseFile, root: document.getElementById("typewriter"), go, reduced: () => reduced.matches});
        // the files opened lately, in the rack on the desk (cases.js)
        const cases = createCases({office, root: document.getElementById("cases"), open: (address, i) => wired.openCase(address, i)});
        wired = connect(caseFile, age, office, drawer, desk, lineup, reels, table, matchBoard, shelf, wire, wanted, typewriter, cases);
        window.officeMatch = matchBoard;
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
        flat();

    }

}


start();
