// The real builds that win on a hero, in the new look: the best one in the shop's pictures with its id to copy, the others folded.
// For the hero's file (hero/case.js) and the player's Builds sheet (sheets/builds.js). Data in, HTML out.

import { esc, pct, num, itemLink, catName, block } from "./file/parts.js";
import { rankName } from "./folders.js";
import * as sheet from "./case.js";
import { BUILD_MIN } from "../data/builds.js";

// the best build on the first screen: three stages, a row of seven each
const STAGES = 3, ROW = 7;
const games = (b) => `won ${pct(b.wins / b.matches)} of ${num(b.matches)} ${b.group === "pro" ? "pro" : "Eternus"} games`;
// a stage whose author named it in another script gets its place as its name: the whole build below keeps the author's words
const stageName = (n, i) => (/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(n) ? `Part ${i + 1}` : catName(n));
const copy = (b) => `<button type="button" data-copy="${esc(b.id)}" aria-label="Copy build id ${esc(b.id)}">Copy id ${esc(b.id)}</button>`;

const tiles = (I, ids) => sheet.shelf(ids.map((id) => ({ it: I(id), href: itemLink(I, id) })));

const author = (b) => (b.author ? `<p>By <a href="#/player/${b.author.id}">${esc(b.author.name)}</a>${b.author.badge >= 11 ? `, ${esc(rankName(b.author.badge))}` : ""}. Played by ${num(b.players)} player${b.players === 1 ? "" : "s"}.</p>` : "");
// a build whole: who made it, its items as it sorts them, and the order its abilities are levelled in (`env.order`, where the file has that)
const whole = (b, { I, order }) => author(b) + b.cats.map((c) => (c.name ? `<h4>${esc(catName(c.name))}</h4>` : "") + tiles(I, c.items)).join("") + order(b);


// how is it built: the build that wins most, the start of its first stages in the order things are bought
function best(b, title, env) {

    const all = new Set(b.cats.flatMap((c) => c.items)), long = b.cats.filter((c) => c.name && c.items.length > 2).slice(0, STAGES);
    const stages = long.length > 1 ? long.map((c, i) => ({ name: stageName(c.name, i), items: c.items.slice(0, ROW), all: c.items.length })) : [{ items: [...all].slice(0, STAGES * ROW) }];
    const shown = new Set(stages.flatMap((s) => s.items));
    return `<section class="block best"><header class="case-build"><div><h3>${title}</h3><p>${esc(b.name)}, ${games(b)}</p></div>${copy(b)}</header>` +
        stages.map((s) => (s.name ? `<h4>${esc(s.name)}${s.all > ROW ? ` <small>first ${ROW} of ${s.all}</small>` : ""}</h4>` : "") + tiles(env.I, s.items)).join("") +
        `<details class="case-more" data-build="${esc(b.id)}"><summary>${all.size > shown.size ? `All ${all.size} items` : "Its author"}${env.order(b) ? ", and its skill order" : ""}</summary>${all.size > shown.size ? whole(b, env) : author(b) + env.order(b)}</details></section>`;

}


// `name`: the hero's; `list`: null when they didn't come, undefined while on their way; `env`: {I, order(build): its skill order as HTML}
export function builds(name, list, { I, order = () => "" }, title = "Best build") {

    const env = { I, order };
    if(!list?.length)
        return block(title, list === undefined ? `<p class="pending">Pulling the builds that win</p>`
            : `<p class="none" role="status">${list ? `No build has won more than it lost in ${BUILD_MIN.eternus}+ Eternus games or ${BUILD_MIN.pro}+ pro games on ${name} this month.` : `Builds could not be loaded. <button type="button" class="retry">Ask again</button>`}</p>`);
    const [first, ...more] = list;
    return best(first, title, env) + (more.length ? block("More builds that win", more.map((b) => `<details class="case-fold" data-build="${esc(b.id)}"><summary><span><b>${esc(b.name)}</b><small>${num(b.matches)} ${b.group === "pro" ? "pro" : "Eternus"} games</small></span>` +
        `<strong>${pct(b.wins / b.matches)}</strong></summary><div>${copy(b)}${whole(b, env)}</div></details>`).join("")) : "");

}


// The same as a list to copy from, each a line that unfolds the build whole: for a file whose first screen says what the pros buy.
// The most wins first, and the pros' after the Eternus ones, as theirs stand on a handful of games
export function copies(name, list, env) {

    const row = (b) => `<li><details class="case-fold" data-build="${esc(b.id)}"><summary><strong>${pct(b.wins / b.matches, 0)}</strong><span><b>${esc(b.name)}</b><small>${b.author ? `<span class="by">${esc(b.author.name)}, </span>` : ""}won ${num(b.wins)} of ${num(b.matches)} ${b.group === "pro" ? "pro" : "Eternus"} games</small></span></summary><div>${whole(b, env)}</div></details>${copy(b)}</li>`;
    return list?.length ? block("Builds to copy", `<ol class="case-copies">${list.slice().sort((a, b) => (a.group === "pro") - (b.group === "pro") || b.wins / b.matches - a.wins / a.matches).map(row).join("")}</ol>`) : builds(name, list, env, "Builds to copy");

}
