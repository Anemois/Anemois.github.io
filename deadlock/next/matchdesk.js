// A match's file on the desk: carried from the projector once its reel is threaded. The match comes
// from the API (asked while the folder travels) and is typed in when it arrives.

import { matchFile, matchState, matchAddress, sheetsOf, buyTimes, MATCH_SHEETS } from "./data/matchfile.js";
import { makeLookups } from "./data/lookups.js";
import { matchPaper, matchCard, matchWaiting, matchMissing } from "./papers/match/file.js";


export const matchKind = ({ caseFile }) => (desk) => {

    const state = { id: null, F: null, asked: 0, q: matchState("") };

    // type the open file on the sheet asked for; `turn`: turned over to it from the sheet beside
    function typeFile(turn = 0) {

        const F = state.F, L = caseFile.lookups || makeLookups(null), q = state.q;
        const sheets = sheetsOf(F);
        // a sheet this match has no data for falls back to the scoreboard
        const tab = sheets.some((s) => s.k === q.tab) ? q.tab : "match";
        const addressOf = (k, p, keep = {}) => matchAddress(F.id, q, { tab: k, p, ...keep });
        desk.type(matchPaper(F, { H: L.hero, I: L.item }, { tab, sheets, pick: q.p, tu: q.tu, dm: q.dm, addressOf }), { turn, name: tab });
        // a player picked from the left page keeps the sheet open on them; from the scoreboard and what
        // decided it, it opens their mistakes
        const stay = ["mistakes", "fights", "souls", "time", "deaths"].includes(tab);
        desk.cover.innerHTML = matchCard(F, { pick: q.p, H: L.hero, castOf: (p) => addressOf(stay ? tab : "mistakes", p, { tu: q.tu, dm: q.dm }) });
        // the Souls sheet holds buys against players who bought in the same order: asked once, then typed again
        if(tab === "souls") {

            const id = state.asked;
            buyTimes({ S: caseFile.snapshot, api: caseFile.api, cache: caseFile.cache }, F, q.p).then((got) => {

                if(got && id === state.asked && state.F === F && state.q.tab === "souls" && state.q.p === q.p)
                    desk.type(matchPaper(F, { H: L.hero, I: L.item }, { tab, sheets, pick: q.p, addressOf }), { name: tab });

            }).catch(() => {});

        }

    }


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
        state.bare = !caseFile.snapshot;
        typeFile();
        desk.say("ready");
        desk.focus();

    }

    return {
        home: "projector", label: "The match",
        show(id, query) {

            const q = matchState(query), was = state.q;
            state.q = q;
            if(id === state.id && state.F) {

                // another sheet or player turns the page in place
                const order = (k) => MATCH_SHEETS.findIndex((t) => t.k === k);
                if(q.tab !== was.tab || q.p !== was.p || q.tu !== was.tu || q.dm !== was.dm)
                    return typeFile(Math.sign(order(q.tab) - order(was.tab)) || 1);
                return desk.focus();

            }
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
