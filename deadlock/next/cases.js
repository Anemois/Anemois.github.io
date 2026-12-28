// The open cases joined up: the list this browser keeps (data/cases.js), a label on each folder in
// the desk's rack (office/stations/cases.js), and what picking one does. Shown only at the board.

import { openCases, CASES_KEY } from "./data/cases.js";
import { casesPaper } from "./papers/cases.js";
import { lineUp } from "./office/paper.js";

const plainClick = (e) => !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.button;


// `root`: the <nav> of labels; `open(address, i)`: the folder at place i was picked
export function createCases({ office, root, open }) {

    let list = [], typed = "", slots = 0;
    // the case whose folder is out of the rack, and the one the keyboard goes back to
    let out = null;

    function read() {

        slots = office.cases.slots;
        list = openCases().slice(0, slots);
        const html = list.length ? casesPaper(list) : "";
        // typed again only when it changed, so the keyboard stays on the folder it was on
        if(html !== typed) {

            const at = root.contains(document.activeElement) ? document.activeElement.getAttribute("href") : null;
            root.innerHTML = typed = html;
            if(at)
                root.querySelector(`[href="${CSS.escape(at)}"]`)?.focus({preventScroll: true});

        }
        office.cases.set(list.length, list.findIndex((c) => c.path === out));

    }

    const link = (e) => e.target.closest?.(".cs-case");
    const point = (e) => office.cases.point(link(e) ? Number(link(e).dataset.i) : -1);
    root.addEventListener("pointerover", (e) => e.pointerType === "mouse" && point(e));
    root.addEventListener("pointerleave", () => office.cases.point(-1));
    root.addEventListener("focusin", point);
    root.addEventListener("focusout", () => office.cases.point(-1));
    root.addEventListener("click", (e) => {

        const a = link(e);
        if(!a || !plainClick(e))
            return;
        e.preventDefault();
        const i = Number(a.dataset.i);
        out = list[i].path;
        office.cases.point(-1);
        open(a.getAttribute("href"), i);

    });
    // another tab opened a file
    window.addEventListener("storage", (e) => (e.key === CASES_KEY || e.key === null) && read());

    // after every frame: each label on its folder's strip, while the camera rests at the board
    office.afterDraw.push(() => {

        if(office.cases.slots !== slots)
            read();
        const here = office.info.place === "board" && !office.info.moving && !office.folder.moving && list.length > 0;
        root.classList.toggle("away", !here);
        if(!here)
            return;
        const spots = office.cases.spots();
        lineUp(root.querySelector(".cs-title"), spots.lip);
        root.querySelectorAll(".cs-case").forEach((a, i) => lineUp(a, spots.folders[i]));

    });
    read();

    return {
        // the address changed; back at the board the newest file stands on top
        show(place) {

            if(place === "board")
                read();

        },
    };

}
