// The desk, joined up: a folder picked in the drawer is carried here and laid open, and the
// player's file is typed on its sheet, which is real HTML lined up with the paper in the room.
// The sheet says when the file came only in part, or not at all. Back puts the folder away.

import { loadPlayer } from "./data/players.js";
import { waitingPaper, failedPaper } from "./papers/overview.js";
import { filePaper } from "./papers/file/file.js";
import { coverCard } from "./papers/file/cover.js";
import { fileState, fileGames, SHEETS } from "./data/playerfile.js";
import { sheetExtra, NEEDS_MORE } from "./data/playerextra.js";
import { lineUp } from "./office/paper.js";

// nothing that names or sums up the player came: no profile, no history and no games
const nothingCame = (P) => !P || (P.missing.includes("profile") && P.missing.includes("history") && !P.games.length);


// `sheet`: the element lined up with the folder's sheet; `names(id)`: a name already known for
// that id (from the drawer's tab), shown while the file loads
// a phone's screen: the sheet is lifted off the folder to fill the view, and the cover's card stays in the room
const narrow = () => innerWidth < 640;
const ease = (t) => t * t * (3 - 2 * t);


// `cover`: the element lined up with the inside of the open front cover
export function createDesk({ office, caseFile, sheet, cover = null, names = () => "" }) {

    const state = { id: null, asked: 0, status: "idle", file: fileState(""), P: null, patches: [] };
    // the Analysis and Builds sheets' extra records, by player and address, so turning back is instant
    const extras = new Map();
    let focusSheet = false;

    const say = (status) => {

        state.status = status;
        document.body.dataset.file = status;

    };

    async function load(id) {

        const asked = ++state.asked;
        state.id = id;
        say("loading");
        sheet.innerHTML = waitingPaper(id, names(id));
        if(cover)
            cover.innerHTML = coverCard({id, history: []}, {fallbackName: names(id)});
        sheet.scrollTop = 0;
        await caseFile.ready?.catch(() => {});
        let P = null;
        try {

            P = await loadPlayer(caseFile.api, id, { cache: caseFile.cache });

        }
        catch {

            P = null;

        }
        if(asked !== state.asked)
            return;
        if(nothingCame(P)) {

            sheet.innerHTML = failedPaper(id, names(id));
            say("failed");

        }
        else {

            state.P = P;
            if(cover)
                cover.innerHTML = coverCard(P, {fallbackName: names(id)});
            // the patch list dates the Performance sheet's "patch by patch"; without it that part is left out
            state.patches = await (caseFile.cache?.live("patches", () => caseFile.api.get("/v1/patches")) ?? caseFile.api.get("/v1/patches")).catch(() => []);
            if(asked !== state.asked)
                return;
            type();
            say(P.missing.length ? "partial" : "ready");

        }
        focusSheet = true;
        office.render();

    }

    // type the file's current sheet; `turn` = the paper is turned over to it
    function type(turn = 0) {

        const H = (h) => caseFile.lookups?.hero(h) || { name: `Hero ${h}`, slug: String(h) };
        const I = (i) => caseFile.lookups?.item(i) || { name: `Item ${i}`, slug: String(i) };
        const key = `${state.id}${location.hash.replace(/^[^?]*/, "")}|${state.file.tab}`;
        const extra = extras.get(key);
        if(NEEDS_MORE.includes(state.file.tab) && extra === undefined)
            more(key);
        const focused = document.activeElement?.closest?.(".folder-sheet") ? document.activeElement.dataset.turn || (document.activeElement.matches("select") ? document.activeElement.getAttribute("aria-label") : null) : null;
        sheet.innerHTML = filePaper(state.P, state.file, { H, I, extra: extra || null, patches: state.patches, fallbackName: names(state.id) });
        sheet.dataset.sheet = state.file.tab;
        if(turn) {

            const page = sheet.querySelector(".page");
            page?.classList.add(turn > 0 ? "turn-next" : "turn-back");
            sheet.scrollTop = Math.min(sheet.scrollTop, sheet.querySelector(".index-tabs")?.offsetTop || 0);

        }
        // keep the keyboard where it was: on the tab or filter just used
        if(focused)
            sheet.querySelector(`[data-turn="${focused}"], select[aria-label="${focused}"]`)?.focus({ preventScroll: true });

    }

    // the records a sheet needs beyond the player's games; typed again when they come, if still wanted
    async function more(key) {

        extras.set(key, null);
        const P = state.P;
        let got = null;
        try {

            await caseFile.ready?.catch(() => {});
            got = await sheetExtra(state.file.tab, { S: caseFile.snapshot, api: caseFile.api, cache: caseFile.cache, P, rows: fileGames(P, state.file).rows, hero: state.file.hero });

        }
        catch {

            got = null;

        }
        // nothing came (no snapshot, a failed call): the sheet says the parts didn't come rather than wait
        extras.set(key, got || { failed: true, heroes: [], sets: [], wins: null, timing: null, repeats: { games: 0, list: [] } });
        if(state.P === P && `${state.id}${location.hash.replace(/^[^?]*/, "")}|${state.file.tab}` === key) {

            const top = sheet.scrollTop;
            type();
            sheet.scrollTop = top;

        }
        // a failed answer is shown once; the next visit to the sheet asks again
        if(!got)
            extras.delete(key);

    }

    // a tab or a filter: the address changes in place, so Back still puts the folder away
    const turnTo = (address) => {

        if(location.hash === address)
            return;
        // replaceState keeps the step's own state (so Back still knows it's ours); then the office reads the address
        history.replaceState(history.state, "", address);
        window.dispatchEvent(new HashChangeEvent("hashchange"));

    };

    sheet.addEventListener("click", (e) => {

        if(e.target.closest(".retry") && state.id)
            load(state.id);
        const tab = e.target.closest("a[data-turn]");
        if(tab && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {

            e.preventDefault();
            turnTo(tab.getAttribute("href"));

        }

    });
    sheet.addEventListener("change", (e) => {

        if(e.target.matches("select[data-filter]"))
            turnTo(e.target.value);

    });
    // left and right arrows on a tab turn to the sheet beside it
    sheet.addEventListener("keydown", (e) => {

        const tab = e.target.closest?.("a[data-turn]");
        if(!tab || (e.key !== "ArrowRight" && e.key !== "ArrowLeft"))
            return;
        const all = [...sheet.querySelectorAll("a[data-turn]")];
        const next = all[(all.indexOf(tab) + (e.key === "ArrowRight" ? 1 : all.length - 1)) % all.length];
        e.preventDefault();
        next.focus();
        turnTo(next.getAttribute("href"));

    });

    // after every frame: the sheet follows the folder's paper once the cover is open
    office.afterDraw.push(() => {

        const open = office.folder.open;
        const show = open > 0.6 && office.info.place === "desk";
        sheet.hidden = !show;
        if(cover)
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
        if(cover && !cover.hidden) {

            lineUp(cover, office.folder.sheetSpots("cover"));
            cover.style.opacity = fade.toFixed(2);

        }
        if(focusSheet && open >= 1 && !office.info.moving) {

            focusSheet = false;
            sheet.querySelector("h2")?.focus({ preventScroll: true });

        }

    });

    return {
        // the address changed: `id` is the player the address names, or null away from the desk.
        // `from` is where the folder stood in the drawer (a world point) when it was picked there.
        show(id, { from = null, instant = false, query = "" } = {}) {

            if(id == null) {

                office.folder.put({ instant });
                state.asked++;
                say("idle");
                state.id = null;
                return;

            }
            if(!office.folder.out || office.folder.moving)
                office.folder.take(from, { instant });
            const before = state.file;
            state.file = fileState(query);
            const order = (k) => SHEETS.findIndex((t) => t.k === k);
            if(id !== state.id || state.status === "failed")
                load(id);
            else if(state.P && JSON.stringify(before) !== JSON.stringify(state.file))
                type(Math.sign(order(state.file.tab) - order(before.tab)) || 1);
            else if(!state.P)
                return;
            else
                focusSheet = true;

        },
        get status() {

            return state.status;

        },
    };

}
