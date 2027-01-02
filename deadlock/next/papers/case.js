// What every open file of the Godot room is written with, in the new look (PLAN.md, "Look"; css/case.css): its head, tabs and
// filters, the one large number, things compared on one scale, figures, and games in a row. Data in, HTML out.

import { esc } from "./folders.js";

// the items for an older sheet, which prints the address it is given: as the shop draws them, not as white marks
export const inShop = (I) => (id) => {

    const it = I(id), art = globalThis.location ? new URL(`./web/items/${it.slug}.webp`, location.href).href : it.icon;
    return { ...it, art, icon: art };

};

export const share = (v) => Math.max(0, Math.min(100, v ?? 0));

// Win rates on a scale with even in its middle, `reach` to either side of it (0.1: from 40 to 60%). Its bars grow from the
// middle, as a bar from the left edge would say that the scale starts at nothing
export const onRates = (rate, reach = 0.1) => share((rate - 0.5) / reach * 50 + 50);
export const evenly = (reach = 0.1) => ({ mark: "Even 50%", ends: [-1, 1].map((side) => `${Math.round(50 + side * reach * 100)}%`) });

// one bar on a scale from 0 to 100: from its start, or from the middle (`even`). What lies under the middle there is the weaker ink
export const track = (v, even = false, pale = false) => {

    const at = share(v), from = even ? Math.min(at, 50) : 0;
    return `<i class="track${pale || (even && at < 50) ? " low" : ""}" style="--a:${from.toFixed(1)}%;--v:${(even ? Math.abs(at - 50) : at).toFixed(1)}%"></i>`;

};
// what the middle of a scale is, in red over it, and where its ends are; `heads`: what the numbers beside it are
export const over = (mark, ends = null, heads = []) => (mark ? `<p class="case-mark">${ends ? `<small>${esc(ends[0])}</small>` : ""}<span>${esc(mark)}</span>${ends ? `<small>${esc(ends[1])}</small>` : ""}${heads.map((h) => `<b class="col">${esc(h)}</b>`).join("")}</p>` : "");

// Both pages of a file (pages.js lays them out). `kind`: whose it is, for its own styles; `left`: who it is about and the answer, `right`: the
// sheet that is open; `own`: the left page is this sheet's. Of another's, one page alone keeps only the head
export const whole = (kind, left, right = "", own = true) => `<div class="case ${kind} left${own ? " own" : ""}">${left}</div><div class="case ${kind}">${right}</div>`;

// `rank`: {name, tier (1 to 11, 0 for none)}, {} while it isn't known; `line`: a small line of HTML under the name
export const head = ({ name, rank = null, line = "" }) => `<header class="case-head">${rank && rank.tier !== 0 ? `<i class="case-badge"${rank.tier ? ` style="--tier:${rank.tier - 1}"` : ""} aria-hidden="true"></i>` : ""}<div><h2 tabindex="-1">${esc(name)}</h2>` +
    `<p>${[rank?.name && `<b>${esc(rank.name)}</b>`, line].filter(Boolean).join(" · ")}</p></div></header>`;

// The head and the answer on one line, a hero's bust standing at its end: `art`, their picture
export const top = (html, art) => `<div class="case-top">${html}${art ? `<img class="case-bust" src="${esc(art)}" alt="" width="280" height="380">` : ""}</div>`;

// `list`: [{k, label, href}], `on`: the open one's k
export const tabs = (list, on) => `<nav class="index-tabs" aria-label="Sheets in the file">${list.map((t) => `<a href="${t.href}" data-turn="${t.k}"${t.k === on ? ` aria-current="page"` : ""}>${esc(t.label)}</a>`).join("")}</nav>`;

// one choice: {label (read out only), options: [{href, label, on}]}; and a row of them
export const choose = (f) => `<select data-filter aria-label="${esc(f.label)}">${f.options.map((o) => `<option value="${o.href}"${o.on ? " selected" : ""}>${esc(o.label)}</option>`).join("")}</select>`;
export const filters = (list) => `<div class="filters">${list.map(choose).join("")}</div>`;

// The answer to a question: the number, a word for it, and what it is held against. `art`: the hero's picture, where the window has no space
// for the left page; `rate`: a win rate, drawn under them with even marked
export const lead = ({ value, word, note, art = "", rate = null }) => `<div class="case-lead${rate == null ? "" : " rate"}"><b class="case-big">${value}</b><p><strong>${esc(word)}</strong><span>${esc(note)}</span></p>` +
    (art ? `<img class="case-art" src="${esc(art)}" alt="" width="280" height="380">` : "") + (rate == null ? "" : `<div class="case-even">${over(evenly().mark, evenly().ends)}${track(onRates(rate), true)}</div>`) + `</div>`;

// a hero's small picture, or its place left empty where there is none
const NONE = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
export const face = (src, size) => `<img src="${esc(src || NONE)}" alt="" width="${size}" height="${size}" onerror="this.src='${NONE}'">`;

// an item as the shop draws it (deadlock/web/items/, dev/deadlock/boardart.py), or the game's small white mark on ink where it is
// newer than those. `it`: {name, slug, icon}
export const goods = (it, size) => `<img class="goods" src="./web/items/${esc(it.slug || "")}.webp" alt="" width="${size}" height="${size}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${esc(it.icon || NONE).replace(/'/g, "%27")}'">`;

// items side by side, in the order they are bought: [{it, href, note (a small line under the name), sold}]
export const shelf = (list) => `<ul class="case-goods">${list.map(({ it, href, note = "", sold = false }) => `<li${sold ? ` class="sold"` : ""}><a href="${href}">${goods(it, 128)}<span>${esc(it.name)}</span>${note ? `<small>${esc(note)}</small>` : ""}</a></li>`).join("")}</ul>`;

// Rows on one scale from 0 to 100, its middle marked in red and named by `mark` (none: amounts, with nothing to hold them against).
// `rows`: [{name, sub, v (null: none, undefined: not known yet), says (written in place of v), face, href, more (HTML folded away
// under it), key (keeps it open when the sheet is typed anew), pale (of the losing team), on (the one chosen), usual (a typical player's, beside says)}]; `even`: the
// bars grow from the middle; `cls`: "close" for lower rows, "long" where names need a line of their own on a phone; `heads`: over the numbers
export const scale = (rows, mark, { even = false, ends = null, cls = "", heads = [] } = {}) => `<div class="case-scale${mark ? "" : " plain-bars"}${rows.some((r) => r.more) ? " folds" : ""}${cls ? ` ${cls}` : ""}">${over(mark, ends, heads)}<ol>${rows.map((r) => {

    const who = (r.face !== undefined ? face(r.face, 44) : "") + `<span><b>${esc(r.name)}</b><small>${esc(r.sub)}</small></span>`;
    const row = `${r.href && !r.more ? `<a class="who" href="${r.href}">${who}</a>` : `<span class="who">${who}</span>`}${track(r.v, even, r.pale)}<strong>${r.v === undefined ? "…" : r.v === null ? "–" : r.says ?? Math.round(r.v)}</strong>${r.usual == null ? "" : `<em>${r.usual}</em>`}`;
    return `<li${r.on ? ` class="on"` : ""}>${r.more ? `<details data-build="${esc(r.key)}"><summary class="row">${row}</summary><div>${r.more}</div></details>` : `<div class="row">${row}</div>`}</li>`;

}).join("")}</ol></div>`;

// amounts side by side in their own order (time, places): [{n (the height), says, label, sub, on (what the heading speaks of)}]
export const columns = (list) => {

    const max = Math.max(...list.map((x) => x.n), 1);
    return `<ol class="case-cols">${list.map((x) => `<li${x.on ? ` class="on"` : ""} style="--v:${(x.n / max).toFixed(3)}"><b>${esc(x.says ?? x.n)}</b><i></i><span>${esc(x.label)}</span>${x.sub ? `<small>${esc(x.sub)}</small>` : ""}</li>`).join("")}</ol>`;

};

// the second level: [value, name, a line of detail]; `three` side by side instead of four
export const figures = (list, three = false) => `<dl class="case-figs${three ? " three" : ""}">${list.map(([value, name, by]) => `<div><dt>${esc(name)}</dt><dd>${value}</dd><dd class="by">${esc(by)}</dd></div>`).join("")}</dl>`;

// one bar a game, oldest first, on the same scale: [{v, won, title}]; `days`: what stands under the first and the last
export const bars = (list, says, days) => `<div class="case-bars" role="img" aria-label="${esc(says)}">${list.map((g) => `<i class="${g.won ? "w" : "l"}" style="--v:${share(g.v)}%" title="${esc(g.title)}"></i>`).join("")}</div>` +
    `<p class="case-days">${days.map((d) => `<span>${esc(d)}</span>`).join("")}</p>`;

// every game up or down from the typical player's 50, oldest first: [{v, won, title}]
export const ups = (list, says) => {

    const high = Math.max(20, ...list.map((g) => g.v - 50)), all = high + Math.max(10, ...list.map((g) => 50 - g.v)), part = (x) => `${(x / all * 100).toFixed(1)}%`;
    return `<div class="case-ups" role="img" aria-label="${esc(says)}" style="--even:${part(high)}">${list.map((g) => `<i class="${g.won ? "w" : "l"}" style="--up:${part(high - Math.max(0, g.v - 50))};--v:${part(Math.abs(g.v - 50))}" title="${esc(g.title)}"></i>`).join("")}</div>`;

};

// the rest of a long list or a longer story, folded under `label`
export const more = (key, label, html) => `<details class="case-more" data-build="${esc(key)}"><summary>${esc(label)}</summary>${html}</details>`;
