// The Godot room behind the papers (godot.html), and the page's end of the line to it; bridge.gd is the other
// end and lists what is said. One message is one line of JSON. The page owns the address, the numbers and
// all text; the room knows places and things. Nothing on the page waits for it.
//
// The engine's loop runs only while something moves: the room says "still", and a message or another window
// size starts it again.

import { fetchEngine, startEngine, grey } from "./engine.js";
import { placeFromHash, fileFromHash } from "./address.js";
import { openCabinet } from "./cabinet.js";
import { openLineup, WAIT } from "./lineup.js";

// the style of what shows papers of its own beside the desk (css/room.css)
const styles = () => new Promise((come, fail) => document.head.append(Object.assign(document.createElement("link"),
    { rel: "stylesheet", href: window.roomStyle, onload: come, onerror: () => fail(new Error("the room's style didn't come")) })));
// a room that has all its files and still doesn't draw is given up for this visit
const PATIENCE = 15000;


// `files`: window.godot; `whole`: when the first paper is all in, as starting the engine holds the page up; `pages`: what
// openPlain gave, for the objects that show a page's document themselves. Done when the room is there, fails when it never will be
export async function openRoom({ host, files, whole, pages, caseFile }) {

    // the line-up's wall is a picture of its own (godot/stations/lineup/): fetched when someone goes there, or is about to
    let wall = null;
    const fetchWall = () => (wall ||= grey(files.lineup).catch(() => (wall = null)));
    if(placeFromHash() === "lineup")
        fetchWall();
    const [got] = await Promise.all([fetchEngine(files), whole, styles()]);
    // Godot looks its canvas up by this id
    const canvas = Object.assign(document.createElement("canvas"), { id: "room" });
    const clues = document.getElementById("clues");
    // `over`: the lead under the pointer or finger, `out`: the one the room holds out
    let engine = null, ear = null, place = null, gone = false, over = "", out = "", cabinet = null, lineup = null;
    // the file whose folder lies on the desk, or is on its way there
    let lying = "";
    const { desk } = pages;
    // the engine is here, and the room in it hears
    let stands = null, heard = false;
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
        let wait = 0;
        if(key !== lying) {

            if(key) {

                if(hero >= 0 && !cut) {

                    lineup.pick(hero);
                    wait = WAIT;

                }
                // (measured before anything of it is hidden)
                tell("open", { ...desk.spots(), cut, from: file.kind === "player" ? cabinet.folderOf(file.key) : -1, line: hero });
                if(!cut)
                    desk.carry(wait);

            }
            else {

                if(hero >= 0)
                    lineup.back(hero);
                tell("shut", { cut, back: to === "drawer", line: hero });

            }
            lying = key;

        }
        if(to === "lineup")
            dress();
        if(to === place)
            return;
        delete document.body.dataset.at;
        document.body.toggleAttribute("data-walk", !cut);
        out = "";
        tell("go", { place: place = to, cut, wait });

    };
    let dressed = false;
    const dress = async () => {

        const bytes = !dressed && await fetchWall();
        await there;
        if(!bytes || dressed || gone)
            return;
        dressed = true;
        wall = null;
        engine.put("lineup", bytes);
        tell("dress");

    };
    // the lead under the pointer, or else the keyboard's, comes out of the board
    const point = () => {

        const now = document.body.dataset.at === "board" ? over || clues.querySelector(":focus-visible")?.dataset.clue || "" : "";
        if(now !== out)
            tell("lead", { id: out = now });
        if(now === "heroes")
            dress();

    };
    const pointed = (e) => {

        over = e.type === "pointerover" ? e.target.closest(".clue")?.dataset.clue || "" : "";
        point();

    };
    // a walk is ended by any click or key
    const hurry = () => document.body.hasAttribute("data-walk") && tell("skip");
    const hands = [[clues, "pointerover", pointed], [clues, "pointerout", pointed], [clues, "focusin", point], [clues, "focusout", () => setTimeout(point)],
        [window, "pointerdown", hurry], [window, "keydown", hurry]];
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
        desk.close();
        delete document.body.dataset.at;
        document.body.dataset.room = "gone";

    };

    try {

        cabinet = openCabinet({ caseFile, tell, go: walk });
        lineup = openLineup({ caseFile, tell, turn: pages.turn });
        await new Promise((arrived, fail) => {

            const hears = {
                // the first picture is drawn: to where the address is by now
                ready() {

                    heard = true;
                    if(engine)
                        stands();
                    go(true);

                },
                arrived(m) {

                    document.body.dataset.at = m.place;
                    document.body.removeAttribute("data-walk");
                    arrived();
                    point();

                },
                papers: (m) => cabinet.lay(m),
                line: (m) => lineup.lay(m),
                case: (m) => desk.lay(m),
                still: () => engine?.stop(),
            };
            window.room = { listen: (callback) => (ear = callback), hear: (line) => {

                const message = JSON.parse(line);
                hears[message.is]?.(message);

            } };
            canvas.addEventListener("webglcontextlost", () => (fail(new Error("the graphics card dropped the room")), close()));
            // a tab nobody looks at draws nothing, and that isn't the room's fault
            const patience = () => setTimeout(() => (document.hidden ? document.addEventListener("visibilitychange", patience, { once: true }) : fail(new Error("the room didn't draw in time"))), PATIENCE);
            patience();
            host.append(canvas);
            startEngine(got, canvas).then((e) => {

                engine = e;
                if(heard)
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
    point();

}
