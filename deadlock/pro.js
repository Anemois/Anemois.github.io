// The pro page (#/pro): Eternus 6 and Deadlock Night Shift players' heroes, items, duos and players.
import { esc, pct, num, href, img, itemImg, tone, bar, help, tabs, sortTable, card, empty, stat, when, spark } from "./ui.js";
import { matchRow } from "./matches.js";
import { proBuilds, proBuildsCard } from "./heroes.js";


const COHORT_TABS = [{ k: "pro", label: "All pros" }, { k: "e6", label: "Eternus 6" }, { k: "dlns", label: "Night Shift (DLNS)" }];
const RANGE_TABS = [{ k: "7", label: "This week" }, { k: "30", label: "30 days" }, { k: "90", label: "90 days" }];


// The share of games the group's players won: their colours are judged against it.
export function proBase(c) {

    const wins = c.heroes.reduce((n, h) => n + h.wins, 0);
    return c.player_games ? wins / c.player_games : 0.5;

}


export async function proView(ctx, q) {

    const { S, L } = ctx;
    const key = S.pro.cohorts[q.c] ? q.c : "pro";
    // longer ranges exist once the database reaches that far back
    const ranges = RANGE_TABS.filter((r) => r.k === "7" || S.pro.ranges?.[r.k]);
    const range = ranges.some((r) => r.k === q.range) ? q.range : "7";
    const c = range === "7" ? S.pro.cohorts[key] : S.pro.ranges[range].cohorts[key];
    const base = proBase(c);
    const w = range === "7" ? S.pro.window : { from: S.pro.ranges[range].from, to: S.pro.window.to };
    const link = (extra) => href("pro", { c: key === "pro" ? null : key, range: range === "7" ? null : range, sort: q.sort, dir: q.dir, ...extra });
    // each hero's share of pro picks per week, oldest first
    const W = S.pro.weeks;
    const trend = (h) => (W?.heroes?.[h] ? spark(W.heroes[h].map(([g], i) => [i, W.picks[i] ? g / W.picks[i] : 0]), { w: 90, h: 22, min: 0, cls: "mini" }) : "");
    const pick = L.heroBySlug(q.hero || "");

    const head = `<header class="dl-hero"><p class="kicker">Pro meta · ${w.from ? `${esc(when(w.from))} to ${esc(when(w.to))}` : "no matches yet"}</p>` +
        `<h1>Pro meta <span>Eternus 6 &amp; Night Shift</span></h1></header>`;
    if(!c.matches)
        return head + empty(`No ${c.label} matches in the database yet.`);

    const maxPick = Math.max(...c.heroes.map((h) => h.pick_share), 0.0001);
    const heroCols = [
        { k: "name", label: "Hero", get: (h) => L.H(h.hero_id).name, fmt: (h) => L.heroLink(h.hero_id) },
        { k: "pick", label: "Pick share", get: (h) => h.pick_share, fmt: (h) => `${bar(h.pick_share, maxPick)}${pct(h.pick_share)}` },
        { k: "wr", label: "Win rate", n: 1, get: (h) => h.win_rate, fmt: (h) => `<b class="${tone(h.win_rate, base, 0.03)}">${pct(h.win_rate)}</b>` },
        { k: "kda", label: "KDA", n: 1, get: (h) => h.kda, fmt: (h) => h.kda.toFixed(2) },
        { k: "nw", label: "Souls", n: 1, get: (h) => h.avg_nw, fmt: (h) => num(h.avg_nw) },
        { k: "games", label: "Games", n: 1, get: (h) => h.games, fmt: (h) => num(h.games) },
        { k: "trend", label: `Picks by week <small>${W?.starts?.length || 0} weeks</small>`, get: (h) => h.pick_share, fmt: (h) => trend(h.hero_id) },
    ];
    const heroes = card(`Heroes ${help("probase")}`, sortTable({
        cols: heroCols, rows: c.heroes, sort: q.sort || "pick", dir: q.dir, link: (k, dir) => link({ sort: k, dir }),
        rowAttr: (h) => `data-href="${href("hero/" + L.H(h.hero_id).slug)}" class="click${h.hero_id === pick ? " on" : ""}"`, cls: "compact",
    }));

    const inGroup = S.pro.players.filter((p) => (key === "e6" ? p.e6 : key === "dlns" ? p.dlns : true));
    const ps = inGroup.slice(0, 15);
    // real in-game builds these players won with (by build id), over every hero or the picked one
    const wins = await proBuilds(ctx, key, inGroup.map((p) => p.account_id), pick ?? null).catch(() => null);
    const groupName = { pro: "Pro", e6: "Eternus 6", dlns: "Night Shift" }[key];
    const builds = proBuildsCard(ctx, wins, { label: groupName, heroId: pick ?? null });
    const players = card("Most active pros", ps.length
        ? `<ol class="mlist">${ps.map((p) => `<li><a class="nm" href="${href("player/" + p.account_id)}">${esc(p.name || "Account " + p.account_id)}</a>${p.dlns ? '<span class="tag">DLNS</span>' : ""}${p.e6 ? '<span class="tag">E6</span>' : ""}<span class="hs">${p.heroes.map(([h]) => L.heroIcon(h, "small")).join("")}</span><small>${num(p.games)} games · ${pct(p.wins / p.games, 0)}</small></li>`).join("")}</ol>`
        : empty("No players yet."));

    const items = card(`What pros buy ${help("winrate")}`, c.items.length
        ? `<div class="chips big">${c.items.slice(0, 16).map((i) => `<a class="chip slot-${esc(L.I(i.item_id).slot)}" href="${href("item/" + L.I(i.item_id).slug)}">${itemImg(L.I(i.item_id))}<span>${esc(L.I(i.item_id).name)}</span><small><span title="Bought in">${pct(i.buy_rate, 0)}</span> · <span class="${tone(i.win_rate, base, 0.03)}" title="Win rate">${pct(i.win_rate, 0)} won</span></small></a>`).join("")}</div>`
        : empty("No item data yet."));

    const duos = card("Hero pairs pros play together", c.duos.length
        ? `<ol class="mlist">${c.duos.slice(0, 10).map((d) => `<li><span class="hs">${L.heroIcon(d.heroes[0], "small")}${L.heroIcon(d.heroes[1], "small")}</span><span class="nm">${esc(L.H(d.heroes[0]).name)} + ${esc(L.H(d.heroes[1]).name)}</span><span class="v ${tone(d.win_rate, base, 0.03)}">${pct(d.win_rate, 0)}</span><small>${num(d.games)} games</small></li>`).join("")}</ol>`
        : empty("Not enough games yet."));

    const recent = card("Latest pro matches", `<div class="feed">${S.pro.recent.slice(0, 8).map((m) => matchRow(ctx, m)).join("")}</div>`, `<a class="more" href="${href("matches")}">All matches ›</a>`);

    return head +
        `<div class="dl-bar">${tabs(COHORT_TABS, key, (k) => link({ c: k === "pro" ? null : k, sort: null, dir: null }))}` +
        (ranges.length > 1 ? tabs(ranges, range, (k) => link({ range: k === "7" ? null : k }), "small") : "") + `</div>` +
        `<div class="dl-strip">${stat(num(c.matches), "Matches")}${stat(num(c.players), "Accounts")}${stat(num(c.player_games), "Hero picks")}${stat(pct(base), "Win rate")}</div>` +
        `<div class="dl-cols"><div class="main">${pick != null ? builds + heroes : heroes + builds}${items}${recent}</div><aside>${players}${duos}</aside></div>`;

}
