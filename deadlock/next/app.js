// The office page: draws the 3D office, or the plain list of leads when 3D isn't available.
// Each place in the room has an address (#/, #/players, #/desk); Back, Escape and the back
// button return to the board. Add ?nogl to the address to see the plain page on purpose.

const officeHost = document.getElementById("office");
const plain = document.getElementById("plain");
const backButton = document.getElementById("back");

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

    if(!hasWebGL())
        return showPlain();
    try {

        const { createOffice } = await import("./office/room.js");
        // a click on the cabinet or the desk goes there, the same as following its address
        let visit = null;
        const office = createOffice(officeHost, {onPick: (name) => visit?.(name)});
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
