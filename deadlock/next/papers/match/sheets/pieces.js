// What the match's sheets behind the first one share: who is who, a time that leads to the map table, stretches of the game to choose from.

import { esc, mmss } from "../../file/parts.js";
import { TEAMS } from "../../matches/screen.js";
import { boardLink } from "../words.js";

export { TEAMS };

// the players by slot: {name (their own, else the hero's), hero, account, k, d, a, lost (of the losing team)}, and the one with an account id
export function people(F, H) {

    const by = new Map(F.teams.flatMap((t) => t.players).map((p) => {

        const h = H(p.hero);
        return [p.slot, { ...p, name: p.name || h.name, named: !!p.name, h, lost: F.won != null && p.team !== F.won }];

    }));
    return { of: (slot) => by.get(slot), picked: (account) => (account ? [...by.values()].find((p) => p.account === account) : null), all: [...by.values()] };

}

// the hero after a name that isn't the hero's own, then more words
export const beside = (p, more = "") => [p.named ? p.h.name : "", more].filter(Boolean).join(", ");

// a time as a link to that moment on the map table, a few seconds before it with those heroes marked; plain where nobody's place is known. `to`:
// the address alone, or null
export function clock(F) {

    const to = boardLink(F), href = to && ((t, c, slots = []) => to(t, c, slots.filter((x) => x != null)));
    return Object.assign((t, c, slots = [], before = 5) => (href ? `<a class="ms-at" href="${esc(href(t - before, c, slots))}" title="${mmss(t)} on the map">${mmss(t)}</a>` : mmss(t)), { to: href });

}

// stretches of the game, each an address of its own: [{k, label, n}]
export const stretches = (list, on, linkOf) => `<nav class="ms-stretch" aria-label="Stretch of the game">${list.map((x) =>
    `<a href="${esc(linkOf(x.k))}" data-turn="${x.k}"${x.k === on ? ` aria-current="page"` : ""}>${esc(x.label)}${x.n != null ? ` <small>${x.n}</small>` : ""}</a>`).join("")}</nav>`;

// whose ink is whose, over a list of both teams
export const inks = (F) => (F.won == null ? "" : `<p class="ms-inks"><b>${TEAMS[F.won]}</b><span>${TEAMS[1 - F.won]}</span></p>`);

// how many stood in a fight, the side it is told from first
export const numbers = (f, t) => `${f.size[t]} hero${f.size[t] === 1 ? "" : "es"} against ${f.size[1 - t]}`;

export const median = (list) => {

    const s = list.filter((x) => x != null).sort((a, b) => a - b), m = s.length >> 1;
    return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : null;

};

// minutes under a graph
export function minutes(end) {

    const every = end > 2700 ? 600 : 300;
    return `<p class="ms-min${every === 300 && end > 1500 ? " many" : ""}">${Array.from({ length: Math.floor(end / every) }, (_, i) => (i + 1) * every).filter((t) => t < end - 60).map((t) => `<span style="left:${(t / end * 100).toFixed(2)}%">${mmss(t)}</span>`).join("")}</p>`;

}
