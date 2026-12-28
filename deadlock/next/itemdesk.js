// An item's record on the desk: the bag picked at the shelf is laid beside the open file, the file
// typed from the snapshot at once. The heroes' order changes the address in place.

import { itemRecord, recordState } from "./data/items.js";
import { itemPaper, itemWaiting, itemMissing, bagCard } from "./papers/item.js";

const spoken = (slug) => slug.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());


// `bagOf(slug)`: the item's bag on the shelf, {i, name, mark, from}, or null
export const itemKind = ({ caseFile, bagOf }) => (desk) => {

    const state = { slug: null, sort: null, R: null };

    function type(turn = 0) {

        const S = caseFile.snapshot;
        if(!S) {

            const gone = caseFile.info.status === "none";
            desk.type(gone ? itemMissing(spoken(state.slug), true) : itemWaiting(spoken(state.slug)));
            desk.cover.innerHTML = "";
            return desk.say(gone ? "failed" : "loading");

        }
        const R = itemRecord(S, caseFile.lookups, state.slug);
        if(!R) {

            desk.type(itemMissing(state.slug));
            desk.cover.innerHTML = "";
            return desk.say("failed");

        }
        const fresh = !state.R;
        state.R = R;
        desk.type(itemPaper(R, state.sort), { turn, name: "record" });
        if(fresh)
            desk.cover.innerHTML = bagCard(R);
        desk.say("ready");

    }

    return {
        home: "shelf", label: "The item",
        bag: (slug) => bagOf(slug) || { name: spoken(slug) },
        show(slug, query) {

            const sort = recordState(query), same = slug === state.slug;
            const turned = same && (sort.sort !== state.sort?.sort || sort.dir !== state.sort?.dir);
            state.sort = sort;
            if(!same) {

                Object.assign(state, { slug, R: null });
                desk.sheet.innerHTML = "";

            }
            if(!same || turned)
                type();
            if(!turned)
                desk.focus();

        },
        leave() {

            Object.assign(state, { slug: null, R: null });

        },
        retry() {

            state.R = null;
            type();

        },
        refresh() {

            if(state.slug && !state.R)
                type();

        },
        // the record of the item in the address, for the bag on the desk
        get record() {

            return state.R;

        },
    };

};
