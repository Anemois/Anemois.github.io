// What every open file of the Godot room is written with, in the new look (PLAN.md, "Look"; css/case.css): its head, tabs and
// filters, the one large number, things compared on one scale, figures, and games in a row. Data in, HTML out.

import { esc } from "./folders.js";

// the items for a sheet shared with today's page, which prints the address it is given: as the shop draws them, not as white marks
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
const track = (v, even = false, pale = false) => {

    const at = share(v), from = even ? Math.min(at, 50) : 0;
    return `<i class="track${pale || (even && at < 50) ? " low" : ""}" style="--a:${from.toFixed(1)}%;--v:${(even ? Math.abs(at - 50) : at).toFixed(1)}%"></i>`;

};
// what the middle of a scale is, in red over it, and where its ends are
export const over = (mark, ends = null) => (mark ? `<p class="case-mark">${ends ? `<small>${esc(ends[0])}</small>` : ""}<span>${esc(mark)}</span>${ends ? `<small>${esc(ends[1])}</small>` : ""}</p>` : "");

// `kind`: whose file it is, for its own styles
export const whole = (kind, html) => `<div class="case ${kind}">${html}</div>`;

// `rank`: {name, tier (1 to 11, 0 for none)}; `line`: a small line of HTML under the name
export const head = ({ name, rank = null, line = "" }) => `<header class="case-head"><div><h2 tabindex="-1">${esc(name)}</h2>${line ? `<p>${line}</p>` : ""}</div>` +
    (rank ? `<p class="case-rank">${esc(rank.name)}${rank.tier ? `<i style="--tier:${rank.tier - 1}" aria-hidden="true"></i>` : ""}</p>` : "") + `</header>`;

// `list`: [{k, label, href}], `on`: the open one's k
export const tabs = (list, on) => `<nav class="index-tabs" aria-label="Sheets in the file">${list.map((t) => `<a href="${t.href}" data-turn="${t.k}"${t.k === on ? ` aria-current="page"` : ""}>${esc(t.label)}</a>`).join("")}</nav>`;

// `list`: [{label (read out only), options: [{href, label, on}]}]
export const filters = (list) => `<div class="filters">${list.map((f) => `<select data-filter aria-label="${esc(f.label)}">${f.options.map((o) => `<option value="${o.href}"${o.on ? " selected" : ""}>${esc(o.label)}</option>`).join("")}</select>`).join("")}</div>`;

// The answer to the file's question: the number, a word for it, and what it is held against. `art`: the hero's picture, or
// HTML, where the window has no space for the cover; `rate`: a win rate, drawn under the words with even marked
export const lead = ({ value, word, note, art = "", rate = null }) => `<div class="case-lead${rate == null ? "" : " rate"}"><b class="case-big">${value}</b><p><strong>${esc(word)}</strong><span>${esc(note)}</span>` +
    (rate == null ? "" : over(evenly().mark, evenly().ends).replace(/<(\/?)p/g, "<$1span") + track(onRates(rate), true)) + `</p>` +
    (art.startsWith("<") ? art : art ? `<img class="case-art" src="${esc(art)}" alt="" width="280" height="380">` : "") + `</div>`;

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
// under it), key (keeps it open when the sheet is typed anew), pale (of the losing team), on (the one chosen)}]; `even`: the bars grow from the middle; `cls`: "close" for
// lower rows, "long" where names need a line of their own on a phone
export const scale = (rows, mark, { even = false, ends = null, cls = "" } = {}) => `<div class="case-scale${mark ? "" : " plain-bars"}${rows.some((r) => r.more) ? " folds" : ""}${cls ? ` ${cls}` : ""}">${over(mark, ends)}<ol>${rows.map((r) => {

    const who = (r.face !== undefined ? face(r.face, 44) : "") + `<span><b>${esc(r.name)}</b><small>${esc(r.sub)}</small></span>`;
    const row = `${r.href && !r.more ? `<a class="who" href="${r.href}">${who}</a>` : `<span class="who">${who}</span>`}${track(r.v, even, r.pale)}<strong>${r.v === undefined ? "…" : r.v === null ? "–" : r.says ?? Math.round(r.v)}</strong>`;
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
