// The desk, joined up: a file carried here in the folder is laid open, its sheet and the inside of
// its cover are real HTML lined up with the paper in the room, and Back puts the folder away. What
// is typed on them comes from the file's own kind (kinds.js): playerdesk.js, herodesk.js, matchdesk.js or itemdesk.js.

import { lineUp } from "./office/paper.js";

// a phone's screen: the sheet is lifted off the folder to fill the view, and the cover's card stays in the room
const narrow = () => innerWidth < 640;
const ease = (t) => t * t * (3 - 2 * t);
const plainClick = (e) => !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.button;


// `sheet`, `cover`: the elements lined up with the folder's sheet and the inside of its front cover;
// `kinds`: name -> (desk) => a file: {home, label, show(key, query), leave(), retry()}, where `home`
// is where its folder is kept ("cabinet" or "line"); `go(address, {step})` changes the address
// `named()`: what the sheet is headed may have changed
export function createDesk({ office, sheet, cover, kinds, go, named = () => {} }) {

    const state = { kind: null, key: null, status: "idle" };
    let focusSheet = false;

    // what a file's kind gets to work with
    const desk = {
        sheet, cover,
        // what scrolls when a file is read: the sheet here, the window on the plain page
        scroller: sheet,
        say(status) {

            state.status = status;
            document.body.dataset.file = status;
            named();

        },
        // the heading takes the keyboard once the folder lies open
        focus() {

            focusSheet = true;
            office.render();

        },
        // Types `html` on the sheet. `turn`: the paper is turned over to it (1 on, -1 back);
        // otherwise it stays where it was scrolled. The keyboard stays on the tab or filter in use,
        // and what was unfolded by hand stays so.
        type(html, { turn = 0, name = "" } = {}) {

            const a = document.activeElement?.closest?.(".folder-sheet") ? document.activeElement : null;
            const keep = a && (a.dataset.turn ? `[data-turn="${a.dataset.turn}"]` : a.dataset.copy ? `[data-copy="${a.dataset.copy}"]` : a.matches("select") ? `select[aria-label="${a.getAttribute("aria-label")}"]` : a.matches("h2") ? "h2" : null);
            const top = sheet.scrollTop, folds = new Map([...sheet.querySelectorAll("details[data-build]")].map((d) => [d.dataset.build, d.open]));
            sheet.innerHTML = html;
            sheet.dataset.sheet = name;
            for(const d of sheet.querySelectorAll("details[data-build]"))
                d.open = folds.get(d.dataset.build) ?? d.open;
            sheet.scrollTop = turn ? Math.min(top, sheet.querySelector(".index-tabs")?.offsetTop || 0) : top;
            if(turn)
                sheet.querySelector(".page")?.classList.add(turn > 0 ? "turn-next" : "turn-back");
            if(keep)
                sheet.querySelector(keep)?.focus({ preventScroll: true });

        },
    };
    const files = Object.fromEntries(Object.entries(kinds).map(([k, make]) => [k, make(desk)]));

    // a build id, copied for the game's own build browser; the button says so for a moment
    async function copy(b) {

        const text = b.dataset.copy;
        try {

            await navigator.clipboard.writeText(text);
            b.textContent = "Copied";

        }
        catch {

            // no clipboard here: the id is selected instead, ready to copy by hand
            const id = b.parentElement.querySelector("b");
            getSelection().selectAllChildren(id);
            b.textContent = "Selected";

        }
        setTimeout(() => (b.textContent = "Copy"), 1600);

    }

    sheet.addEventListener("click", (e) => {

        if(e.target.closest(".retry"))
            return files[state.kind]?.retry();
        const b = e.target.closest("button[data-copy]");
        if(b)
            return copy(b);
        const a = e.target.closest("a[href^='#/']");
        if(!a || !plainClick(e))
            return;
        // a tab changes the address in place, so Back still puts the folder away; another file is a step
        e.preventDefault();
        go(a.getAttribute("href"), { step: !a.dataset.turn });

    });
    // a player picked on the cover's list changes the address in place too
    cover.addEventListener("click", (e) => {

        const a = e.target.closest("a[data-pick]");
        if(!a || !plainClick(e))
            return;
        e.preventDefault();
        go(a.getAttribute("href"), { step: false });

    });
    sheet.addEventListener("change", (e) => {

        if(e.target.matches("select[data-filter]"))
            go(e.target.value, { step: false });

    });
    // left and right arrows on a tab turn to the sheet beside it
    sheet.addEventListener("keydown", (e) => {

        const tab = e.target.closest?.("a[data-turn]");
        if(!tab || (e.key !== "ArrowRight" && e.key !== "ArrowLeft"))
            return;
        // only among the tabs of the same row: a sheet's own stretch tabs turn among themselves
        const all = [...(tab.closest("nav") || sheet).querySelectorAll("a[data-turn]")];
        const next = all[(all.indexOf(tab) + (e.key === "ArrowRight" ? 1 : all.length - 1)) % all.length];
        e.preventDefault();
        next.focus();
        go(next.getAttribute("href"), { step: false });

    });

    // after every frame: the sheet follows the folder's paper once the cover is open
    office.afterDraw.push(() => {

        const open = office.folder.open;
        const show = open > 0.6 && office.info.place === "desk";
        sheet.hidden = !show;
        cover.hidden = !show || narrow();
        if(!show)
            return;
        const fade = Math.min(1, (open - 0.6) / 0.3);
        let spots = office.folder.sheetSpots();
        // on a phone the paper on the desk is too small to read: it is picked up and held to fill the view
        if(narrow() && !spots.some((p) => p.behind)) {

            const t = ease(Math.min(1, (open - 0.6) / 0.4));
            const top = 64, side = 8, bottom = 8;
            const want = [{x: side, y: top}, {x: innerWidth - side, y: top}, {x: innerWidth - side, y: innerHeight - bottom}, {x: side, y: innerHeight - bottom}];
            spots = spots.map((p, i) => ({x: p.x + (want[i].x - p.x) * t, y: p.y + (want[i].y - p.y) * t}));

        }
        lineUp(sheet, spots);
        sheet.style.opacity = fade.toFixed(2);
        if(!cover.hidden) {

            lineUp(cover, office.folder.sheetSpots("cover"));
            cover.style.opacity = fade.toFixed(2);

        }
        if(focusSheet && open >= 1 && !office.info.moving) {

            focusSheet = false;
            sheet.querySelector("h2")?.focus({ preventScroll: true });

        }

    });

    return {
        // the address changed: `file` is {kind, key, query} for the file it names, or null away from
        // the desk. `from`: where the folder stood in the drawer (a world point) when it was picked there;
        // `place`: its place in the rack when it was picked from the open cases
        show(file, { from = null, place = null, instant = false } = {}) {

            const before = state.kind, was = state.key;
            state.kind = file?.kind || null;
            state.key = file?.key ?? null;
            if(before && before !== state.kind)
                files[before].leave();
            if(!file) {

                office.folder.put({ instant });
                desk.say("idle");
                return;

            }
            const f = files[file.kind];
            // an item's bag comes with its file: {i, name, mark, from}, where it stood on the shelf
            const bag = f.bag?.(file.key) || null;
            if(!office.folder.out || office.folder.moving)
                office.folder.take(from || bag?.from, { instant, home: place != null ? "cases" : f.home, place, bag });
            // one file laid in place of another, the folder still on the desk
            else if((before && before !== file.kind) || (bag && file.key !== was))
                office.folder.swap({ instant, home: f.home, bag });
            sheet.setAttribute("aria-label", `${f.label}'s file`);
            cover.setAttribute("aria-label", `${f.label}'s card`);
            f.show(file.key, file.query);

        },
        // numbers came, or newer ones did
        refresh() {

            files[state.kind]?.refresh?.();

        },
        // a file about to be opened, asked for early
        ahead: (kind, id) => files[kind].ahead(id),
        get status() {

            return state.status;

        },
    };

}
