// The Godot room behind the papers (index.html), and the page's end of the line to it; bridge.gd is the other
// end and lists what is said. One message is one line of JSON. The page owns the address, the numbers and
// all text; the room knows places and things. Nothing on the page waits for it.
//
// The engine's loop runs only while something moves: the room says "still", and a message or another window
// size starts it again.

import { fetchEngine, startEngine, grey } from "./engine.js";
import { placeFromHash, fileFromHash } from "./address.js";
import { openCabinet } from "./cabinet.js";
import { openLineup, WAIT } from "./lineup.js";
import { objectStyles } from "./styles.js";

// seconds the room stands still when a match, an item or a player on the ladder is picked: the light closes in on the match and its reel begins to turn, the item comes forward
const THREADS = 0.28;
// a room that has all its files and still doesn't draw is given up for this visit
const PATIENCE = 15000;


// `files`: window.godot; `coming`: what of them is on its way already (app.js); `whole`: when the first paper is all in, as starting the engine holds the page up; `pages`: what
// openPlain gave, for the objects that show a page's document themselves. Done when the room is there, with its ear (null once it is gone), fails when it never will be
export async function openRoom({ host, files, coming, whole, pages, caseFile }) {

    // the line-up's wall and the projector have a picture of their own (godot/stations/): fetched when someone goes there, or is about to
    // (`pictures`: those that are here and not yet given to it)
    const own = {}, pictures = {}, dressed = new Set();
    const fetchOwn = (name) => (own[name] ||= grey(files[name]).then((bytes) => (pictures[name] = bytes)).catch(() => (own[name] = null)));
    if(files[placeFromHash()] && placeFromHash() !== "still")
        fetchOwn(placeFromHash());
    const [got] = await Promise.all([fetchEngine(files, coming), whole, objectStyles()]);
    // Godot looks its canvas up by this id
    const canvas = Object.assign(document.createElement("canvas"), { id: "room" });
    const clues = document.getElementById("clues");
    let engine = null, ear = null, place = null, gone = false, cabinet = null, lineup = null;
    // the walk under way begins or ends at the board
    let fromBoard = false;
    // the file whose folder lies on the desk, or is on its way there
    let lying = "";
    const { desk, film, table, rack, ladder, report, notes, play } = pages;
    // the engine is here, and takes what is put into it
    let stands = null;
    const there = new Promise((come) => (stands = come));

    const tell = (is, more) => {

        ear(JSON.stringify({ is, ...more }));
        engine?.run();

    };
    const go = (cut) => {

        const at = placeFromHash(), to = at === "cabinet" ? cabinet.place() : at;
        const file = at === "desk" ? fileFromHash() : null, key = file ? `${file.kind}/${file.key}` : "";
        // whose file goes from the line-up to the desk, or back into their hands
        const hero = /^hero\//.test(key || lying) && (place === "lineup" || to === "lineup") ? lineup.idOf((key || lying).slice(5)) : -1;
        // a match's goes from the projector to the desk, or back there
        const reel = /^match\//.test(key || lying) && (place === "projector" || to === "projector");
        // an item's comes from the shelf, from where the item stands
        const item = /^item\//.test(key || lying) && (place === "shelf" || to === "shelf");
        // and a player's from the wanted wall, from where they stand there
        const wanted = /^player\//.test(key || lying) && (place === "wanted" || to === "wanted");
        let wait = 0;
        if(key !== lying) {

            if(key) {

                if(hero >= 0 && !cut) {

                    lineup.pick(hero);
                    wait = WAIT;

                }
                if(reel && !cut) {

                    tell("thread", { at: film.pick(file.key) });
                    wait = THREADS;

                }
                const stood = cut ? null : item ? rack.pick(file.key) : wanted ? ladder.pick(file.key) : null;
                if(stood)
                    wait = THREADS;
                // (measured before anything of it is hidden)
                tell("open", { ...desk.spots(), cut, from: file.kind === "player" && !wanted ? cabinet.folderOf(file.key) : -1, line: hero, reel, item, wanted, stood });
                if(!cut)
                    desk.carry(wait);

            }
            else {

                if(hero >= 0)
                    lineup.back(hero);
                if(reel)
                    film.back(lying.slice(6));
                tell("shut", { cut, back: to === "drawer", line: hero, reel, item, wanted, stood: item ? rack.back(lying.slice(5)) : wanted ? ladder.back() : null });

            }
            lying = key;

        }
        if(to === "lineup" || to === "projector")
            dress(to);
        if(to === place)
            return;
        delete document.body.dataset.at;
        document.body.toggleAttribute("data-walk", !cut);
        // the leads stay in sight as long as the board does, but a folder in hand has to be before them
        fromBoard = !cut && [place, to].includes("board");
        clues.classList.toggle("stay", fromBoard && ![place, to].includes("desk"));
        tell("go", { place: place = to, cut, wait });

    };
    const dress = async (what) => {

        const bytes = !dressed.has(what) && await fetchOwn(what);
        await there;
        if(!bytes || dressed.has(what) || gone)
            return;
        dressed.add(what);
        own[what] = pictures[what] = null;
        engine.put(what, bytes);
        tell("dress", { what });

    };
    // whoever points at the heroes, the matches or the map is about to go there
    const point = (e) => {

        const what = { heroes: "lineup", matches: "projector" }[e.target.closest?.("[data-clue]")?.dataset.clue];
        if(what)
            dress(what);
        if(what === "projector")
            film.come();
        if(e.target.closest?.("[data-clue=board]"))
            table.come();
        if(e.target.closest?.("[data-clue=items]"))
            rack.come();
        if(e.target.closest?.("[data-clue=leaderboard]"))
            ladder.come();
        if(e.target.closest?.("[data-clue=pro]"))
            report.come();
        if(e.target.closest?.("[data-clue=patches]"))
            notes.come();

    };
    // a walk is ended by any click or key
    const hurry = () => document.body.hasAttribute("data-walk") && tell("skip");
    const hands = [[clues, "pointerover", point], [clues, "focusin", point], [window, "pointerdown", hurry], [window, "keydown", hurry]];
    const walk = () => go(matchMedia("(prefers-reduced-motion: reduce)").matches);
    const wake = () => {

        engine.run();
        // (what lies at the same share of the window is not told again)
        cabinet.lay();
        lineup.lay();
        if(lying)
            tell("spots", desk.spots());

    };
    const close = () => {

        gone = true;
        engine?.stop();
        window.removeEventListener("hashchange", walk);
        window.removeEventListener("resize", wake);
        for(const [on, what, hand] of hands)
            on.removeEventListener(what, hand);
        canvas.remove();
        pages.lend("players", null);
        pages.lend("heroes", null);
        cabinet.close();
        lineup.close();
        film.room(null);
        table.room(null);
        rack.room(null);
        ladder.room(null);
        report.room(null);
        notes.room(null);
        play.room(null);
        desk.close();
        pages.clues.rest();
        delete document.body.dataset.at;
        document.body.dataset.room = "gone";

    };

    try {

        cabinet = openCabinet({ caseFile, tell, go: walk, ranks: files.ranks });
        lineup = openLineup({ caseFile, tell, turn: pages.turn });
        await new Promise((arrived, fail) => {

            // the picture of the place the address names, if it is here already: the room's first picture has it then
            const at = placeFromHash(), with_ = own[at] && !dressed.has(at) && pictures[at] ? { [at]: pictures[at] } : {};
            Object.keys(with_).forEach((what) => (dressed.add(what), own[what] = null));
            // `drawn`: the first picture is; `first`: where the camera stood by then
            let drawn = false, first = null;
            const hears = {
                // before the first picture
                begin() {

                    film.room(tell);
                    table.room(tell);
                    rack.room(tell);
                    ladder.room(tell);
                    report.room(tell);
                    notes.room(tell);
                    play.room(tell);
                    go(true);
                    for(const what in with_)
                        tell("dress", { what });
                    if(place === "lineup")
                        lineup.ahead();

                },
                ready() {

                    drawn = true;
                    if(first)
                        hears.arrived(first);

                },
                arrived(m) {

                    if(!drawn)
                        return void (first = m);
                    document.body.dataset.at = m.place;
                    document.body.removeAttribute("data-walk");
                    if(m.place === "board")
                        pages.clues.rest();
                    arrived();

                },
                board: (m) => fromBoard && document.body.hasAttribute("data-walk") && pages.clues.lay(m.at),
                papers: (m) => cabinet.lay(m),
                line: (m) => lineup.lay(m),
                film: (m) => film.lay(m),
                map: (m) => (table.lay(m), play.lay(m)),
                rack: (m) => rack.lay(m),
                wall: (m) => ladder.lay(m),
                report: (m) => report.lay(m),
                notes: (m) => notes.lay(m),
                case: (m) => desk.lay(m),
                still: () => engine?.stop(),
            };
            window.room = { listen: (callback) => (ear = callback, hears.begin()), hear: (line) => {

                const message = JSON.parse(line);
                hears[message.is]?.(message);

            } };
            canvas.addEventListener("webglcontextlost", () => (fail(new Error("the graphics card dropped the room")), close()));
            // a tab nobody looks at draws nothing, and that isn't the room's fault
            const patience = () => setTimeout(() => (document.hidden ? document.addEventListener("visibilitychange", patience, { once: true }) : fail(new Error("the room didn't draw in time"))), PATIENCE);
            patience();
            host.append(canvas);
            startEngine(got, canvas, with_).then((e) => {

                engine = e;
                stands();
                if(gone)
                    e.stop();

            }, fail);

        });

    }
    catch(e) {

        close();
        throw e;

    }
    // the engine makes its canvas a stop for the Tab key, but there is nothing in it to read or press
    canvas.tabIndex = -1;
    window.addEventListener("hashchange", walk);
    window.addEventListener("resize", wake);
    for(const [on, what, hand] of hands)
        on.addEventListener(what, hand);
    document.body.dataset.room = "ready";
    pages.lend("players", cabinet);
    // (not out from under someone who has read on in the list: they get the wall when they come next)
    if(scrollY < 60 || placeFromHash() !== "lineup")
        pages.lend("heroes", lineup);
    else
        window.addEventListener("hashchange", () => gone || pages.lend("heroes", lineup), { once: true });

    return () => (gone ? null : tell);

}
