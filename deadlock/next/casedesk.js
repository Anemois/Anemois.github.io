// The desk, joined up: a folder picked in the drawer is carried here and laid open, and the
// player's file is typed on its sheet, which is real HTML lined up with the paper in the room.
// The sheet says when the file came only in part, or not at all. Back puts the folder away.

import { loadPlayer } from "./data/players.js";
import { overviewPaper, waitingPaper, failedPaper } from "./papers/overview.js";
import { lineUp } from "./office/paper.js";

// nothing that names or sums up the player came: no profile, no history and no games
const nothingCame = (P) => !P || (P.missing.includes("profile") && P.missing.includes("history") && !P.games.length);


// `sheet`: the element lined up with the folder's sheet; `names(id)`: a name already known for
// that id (from the drawer's tab), shown while the file loads
export function createDesk({ office, caseFile, sheet, names = () => "" }) {

    const state = { id: null, asked: 0, status: "idle" };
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

            const hero = (h) => caseFile.lookups?.hero(h).name || `Hero ${h}`;
            sheet.innerHTML = overviewPaper(P, { hero, fallbackName: names(id) });
            say(P.missing.length ? "partial" : "ready");

        }
        focusSheet = true;
        office.render();

    }

    sheet.addEventListener("click", (e) => {

        if(e.target.closest(".retry") && state.id)
            load(state.id);

    });

    // after every frame: the sheet follows the folder's paper once the cover is open
    office.afterDraw.push(() => {

        const open = office.folder.open;
        const show = open > 0.6 && office.info.place === "desk";
        sheet.hidden = !show;
        if(!show)
            return;
        lineUp(sheet, office.folder.sheetSpots());
        sheet.style.opacity = Math.min(1, (open - 0.6) / 0.3).toFixed(2);
        if(focusSheet && open >= 1 && !office.info.moving) {

            focusSheet = false;
            sheet.querySelector("h2")?.focus({ preventScroll: true });

        }

    });

    return {
        // the address changed: `id` is the player the address names, or null away from the desk.
        // `from` is where the folder stood in the drawer (a world point) when it was picked there.
        show(id, { from = null, instant = false } = {}) {

            if(id == null) {

                office.folder.put({ instant });
                state.asked++;
                say("idle");
                state.id = null;
                return;

            }
            if(!office.folder.out || office.folder.moving)
                office.folder.take(from, { instant });
            if(id !== state.id || state.status === "failed")
                load(id);
            else
                focusSheet = true;

        },
        get status() {

            return state.status;

        },
    };

}
