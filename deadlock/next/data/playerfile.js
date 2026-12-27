// A player's file as the sheets read it: which sheet and filters the address asks for, and the
// games every sheet works from after those filters, scored against typical players. No DOM.
// The scoring is today's (playerstats.js), so every number matches today's player page.

import { analyse } from "../../playerstats.js";

export const SHEETS = [
    {k: "overview", label: "Overview"}, {k: "heroes", label: "Heroes"}, {k: "performance", label: "Performance"},
    {k: "laning", label: "Laning"}, {k: "analysis", label: "Analysis"}, {k: "economy", label: "Economy"}, {k: "builds", label: "Builds"},
];
// every sheet is typed in the folder now (today's page is no longer opened from a tab)
export const TYPED = SHEETS.map((t) => t.k);
export const MODES = [{k: "all", label: "All modes"}, {k: "ranked", label: "Ranked"}, {k: "standard", label: "Standard"}, {k: "streetbrawl", label: "Street Brawl"}];
export const RANGES = [{k: "20", label: "Last 20"}, {k: "50", label: "Last 50"}, {k: "all", label: "Last 100"}];
export const RESULTS = [{k: "all", label: "All"}, {k: "win", label: "Wins"}, {k: "loss", label: "Losses"}];

const isBrawl = (m) => m.game_mode === "StreetBrawl" || m.game_mode === 4;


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
    const s = q.toString();
    return `#/player/${id}${s ? "?" + s : ""}`;

}


// which of the four modes a game is; detailed rows name the modes, the match history numbers them
export function modeOf(m) {

    if(![1, 4, "Ranked", "Unranked"].includes(m.match_mode))
        return null;
    if(isBrawl(m))
        return "streetbrawl";
    return m.match_mode === 4 || m.match_mode === "Ranked" ? "ranked" : "standard";

}


// penalised players lose even when their team won (outcome 2 to 4); 0 means unknown
export const wonHist = (m) => (m.player_match_outcome === 1 ? true : m.player_match_outcome >= 2 && m.player_match_outcome <= 4 ? false : m.match_result === m.player_team);


// `P`: loadPlayer's answer. Gives the detailed games in the mode (`all`), those after every filter
// (`rows`, scored in `A`), the match history after the filters (`hist`) and the heroes to pick from.
export function fileGames(P, state) {

    const modeOk = (m) => modeOf(m) && (state.mode === "all" || modeOf(m) === state.mode);
    const pick = (m, won) => (state.hero == null || m.hero_id === state.hero) && (state.result === "all" || won === (state.result === "win"));
    const all = P.games.filter(modeOk);
    let rows = all.filter((r) => pick(r, r.won));
    rows = state.range === "all" ? rows : rows.slice(0, Number(state.range));
    const A = analyse(rows, {dists: P.typical, brawl: P.typicalBrawl, lobbies: P.lobbies, accountId: P.id});
    const hist = P.history.filter((m) => modeOk(m) && pick(m, wonHist(m)));
    const heroIds = [...new Set(all.map((r) => r.hero_id))];
    return {all, rows, A, hist, heroIds};

}
