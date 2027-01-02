// What is written at the line-up (lineup.js): five stone steps with a tier on each, the best the largest, every hero standing behind the edge with the
// win rate and the name on the stone under them, the ranks to pick from and what is said in the foot. Data in, HTML out.

import { esc, pct, num } from "../file/parts.js";
import { RANKS, lineAddress, stepsOf, linesOf, firstUnder } from "../../data/heroline.js";
import { heroAddress } from "../../data/herofile.js";

// points of win rate against the week before that are worth an arrow
const MOVED = 0.005;


export const rankTabs = (rank) => RANKS.map((r) => `<a href="${lineAddress({ rank: r.key })}" data-rank="${r.key}"${r.key === rank ? ` aria-current="true"` : ""}>${esc(r.label)}</a>`).join("");


// for "Who wins ..."
const WORDS = { all: "across all ranks", low: "from Initiate to Ritualist", mid: "from Emissary to Phantom", high: "in Ascendant", eternus: "in Eternus" };
export const rankWords = (rank) => WORDS[rank] || WORDS.all;


export const countLine = (line) => `${line.rows.length} heroes · ${num(line.matches)} ranked matches · last ${line.days} days`;


const moved = (r) => r.trend != null && Math.abs(r.trend) >= MOVED;
const points = (x) => `${Math.abs(x * 100).toFixed(1)} points ${x > 0 ? "up" : "down"} on the week before`;


// (a hero newer than our pictures has the game's own)
function stand(r, rank, under) {

    const said = `${r.name}, ${pct(r.win_rate)} win rate, tier ${r.tier}, picked in ${pct(r.pick_rate)} of matches${moved(r) ? `, ${points(r.trend)}` : ""}`;
    return `<li data-id="${r.hero_id}"${r.hero_id === under ? ` class="under"` : ""}><a href="${esc(heroAddress(r.slug, { rank }))}" data-hero="${r.hero_id}" tabindex="-1" draggable="false" aria-label="${esc(said)}">` +
        `<img alt="" width="136" height="185" decoding="async" draggable="false" data-src="./web/heroes/${esc(r.slug)}.avif" data-large="./web/heroes/large/${esc(r.slug)}.webp" data-else="${esc(r.picture)}">` +
        `<span><strong>${(r.win_rate * 100).toFixed(1)}<small>%</small>${moved(r) ? `<i class="${r.trend > 0 ? "up" : "down"}">${Math.abs(r.trend * 100).toFixed(1)}</i>` : ""}</strong><b>${esc(r.name)}</b></span></a></li>`;

}


// `most`: how many of them fit beside each other; `even`: the lines of a step are as long as each other, not filled one after the other
export function steps(line, { most, even }) {

    const under = firstUnder(line.rows);
    return stepsOf(line.rows).map(({ step, rows }) => `<section class="hs-step" data-step="${step}" aria-label="Tier ${step}, ${rows.length} hero${rows.length === 1 ? "" : "es"}"><b class="hs-tier" aria-hidden="true">${step}</b>` +
        linesOf(rows, most, even).map((l) => `<ol class="hs-line" style="--n:${l.length}">${l.map((r) => stand(r, line.rank, under)).join("")}</ol>`).join("") + `</section>`).join("");

}


// under the steps: all of them, or the one who is pointed at
export const lineWords = (line, age) => `${countLine(line)}, ${esc(age)}${line.rows.some(moved) ? `<span> · <i class="up"></i><i class="down"></i>against the week before</span>` : ""}`;
export const heroWords = (r) => `<b>${esc(r.name)}</b>wins ${pct(r.win_rate)}, tier ${esc(r.tier)}, picked in ${pct(r.pick_rate, 0)} of matches${r.ban != null ? `, banned in ${pct(r.ban, 0)}` : ""}${r.trend != null ? `, ${points(r.trend)}` : ""}`;


// what the search says under the name field
export function foundLine(found, text) {

    if(!text)
        return "";
    if(!found.length)
        return `Nobody in the line answers to “${text}”.`;
    const r = found[0];
    return found.length === 1 ? `${r.name}: ${pct(r.win_rate)}, tier ${r.tier}. Enter pulls their file.` : `${found.length} heroes: ${found.slice(0, 3).map((x) => x.name).join(", ")}${found.length > 3 ? "…" : ""}`;

}
