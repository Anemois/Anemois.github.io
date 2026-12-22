// The Deadlock home page (#/): a case wall with every tab pinned to it as a sheet of evidence (the
// meta, the tier list's top, the latest pro games, the pros, the board...), joined by red string.
import { heroRows, tierGrid } from "./heroes.js";
import { proBase } from "./pro.js";
import { matchRow } from "./matches.js";
import { caseWall, mapSketch } from "./casewall.js";
import { esc, pct, num, signed, ago, day, href, img, itemImg, tone, empty } from "./ui.js";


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

    const tile = (label, id, big, sub) => (id == null ? "" :
        `<a class="tile" href="${href("hero/" + L.H(id).slug)}">${img(L.H(id).card || L.H(id).icon, "")}<span class="lbl">${label}</span><b>${esc(L.H(id).name)}</b><span class="big">${big}</span><small>${sub}</small></a>`);
    const tiles = [
        leader && tile("Patch leader", leader.hero_id, `<span class="${tone(leader.win_rate)}">${pct(leader.win_rate)}</span>`, `win rate · in ${pct(leader.pick_rate, 0)} of matches`),
        sleeper && tile("Sleeper pick", sleeper.hero_id, `<span class="up">${pct(sleeper.win_rate)}</span>`, `win rate · in only ${pct(sleeper.pick_rate, 0)} of matches`),
        rising && rising.trend > 0.005 && tile("Rising", rising.hero_id, `<span class="up">${signed(rising.trend)}</span>`, "points this week vs last"),
        banned && tile("Most banned", banned.hero_id, pct(banned.ban), "of matches"),
        proFav && tile("Pros' favourite", proFav.hero_id, pct(proFav.pick_share), `of pro picks · wins ${pct(proFav.win_rate, 0)}`),
    ].filter(Boolean).join("");
    const item = proItem
        ? `<a class="tile tile-item" href="${href("item/" + L.I(proItem.item_id).slug)}">${itemImg(L.I(proItem.item_id))}<span class="lbl">Pros' most bought</span><b>${esc(L.I(proItem.item_id).name)}</b><span class="big">${pct(proItem.buy_rate, 0)}</span><small>of pro games · ${pct(proItem.win_rate, 0)} won</small></a>`
        : empty("No pro items yet.");

    const above = rows.filter((r) => r.win_rate >= 0.52).length;
    const facts =
        `<ul class="cw-facts"><li><b>${num(Math.round(g.player_rows / 12))}</b> ranked matches in ${S.general.window.days} days</li>` +
        `<li><b>${num(S.pro.window.matches)}</b> pro matches</li>` +
        `<li><b>${above}/${rows.length}</b> heroes above 52%</li>` +
        (patch ? `<li>Last patch <b>${esc(day(patch.t))}</b>, ${esc(ago(patch.t))}</li>` : "") + `</ul>`;

    // positions are board pixels on a 1760 x 1240 wall; the case file sits in the middle and every
    // other sheet hangs off it by a string
    const sheets = [
        { id: "case", x: 640, y: 430, w: 480, r: -0.6, to: null, body:
            `<div class="cw-file"><p class="kicker">Case file · updated ${esc(ago(S.generated_at))}</p>` +
            `<h1 class="logo">Deadlock<span>stats &amp; builds</span></h1>${facts}<span class="cw-stamp" aria-hidden="true">Open</span></div>` },
        { id: "players", x: 670, y: 150, w: 420, r: 0.8, to: href("players"), title: "Players", body:
            `<form class="dl-search" data-search="players"><input name="q" placeholder="A player's name or Steam id…" autocomplete="off" aria-label="Search a player"><button>Search</button></form>` },
        { id: "meta", x: 40, y: 40, w: 560, r: -1, to: href("heroes"), title: "The meta right now", body: `<div class="tiles">${tiles}</div>` },
        { id: "tiers", x: 40, y: 640, w: 560, r: 0.7, to: href("heroes"), title: "Who runs the patch", tag: "Tier list", body:
            tierGrid(ctx, rows.filter((r) => ["S+", "S", "A"].includes(r.tier)), 6) },
        { id: "matches", x: 1170, y: 430, w: 560, r: 0.5, to: href("matches"), title: "Latest pro matches", body:
            S.pro.recent.length ? `<div class="feed">${S.pro.recent.slice(0, 5).map((m) => matchRow(ctx, m)).join("")}</div>` : empty("No pro matches yet.") },
        { id: "items", x: 1170, y: 60, w: 260, r: 1.5, to: href("items"), title: "Items", body: item },
        { id: "pro", x: 1460, y: 40, w: 270, r: -1.2, to: href("pro"), title: "Pro meta", tag: "Most active", body:
            `<ol class="mlist">${S.pro.players.slice(0, 6).map((p) => `<li><a class="nm" href="${href("player/" + p.account_id)}">${esc(p.name || "Account " + p.account_id)}</a><span class="hs">${p.heroes.slice(0, 2).map(([h]) => L.heroIcon(h, "small")).join("")}</span><small>${num(p.games)} games · <span class="${tone(p.wins / p.games, proBase(pc), 0.03)}">${pct(p.wins / p.games, 0)}</span></small></li>`).join("")}</ol>` },
        { id: "board", x: 690, y: 850, w: 340, r: -1.4, to: href("board"), title: "Strategy board", body: `<a class="cw-mapl" href="${href("board")}" tabindex="-1">${mapSketch(300)}</a>` },
        { id: "patches", x: 1150, y: 900, w: 270, r: 2, paper: true, to: href("patches"), title: "Patch notes", body:
            patch ? `<p class="cw-note"><b>${esc(day(patch.t))}</b>${esc(ago(patch.t))}</p>` : `<p class="cw-note"><b>Patch notes</b></p>` },
        { id: "leaderboard", x: 1460, y: 880, w: 270, r: -1.8, paper: true, to: href("leaderboard"), title: "Leaderboard", body:
            `<p class="cw-note"><b>Top of the ladder</b>by region, live</p>` },
    ];
    return caseWall(sheets);

}
