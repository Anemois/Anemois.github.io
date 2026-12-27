// What is written at the line-up wall: the placard each hero holds, the tier signs, the win-rate
// scale beside the height lines, the ranks to pick from, and the small outline of the whole line
// along the ledge. Data in, HTML out.

import { esc, pct, num } from "../file/parts.js";
import { RANKS, lineAddress } from "../../data/heroline.js";

// today's hero page, at the same rank, until the hero's own file comes to the desk
export const heroPage = (r, rank) => `../index.html#/hero/${encodeURIComponent(r.slug)}${rank === "all" ? "" : `?rank=${rank}`}`;


// one hero: the picture (which stays hidden until it loads) and the placard. `--n` is the length
// of the longest line of the name, so long names are typed smaller.
export function suspect(r, rank) {

    return `<a href="${esc(heroPage(r, rank))}" data-hero="${r.hero_id}" aria-label="${esc(`${r.name}, ${pct(r.win_rate)} win rate, tier ${r.tier}`)}">` +
        (r.picture ? `<img src="${esc(r.picture)}" alt="" decoding="async" draggable="false">` : "") +
        `<span class="placard" style="--n:${Math.max(8, r.name.length)}"><b>${esc(r.name)}</b><span class="rate">${pct(r.win_rate)}</span></span></a>`;

}


export const rankTabs = (rank) => RANKS.map((r) => `<a href="${lineAddress({ rank: r.key })}" data-rank="${r.key}"${r.key === rank ? ` aria-current="true"` : ""}>${esc(r.label)}</a>`).join("");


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


// what the search says under the name field
export function foundLine(found, text) {

    if(!text)
        return "";
    if(!found.length)
        return `Nobody in the line answers to “${text}”.`;
    const r = found[0];
    return found.length === 1 ? `${r.name}: ${pct(r.win_rate)}, tier ${r.tier}. Enter opens their page.` : `${found.length} heroes: ${found.slice(0, 3).map((x) => x.name).join(", ")}${found.length > 3 ? "…" : ""}`;

}
