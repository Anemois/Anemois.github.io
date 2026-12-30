// The typewriter's papers: the patch typed on the sheet in the machine, and the pile of older patches
// beside it. Data in (data/patches.js), HTML out; no 3D. Every line is its own element, so the
// typing can bring them in one after another.

import { esc } from "./file/parts.js";
import { patchAddress, lineName } from "../data/patches.js";

// the same date as the flat site: "Dec 28"
export const patchDay = (t) => new Date(t * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric" });


// one line: a heading (no dash in front) or a change, with the hero or item it starts with as a link
function line(text, names) {

    const change = /^- /.test(text);
    const plain = text.replace(/^- /, "");
    const hit = names && lineName(plain, names);
    const body = hit ? esc(plain.slice(0, hit.at)) + `<a href="${hit.address}">${esc(hit.name)}</a>` + esc(plain.slice(hit.at + hit.name.length)) : esc(plain);
    const title = !change && (/^\[.*\]$/.test(plain) || plain.length <= 32);
    return `<li class="${change ? "tw-change" : "tw-head"}"${title ? " data-title" : ""}>${body}</li>`;

}


// The sheet for patch `p` (from patchPile); `names` from patchNames, or null before the snapshot.
export function sheetPaper(p, names) {

    return `<header class="tw-top"><p class="tw-kind">Patch notes</p><h3>${esc(p.title)}</h3>` +
        `<p class="tw-date">${esc(patchDay(p.t))} · ${p.lines.length} lines</p></header>` +
        (p.lines.length ? `<ol class="tw-lines">${p.lines.map((l) => line(l, names)).join("")}</ol>` : `<p class="nothing">This patch has no notes.</p>`) +
        (p.link ? `<p class="tw-src"><a href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">Read ${p.cut ? "all of " : ""}it on ${/steam/.test(p.link) ? "Steam" : "the forum"}</a></p>` : "");

}


// The pile beside the machine: one slip per patch, the one in the machine marked.
export function pilePaper(pile, open) {

    return `<h3 class="tw-pile-title">Older patches</h3><ol class="tw-slips">` + pile.map((p, i) =>
        `<li><a href="${patchAddress({ p: i })}"${i === open ? ` aria-current="page"` : ""}><b>${esc(p.title)}</b><span>${esc(patchDay(p.t))}</span></a></li>`).join("") + `</ol>`;

}
