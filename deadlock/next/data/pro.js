// The wire: what the pros play, from the snapshot's pro part. One report for a group (all pros,
// Eternus 6, Night Shift) over a time range: its heroes, what they buy, the hero pairs they play,
// the most active players and the latest matches, with the same numbers as today's Pro page.
// No DOM; the real builds pros win with come from builds.js.

export const GROUPS = [{ k: "pro", label: "All pros" }, { k: "e6", label: "Eternus 6" }, { k: "dlns", label: "Night Shift" }];
export const RANGES = [{ k: "7", label: "This week" }, { k: "30", label: "30 days" }, { k: "90", label: "90 days" }];
export const HERO_SORTS = ["name", "pick", "wr", "kda", "nw", "games", "trend"];


// the address's own words: #/pro?c=e6&range=30&sort=wr&dir=asc&hero=haze
export function proState(query) {

    const q = new URLSearchParams(query || "");
    const c = GROUPS.some((g) => g.k === q.get("c")) ? q.get("c") : "pro";
    const range = RANGES.some((r) => r.k === q.get("range")) ? q.get("range") : "7";
    const sort = HERO_SORTS.includes(q.get("sort")) ? q.get("sort") : "pick";
    const dir = q.get("dir") === "asc" ? "asc" : q.get("dir") === "desc" ? "desc" : null;
    return { c, range, sort, dir, hero: q.get("hero") || null };

}


export function proAddress({ c = "pro", range = "7", sort = "pick", dir = null, hero = null } = {}) {

    const q = new URLSearchParams();
    if(c !== "pro")
        q.set("c", c);
    if(range !== "7")
        q.set("range", range);
    if(sort !== "pick")
        q.set("sort", sort);
    if(dir)
        q.set("dir", dir);
    if(hero)
        q.set("hero", hero);
    const s = q.toString();
    return "#/pro" + (s ? "?" + s : "");

}


// the share of games the group's players won: their colours are judged against it
export function proBase(c) {

    const wins = c.heroes.reduce((n, h) => n + h.wins, 0);
    return c.player_games ? wins / c.player_games : 0.5;

}


// The report for `state`, or null when the snapshot has no pro part. `L`: the lookups.
export function proReport(S, L, state) {

    const P = S?.pro;
    if(!P?.cohorts)
        return null;
    const key = P.cohorts[state.c] ? state.c : "pro";
    // longer ranges exist once the database reaches that far back
    const ranges = RANGES.filter((r) => r.k === "7" || P.ranges?.[r.k]);
    const range = ranges.some((r) => r.k === state.range) ? state.range : "7";
    const c = range === "7" ? P.cohorts[key] : P.ranges[range].cohorts[key];
    const from = range === "7" ? P.window?.from : P.ranges[range].from;
    const W = P.weeks;
    const heroes = (c?.heroes || []).map((h) => ({
        ...h, name: L.hero(h.hero_id).name, slug: L.hero(h.hero_id).slug,
        // the hero's share of pro picks each week, oldest first
        weeks: W?.heroes?.[h.hero_id] ? W.heroes[h.hero_id].map(([g], i) => (W.picks[i] ? g / W.picks[i] : 0)) : null,
    }));
    const pick = state.hero ? L.heroBySlug(state.hero) ?? null : null;
    const inGroup = (P.players || []).filter((p) => (key === "e6" ? p.e6 : key === "dlns" ? p.dlns : true));
    return {
        key, range, ranges, from, to: P.window?.to, label: GROUPS.find((g) => g.k === key).label,
        matches: c?.matches || 0, players: c?.players || 0, playerGames: c?.player_games || 0, base: c ? proBase(c) : 0.5,
        heroes, weekCount: W?.starts?.length || 0, maxPick: Math.max(...heroes.map((h) => h.pick_share), 0.0001),
        pick, pickName: pick != null ? L.hero(pick).name : null,
        accounts: inGroup.map((p) => p.account_id),
        active: inGroup.slice(0, 15),
        items: (c?.items || []).slice(0, 16),
        duos: (c?.duos || []).slice(0, 10),
        recent: (P.recent || []).slice(0, 8),
    };

}


// the heroes in the address's order, as the flat site sorts them: high first unless asked low first
export function sortHeroes(list, { sort, dir }) {

    const get = { name: (h) => h.name, pick: (h) => h.pick_share, wr: (h) => h.win_rate, kda: (h) => h.kda, nw: (h) => h.avg_nw, games: (h) => h.games, trend: (h) => h.pick_share }[sort] || ((h) => h.pick_share);
    const d = dir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {

        const x = get(a), y = get(b);
        return d * (typeof x === "string" ? x.localeCompare(y) : (x ?? -Infinity) - (y ?? -Infinity));

    });

}
