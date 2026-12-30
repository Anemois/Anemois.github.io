// What stands round the map on the map table (table.js): the tools at its edge, both teams beside it, and the choice of a hero. Data in, HTML out.

import { face, TEAMS } from "./mapsheet.js";
import { esc } from "./folders.js";

const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
// name and drawing of each, in the order one needs them
export const TOOLS = {
    move: ["Move", `<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>`],
    arrow: ["Arrow", `<path d="M4 20 19 5M10 5h9v9"/>`],
    pen: ["Draw", `<path d="m4 20 1.4-5L16 4.4a2.5 2.5 0 0 1 3.6 3.6L9 18.6z"/>`],
    pin: ["Pin", `<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="1.6"/>`],
    erase: ["Erase", `<path d="M9 20h11M4.5 14.5 13 5l7 6.2-7.8 8.8H9z"/>`],
};
export const INKS = { red: "Red", t0: "White", silver: "Silver", t1: "Black" };


export const toolbar = () => `<div class="tb-tools" role="toolbar" aria-label="Tools">` +
    Object.entries(TOOLS).map(([k, [name, d]]) => `<button type="button" data-tool="${k}" aria-pressed="false">${icon(d)}<span>${name}</span></button>`).join("") +
    `<button type="button" data-act="undo" disabled>${icon(`<path d="M8 5 3 10l5 5M3.5 10H15a5 5 0 0 1 0 10h-4"/>`)}<span>Undo</span></button></div>` +
    `<div class="tb-inks" role="group" aria-label="Colour of the lines">` + Object.entries(INKS).map(([k, name]) => `<button type="button" class="c-${k}" data-ink="${k}" aria-pressed="false" aria-label="${name}" title="${name}"></button>`).join("") + `</div>` +
    `<div class="tb-clear"><button type="button" data-act="ink" disabled>Clear lines</button><button type="button" data-act="heroes" disabled>Clear heroes</button></div>`;


// a team's six places; their heroes come with the numbers
export const bench = (team) => `<section class="tb-team t${team}" aria-label="${TEAMS[team]}"><h3><i></i>${TEAMS[team]}</h3><div>` +
    Array.from({ length: 6 }, (_, i) => `<button type="button" class="tb-hero" data-i="${team * 6 + i}"></button>`).join("") + `</div></section>`;

export const benchHero = (h) => (h ? `${face(h)}<span>${esc(h.name)}</span>` : "<span></span>");


// every hero by name; `taken`: hero id -> the team that has them; `now`: who has this place
export const heroes = (list, taken, now) => list.map((h) => `<button type="button" data-hero="${h.id}"${h.id === now ? ` aria-current="true"` : ""}>${face(h).replace("<img", `<img loading="lazy"`)}` +
    `<span>${taken.has(h.id) ? `<i class="t${taken.get(h.id)}" title="${TEAMS[taken.get(h.id)]}"></i>` : ""}${esc(h.name)}</span></button>`).join("");
