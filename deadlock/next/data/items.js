// The evidence shelf's data: every shop item with its all-rank numbers, the marks that say when a
// number misleads, the shelf's address (#/items with ?slot=, ?tier=, ?sort=, ?dir=, ?view=list,
// ?find=), and finding an item by a typed name. No DOM.

import { itemTags } from "./itemtags.js";

export const TYPES = [
    { k: "weapon", label: "Weapon", mark: "▲" },
    { k: "vitality", label: "Vitality", mark: "✚" },
    { k: "spirit", label: "Spirit", mark: "●" },
];
export const TIERS = [
    { k: "1", label: "800", roman: "I" },
    { k: "2", label: "1,600", roman: "II" },
    { k: "3", label: "3,200", roman: "III" },
    { k: "4", label: "6,400", roman: "IV" },
];
export const SORTS = ["name", "tier", "buy", "wr", "split", "t", "pro"];


// Every shop item with its numbers; `buy` is the share of players who bought it at least once,
// `pro` the pros' row of the week, `tags` today's marks. Same rows as today's itemRows.
export function itemRows(S, I) {

    if(!S?.general?.items)
        return [];
    const players = S.general.groups?.all?.player_rows || S.general.item_scale || 1;
    const pros = new Map((S.pro?.cohorts?.pro?.items || []).map((i) => [i.item_id, i]));
    return S.general.items.filter((i) => S.assets.items[i.item_id]).map((i) => {

        const it = I(i.item_id);
        const row = { ...i, name: it.name, slug: it.slug, slot: it.slot, tier: it.tier, cost: it.cost, active: !!it.active, buy: i.matches / players, pro: pros.get(i.item_id) || null };
        row.tags = itemTags(row.name, row);
        return row;

    });

}


// the bags in shelf order: by type, then tier, then price, then name
export function shelfOrder(rows) {

    const type = (r) => TYPES.findIndex((t) => t.k === r.slot);
    return [...rows].sort((a, b) => type(a) - type(b) || a.tier - b.tier || (a.cost || 0) - (b.cost || 0) || a.name.localeCompare(b.name));

}


// what the address asks for; anything unknown is left at its default
export function shelfState(query) {

    const q = new URLSearchParams(query);
    const slot = TYPES.some((t) => t.k === q.get("slot")) ? q.get("slot") : "all";
    const tier = TIERS.some((t) => t.k === q.get("tier")) ? q.get("tier") : "all";
    // the flat site's items page always showed its table, so an old address that sorts it opens the list
    const list = q.get("view") === "list" || (SORTS.includes(q.get("sort")) && !q.has("view"));
    return { slot, tier, sort: SORTS.includes(q.get("sort")) ? q.get("sort") : "buy", dir: q.get("dir") === "asc" ? "asc" : "desc", list, find: q.get("find") || "" };

}


export function shelfAddress({ slot = "all", tier = "all", sort = "buy", dir = "desc", list = false, find = "" }) {

    const q = new URLSearchParams();
    if(slot !== "all")
        q.set("slot", slot);
    if(tier !== "all")
        q.set("tier", tier);
    if(list)
        q.set("view", "list");
    if(sort !== "buy" || dir !== "desc") {

        // hung up, the list keeps its order for next time; without a view a sorted address opens it
        if(!list)
            q.set("view", "shelf");
        q.set("sort", sort);
        if(dir !== "desc")
            q.set("dir", dir);

    }
    if(find)
        q.set("find", find);
    const s = q.toString();
    return "#/items" + (s ? "?" + s : "");

}


export const matches = (r, { slot, tier }) => (slot === "all" || r.slot === slot) && (tier === "all" || String(r.tier) === tier);


// the rows sorted as today's table sorts them (cost sorts by tier, then how many bought it)
export function sortRows(rows, sort, dir) {

    const get = {
        name: (r) => r.name, tier: (r) => r.tier * 1e6 + r.buy, buy: (r) => r.buy, wr: (r) => r.win_rate,
        split: (r) => (r.wr_early != null ? r.wr_early - r.wr_late : null), t: (r) => r.avg_buy_s, pro: (r) => r.pro?.buy_rate,
    }[sort] || ((r) => r.buy);
    const d = dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {

        const x = get(a), y = get(b);
        return d * (typeof x === "string" ? String(x).localeCompare(y) : (x ?? -Infinity) - (y ?? -Infinity));

    });

}


// a typed name: an item whose name starts with it, else one with a word that does, else any part
export function findItem(rows, text) {

    const t = String(text || "").trim().toLowerCase();
    if(!t)
        return null;
    const by = (f) => rows.filter(f).sort((a, b) => a.name.length - b.name.length)[0];
    return by((r) => r.name.toLowerCase().startsWith(t)) || by((r) => r.name.toLowerCase().split(/[\s-]+/).some((w) => w.startsWith(t))) || by((r) => r.name.toLowerCase().includes(t)) || null;

}


// ---------------------------------------------------------------- one item's record (#/item/<name>)

export const RECORD_SORTS = ["hero", "buy", "wr", "vs", "t"];


// what the record's address asks for: the heroes' order (?sort=, ?dir=)
export function recordState(query) {

    const q = new URLSearchParams(query);
    return { sort: RECORD_SORTS.includes(q.get("sort")) ? q.get("sort") : "buy", dir: q.get("dir") === "asc" ? "asc" : "desc" };

}


export function recordAddress(slug, { sort = "buy", dir = "desc" } = {}) {

    const q = sort === "buy" && dir === "desc" ? "" : `?sort=${sort}${dir === "asc" ? "&dir=asc" : ""}`;
    return `#/item/${encodeURIComponent(slug)}${q}`;

}


// The item's record: its row of numbers (as on the shelf) and the heroes who buy it, each with how
// often (share of the hero's games), their win rate with it, that against the hero's own, and when.
// `peers`: the rows of its own type and tier, who wins most first. Null for a name no item has.
export function itemRecord(S, L, slug) {

    const id = L.itemBySlug(slug);
    if(id == null || !S?.assets?.items?.[id])
        return null;
    const it = L.item(id);
    const rows = itemRows(S, L.item), row = rows.find((r) => r.item_id === id) || null;
    const games = new Map((S.general?.groups?.all?.heroes || []).map((h) => [String(h.hero_id), h]));
    const heroes = Object.entries(S.general?.hero_items || {}).flatMap(([hid, list]) => {

        const x = list.find(([iid]) => iid === id);
        const g = games.get(hid);
        return x && g && S.assets.heroes?.[hid] ? [{ hero: Number(hid), name: L.hero(hid).name, slug: L.hero(hid).slug, buy: x[1] / g.matches, wr: x[2] / x[1], base: g.win_rate, vs: x[2] / x[1] - g.win_rate, t: x[3] }] : [];

    });
    // the twenty heroes who buy it most, as the flat site lists them
    heroes.sort((a, b) => b.buy - a.buy);
    return { id, item: it, row, tags: row ? row.tags : itemTags(it.name, {}), heroes: heroes.slice(0, 20), peers: rows.filter((r) => r.slot === it.slot && r.tier === it.tier).sort((a, b) => b.win_rate - a.win_rate) };

}


export function sortHeroes(list, { sort, dir }) {

    const d = dir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => sort === "hero" ? d * a.name.localeCompare(b.name) : d * ((a[sort] ?? -Infinity) - (b[sort] ?? -Infinity)));

}
