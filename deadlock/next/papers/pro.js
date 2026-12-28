// The wire's paper: the report on the pros as it comes off the wire machine, a long strip read top
// to bottom: the group's totals, the builds pros win with (real in-game ids), their heroes, what they
// buy, the hero pairs they play, the most active of them and their latest matches. Data in
// (data/pro.js), HTML out; no 3D.

import { esc, pct, num, mmss, short, heroLink, itemLink, catName } from "./file/parts.js";
import { rankName } from "./folders.js";
import { ago } from "./matches/screen.js";
import { print } from "./hero/card.js";
import { skillGrid } from "./hero/skills.js";
import { GROUPS, proAddress, sortHeroes } from "../data/pro.js";
import { BUILD_MIN } from "../data/builds.js";
import { reel } from "../data/reels.js";

// above or below the group's own win rate by three points is marked; the rest is ink
const tone = (x, base) => (x == null ? "" : x >= base + 0.03 ? "up" : x <= base - 0.03 ? "down" : "");
const day = (t) => new Date(t * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const picture = (it) => print(it.art || it.icon);


// a line across the strip with a heading typed into it
const rule = (title, small = "") => `<h3 class="wr-rule"><span>${title}</span>${small ? `<small>${small}</small>` : ""}</h3>`;


// the group and range switches, as the wire's own keys (the same links on the plain page)
export function wireKeys(R, state) {

    const at = (extra) => proAddress({ ...state, ...extra });
    const groups = GROUPS.map((g) => `<a href="${at({ c: g.k, sort: "pick", dir: null })}"${g.k === R.key ? ` aria-current="page"` : ""}>${esc(g.label)}</a>`).join("");
    const ranges = R.ranges.length > 1 ? R.ranges.map((r) => `<a href="${at({ range: r.k })}"${r.k === R.range ? ` aria-current="page"` : ""}>${esc(r.label)}</a>`).join("") : "";
    return `<nav class="wr-groups" aria-label="Which pros">${groups}</nav>` + (ranges ? `<nav class="wr-ranges" aria-label="Over how long">${ranges}</nav>` : "");

}


// the week-by-week share of picks as a short line, oldest at the left
function trend(weeks) {

    if(!weeks || weeks.length < 2)
        return "";
    const top = Math.max(...weeks, 0.0001), w = 70, h = 16;
    const pts = weeks.map((v, i) => `${((i / (weeks.length - 1)) * w).toFixed(1)},${(h - (v / top) * h).toFixed(1)}`).join(" ");
    return `<svg class="wr-trend" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts}"/></svg>`;

}


// the heroes table: sortable by its headings; a name opens the hero's file, the dot asks the wire for
// that hero's builds
function heroTable(R, state) {

    const cols = [["name", "Hero"], ["pick", "Pick share"], ["wr", "Win rate"], ["kda", "KDA"], ["nw", "Souls"], ["games", "Games"], ["trend", `Picks by week <small>${R.weekCount} weeks</small>`]];
    const d = state.dir === "asc" ? 1 : -1;
    const head = cols.map(([k, label]) => {

        const on = k === state.sort, next = on && d < 0 ? "asc" : "desc";
        return `<th${on ? ` aria-sort="${d > 0 ? "ascending" : "descending"}"` : ""}><a href="${proAddress({ ...state, sort: k, dir: next })}">${label}</a></th>`;

    }).join("");
    const rows = sortHeroes(R.heroes, state).map((h) => `<tr${h.hero_id === R.pick ? ` class="on"` : ""}>` +
        `<th scope="row"><a href="${heroLink(() => h, h.hero_id)}">${esc(h.name)}</a><a class="wr-ask" href="${proAddress({ ...state, hero: h.slug })}" title="The pros' builds on ${esc(h.name)}" aria-label="The pros' builds on ${esc(h.name)}">builds</a></th>` +
        `<td><span class="wr-bar" aria-hidden="true"><i style="width:${Math.max(2, Math.min(100, (h.pick_share / R.maxPick) * 100)).toFixed(1)}%"></i></span>${pct(h.pick_share)}</td>` +
        `<td class="${tone(h.win_rate, R.base)}">${pct(h.win_rate)}</td><td>${h.kda.toFixed(2)}</td><td>${num(h.avg_nw)}</td><td>${num(h.games)}</td><td>${trend(h.weeks)}</td></tr>`).join("");
    return `<div class="wr-scroll"><table class="wr-heroes"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;

}


// one real build pros won with: its hero, name and id to copy, who made it, its record, its items by
// category and its skill order
function build(b, i, { H, I, A }) {

    const rate = b.wins / b.matches, hero = H(b.hero);
    const by = b.author ? ` · by <a href="#/player/${b.author.id}">${esc(b.author.name)}</a>${b.author.badge >= 11 ? `, ${esc(rankName(b.author.badge))}` : ""}` : "";
    const cats = b.cats.length ? `<dl class="wr-cats">${b.cats.map((c) => `<div>${c.name ? `<dt>${esc(catName(c.name))}</dt>` : ""}<dd>${c.items.map((x) => `<a href="${itemLink(I, x)}" title="${esc(I(x).name)}"><span class="pic">${picture(I(x))}</span><span>${esc(I(x).name)}</span></a>`).join("")}</dd></div>`).join("")}</dl>` : "";
    const skills = b.skills.length >= 4 ? `<h5>Skill order</h5>${skillGrid((hero.abilities || []).map((id) => ({ id, ...A(id) })), b.skills)}` : "";
    return `<li class="wr-build"><p class="wr-bhead"><a class="wr-bhero" href="${heroLink(H, b.hero)}">${esc(hero.name)}</a> <b class="nm">${esc(b.name)}</b></p>` +
        `<p class="wr-bid">Build id <b>${esc(b.id)}</b><button type="button" data-copy="${esc(b.id)}" aria-label="Copy build id ${esc(b.id)}">Copy</button></p>` +
        `<p class="wr-brate"><b class="${tone(rate, 0.5)}">${pct(rate)}</b> won · ${num(b.matches)} games · ${num(b.players)} player${b.players === 1 ? "" : "s"}${by}</p>` +
        (cats || skills ? `<details${i ? "" : " open"}><summary>Items and skill order</summary>${cats}${skills}</details>` : "") + `</li>`;

}


function builds(R, list, look) {

    const title = R.pick != null ? `${esc(R.label)} builds that win on ${esc(R.pickName)}` : `${esc(R.label)} builds that win`;
    const clear = R.pick != null ? `<a href="${look.clear}">All heroes</a>` : "";
    if(list === undefined)
        return rule(title, clear) + `<p class="pending">Asking the wire for their builds</p>`;
    if(!list?.length)
        return rule(title, clear) + `<p class="none" role="status">${list ? `No build has won more than it lost in ${BUILD_MIN.pro}+ games by these players this month.` : `Builds could not be loaded. <button type="button" class="retry">Ask again</button>`}</p>`;
    return rule(title, clear) + `<ol class="wr-builds">${list.map((b, i) => build(b, i, look)).join("")}</ol>`;

}


// a recent match on one line: both teams' heroes, the souls, the length, when, the rank and the pros
function match(m, H) {

    const r = reel(m, H);
    const side = (i) => `<span class="wr-side${r.won === i ? " won" : ""}">${r.sides[i].map((p) => `<span class="${p.pro ? "pro" : ""}" title="${esc(p.name + (p.player ? " · " + p.player : "") + ` · ${p.k}/${p.de}/${p.as}`)}">${esc(p.name)}</span>`).join(", ")}</span>`;
    return `<li><a href="#/match/${esc(r.id)}"><span class="wr-mrank">${esc(r.avg ? rankName(r.avg) : "")}</span>` +
        `<span class="wr-mscore"><b class="${r.won === 0 ? "won" : ""}">${short(r.souls[0])}</b> ${r.hasSouls ? "vs" : "kills"} <b class="${r.won === 1 ? "won" : ""}">${short(r.souls[1])}</b></span>` +
        `${side(0)}<span class="wr-v">v</span>${side(1)}<span class="wr-mwhen">${mmss(r.d)} · ${esc(ago(r.t))}${r.pros.length ? ` · ${esc(r.pros.slice(0, 2).join(", "))}` : ""}</span></a></li>`;

}


// The whole strip. `R`: proReport(); `state`: the address's words; `live.builds`: undefined while on
// its way, null when it didn't come; H, I, A: the hero, item and ability lookups.
export function wirePaper(R, state, { builds: got, H, I, A }) {

    const span = R.from ? `${day(R.from)} to ${day(R.to)}` : "no matches yet";
    const head = `<header class="wr-head"><p class="wr-dateline">+++ PRO WIRE +++ ${esc(span)}</p><h2>${esc(R.label)}</h2>` +
        `<p class="wr-sub">Eternus 6 &amp; Night Shift · ${esc(R.ranges.find((r) => r.k === R.range)?.label || "")}</p></header>`;
    if(!R.matches)
        return head + `<p class="nothing" role="status">No ${esc(R.label)} matches in the database yet. Try another group or a longer range.</p>`;
    const look = { H, I, A, clear: proAddress({ ...state, hero: null }) };
    const totals = `<dl class="wr-totals"><div><dt>Matches</dt><dd>${num(R.matches)}</dd></div><div><dt>Accounts</dt><dd>${num(R.players)}</dd></div>` +
        `<div><dt>Hero picks</dt><dd>${num(R.playerGames)}</dd></div><div><dt>Win rate</dt><dd>${pct(R.base)}</dd></div></dl>`;
    const heroes = rule("Heroes", `marked against the group's ${pct(R.base)}`) + heroTable(R, state);
    const items = rule("What pros buy", "bought in · won") + (R.items.length
        ? `<ul class="wr-items">${R.items.map((i) => `<li><a href="${itemLink(I, i.item_id)}"><span class="pic">${picture(I(i.item_id))}</span><span class="nm">${esc(I(i.item_id).name)}</span><small><span title="Bought in">${pct(i.buy_rate, 0)}</span> · <span class="${tone(i.win_rate, R.base)}" title="Win rate">${pct(i.win_rate, 0)} won</span></small></a></li>`).join("")}</ul>`
        : `<p class="none">No item data yet.</p>`);
    const duos = rule("Hero pairs pros play together") + (R.duos.length
        ? `<ol class="wr-duos">${R.duos.map((d) => `<li><span class="nm"><a href="${heroLink(H, d.heroes[0])}">${esc(H(d.heroes[0]).name)}</a> + <a href="${heroLink(H, d.heroes[1])}">${esc(H(d.heroes[1]).name)}</a></span><b class="${tone(d.win_rate, R.base)}">${pct(d.win_rate, 0)}</b><small>${num(d.games)} games</small></li>`).join("")}</ol>`
        : `<p class="none">Not enough games yet.</p>`);
    const marks = [["dlns", "DLNS", "has played in the Night Shift tournament"], ["e6", "E6", "has reached Eternus 6, the top rank"]]
        .filter(([k]) => R.active.some((p) => p[k])).map(([, t, what]) => `<span class="tag">${t}</span> ${what}`).join("<br>");
    const active = rule("Most active pros") + (R.active.length
        ? `<p class="wr-key">${marks}</p><ol class="wr-people">${R.active.map((p) => `<li><a class="nm" href="#/player/${p.account_id}">${esc(p.name || "Account " + p.account_id)}</a>${p.dlns ? `<span class="tag">DLNS</span>` : ""}${p.e6 ? `<span class="tag">E6</span>` : ""}` +
            `<span class="hs">${p.heroes.map(([h]) => `<a href="${heroLink(H, h)}">${esc(H(h).name)}</a>`).join(", ")}</span><small>${num(p.games)} games · ${pct(p.wins / p.games, 0)}</small></li>`).join("")}</ol>`
        : `<p class="none">No players yet.</p>`);
    const recent = rule("Latest pro matches", `<a href="#/matches">All matches</a>`) + `<ol class="wr-matches">${R.recent.map((m) => match(m, H)).join("")}</ol>`;
    // the builds stand in a section of their own, so they can come in later without retyping the strip
    const wins = `<section class="wr-wins">${builds(R, got, look)}</section>`;
    return head + totals + (R.pick != null ? wins + heroes : heroes + wins) + items + recent + active + duos + `<p class="wr-end">+++ END OF REPORT +++</p>`;

}
