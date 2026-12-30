// Papers of the plain page (plain.js) that only index.html shows: recent matches, the pros, the ladder, the patch notes and the map. In
// godot.html each of them is a page of its own, with the room or without (reels.js, report.js, ladder.js, notes.js, table.js), so this script never
// comes there. It goes with the swap (PLAN.md, goal 25).

import { proState, proReport } from "./data/pro.js";
import { wireBuilds } from "./data/builds.js";
import { NEEDS } from "./data/names.js";
import { wantedState, openLadder, wantedWall } from "./data/wanted.js";
import { patchState, openPatches, firstOf, patchNames } from "./data/patches.js";
import { reelState, reelAddress, topFeed, callUp, shelf } from "./data/reels.js";
import { heroPool, readPlan } from "./data/plan.js";
import { wirePaper, wireKeys } from "./papers/pro.js";
import { wantedList, wantedKeys, wantedWhere } from "./papers/wanted.js";
import { sheetPaper, pilePaper } from "./papers/patches.js";
import { rackControls, screenPaper } from "./papers/matches/screen.js";
import { matchAddress } from "./data/matchaddress.js";
import { mapPaper } from "./papers/map.js";
import { nothing, GONE } from "./papers/nothing.js";


// `go(address)`: another address. Each paper: (query, rest of the address, put) -> HTML, as in plain.js
export function openFlat({ root, caseFile, ctx, go }) {

    // the projector's controls: which matches, whose, or one by its id
    const reels = () => reelState(location.hash.split("?")[1]);
    root.addEventListener("submit", (e) => e.target.matches(".pj-call") && go(reelAddress({ ...reels(), match: e.target.querySelector("input").value.trim() || null })));
    root.addEventListener("change", (e) => e.target.matches(".pj-filter select") && go(reelAddress({ ...reels(), hero: e.target.value || null })));
    root.addEventListener("click", (e) => {

        const b = e.target.closest("button.pj-shelf");
        if(b)
            go(reelAddress({ ...reels(), feed: b.dataset.feed }));

    });

    return {

        async matches(query, text, put) {

            put(nothing("Bringing the reels in…"));
            const a = reelState(query), { S, L } = await caseFile.load(NEEDS.reels);
            if(!S)
                return nothing(GONE);
            const heroes = L.heroIds().map((id) => ({ id, ...L.hero(id) })).filter((h) => h.active !== false).sort((x, y) => x.name.localeCompare(y.name));
            const head = `<h2>Recent matches</h2><div class="pl-rack">${rackControls(a, heroes)}</div>`;
            put(head + nothing("Bringing the reels in…"));
            let note = "";
            const list = a.feed === "pro" ? S.pro?.recent || [] : await ctx.live("top-feed", () => topFeed(caseFile.api)).catch((e) => {

                note = `The live Eternus list didn't answer (${e.message}).`;
                return [];

            });
            const got = a.match ? await callUp(caseFile.api, a.match).catch((e) => ({ failed: e.message })) : {};
            if(a.match && !got.match)
                note = got.wrong != null ? `"${got.wrong}" is no match id.` : got.none ? `No match has the id ${got.none}.` : `The match couldn't be fetched (${got.failed}).`;
            const reels = shelf(list, L.hero, a.hero ? L.heroBySlug(a.hero) ?? null : null, got.match || null);
            return head + (note || !reels.length ? nothing(note || "No matches here right now.") : "") +
                `<ol class="pl-reels">${reels.map((r) => `<li><a href="${matchAddress(r.id, a)}" class="pl-open">Open match ${r.id}</a>${screenPaper(r)}</li>`).join("")}</ol>`;

        },

        async pro(query, text, put) {

            put(nothing("Waiting for the wire…"));
            const state = proState(query), { S, L } = await caseFile.load(NEEDS.pros(state.c));
            const R = S && proReport(S, L, state);
            if(!R)
                return nothing(GONE);
            const page = (builds, look = L) => `<div class="wr-keys">${wireKeys(R, state)}</div><article class="wr-strip"><div class="wr-feed">${wirePaper(R, state, { builds, H: look.hero, I: L.item, A: look.ability })}</div></article>`;
            if(!R.matches)
                return page(undefined);
            put(page(undefined));
            const { list, look } = await wireBuilds(caseFile, R).catch(() => ({ list: null }));
            return page(list, look);

        },

        async leaderboard(query, text, put) {

            put(nothing("Reading the ladder…"));
            const state = wantedState(query), { L } = await caseFile.load(NEEDS.boot);
            if(!L)
                return nothing(GONE);
            const page = (html) => `<div class="wt-keys">${wantedKeys(state, { L, hero: state.hero ? L.heroBySlug(state.hero) ?? null : null })}</div><article class="wt-list"><div class="wt-sheet">${html}</div></article>`;
            put(page(nothing("Reading the ladder…")));
            const { got, S } = await openLadder(caseFile, state), W = wantedWall(S, got, state);
            return page(wantedList(W, state, { H: L.hero, where: wantedWhere(state, W, L.hero) }));

        },

        async patches(query, text, put) {

            put(nothing("Rolling in the paper…"));
            const { p } = patchState(query), list = await openPatches(caseFile, p).catch(() => null);
            if(!list?.length)
                return nothing(list ? "No patch notes came in." : "Could not load the patch notes.");
            const at = Math.min(p ?? firstOf(list), list.length - 1);
            return `<article class="tw-sheet"><div class="tw-page">${sheetPaper(list[at], caseFile.lookups ? patchNames(caseFile.lookups) : null)}</div></article><nav class="tw-pile" aria-label="Older patches">${pilePaper(list, at)}</nav>`;

        },

        async board() {

            const { S, L } = await caseFile.load(NEEDS.lineup);
            const { pieces } = readPlan(globalThis.localStorage, heroPool(S, L));
            return `<h2>The map</h2><p>The board as it was last left. Moving the pieces needs the 3D table.</p>` + mapPaper({ pieces, H: L?.hero });

        },
    };

}
