// The filing cabinet's search, joined up: the label card on the top drawer is a real text field,
// the search runs on the data in casefile.js, and the answer goes into the drawer, which slides out
// with a folder per player found. A search that finds nobody opens an empty drawer with a slip; one
// that fails leaves the drawer stuck shut and stamps the card; a Steam id opens to one folder filed
// by number. Picking a folder hands it to the desk (casedesk.js), which lays that player's file open.

import { findPlayers } from "./data/players.js";
import { drawerPaper, CARD } from "./papers/folders.js";
import { lineUp } from "./office/paper.js";


// `card`: the form on the label; `inside`: the section lined up with the open drawer;
// `onPick(id)`: a folder was chosen
export function createDrawer({ office, caseFile, card, inside, onPick, reduced }) {

    const input = card.querySelector("input");
    const note = card.querySelector(".card-note");
    const retry = card.querySelector(".retry");
    // what the drawer holds now: the text it answers, and a count so a late answer can't overwrite a newer one
    const state = { text: null, answer: null, asked: 0, status: "idle" };
    let atRest = null, focusInside = false;

    const say = (status) => {

        state.status = status;
        card.dataset.status = status;
        document.body.dataset.drawer = status;
        note.textContent = status === "searching" ? CARD.searching : status === "failed" ? CARD.failed : "";
        retry.hidden = status !== "failed";
        input.readOnly = status === "searching";
        office.render();

    };

    // the folders, and the arrow keys between them
    const folders = () => [...inside.querySelectorAll(".folder")];
    // how many folders stand below the part of the drawer that shows, on a button at its foot that brings them up
    function countBelow() {

        const b = inside.querySelector(".below");
        if(!b)
            return;
        const foot = inside.scrollTop + inside.clientHeight;
        const n = folders().filter((f) => f.offsetTop + f.offsetHeight * 0.6 > foot - (b.hidden ? 0 : b.offsetHeight)).length;
        b.hidden = !n || foot >= inside.scrollHeight - 2;
        b.innerHTML = `${n} more below <span aria-hidden="true">&darr;</span>`;

    }
    inside.addEventListener("scroll", countBelow, { passive: true });
    inside.addEventListener("click", (e) => {

        if(e.target.closest(".below"))
            return inside.scrollBy({ top: inside.clientHeight * 0.75, behavior: reduced() ? "auto" : "smooth" });
        const f = e.target.closest(".folder");
        if(!f)
            return;
        // where the folder stands in the drawer, as shares of the open top, so the room can lift
        // that very folder out (the section's own layout, before it is bent onto the drawer)
        const u = (f.offsetLeft + f.offsetWidth / 2) / inside.offsetWidth;
        const v = (f.offsetTop - inside.scrollTop + f.offsetHeight / 2) / inside.offsetHeight;
        onPick(Number(f.dataset.id), { u: Math.max(0, Math.min(1, u)), v: Math.max(0, Math.min(1, v)) });

    });
    inside.addEventListener("keydown", (e) => {

        const list = folders();
        const at = list.indexOf(document.activeElement);
        if(at < 0 || !["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key))
            return;
        e.preventDefault();
        const next = e.key === "Home" ? 0 : e.key === "End" ? list.length - 1 : Math.max(0, Math.min(list.length - 1, at + (e.key === "ArrowDown" ? 1 : -1)));
        list[next].focus({ preventScroll: true });
        list[next].scrollIntoView({ block: "nearest" });

    });

    async function search(text, instant = false) {

        const asked = ++state.asked;
        state.text = text;
        input.value = text;
        say("searching");
        await caseFile.ready?.catch(() => {});
        const answer = await findPlayers(caseFile.api, text, { cache: caseFile.cache });
        if(asked !== state.asked)
            return;
        state.answer = answer;
        if(answer.kind === "failed" || answer.kind === "empty") {

            // the drawer catches on its lock and stays shut
            say(answer.kind === "failed" ? "failed" : "idle");
            office.drawer.open(false);
            if(answer.kind === "failed")
                office.drawer.rattle();
            office.go("cabinet", { instant: reduced() });
            return;

        }
        inside.innerHTML = drawerPaper(answer, text);
        inside.dataset.kind = answer.kind;
        say(answer.kind);
        office.drawer.open(true);
        if(instant || reduced())
            office.drawer.finish();
        office.go("drawer", { instant: instant || reduced() });
        // the first folder (or the slip) takes focus once it shows, so the keyboard carries on
        focusInside = true;
        office.render();

    }

    // after every frame: the card and the open drawer follow the room
    office.afterDraw.push(() => {

        const place = office.info.place;
        // the papers step aside while a folder is carried in front of them (HTML would show through)
        const here = (place === "cabinet" || place === "drawer") && !office.folder.moving;
        card.hidden = !here;
        const spots = here ? office.drawerSpots() : null;
        if(here)
            lineUp(card, spots.card);
        const open = office.drawer.amount;
        const showInside = here && open > 0.55 && state.answer && state.answer.kind !== "failed";
        inside.hidden = !showInside;
        if(showInside) {

            lineUp(inside, spots.inside);
            countBelow();
            inside.style.opacity = Math.min(1, (open - 0.55) / 0.35).toFixed(2);
            if(focusInside) {

                focusInside = false;
                (folders()[0] || inside.querySelector(".empty-drawer"))?.focus({ preventScroll: true });

            }

        }
        // arriving at the cabinet puts the cursor on the card, unless something else has focus
        const rest = here && !office.info.moving;
        if(rest && atRest !== place && place === "cabinet") {

            const a = document.activeElement;
            if(!a || a === document.body || a.closest("#leads") || inside.contains(a))
                input.focus({ preventScroll: true });

        }
        atRest = rest ? place : null;

    });

    return {
        // the address changed: `place` is board, cabinet or desk; `text` the search in the address
        show(place, text, { instant = false } = {}) {

            if(place !== "cabinet") {

                // left while it still searched: the late answer must not pull the camera back here
                if(state.status === "searching") {

                    state.asked++;
                    state.text = null;
                    say("idle");

                }
                office.drawer.open(false);
                return;

            }
            if(text == null) {

                // back at the closed drawer: it slides in, the card keeps what was typed
                office.drawer.open(false);
                if(state.status !== "searching")
                    say("idle");
                state.answer = null;
                state.text = null;
                return;

            }
            if(text !== state.text || !state.answer || state.answer.kind === "failed")
                search(text, instant);
            else {

                office.drawer.open(true);
                office.go("drawer", { instant: reduced() });

            }

        },
        retry: () => state.text && search(state.text),
        // the name on a folder's tab, for the desk to show while that file loads
        nameOf(id) {

            return state.answer?.players?.find((p) => p.id === id)?.name || "";

        },
        focus: () => input.focus({ preventScroll: true }),
        get status() {

            return state.status;

        },
    };

}
