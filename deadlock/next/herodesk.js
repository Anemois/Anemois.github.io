// A hero's file on the desk: the hero's numbers come from the snapshot at once, the winning builds
// and the skill orders follow from the API and are typed in when they arrive.

import { heroState, heroFile, heroRecords, skillOrders, HERO_SHEETS } from "./data/herofile.js";
import { heroAgainst, heroChanges } from "./data/heroagainst.js";
import { heroPaper, heroWaiting, heroMissing } from "./papers/hero/file.js";
import { heroCard } from "./papers/hero/card.js";

// "lady-geist" -> "Lady geist", for a file whose hero isn't known yet
const spoken = (slug) => slug.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());


export const heroKind = ({ caseFile }) => (desk) => {

    const state = { slug: null, rank: "all", tab: "play", F: null, A: null, live: {}, asked: 0 };

    // type the file at the rank in the address; `turn`: its numbers changed under the reader's hand
    function type(turn = 0) {

        const S = caseFile.snapshot;
        if(!S) {

            const gone = caseFile.info.status === "none";
            desk.type(gone ? heroMissing(spoken(state.slug), true) : heroWaiting(spoken(state.slug)));
            desk.cover.innerHTML = "";
            return desk.say(gone ? "failed" : "loading");

        }
        const F = heroFile(S, caseFile.lookups, state.slug, state.rank);
        if(!F) {

            desk.type(heroMissing(state.slug));
            desk.cover.innerHTML = "";
            return desk.say("failed");

        }
        const fresh = !state.F;
        // the numbers of the other two sheets are read once a rank: the items' share follows the rank
        if(fresh || F.rank !== state.F.rank || !state.A)
            state.A = heroAgainst(S, caseFile.lookups, F);
        state.F = F;
        if(fresh)
            pull(F);
        const { hero: H, item: I } = caseFile.lookups;
        desk.type(heroPaper(F, { H, I, live: state.live, A: state.A, tab: state.tab }), { turn, name: state.tab });
        if(fresh || turn)
            desk.cover.innerHTML = heroCard(F);
        const { builds, orders } = state.live;
        desk.say(builds === undefined || orders === undefined ? "loading" : builds && orders ? "ready" : "partial");

    }

    // the live records, typed in one by one as they come
    function pull(F) {

        const asked = ++state.asked, id = F.id;
        state.live = {};
        const got = heroRecords({ S: caseFile.snapshot, api: caseFile.api, cache: caseFile.cache }, id);
        // the patch lines that name the hero or their abilities; none when the notes don't come
        const names = [F.hero.name, ...F.abilities.map((a) => a.name)];
        const put = (k, read) => (x) => {

            if(asked !== state.asked)
                return;
            state.live[k] = read(x);
            type();

        };
        got.builds.then(put("builds", (x) => x));
        got.skills.then(put("orders", (x) => x && skillOrders(x)));
        caseFile.cache.live("patches", () => caseFile.api.get("/v1/patches")).catch(() => []).then(put("changes", (x) => heroChanges(x, names)));

    }

    return {
        home: "line", label: "The hero",
        show(slug, query) {

            const { rank, tab } = heroState(query), same = slug === state.slug;
            const order = (k) => HERO_SHEETS.findIndex((t) => t.k === k);
            // a new rank turns the page in place; a new sheet turns toward it
            const turned = same && (rank !== state.rank || tab !== state.tab) ? Math.sign(order(tab) - order(state.tab)) || 1 : 0;
            Object.assign(state, { rank, tab });
            if(!same) {

                Object.assign(state, { slug, F: null, A: null, live: {} });
                desk.sheet.innerHTML = "";

            }
            if(!same || turned)
                type(turned);
            if(!turned)
                desk.focus();

        },
        leave() {

            state.asked++;
            Object.assign(state, { slug: null, F: null, A: null });

        },
        retry() {

            state.F = null;
            type();

        },
        // a file still waiting for the snapshot is typed when it comes; an open one is left alone
        refresh() {

            if(state.slug && !state.F)
                type();

        },
        // asks for a hero's records ahead, while they step out of the line
        ahead(id) {

            if(caseFile.snapshot)
                heroRecords({ S: caseFile.snapshot, api: caseFile.api, cache: caseFile.cache }, id);

        },
    };

};
