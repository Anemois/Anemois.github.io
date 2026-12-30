// The parts of a player's file that need more than the player's own rows: what they buy on a hero beside the
// pros, the times of those buys against players who bought in the same order (slow lookups, asked only on a
// press), and the mistakes that repeat (the match analysis over the lobbies). No DOM. The match analysis is
// match/, the builds playerbuild.js, the buy times orders.js.

import { heroBuild, buildOrder } from "./playerbuild.js";
import { isBrawl, avg } from "./scores.js";
import { sameOrder, orderKey } from "./orders.js";
import { recurring } from "../match/recurring.js";
import { timing } from "../match/souls.js";
import { LANE_BIG } from "../match/lanes.js";
import { RANK_GROUPS, ORDER_ITEMS } from "../../core.js";


function byHero(rows) {

    const by = {};
    for(const r of rows)
        (by[r.hero_id] ||= []).push(r);
    return by;

}


// What the player buys on a hero, from their games on it alone, and the big items whose times can be held against the same
// build (`order`: {buys, group}, no buys where there is nothing to hold them against). Street brawl buys run on another clock, so
// brawl games are left out when there are three others, and a hero played mostly in brawl gets no baseline. No call
function buildOn(S, hero, games) {

    const G = S.general || {}, all = G.groups?.all?.heroes?.find((x) => x.hero_id === hero);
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
    return {hero, B, pro: pro || null, order: O.group ? O : {buys: [], group: null}};

}


// The Builds sheet: the build on each of its heroes. `S`: a view with those heroes' files
export function buildsOn(S, rows, hero = null) {

    const by = byHero(rows);
    return heroesOf("builds", rows, hero).map((h) => buildOn(S, h, by[h]));

}


// ---------------------------------------------------------------- against the same build: two or three slow lookups an item

const asOrder = ({hero, order}) => ({ hero, buys: order.buys, group: order.group, shares: true });
export const timesKey = (set) => orderKey(asOrder(set));

// sameOrder's answer for a build of buildsOn -> {item id: how the player's buy lies in it}
export const timesOf = ({order}, got) => new Map(order.buys.map((b, i) => [b.id, got[i] ? timing(b.t, got[i].usual, got[i].share) : null]));

// Each core big item's buy time among players of the hero at the rank most of these games were in, who bought it after the
// same big items. Throws when nothing is known because calls failed
export async function sameBuild({ S, api, cache, onLost = () => {}, limit }, set) {

    let lost = false;
    const got = set.order.buys.length ? await sameOrder({ api, live: cache ? cache.live : (key, fn) => fn(), onLost: () => {

        lost = true;
        onLost();

    } }, { ...asOrder(set), general: S.general || {}, limit }) : [];
    if(lost && !got.some(Boolean))
        throw new Error("the buy times didn't come");
    return timesOf(set, got);

}


// across the three most played heroes (3+ games): on average, the share of same-order players who
// bought each core item later than the player's usual time; null with under 3 items known. Throws when
// that is because calls failed. `S`: a view with those heroes' files
export async function itemTiming({ S, api, cache, rows, onLost = () => {} }) {

    let lost = false;
    const by = byHero(rows), hears = () => {

        lost = true;
        onLost();

    };
    const sets = await Promise.all(heroesOf("analysis", rows).map((h) => sameBuild({ S, api, cache, onLost: hears }, buildOn(S, h, by[h])).catch(() => new Map())));
    const later = sets.flatMap((times) => [...times.values()].filter((t) => t?.share != null).map((t) => 1 - t.share));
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
