// The typewriter, joined up: the typing stand against the front wall (stations/typewriter.js). The
// patch picked (the newest when you arrive) is on the sheet in the machine, typed in with a short
// animation that a click or a key skips; the older patches lean on the copy holder beside it, and
// picking one feeds it in. The sheet and the slips are real HTML lined up with their papers in the
// room. Hero and item names on the sheet open their files in the office.

import { openPatches, firstOf, patchState, patchAddress, patchNames } from "./data/patches.js";
import { NEEDS } from "./data/names.js";
import { sheetPaper, pilePaper } from "./papers/patches.js";
import { lineUp } from "./office/paper.js";

const plainClick = (e) => !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.button;
// how far below the top of the screen the sheet's visible part ends, so the Back button stays clear
const MARGIN = 56;
// the lines typed one after another; the rest come with the last of them
const TYPED = 22;


// `root`: the section over the typewriter; `go(address, {step})`: change the address
export function createTypewriter({ office, caseFile, root, go, reduced }) {

    root.innerHTML = `<h2 class="sr-only" tabindex="-1">The typewriter: the patch notes</h2>` +
        `<article class="tw-sheet" aria-label="The patch in the typewriter"><div class="tw-page" tabindex="0" aria-live="polite"></div></article>` +
        `<button type="button" class="tw-more" aria-expanded="false">Older patches</button>` +
        `<nav class="tw-pile" aria-label="Older patches"></nav>`;
    const $ = (s) => root.querySelector(s);
    const sheet = $(".tw-sheet"), page = $(".tw-page"), pile = $(".tw-pile"), more = $(".tw-more");
    const state = { here: false, address: patchState(""), list: null, failed: "", asked: 0, typed: "", from: null, focusNext: false, feedNext: false };


    // the patch list; a failed ask says so
    async function load() {

        const n = ++state.asked;
        state.failed = "";
        try {

            const list = await openPatches(caseFile);
            if(n !== state.asked)
                return;
            state.list = list;
            state.from = caseFile.see(NEEDS.patches).S;

        }
        catch(err) {

            if(n !== state.asked)
                return;
            state.list = null;
            state.failed = err?.message || "no answer";

        }
        // standing at the machine already: it types now; still walking: it types on arrival
        const there = !root.classList.contains("away");
        if(there)
            state.feedNext = false;
        type({ feed: there });

    }


    // the skip: every line out at once and the machine still
    function skip() {

        if(!page.classList.contains("typing"))
            return;
        page.classList.remove("typing");
        office.typewriter.stop();

    }


    // put the address's patch on the sheet and the pile on the holder; `feed` rolls it in and types
    function type({ feed }) {

        const L = caseFile.lookups;
        const list = state.list;
        let html;
        if(state.failed)
            html = `<p class="nothing" role="status">Could not load the patch notes (${state.failed.replace(/[<>&"]/g, "")}).</p><button type="button" class="retry">Try again</button>`;
        else if(!list)
            html = `<p class="nothing" role="status">Rolling in the paper…</p>`;
        else if(!list.length)
            html = `<p class="nothing" role="status">No patch notes came in.</p>`;
        else
            html = sheetPaper(list[Math.min(state.address.p ?? firstOf(list), list.length - 1)], L ? patchNames(L) : null);
        pile.innerHTML = list?.length ? pilePaper(list, Math.min(state.address.p ?? firstOf(list), list.length - 1)) : "";
        more.hidden = !list?.length;
        if(html === state.typed && !feed)
            return;
        page.innerHTML = html;
        state.typed = html;
        page.scrollTop = 0;
        page.querySelectorAll("li").forEach((li, i) => li.style.setProperty("--i", Math.min(i, TYPED)));
        page.classList.remove("typing");
        if(feed && list?.length && !reduced()) {

            void page.offsetWidth;
            page.classList.add("typing");
            office.typewriter.feed();

        }

    }


    // the sheet over the platen, up to near the top of the screen; the slips on the holder
    office.afterDraw.push(() => {

        const at = state.here && office.info.place === "typewriter" && !office.info.moving;
        if(root.classList.contains("away") === at) {

            root.classList.toggle("away", !at);
            root.inert = !at;
            if(at && state.feedNext && (state.list || state.failed)) {

                state.feedNext = false;
                type({ feed: true });

            }

        }
        if(!at)
            return;
        // the typing is over once the machine stops
        if(page.classList.contains("typing") && !office.typewriter.feeding)
            setTimeout(() => !office.typewriter.feeding && page.classList.remove("typing"), 120);
        const full = office.typewriter.spots();
        const foot = (full.sheet[2].y + full.sheet[3].y) / 2, head = (full.sheet[0].y + full.sheet[1].y) / 2;
        const share = Math.max(0.1, Math.min(1, (foot - MARGIN) / Math.max(1, foot - head)));
        const s = share < 1 ? office.typewriter.spots(share) : full;
        lineUp(sheet, s.sheet);
        // a narrow screen frames the sheet alone: the pile opens from a button at the foot instead
        const narrow = innerWidth < innerHeight;
        root.classList.toggle("narrow", narrow);
        if(narrow) {

            pile.style.transform = pile.style.width = pile.style.height = "";

        }
        else {

            lineUp(pile, s.pile);
            root.classList.remove("open");
            more.setAttribute("aria-expanded", "false");

        }
        if(state.focusNext) {

            state.focusNext = false;
            (matchMedia("(hover: hover)").matches ? page : $("h2")).focus({ preventScroll: true });

        }

    });


    // a click or a key while it types skips the typing; Escape is left to the office (it goes back)
    page.addEventListener("pointerdown", skip);
    root.addEventListener("keydown", (e) => e.key !== "Escape" && e.key !== "Tab" && skip());
    more.addEventListener("click", () => {

        const open = root.classList.toggle("open");
        more.setAttribute("aria-expanded", String(open));
        if(open)
            pile.querySelector("a")?.focus();

    });
    // a slip feeds that patch in (in place of the one there: Back still returns to the board), a hero
    // or item name is a step to their file; the forum link opens the forum
    root.addEventListener("click", (e) => {

        if(e.target.closest(".retry"))
            return load();
        const a = e.target.closest("a[href^='#/']");
        if(!a || !plainClick(e))
            return;
        e.preventDefault();
        const to = a.getAttribute("href");
        root.classList.remove("open");
        go(to, { step: !to.startsWith("#/patches") });

    });

    return {
        // the address changed; `here`: it names the typewriter, `query`: what stands after the "?"
        show(here, query) {

            const before = state.here, was = state.address;
            state.here = here;
            if(!here) {

                state.asked++;
                return;

            }
            state.address = patchState(query);
            if(!before) {

                state.focusNext = true;
                state.feedNext = true;
                state.list = null;
                state.typed = "";
                state.failed = "";
                type({ feed: false });
                load();

            }
            else if(was.p !== state.address.p)
                type({ feed: true });
            office.render();

        },
        // numbers came, or newer ones did
        refresh() {

            if(!state.here || !state.list)
                return;
            const { S } = caseFile.see(NEEDS.patches);
            if(S !== state.from) {

                state.from = S;
                openPatches(caseFile).then((list) => {

                    state.list = list;
                    type({ feed: false });

                }).catch(() => {});

            }

        },
        address: () => patchAddress(state.address),
    };

}
