// A hero's file on the desk: the hero's numbers come from the snapshot at once, the winning builds
// and the skill orders follow from the API and are typed in when they arrive.

import { heroState, heroFile, heroRecords, skillOrders } from "./data/herofile.js";
import { heroPaper, heroWaiting, heroMissing } from "./papers/hero/file.js";
import { heroCard } from "./papers/hero/card.js";

// "lady-geist" -> "Lady geist", for a file whose hero isn't known yet
const spoken = (slug) => slug.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());


export const heroKind = ({ caseFile }) => (desk) => {

    const state = { slug: null, rank: "all", F: null, live: {}, asked: 0 };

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
        state.F = F;
        if(fresh)
            pull(F.id);
        desk.type(heroPaper(F, { I: caseFile.lookups.item, live: state.live }), { turn, name: "play" });
        if(fresh || turn)
            desk.cover.innerHTML = heroCard(F);
        const { builds, orders } = state.live;
        desk.say(builds === undefined || orders === undefined ? "loading" : builds && orders ? "ready" : "partial");

    }

    // the live records, typed in one by one as they come
    function pull(id) {

        const asked = ++state.asked;
        state.live = {};
        const got = heroRecords({ S: caseFile.snapshot, api: caseFile.api, cache: caseFile.cache }, id);
        const put = (k, read) => (x) => {

            if(asked !== state.asked)
                return;
            state.live[k] = read(x);
            type();

        };
        got.builds.then(put("builds", (x) => x));
        got.skills.then(put("orders", (x) => x && skillOrders(x)));

    }

    return {
        home: "line", label: "The hero",
        show(slug, query) {

            const { rank } = heroState(query), same = slug === state.slug, turned = same && rank !== state.rank;
            state.rank = rank;
            if(!same) {

                Object.assign(state, { slug, F: null, live: {} });
                desk.sheet.innerHTML = "";

            }
            if(!same || turned)
                type(turned ? 1 : 0);
            if(!turned)
                desk.focus();

        },
        leave() {

            state.asked++;
            Object.assign(state, { slug: null, F: null });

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
