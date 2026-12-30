// A match's file on the desk: carried from the projector once its reel is threaded. The match itself comes
// from the browser's store or the API (data/matches.js, asked while the folder travels) and is typed at once;
// names, items and typical players are typed in when they come.

import { matchFile, matchId, nameThem, against, matchState, matchAddress, sheetsOf, buyTimes, backSheet, MATCH_SHEETS } from "./data/matchfile.js";
import { noteCase, matchTitle } from "./data/cases.js";
import { NEEDS } from "./data/names.js";
import { makeLookups } from "./data/lookups.js";
import { part } from "./parts.js";


// `paper`: what it is written with, office.html's look (matchtyped.js) or the new one (matchcase.js), each a script of its own: matchPaper, matchCard,
// matchWaiting, matchMissing; `onMapPaper` where the Board is a paper; `story(A)`, the map table's words on what decided it; `more()` fetches the
// sheets behind the first one, where they are a script of their own.
// `board`: the match on the map table (matchtable.js) or, without one, as `onMapPaper` (plain.js), opened when the address names the Board
export const matchDesk = (paper) => ({ caseFile, board }) => (desk) => {

    // null until those sheets are here, {} when they didn't come
    let sheets = null, coming = null;
    const bring = () => paper.more && (coming ||= part(paper.more).then((got) => (sheets = got), () => (sheets = {})).then(() => state.F && state.sheet && !state.sheet.startsWith("match") && typeFile()));
    // `m`: the match's answers; `F`: its file, read from `parts`; `sheet`: the sheet lying open; `typed`, `card`:
    // what was typed last
    const fresh = { m: null, F: null, parts: [], sheet: "", typed: "", card: "", laid: false };
    const state = { id: null, q: matchState(""), ...fresh };
    const sheetOf = (q) => [tabOf(q), q.p, q.tu, q.dm].join(":");


    function load(id) {

        const no = matchId(id);
        Object.assign(state, fresh, { id });
        desk.sheet.innerHTML = desk.cover.innerHTML = "";
        if(!no)
            return missing({ wrong: String(id ?? "") });
        const m = state.m = caseFile.matches.open(no, () => state.m === m && type());
        type();

    }


    function missing(got) {

        const html = paper.matchMissing(got);
        // said once: numbers for other screens still come in
        if(html === state.typed)
            return;
        put(html, "");
        desk.say("failed");
        desk.focus();

    }


    // the match as far as its answers are here
    function type() {

        const { m, id } = state;
        if(m.status === "loading") {

            put(paper.matchWaiting(id), "");
            return desk.say("loading");

        }
        if(m.status !== "ready")
            return missing({ [m.status]: m.status === "failed" ? m.why : m.id });
        const first = !state.F, news = read();
        if(first)
            noteCase(`match/${m.id}`, matchTitle(state.F));
        if(news)
            typeFile();
        said();
        // (the first sheet is whole: from here on a tab waits for nothing)
        if(!m.busy && !state.F.waits)
            bring();
        if(first)
            desk.focus();

    }


    const said = () => desk.say(state.F.waits || state.m.busy || (paper.more && !sheets && tabOf(state.q) !== "match") ? "loading" : "ready");


    // Reads the file again when one of its parts is new; says whether one was. The file stays the same object,
    // so the map table and the board laid out for it stay too
    function read() {

        const { m, parts: was } = state, { key } = against(m.mi), { S } = caseFile.see(NEEDS.boot), dists = caseFile.typical(key);
        // the names the pros go by come with the typical players
        const pros = caseFile.see(NEEDS.typical([key])).S, now = [S, dists, pros, m.names];
        if(state.F && now.every((x, i) => x === was[i]))
            return false;
        state.parts = now;
        if(!state.F || S !== was[0] || dists !== was[1])
            state.F = Object.assign(state.F || {}, matchFile(m.id, m.mi, { S, dists, board: state.F?.board }));
        nameThem(state.F, pros, m.names);
        return true;

    }


    // the same words again are left alone
    function put(html, card, how = {}) {

        if(how.turn || html !== state.typed) {

            state.typed = html;
            desk.type(html, how);

        }
        if(card !== state.card)
            desk.cover.innerHTML = state.card = card;

    }


    // The sheet that lies open at an address: on the Board the one it goes back to, and the scoreboard for one
    // this match has no data for
    function tabOf(q) {

        const want = q.tab === "board" ? backSheet(q) : q.tab;
        return want !== "board" && sheetsOf(state.F).some((s) => s.k === want) ? want : "match";

    }


    // types the open file on the sheet asked for; `turn`: turned over to it from the sheet beside
    function typeFile(turn = 0) {

        const { F, q, m, parts: [items] } = state, tabs = sheetsOf(F), names = () => caseFile.lookups || makeLookups(null), L = names();
        const addressOf = (k, p, keep = {}) => matchAddress(F.id, q, { tab: k, p, ...keep });
        const tab = tabOf(q);
        if(tab !== "match")
            bring();
        F.boardAddress = (t, c, m) => addressOf("board", q.p, { t, c, m, f: tab });
        // on the Board the match is laid on the table, once for each address: what comes later only adds names
        // and mustn't stop it playing
        if(q.tab === "board" && !state.laid)
            board?.open(F, q, { back: addressOf(tab, q.p, { tu: q.tu, dm: q.dm }), lookups: L, paper: paper.onMapPaper, story: F.A?.won != null ? paper.story?.(F.A) || null : null, addressOf: (keep) => addressOf("board", q.p, { f: q.f, ...keep }) });
        else if(q.tab === "board")
            board?.named(L);
        state.laid = q.tab === "board";
        state.sheet = sheetOf(q);
        // a player picked from the left page keeps the sheet open on them; from the scoreboard and what
        // decided it, it opens their mistakes
        const stay = ["mistakes", "fights", "souls", "time", "deaths"].includes(tab);
        const html = () => paper.matchPaper(F, { H: names().hero, I: names().item }, { tab, sheets: tabs, papers: sheets, pick: q.p, tu: q.tu, dm: q.dm, addressOf });
        put(html(), paper.matchCard(F, { pick: q.p, tab, tu: q.tu, papers: sheets, H: L.hero, castOf: (p) => addressOf(stay ? tab : "mistakes", p, { tu: q.tu, dm: q.dm }) }), { turn, name: tab });
        said();
        // the Souls sheet holds buys against players who bought in the same order: asked once the items are
        // known, then typed again
        if(tab === "souls" && items) {

            const pick = F.E?.players.find((x) => Number(x.account_id) === q.p)?.hero_id;
            const heroes = [...new Set([...(F.lanes || []).flatMap((x) => x.heroes).filter((H) => H.big).map((H) => H.hero_id), pick].filter(Boolean))];
            // kept for the day with the match
            const cache = { live: (key, ask, worth) => caseFile.cache.live(key, () => m.live(key, ask, worth)) };
            caseFile.load(NEEDS.heroes(heroes)).then(({ S }) => buyTimes({ S, api: caseFile.api, cache }, F, q.p)).then((got) => {

                if(got && state.m === m && state.sheet === sheetOf(q))
                    put(html(), state.card, { name: tab });

            }).catch(() => {});

        }

    }

    return {
        show(id, query) {

            const was = state.q, q = state.q = matchState(query);
            if(id !== state.id || !state.F)
                load(id);
            else {

                // names that didn't come are asked for again
                state.m.retry();
                state.laid = false;
                // another sheet or player turns the page in place; to and from the Board, and along its
                // timeline, the sheet stays as it is unless it changed
                const order = (k) => MATCH_SHEETS.findIndex((t) => t.k === k), away = q.tab === "board" || was.tab === "board";
                if(sheetOf(q) !== state.sheet)
                    return typeFile(away ? 1 : Math.sign(order(q.tab) - order(was.tab)) || 1);
                if(away)
                    typeFile();

            }
            if(q.tab !== "board")
                desk.focus();

        },
        leave() {

            Object.assign(state, fresh, { id: null });

        },
        retry() {

            // the match is here, only its other sheets aren't
            if(sheets && !sheets.decided && state.F) {

                sheets = coming = null;
                return typeFile();

            }
            load(state.id);

        },
        // the items or the typical players came, or newer ones did
        refresh: () => state.m && type(),
    };

};
