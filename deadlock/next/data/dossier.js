// One player's answers, asked in two waves and kept in the browser. No DOM: Node passes fakes.
//
//   first    side by side: the short list of the newest games, the detailed games, the rank, the profile
//   then     only what the open sheet reads (`want`): everyone in the newest games ("lobbies", with their
//            lanes and samples "lanes"), what fell in them ("fell") and what the player's deaths cost there ("dropped"),
//            the player's deaths ("more") and buys ("buys"), the history before the short list ("older"), every ranked game ("climb"), the people played with and against ("people")
//   bought   beside the first, for whoever opens the Builds sheet directly: the newest games with their buys, in one
//            question, so nothing there waits for another answer
//
// A player seen before shows at once from the store, and one question asks for what came after the newest
// match stored. Matches never change, so nothing of one is asked for twice. How the questions are worded:
// playerask.js; what the sheets make of the answers: playerfile.js.

import { ASK, askAll, askPeople, historyRow, badgeAfter, needsEntry, byMatch, moreByMatch, buysByMatch, fellByMatch, droppedByMatch, RECENT_LIMIT, DETAIL_LIMIT, BOUGHT_LIMIT, LOBBY_LIMIT } from "./playerask.js";
import { modeOf } from "./modes.js";
import { forTheDay } from "./cache.js";

// of the record in the store: another number and the stored ones are left alone
const VERSION = 1;
const MINUTE = 60 * 1000, DAY = 24 * 60 * MINUTE;
// the API keeps an answer this long, so asking sooner gives the same one
export const FRESH_MS = 2 * MINUTE;
// A match's details come some time after its line in the history. Games this young without them are looked
// for with every question, older ones once a day
const LATE_S = 2 * 86400;
// how long the browser's own database may take before the player is asked for from scratch
const PATIENCE_MS = 500;
const SAVE_MS = 300;

// The rank ranges the typical players are compared within (badge = tier * 10 + subrank)
export const RANK_RANGES = [
    { key: "low", label: "Initiate to Ritualist", min: 11, max: 66 },
    { key: "mid", label: "Emissary to Phantom", min: 71, max: 96 },
    { key: "high", label: "Ascendant", min: 101, max: 106 },
    { key: "eternus", label: "Eternus", min: 111, max: 116 },
];

const NOTHING = { get: async () => [], put: async () => {} };
const FIRST = ["history", "games", "rank", "profile"];
// the parts that come match by match, and how many of the newest games have them
const PER_MATCH = { lobbies: LOBBY_LIMIT, lanes: LOBBY_LIMIT, more: DETAIL_LIMIT, buys: DETAIL_LIMIT, fell: LOBBY_LIMIT, dropped: LOBBY_LIMIT };
const READ = { lobbies: byMatch, lanes: byMatch, more: moreByMatch, buys: buysByMatch, fell: fellByMatch, dropped: droppedByMatch };


// Every player opened in this page, each once. `api`: client.js; `store`: the players of browserStores();
// `rest`: how long nothing must come before the store is written (ms)
export function openDossiers({ api, store = NOTHING, clock = Date.now, rest = SAVE_MS }) {

    const open = new Map();
    return {
        // the player's dossier; `onNews` is called after every answer, until another caller takes its place
        open(id, onNews = null) {

            let d = open.get(id);
            if(!d)
                open.set(id, d = openDossier(id, { api, store, clock, rest }));
            else
                d.look();
            if(onNews)
                d.onNews = onNews;
            return d;

        },
    };

}


function openDossier(id, { api, store, clock, rest }) {

    // What is kept in the store. `asked`: when the newest games were last looked for, `combed`: when the older
    // ones without details were; `whole`: the history holds every game; `entries`: the rank they came to a
    // match with; `orders`: today's same-order buy times (orders.js)
    let D = { id, v: VERSION, opened: 0, asked: 0, combed: 0, profile: null, named: 0, rank: null, history: [], older: [], whole: false, games: [], climb: null, entries: {},
        lobbies: {}, lanes: {}, more: {}, buys: {}, fell: {}, dropped: {}, people: null, orders: { day: 0, kept: {} } };
    // the parts on their way (how many questions), those that failed, and the matches already asked about
    const going = new Map(), failed = new Set(), tried = Object.fromEntries(Object.keys(PER_MATCH).map((part) => [part, new Set()]));
    let wanted = new Set(), begun = false, view = null, saving = null;
    // the Builds sheet's first wave: its games, and whether they are all it can ever read (`deep`: as many are asked for)
    let bought = null, deep = false;
    const self = { id, onNews: null, look, want, retry, ...forTheDay({ book: () => D.orders, save, clock }),
        // the player as far as they are in: read()
        get P() {

            return (view ||= read());

        },
        // whether anything is still on its way
        get busy() {

            return !begun || going.size > 0;

        },
    };


    // ------------------------------------------------------------ asking

    // one question for `parts`; `take` puts the answer in its place
    async function ask(parts, question, take) {

        for(const p of parts) {

            going.set(p, (going.get(p) || 0) + 1);
            failed.delete(p);

        }
        try {

            take(await question());

        }
        catch {

            parts.forEach((p) => failed.add(p));

        }
        parts.forEach((p) => (going.get(p) > 1 ? going.set(p, going.get(p) - 1) : going.delete(p)));
        fill();
        news();

    }

    const news = () => {

        view = null;
        save();
        self.onNews?.();

    };


    const FIRST_ASK = {
        history: () => ask(["history"], () => askAll(api, { history: ASK.history(id) }), (x) => Object.assign(D, { history: x.history.map(historyRow), older: [], whole: x.history.length < RECENT_LIMIT })),
        games: () => ask(["games"], () => askAll(api, { games: ASK.games(id) }), (x) => ranked(D.games = x.games)),
        rank: () => ask(["rank"], () => api.get(`/v1/players/${id}/rank`), (x) => (D.rank = x)),
        profile: () => ask(["profile"], () => api.get("/v1/players/steam", { account_ids: id }), (x) => Object.assign(D, { profile: x?.[0] || null, named: clock() })),
    };


    // a game that leaves the newest hundred keeps its place in the climb
    const ranked = (rows) => rows.forEach((r) => (D.entries[r.match_id] = r.player_rank_initial_display_rank));


    // what an earlier visit left shows at once; otherwise the first wave
    const start = async () => {

        const late = new Promise((r) => setTimeout(() => r([]), PATIENCE_MS));
        const [had] = await Promise.race([store.get([id]).catch(() => []), late]);
        begun = true;
        if(had?.v === VERSION) {

            // (one stored before a part was asked for has none of it yet)
            D = { ...D, ...had };
            fill();
            news();
            return look();

        }
        D.asked = D.combed = clock();
        FIRST.forEach((p) => FIRST_ASK[p]());
        fill();

    };


    // Come back to: what came after the newest match in hand, in one question, unless that was just asked
    function look() {

        if(!begun || clock() - D.asked < FRESH_MS || FIRST.some((p) => going.has(p) || failed.has(p)) || going.has("newer"))
            return;
        const have = new Set(D.games.map((g) => g.match_id)), last = D.history[0]?.match_id || 0;
        const at = clock(), comb = at - D.combed > DAY, since = comb ? D.games.length < DETAIL_LIMIT ? 0 : D.games.at(-1).start_time : at / 1000 - LATE_S;
        const late = D.history.filter((m) => modeOf(m) && !have.has(m.match_id) && m.start_time > since).map((m) => m.match_id);
        const after = Math.min(...late.map((m) => m - 1), D.games[0]?.match_id || 0);
        ask(["newer"], () => askAll(api, { history: ASK.newHistory(id, last), games: ASK.newGames(id, after) }), (x) => {

            D.asked = at;
            if(comb)
                D.combed = at;
            // away for longer than the short list reaches: it starts over
            const gap = x.history.length >= RECENT_LIMIT, came = x.games.filter((g) => !have.has(g.match_id));
            Object.assign(D, { history: x.history.map(historyRow).concat(gap ? [] : D.history), older: gap ? [] : D.older, whole: D.whole && !gap, climb: gap ? null : D.climb,
                games: came.concat(D.games).sort((a, b) => b.start_time - a.start_time).slice(0, DETAIL_LIMIT) });
            ranked(came);
            if(!x.history.length && !came.length)
                return;
            FIRST_ASK.rank();
            if(at - D.named > DAY)
                FIRST_ASK.profile();

        });

    }


    // the matches a part is read for: the newest detailed games, or the newest in the history while those are on
    // their way
    const matchesOf = (part) => (D.games.length || !going.has("games") ? D.games : D.history.filter(modeOf)).slice(0, PER_MATCH[part]).map((g) => g.match_id);
    const lacking = (part) => matchesOf(part).filter((m) => !D[part][m]);


    // asks for what the open sheet reads and nobody has asked for yet, in one question where it can
    function fill() {

        if(!begun)
            return;
        if(wanted.has("bought") && going.has("games") && !bought && !going.has("bought") && !failed.has("bought")) {

            const n = deep ? DETAIL_LIMIT : BOUGHT_LIMIT;
            ask(["bought"], () => askAll(api, { bought: ASK.bought(id, n) }), (x) => {

                bought = { rows: x.bought, all: deep || x.bought.length < n };
                Object.assign(D.buys, buysByMatch(x.bought));

            });

        }
        const parts = {};
        for(const part of Object.keys(PER_MATCH)) {

            // (some of them are on their way already)
            const ids = wanted.has(part) && !failed.has(part) && !(part === "buys" && going.has("bought")) ? lacking(part).filter((m) => !tried[part].has(m)) : [];
            if(!ids.length)
                continue;
            ids.forEach((m) => tried[part].add(m));
            parts[part] = ASK[part](id, ids);

        }
        const names = Object.keys(parts);
        if(names.length)
            ask(names, () => askAll(api, parts), (x) => names.forEach((p) => Object.assign(D[p], READ[p](x[p]))));
        if(wanted.has("older") && !D.whole && D.history.length && !going.has("older") && !failed.has("older")) {

            const from = D.history.at(-1).start_time;
            ask(["older"], () => askAll(api, { older: ASK.older(id, from) }), (x) => {

                // (the short list may have started over meanwhile: then these don't follow on it, and fill asks anew)
                if(D.history.at(-1)?.start_time === from)
                    Object.assign(D, { older: x.older.map(historyRow), whole: true });

            });

        }
        if(wanted.has("climb") && !today(D.climb) && !going.has("climb") && !failed.has("climb"))
            ask(["climb"], () => askAll(api, { climb: ASK.climb(id), entries: ASK.entries(id) }), (x) => {

                D.climb = { rows: x.climb.map(historyRow), at: clock() };
                ranked(x.entries);

            });
        if(wanted.has("people") && !today(D.people) && !going.has("people") && !failed.has("people"))
            ask(["people"], () => askPeople(api, id), ({ missing, ...x }) => {

                // a part that failed is asked for again the next time
                D.people = { ...x, missing, at: missing.length ? 0 : clock() };
                if(missing.length)
                    failed.add("people");

            });

    }


    // whether a part that isn't looked for match by match is less than a day old
    function today(part) {

        return !!part && clock() - part.at < DAY;

    }


    // the parts the open sheet reads, beside the first wave. `all`: the Builds sheet reads further back than its usual range
    function want(parts, all = false) {

        wanted = new Set(parts);
        deep = all;
        fill();
        view = null;

    }


    // asks again for everything that failed
    function retry() {

        const again = [...failed];
        failed.clear();
        for(const p of again) {

            tried[p]?.clear();
            FIRST_ASK[p]?.();

        }
        fill();
        look();

    }


    // ------------------------------------------------------------ the store

    // written once nothing more is on its way, and only a file whose first wave came whole
    function save() {

        clearTimeout(saving);
        if(!going.size && !FIRST.some((p) => failed.has(p)))
            saving = setTimeout(() => {

                for(const part of Object.keys(PER_MATCH)) {

                    const mine = new Set(matchesOf(part).map(String));
                    D[part] = Object.fromEntries(Object.entries(D[part]).filter(([m]) => mine.has(m)));

                }
                D.opened = clock();
                store.put([D]);

            }, rest);

    }


    // ------------------------------------------------------------ reading

    // Everything in hand, in the shapes the sheets read. `missing`: the parts that didn't come; `waits`: those
    // on their way that nothing is there of yet; `rangeKey`: whose typical players they are held against
    // (typical and typicalBrawl themselves are the hourly job's: playerdesk.js); `asOf` (ms): what is here is
    // from then, because the newest games couldn't be asked for
    function read() {

        const badge = D.rank?.badge || 0, range = RANK_RANGES.find((g) => badge >= g.min && badge <= g.max) || null;
        const lobbies = {};
        for(const m of matchesOf("lobbies")) {

            const lanes = D.lanes[m] && new Map(D.lanes[m].map((r) => [r.player_slot, r]));
            if(D.lobbies[m])
                lobbies[m] = lanes ? D.lobbies[m].map((r) => ({ ...r, ...lanes.get(r.player_slot) })) : D.lobbies[m];

        }
        const here = { history: D.history.length, games: D.games.length, older: D.whole, climb: D.climb, people: D.people };
        // what was bought is waited for until the last game has it: a build of half of them would be another one
        const some = (part) => (part === "buys" ? matchesOf(part).length && !lacking(part).length : part === "bought" ? bought : part in PER_MATCH ? matchesOf(part).some((m) => D[part][m]) : here[part]);
        const coming = (part) => going.has(part) || (part === "buys" && going.has("bought")) || !begun || (part in PER_MATCH && going.has("games")) || (part === "older" && going.has("history"));
        const waits = new Set([...FIRST, ...wanted].filter((part) => !some(part) && coming(part)));
        const missing = [...new Set([...failed].flatMap((p) => (p === "people" ? D.people?.missing || ["mates", "rivals"] : p === "newer" || p === "bought" ? [] : p === "older" || p === "climb" ? "history" : p === "lanes" || p === "fell" || p === "dropped" ? "lobbies" : p)))];
        return {
            id, profile: D.profile, rank: D.rank, range: range?.label || "all ranks", rangeKey: range?.key || "all",
            history: D.older.length ? D.history.concat(D.older) : D.history, whole: D.whole,
            games: D.games.map((g) => ({ ...g, account_id: id, ...D.more[g.match_id], upgrades: D.buys[g.match_id] })), bought: bought?.rows || [], boughtAll: !!bought?.all, lobbies, fell: D.fell, dropped: D.dropped,
            climb: climb(), wholeClimb: D.whole || !!D.climb,
            mates: D.people?.mates, rivals: D.people?.rivals, names: D.people?.names || {},
            missing, waits, asOf: failed.has("newer") ? D.asked : null,
            // nothing to show: no games at all, and none of the calls for them failed
            noGames: !D.history.length && !D.games.length && !["history", "games"].some((p) => waits.has(p) || failed.has(p)),
        };

    }


    // The ranked games in hand, newest first, each with the rank after it. `unsure`: a game in Eternus whose
    // details aren't here, so that rank may be a few steps off
    function climb() {

        const all = D.climb?.rows || [], looked = today(D.climb);
        return D.history.filter((m) => !all.length || m.match_id > all[0].match_id).concat(all).filter((m) => m.match_mode === 4 && m.ranked_display_badge).map((m) => {

            const came = D.entries[m.match_id];
            return { ...m, ranked_display_badge: badgeAfter(m.ranked_display_badge, came), unsure: !looked && came == null && needsEntry(m.ranked_display_badge) };

        });

    }


    start();
    return self;

}
