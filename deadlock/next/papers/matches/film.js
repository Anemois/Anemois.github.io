// What the match projector of godot.html throws on the wall (reels.js): the newest matches one under the other, the winners first and
// largest. Data in, HTML out.

import { esc, rankName } from "../folders.js";
import { matchAddress } from "../../data/matchaddress.js";
import { FEEDS, reelAddress } from "../../data/reels.js";
import { TEAMS, ago } from "./screen.js";

// to the minute as long as that tells one from the next
function since(t) {

    const m = Math.round((Date.now() / 1000 - t) / 60);
    return m < 60 || m >= 360 ? ago(t) : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""} ago`;

}

const long = (s) => `${Math.round(s / 60)} min`;


// one hero; under them who played them, if it is someone known. The picture comes once the match is in view (`data-src`); a hero newer
// than our small pictures has the game's own
const known = (p) => p?.player || (p?.pro ? "Eternus 6" : "");
const player = (p, i, all) => `<span><img alt="" width="136" height="185" data-src="./web/heroes/${esc(p.slug || "")}.webp" data-else="${esc(p.card || p.icon)}"><b class="${p.player ? "" : "rank"}${known(all[i - 1]) || known(all[i + 1]) ? "" : " wide"}">${esc(known(p))}</b></span>`;


// `r`: a match as data/reels.js gives it; `from`: the shelf it is on, which Back returns to
export function frame(r, from) {

    const w = r.won ?? 0, kills = r.sides.map((s) => s.reduce((n, p) => n + (p.k || 0), 0));
    const names = (i) => r.sides[i].map((p) => p.name + (p.player ? ` (${p.player})` : "")).join(", ");
    const what = r.won == null ? `Match ${r.id}` : `${TEAMS[w]} won`, rank = r.avg ? rankName(r.avg) : "";
    return `<li data-id="${r.id}"><a class="rl-match" href="${esc(matchAddress(r.id, from))}" draggable="false" aria-label="${esc(`${what}, ${kills[w]} to ${kills[1 - w]} kills, ${ago(r.t)}, ${long(r.d)} long${rank ? `, ${rank}` : ""}. ${names(w)} against ${names(1 - w)}`)}">` +
        `<span class="rl-side won">${r.sides[w].map(player).join("")}</span>` +
        `<span class="rl-what"><strong>${kills[w]}<i>:</i><em>${kills[1 - w]}</em><small>kills</small></strong><b>${esc(what)}</b><small>${esc(since(r.t))}</small><small>${long(r.d)} long${rank ? `, ${esc(rank)}` : ""}</small></span>` +
        `<span class="rl-side lost">${r.sides[1 - w].map(player).join("")}</span></a></li>`;

}


const SHORT = { pro: "Pro games", top: "Eternus, live" }, TITLE = { pro: "the latest pro games", top: "the latest Eternus games" };

export const filmTitle = (state) => `Who won <em>${TITLE[state.feed]}</em>`;
export const feedTabs = (state) => FEEDS.map((f) => `<a href="${esc(reelAddress({ feed: f.key, hero: state.hero }))}" data-feed="${f.key}"${f.key === state.feed ? ` aria-current="true"` : ""}>${SHORT[f.key]}</a>`).join("");
export const heroChoice = (state, heroes) => `<option value="">Any hero</option>` + heroes.map((h) => `<option value="${esc(h.slug)}"${h.slug === state.hero ? " selected" : ""}>${esc(h.name)}</option>`).join("");

// under the last one
export const filmEnd = (n, state, name) => `${n} ${state.feed === "pro" ? `game${n === 1 ? "" : "s"} with an Eternus 6 or Night Shift player` : `ranked game${n === 1 ? "" : "s"} of the last hours with an Eternus player`}${name ? `, all with ${name}` : ""}`;
