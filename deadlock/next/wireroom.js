// The wire, joined up: the side table with the telephone and the wire machine (stations/wire.js).
// The pros' report comes out of the machine as a long strip of paper that rises up the wall: arriving,
// or picking another group, range or hero, feeds it in again. The strip is real HTML lined up with the
// paper in the room, scrolled to read. The machine's keys switch the group (all pros, Eternus 6,
// Night Shift) and the range. Players, heroes, items and matches on it open their files in the office.

import { proState, proAddress, proReport } from "./data/pro.js";
import { wireBuilds } from "./data/builds.js";
import { NEEDS } from "./data/names.js";
import { wirePaper, wireKeys } from "./papers/pro.js";
import { lineUp } from "./office/paper.js";

const plainClick = (e) => !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.button;
// how far below the top of the screen the strip's visible part ends, so the Back button stays clear
const MARGIN = 58;


// `root`: the section over the wire's table; `go(address, {step})`: change the address
export function createWire({ office, caseFile, root, go, reduced }) {

    root.innerHTML = `<h2 class="sr-only" tabindex="-1">The wire: the pros' report</h2>` +
        `<article class="wr-strip" aria-label="The report on the pros"><div class="wr-feed" tabindex="0"></div></article>` +
        `<div class="wr-keys"></div>`;
    const $ = (s) => root.querySelector(s);
    const strip = $(".wr-strip"), feedEl = $(".wr-feed"), keys = $(".wr-keys");
    const state = { here: false, address: proState(""), printed: "", builds: undefined, look: null, from: null, asked: 0, focusNext: false, feedNext: false };


    // the pros' numbers, one small file a group
    const view = () => caseFile.see(NEEDS.pros(state.address.c));
    // a hero's abilities are known to the lookups that came with the builds
    const paper = (R) => {

        const { L } = view(), look = state.builds && state.look || L;
        return wirePaper(R, state.address, { builds: state.builds, H: look.hero, I: L.item, A: look.ability });

    };


    // the builds for the address's group and hero, asked once and kept; a newer ask wins
    async function ask(R) {

        const n = ++state.asked;
        state.builds = undefined;
        const got = await wireBuilds(caseFile, R).catch(() => ({ list: null, look: view().L }));
        if(n !== state.asked || !state.here)
            return;
        state.builds = got.list;
        state.look = got.look;
        // only the builds' part of the strip changes, so a link being pressed elsewhere stays put
        const html = paper(R);
        const t = document.createElement("template");
        t.innerHTML = html;
        const fresh = t.content.querySelector(".wr-wins"), old = feedEl.querySelector(".wr-wins");
        if(fresh && old) {

            old.replaceWith(fresh);
            state.printed = html;

        }
        else
            print({ refeed: false });

    }


    // type the report for the address onto the strip; `refeed` runs the paper in again
    function print({ refeed }) {

        const { S, L, status } = view(), R = S ? proReport(S, L, state.address) : null;
        state.from = S;
        let html;
        if(!R)
            html = `<p class="nothing" role="status">${status === "none" ? "The wire is silent: no data came in. Reload the page to ask again." : "Waiting for the wire…"}</p>`;
        else
            html = paper(R);
        keys.innerHTML = R ? wireKeys(R, state.address) : "";
        if(html === state.printed && !refeed)
            return R;
        const top = feedEl.scrollTop;
        feedEl.innerHTML = html;
        state.printed = html;
        if(refeed) {

            feedEl.scrollTop = 0;
            strip.classList.remove("feeding");
            void strip.offsetWidth;
            if(!reduced())
                strip.classList.add("feeding");
            office.wire.feed();

        }
        else
            feedEl.scrollTop = top;
        return R;

    }


    // a new report: the paper comes in, then the builds are asked for it
    function report() {

        const R = print({ refeed: true });
        if(R && R.matches)
            ask(R);

    }


    // the strip from the slot up to near the top of the screen, and the keys over the machine
    office.afterDraw.push(() => {

        const at = state.here && office.info.place === "wire" && !office.info.moving;
        if(root.classList.contains("away") === at) {

            root.classList.toggle("away", !at);
            root.inert = !at;
            // the paper comes in as you arrive
            if(at && state.feedNext) {

                state.feedNext = false;
                report();

            }

        }
        if(!at)
            return;
        const full = office.wire.spots();
        const foot = (full.strip[2].y + full.strip[3].y) / 2, head = (full.strip[0].y + full.strip[1].y) / 2;
        // how much of the strip stands below the margin, as a share of its height
        const share = Math.max(0.1, Math.min(1, (foot - MARGIN) / Math.max(1, foot - head)));
        const s = share < 1 ? office.wire.spots(share) : full;
        lineUp(strip, s.strip);
        const k = s.keys, left = Math.min(k[0].x, k[3].x), right = Math.max(k[1].x, k[2].x);
        const mid = (left + right) / 2, width = Math.min(innerWidth - 16, Math.max(300, right - left + 80));
        Object.assign(keys.style, { left: `${Math.max(8, Math.min(innerWidth - width - 8, mid - width / 2))}px`, width: `${width}px`, top: `${Math.min(innerHeight - keys.offsetHeight - 8, (k[0].y + k[2].y) / 2)}px` });
        if(state.focusNext) {

            state.focusNext = false;
            (matchMedia("(hover: hover)").matches ? feedEl : $("h2")).focus({ preventScroll: true });

        }

    });


    // a link on the strip or the keys: a switch changes the address in place (and feeds new paper),
    // a player, hero, item or match is a step to their file
    root.addEventListener("click", (e) => {

        const b = e.target.closest("button[data-copy]");
        if(b) {

            navigator.clipboard?.writeText(b.dataset.copy).then(() => (b.textContent = "Copied"), () => (b.textContent = "Select it"));
            return;

        }
        if(e.target.closest(".retry")) {

            const { S, L } = view(), R = S ? proReport(S, L, state.address) : null;
            return R && (state.builds = undefined, print({ refeed: false }), ask(R));

        }
        const a = e.target.closest("a[href^='#/']");
        if(!a || !plainClick(e))
            return;
        e.preventDefault();
        const to = a.getAttribute("href");
        go(to, { step: !to.startsWith("#/pro") });

    });

    return {
        // the address changed; `here`: it names the wire, `query`: what stands after the "?"
        show(here, query) {

            const before = state.here, was = state.address;
            state.here = here;
            if(!here) {

                state.asked++;
                return;

            }
            state.address = proState(query);
            const a = state.address;
            if(!before) {

                state.focusNext = true;
                state.feedNext = true;
                // already standing at the wire (an address opened directly): feed now
                if(office.info.place === "wire" && !office.info.moving && !root.classList.contains("away")) {

                    state.feedNext = false;
                    report();

                }

            }
            else if(was.c !== a.c || was.range !== a.range || was.hero !== a.hero) {

                // another group's numbers may still be on their way: its paper comes in once, with them,
                // and the last group's builds have no place on it
                state.asked++;
                if(view().S || view().status === "none")
                    report();

            }
            else
                print({ refeed: false });
            office.render();

        },
        // numbers came, or newer ones did
        refresh() {

            const { S, status } = view();
            if(state.here && (S || status === "none") && (!S || S !== state.from))
                report();

        },
        address: () => proAddress(state.address),
    };

}
