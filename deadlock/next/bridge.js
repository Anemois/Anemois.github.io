// The Godot room behind the papers (godot.html), and the page's end of the line to it; bridge.gd is the other
// end and lists what is said. One message is one line of JSON. The page owns the address, the numbers and
// all text; the room knows places and things. Nothing on the page waits for it.
//
// The engine's loop runs only while something moves: the room says "still", and a message or another window
// size starts it again.

import { fetchEngine, startEngine } from "./engine.js";
import { placeFromHash } from "./address.js";

// a room that has all its files and still doesn't draw is given up for this visit
const PATIENCE = 15000;


// `files`: window.godot; `whole`: when the first paper is all in, as starting the engine holds the page up. Done when the room is there, fails when it never will be
export async function openRoom({ host, files, whole }) {

    if(!window.WebGL2RenderingContext || !window.DecompressionStream || navigator.connection?.saveData)
        return;
    const [got] = await Promise.all([fetchEngine(files), whole]);
    // Godot looks its canvas up by this id
    const canvas = Object.assign(document.createElement("canvas"), { id: "room" });
    let engine = null, ear = null, place = null, gone = false;

    const tell = (is, more) => {

        ear(JSON.stringify({ is, ...more }));
        engine?.run();

    };
    const go = (cut) => {

        const to = placeFromHash();
        if(to !== place)
            tell("go", { place: place = to, cut });

    };
    const walk = () => go(matchMedia("(prefers-reduced-motion: reduce)").matches);
    const wake = () => engine.run();
    const close = () => {

        gone = true;
        engine?.stop();
        window.removeEventListener("hashchange", walk);
        window.removeEventListener("resize", wake);
        canvas.remove();
        document.body.dataset.room = "gone";

    };

    try {

        await new Promise((there, fail) => {

            const hears = {
                // the first picture is drawn: to where the address is by now
                ready: () => go(true),
                arrived(m) {

                    document.body.dataset.at = m.place;
                    there();

                },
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
    document.body.dataset.room = "ready";

}
