// The projector's papers: what the screen shows for the reel pointed at, the label on each reel,
// and the shelves' controls. Data in, HTML out; no 3D.

import { esc, rankName } from "../folders.js";
import { mmss, short } from "../file/parts.js";
import { FEEDS } from "../../data/reels.js";

export const TEAMS = ["Hidden King", "Archmother"];


// the result: "Hidden King won 34 to 29"
export function verdict(F) {

    const { won, teams } = F;
    return won == null ? `Match ${F.id}` : `${TEAMS[won]} won ${teams[won].kills} to ${teams[1 - won].kills}`;

}


export function ago(t) {

    const m = Math.round((Date.now() / 1000 - t) / 60);
    return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`;

}


// one hero on the screen, with the same hover text as today's row
const heroTitle = (p) => p.name + (p.player ? " · " + p.player : "") + ` · ${p.k}/${p.de}/${p.as}`;

function side(r, i) {

    const heroes = r.sides[i].map((p) => `<li class="${p.pro ? "pro" : ""}" title="${esc(heroTitle(p))}">` +
        (p.icon && /^https:\/\//.test(p.icon) ? `<img src="${esc(p.icon)}" alt="" loading="lazy" onerror="this.remove()">` : `<i aria-hidden="true">${esc(p.name.slice(0, 1))}</i>`) +
        `<b>${esc(p.player || p.name)}</b><small>${p.player ? esc(p.name) + " · " : ""}${p.k}/${p.de}/${p.as}</small></li>`).join("");
    return `<section class="pj-team t${i}${r.won === i ? " won" : ""}"><h3>${esc(TEAMS[i])}${r.won === i ? " <em>won</em>" : ""}</h3>` +
        `<p class="pj-souls"><b>${short(r.souls[i])}</b> ${r.hasSouls ? "souls" : "kills"}</p><ol>${heroes}</ol></section>`;

}


// between the teams: the kills, when the souls stand under the teams' names (each number once)
function middle(r) {

    if(!r.hasSouls)
        return `<p class="pj-vs" aria-hidden="true"></p>`;
    const kills = r.sides.map((s) => s.reduce((n, p) => n + (p.k || 0), 0));
    return `<p class="pj-vs" title="Team kills"><b class="${r.won === 0 ? "won" : ""}">${kills[0]}</b><i>kills</i><b class="${r.won === 1 ? "won" : ""}">${kills[1]}</b></p>`;

}


// the screen, lit with one reel
export function screenPaper(r) {

    return `<div class="pj-frame"><header class="pj-head"><span class="pj-id">Match ${r.id}</span>` +
        `<span class="pj-rank">${esc(r.avg ? rankName(r.avg) : "")}</span><span class="pj-len"><b>${mmss(r.d)}</b> long</span><span class="pj-ago">${esc(ago(r.t))}</span></header>` +
        `<div class="pj-teams">${side(r, 0)}${middle(r)}${side(r, 1)}</div>` +
        (r.pros.length ? `<p class="pj-pros">With ${esc(r.pros.join(", "))}</p>` : "") + `</div>`;

}


// the screen with nothing to show: a white square and a line of text
export const blankScreen = (text) => `<div class="pj-frame pj-blank"><p>${esc(text)}</p></div>`;


// a reel's label: when, how long and who won, short enough for a film can
export function reelLabel(r, i) {

    return `<button type="button" class="pj-reel" data-i="${i}" aria-label="Match ${r.id}, ${esc(TEAMS[r.won])} won, ${mmss(r.d)}, ${esc(ago(r.t))}">` +
        `<span class="pj-can" aria-hidden="true"></span><span class="pj-tag"><b>${mmss(r.d)}</b><small>${esc(ago(r.t))}</small>` +
        `<small>${r.pros.length ? esc(r.pros[0]) : esc(r.avg ? rankName(r.avg) : "")}</small></span></button>`;

}


// the two shelves' signs, the hero filter and the empty reel whose label takes a match id
export function rackControls(state, heroes) {

    const shelves = FEEDS.map((f) => `<button type="button" class="pj-shelf${state.feed === f.key ? " on" : ""}" data-feed="${f.key}" aria-pressed="${state.feed === f.key}">${esc(f.label)}</button>`).join("");
    const pick = `<label class="pj-filter"><span>Hero</span><select aria-label="Filter by hero"><option value="">Any hero</option>` +
        heroes.map((h) => `<option value="${esc(h.slug)}"${h.slug === state.hero ? " selected" : ""}>${esc(h.name)}</option>`).join("") + `</select></label>`;
    const id = `<form class="pj-call"><label><span>Empty reel</span><input inputmode="numeric" autocomplete="off" placeholder="match id" aria-label="Call up a match by its id" value="${esc(state.match || "")}"></label><button>Run</button></form>`;
    return `<div class="pj-shelves" role="group" aria-label="Feed">${shelves}</div>${pick}${id}`;

}
