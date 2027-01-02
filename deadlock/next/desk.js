// The desk of index.html (godot/stations/desk/): an open file is a sheet and the inside of its cover, laid over the window at
// a size good to read. This page says where they lie (css/desk.css); the room opens its folder right under them, so
// nothing moves on the page when the room comes in later, or never. On its way the paper is bent onto the folder as the room
// carries it (lay.js), and can be read as soon as the cover is off it.

import { layOn } from "./lay.js";

// the room has this long to lay a folder open: then the paper is there without it
const PATIENCE = 1700;
const plainClick = (e) => !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.button;


// `file`: the box of `sheet` and `cover`, which `pages` types on (pages.js); `go(address)`: opens it in place of the one there is; `back()`: one
// step back; `said(status)` and `typed()`: told of every change of the file. Until the room comes the papers lie on a dark page
export function openDesk({ file, sheet, cover, pages, go, back, said, typed }) {

    const { classList } = document.documentElement;
    const link = Object.assign(document.createElement("button"), { type: "button", className: "desk-back" });
    const name = Object.assign(document.createElement("p"), { className: "desk-name" });
    name.setAttribute("aria-hidden", "true");
    file.prepend(link, name);
    // `carried`: the folder is on its way; `focus`: the heading takes the keyboard once it can be read
    const state = { open: false, carried: false, focus: false, gone: false };
    let patience = 0;

    const readable = () => {

        const on = document.activeElement, name = file.querySelector("h2");
        if(!state.focus || (state.carried && !name?.closest(".folder-sheet, .folder-cover").classList.contains("laid")))
            return;
        // (not out of the hand of someone who is on the pages already)
        if(!on || on === link || !file.contains(on))
            name?.focus({ preventScroll: true });
        state.focus = false;

    };
    // the paper lies where the style has it
    const settle = () => {

        clearTimeout(patience);
        state.carried = false;
        file.classList.remove("carried");
        sheet.style.transform = cover.style.transform = "";
        readable();

    };

    link.addEventListener("click", back);
    file.addEventListener("click", (e) => {

        const a = e.target.closest("a[href^='#/']");
        // a tab, a filter or a sort stays in this file, so Back still puts it away; another file is a step, and a match's Board
        if(!a || !plainClick(e) || fileOf(a.getAttribute("href")) !== fileOf(location.hash) || /[?&]tab=board/.test(a.getAttribute("href")))
            return;
        e.preventDefault();
        go(a.getAttribute("href"));

    });
    // left and right on a tab turn to the sheet beside it
    file.addEventListener("keydown", (e) => {

        const tab = e.target.closest?.("a[data-turn]"), by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if(!tab || !by)
            return;
        const all = [...(tab.closest("nav") || file).querySelectorAll("a[data-turn]")], next = all.at((all.indexOf(tab) + by) % all.length);
        e.preventDefault();
        next.focus();
        go(next.getAttribute("href"));

    });


    return {
        sheet, cover, scroller: sheet,
        say: said, clear: pages.clear,
        focus() {

            state.focus = true;
            readable();

        },
        // `turn`: turned over to another sheet; otherwise the pages stay where they were scrolled
        type(html, { turn = 0, name: which = "" } = {}) {

            const top = sheet.scrollTop, beside = cover.scrollTop;
            pages.type(html, which);
            sheet.scrollTop = turn ? Math.min(top, pages.from) : top;
            cover.scrollTop = beside;
            if(turn)
                sheet.querySelector(".page")?.classList.add(turn > 0 ? "turn-next" : "turn-back");
            readable();
            typed();

        },
        // a file lies here now, or none. `title`: what its tab says; `label`: where Back leads
        show(open, { title = "", label = "" } = {}) {

            state.open = open && !state.gone;
            classList.toggle("at-desk", state.open);
            if(!state.open)
                return settle();
            name.textContent = title;
            link.textContent = `← ${label}`;

        },
        // where its papers lie, as shares of the window: x, y, width, height. No cover where there is no space for one
        spots() {

            const box = (el) => (el.offsetWidth ? [el.offsetLeft / innerWidth, el.offsetTop / innerHeight, el.offsetWidth / innerWidth, el.offsetHeight / innerHeight] : null);
            return { sheet: box(sheet), cover: box(cover) };

        },
        // the room begins to carry the folder here, after `wait` seconds: until it is open there is nothing to read
        carry(wait) {

            clearTimeout(patience);
            state.carried = true;
            for(const el of [sheet, cover, name])
                el.classList.remove("laid");
            file.classList.add("carried");
            patience = setTimeout(settle, PATIENCE + wait * 1000);

        },
        // where the room has them by now (`case`, bridge.gd)
        lay(m) {

            if(!state.open)
                return;
            layOn(name, m.tab);
            if(!state.carried)
                return;
            if(m.rest)
                return settle();
            layOn(sheet, m.sheet);
            layOn(cover, m.cover);
            readable();

        },
        // the room is gone, or never comes: the plain page's layout
        close() {

            state.gone = true;
            this.show(false);
            link.remove();
            name.remove();
            this.scroller = null;

        },
    };

}


const fileOf = (hash) => hash.split("?")[0];
