// The address of a player's file: which sheet, which games of it, and back. Loaded among the first (first.js), so it stays
// small. No DOM.

export const SHEETS = [
    {k: "overview", label: "Overview"}, {k: "heroes", label: "Heroes"}, {k: "performance", label: "Performance"},
    {k: "laning", label: "Laning"}, {k: "analysis", label: "Analysis"}, {k: "economy", label: "Economy"}, {k: "builds", label: "Builds"},
];
// every sheet is typed in the folder now (the flat site is no longer opened from a tab)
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
        // what takes two or three slow lookups for each core item, so only when asked for: the Analysis sheet's item timing
        // (true), and on the Builds sheet the hero whose times are held against the same build
        timing: q.tab === "builds" ? Number(q.timing) || false : q.timing === "1",
    };

}


// the address of player `id` with `state`, defaults left out (as the flat site writes it)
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
    if(state.tab === "analysis" ? state.timing === true : state.tab === "builds" && typeof state.timing === "number")
        q.set("timing", Number(state.timing));
    const s = q.toString();
    return `#/player/${id}${s ? "?" + s : ""}`;

}


// whether a sheet of these filters looks further back than the newest fifty games
export const readsAll = (state) => state.range === "all" || state.mode !== "all" || state.result !== "all" || state.hero != null;
