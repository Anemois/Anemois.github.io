// The wanted wall: the game's own ranked ladder for one region, or one hero's ladder there, through
// deadlock-api.com, as today's Leaderboard page reads it. The first nine hang on posters, the rest is
// the list beside them, a hundred ranks to a page. No DOM.

import { NEEDS } from "./names.js";

export const REGIONS = [{ k: "Europe", label: "Europe" }, { k: "NAmerica", label: "North America" }, { k: "Asia", label: "Asia" }, { k: "SAmerica", label: "South America" }, { k: "Oceania", label: "Oceania" }];
export const PAGE = 100;
// how many of the ladder hang on posters: the first one big, then two, then six
export const POSTERS = 9;


// the address's own words: #/leaderboard?region=Asia&hero=haze&page=1
export function wantedState(query) {

    const q = new URLSearchParams(query || "");
    const region = REGIONS.some((r) => r.k === q.get("region")) ? q.get("region") : "Europe";
    return { region, hero: q.get("hero") || null, page: Math.max(0, Math.floor(Number(q.get("page")) || 0)) };

}


export function wantedAddress({ region = "Europe", hero = null, page = 0 } = {}) {

    const q = new URLSearchParams();
    if(region !== "Europe")
        q.set("region", region);
    if(hero)
        q.set("hero", hero);
    if(page)
        q.set("page", String(page));
    const s = q.toString();
    return "#/leaderboard" + (s ? "?" + s : "");

}


// The ladder for `state`: {entries} or {error}. `ctx`: {api, live(key, fn)}; `L`: the lookups.
// A hero that isn't known asks for the whole region, as the flat site does.
export async function ladder(ctx, L, state) {

    const hero = state.hero ? L.heroBySlug(state.hero) ?? null : null;
    try {

        const r = await ctx.live(`lb-${state.region}-${hero}`, () => ctx.api.get(`/v1/leaderboard/${state.region}${hero != null ? "/" + hero : ""}`));
        return { hero, entries: r?.entries || [] };

    }
    catch(e) {

        return { hero, entries: [], error: e.message || String(e) };

    }

}


// The ladder for `state` and who the pros are: {got, S}, as wantedWall reads them. A region's ladder comes
// from its small file; a hero's own, and one the hourly job never got, is asked live. `file`: the case file
export async function openLadder(file, state) {

    const { L } = state.hero ? await file.load(NEEDS.boot) : {}, hero = L?.heroBySlug(state.hero) ?? null;
    if(hero == null) {

        const { S } = await file.load(NEEDS.ladder(state.region)), rows = S?.ladders?.[state.region];
        if(rows)
            return { got: { hero, rows }, S };

    }
    const people = file.load(NEEDS.people), look = L || (await file.load(NEEDS.boot)).L;
    const got = look && await ladder({ api: file.api, live: file.cache.live }, look, state);
    return { got, S: (await people).S };

}


// One entry as the wall shows it. Names are not unique: `id` is set when the API found exactly one account, or when exactly one of
// those it found is a pro's (an Eternus 6 or Night Shift account under a name high on the ladder); `shared` counts the accounts when it
// found more. Where the ladder names no heroes, a pro's are the ones they play most. `pros`: account id -> pro player.
export function wantedRow(e, pros = {}) {

    const ids = e.possible_account_ids || [], known = ids.filter((x) => pros[x]);
    const id = ids.length === 1 ? ids[0] : known.length === 1 ? known[0] : null, named = (e.top_hero_ids || []).slice(0, 3);
    return {
        rank: e.rank, name: e.account_name || "Hidden", id, shared: ids.length > 1 ? ids.length : 0, dlns: !!pros[known[0]]?.dlns,
        heroes: named.length || !id ? named : (pros[id]?.heroes || []).slice(0, 3).map(([hero]) => hero),
    };

}


// everyone on the ladder `got` ({entries}, or {rows} already read)
export function everyone(S, got) {

    const pros = Object.fromEntries((S?.pro?.players || []).map((p) => [p.account_id, p]));
    return got?.rows || (got?.entries || []).map((e) => wantedRow(e, pros));

}


// The wall for `state` from the ladder `got` ({entries, error, hero}, or {rows} already read): the posters, the page of the list,
// how many pages there are, and what to say when there is nothing. `S`: the snapshot (for the pros).
export function wantedWall(S, got, state) {

    const all = everyone(S, got);
    const pages = Math.ceil(all.length / PAGE);
    const page = Math.min(state.page, Math.max(0, pages - 1));
    return {
        region: state.region, hero: got?.hero ?? null, error: got?.error || "", total: all.length,
        posters: all.slice(0, POSTERS), page, pages, rows: all.slice(page * PAGE, (page + 1) * PAGE),
    };

}
