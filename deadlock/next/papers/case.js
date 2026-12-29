// What every open file of the Godot room is written with, in the new look (PLAN.md, "Look"; css/case.css): its head, tabs and
// filters, the one large number, things compared on one scale, figures, and games in a row. Data in, HTML out.

import { esc } from "./folders.js";

const share = (v) => Math.max(0, Math.min(100, v ?? 0)).toFixed(1);

// `kind`: whose file it is, for its own styles
export const whole = (kind, html) => `<div class="case ${kind}">${html}</div>`;

// `rank`: {name, tier (1 to 11, 0 for none)}; `line`: a small line of HTML under the name
export const head = ({ name, rank = null, line = "" }) => `<header class="case-head"><div><h2 tabindex="-1">${esc(name)}</h2>${line ? `<p>${line}</p>` : ""}</div>` +
    (rank ? `<p class="case-rank">${esc(rank.name)}${rank.tier ? `<i style="--tier:${rank.tier - 1}" aria-hidden="true"></i>` : ""}</p>` : "") + `</header>`;

// `list`: [{k, label, href}], `on`: the open one's k
export const tabs = (list, on) => `<nav class="index-tabs" aria-label="Sheets in the file">${list.map((t) => `<a href="${t.href}" data-turn="${t.k}"${t.k === on ? ` aria-current="page"` : ""}>${esc(t.label)}</a>`).join("")}</nav>`;

// `list`: [{label (read out only), options: [{href, label, on}]}]
export const filters = (list) => `<div class="filters">${list.map((f) => `<select data-filter aria-label="${esc(f.label)}">${f.options.map((o) => `<option value="${o.href}"${o.on ? " selected" : ""}>${esc(o.label)}</option>`).join("")}</select>`).join("")}</div>`;

// The answer to the file's question: the number, a word for it, and what it is held against. `art`: the hero, where the
// window has no space for the cover
export const lead = ({ value, word, note, art = "" }) => `<div class="case-lead"><b class="case-big">${value}</b><p><strong>${esc(word)}</strong><span>${esc(note)}</span></p>` +
    (art ? `<img class="case-art" src="${esc(art)}" alt="" width="280" height="380">` : "") + `</div>`;

// a hero's small picture, or its place left empty where there is none
const NONE = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
export const face = (src, size) => `<img src="${esc(src || NONE)}" alt="" width="${size}" height="${size}" onerror="this.src='${NONE}'">`;

// Rows on one scale from 0 to 100, its middle marked in red and named by `mark`. `rows`: [{name, sub, v (null: none, undefined: not
// known yet), face, href}]
export const scale = (rows, mark) => `<div class="case-scale"><p class="case-mark"><span>${esc(mark)}</span></p><ol>${rows.map((r) => {

    const who = (r.face !== undefined ? face(r.face, 44) : "") + `<span><b>${esc(r.name)}</b><small>${esc(r.sub)}</small></span>`;
    return `<li>${r.href ? `<a class="who" href="${r.href}">${who}</a>` : `<span class="who">${who}</span>`}<i class="track" style="--v:${share(r.v)}%"></i><strong>${r.v === undefined ? "…" : r.v === null ? "–" : Math.round(r.v)}</strong></li>`;

}).join("")}</ol></div>`;

// the second level: [value, name, a line of detail]
export const figures = (list) => `<dl class="case-figs">${list.map(([value, name, by]) => `<div><dt>${esc(name)}</dt><dd>${value}</dd><dd class="by">${esc(by)}</dd></div>`).join("")}</dl>`;

// one bar a game, oldest first, on the same scale: [{v, won, title}]; `days`: what stands under the first and the last
export const bars = (list, says, days) => `<div class="case-bars" role="img" aria-label="${esc(says)}">${list.map((g) => `<i class="${g.won ? "w" : "l"}" style="--v:${share(g.v)}%" title="${esc(g.title)}"></i>`).join("")}</div>` +
    `<p class="case-days">${days.map((d) => `<span>${esc(d)}</span>`).join("")}</p>`;
