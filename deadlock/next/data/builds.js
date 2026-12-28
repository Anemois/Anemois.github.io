// Real in-game builds that win on a hero: picked by Eternus players and pros when their games
// started, ranked by the low end of their win rate's 95% range, so a build with a few lucky games
// doesn't top one with hundreds. Each comes with its id, author, items and skill order. No DOM.
// The same picks as today's hero page (heroes.js); data.mjs checks that they agree.

import { RANK_GROUPS } from "../../core.js";
import { NEEDS } from "./names.js";

// games a build needs in each group, and how many builds of each are shown
export const BUILD_MIN = { eternus: 20, pro: 3 };
const BUILD_SHOW = { eternus: 3, pro: 2 };
// the pros' report: this many over every hero, or on one hero
export const PRO_SHOW = { all: 6, hero: 4 };


// the low end of the 95% range (Wilson) of a win rate
function lowEnd(wins, games, z = 1.96) {

    if(!games)
        return 0;
    const p = wins / games;
    return (p + z * z / (2 * games) - z * Math.sqrt(p * (1 - p) / games + z * z / (4 * games * games))) / (1 + z * z / games);

}


// the `n` best of these records that won more than they lost. The API gives equal ones in any order, so the
// older build stands first
export function winners(rows, hero, n, skip = new Set()) {

    return (rows || []).filter((r) => (hero == null || r.hero_id === hero) && r.matches && r.wins > r.matches - r.wins && !skip.has(r.hero_build_id))
        .map((r) => ({ ...r, low: lowEnd(r.wins, r.matches) })).sort((a, b) => b.low - a.low || a.hero_build_id - b.hero_build_id).slice(0, n);

}


// The records a hero's file shows: the best from Eternus games, then the pros' best that aren't among them
export function heroPicks(top, pro, hero) {

    const a = winners(top, hero, BUILD_SHOW.eternus);
    const b = winners(pro, hero, BUILD_SHOW.pro, new Set(a.map((r) => r.hero_build_id)));
    return [...a.map((r) => ({ ...r, group: "eternus" })), ...b.map((r) => ({ ...r, group: "pro" }))];

}


// The records the pros' report shows, over every hero or on one
export const groupPicks = (rows, hero = null) => winners(rows, hero, hero != null ? PRO_SHOW.hero : PRO_SHOW.all).map((r) => ({ ...r, group: "pro" }));


// The order a build levels its abilities in: `up` 0 is the unlock (currency 2), 1 to 3 the upgrades
// (currency 1). Refunds and abilities that aren't the hero's are left out.
export function buildSkills(abilities, build) {

    const own = new Set(abilities || []), tier = {}, out = [];
    for(const c of build?.details?.ability_order?.currency_changes || []) {

        if(!own.has(c.ability_id) || !(c.delta < 0) || ![1, 2].includes(c.currency_type))
            continue;
        out.push({ id: c.ability_id, up: c.currency_type === 2 ? 0 : (tier[c.ability_id] = (tier[c.ability_id] || 0) + 1) });

    }
    return out.slice(0, 16);

}


// The builds that win on `hero`: up to three from Eternus games, then up to two from the pros' own
// that aren't among them. `ctx` = {S, api, live}. A build that can't be read is left out.
// Null when the records themselves didn't come from either group.
export async function winningBuilds(ctx, hero) {

    const { S, api, live } = ctx, ready = S.heroes?.[hero]?.builds;
    // in the hero's small file, once the hourly job has asked
    if(ready !== undefined)
        return ready;
    const eternus = RANK_GROUPS.find((g) => g.key === "eternus");
    const pros = (S.pro?.players || []).map((p) => p.account_id);
    let failures = 0;
    const ask = (key, params) => live(`builds-${key}-${hero}`, () => api.get("/v1/analytics/hero-build-stats", { hero_ids: hero, game_mode: "normal", ...params }))
        .catch(() => (failures++, []));
    const [top, pro] = await Promise.all([
        ask("eternus", { min_average_badge: eternus.min, max_average_badge: eternus.max, min_matches: BUILD_MIN.eternus }),
        pros.length ? ask("pro", { account_ids: pros.join(","), min_matches: BUILD_MIN.pro }) : [],
    ]);
    if(failures && !top.length && !pro.length)
        return null;
    return readBuilds(ctx, heroPicks(top, pro, hero));

}


// The pros' builds that win: up to six over every hero, or four on `hero`, from the games of the
// accounts in `accounts` (one group of pros), the same picks as today's Pro page. `key` names the
// group, so each group's answer is kept on its own. Null when the records didn't come.
export async function proWinningBuilds(ctx, key, accounts, hero = null) {

    if(!accounts.length)
        return [];
    const rows = await ctx.live(`builds-group-${key}-${hero ?? "all"}`, () => ctx.api.get("/v1/analytics/hero-build-stats",
        { game_mode: "normal", account_ids: accounts.join(","), min_matches: BUILD_MIN.pro, ...(hero != null ? { hero_ids: hero } : {}) })).catch(() => null);
    if(!rows)
        return null;
    return readBuilds(ctx, groupPicks(rows, hero));

}


// The builds of the wire's report `R` (proReport): {list, look}, the list as proWinningBuilds gives it and
// the lookups that know their heroes' abilities. From the small files once the hourly job has asked, else
// live. `file`: the case file.
export async function wireBuilds(file, R) {

    const group = NEEDS.pros(R.key), at = await file.load(R.pick != null ? [...group, ...NEEDS.heroes([R.pick])] : group);
    const ready = R.pick != null ? at.S?.heroes?.[R.pick]?.wire?.[R.key] : at.S?.pro?.wins?.[R.key];
    if(ready !== undefined)
        return { list: ready, look: at.L };
    let look = at.L;
    // a hero's abilities stand in their own file
    const withHeroes = async (ids) => {

        const v = await file.load([...group, ...NEEDS.heroes(ids)]);
        look = v.L;
        return v.S;

    };
    return { list: await proWinningBuilds({ S: at.S, api: file.api, live: file.cache.live, withHeroes }, R.key, R.accounts, R.pick), look };

}


// each record with its build's latest version (a build that can't be read is left out), its
// author's name and rank, its items by category and its skill order
async function readBuilds(ctx, rows) {

    const { api, live } = ctx, S = await ctx.withHeroes?.([...new Set(rows.map((r) => r.hero_id))]) ?? ctx.S;
    const latest = (r) => live(`build-${r.hero_build_id}`, () => api.get("/v1/builds", { build_id: r.hero_build_id, only_latest: true }))
        .then((x) => (Array.isArray(x) ? x[0]?.hero_build : null) || null).catch(() => null);
    const read = (await Promise.all(rows.map(async (r) => ({ ...r, build: await latest(r) })))).filter((r) => r.build);

    // the authors' Steam names and ranks, one ask each for the whole list; pros keep the name this site knows
    const ids = [...new Set(read.map((r) => r.build.author_account_id).filter(Boolean))].sort((x, y) => x - y);
    const key = ids.join(",");
    const [steam, ranks] = ids.length ? await Promise.all([
        live(`authors-${key}`, () => api.get("/v1/players/steam", { account_ids: key })).catch(() => []),
        live(`author-ranks-${key}`, () => api.get("/v1/players/rank", { account_ids: key })).catch(() => []),
    ]) : [[], []];
    const who = authorsOf(steam, ranks);
    return read.map((r) => describeBuild(S, r, r.build, who));

}


// the API's two answers about accounts -> {account id: {name, badge}}
export function authorsOf(steam, ranks) {

    const list = (x) => (Array.isArray(x) ? x : []), out = {};
    for(const p of list(steam))
        (out[p.account_id] ||= {}).name = (p.personaname || "").trim();
    for(const p of list(ranks))
        (out[p.account_id] ||= {}).badge = p.badge || 0;
    return out;

}


// One record `r` and its build as the papers read it. `who`: authorsOf's answer
export function describeBuild(S, r, build, who) {

    const { group, wins, matches, players } = r, by = build.author_account_id;
    const pro = by && S.pro?.players?.find((p) => p.account_id === by);
    return {
        id: build.hero_build_id, hero: r.hero_id, name: build.name || "Untitled build", group, wins, matches, players,
        author: by ? { id: by, name: pro?.name || who[by]?.name || "Account " + by, badge: who[by]?.badge || 0 } : null,
        cats: (build.details?.mod_categories || []).map((c) => ({ name: c.name || "", items: (c.mods || []).map((m) => m.ability_id).filter((i) => S.assets.items[i]) })).filter((c) => c.items.length),
        skills: buildSkills(S.assets.heroes?.[r.hero_id]?.abilities, build),
    };

}
