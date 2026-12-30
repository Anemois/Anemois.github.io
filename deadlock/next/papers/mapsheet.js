// What lies on the map (mapsheet.js lays it there): the structures, the lines drawn, the heroes. Data in, HTML and SVG out. In thousandths
// of the map's width; the streets and lanes themselves are one picture, web/map.svg (dev/deadlock/boardart.py).

import { MAP } from "../data/mapdata.js";
import { esc } from "./folders.js";

export const HIGH = Math.round(MAP.aspect * 1000);
export const TEAMS = ["Hidden King", "Archmother"];

const at = (o) => `left:${(o.x * 100).toFixed(2)}%;top:${((o.y / MAP.aspect) * 100).toFixed(2)}%`;
const KINDS = { Guardian: "guard", Walker: "walker", Patron: "patron", "Base Guardian": "small", Shrine: "small" };


// Each stands where it is in the game, light or dark as its team is. Only what one names in a plan has its name written
export function structures() {

    const all = MAP.objectives.filter((o) => KINDS[o.name]).map((o) => `<span class="ms-post ${KINDS[o.name]} t${o.team}" data-post="${o.team}:${o.id}" style="${at(o)}"><i></i>${KINDS[o.name] === "small" ? "" : `<b>${esc(o.name)}</b>`}</span>`);
    return all.join("") + `<span class="ms-post boss" style="${at(MAP.boss)}"><i></i><b>Mid Boss</b></span>`;

}


const point = ([x, y]) => `${+(x * 1000).toFixed(1)} ${+(y * 1000).toFixed(1)}`;

// a line by hand, round through the middle between every two points
function pen(p) {

    if(p.length < 3)
        return `M${point(p[0])}L${point(p.at(-1))}`;
    let d = `M${point(p[0])}`;
    for(let i = 1; i < p.length - 1; i++)
        d += `Q${point(p[i])} ${i === p.length - 2 ? point(p[i + 1]) : point([(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2])}`;
    return d;

}


// One mark {k, c, p} as [what is stroked, what is filled]; `k`: how much larger than at 1000 px it is drawn, as a line on a phone must not be a hair
export function markPath(m, k = 1) {

    const a = m.p[0], b = m.p.at(-1);
    if(m.k === "pin") {

        const [x, y] = [a[0] * 1000, a[1] * 1000], r = 15 * k, ring = (r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
        return [ring(r), ring(5 * k)];

    }
    if(m.k !== "arrow")
        return [pen(m.p), ""];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1000, way = Math.atan2(b[1] - a[1], b[0] - a[0]);
    // (a short one is all head)
    const head = Math.min(34 * k, long), on = (back, side) => point([b[0] - (Math.cos(way) * back - Math.sin(way) * side) / 1000, b[1] - (Math.sin(way) * back + Math.cos(way) * side) / 1000]);
    return [long > head ? `M${point(a)}L${on(head * 0.7, 0)}` : "", long > 1 ? `M${point(b)}L${on(head, head * 0.5)}L${on(head * 0.78, 0)}L${on(head, -head * 0.5)}z` : ""];

}


// a hero's picture, and the game's own for one newer than ours
export const face = (h) => `<img alt="" width="136" height="185" draggable="false" src="./web/heroes/${esc(h.slug || "")}.avif" data-else="${esc(h.card || h.icon || "")}">`;
