// The line-up's data: every hero at one rank with its rates, tier and averages, worked out as
// today's hero page does, plus the address of the wall and the order the paper list is sorted in.
// No DOM, so it runs in Node.

// the rank ranges the hourly job counts heroes in (core.js RANK_GROUPS; data.mjs checks they agree)
export const RANKS = [
    { key: "all", label: "All ranks" },
    { key: "low", label: "Initiate to Ritualist" },
    { key: "mid", label: "Emissary to Phantom" },
    { key: "high", label: "Ascendant" },
    { key: "eternus", label: "Eternus" },
];

const TIERS = [["S+", 0.55], ["S", 0.53], ["A", 0.51], ["B", 0.49], ["C", 0.47], ["D", 0]];


// the tier from the win rate pulled toward 50%, as if each hero had 500 more even games
export function tierOf(wins, matches) {

    const score = (wins + 250) / (matches + 500);
    return TIERS.find(([, min]) => score >= min)[0];

}


// this week's win rate minus last week's, all ranks: from the two weeks added up (the line-up's small
// file, `weeks`) or from the daily numbers (`trend`)
function weekChange({ trend, weeks }, hero) {

    const days = trend?.heroes?.[hero], ready = weeks?.[hero];
    if(!ready && !(days?.length >= 14))
        return null;
    const sum = (part) => part.reduce(([wins, games], [w, m]) => [wins + w, games + m], [0, 0]);
    const rate = ([wins, games]) => (games >= 200 ? wins / games : null);
    const now = rate(ready?.now || sum(days.slice(-7))), before = rate(ready?.before || sum(days.slice(-14, -7)));
    return now != null && before != null ? now - before : null;

}


// what the address asks for. `list`: the paper is out. The flat site always shows its table, so an
// old address that sorts it opens the paper.
export function lineState(query) {

    const q = new URLSearchParams(query);
    const rank = RANKS.some((r) => r.key === q.get("rank")) ? q.get("rank") : "all";
    const sort = q.get("sort");
    return { rank, list: q.get("view") === "table" || (sort != null && q.get("view") !== "grid"), sort: sort || "tier", dir: q.get("dir") === "asc" ? "asc" : "desc" };

}


export function lineAddress({ rank = "all", list = false, sort = "tier", dir = "desc" }) {

    const q = new URLSearchParams();
    if(rank !== "all")
        q.set("rank", rank);
    if(list) {

        q.set("view", "table");
        if(sort !== "tier" || dir !== "desc") {

            q.set("sort", sort);
            q.set("dir", dir);

        }

    }
    const text = q.toString();
    return "#/heroes" + (text ? "?" + text : "");

}


// The heroes at one rank. `rows` stand in the line's order: tier by tier, best win rate first in
// each (the tier leans on the number of games, so at a rank with few games it can differ from the
// plain win rate by a place or two). Null when the snapshot has no hero numbers.
export function heroLine(S, H, rank = "all") {

    const G = S?.general;
    const group = G?.groups?.[rank] || G?.groups?.all;
    if(!group?.heroes)
        return null;
    const bans = new Map((G.bans || []).map((b) => [b.hero_id, b.ban_rate]));
    const tierPlace = (t) => TIERS.findIndex(([k]) => k === t);
    const rows = group.heroes.filter((h) => S.assets.heroes[h.hero_id]).map((h) => {

        const hero = H(h.hero_id);
        return { ...h, name: hero.name, slug: hero.slug, picture: hero.card || hero.icon || "", type: hero.type || "",
            tier: tierOf(h.wins, h.matches), ban: bans.get(h.hero_id) ?? null, trend: rank === "all" ? weekChange(G, h.hero_id) : null };

    }).sort((a, b) => b.win_rate - a.win_rate);
    // `place`: the hero's place by win rate alone, which the list falls back on for equal values
    rows.forEach((r, i) => (r.place = i + 1));
    rows.sort((a, b) => tierPlace(a.tier) - tierPlace(b.tier) || a.place - b.place);
    return { rank, rows, matches: Math.round(group.player_rows / 12), days: G.window?.days };

}


// The heroes' five stone steps: [{step, rows}], best first; S+ stands with S, and a step nobody is on isn't there
export function stepsOf(rows) {

    return ["S", "A", "B", "C", "D"].map((step) => ({ step, rows: rows.filter((r) => r.tier[0] === step) })).filter((s) => s.rows.length);

}


// whom the 50% line stands before: the first who loses more than they win right after one who doesn't
export const firstUnder = (rows) => rows.find((r, i) => i && r.win_rate < 0.5 && rows[i - 1].win_rate >= 0.5)?.hero_id ?? null;


// `rows` in lines of at most `most`; `even`: lines as long as each other, else every line but the last is full
export function linesOf(rows, most, even) {

    const n = Math.ceil(rows.length / most), long = even ? Math.ceil(rows.length / n) : most;
    return Array.from({ length: n }, (_, i) => rows.slice(i * long, (i + 1) * long));

}


// what each column of the list sorts by
const SORTS = {
    name: (r) => r.name, tier: (r) => r.win_rate, wr: (r) => r.win_rate, pick: (r) => r.pick_rate, ban: (r) => r.ban,
    kda: (r) => r.kda, nw: (r) => r.avg?.nw, dmg: (r) => r.avg?.dmg, games: (r) => r.matches,
};


export function sortLine(rows, sort, dir) {

    const get = SORTS[sort] || SORTS.name;
    const d = dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => a.place - b.place).sort((a, b) => {

        const x = get(a), y = get(b);
        return d * (typeof x === "string" ? x.localeCompare(y) : (x ?? -Infinity) - (y ?? -Infinity));

    });

}


const plain = (s) => String(s).toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");


// the heroes a typed name points at: names starting with it (or with a word that does) come before
// names that only contain it
export function findInLine(rows, text) {

    const t = plain(text);
    if(!t)
        return [];
    const score = (name) => {

        if(plain(name).startsWith(t))
            return 0;
        if(name.split(/\s+/).some((w) => plain(w).startsWith(t)))
            return 1;
        return plain(name).includes(t) ? 2 : 9;

    };
    return rows.map((r) => [score(r.name), r]).filter(([s]) => s < 9).sort((a, b) => a[0] - b[0]).map(([, r]) => r);

}
