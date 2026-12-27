// The parts of a player's file that need more than the player's own games: item timing against
// players who bought in the same order, the mistakes that repeat (the match analysis over the
// lobbies), the player's builds against the pros, and the real builds that win on their main hero.
// Async, no DOM. The calculations are today's (playerstats.js, analysis.js, matches.js, heroes.js),
// so the Analysis and Builds sheets give the same numbers as today's tabs; goal 27 moves them here.

import { heroBuild, buildOrder, isBrawl, avg } from "../../playerstats.js";
import { recurring, timing, LANE_BIG } from "../../analysis.js";
import { RANK_GROUPS, ORDER_ITEMS, itemTimeAt } from "../../core.js";
import { sameOrder } from "../../matches.js";
import { topBuilds, buildSkills } from "../../heroes.js";

// the sheets that wait for this; the others are typed from the player's games alone
export const NEEDS_MORE = ["analysis", "builds"];


// the context today's helpers ask for: the snapshot, the API and the live-call cache
const context = (S, api, cache) => ({S, api, live: cache ? cache.live : (key, fn) => fn()});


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
    const got = O.group && O.buys.length ? await sameOrder(ctx, hero, O.buys, O.group, G, true) : [];
    const times = new Map(O.buys.map((b, i) => [b.id, got[i] ? timing(b.t, got[i].usual, got[i].share) : null]));
    return {hero, B, pro: pro || null, times};

}


// across the three most played heroes (3+ games): on average, the share of same-order players who
// bought each core item later than the player's usual time; null with under 3 items known
async function itemTiming(ctx, rows) {

    const by = byHero(rows);
    const heroes = Object.keys(by).map(Number).filter((h) => by[h].length >= 3).sort((a, b) => by[b].length - by[a].length).slice(0, 3);
    const sets = await Promise.all(heroes.map((h) => buildTimes(ctx, h, by[h])));
    const later = sets.flatMap((x) => [...x.times.values()].filter((t) => t?.share != null).map((t) => 1 - t.share));
    return later.length >= 3 ? {later: avg(later), n: later.length} : null;

}


// the match analysis over the newest games with lobby data: which mistakes come back, how often
function repeats(S, P, rows) {

    return recurring(rows, P.lobbies || {}, Number(P.id), {
        itemCost: (item) => S.assets.items[item]?.cost ?? null,
        itemTime: (hero, item, badge) => itemTimeAt(S.general, hero, item, badge),
        brawlOf: isBrawl,
        distsOf: (brawl) => (brawl ? P.typicalBrawl : P.typical),
    });

}


// a winning build as plain data: name, id, author, record, items by category, skill order
function plainBuild(S, r) {

    const proName = Object.fromEntries((S.pro?.players || []).map((p) => [p.account_id, p.name]));
    const b = r.build, by = b.author_account_id;
    const heroAbilities = S.assets.heroes?.[r.hero_id]?.abilities || [];
    return {
        id: b.hero_build_id, name: b.name || "Untitled build", group: r.group,
        wins: r.wins, matches: r.matches, players: r.players,
        author: by ? {id: by, name: proName[by] || r.author?.name || "Account " + by, badge: r.author?.badge || 0} : null,
        cats: (b.details?.mod_categories || []).map((c) => ({name: c.name || "", items: (c.mods || []).map((m) => m.ability_id).filter((i) => S.assets.items[i])})).filter((c) => c.items.length),
        skills: buildSkills(heroAbilities, b),
    };

}


// `tab`: the sheet; `S`: the snapshot; `P`: loadPlayer's answer; `rows`: fileGames' rows; `hero`: the
// hero filter. -> what that sheet needs beyond the games, or null for a sheet that needs nothing.
export async function sheetExtra(tab, { S, api, cache, P, rows, hero = null }) {

    if(!NEEDS_MORE.includes(tab) || !S)
        return null;
    const ctx = context(S, api, cache);
    if(tab === "analysis")
        return {timing: await itemTiming(ctx, rows), repeats: repeats(S, P, rows)};

    // builds: the picked hero, else the three most played (3+ games)
    const by = byHero(rows);
    const heroes = hero != null
        ? [hero].filter((h) => by[h])
        : Object.keys(by).map(Number).filter((h) => by[h].length >= 3).sort((a, b) => by[b].length - by[a].length).slice(0, 3);
    if(!heroes.length)
        return {heroes, sets: [], wins: null};
    const [sets, wins] = await Promise.all([
        Promise.all(heroes.map((h) => buildTimes(ctx, h, by[h]))),
        topBuilds(ctx, heroes[0]).catch(() => null),
    ]);
    return {heroes, sets, wins: wins ? wins.map((r) => plainBuild(S, r)) : null};

}
