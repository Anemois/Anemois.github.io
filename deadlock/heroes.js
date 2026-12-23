// The hero tier list (#/heroes) and one hero's page (#/hero/<name>).
import { RANK_GROUPS } from "./core.js";
import { changesFor, changesCard } from "./patches.js";
import { esc, pct, num, short, mmss, signed, href, img, itemImg, tierOf, tierBadge, tone, bar, help, tagHtml, tabs, sortTable, card, empty, stat, spark, day, rankName, rankImg, folder } from "./ui.js";


const RANK_TABS = RANK_GROUPS.map((g) => ({ k: g.key, label: g.key === "all" ? "All ranks" : g.label }));


// One row per hero in a rank range: win, pick and ban rates, tier, averages and the weekly trend.
export function heroRows(ctx, rank = "all") {

    const { S, L } = ctx;
    const G = S.general;
    const g = G.groups[rank] || G.groups.all;
    const bans = Object.fromEntries((G.bans || []).map((b) => [b.hero_id, b.ban_rate]));
    const rows = g.heroes.filter((h) => S.assets.heroes[h.hero_id]).map((h) => ({
        ...h,
        name: L.H(h.hero_id).name,
        tier: tierOf(h.wins, h.matches),
        ban: bans[h.hero_id] ?? null,
        trend: rank === "all" ? weekChange(G.trend, h.hero_id) : null,
    }));
    rows.sort((a, b) => b.win_rate - a.win_rate);
    rows.forEach((r, i) => (r.place = i + 1));
    return rows;

}


// This week's win rate minus last week's, from the daily numbers (all ranks).
export function weekChange(trend, hero) {

    const d = trend?.heroes?.[hero];
    if(!d || d.length < 14)
        return null;
    const wr = (part) => {

        const [w, m] = part.reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]);
        return m >= 200 ? w / m : null;

    };
    const now = wr(d.slice(-7)), before = wr(d.slice(-14, -7));
    return now != null && before != null ? now - before : null;

}


const arrow = (x) => (x == null || Math.abs(x) < 0.003 ? "" : `<span class="trend ${x > 0 ? "up" : "down"}">${x > 0 ? "▲" : "▼"}${Math.abs(x * 100).toFixed(1)}</span>`);


// ------------------------------------------------------------ the tier list

export function heroesView(ctx, q) {

    const { S, L } = ctx;
    const rank = q.rank || "all";
    const view = q.view || "table";
    const rows = heroRows(ctx, rank);
    const g = S.general.groups[rank] || S.general.groups.all;
    const link = (extra) => href("heroes", { rank: rank === "all" ? null : rank, view: view === "table" ? null : view, sort: q.sort, dir: q.dir, ...extra });

    const head =
        `<header class="dl-hero">` +
        `<p class="kicker">Deadlock · ${rows.length} heroes · ${num(Math.round(g.player_rows / 12))} ranked matches · last ${S.general.window.days} days</p>` +
        `<h1>Hero tier list <span>&amp; win rates</span></h1>` +
        `</header>`;
    const controls =
        `<div class="dl-bar">` +
        tabs(RANK_TABS, rank, (k) => link({ rank: k === "all" ? null : k })) +
        tabs([{ k: "table", label: "Table" }, { k: "grid", label: "Tiers" }], view, (k) => link({ view: k === "table" ? null : k }), "small") +
        help("tiers") +
        `</div>`;

    if(view === "grid")
        return head + controls + tierGrid(ctx, rows);

    const maxPick = Math.max(...rows.map((r) => r.pick_rate || 0), 0.0001);
    const cols = [
        { k: "name", label: "Hero", get: (r) => r.name, fmt: (r) => L.heroLink(r.hero_id, L.H(r.hero_id).type ? `<small>${esc(L.H(r.hero_id).type)}</small>` : "") },
        { k: "tier", label: "Tier", n: 1, get: (r) => r.win_rate, fmt: (r) => tierBadge(r.tier) },
        { k: "wr", label: "Win rate", n: 1, get: (r) => r.win_rate, fmt: (r) => `<b class="${tone(r.win_rate)}">${pct(r.win_rate)}</b>${arrow(r.trend)}`, title: "The arrow is this week against last week (all ranks)" },
        { k: "pick", label: "Pick rate", title: "Share of matches with this hero in them", get: (r) => r.pick_rate, fmt: (r) => `${bar(r.pick_rate, maxPick)}${pct(r.pick_rate)}` },
        { k: "ban", label: "Ban rate", n: 1, get: (r) => r.ban, fmt: (r) => pct(r.ban) },
        { k: "kda", label: "K / D / A", n: 1, get: (r) => r.kda, fmt: (r) => r.avg ? `<span class="kda">${r.avg.k.toFixed(1)} / ${r.avg.d.toFixed(1)} / ${r.avg.a.toFixed(1)}</span>` : r.kda.toFixed(2) },
        { k: "nw", label: "Souls", n: 1, get: (r) => r.avg?.nw, fmt: (r) => short(r.avg?.nw) },
        { k: "dmg", label: "Damage", n: 1, get: (r) => r.avg?.dmg, fmt: (r) => short(r.avg?.dmg) },
        { k: "games", label: "Matches", n: 1, get: (r) => r.matches, fmt: (r) => num(r.matches) },
    ];
    return head + controls + sortTable({
        cols, rows, sort: q.sort || "tier", dir: q.dir,
        link: (k, dir) => link({ sort: k, dir }),
        rowAttr: (r) => `data-href="${href("hero/" + L.H(r.hero_id).slug)}" class="click"`,
        cls: "heroes",
    });

}


// Rows of portraits, one row per tier.
export function tierGrid(ctx, rows, limit = 99) {

    const { L } = ctx;
    const by = {};
    for(const r of rows)
        (by[r.tier] ||= []).push(r);
    return `<div class="tiers">` + ["S+", "S", "A", "B", "C", "D"].filter((t) => by[t]).map((t) =>
        `<div class="tier-row">${tierBadge(t)}<div class="tier-cards">` +
        by[t].slice(0, limit).map((r) => `<a class="hcard" href="${href("hero/" + L.H(r.hero_id).slug)}">${img(L.H(r.hero_id).card || L.H(r.hero_id).icon, "")}<span class="nm">${esc(r.name)}</span><span class="wr ${tone(r.win_rate)}">${pct(r.win_rate)}</span></a>`).join("") +
        `</div></div>`).join("") + `</div>`;

}


// ------------------------------------------------------------ one hero

export async function heroView(ctx, slug, q) {

    const { S, L } = ctx;
    const id = L.heroBySlug(slug);
    if(id == null)
        return `<h1>No hero called “${esc(slug)}”</h1><p><a href="${href("heroes")}">All heroes</a></p>`;
    const h = L.H(id);
    const rank = q.rank || "all";
    const rows = heroRows(ctx, rank);
    const me = rows.find((r) => r.hero_id === id);

    // the live skill order is the only thing this page fetches itself
    const skills = await ctx.live(`abilities-${id}`, () => ctx.api.get("/v1/analytics/ability-order-stats", {
        hero_id: id, min_unix_timestamp: Math.floor(Date.now() / 1000) - 14 * 86400, game_mode: "normal", min_ability_upgrades: 12, min_matches: 20,
    })).catch(() => null);

    const header =
        `<header class="dl-herohead">` +
        (h.card ? `<div class="art">${img(h.card, h.name)}</div>` : "") +
        `<div class="who">` +
        `<p class="kicker">${esc(h.type || "hero")}${h.complexity ? ` · complexity ${"■".repeat(h.complexity)}${"□".repeat(Math.max(0, 3 - h.complexity))}` : ""}</p>` +
        `<h1>${esc(h.name)} ${me ? tierBadge(me.tier) : ""}</h1>` +
        (h.role ? `<p class="role">${esc(h.role)}</p>` : "") +
        (h.tags?.length ? `<p class="htags">${h.tags.map((t) => `<span>${esc(t)}</span>`).join("")}</p>` : "") +
        (h.abilities?.length ? `<div class="abil">${h.abilities.map((a, i) => `<span title="${esc(L.AB(a).name)}">${img(L.AB(a).icon, "")}<b>${i + 1}</b><small>${esc(L.AB(a).name)}</small></span>`).join("")}</div>` : "") +
        `</div></header>`;

    // the rank tabs are the folder's tabs (ui.js folder), as on the match and player pages: every card under
    // them is read at that rank
    const nav = tabs(RANK_TABS, rank, (k) => href("hero/" + h.slug, { rank: k === "all" ? null : k }), "ptabs htabs");
    const strip =
        `<div class="dl-strip">` +
        (me
            ? stat(`<span class="${tone(me.win_rate)}">${pct(me.win_rate)}</span>`, "Win rate", `#${me.place} / ${rows.length} ${arrow(me.trend)}`) +
              stat(pct(me.pick_rate), "Pick rate") +
              stat(pct(me.ban), "Ban rate") +
              stat(me.kda.toFixed(2), "KDA", me.avg ? `${me.avg.k.toFixed(1)} / ${me.avg.d.toFixed(1)} / ${me.avg.a.toFixed(1)}` : "") +
              stat(short(me.avg?.nw), "Souls", "per match") +
              stat(short(me.avg?.dmg), "Damage", "per match") +
              stat(short(me.matches), "Matches")
            : `<p class="empty">No ranked games on ${esc(h.name)} in this range.</p>`) +
        `</div>`;

    const changes = await changesFor(ctx, [h.name, ...(h.abilities || []).map((a) => L.AB(a).name)]).catch(() => []);

    const builds = await topBuilds(ctx, id).catch(() => null);

    // the skill order sits beside the builds, so the two columns end near each other
    const left = buildsCard(ctx, id, builds) + buildCard(ctx, id) + itemsCard(ctx, id, me);
    const right = skillCard(ctx, id, skills) + matchupCard(ctx, id) + rankCard(ctx, id) + lengthCard(ctx, id) + trendCard(ctx, id) + changesCard(changes) + prosCard(ctx, id);
    return header + folder(nav, strip + `<div class="dl-cols"><div class="main">${left}</div><aside>${right}</aside></div>`);

}


// Real in-game builds (by build id) that Eternus players and pros picked when their games started, with
// those games' results, ranked by a cautious win rate (the low end of its 95% range), so a build with a
// few lucky games doesn't top one with hundreds. The build's own items come from its latest version.
const BUILD_MIN = { eternus: 20, pro: 3 }; // games a build needs in each group
const BUILD_SHOW = { eternus: 3, pro: 2 };
const wilsonLow = (w, n, z = 1.96) => (n ? (w / n + z * z / (2 * n) - z * Math.sqrt((w / n) * (1 - w / n) / n + z * z / (4 * n * n))) / (1 + z * z / n) : 0);


// the best n rows with more wins than losses, by the cautious rate (heroId limits them to one hero)
function winners(rows, n, { heroId, skip = new Set() } = {}) {

    return (rows || []).filter((r) => (heroId == null || r.hero_id === heroId) && r.matches && r.wins > r.matches - r.wins && !skip.has(r.hero_build_id))
        .map((r) => ({ ...r, low: wilsonLow(r.wins, r.matches) })).sort((a, b) => b.low - a.low).slice(0, n);

}


// each row with its build's latest version; rows whose build can't be read are dropped
async function withBuilds(ctx, rows, group) {

    const detail = (r) => ctx.live(`build-${r.hero_build_id}`, () => ctx.api.get("/v1/builds", { build_id: r.hero_build_id, only_latest: true }))
        .then((x) => (Array.isArray(x) ? x[0]?.hero_build : null) || null).catch(() => null);
    return (await Promise.all(rows.map(async (r) => ({ ...r, group, build: await detail(r) })))).filter((r) => r.build);

}


// Each build's author by their Steam name and current rank badge (one ask each for the whole list).
// The pros keep the name this site knows them by; a blank Steam name reads "Account <id>".
async function withAuthors(ctx, rows) {

    const ids = [...new Set(rows.map((r) => r.build.author_account_id).filter(Boolean))].sort((a, b) => a - b);
    if(!ids.length)
        return rows;
    const key = ids.join(",");
    const [steam, ranks] = await Promise.all([
        ctx.live(`authors-${key}`, () => ctx.api.get("/v1/players/steam", { account_ids: key })).catch(() => []),
        ctx.live(`author-ranks-${key}`, () => ctx.api.get("/v1/players/rank", { account_ids: key })).catch(() => []),
    ]);
    const name = Object.fromEntries((Array.isArray(steam) ? steam : []).map((p) => [p.account_id, (p.personaname || "").trim()]));
    const badge = Object.fromEntries((Array.isArray(ranks) ? ranks : []).map((p) => [p.account_id, p.badge || 0]));
    return rows.map((r) => {

        const id = r.build.author_account_id;
        return id ? { ...r, author: { id, name: name[id] || null, badge: badge[id] || 0 } } : r;

    });

}


export async function topBuilds(ctx, id) {

    const { S } = ctx;
    const eternus = RANK_GROUPS.find((g) => g.key === "eternus");
    const pros = (S.pro.players || []).map((p) => p.account_id);
    const ask = (key, params) => ctx.live(`builds-${key}-${id}`, () => ctx.api.get("/v1/analytics/hero-build-stats", { hero_ids: id, game_mode: "normal", ...params })).catch(() => []);
    const [top, pro] = await Promise.all([
        ask("eternus", { min_average_badge: eternus.min, max_average_badge: eternus.max, min_matches: BUILD_MIN.eternus }),
        pros.length ? ask("pro", { account_ids: pros.join(","), min_matches: BUILD_MIN.pro }) : [],
    ]);
    // a build in both lists shows once, as Eternus
    const a = winners(top, BUILD_SHOW.eternus, { heroId: id });
    const b = winners(pro, BUILD_SHOW.pro, { heroId: id, skip: new Set(a.map((r) => r.hero_build_id)) });
    const [ea, pb] = await Promise.all([withBuilds(ctx, a, "eternus"), withBuilds(ctx, b, "pro")]);
    return withAuthors(ctx, [...ea, ...pb]);

}


// The pros' winning builds over every hero (or one hero), for the Pro page. key names the group of
// accounts, so each group's answer is cached on its own.
export const PRO_BUILDS_SHOW = { all: 6, hero: 4 };


export async function proBuilds(ctx, key, accounts, heroId) {

    if(!accounts.length)
        return [];
    const rows = await ctx.live(`builds-group-${key}-${heroId ?? "all"}`, () => ctx.api.get("/v1/analytics/hero-build-stats",
        { game_mode: "normal", account_ids: accounts.join(","), min_matches: BUILD_MIN.pro, ...(heroId != null ? { hero_ids: heroId } : {}) }));
    return withAuthors(ctx, await withBuilds(ctx, winners(rows, heroId != null ? PRO_BUILDS_SHOW.hero : PRO_BUILDS_SHOW.all, { heroId }), "pro"));

}


// A category's name as the game shows it: the game's own default names come as tokens such as
// "#Citadel_HeroBuilds_EarlyGame", which read "Early game"
const catName = (n) => {

    const m = /^#Citadel_HeroBuilds_(\w+)$/.exec(n || "");
    if(!m)
        return n || "";
    const words = m[1].replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").toLowerCase();
    return words.charAt(0).toUpperCase() + words.slice(1);

};


// The build's skill order, from its ability_order: an unlock (currency 2) or an upgrade (currency 1;
// costs 1, 2 and 5 points for tiers 1 to 3), in the order the build lists them. Abilities that aren't
// the hero's are left out.
export function buildSkills(heroAbilities, build) {

    const own = new Set(heroAbilities || []);
    const tier = {};
    const out = [];
    for(const c of build?.details?.ability_order?.currency_changes || []) {

        if(!own.has(c.ability_id) || !(c.delta < 0) || (c.currency_type !== 1 && c.currency_type !== 2))
            continue;
        if(c.currency_type === 2)
            out.push({ id: c.ability_id, up: 0 });
        else
            out.push({ id: c.ability_id, up: (tier[c.ability_id] = (tier[c.ability_id] || 0) + 1) });

    }
    return out.slice(0, 16);

}


function skillsHtml(ctx, heroId, build) {

    const { L } = ctx;
    const abilities = L.H(heroId).abilities || [];
    const seq = buildSkills(abilities, build);
    if(seq.length < 4)
        return "";
    // each step: the ability's picture, a dashed frame for an unlock, the tier (I to III) for an upgrade
    return `<div class="wb-skills"><h5>Skill order</h5><ol>${seq.map((x, i) => {

        const ab = L.AB(x.id);
        const what = x.up ? `${ab.name}: upgrade ${x.up}` : `${ab.name}: unlock`;
        return `<li class="wb-sk${x.up ? "" : " unlock"}" title="${esc(`${i + 1}. ${what}`)}">${img(ab.icon, what)}${x.up ? `<b>${"I".repeat(x.up)}</b>` : ""}</li>`;

    }).join("")}</ol></div>`;

}


// The author's name, linked to their page, with their rank badge when they have one.
function authorHtml(name, id, badge) {

    return `<span class="wb-author"><a href="${href("player/" + id)}">${esc(name)}</a>${badge >= 11 ? `<span class="wb-arank" title="${esc(`Author's rank: ${rankName(badge)}`)}">${rankImg(badge, "wb-arimg")}${esc(rankName(badge))}</span>` : ""}</span>`;

}


// One build as a ledger entry: name, id and author, the win rate on a 30 to 70% gauge, its categories
// of items and its skill order. showHero puts the hero's portrait and name in front (Pro page).
function buildEntry(ctx, r, { showHero = false } = {}) {

    const { S, L } = ctx;
    const proName = Object.fromEntries((S.pro.players || []).map((p) => [p.account_id, p.name]));
    const b = r.build, rate = r.wins / r.matches;
    const by = b.author_account_id;
    const cats = (b.details?.mod_categories || []).map((c) => ({ name: catName(c.name), items: (c.mods || []).map((m) => m.ability_id).filter((i) => S.assets.items[i]) })).filter((c) => c.items.length);
    return `<article class="wb-build">` +
        `<header class="wb-head">` +
        (showHero ? `<span class="wb-hero">${L.heroIcon(r.hero_id)}</span>` : "") +
        `<div class="wb-name"><h4>${showHero ? `<span class="wb-hname">${esc(L.H(r.hero_id).name)}</span>` : ""}${esc(b.name || "Untitled build")}</h4>` +
        `<p><span class="wb-id">${esc(String(b.hero_build_id))}</span>${by ? authorHtml(proName[by] || r.author?.name || "Account " + by, by, r.author?.badge) : ""}<span class="wb-group ${r.group}">${r.group === "pro" ? "Pros" : "Eternus"}</span></p></div>` +
        `<div class="wb-rate"><b class="${tone(rate)}">${pct(rate)}</b><small>${num(r.matches)} games · ${num(r.players)} player${r.players === 1 ? "" : "s"}</small>` +
        // the win rate on a 30 to 70% scale, with the even line (50%) as its baseline
        `<span class="wb-gauge"><i style="left:${(Math.max(0, Math.min(1, (rate - 0.3) / 0.4)) * 100).toFixed(1)}%"></i></span></div>` +
        `</header>` +
        (cats.length ? `<div class="wb-cats">${cats.map((c) => `<div class="wb-cat">${c.name ? `<h5>${esc(c.name)}</h5>` : ""}<div class="wb-items">${c.items.map((i) => `<a class="slot-${esc(L.I(i).slot)}" href="${href("item/" + L.I(i).slug)}" title="${esc(L.I(i).name)}">${itemImg(L.I(i), L.I(i).name)}</a>`).join("")}</div></div>`).join("")}</div>` : "") +
        skillsHtml(ctx, r.hero_id, b) +
        `</article>`;

}


export function buildsCard(ctx, id, builds) {

    const { L } = ctx;
    const name = L.H(id).name;
    if(!builds?.length)
        return card(`Winning builds on ${esc(name)} ${help("wbuilds")}`, empty(builds ? `No build has won more than it lost in ${BUILD_MIN.eternus}+ Eternus games or ${BUILD_MIN.pro}+ pro games on ${name} this month.` : "Builds could not be loaded."), "", "wbuilds");
    return card(`Winning builds on ${esc(name)} ${help("wbuilds")}`, `<div class="wb-list">${builds.map((r) => buildEntry(ctx, r)).join("")}</div>`, "", "wbuilds");

}


// The Pro page's card: the group's winning builds, each with its hero, or one hero's when heroId is set.
export function proBuildsCard(ctx, builds, { label, heroId }) {

    const { L } = ctx;
    const title = heroId != null ? `${esc(label)} builds that win on ${esc(L.H(heroId).name)}` : `${esc(label)} builds that win`;
    if(!builds?.length)
        return card(`${title} ${help("wbuilds")}`, empty(builds ? `No build has won more than it lost in ${BUILD_MIN.pro}+ games by these players this month.` : "Builds could not be loaded."), "", "wbuilds");
    return card(`${title} ${help("wbuilds")}`, `<div class="wb-list">${builds.map((r) => buildEntry(ctx, r, { showHero: heroId == null })).join("")}</div>`, "", "wbuilds wb-pros");

}


// The build pros play: items in the order they finish them, by phase, from their matches alone.
function buildCard(ctx, id) {

    const { S, L } = ctx;
    const b = S.pro.cohorts.pro.builds[id];
    const name = L.H(id).name;
    if(!b)
        return card(`${esc(name)} build path`, empty(`Pros played ${name} fewer than 5 times this week, so there is no pro build. The items table below shows what everyone buys.`));

    const core = new Set(b.cores?.[0]?.items || []);
    let n = 0;
    const step = (i) => {

        const it = L.I(i.item_id);
        n++;
        return `<li class="slot-${esc(it.slot)}"><a href="${href("item/" + it.slug)}" title="${esc(it.desc || "")}"><span class="no">${n}</span>${itemImg(it)}<span class="nm">${esc(it.name)}${core.has(i.item_id) ? ' <em class="core">core</em>' : ""}</span><span class="t">~${mmss(i.buy_s)}</span></a></li>`;

    };
    // Late items vary more, so the late phase also lists what at least a fifth of them buy.
    const inPath = new Set((b.path || []).map((i) => i.item_id));
    const lateMix = (b.items || []).filter((i) => !inPath.has(i.item_id) && i.buy_s >= 1320 && i.buy_rate >= 0.2).sort((x, y) => x.buy_s - y.buy_s).slice(0, 6);
    const lateIds = new Set(lateMix.map((i) => i.item_id));
    const mixStep = (i) => {

        const it = L.I(i.item_id);
        return `<li class="slot-${esc(it.slot)} mix"><a href="${href("item/" + it.slug)}" title="${esc(it.desc || "")}"><span class="no">·</span>${itemImg(it)}<span class="nm">${esc(it.name)} <small>${pct(i.buy_rate, 0)} of games</small></span><span class="t">~${mmss(i.buy_s)}</span></a></li>`;

    };
    const phase = (title, span, from, to) => {

        const list = (b.path || []).filter((i) => i.buy_s >= from && i.buy_s < to);
        const mix = from >= 1320 ? lateMix : [];
        return `<div class="phase"><h4>${title}<small>${span}</small></h4>` +
            (list.length || mix.length ? `<ol>${list.map(step).join("")}${mix.map(mixStep).join("")}</ol>` : `<p class="dl-dim">Nothing most pros agree on.</p>`) +
            `</div>`;

    };
    const sp = b.spikes || {};
    const spikes = [
        sp.weapon != null && [mmss(sp.weapon), "Weapon", "4.8k souls of weapon items"],
        sp.vitality != null && [mmss(sp.vitality), "Vitality", "4.8k souls of vitality items"],
        sp.spirit != null && [mmss(sp.spirit), "Spirit", "4.8k souls of spirit items"],
        sp.t4 != null && [mmss(sp.t4), "First 6.4k item", "the first tier 4 item"],
    ].filter(Boolean).sort((a, b) => parseInt(a[0]) * 60 + parseInt(a[0].split(":")[1]) - (parseInt(b[0]) * 60 + parseInt(b[0].split(":")[1])));

    return card(`${esc(name)} build path <small>${num(b.games)} pro games</small>`,
        `<div class="phases">${phase("Laning", "0–10 min", 0, 600)}${phase("Mid game", "10–22 min", 600, 1320)}${phase("Late game", "22+ min", 1320, 1e9)}</div>` +
        (b.situational?.filter((i) => !lateIds.has(i.item_id)).length ? `<h4 class="sub">Also common</h4><div class="chips">${b.situational.filter((i) => !lateIds.has(i.item_id)).map((i) => `<a class="chip slot-${esc(L.I(i.item_id).slot)}" href="${href("item/" + L.I(i.item_id).slug)}" title="${esc(L.I(i.item_id).desc || "")}">${itemImg(L.I(i.item_id))}${esc(L.I(i.item_id).name)}<small>${pct(i.buy_rate, 0)}</small></a>`).join("")}</div>` : "") +
        (spikes.length
            ? `<h4 class="sub">Power spikes ${help("spikes")}</h4><div class="spikes">${spikes.map(([t, k, s]) => `<div><b>${t}</b><span>${k}</span><small>${s}</small></div>`).join("")}</div>`
            : ""),
        `<a class="more" href="${href("pro", { hero: L.H(id).slug })}">Pro stats ›</a>`, "build");

}


// The most common order of ability unlocks and upgrades, as a grid like the game's.
function skillCard(ctx, id, rows) {

    const { L } = ctx;
    // each row is one full order; orders that share their first 12 points count together
    const by = {};
    for(const r of rows || []) {

        if((r.abilities || []).length < 12)
            continue;
        const key = r.abilities.slice(0, 12).join("-");
        const a = (by[key] ||= { abilities: r.abilities.slice(0, 12), wins: 0, matches: 0 });
        a.wins += r.wins;
        a.matches += r.matches;

    }
    const list = Object.values(by).sort((a, b) => b.matches - a.matches);
    if(!list.length)
        return "";
    const top = list[0];
    const best = list.slice(0, 10).filter((r) => r.matches >= top.matches * 0.25).sort((a, b) => b.wins / b.matches - a.wins / a.matches)[0];
    const own = L.H(id).abilities?.length ? L.H(id).abilities : [...new Set(top.abilities)];
    const grid = (r) => {

        const seq = r.abilities;
        const level = {};
        const cells = seq.map((a) => (level[a] = (level[a] ?? -1) + 1));
        return `<div class="skills" style="--n:${seq.length}">` +
            own.map((a) => `<div class="srow"><span class="sname" title="${esc(L.AB(a).name)}">${img(L.AB(a).icon, "")}<span>${esc(L.AB(a).name)}</span></span>${seq.map((x, i) => `<span class="cell${x === a ? (cells[i] === 0 ? " unlock" : " up") : ""}">${x === a ? (cells[i] === 0 ? "●" : cells[i]) : ""}</span>`).join("")}</div>`).join("") +
            `</div>`;

    };
    const line = (r, label) => `<h4 class="sub">${label} <small>${short(r.matches)} games · <b class="${tone(r.wins / r.matches)}">${pct(r.wins / r.matches)}</b></small></h4>`;
    return card("Skill order",
        line(top, "Most common") + grid(top) +
        (best && best !== top ? line(best, "Highest win rate") + grid(best) : ""));

}


// What everyone on this hero buys, against the hero's own win rate.
function itemsCard(ctx, id, me) {

    const { S, L } = ctx;
    const list = S.general.hero_items?.[id];
    if(!list?.length)
        return "";
    const games = me?.matches || Math.max(...list.map((x) => x[1]));
    const base = S.general.groups.all.heroes.find((h) => h.hero_id === id)?.win_rate ?? 0.5;
    const rows = list.filter(([iid]) => S.assets.items[iid]).map(([iid, n, w, t]) => ({ id: iid, name: L.I(iid).name, buy: n / games, wr: w / n, t, n }));
    const cols = [
        { k: "name", label: "Item", get: (r) => r.name, fmt: (r) => L.itemLink(r.id) + tagHtml(r.name, { avg_buy_s: r.t }) },
        { k: "buy", label: "Bought in", n: 1, get: (r) => r.buy, fmt: (r) => pct(r.buy, 0) },
        { k: "wr", label: `Win rate <small>vs ${pct(base)}</small>`, n: 1, get: (r) => r.wr, fmt: (r) => `<span class="${tone(r.wr, base)}">${pct(r.wr)}</span>`, title: `Coloured against ${L.H(id).name}'s own ${pct(base)}` },
        { k: "t", label: "Usual buy", n: 1, get: (r) => r.t, fmt: (r) => mmss(r.t) },
    ];
    // the twelve most bought show; the rest of the thirty wait behind the button, so the page's left
    // column does not run a long way past the right one
    const shown = rows.slice(0, 30);
    const more = shown.length > 12 ? `<button class="dl-more" type="button" aria-expanded="false" data-more="All ${shown.length} items" data-less="The 12 most bought">All ${shown.length} items</button>` : "";
    return card(`Items on ${esc(L.H(id).name)}`,
        sortTable({ cols, rows: shown, sort: "buy", dir: "desc", rowAttr: (r) => `data-href="${href("item/" + L.I(r.id).slug)}" class="click"`, cls: "compact" }) + more,
        help("winrate"), more ? "clip12" : "");

}


// Win rate against and with other heroes, judged against what both heroes' strength predicts.
export function matchups(ctx, id) {

    const { S } = ctx;
    const G = S.general;
    const wr = {};
    const acc = {};
    for(const k of ["high", "eternus"])
        for(const h of G.groups[k]?.heroes || []) {

            const a = (acc[h.hero_id] ||= [0, 0]);
            a[0] += h.wins;
            a[1] += h.matches;

        }
    for(const [hid, [w, m]] of Object.entries(acc))
        wr[hid] = m ? w / m : 0.5;
    const own = wr[id] ?? 0.5;
    const vs = G.counters.filter((c) => c.hero_id === id && c.enemy_hero_id !== id && S.assets.heroes[c.enemy_hero_id])
        .map((c) => ({ other: c.enemy_hero_id, win_rate: c.win_rate, matches: c.matches, edge: c.win_rate - (own - (wr[c.enemy_hero_id] ?? 0.5) + 0.5) }))
        .sort((a, b) => b.edge - a.edge);
    const syn = G.synergies.filter((s) => s.hero_id1 === id || s.hero_id2 === id)
        .map((s) => ({ other: s.hero_id1 === id ? s.hero_id2 : s.hero_id1, win_rate: s.win_rate, matches: s.matches }))
        .filter((s) => S.assets.heroes[s.other] && s.other !== id)
        .map((s) => ({ ...s, edge: s.win_rate - (own + (wr[s.other] ?? 0.5) - 0.5) }))
        .sort((a, b) => b.edge - a.edge);
    return { vs, syn };

}


function matchupCard(ctx, id) {

    const { L } = ctx;
    const m = matchups(ctx, id);
    // small samples swing the most, so the lists prefer pairs with 150+ games
    const enough = (list) => (list.filter((r) => r.matches >= 150).length >= 8 ? list.filter((r) => r.matches >= 150) : list);
    const vs = enough(m.vs), syn = enough(m.syn);
    if(!vs.length && !syn.length)
        return card("Matchups", empty("Not enough high-rank games yet."));
    const row = (r) => `<li>${L.heroIcon(r.other)}<span class="nm">${esc(L.H(r.other).name)}</span><span class="v ${r.edge > 0.005 ? "up" : r.edge < -0.005 ? "down" : ""}">${signed(r.edge)}</span><small>${pct(r.win_rate)} · ${num(r.matches)}</small></li>`;
    return card(`Matchups ${help("vsexp")}`,
        `<div class="mu"><div><h4>Hard against</h4><ol class="mlist">${vs.slice(-4).reverse().map(row).join("")}</ol></div>` +
        `<div><h4>Easy against</h4><ol class="mlist">${vs.slice(0, 4).map(row).join("")}</ol></div></div>` +
        (syn.length ? `<h4>Best partners</h4><ol class="mlist">${syn.slice(0, 4).map(row).join("")}</ol>` : ""));

}


function rankCard(ctx, id) {

    const { S } = ctx;
    const rows = RANK_GROUPS.filter((g) => g.key !== "all").map((g) => ({ g, h: S.general.groups[g.key]?.heroes.find((x) => x.hero_id === id) })).filter((r) => r.h);
    if(!rows.length)
        return "";
    return card("Win rate by rank",
        `<div class="hbars">${rows.map(({ g, h }) => `<div><span class="l">${esc(g.label)}</span>${bar(Math.max(0, h.win_rate - 0.4), 0.2, tone(h.win_rate))}<b class="${tone(h.win_rate)}">${pct(h.win_rate)}</b><small>${short(h.matches)}</small></div>`).join("")}</div>`);

}


function lengthCard(ctx, id) {

    const { S } = ctx;
    const L = S.general.lengths;
    const d = L?.heroes?.[id];
    if(!d)
        return "";
    const labels = ["Under 25 min", "25–35 min", "35–45 min", "45+ min"];
    const wr = d.map(([w, m]) => (m >= 100 ? w / m : null));
    const valid = wr.map((x, i) => [x, i]).filter(([x]) => x != null);
    if(!valid.length)
        return "";
    const best = valid.sort((a, b) => b[0] - a[0])[0][1];
    const verdict = best === 0 ? "Strongest in short games" : best === 3 ? "Scales into long games" : `Strongest at ${labels[best]}`;
    return card(verdict,
        `<div class="hbars">${d.map(([w, m], i) => `<div><span class="l">${labels[i]}</span>${bar(Math.max(0, (wr[i] ?? 0.5) - 0.4), 0.2, tone(wr[i]))}<b class="${tone(wr[i])}">${pct(wr[i])}</b><small>${short(m)}</small></div>`).join("")}</div>`);

}


function trendCard(ctx, id) {

    const { S } = ctx;
    const t = S.general.trend;
    const d = t?.heroes?.[id];
    if(!d)
        return "";
    const pts = d.map(([w, m], i) => [t.days[i], m >= 50 ? w / m : null]).filter((p) => p[1] != null);
    if(pts.length < 5)
        return "";
    const ch = weekChange(t, id);
    return card(`Last 4 weeks${ch != null ? ` <small class="${ch > 0 ? "up" : ch < 0 ? "down" : ""}">${signed(ch)} this week</small>` : ""}`,
        spark(pts, { zero: 0.5, cls: "wide", h: 70, w: 300 }) +
        `<div class="axis"><span>${day(pts[0][0])}</span><span>50%</span><span>${day(pts[pts.length - 1][0])}</span></div>`);

}


// Pro players who played the hero this week, and their latest matches on it.
function prosCard(ctx, id) {

    const { S, L } = ctx;
    const pros = S.pro.players.filter((p) => p.heroes.some(([h]) => h === id)).map((p) => ({ p, n: p.heroes.find(([h]) => h === id)[1] })).sort((a, b) => b.n - a.n).slice(0, 6);
    const recent = S.pro.recent.filter((m) => m.teams.flat().some((p) => p.h === id && (p.e6 || p.dl))).slice(0, 4);
    if(!pros.length && !recent.length)
        return "";
    return card("Pros on this hero",
        (pros.length ? `<ol class="mlist">${pros.map(({ p, n }) => `<li><a href="${href("player/" + p.account_id)}" class="nm">${esc(p.name || "Account " + p.account_id)}</a><small>${n} games</small></li>`).join("")}</ol>` : "") +
        (recent.length ? `<h4>Their latest matches</h4><ol class="mlist">${recent.map((m) => {

            const p = m.teams.flat().find((x) => x.h === id);
            const team = m.teams[0].includes(p) ? 0 : 1;
            const won = m.win === (team ? "Team1" : "Team0");
            return `<li><a href="${href("match/" + m.id)}" class="nm"><span class="${won ? "up" : "down"}">${won ? "Win" : "Loss"}</span> ${p.k}/${p.de}/${p.as}${p.name ? " · " + esc(p.name) : ""}</a><small>${esc(day(m.t))}</small></li>`;

        }).join("")}</ol>` : ""));

}
