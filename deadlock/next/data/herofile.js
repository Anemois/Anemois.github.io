// A hero's file as its sheets read it: the address, the hero's numbers at one rank beside the
// average hero's, the pros' build path, the skill orders people play, and the live records (skill
// orders and winning builds). No DOM.

import { heroLine, RANKS } from "./heroline.js";
import { winningBuilds } from "./builds.js";
import { heroChanges } from "./heroagainst.js";
import { daysAgo } from "./client.js";
import { FEED } from "./patches.js";


// the sheets of a hero's file, in order
export const HERO_SHEETS = [{ k: "play", label: "How to play it" }, { k: "against", label: "Matchups & items" }, { k: "time", label: "Rank & time" }];


// `#/hero/<name>?rank=&tab=` -> the rank its numbers are read at and the sheet open
export function heroState(query = "") {

    const q = new URLSearchParams(query), rank = q.get("rank"), tab = q.get("tab");
    return { rank: RANKS.some((r) => r.key === rank) ? rank : "all", tab: HERO_SHEETS.some((t) => t.k === tab) ? tab : "play" };

}


export function heroAddress(slug, { rank = "all", tab = "play" } = {}) {

    const q = new URLSearchParams();
    if(rank !== "all")
        q.set("rank", rank);
    if(tab !== "play")
        q.set("tab", tab);
    const s = q.toString();
    return `#/hero/${encodeURIComponent(slug)}${s ? `?${s}` : ""}`;

}


// The hero `slug` names, with their numbers at `rank`: `me` is their row of the line-up (null when
// nobody played them there), `average` the mean over every hero in it. Null for an unknown name.
// A hero's small file holds no other hero, so what is worked out from all of them stands ready in it.
export function heroFile(S, look, slug, rank = "all") {

    const id = look.heroBySlug(slug);
    if(id == null)
        return null;
    const hero = look.hero(id), rows = heroLine(S, look.hero, rank)?.rows || [], ready = S.heroes?.[id]?.ranks?.[rank];
    const me = rows.find((r) => r.hero_id === id) || null;
    const mean = (get) => {

        const list = rows.map(get).filter((x) => x != null && isFinite(x));
        return list.length ? list.reduce((a, b) => a + b, 0) / list.length : null;

    };
    return {
        id, hero, rank, of: ready?.of ?? rows.length,
        abilities: (hero.abilities || []).map((a) => ({ id: a, ...look.ability(a) })),
        me: ready && me ? { ...me, place: ready.place } : me,
        average: ready?.average || { pick: mean((r) => r.pick_rate), ban: mean((r) => r.ban), kda: mean((r) => r.kda), nw: mean((r) => r.avg?.nw), dmg: mean((r) => r.avg?.dmg) },
        path: buildPath(S.pro?.cohorts?.pro?.builds?.[id]),
    };

}


const PHASES = [["Laning", "0–10 min", 0, 600], ["Mid game", "10–22 min", 600, 1320], ["Late game", "22+ min", 1320, Infinity]];
const SPIKES = [["weapon", "Weapon", "4.8k souls of weapon items"], ["vitality", "Vitality", "4.8k souls of vitality items"],
    ["spirit", "Spirit", "4.8k souls of spirit items"], ["t4", "First 6.4k item", "the first tier 4 item"]];


// The items pros finish, in order and by phase. Late items vary more, so the late phase also lists
// what at least a fifth of them buy (`mix`); `also`: the common situational ones not listed yet.
export function buildPath(b) {

    if(!b)
        return null;
    const path = b.path || [], core = new Set(b.cores?.[0]?.items || []), inPath = new Set(path.map((i) => i.item_id));
    const mix = (b.items || []).filter((i) => !inPath.has(i.item_id) && i.buy_s >= 1320 && i.buy_rate >= 0.2).sort((x, y) => x.buy_s - y.buy_s).slice(0, 6);
    const mixed = new Set(mix.map((i) => i.item_id));
    let no = 0;
    return {
        games: b.games,
        phases: PHASES.map(([name, span, from, to]) => ({
            name, span, mix: from === 1320 ? mix : [],
            items: path.filter((i) => i.buy_s >= from && i.buy_s < to).map((i) => ({ ...i, no: ++no, core: core.has(i.item_id) })),
        })),
        also: (b.situational || []).filter((i) => !mixed.has(i.item_id)),
        spikes: SPIKES.filter(([k]) => b.spikes?.[k] != null).map(([k, label, what]) => ({ label, what, at: b.spikes[k] })).sort((x, y) => x.at - y.at),
    };

}


// The skill orders people play, from the API's full orders: those that share their first 12 points
// count together. `top` is the most common one; `best` wins most among the ten most common with at
// least a quarter of its games (null when that is the most common one). Null with no orders.
export function skillOrders(rows) {

    const by = new Map();
    for(const r of rows || []) {

        if((r.abilities || []).length < 12)
            continue;
        const ids = r.abilities.slice(0, 12), key = ids.join("-");
        const o = by.get(key) || by.set(key, { ids, wins: 0, matches: 0 }).get(key);
        o.wins += r.wins;
        o.matches += r.matches;

    }
    const list = [...by.values()].sort((a, b) => b.matches - a.matches);
    if(!list.length)
        return null;
    const top = list[0];
    const best = list.slice(0, 10).filter((r) => r.matches >= top.matches * 0.25).sort((a, b) => b.wins / b.matches - a.wins / a.matches)[0];
    const steps = (o) => {

        const seen = {};
        return { wins: o.wins, matches: o.matches, steps: o.ids.map((id) => ({ id, up: (seen[id] = (seen[id] ?? -1) + 1) })) };

    };
    return { top: steps(top), best: best && best !== top ? steps(best) : null };

}


// The question behind skillOrders' rows, for the page and the hourly job (deadlock/answers.js)
export const skillQuery = (id) => ({ hero_id: id, min_unix_timestamp: daysAgo(14), game_mode: "normal", min_ability_upgrades: 12, min_matches: 20 });


// The skill orders asked live, as skillOrders reads them; null when they didn't come
export const askOrders = ({ api, cache }, id) => cache.live(`abilities-${id}`, () => api.get("/v1/analytics/ability-order-stats", skillQuery(id))).then(skillOrders).catch(() => null);


// The records of hero `id` that the numbers don't hold: {orders, builds, changes}. The hourly job asks for
// them in advance: `ready` has those in the hero's small file. The others are asked live, `live`: each a
// promise, of null when it didn't come. Kept in the cache, so picking a hero in the line-up can ask ahead.
// `file`: the case file; `v`: its view of the hero.
export function heroRecords(file, v, id) {

    const ready = {}, live = {}, { api, cache } = file, got = v.S.heroes?.[id] || {};
    const ask = {
        orders: () => askOrders({ api, cache }, id),
        builds: () => file.withPros(v.names, id).then(({ S }) => winningBuilds({ S, api, live: cache.live }, id)).catch(() => null),
        // the patch lines that name the hero or their abilities; none when the notes don't come
        changes: () => cache.live("patches", () => api.get(FEED)).catch(() => []).then((list) => heroChanges(list, namesOf(v.L, id))),
    };
    for(const k of Object.keys(ask))
        got[k] !== undefined ? (ready[k] = got[k]) : (live[k] = ask[k]());
    return { ready, live };

}


// the words a patch line names the hero by
const namesOf = (look, id) => [look.hero(id).name, ...(look.hero(id).abilities || []).map((a) => look.ability(a).name)];
