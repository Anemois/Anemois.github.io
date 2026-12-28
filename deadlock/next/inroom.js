// The page in the 3D room: every object joined to its data and its paper, and all of them to the address bar,
// the keyboard and the back button. app.js loads this one only where the browser can draw 3D.

import { LEADS } from "./leads.js";
import { createOffice } from "./office/room.js";
import { createLabels } from "./office/labels.js";
import { createSounds } from "./office/sounds.js";
import { createDrawer } from "./drawer.js";
import { createDesk } from "./casedesk.js";
import { fileKind } from "./kinds.js";
import { createLineup } from "./heroline.js";
import { createReels } from "./reelroom.js";
import { createMapTable } from "./maptable.js";
import { createMatchTable } from "./matchtable.js";
import { createShelf } from "./shelfroom.js";
import { createWire } from "./wireroom.js";
import { createWanted } from "./wantedroom.js";
import { createTypewriter } from "./typeroom.js";
import { createCases } from "./cases.js";
import { shelfState } from "./data/items.js";
import { matchState, CASES } from "./data/matchaddress.js";
import { nameTab } from "./title.js";
import { ADDRESS, placeFromHash, searchFromHash, fileFromHash, queryFromHash, boardFromHash, listFromHash, upFrom } from "./address.js";
import { settleAddress } from "./settle.js";

const backButton = document.getElementById("back");
const homeLink = document.getElementById("site-home");
const sheetEl = document.getElementById("folder-sheet");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");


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


// Builds the room in `host` and opens the address in it. `age()` keeps the corner's age true. Gives refresh(),
// for when numbers came
export function openRoom({ host, caseFile, age }) {

    // a click on the cabinet or the desk goes there, the same as following its address; a
    // click on a lead follows it
    let visit = null, drawer = null, shelf = null;
    const follow = (lead) => visit?.(lead.place);
    const office = createOffice(host, {onPick: (name) => {

        if(name.startsWith("lead:"))
            return follow(LEADS.find((l) => l.id === name.slice(5)));
        if(name === office.place && (name === "lineup" || name === "projector" || name === "table" || name === "shelf" || name === "wire" || name === "wanted" || name === "typewriter"))
            return;
        // a click on the cabinet when you're already at it puts the cursor on the card
        if(name === "cabinet" && office.place !== "board" && office.place !== "desk")
            return drawer?.focus();
        visit?.(name);

    }});
    createLabels(document.getElementById("leads"), office, LEADS, follow);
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
    // the map table in the near corner, its tools over it (maptable.js); a match's Board lies on it (matchtable.js)
    const table = createMapTable({office, caseFile, root: document.getElementById("table")});
    window.officeTable = table;
    const matchBoard = createMatchTable({office, table, host: document.getElementById("table"), go,
        back: () => wired.leave(), plan: () => wired.turnTo(ADDRESS.table, {step: true})});
    const desk = createDesk({office, sheet: sheetEl, cover: document.getElementById("folder-cover"), go, named: () => nameTab(sheetEl),
        kinds: {player: fileKind("player", {caseFile, names: (id) => drawer.nameOf(id)}), hero: fileKind("hero", {caseFile}), match: fileKind("match", {caseFile, board: matchBoard}),
            item: fileKind("item", {caseFile, bagOf: (slug) => shelf?.bagOf(slug)})}});
    // the line-up of heroes on the right wall, and the list on its clipboard
    const lineup = createLineup({office, caseFile, root: document.getElementById("lineup"), sheet: document.getElementById("line-sheet"),
        go, reduced: () => reduced.matches, onPick: (id) => desk.ahead("hero", id)});
    // the projector on the left wall, its reels on the rack under the screen
    const reels = createReels({office, caseFile, root: document.getElementById("projector"), go, reduced: () => reduced.matches});
    // the evidence shelf on the right wall, a bag for every item (shelfroom.js)
    shelf = createShelf({office, caseFile, root: document.getElementById("shelf"), go, open: (address, from) => wired.openItem(address, from)});
    window.officeShelf = shelf;
    // the wire's table on the left wall: the pros' report comes out of the machine (wireroom.js)
    const wire = createWire({office, caseFile, root: document.getElementById("wire"), go, reduced: () => reduced.matches});
    // the wanted posters on the back wall left of the board (wantedroom.js)
    const wanted = createWanted({office, caseFile, root: document.getElementById("wanted"), go, reduced: () => reduced.matches,
        open: (id, from) => wired.openFile(id, from)});
    // the typewriter on its stand against the front wall: the patch notes on the sheet (typeroom.js)
    const typewriter = createTypewriter({office, caseFile, root: document.getElementById("typewriter"), go, reduced: () => reduced.matches});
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
    return { refresh: () => [lineup, desk, reels, table, shelf, wire, wanted, typewriter].forEach((x) => x?.refresh()) };

}
