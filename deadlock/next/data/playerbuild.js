// What a player buys on one hero, from their games on it: the items that make up their build, their
// usual order of big items, their power spikes and what the pros buy that they don't. No DOM.

import { spikeTimes } from "../../core.js";

export const BUILD_MIN_SHARE = 0.25; // an item is part of the player's build when a quarter of their games on the hero buy it
export const BUILD_EVEN_S = 60; // buy times within a minute of the baseline count as on time (sell times are missing, see spikeTimes)
const midOf = (a) => {

    if(!a.length)
        return null;
    const s = a.slice().sort((x, y) => x - y), m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;

};


export const BUILD_CORE_SHARE = 0.5; // a big item is part of the player's build order when half their games on the hero buy it


// The player's usual order of big items on a hero, for the same-order buy times (orders.js):
// items of bigCost souls and up from heroBuild's list that half the games or more buy, in median buy
// order, each with that median time (buys: [{ id, t }], at most max). A pickup in fewer games is left
// out, so it doesn't narrow the players the items after it are held against. group: the rank group
// (from groups, by each game's average badge) that most of the games were in, or null with no badge.
export function buildOrder(B, rows, { assets, groups, bigCost, max = Infinity }) {

    const buys = B.items.filter((i) => i.share >= BUILD_CORE_SHARE && (assets.items[i.item_id]?.cost || 0) >= bigCost)
        .slice(0, max).map((i) => ({ id: i.item_id, t: i.time }));
    const count = {};
    for(const r of rows) {

        const g = r.average_badge ? groups.find((x) => x.key !== "all" && r.average_badge >= x.min && r.average_badge <= x.max) : null;
        if(g)
            count[g.key] = (count[g.key] || 0) + 1;

    }
    const top = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
    return { buys, group: top ? groups.find((x) => x.key === top[0]) : null };

}


// What a player buys on one hero, from their detail rows on it (upgrades with buy times):
//   items   bought in a quarter of the games or more, in the order they usually come: share of
//           games, their median buy time, and the typical time at each game's own rank (timeAt
//           per game, so a mix of ranks is judged fairly), with the typical share of games (share)
//   spikes  median time to 4.8k souls in each shop category, as the pro builds count it
//   missing items most pros on the hero buy (proPath) that the player buys in under a fifth of games
// assets is the snapshot's assets; only shop items in it count (ability points are not items).
export function heroBuild(rows, { assets, timeAt = () => null, share = () => null, proPath = [] } = {}) {

    const n = rows.length;
    const per = {};
    const reach = { weapon: [], vitality: [], spirit: [] };
    for(const r of rows) {

        const first = new Map();
        for(const u of r.upgrades || []) {

            const it = assets.items[u.item_id];
            if(!it || !(it.cost > 0) || u.game_time_s == null)
                continue;
            if(!first.has(u.item_id) || u.game_time_s < first.get(u.item_id))
                first.set(u.item_id, u.game_time_s);

        }
        for(const [id, t] of first) {

            const s = (per[id] ||= { item_id: id, games: 0, times: [], typical: [] });
            s.games++;
            s.times.push(t);
            const ty = timeAt(id, r.average_badge);
            if(ty)
                s.typical.push(ty);

        }
        const sp = spikeTimes([...first].map(([id, t]) => [id, t]), assets);
        for(const k of Object.keys(reach))
            if(sp[k] != null)
                reach[k].push(sp[k]);

    }
    const items = Object.values(per)
        .filter((s) => s.games >= 2 && s.games / n >= BUILD_MIN_SHARE)
        .map((s) => {

            const time = midOf(s.times);
            // the baseline only when it is known for most of the games that bought the item
            const typical = s.typical.length >= s.games / 2 ? midOf(s.typical) : null;
            return { item_id: s.item_id, games: s.games, share: s.games / n, typicalShare: share(s.item_id), time, typical, diff: typical != null ? time - typical : null };

        })
        .sort((a, b) => a.time - b.time);
    const mine = (id) => (per[id]?.games || 0) / (n || 1);
    return {
        games: n, wins: rows.filter((r) => r.won).length, items,
        // the same 30% rule as the pro builds: a category most games never reach has no spike
        spikes: Object.fromEntries(Object.entries(reach).map(([k, ts]) => [k, ts.length >= n * 0.3 ? midOf(ts) : null])),
        missing: n >= 5 ? proPath.filter((p) => mine(p.item_id) < 0.2).slice(0, 4) : [],
    };

}
