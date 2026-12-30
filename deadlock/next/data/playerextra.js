// The parts of a player's file that need more than the player's own games: item timing against
// players who bought in the same order, the mistakes that repeat (the match analysis over the
// lobbies), the player's builds against the pros, and the real builds that win on their main hero.
// Async, no DOM. The match analysis is match/, the builds playerbuild.js, the buy times orders.js.

import { heroBuild, buildOrder } from "./playerbuild.js";
import { isBrawl, avg } from "./scores.js";
import { sameOrder } from "./orders.js";
import { recurring } from "../match/recurring.js";
import { timing } from "../match/souls.js";
import { LANE_BIG } from "../match/lanes.js";
import { RANK_GROUPS, ORDER_ITEMS } from "../../core.js";
import { winningBuilds } from "./builds.js";

// the sheets that wait for this; the others are typed from the player's games alone
export const NEEDS_MORE = ["analysis", "builds"];


// the context the helpers ask for: the snapshot, the API and the live-call cache
const context = (S, api, cache, onLost) => ({S, api, onLost, live: cache ? cache.live : (key, fn) => fn()});


function byHero(rows) {

    const by = {};
    for(const r of rows)
        (by[r.hero_id] ||= []).push(r);
    return by;

}


// A hero's build from the player's games on it, with each core big item's buy time among players of
// the hero at the rank most of these games were in, who bought it after the same big items. Street
// brawl buys run on another clock, so brawl games are left out when there are three others, and a
// hero played mostly in brawl gets no baseline.
async function buildTimes(ctx, hero, games) {

    const S = ctx.S, G = S.general || {};
    const all = G.groups?.all?.heroes?.find((x) => x.hero_id === hero);
    const typical = G.hero_items?.[hero] || [];
    const pro = S.pro?.cohorts?.pro?.builds?.[hero];
    const normal = games.filter((r) => !isBrawl(r));
    const brawl = normal.length < 3;
    const list = brawl ? games : normal;
    const B = heroBuild(list, {
        assets: S.assets,
        // hero_items lists items in 3% of the hero's games and up, so a missing one is under 3%
        share: (id) => (all?.matches && typical.length ? (typical.find((x) => x[0] === id)?.[1] || 0) / all.matches : null),
        proPath: pro?.path || [],
    });
    const O = brawl ? {buys: [], group: null} : buildOrder(B, list, {assets: S.assets, groups: RANK_GROUPS, bigCost: LANE_BIG, max: ORDER_ITEMS});
    const got = O.group && O.buys.length ? await sameOrder(ctx, { hero, buys: O.buys, group: O.group, general: G, shares: true }) : [];
    const times = new Map(O.buys.map((b, i) => [b.id, got[i] ? timing(b.t, got[i].usual, got[i].share) : null]));
    return {hero, B, pro: pro || null, times};

}


// across the three most played heroes (3+ games): on average, the share of same-order players who
// bought each core item later than the player's usual time; null with under 3 items known. Throws when
// that is because calls failed. `S`: a view with those heroes' files
export async function itemTiming({ S, api, cache, rows, onLost = () => {} }) {

    let lost = false;
    const ctx = context(S, api, cache, () => {

        lost = true;
        onLost();

    });
    const by = byHero(rows), heroes = heroesOf("analysis", rows);
    const sets = await Promise.all(heroes.map((h) => buildTimes(ctx, h, by[h])));
    const later = sets.flatMap((x) => [...x.times.values()].filter((t) => t?.share != null).map((t) => 1 - t.share));
    if(later.length < 3 && lost)
        throw new Error("the buy times didn't come");
    return later.length >= 3 ? {later: avg(later), n: later.length} : null;

}


// the match analysis over the newest games with lobby data: which mistakes come back, how often. No call
export function repeats(S, P, rows) {

    return recurring(rows, P.lobbies || {}, Number(P.id), {
        itemCost: (item) => S.assets.items[item]?.cost ?? null,
        brawlOf: isBrawl, fell: P.fell, dropped: P.dropped,
        distsOf: (brawl) => (brawl ? P.typicalBrawl : P.typical),
    });

}


// the heroes a sheet looks into: the one picked, else the three most played (3+ games)
export function heroesOf(tab, rows, hero = null) {

    const by = byHero(rows);
    if(tab === "builds" && hero != null)
        return [hero].filter((h) => by[h]);
    return Object.keys(by).map(Number).filter((h) => by[h].length >= 3).sort((a, b) => by[b].length - by[a].length).slice(0, 3);

}


// `tab`: the sheet; `S`: the snapshot, or a view of heroesOf's heroes; `P`: the player (playerfile.js); `rows`: fileGames' rows; `hero`: the
// hero filter. -> what that sheet needs beyond the games, or null for a sheet that needs nothing.
export async function sheetExtra(tab, { S, api, cache, P, rows, hero = null }) {

    if(!NEEDS_MORE.includes(tab) || !S)
        return null;
    const ctx = context(S, api, cache);
    if(tab === "analysis")
        return {timing: await itemTiming({ S, api, cache, rows }), repeats: repeats(S, P, rows)};

    // builds: the picked hero, else the three most played (3+ games)
    const by = byHero(rows), heroes = heroesOf(tab, rows, hero);
    if(!heroes.length)
        return {heroes, sets: [], wins: null};
    const [sets, wins] = await Promise.all([
        Promise.all(heroes.map((h) => buildTimes(ctx, h, by[h]))),
        winningBuilds(ctx, heroes[0]).catch(() => null),
    ]);
    return {heroes, sets, wins};

}
