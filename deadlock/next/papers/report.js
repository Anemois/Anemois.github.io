// What is written in the pros' report of godot.html (report.js): whom they play and win with, the builds they win with, what they buy, with whom, who
// they are, and every hero in numbers. Data in (data/pro.js), HTML out.

import { esc, pct, num, short, day, heroLink, itemLink, catName } from "./file/parts.js";
import { rankName } from "./folders.js";
import { goods, shelf } from "./case.js";
import { skillGrid } from "./hero/skills.js";
import { GROUPS, proAddress, sortHeroes } from "../data/pro.js";
import { BUILD_MIN } from "../data/builds.js";

// how far from the pros' own average a stone still grows or shrinks (points of win rate), the same as --most in css/report.css
const MOST = 12;
// a build's first items on its card
const FIRST = 9;
const whole = (x) => Math.round(x * 100);
// under the group's own average is written weaker
const low = (x, base) => (x < base ? ` class="low"` : "");
const games = (n) => `${num(n)} game${n === 1 ? "" : "s"}`;
// (a picture is asked for when it comes into view: `data-src`; a hero newer than our pictures has the game's own)
const face = (h) => `<img alt="" width="136" height="185" decoding="async" draggable="false" data-src="./web/heroes/${esc(h.slug)}.webp" data-else="${esc(h.card || h.icon)}">`;

// (on a phone only what isn't in the span)
const SHORT = { 7: "<span>This </span>week", 30: "30 d<span>ays</span>", 90: "90 d<span>ays</span>" };
const SPAN = { 7: "this week", 30: "these 30 days", 90: "these 90 days" };
export const reportTitle = (R) => `What pros play <em>and win with ${SPAN[R?.range] || ""}</em>`;
export const groupTabs = (state) => GROUPS.map((g) => `<a href="${esc(proAddress({ ...state, c: g.k }))}" data-c="${g.k}"${g.k === state.c ? ` aria-current="true"` : ""}>${esc(g.label)}</a>`).join("");
export const rangeTabs = (R, state) => R.ranges.map((r) => `<a href="${esc(proAddress({ ...state, range: r.k }))}" data-range="${r.k}"${r.k === R.range ? ` aria-current="true"` : ""}>${SHORT[r.k]}</a>`).join("");


// The heroes, the one they play most first, each on a stone as high as they win; `base` is the red line. Pressed, the builds are theirs
export function heroRow(R, H, state) {

    return R.heroes.slice().sort((a, b) => b.games - a.games).map((h) => {

        const on = h.hero_id === R.pick, off = Math.max(-MOST, Math.min(MOST, (h.win_rate - R.base) * 100));
        return `<li data-id="${h.hero_id}" style="--p:${off.toFixed(2)}"><a href="${esc(proAddress({ ...state, hero: on ? null : h.slug }))}" data-hero="${esc(h.slug)}" draggable="false"${on ? ` aria-current="true"` : ""} aria-label="${esc(`${h.name}, played ${num(h.games)} times, won ${whole(h.win_rate)} %`)}">${face(H(h.hero_id))}` +
            `<span class="rp-stone"><strong>${whole(h.win_rate)}<small>%</small></strong><b>${esc(h.name)}</b><small>${games(h.games)}</small></span></a></li>`;

    }).join("");

}
export const evenLine = (R) => `Pros win ${whole(R.base)}%`;


// one real build: whose it is, how often it won, its id to copy, the first items it buys; all of it folded under them
function build(b, { H, I, A }) {

    const hero = H(b.hero), all = [...new Set(b.cats.flatMap((c) => c.items))], by = b.author;
    const order = b.skills.length >= 4 ? `<h4>Skill order</h4>${skillGrid((hero.abilities || []).map((id) => ({ id, ...A(id) })), b.skills)}` : "";
    return `<li><div class="rp-who">${face(hero)}<strong>${whole(b.wins / b.matches)}<small>%</small></strong><p><b>${esc(b.name)}</b><small>${esc(hero.name)}, won ${num(b.wins)} of ${num(b.matches)}</small></p>` +
        `<button type="button" data-copy="${esc(b.id)}" aria-label="Copy build id ${esc(b.id)}">Copy id<b>${esc(b.id)}</b></button></div>` +
        `<div class="rp-goods">${all.slice(0, FIRST).map((id) => `<a href="${itemLink(I, id)}" title="${esc(I(id).name)}" aria-label="${esc(I(id).name)}">${goods(I(id), 128)}</a>`).join("")}</div>` +
        `<details><summary>All ${all.length} items${order ? ", and the skill order" : ""}</summary><div class="case">${by ? `<p>By <a href="#/player/${by.id}">${esc(by.name)}</a>${by.badge >= 11 ? `, ${esc(rankName(by.badge))}` : ""}. Played by ${num(b.players)} pro${b.players === 1 ? "" : "s"}.</p>` : ""}` +
        b.cats.map((c) => (c.name ? `<h4>${esc(catName(c.name))}</h4>` : "") + shelf(c.items.map((id) => ({ it: I(id), href: itemLink(I, id) })))).join("") + `${order}</div></details></li>`;

}


// `list`: undefined while on its way, null when it didn't come
export function winning(R, list, look, state) {

    const h = R.pick != null ? look.H(R.pick) : null, title = h ? `Builds they win with on ${esc(h.name)}` : "Builds they win with";
    const links = h ? `<a href="${heroLink(look.H, R.pick)}">${esc(h.name)}'s file</a><a href="${esc(proAddress({ ...state, hero: null }))}">All heroes</a>` : "<small>in the last 30 days</small>";
    return `<h3>${title} ${links}</h3>` + (list?.length ? `<ol class="rp-builds">${list.map((b) => build(b, look)).join("")}</ol>`
        : `<p class="rp-none" role="status">${list === undefined ? "Bringing their builds…" : list ? `No build has won more than it lost in ${BUILD_MIN.pro} or more of their games this month.` : `Their builds didn't come. <button type="button" class="rp-again">Ask again</button>`}</p>`);

}


// what they buy, and with whom they play whom
export function habits(R, { H, I }) {

    const items = R.items.map((i) => `<li><a href="${itemLink(I, i.item_id)}">${goods(I(i.item_id), 128)}<strong>${pct(i.buy_rate, 0)}</strong><b>${esc(I(i.item_id).name)}</b><small${low(i.win_rate, R.base)}>won ${pct(i.win_rate, 0)}</small></a></li>`).join("");
    const pairs = R.duos.slice(0, 8).map((d) => `<li>${d.heroes.map((h) => face(H(h))).join("")}<span><b>${d.heroes.map((h) => `<a href="${heroLink(H, h)}">${esc(H(h).name)}</a>`).join(" and ")}</b><small>${games(d.games)}</small></span><strong${low(d.win_rate, R.base)}>${pct(d.win_rate, 0)}</strong></li>`).join("");
    const tag = (p) => [p.e6 ? "Eternus 6" : "", p.dlns ? "Night Shift" : ""].filter(Boolean).join(", ");
    const people = R.active.slice(0, 8).map((p) => `<li><span class="rp-faces">${p.heroes.map(([h]) => face(H(h))).join("")}</span><span><b><a href="#/player/${p.account_id}"><bdi>${esc(p.name || `Account ${p.account_id}`)}</bdi></a></b><small>${games(p.games)}, ${tag(p)}</small></span><strong${low(p.wins / p.games, R.base)}>${pct(p.wins / p.games, 0)}</strong></li>`).join("");
    return (items ? `<section><h3>What they buy <small>in how many of their games, and how many of those they won</small></h3><ul class="rp-items">${items}</ul></section>` : "") + `<div class="rp-two">` + (pairs ? `<section><h3>Pairs they play together</h3><ol class="rp-list">${pairs}</ol></section>` : "") +
        (people ? `<section><h3>Who plays most <small>this week</small></h3><ol class="rp-list">${people}</ol></section>` : "") + `</div>`;

}


// the share of picks week by week as a short line, the oldest at the left
function trend(weeks) {

    if(!weeks || weeks.length < 2)
        return "";
    const top = Math.max(...weeks, 0.0001), at = (v, i) => `${((i / (weeks.length - 1)) * 80).toFixed(1)},${(17 - (v / top) * 16).toFixed(1)}`;
    return `<svg viewBox="0 0 80 18" width="80" height="18" aria-hidden="true"><polyline points="${weeks.map(at).join(" ")}"/></svg>`;

}


// every hero in numbers, sorted by any of them
export function allHeroes(R, H, state) {

    const cols = [["name", "Hero"], ["pick", "Picks"], ["wr", "Won"], ["kda", "KDA"], ["nw", "Souls"], ["games", "Games"], ["trend", `Picks in ${R.weekCount} weeks`]];
    const up = state.dir === "asc";
    const head = cols.map(([k, label]) => `<th${k === state.sort ? ` aria-sort="${up ? "ascending" : "descending"}"` : ""}><a href="${esc(proAddress({ ...state, sort: k, dir: k === state.sort && !up ? "asc" : "desc" }))}" data-sort="${k}">${label}</a></th>`).join("");
    return `<h3>Every hero in numbers</h3><div class="rp-table"><table><thead><tr>${head}</tr></thead><tbody>${sortHeroes(R.heroes, state).map((h) => `<tr><th scope="row"><a href="${heroLink(H, h.hero_id)}">${esc(h.name)}</a></th>` +
        `<td>${pct(h.pick_share)}</td><td${low(h.win_rate, R.base)}>${pct(h.win_rate)}</td><td>${h.kda.toFixed(2)}</td><td>${short(h.avg_nw)}</td><td>${num(h.games)}</td><td>${trend(h.weeks)}</td></tr>`).join("")}</tbody></table></div>`;

}


// under it all: what this is, or a few words on the hero who is pointed at
export const reportLine = (R, asOf) => `${num(R.matches)} matches by ${num(R.players)} ${R.key === "e6" ? "Eternus 6 players" : R.key === "dlns" ? "Night Shift players" : "players of Eternus 6 and the Night Shift"}${R.from ? `, ${esc(day(R.from))} to ${esc(day(R.to))}` : ""}${asOf ? `, ${esc(asOf)}` : ""}`;
export function heroLine(R, h) {

    const now = h.weeks?.at(-1), then = h.weeks?.at(-5), known = now != null && then != null, same = R.key === "pro" && R.range === "7";
    return `<b>${esc(h.name)}</b> ${pct(h.pick_share)} of their picks${known && same ? `, ${pct(then)} four weeks ago` : ""}, won ${pct(h.win_rate)}, KDA ${h.kda.toFixed(2)}, ${short(h.avg_nw)} souls${known && !same ? `. All pros: ${pct(now)} of picks this week, ${pct(then)} four weeks ago` : ""}`;

}
