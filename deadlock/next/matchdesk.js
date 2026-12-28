// A match's file on the desk: carried from the projector once its reel is threaded. The match comes
// from the API (asked while the folder travels) and is typed in when it arrives.

import { matchFile, matchState, matchAddress, sheetsOf, buyTimes, backSheet, MATCH_SHEETS } from "./data/matchfile.js";
import { noteCase, matchTitle } from "./data/cases.js";
import { NEEDS } from "./data/names.js";
import { makeLookups } from "./data/lookups.js";
import { matchPaper, matchCard, matchWaiting, matchMissing } from "./papers/match/file.js";


// `board`: the match on the map table (matchtable.js), opened when the address names the Board
export const matchKind = ({ caseFile, board }) => (desk) => {

    const state = { id: null, F: null, asked: 0, q: matchState(""), typed: null };
    // the items, and the pros of the newest matches by name
    const view = () => caseFile.see(NEEDS.reels);

    // type the open file on the sheet asked for; `turn`: turned over to it from the sheet beside
    // `keep`: the sheet already typed stays as it is (going to and from the Board)
    function typeFile(turn = 0, { keep = false } = {}) {

        const F = state.F, L = caseFile.lookups || makeLookups(null), q = state.q;
        const sheets = sheetsOf(F);
        const addressOf = (k, p, keep = {}) => matchAddress(F.id, q, { tab: k, p, ...keep });
        // on the Board the file stays open on the sheet it goes back to, and the match lies on the table
        const want = q.tab === "board" ? backSheet(q) : q.tab;
        // a sheet this match has no data for falls back to the scoreboard
        const tab = sheets.some((s) => s.k === want && s.k !== "board") ? want : "match";
        F.boardAddress = (t, c, m) => addressOf("board", q.p, { t, c, m, f: tab });
        if(q.tab === "board")
            board?.open(F, q, { back: addressOf(tab, q.p, { tu: q.tu, dm: q.dm }), lookups: L, addressOf: (keep) => addressOf("board", q.p, { f: q.f, ...keep }) });
        if(keep && state.typed === tab + ":" + q.p + ":" + q.tu + ":" + q.dm)
            return q.tab === "board" ? undefined : desk.focus();
        state.typed = tab + ":" + q.p + ":" + q.tu + ":" + q.dm;
        desk.type(matchPaper(F, { H: L.hero, I: L.item }, { tab, sheets, pick: q.p, tu: q.tu, dm: q.dm, addressOf }), { turn, name: tab });
        // a player picked from the left page keeps the sheet open on them; from the scoreboard and what
        // decided it, it opens their mistakes
        const stay = ["mistakes", "fights", "souls", "time", "deaths"].includes(tab);
        desk.cover.innerHTML = matchCard(F, { pick: q.p, H: L.hero, castOf: (p) => addressOf(stay ? tab : "mistakes", p, { tu: q.tu, dm: q.dm }) });
        // the Souls sheet holds buys against players who bought in the same order: asked once, then typed again
        if(tab === "souls") {

            const id = state.asked;
            const pick = F.E?.players.find((x) => Number(x.account_id) === q.p)?.hero_id;
            const heroes = [...new Set([...(F.lanes || []).flatMap((x) => x.heroes).filter((H) => H.big).map((H) => H.hero_id), pick].filter(Boolean))];
            caseFile.load(NEEDS.heroes(heroes)).then(({ S }) => buyTimes({ S, api: caseFile.api, cache: caseFile.cache }, F, q.p)).then((got) => {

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
        const read = (S) => matchFile({ S, api: caseFile.api, cache: caseFile.cache }, id).catch((e) => ({ failed: e.message }));
        let { S } = view(), got = await read(S);
        // the items came while the match was on its way: read it again with them, from the same answers
        if(!S && got.teams && (S = view().S))
            got = await read(S);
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
        state.bare = !S;
        typeFile();
        noteCase(`match/${got.id}`, matchTitle(got));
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
                // to and from the Board, and along its timeline, the sheet stays as it is unless it changed
                if(q.tab === "board" || was.tab === "board") {

                    const sheet = (x) => (x.tab === "board" ? backSheet(x) : x.tab) + ":" + x.p + ":" + x.tu + ":" + x.dm;
                    return typeFile(sheet(q) === state.typed ? 0 : 1, { keep: true });

                }
                if(q.tab !== was.tab || q.p !== was.p || q.tu !== was.tu || q.dm !== was.dm)
                    return typeFile(Math.sign(order(q.tab) - order(was.tab)) || 1);
                return desk.focus();

            }
            Object.assign(state, { id, F: null, typed: null });
            desk.sheet.innerHTML = "";
            type();
            desk.focus();

        },
        leave() {

            state.asked++;
            Object.assign(state, { id: null, F: null, typed: null });

        },
        retry() {

            state.F = null;
            type();

        },
        // the items came: a file typed without them is typed again, now knowing the items and pros
        refresh() {

            if(state.id && state.F && state.bare && view().S)
                type();

        },
    };

};
