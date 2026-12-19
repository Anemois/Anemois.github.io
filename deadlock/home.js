// The Deadlock home page (#/): the meta at a glance, the tier list's top, and the latest pro games.
import { heroRows, tierGrid } from "./heroes.js";
import { proBase } from "./pro.js";
import { matchRow } from "./matches.js";
import { esc, pct, num, signed, ago, day, href, img, tone, card, empty } from "./ui.js";


export function homeView(ctx) {

    const { S, L } = ctx;
    const rows = heroRows(ctx, "all");
    const common = rows.filter((r) => (r.pick_rate || 0) >= 0.1);
    const medianPick = [...rows].sort((a, b) => a.pick_rate - b.pick_rate)[Math.floor(rows.length / 2)]?.pick_rate || 0;
    const leader = common[0];
    const sleeper = rows.filter((r) => r.win_rate >= 0.52 && r.pick_rate < medianPick && r.matches >= 2000).sort((a, b) => b.win_rate - a.win_rate)[0];
    const rising = rows.filter((r) => r.trend != null).sort((a, b) => b.trend - a.trend)[0];
    const banned = rows.filter((r) => r.ban != null).sort((a, b) => b.ban - a.ban)[0];
    const pc = S.pro.cohorts.pro;
    const proFav = pc.heroes[0];
    const proItem = pc.items[0];
    const g = S.general.groups.all;
    const patch = S.general.patch;

    const tile = (label, id, big, sub, extra = "") => (id == null ? "" :
        `<a class="tile" href="${href("hero/" + L.H(id).slug)}">${img(L.H(id).card || L.H(id).icon, "")}<span class="lbl">${label}</span><b>${esc(L.H(id).name)}</b><span class="big">${big}</span><small>${sub}</small>${extra}</a>`);
    const tiles = [
        leader && tile("Patch leader", leader.hero_id, `<span class="${tone(leader.win_rate)}">${pct(leader.win_rate)}</span>`, `win rate · in ${pct(leader.pick_rate, 0)} of matches`),
        sleeper && tile("Sleeper pick", sleeper.hero_id, `<span class="up">${pct(sleeper.win_rate)}</span>`, `win rate · in only ${pct(sleeper.pick_rate, 0)} of matches`),
        rising && rising.trend > 0.005 && tile("Rising", rising.hero_id, `<span class="up">${signed(rising.trend)}</span>`, "points this week vs last"),
        banned && tile("Most banned", banned.hero_id, pct(banned.ban), "of matches"),
        proFav && tile("Pros' favourite", proFav.hero_id, pct(proFav.pick_share), `of pro picks · wins ${pct(proFav.win_rate, 0)}`),
    ].filter(Boolean).join("");
    const item = proItem
        ? `<a class="tile item" href="${href("item/" + L.I(proItem.item_id).slug)}">${img(L.I(proItem.item_id).icon, "")}<span class="lbl">Pros' most bought item</span><b>${esc(L.I(proItem.item_id).name)}</b><span class="big">${pct(proItem.buy_rate, 0)}</span><small>of pro games · ${pct(proItem.win_rate, 0)} won</small></a>`
        : "";

    const above = rows.filter((r) => r.win_rate >= 0.52).length;
    const hero =
        `<header class="dl-home">` +
        `<p class="kicker">Ranked Deadlock · updated ${esc(ago(S.generated_at))}</p>` +
        `<h1 class="logo">Deadlock<span>stats &amp; builds</span></h1>` +
        `<p class="lede">What wins this week, how the best players build, and every match a click away.</p>` +
        `<form class="dl-search big" data-search="players"><input name="q" placeholder="Search a player or a hero…" autocomplete="off"><button>Search</button></form>` +
        `<nav class="quick"><a href="${href("heroes")}">Tier list</a><a href="${href("items")}">Items</a><a href="${href("pro")}">Pro meta</a><a href="${href("matches")}">Matches</a><a href="${href("patches")}">Patch notes</a></nav>` +
        `<div class="facts"><span><b>${num(Math.round(g.player_rows / 12))}</b> ranked matches in ${S.general.window.days} days</span>` +
        `<span><b>${num(S.pro.window.matches)}</b> pro matches</span>` +
        `<span><b>${above}/${rows.length}</b> heroes above 52%</span>` +
        (patch ? `<span>Last patch <b>${esc(day(patch.t))}</b>, ${esc(ago(patch.t))}</span>` : "") + `</div>` +
        `</header>`;

    return hero +
        `<h2 class="dl-h2">The meta right now</h2><div class="tiles">${tiles}${item}</div>` +
        `<h2 class="dl-h2">Who runs the patch <a class="more" href="${href("heroes")}">Full tier list ›</a></h2>` +
        tierGrid(ctx, rows.filter((r) => ["S+", "S", "A"].includes(r.tier))) +
        `<div class="dl-cols">` +
        `<div class="main">${card("Latest pro matches", S.pro.recent.length ? `<div class="feed">${S.pro.recent.slice(0, 6).map((m) => matchRow(ctx, m)).join("")}</div>` : empty("No pro matches yet."), `<a class="more" href="${href("matches")}">More ›</a>`)}</div>` +
        `<aside>${card("Most active pros", `<ol class="mlist">${S.pro.players.slice(0, 8).map((p) => `<li><a class="nm" href="${href("player/" + p.account_id)}">${esc(p.name || "Account " + p.account_id)}</a><span class="hs">${p.heroes.slice(0, 2).map(([h]) => L.heroIcon(h, "small")).join("")}</span><small>${num(p.games)} games · <span class="${tone(p.wins / p.games, proBase(pc), 0.03)}">${pct(p.wins / p.games, 0)}</span></small></li>`).join("")}</ol>`, `<a class="more" href="${href("pro")}">Pro meta ›</a>`)}</aside>` +
        `</div>`;

}
