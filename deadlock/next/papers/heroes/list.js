// The full list on the clipboard: every number of today's hero table, sortable by each column, at
// the rank the line stands in. Data in, HTML out.

import { esc, pct, num, short } from "../file/parts.js";
import { RANKS, lineAddress, sortLine } from "../../data/heroline.js";
import { heroAddress } from "../../data/herofile.js";
import { countLine } from "./line.js";

const tone = (x) => (x >= 0.515 ? "up" : x <= 0.485 ? "down" : "");
const change = (x) => (x == null || Math.abs(x) < 0.003 ? "" : ` <small class="change" title="This week against last week, all ranks">${x > 0 ? "▲" : "▼"}${Math.abs(x * 100).toFixed(1)}</small>`);


const COLUMNS = [
    { k: "name", label: "Hero", cell: (r, rank) => `<a href="${esc(heroAddress(r.slug, { rank }))}">${esc(r.name)}</a>${r.type ? ` <small>${esc(r.type)}</small>` : ""}` },
    { k: "tier", label: "Tier", cell: (r) => `<b class="tier">${esc(r.tier)}</b>` },
    { k: "wr", label: "Win rate", cell: (r) => `<b class="${tone(r.win_rate)}">${pct(r.win_rate)}</b>${change(r.trend)}` },
    { k: "pick", label: "Pick rate", cell: (r) => pct(r.pick_rate) },
    { k: "ban", label: "Ban rate", cell: (r) => pct(r.ban) },
    { k: "kda", label: "K / D / A", cell: (r) => (r.avg ? `${r.avg.k.toFixed(1)} / ${r.avg.d.toFixed(1)} / ${r.avg.a.toFixed(1)}` : r.kda.toFixed(2)) },
    { k: "nw", label: "Souls", cell: (r) => short(r.avg?.nw) },
    { k: "dmg", label: "Damage", cell: (r) => short(r.avg?.dmg) },
    { k: "games", label: "Matches", cell: (r) => num(r.matches) },
];


export function listPaper(line, state) {

    const { rank, sort, dir } = state;
    const at = COLUMNS.some((c) => c.k === sort) ? sort : "name";
    const head = COLUMNS.map((c) => {

        const on = c.k === at;
        const to = lineAddress({ rank, list: true, sort: c.k, dir: on && dir === "desc" ? "asc" : "desc" });
        return `<th scope="col"${on ? ` aria-sort="${dir === "asc" ? "ascending" : "descending"}"` : ""}><a href="${to}" data-turn="sort-${c.k}">${c.label}</a></th>`;

    }).join("");
    const body = sortLine(line.rows, at, dir).map((r) => `<tr>${COLUMNS.map((c, i) => (i ? `<td>${c.cell(r, rank)}</td>` : `<th scope="row">${c.cell(r, rank)}</th>`)).join("")}</tr>`).join("");
    return `<header><p class="case-no">Line-up record · ${countLine(line)}</p><h2 tabindex="-1">Every hero, by the numbers</h2>` +
        `<nav class="list-ranks" aria-label="Rank">${RANKS.map((r) => `<a href="${lineAddress({ rank: r.key, list: true, sort, dir })}" data-turn="rank-${r.key}"${r.key === rank ? ` aria-current="true"` : ""}>${esc(r.label)}</a>`).join("")}</nav></header>` +
        `<div class="list-scroll"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>` +
        `<p class="list-note">Tiers come from the win rate at this rank, pulled toward 50% when a hero has few games (as if it had 500 more even ones): S+ from 55%, S 53%, A 51%, B 49%, C 47%, D below.</p>`;

}
