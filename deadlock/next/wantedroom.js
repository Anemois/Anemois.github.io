// The wanted wall, joined up: the posters on the back wall left of the board (stations/wanted.js).
// The first nine on the ladder hang on posters, the biggest for the first; the list under it holds
// the page's hundred ranks. All of it is real HTML lined up with the papers in the room. The
// switches pick the region and the hero; a new ladder makes the posters flap and come back changed.
// A player's poster or name opens their file on the desk.

import { wantedState, wantedAddress, ladder, wantedWall, POSTERS } from "./data/wanted.js";
import { posterHtml, wantedList, wantedKeys, wantedWhere } from "./papers/wanted.js";
import { lineUp } from "./office/paper.js";

const plainClick = (e) => !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.button;


// `root`: the section over the wall; `go(address, {step})`: change the address
export function createWanted({ office, caseFile, root, go, open, reduced }) {

    root.innerHTML = `<h2 class="sr-only" tabindex="-1">The wanted wall: the ranked ladder</h2>` +
        `<div class="wt-posters">${Array.from({ length: POSTERS }, () => `<div class="wt-spot"></div>`).join("")}</div>` +
        `<article class="wt-list" aria-label="The ladder"><div class="wt-sheet" tabindex="0"></div></article>` +
        `<div class="wt-keys"></div>`;
    const $ = (s) => root.querySelector(s);
    const spots = [...root.querySelectorAll(".wt-spot")], list = $(".wt-list"), sheet = $(".wt-sheet"), keys = $(".wt-keys");


    // on a phone the regions slide sideways in one row: keep the current one in view, and the strip at
    // its start when that one fits there, so the first regions are never left hidden past the edge
    function showRegion() {

        const nav = keys.querySelector(".wt-regions"), on = nav?.querySelector("[aria-current]");
        if(!nav || nav.scrollWidth <= nav.clientWidth)
            return;
        const right = on ? on.getBoundingClientRect().right - nav.getBoundingClientRect().left + nav.scrollLeft : 0;
        nav.scrollLeft = right > nav.clientWidth ? right - nav.clientWidth + 8 : 0;

    }


    const state = { here: false, address: wantedState(""), got: null, key: "", asked: 0, focusNext: false, printed: "" };
    const keyOf = (a) => `${a.region}|${a.hero || ""}`;


    // write the wall for the ladder in hand (or say it is coming)
    function print() {

        const S = caseFile.snapshot, L = caseFile.lookups;
        if(!L) {

            sheet.innerHTML = `<p class="nothing" role="status">${caseFile.info.status === "none" ? "No data came in. Reload the page to ask again." : "Reading the ladder…"}</p>`;
            return;

        }
        const a = state.address;
        keys.innerHTML = wantedKeys(a, { L, hero: a.hero ? L.heroBySlug(a.hero) ?? null : null });
        showRegion();
        const W = state.got ? wantedWall(S, state.got, a) : null;
        const where = wantedWhere(a, W, L.hero);
        spots.forEach((el, i) => {

            const r = W?.posters[i];
            el.innerHTML = r ? posterHtml(r, i, { H: L.hero, where }) : "";
            el.classList.toggle("bare", !r);

        });
        const html = W ? wantedList(W, a, { H: L.hero, where }) : `<p class="nothing" role="status">Reading the ${where} ladder…</p>`;
        if(html !== state.printed) {

            const top = sheet.scrollTop;
            sheet.innerHTML = html;
            sheet.scrollTop = state.got && state.printedPage === a.page && state.printedKey === state.key ? top : 0;
            state.printed = html;
            state.printedPage = a.page;
            state.printedKey = state.key;

        }

    }


    // ask for the ladder of the address's region and hero; the posters flap while it comes
    async function ask() {

        const L = caseFile.lookups;
        if(!L)
            return print();
        const n = ++state.asked;
        state.key = keyOf(state.address);
        state.got = null;
        print();
        if(!reduced())
            office.wanted.flap();
        root.classList.add("changing");
        const got = await ladder({ api: caseFile.api, live: (k, fn) => caseFile.cache.live(k, fn) }, L, state.address);
        if(n !== state.asked)
            return;
        state.got = got;
        print();
        root.classList.remove("changing");
        office.render();

    }


    // each paper's HTML over its paper, while standing at the wall
    office.afterDraw.push(() => {

        const at = state.here && office.info.place === "wanted" && !office.info.moving;
        if(root.classList.contains("away") === at) {

            root.classList.toggle("away", !at);
            root.inert = !at;

        }
        if(!at)
            return;
        root.classList.toggle("flapping", office.wanted.flapping);
        const s = office.wanted.spots();
        spots.forEach((el, i) => lineUp(el, s[i]));
        lineUp(list, s[s.length - 1]);
        // where the switches cover the foot of the list, the list scrolls its last rows up above them
        const box = list.getBoundingClientRect(), cover = box.bottom - keys.getBoundingClientRect().top;
        const pad = cover > 0 ? `${Math.ceil((cover + 12) * list.offsetHeight / Math.max(1, box.height))}px` : "";
        if(sheet.style.paddingBottom !== pad)
            sheet.style.paddingBottom = pad;
        if(state.focusNext) {

            state.focusNext = false;
            (matchMedia("(hover: hover)").matches ? sheet : $("h2")).focus({ preventScroll: true });

        }

    });


    // a switch or a page changes the address in place; a player is a step to their file
    root.addEventListener("click", (e) => {

        if(e.target.closest(".retry")) {

            caseFile.cache.forget(`lb-${state.address.region}-${state.got?.hero ?? null}`);
            return ask();

        }
        const a = e.target.closest("a[href^='#/']");
        if(!a || !plainClick(e))
            return;
        e.preventDefault();
        const to = a.getAttribute("href");
        // a player's file is taken down from the poster (or the list) it was picked on
        const id = to.match(/^#\/player\/(\d+)$/)?.[1];
        if(id) {

            const i = spots.findIndex((el) => el.contains(a));
            return open(Number(id), office.wanted.point(i < 0 ? POSTERS : i));

        }
        go(to, { step: !to.startsWith("#/leaderboard") });

    });
    root.addEventListener("change", (e) => {

        if(e.target.matches(".wt-hero select, .wt-pages select"))
            go(e.target.value, { step: false });

    });

    return {
        // the address changed; `here`: it names the wall, `query`: what stands after the "?"
        show(here, query) {

            const before = state.here;
            state.here = here;
            if(!here)
                return;
            state.address = wantedState(query);
            if(!before)
                state.focusNext = true;
            if(!state.got || keyOf(state.address) !== state.key || !before && state.got.error)
                ask();
            else
                print();
            office.render();

        },
        // the snapshot came, or a newer one did
        refresh() {

            if(state.here && !state.got)
                ask();
            else if(state.here)
                print();

        },
        address: () => wantedAddress(state.address),
    };

}
