// A player's file on the desk: what is stored of them or the short list of their games is typed at once,
// and the sheet grows as the rest comes (data/dossier.js). Each sheet asks only for what it reads.

import { coverCard } from "./papers/file/cover.js";
import { filePaper } from "./papers/file/file.js";
import { waitingPaper, failedPaper } from "./papers/overview.js";
import { noteCase, playerTitle } from "./data/cases.js";
import { NEEDS } from "./data/names.js";
import { fileState, fileGames, partsOf, notYet, SHEETS } from "./data/playerfile.js";
import { sheetExtra, itemTiming, repeats, heroesOf } from "./data/playerextra.js";
import { distsByHero, isBrawl } from "./data/scores.js";

// the people played with are asked for this far before their block scrolls into view
const AHEAD = "0px 0px 400px 0px";
// nothing that names or sums up the player came: no profile, no history and no games
const nothingCame = (P) => P.missing.includes("profile") && P.missing.includes("history") && !P.games.length;


// `names(id)`: a name already known for that id (from the drawer's tab), shown while the file loads
export const playerKind = ({ caseFile, names = () => "" }) => (desk) => {

    const { sheet, cover } = desk;
    // `d`: the player's dossier; `live`: answers the small files don't have yet; `extras`: the Analysis and
    // Builds sheets' further records by address, so turning back is instant; `people`: their block was seen
    const state = { id: null, d: null, file: fileState(""), failed: false, typed: "", card: "", focused: false, people: false, live: {}, extras: new Map(), counted: null };
    let watcher = null;

    function load(id) {

        // what failed for the last file is asked for again with this one
        state.live = Object.fromEntries(Object.entries(state.live).filter(([, x]) => x !== null));
        Object.assign(state, { id, d: caseFile.players.open(id, () => state.id === id && type()), failed: false, typed: "", card: "", focused: false, people: false, extras: new Map(), counted: null });
        desk.say("loading");
        sheet.scrollTop = 0;
        type();

    }


    // ------------------------------------------------------------ what comes from the hourly job

    // an answer the small files don't have: asked of the API, once; undefined until it is here, null when it failed
    function live(key, ask) {

        if(!(key in state.live)) {

            state.live[key] = undefined;
            caseFile.cache.live(key, ask).catch(() => null).then((x) => {

                state.live[key] = x;
                if(state.d)
                    type();

            });

        }
        return state.live[key];

    }


    // The player with the typical players of their rank range and, when they play it, of street brawl
    function withTypical(P) {

        const waits = new Set(P.waits), missing = P.missing.slice(), keys = { typical: P.rangeKey };
        // the short list knows the modes before the detailed games are here
        if((P.games.length ? P.games : P.history.slice(0, 100)).some(isBrawl))
            keys.typicalBrawl = "brawl";
        const out = { ...P, typical: {}, typicalBrawl: {}, waits, missing };
        if(waits.has("rank")) {

            waits.add("typical");
            return out;

        }
        const { S, status } = caseFile.see(NEEDS.typical(Object.values(keys)));
        for(const [part, key] of Object.entries(keys)) {

            const rows = S?.typical?.[key] ?? (S || status === "none" ? live(`typical-${key}`, () => askTypical(P, key)) : undefined);
            if(rows)
                out[part] = rows;
            else
                rows === undefined ? waits.add("typical") : missing.push(part);

        }
        return out;

    }


    const askTypical = ({ badges }, key) => caseFile.api.get("/v1/analytics/player-stats/metrics", { bucket: "hero", game_mode: key === "brawl" ? "street_brawl" : "normal",
        match_mode: "ranked,unranked", ...(key === "brawl" ? {} : { min_average_badge: badges?.min, max_average_badge: badges?.max }) }).then(distsByHero);


    // The patch list dates the Performance sheet's "patch by patch"; until it is here that part is left out.
    // The small file holds the newest 20: games from before those need the whole list
    function patchesFor(P) {

        const { S, status } = caseFile.see(NEEDS.patches), list = S?.patches, first = P.games.at(-1)?.start_time;
        if(list?.length && !(first < list.at(-1).t))
            return list;
        return (S || status === "none") && live("patches", () => caseFile.api.get("/v1/patches")) || list || [];

    }


    // ------------------------------------------------------------ typing

    // the player's file as it is now; `turn` = the paper is turned over to it
    function type(turn = 0) {

        const { d, file, id } = state;
        d.want([...partsOf(d.P, file), ...(state.people ? ["people"] : [])]);
        const P = withTypical(d.P);
        state.failed = nothingCame(P);
        // nothing at all is here yet
        const blank = !P.history.length && !P.games.length && (P.waits.has("history") || P.waits.has("games"));
        const H = (h) => caseFile.lookups?.hero(h) || { name: `Hero ${h}`, slug: String(h) };
        const I = (i) => caseFile.lookups?.item(i) || { name: `Item ${i}`, slug: String(i) };
        const name = names(id);
        const html = state.failed ? failedPaper(id, name) : blank ? waitingPaper(id, P.profile?.personaname || name)
            : filePaper(P, file, { H, I, extra: extraFor(P), patches: file.tab === "performance" ? patchesFor(P) : [], fallbackName: name });
        if(turn || html !== state.typed) {

            desk.type(html, { turn, name: file.tab });
            state.typed = html;

        }
        const waits = [...P.waits].some((part) => part !== "people");
        const card = coverCard(blank ? { id, profile: P.profile, history: [] } : P, { fallbackName: name });
        if(card !== state.card)
            cover.innerHTML = state.card = card;
        if(state.failed)
            desk.say("failed");
        else if(blank || waits)
            desk.say("loading");
        else {

            noteCase(`player/${id}`, playerTitle(P, name));
            desk.say(P.missing.length ? "partial" : "ready");

        }
        // a sheet still growing is short, and its end stands higher than it will
        watchPeople(!waits);
        // the heading takes the keyboard once there is something to read
        if(!state.focused && !blank) {

            state.focused = true;
            desk.focus();

        }

    }


    // the block of the people played with sits at the end of the Overview, and few read that far
    function watchPeople(grown) {

        watcher?.disconnect();
        watcher = null;
        const block = sheet.querySelector(`[data-part="people"]`);
        if(!block || state.people || !grown)
            return;
        const seen = () => {

            watcher?.disconnect();
            state.people = true;
            type();

        };
        watcher = new IntersectionObserver((list) => list.some((e) => e.isIntersecting) && seen(), { root: desk.scroller, rootMargin: AHEAD });
        watcher.observe(block);

    }


    // ------------------------------------------------------------ the records beyond the games

    // the same-order buy times are kept for the day with the player, everything else while the page is open
    const cacheOf = (d) => ({ live: (key, ask, worth) => caseFile.cache.live(key, () => (key.startsWith("order-") ? d.live(key, ask, worth) : ask())) });

    // what the Analysis and Builds sheets read beside the games, as far as it is here; null for the others
    function extraFor(P) {

        const { tab, mode, range, result, hero, timing } = state.file;
        if(!["analysis", "builds"].includes(tab) || notYet(P, state.file))
            return null;
        const { rows } = fileGames(P, state.file), d = state.d;
        const key = [tab, mode, range, result, hero, P.games[0]?.match_id].join("|");
        if(tab === "builds") {

            if(!state.extras.has(key))
                pull(key, d, async () => {

                    const heroes = heroesOf(tab, rows, hero), files = NEEDS.heroes(heroes);
                    // it also shows the first hero's winning builds
                    const { S } = await (heroes.length ? caseFile.withPros(files, heroes[0]) : caseFile.load(files));
                    const got = await sheetExtra(tab, { S, api: caseFile.api, cache: cacheOf(d), P, rows, hero });
                    if(!got)
                        throw new Error("no numbers");
                    return got;

                }, { failed: true });
            return state.extras.get(key);

        }
        const kept = d.known(key);
        if(timing && kept === undefined && !state.extras.has(key))
            pull(key, d, async () => {

                let lost = false;
                const { S } = await caseFile.load(NEEDS.heroes(heroesOf(tab, rows)));
                return d.live(key, () => itemTiming({ S, api: caseFile.api, cache: cacheOf(d), rows, onLost: () => (lost = true) }), () => !lost);

            }, "failed");
        return { repeats: recurring(P, rows, key), timing: kept !== undefined ? kept : timing ? state.extras.has(key) && state.extras.get(key) !== null ? state.extras.get(key) : "asked" : "ask" };

    }


    // the match analysis over fifty lobbies takes a moment, so it is done again only for other games
    function recurring(P, rows, key) {

        const of = `${key}|${Object.keys(P.lobbies).join()}|${!!caseFile.lookups}`;
        if(state.counted?.of !== of)
            state.counted = { of, got: repeats(caseFile.see(NEEDS.boot).S || { assets: { items: {} } }, P, rows) };
        return state.counted.got;

    }


    // asks for one sheet's records; typed again when they come. `lost` stands for them when they didn't:
    // shown once, and the next visit to the sheet asks again
    function pull(key, d, ask, lost) {

        state.extras.set(key, null);
        ask().catch(() => lost).then((got) => {

            if(state.d !== d)
                return;
            state.extras.set(key, got);
            type();
            if(got === lost)
                state.extras.delete(key);

        });

    }


    return {
        home: "cabinet", label: "The player",
        show(id, query) {

            const before = state.file;
            state.file = fileState(query);
            const order = (k) => SHEETS.findIndex((t) => t.k === k);
            if(id !== state.id || state.failed)
                return load(id);
            // whatever failed is asked for again with the next sheet, and newer games after a while
            state.d.retry();
            if(JSON.stringify(before) !== JSON.stringify(state.file))
                type(Math.sign(order(state.file.tab) - order(before.tab)) || 1);
            else
                desk.focus();

        },
        leave() {

            watcher?.disconnect();
            Object.assign(state, { id: null, d: null });

        },
        // the hourly numbers came, or newer ones did
        refresh: () => state.d && type(),
        retry() {

            state.d?.retry();
            if(state.id)
                load(state.id);

        },
    };

};
