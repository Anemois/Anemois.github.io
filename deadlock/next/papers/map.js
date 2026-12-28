// The map as a flat drawing, for the page without the room: the walked ground, the structures (the
// fallen ones crossed out), the Mid Boss and the heroes on it. Data in, SVG out.

import { MAP } from "../data/mapdata.js";
import { groundPaths } from "../data/ground.js";
import { esc } from "./folders.js";

const W = 1000, H = Math.round(W * MAP.aspect);
const at = (o) => `${(o.x * W).toFixed(1)} ${(o.y * W).toFixed(1)}`;
const initials = (name) => name.split(/[\s&-]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
let ground = null;


// `pieces`: [{team, hero, x, y, dead, respawn, marked}]; `fallen`: ["team:id"]; `H`: hero id -> {name}
export function mapPaper({ pieces = [], fallen = [], H: hero = null }) {

    ground ??= groundPaths((r, c) => Number(MAP.ground[r]?.[c] || 0), MAP.cols, MAP.rows, W, H);
    const structures = MAP.objectives.map((o) => {

        const down = fallen.includes(`${o.team}:${o.id}`);
        return `<g class="pm-s t${o.team}${down ? " down" : ""}" transform="translate(${at(o)})"><title>${esc(o.name)}${down ? ", fallen" : ""}</title><rect x="-9" y="-9" width="18" height="18"/>${down ? `<path d="M-13-13L13 13M13-13L-13 13"/>` : ""}</g>`;

    }).join("");
    const people = pieces.filter((p) => p.x != null).map((p) => {

        const name = hero?.(p.hero)?.name || "Hero";
        return `<g class="pm-p t${p.team}${p.dead ? " dead" : ""}${p.marked ? " marked" : ""}" transform="translate(${at(p)})"><title>${esc(name)}${p.dead ? `, back in ${p.respawn} s` : ""}</title><circle r="24"/><text dy="8">${esc(initials(name))}</text></g>`;

    }).join("");
    return `<svg class="pl-map" viewBox="0 0 ${W} ${H}" role="img" aria-label="The map, ${pieces.length} heroes on it">${ground}` +
        `<circle class="pm-boss" cx="${MAP.boss.x * W}" cy="${MAP.boss.y * W}" r="16"><title>Mid Boss</title></circle>${structures}${people}</svg>` +
        `<p class="pm-key">White: Hidden King. Black: Archmother.</p>`;

}
