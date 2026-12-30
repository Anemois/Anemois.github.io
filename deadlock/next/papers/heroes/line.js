// What is written at the line-up wall: the placard each hero holds, the tier signs, the win-rate
// scale beside the height lines, the ranks to pick from, and the small outline of the whole line
// along the ledge. Data in, HTML out.

import { esc, pct, num } from "../file/parts.js";
import { RANKS, lineAddress } from "../../data/heroline.js";
import { heroAddress } from "../../data/herofile.js";


// everything over the wall, to be filled in and lined up by heroline.js; `scale`: the win rates
// written beside the height lines
export const wallMarkup = (scale) =>
    `<header class="lu-head"><div class="lu-title"><h2 tabindex="-1">The line-up</h2><p class="lu-count"></p></div>` +
    `<nav class="lu-ranks" aria-label="Rank"></nav>` +
    `<form class="lu-find" role="search"><label><span>Name</span><input type="search" autocomplete="off" spellcheck="false" enterkeyhint="go" placeholder="Call a hero"></label><p role="status" aria-live="polite"></p></form></header>` +
    `<div class="lu-scale" aria-hidden="true">${scale.map((p) => `<span${p === 0.5 ? ` class="even"` : ""}>${Math.round(p * 100)}%</span>`).join("")}</div>` +
    `<div class="lu-signs" aria-hidden="true"></div>` +
    `<div class="lu-scroll" tabindex="-1"><ol class="lu-line" aria-label="Heroes, best win rate first"></ol></div>` +
    `<p class="lu-none" role="status" hidden></p>` +
    `<button class="lu-step back" type="button" aria-label="Move along the line to stronger heroes">‹</button><button class="lu-step on" type="button" aria-label="Move along the line to weaker heroes">›</button>` +
    `<nav class="lu-outline" aria-label="Jump to a tier"></nav>` +
    `<button class="lu-list" type="button"><b>Full list</b><small>all the numbers</small></button>`;


// one hero: the picture (which stays hidden until it loads) and the placard. `--n` is the length
// of the longest line of the name, so long names are typed smaller.
export function suspect(r, rank) {

    return `<a href="${esc(heroAddress(r.slug, { rank }))}" data-hero="${r.hero_id}" aria-label="${esc(`${r.name}, ${pct(r.win_rate)} win rate, tier ${r.tier}`)}">` +
        (r.picture ? `<img src="${esc(r.picture)}" alt="" decoding="async" draggable="false">` : "") +
        `<span class="placard" style="--n:${Math.max(8, r.name.length)}"><b>${esc(r.name)}</b><span class="rate">${pct(r.win_rate)}</span></span></a>`;

}


export const rankTabs = (rank) => RANKS.map((r) => `<a href="${lineAddress({ rank: r.key })}" data-rank="${r.key}"${r.key === rank ? ` aria-current="true"` : ""}>${esc(r.label)}</a>`).join("");


// for "Who wins ..."
const WORDS = { all: "across all ranks", low: "from Initiate to Ritualist", mid: "from Emissary to Phantom", high: "in Ascendant", eternus: "in Eternus" };
export const rankWords = (rank) => WORDS[rank] || WORDS.all;


export const countLine = (line) => `${line.rows.length} heroes · ${num(line.matches)} ranked matches · last ${line.days} days`;


// the tiers in the line, each with its heroes
export function tiersOf(rows) {

    const out = [];
    for(const r of rows) {

        if(out.at(-1)?.tier !== r.tier)
            out.push({ tier: r.tier, rows: [] });
        out.at(-1).rows.push(r);

    }
    return out;

}


export const tierSign = (t) => `<b>${esc(t.tier)}</b><small>${t.rows.length} hero${t.rows.length === 1 ? "" : "es"}</small>`;


// the whole line in outline: a bar per hero as tall as they stand, one button per tier
export function outline(rows, height) {

    return tiersOf(rows).map((t) => `<button type="button" data-tier="${esc(t.tier)}" style="flex-grow:${t.rows.length}" aria-label="Tier ${esc(t.tier)}, ${t.rows.length} hero${t.rows.length === 1 ? "" : "es"}">` +
        `<span class="bars">${t.rows.map((r) => `<i data-id="${r.hero_id}" style="height:${(height(r.win_rate) * 100).toFixed(0)}%"></i>`).join("")}</span><b>${esc(t.tier)}</b></button>`).join("");

}


// the whole line at a glance: a bar for every hero, up from 50% or down from it, one button per tier. 6 points fill a half
export function balance(rows) {

    const bar = (r) => {

        const by = Math.max(-1, Math.min(1, (r.win_rate - 0.5) / 0.06));
        return `<i data-id="${r.hero_id}" class="${by < 0 ? "loses" : "wins"}" style="height:${Math.max(3, Math.abs(by) * 50).toFixed(1)}%"></i>`;

    };
    return tiersOf(rows).map((t) => `<button type="button" data-tier="${esc(t.tier)}" style="flex-grow:${t.rows.length}" aria-label="Tier ${esc(t.tier)}, ${t.rows.length} hero${t.rows.length === 1 ? "" : "es"}">` +
        `<span>${t.rows.map(bar).join("")}</span><b>${esc(t.tier)}</b></button>`).join("");

}


// what the search says under the name field
export function foundLine(found, text) {

    if(!text)
        return "";
    if(!found.length)
        return `Nobody in the line answers to “${text}”.`;
    const r = found[0];
    return found.length === 1 ? `${r.name}: ${pct(r.win_rate)}, tier ${r.tier}. Enter pulls their file.` : `${found.length} heroes: ${found.slice(0, 3).map((x) => x.name).join(", ")}${found.length > 3 ? "…" : ""}`;

}
