// A player's file as the sheets read it: which sheet and filters the address asks for, and the
// games every sheet works from after those filters, scored against typical players. No DOM.
// The numbers come from playerform.js.

import { analyse } from "./playerform.js";
import { isBrawl, modeOf, wonHist } from "./modes.js";

export { modeOf, wonHist };

export const SHEETS = [
    {k: "overview", label: "Overview"}, {k: "heroes", label: "Heroes"}, {k: "performance", label: "Performance"},
    {k: "laning", label: "Laning"}, {k: "analysis", label: "Analysis"}, {k: "economy", label: "Economy"}, {k: "builds", label: "Builds"},
];
// every sheet is typed in the folder now (today's page is no longer opened from a tab)
export const TYPED = SHEETS.map((t) => t.k);
export const MODES = [{k: "all", label: "All modes"}, {k: "ranked", label: "Ranked"}, {k: "standard", label: "Standard"}, {k: "streetbrawl", label: "Street Brawl"}];
export const RANGES = [{k: "20", label: "Last 20"}, {k: "50", label: "Last 50"}, {k: "all", label: "Last 100"}];
export const RESULTS = [{k: "all", label: "All"}, {k: "win", label: "Wins"}, {k: "loss", label: "Losses"}];


// the address's query (`?tab=...&mode=...`) -> the state, with today's defaults and old names
export function fileState(query = "") {

    const q = Object.fromEntries(new URLSearchParams(query));
    return {
        tab: SHEETS.some((t) => t.k === q.tab) ? q.tab : "overview",
        // "unranked" was the old name for standard
        mode: q.mode === "unranked" ? "standard" : MODES.some((m) => m.k === q.mode) ? q.mode : "all",
        range: ["20", "all"].includes(q.range) ? q.range : "50",
        result: ["win", "loss"].includes(q.result) ? q.result : "all",
        hero: q.hero && Number(q.hero) ? Number(q.hero) : null,
        // the Analysis sheet's item timing: two or three slow lookups for each core item, so only when asked for
        timing: q.timing === "1",
    };

}


// the address of player `id` with `state`, defaults left out (as today's page writes it)
export function fileAddress(id, state) {

    const q = new URLSearchParams();
    if(state.tab !== "overview")
        q.set("tab", state.tab);
    if(state.mode !== "all")
        q.set("mode", state.mode);
    if(state.range !== "50")
        q.set("range", state.range);
    if(state.result !== "all")
        q.set("result", state.result);
    if(state.hero)
        q.set("hero", state.hero);
    if(state.timing && state.tab === "analysis")
        q.set("timing", "1");
    const s = q.toString();
    return `#/player/${id}${s ? "?" + s : ""}`;

}


// whether a game is in the mode and passes every filter of `state`; `won`: how it went
const inMode = (state) => (m) => modeOf(m) && (state.mode === "all" || modeOf(m) === state.mode);
const picked = (state) => (m, won) => (state.hero == null || m.hero_id === state.hero) && (state.result === "all" || won === (state.result === "win"));


// the detailed games in the mode (`all`) and those after every filter (`rows`)
export function gamesOf(P, state) {

    const pick = picked(state), all = P.games.filter(inMode(state)), rows = all.filter((r) => pick(r, r.won));
    return {all, rows: state.range === "all" ? rows : rows.slice(0, Number(state.range))};

}


// the match history in the mode after the filters
export function histOf(P, state) {

    const modeOk = inMode(state), pick = picked(state);
    return P.history.filter((m) => modeOk(m) && pick(m, wonHist(m)));

}


// `P`: a dossier's P (dossier.js) with the typical players. Gives gamesOf's games, scored in `A`, the match
// history after the filters (`hist`) and the heroes to pick from.
export function fileGames(P, state) {

    const {all, rows} = gamesOf(P, state);
    const A = analyse(rows, {dists: P.typical, brawl: P.typicalBrawl, lobbies: P.lobbies, accountId: P.id});
    const heroIds = [...new Set(all.map((r) => r.hero_id))];
    return {all, rows, A, hist: histOf(P, state), heroIds};

}


// the newest ranked games after the filters, for the Overview's climb
const CLIMB = 30;
export function climbOf(P, state) {

    const modeOk = inMode(state), pick = picked(state);
    return P.climb.filter((m) => modeOk(m) && pick(m, wonHist(m))).slice(0, CLIMB);

}


// ---------------------------------------------------------------- in two waves

const READS = { overview: ["lobbies"], heroes: ["older"], performance: ["lobbies"], laning: ["lobbies", "lanes"], analysis: ["lobbies", "lanes", "more", "fell", "dropped"], economy: [], builds: ["more"] };


// The parts of the dossier a sheet reads beside the first wave
export function partsOf(P, state) {

    const parts = READS[state.tab];
    if(state.tab !== "overview" || P.waits.has("history") || P.waits.has("games"))
        return parts;
    // the short list holds the climb of nearly everyone; filters can leave it short
    const climb = climbOf(P, state);
    return climb.some((m) => m.unsure) || (climb.length < CLIMB && !P.wholeClimb) ? [...parts, "climb"] : parts;

}


// Whether a sheet has nothing to say yet. The Overview starts from the short list alone
export const notYet = (P, state) => (state.tab === "overview" ? !P.history.length && !P.games.length : state.tab === "heroes" ? P.waits.has("history") || P.waits.has("older") || early(P)
    : early(P) || (state.tab !== "performance" && READS[state.tab].some((part) => P.waits.has(part))));

// no game can be scored yet: the detailed ones or the typical players are on their way
export const early = (P) => P.waits.has("games") || P.waits.has("typical");


// what there is to sum up by now: the detailed games, or the short list in their place
export const inHand = (P) => (early(P) && !P.games.length ? {...P, games: earlyGames(P)} : P);

// the short list's games as detailed rows, as far as it goes: no damage, so no scores
export const earlyGames = (P) => P.history.filter(modeOf).slice(0, 100).map((m) => ({
    match_id: m.match_id, account_id: P.id, hero_id: m.hero_id, start_time: m.start_time, duration_s: m.match_duration_s, game_mode: m.game_mode, match_mode: m.match_mode,
    won: wonHist(m), kills: m.player_kills, deaths: m.player_deaths, assists: m.player_assists, net_worth: m.net_worth, last_hits: m.last_hits,
}));
