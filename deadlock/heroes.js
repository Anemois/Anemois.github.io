// The hero tier list (#/heroes) and one hero's page (#/hero/<name>).
import { RANK_GROUPS } from "./core.js";
import { guideFor } from "./guides.js";
import { changesFor, changesCard } from "./patches.js";
import { esc, pct, num, short, mmss, signed, href, img, tierOf, tierBadge, tone, bar, help, tagHtml, tabs, sortTable, card, empty, stat, spark, day } from "./ui.js";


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
        `<p class="lede">Win, pick and ban rates in ranked games. Click a hero for its build, skill order, matchups and counters.</p>` +
        `</header>`;
    const controls =
        `<div class="dl-bar">` +
        tabs(RANK_TABS, rank, (k) => link({ rank: k === "all" ? null : k })) +
        tabs([{ k: "table", label: "Table" }, { k: "grid", label: "Tiers" }], view, (k) => link({ view: k === "table" ? null : k }), "small") +
        help("tiers", "How tiers work") +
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
    const guide = guideFor(h.name);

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
        (me ? `<p class="dl-dim">Tier ${esc(me.tier)} · #${me.place} of ${rows.length} by win rate${rank !== "all" ? ` in ${esc(RANK_TABS.find((t) => t.k === rank)?.label)}` : ""}</p>` : "") +
        (h.role ? `<p class="role">${esc(h.role)}</p>` : "") +
        (h.tags?.length ? `<p class="htags">${h.tags.map((t) => `<span>${esc(t)}</span>`).join("")}</p>` : "") +
        (h.abilities?.length ? `<div class="abil">${h.abilities.map((a, i) => `<span title="${esc(L.AB(a).name)}">${img(L.AB(a).icon, "")}<b>${i + 1}</b><small>${esc(L.AB(a).name)}</small></span>`).join("")}</div>` : "") +
        `</div></header>`;

    const strip =
        `<div class="dl-strip">` +
        `<div class="stat rankpick"><span class="lbl">Stats from</span>${tabs(RANK_TABS, rank, (k) => href("hero/" + h.slug, { rank: k === "all" ? null : k }), "small")}</div>` +
        (me
            ? stat(`<span class="${tone(me.win_rate)}">${pct(me.win_rate)}</span>`, "Win rate", `#${me.place} / ${rows.length} ${arrow(me.trend)}`) +
              stat(pct(me.pick_rate), "Pick rate", "of matches have it") +
              stat(pct(me.ban), "Ban rate", "all ranks") +
              stat(me.kda.toFixed(2), "KDA", me.avg ? `${me.avg.k.toFixed(1)} / ${me.avg.d.toFixed(1)} / ${me.avg.a.toFixed(1)}` : "") +
              stat(short(me.avg?.nw), "Souls", "per match") +
              stat(short(me.avg?.dmg), "Damage", "per match") +
              stat(short(me.matches), "Matches", "sample")
            : `<p class="empty">No ranked games on ${esc(h.name)} in this range.</p>`) +
        `</div>`;

    const changes = await changesFor(ctx, [h.name, ...(h.abilities || []).map((a) => L.AB(a).name)]).catch(() => []);

    const left = buildCard(ctx, id, guide) + skillCard(ctx, id, skills) + itemsCard(ctx, id, me);
    const right = matchupCard(ctx, id) + rankCard(ctx, id) + lengthCard(ctx, id) + trendCard(ctx, id) + changesCard(changes) + guideCard(guide) + prosCard(ctx, id);
    return header + strip + `<div class="dl-cols"><div class="main">${left}</div><aside>${right}</aside></div>`;

}


// The build pros play: items in the order they finish them, by phase, with the guide's notes.
function buildCard(ctx, id, guide) {

    const { S, L } = ctx;
    const b = S.pro.cohorts.pro.builds[id];
    const name = L.H(id).name;
    const why = (iid) => guide?.items?.[L.I(iid).name] || "";
    if(!b)
        return card(`${esc(name)} build path`, empty(`Pros played ${name} fewer than 5 times this week, so there is no pro build. The items table below shows what everyone buys.`));

    const core = new Set(b.cores?.[0]?.items || []);
    let n = 0;
    const step = (i) => {

        const it = L.I(i.item_id);
        const note = why(i.item_id);
        n++;
        return `<li class="slot-${esc(it.slot)}"><a href="${href("item/" + it.slug)}" title="${esc(it.desc || "")}"><span class="no">${n}</span>${img(it.icon, "")}<span class="nm">${esc(it.name)}${core.has(i.item_id) ? ' <em class="core">core</em>' : ""}</span><span class="t">~${mmss(i.buy_s)}</span></a>${note ? `<p class="why">${esc(note)}</p>` : ""}</li>`;

    };
    // Late items vary more, so the late phase also lists what at least a fifth of them buy.
    const inPath = new Set((b.path || []).map((i) => i.item_id));
    const lateMix = (b.items || []).filter((i) => !inPath.has(i.item_id) && i.buy_s >= 1320 && i.buy_rate >= 0.2).sort((x, y) => x.buy_s - y.buy_s).slice(0, 6);
    const lateIds = new Set(lateMix.map((i) => i.item_id));
    const mixStep = (i) => {

        const it = L.I(i.item_id);
        return `<li class="slot-${esc(it.slot)} mix"><a href="${href("item/" + it.slug)}" title="${esc(it.desc || "")}"><span class="no">·</span>${img(it.icon, "")}<span class="nm">${esc(it.name)} <small>${pct(i.buy_rate, 0)} of games</small></span><span class="t">~${mmss(i.buy_s)}</span></a>${why(i.item_id) ? `<p class="why">${esc(why(i.item_id))}</p>` : ""}</li>`;

    };
    const phase = (title, span, from, to) => {

        const list = (b.path || []).filter((i) => i.buy_s >= from && i.buy_s < to);
        const mix = from >= 1320 ? lateMix : [];
        return `<div class="phase"><h4>${title}<small>${span}</small></h4>` +
            (list.length || mix.length ? `<ol>${list.map(step).join("")}${mix.map(mixStep).join("")}</ol>` : `<p class="dl-dim">Nothing most pros agree on.</p>`) +
            (mix.length ? `<p class="dl-dim small">Dots: late options, each bought in some of the games.</p>` : "") + `</div>`;

    };
    const sp = b.spikes || {};
    const spikes = [
        sp.weapon != null && [mmss(sp.weapon), "Weapon", "4.8k souls of weapon items"],
        sp.vitality != null && [mmss(sp.vitality), "Vitality", "4.8k souls of vitality items"],
        sp.spirit != null && [mmss(sp.spirit), "Spirit", "4.8k souls of spirit items"],
        sp.t4 != null && [mmss(sp.t4), "First 6.4k item", "the first tier 4 item"],
    ].filter(Boolean).sort((a, b) => parseInt(a[0]) * 60 + parseInt(a[0].split(":")[1]) - (parseInt(b[0]) * 60 + parseInt(b[0].split(":")[1])));

    return card(`${esc(name)} build path`,
        `<p class="dl-dim">How Eternus 6 and Night Shift players built ${esc(name)} in ${num(b.games)} games this week, in the order they finished each item. Hover an item for what it does.</p>` +
        (guide ? `<p class="plan">${esc(guide.plan)}</p>` : "") +
        `<div class="phases">${phase("Laning", "0–10 min", 0, 600)}${phase("Mid game", "10–22 min", 600, 1320)}${phase("Late game", "22+ min", 1320, 1e9)}</div>` +
        (b.situational?.filter((i) => !lateIds.has(i.item_id)).length ? `<h4 class="sub">Also common <small>share of their games</small></h4><div class="chips">${b.situational.filter((i) => !lateIds.has(i.item_id)).map((i) => `<a class="chip slot-${esc(L.I(i.item_id).slot)}" href="${href("item/" + L.I(i.item_id).slug)}" title="${esc(why(i.item_id) || L.I(i.item_id).desc || "")}">${img(L.I(i.item_id).icon, "")}${esc(L.I(i.item_id).name)}<small>${pct(i.buy_rate, 0)}</small></a>`).join("")}</div>` : "") +
        (spikes.length || guide?.spikes?.length
            ? `<h4 class="sub">Power spikes ${help("spikes")}</h4>` +
              (spikes.length ? `<div class="spikes">${spikes.map(([t, k, s]) => `<div><b>${t}</b><span>${k}</span><small>${s}</small></div>`).join("")}</div>` : "") +
              (guide?.spikes?.length ? `<ul class="notes">${guide.spikes.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "")
            : "") +
        (guide ? `<p class="src">Notes from <a href="${esc(guide.source)}">${esc(new URL(guide.source).hostname)}</a> for the ${esc(guide.patch)} patch${guide.outdated ? `, older than the current balance patch, so some may no longer hold` : ""}.</p>` : ""),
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
            own.map((a) => `<div class="srow"><span class="sname">${img(L.AB(a).icon, "")}${esc(L.AB(a).name)}</span>${seq.map((x, i) => `<span class="cell${x === a ? (cells[i] === 0 ? " unlock" : " up") : ""}">${x === a ? (cells[i] === 0 ? "●" : cells[i]) : ""}</span>`).join("")}</div>`).join("") +
            `</div>`;

    };
    const line = (r, label) => `<p class="dl-dim">${label}: ${num(r.matches)} games, <b class="${tone(r.wins / r.matches)}">${pct(r.wins / r.matches)}</b> won.</p>`;
    return card("Skill order",
        `<p class="dl-dim">● unlocks the ability, a number is its upgrade level. Columns are the first 12 points in order, from games in the last 14 days.</p>` +
        line(top, "Most common") + grid(top) +
        (best && best !== top ? line(best, "Best win rate among the common ones") + grid(best) : ""));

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
        { k: "wr", label: "Win rate", n: 1, get: (r) => r.wr, fmt: (r) => `<span class="${tone(r.wr, base)}">${pct(r.wr)}</span>`, title: `Coloured against ${L.H(id).name}'s own ${pct(base)}` },
        { k: "t", label: "Usual buy", n: 1, get: (r) => r.t, fmt: (r) => mmss(r.t) },
    ];
    return card(`Items on ${esc(L.H(id).name)} <small>all ranked players</small>`,
        `<p class="dl-dim">Green and red compare with ${esc(L.H(id).name)}'s own ${pct(base)} win rate. Tags mark numbers that mislead; click one to see why.</p>` +
        sortTable({ cols, rows: rows.slice(0, 30), sort: "buy", dir: "desc", cls: "compact" }),
        help("winrate"));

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
        (syn.length ? `<h4>Best partners</h4><ol class="mlist">${syn.slice(0, 4).map(row).join("")}</ol>` : "") +
        `<p class="dl-dim small">Points against what the two heroes' overall strength predicts, Ascendant and Eternus lobbies.</p>`);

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
    return card("Last 4 weeks",
        spark(pts, { zero: 0.5, cls: "wide", h: 70, w: 300 }) +
        `<p class="dl-dim small">${day(pts[0][0])} to ${day(pts[pts.length - 1][0])}, daily win rate, all ranks.${ch != null ? ` This week ${signed(ch)} points against last week.` : ""}</p>`);

}


function guideCard(guide) {

    if(!guide)
        return "";
    return card("Strong and weak",
        `<h4>Strong at</h4><ul class="notes">${guide.strong.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` +
        `<h4>Weak to</h4><ul class="notes">${guide.weak.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` +
        `<p class="dl-dim small">Hardest opponents: ${esc(guide.against)}</p>`);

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
