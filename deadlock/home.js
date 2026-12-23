// The Deadlock home page (#/): a case wall with every tab pinned to it as a sheet of evidence (the
// meta, the tier list's top, the latest pro games, the pros, the board...), joined by red string.
import { heroRows, tierGrid, matchups } from "./heroes.js";
import { proBase } from "./pro.js";
import { matchRow } from "./matches.js";
import { caseWall, mapSketch, late, recentCases } from "./casewall.js";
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

    const home = homeRegion();
    // positions are board pixels on a 1760 x 1680 wall; the case file sits in the middle and every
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
            `<ol class="mlist cw-filed">${S.pro.players.slice(0, 6).map((p, i) => `<li><a class="nm" href="${href("player/" + p.account_id)}">${esc(p.name || "Account " + p.account_id)}</a><span class="hs">${p.heroes.slice(0, 2).map(([h]) => L.heroIcon(h, "small")).join("")}</span><small>${num(p.games)} games · <span class="${tone(p.wins / p.games, proBase(pc), 0.03)}">${pct(p.wins / p.games, 0)}</span></small>` +
                `<template data-file>${proFile(ctx, p, i + 1)}</template></li>`).join("")}</ol>` },
        { id: "board", x: 690, y: 850, w: 340, r: -1.4, to: href("board"), title: "Strategy board", body: `<a class="cw-mapl" href="${href("board")}" tabindex="-1">${mapSketch(300)}</a>` },
        { id: "patches", x: 1060, y: 900, w: 270, r: 2, paper: true, to: href("patches"), title: "Patch notes", body:
            patch ? `<p class="cw-note"><b>${esc(day(patch.t))}</b>${esc(ago(patch.t))}</p>` : `<p class="cw-note"><b>Patch notes</b></p>` },
        { id: "leaderboard", x: 1460, y: 880, w: 270, r: -1.8, paper: true, to: href("leaderboard", { region: home === "Europe" ? null : home }), title: "Leaderboard", tag: REGION_NAME[home], body:
            late(ladderTop(ctx, home), `<p class="cw-note"><b>Top of the ladder</b>${esc(REGION_NAME[home])}, live</p>`) },
    ];
    // the line-up: every hero as a mugshot, best win rate first, the number held against 50%; a phone
    // shows the best and worst four until the button opens the rest
    const shots = rows.map((r) =>
        `<li><a href="${href("hero/" + L.H(r.hero_id).slug)}"><span class="mug">${img(L.H(r.hero_id).card || L.H(r.hero_id).icon, "")}</span>` +
        `<b>${esc(r.name)}</b><span class="plate"><small>${r.place}</small><span class="${tone(r.win_rate)}">${pct(r.win_rate)}</span></span></a>` +
        `<template data-file>${heroFile(ctx, r, rows.length, medianPick)}</template></li>`).join("");
    sheets.push({ id: "lineup", x: 40, y: 1270, w: 1690, r: -0.3, to: href("heroes"), title: "The line-up", tag: "Win rate vs 50%", body:
        rows.length ? `<ol class="cw-mugs">${shots}</ol>` + (rows.length > 8 ? `<button class="cw-allmugs" type="button" aria-expanded="false" data-n="${rows.length}">All ${rows.length} heroes</button>` : "") : empty("No heroes yet.") });
    const open = recentCases().slice(0, 3);
    if(open.length)
        sheets.push({ id: "recent", x: 150, y: 1050, w: 440, r: 1.1, paper: true, title: "Open cases", body:
            `<ol class="cw-cases">${open.map((c) => `<li><a href="${href(c.path)}"><span>${c.path.startsWith("match") ? "Match" : "Player"}</span>${esc(c.title)}</a><small>${esc(ago(c.t / 1000))}</small></li>`).join("")}</ol>` });
    return caseWall(sheets);

}


// A hero's file, kept in the line-up and pinned over the wall when its mugshot is clicked, so the
// main facts read without leaving: win rate against 50%, how often it is picked against the usual
// hero, its hardest and easiest matchups and best partner against what both heroes' strength predicts.
export function heroFile(ctx, r, of, medianPick) {

    const { S, L } = ctx;
    const h = L.H(r.hero_id);
    const m = matchups(ctx, r.hero_id);
    // small samples swing the most, so prefer pairs with 150+ games, as the hero page does
    const enough = (list) => (list.filter((x) => x.matches >= 150).length >= 8 ? list.filter((x) => x.matches >= 150) : list);
    const vs = enough(m.vs), syn = enough(m.syn);
    const who = (x) => `<li><a href="${href("hero/" + L.H(x.other).slug)}"><span class="ico">${img(L.H(x.other).icon, "")}</span><span>${esc(L.H(x.other).name)}</span></a><span class="${x.edge > 0.005 ? "up" : x.edge < -0.005 ? "down" : ""}">${signed(x.edge)}</span></li>`;
    const list = (title, xs, cls = "") => (xs.length ? `<div${cls ? ` class="${cls}"` : ""}><h4>${title}</h4><ol>${xs.map(who).join("")}</ol></div>` : "");
    const pros = S.pro.players.filter((p) => p.heroes.some(([id]) => id === r.hero_id)).length;
    const facts = [
        `<li><b class="${tone(r.win_rate)}">${pct(r.win_rate)}</b> win rate, against 50%</li>`,
        `<li><b>${pct(r.pick_rate, 0)}</b> of matches, the usual hero ${pct(medianPick, 0)}</li>`,
        r.ban != null ? `<li><b>${pct(r.ban)}</b> of matches banned</li>` : "",
        r.trend != null && Math.abs(r.trend) >= 0.003 ? `<li><b class="${r.trend > 0 ? "up" : "down"}">${signed(r.trend)}</b> points this week against last</li>` : "",
        pros ? `<li><b>${pros}</b> of the ${S.pro.players.length} busiest pros have it in their top three</li>` : "",
    ].join("");
    return `<header><h3><a href="${href("hero/" + h.slug)}">${esc(h.name)}</a></h3><span class="cw-tag">Tier ${esc(r.tier)} · ${r.place} of ${of}</span></header>` +
        `<button class="cw-x" type="button" aria-label="Close ${esc(h.name)}'s file">×</button>` +
        `<div class="cw-dossier-id"><span class="mug">${img(h.card || h.icon, "")}</span><ul class="cw-facts">${facts}</ul></div>` +
        (vs.length || syn.length ? `<div class="cw-dossier-mu">${list("Hard against", vs.slice(-2).reverse())}${list("Easy against", vs.slice(0, 2))}${list("Best partner", syn.slice(0, 1), "partner")}</div>` +
            `<p class="cw-dossier-note">Matchups: win rate against what both heroes' strength predicts, in Ascendant and Eternus games.</p>` : "") +
        `<a class="cw-dossier-more" href="${href("hero/" + h.slug)}">${esc(h.name)}'s builds, items and every matchup</a>`;

}


// A pro's file, kept in the Pro meta sheet and pinned over the wall when their name is clicked: this
// week's games and win rate against the busiest pros, the heroes they play most, and the last pro
// match they were seen in, all from the snapshot (no fetch).
export function proFile(ctx, p, place) {

    const { S, L } = ctx;
    const name = p.name || "Account " + p.account_id;
    const ps = S.pro.players;
    const base = proBase(S.pro.cohorts.pro);
    const games = ps.map((x) => x.games).sort((a, b) => a - b);
    const median = games.length ? games[Math.floor(games.length / 2)] : 0;
    const wr = p.games ? p.wins / p.games : 0;
    const groups = [p.dlns && "Deadlock Night Shift", p.e6 && "Eternus 6"].filter(Boolean).join(" · ");
    const facts = [
        `<li><b class="${tone(wr, base, 0.03)}">${pct(wr, 0)}</b> of ${num(p.games)} games won, the busiest pros ${pct(base, 0)}</li>`,
        `<li><b>${num(p.games)}</b> games this week, the median of the ${ps.length} busiest ${num(median)}</li>`,
        groups ? `<li>${esc(groups)}</li>` : "",
    ].join("");
    // the heroes they played most this week, as a share of their own games
    const heroes = p.heroes.map(([h, n]) =>
        `<li><a href="${href("hero/" + L.H(h).slug)}"><span class="ico">${img(L.H(h).icon, "")}</span><span>${esc(L.H(h).name)}</span></a><span>${num(n)} of ${num(p.games)}</span></li>`).join("");
    // the newest pro match in the feed with them in it
    let seen = "";
    for(const m of S.pro.recent) {

        const ti = m.teams.findIndex((t) => t.some((x) => x.a === p.account_id));
        if(ti < 0)
            continue;
        const me = m.teams[ti].find((x) => x.a === p.account_id);
        const won = (m.win === 1 || m.win === "Team1" || m.win === "k_ECitadelLobbyTeam_Team1" ? 1 : 0) === ti;
        seen = `<div class="partner"><h4>Last seen</h4><ol><li><a href="${href("match/" + m.id)}"><span class="ico">${img(L.H(me.h).icon, "")}</span>` +
            `<span>${esc(L.H(me.h).name)}, ${won ? "won" : "lost"} ${me.k}/${me.de}/${me.as}</span></a><span>${esc(ago(m.t))}</span></li></ol></div>`;
        break;

    }
    const top = p.heroes[0] ? L.H(p.heroes[0][0]) : null;
    return `<header><h3><a href="${href("player/" + p.account_id)}">${esc(name)}</a></h3><span class="cw-tag">${place} of ${ps.length} by games</span></header>` +
        `<button class="cw-x" type="button" aria-label="Close ${esc(name)}'s file">×</button>` +
        `<div class="cw-dossier-id"><span class="mug">${top ? img(top.card || top.icon, "") : ""}</span><ul class="cw-facts">${facts}</ul></div>` +
        (heroes || seen ? `<div class="cw-dossier-mu">${heroes ? `<div class="partner"><h4>Plays most</h4><ol>${heroes}</ol></div>` : ""}${seen}</div>` : "") +
        `<a class="cw-dossier-more" href="${href("player/" + p.account_id)}">${esc(name)}'s matches, scored against typical players</a>`;

}


// the leaderboard region a visitor most likely plays in, from their time zone
const REGION_NAME = { Europe: "Europe", NAmerica: "North America", SAmerica: "South America", Asia: "Asia", Oceania: "Oceania" };
export function homeRegion(zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "") {

    const [area, city = ""] = zone.split("/");
    if(area === "Australia" || /^(Auckland|Fiji|Guam|Port_Moresby|Noumea)$/.test(city))
        return "Oceania";
    if(area === "Asia")
        return "Asia";
    if(area === "America")
        return /^(Sao_Paulo|Buenos_Aires|Argentina|Santiago|Lima|Bogota|Caracas|Montevideo|Asuncion|La_Paz|Guayaquil|Cayenne|Paramaribo|Recife|Fortaleza|Belem|Manaus|Bahia|Cuiaba|Campo_Grande|Porto_Velho|Rio_Branco|Maceio|Araguaina|Santarem|Boa_Vista|Noronha|Punta_Arenas)$/.test(city) ? "SAmerica" : "NAmerica";
    return "Europe";

}


// the top five of that region's ladder, live, as a pencilled list on the Leaderboard sheet
export async function ladderTop(ctx, region) {

    const { S, L } = ctx;
    // the same call (and cache key) as the Leaderboard page, so opening it costs nothing more
    const r = await ctx.live(`lb-${region}-null`, () => ctx.api.get(`/v1/leaderboard/${region}`));
    const top = (r.entries || []).slice(0, 5);
    if(!top.length)
        return null;
    return `<ol class="cw-ladder">${top.map((e) => {

        const ids = e.possible_account_ids || [];
        const name = esc(e.account_name || "Hidden");
        const h = (e.top_hero_ids || []).find((id) => S.assets.heroes[id]);
        return `<li><span class="rk">${num(e.rank)}</span>${ids.length === 1 ? `<a href="${href("player/" + ids[0])}">${name}</a>` : `<span class="nm">${name}</span>`}${h != null ? L.heroIcon(h, "small") : ""}</li>`;

    }).join("")}</ol>`;

}
