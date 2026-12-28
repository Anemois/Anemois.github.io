// The whole typed file of a hero: the head, the index tabs, the rank and the sheet; and the slips
// that stand in its place while the numbers load, when they don't come, and for a name nobody has.

import { esc, num } from "../file/parts.js";
import { RANKS } from "../../data/heroline.js";
import { heroAddress, HERO_SHEETS } from "../../data/herofile.js";
import { heroCard } from "./card.js";
import { playSheet } from "./play.js";
import { againstSheet, timeSheet } from "./against.js";

const head = (no, name, under = "") => `<header class="sheet-head"><p class="case-no">${no}</p><h2 tabindex="-1">${esc(name)}</h2>${under}</header>`;


// `tab`: the sheet open; `A`: heroAgainst's answer; `live.changes`: the patch lines naming the hero
export function heroPaper(F, { H, I, live, A, tab = "play" }) {

    const { hero, rank, me } = F;
    const label = RANKS.find((r) => r.key === rank).label;
    const sheet = tab === "against" ? againstSheet(F, A, { H, I }) : tab === "time" ? timeSheet(F, A, live.changes) : playSheet(F, { I, live });
    return head(`Hero file No. ${F.id}`, hero.name, `<p class="rankline">${me ? `<span class="stamp">Tier ${esc(me.tier)}</span>` : ""}<span>${esc(label)}</span></p>`) + heroCard(F) +
        `<nav class="index-tabs three" aria-label="Sheets in the file">${HERO_SHEETS.map((t) => `<a href="${heroAddress(hero.slug, { rank, tab: t.k })}" data-turn="${t.k}"${t.k === tab ? ` aria-current="page"` : ""}>${esc(t.label)}</a>`).join("")}</nav>` +
        `<div class="filters"><label><span>Rank</span><select data-filter aria-label="Rank">${RANKS.map((r) => `<option value="${heroAddress(hero.slug, { rank: r.key, tab })}"${r.key === rank ? " selected" : ""}>${esc(r.label)}</option>`).join("")}</select></label>` +
        `${me ? `<span class="count"><b>${num(me.matches)}</b> games</span>` : ""}</div>` +
        `<div class="page" data-sheet="${tab}">${sheet}</div>`;

}


export const heroWaiting = (name) => head("Hero file", name) + `<p class="nothing" role="status">Pulling the file…</p>`;


// `gone`: the hero numbers didn't come at all; otherwise nobody has this name
export function heroMissing(name, gone) {

    return head("Hero file", name) + (gone
        ? `<p class="stamp big">File missing</p><p class="nothing" role="status">No hero numbers came in, so this file is empty. Reload the page to ask again.</p>`
        : `<p class="stamp big">No file</p><p class="nothing" role="status">Nobody in the line answers to &ldquo;${esc(name)}&rdquo;. <a href="#/heroes">See everyone in the line-up</a></p>`);

}
