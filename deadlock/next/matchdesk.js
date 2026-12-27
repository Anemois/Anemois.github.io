// A match's file on the desk: carried from the projector once its reel is threaded. The match comes
// from the API (asked while the folder travels) and is typed in when it arrives.

import { matchFile } from "./data/matchfile.js";
import { makeLookups } from "./data/lookups.js";
import { matchPaper, matchCard, matchWaiting, matchMissing } from "./papers/match/file.js";


export const matchKind = ({ caseFile }) => (desk) => {

    const state = { id: null, F: null, asked: 0 };

    async function type() {

        const asked = ++state.asked, id = state.id;
        desk.type(matchWaiting(id));
        desk.cover.innerHTML = "";
        desk.say("loading");
        const got = await matchFile({ S: caseFile.snapshot, api: caseFile.api, cache: caseFile.cache }, id).catch((e) => ({ failed: e.message }));
        if(asked !== state.asked)
            return;
        if(!got.teams) {

            desk.type(matchMissing(got));
            // a failed call is asked again next time, not kept
            if(got.failed)
                caseFile.cache.forget?.(`match-${id}`);
            return desk.say("failed");

        }
        state.F = got;
        const L = caseFile.lookups || makeLookups(null);
        state.bare = !caseFile.snapshot;
        desk.type(matchPaper(got, { H: L.hero, I: L.item }), { name: "match" });
        desk.cover.innerHTML = matchCard(got);
        desk.say("ready");
        desk.focus();

    }

    return {
        home: "projector", label: "The match",
        show(id) {

            if(id === state.id && state.F)
                return desk.focus();
            Object.assign(state, { id, F: null });
            desk.sheet.innerHTML = "";
            type();
            desk.focus();

        },
        leave() {

            state.asked++;
            Object.assign(state, { id: null, F: null });

        },
        retry() {

            state.F = null;
            type();

        },
        // the snapshot came: a file typed without it is typed again, now knowing the items and pros
        refresh() {

            if(state.id && state.F && state.bare)
                type();

        },
    };

};
