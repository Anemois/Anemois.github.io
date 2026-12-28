// The evidence shelf's papers: the tag card of the bag you point at, and the full list on the hook
// with every number and mark of today's items table, sortable by each column. Data in, HTML out.

import { esc, pct, num, mmss } from "./file/parts.js";
import { TYPES, TIERS, shelfAddress, sortRows, matches } from "../data/items.js";

const tone = (x) => (x == null ? "" : x >= 0.515 ? "up" : x <= 0.485 ? "down" : "");
const typeOf = (k) => TYPES.find((t) => t.k === k) || { label: k || "Item", mark: "" };
const tierOf = (k) => TIERS.find((t) => t.k === String(k)) || { roman: String(k ?? "?"), label: "" };
// today's item page, until the item's own record is built (goal 20)
export const itemHref = (r) => `../index.html#/item/${encodeURIComponent(r.slug)}`;
const marks = (r) => r.tags.map((t) => `<span class="ev-mark" title="${esc(t.why)}">${esc(t.t)}</span>`).join("");
const split = (r) => (r.wr_early != null ? `${pct(r.wr_early, 0)} → ${pct(r.wr_late, 0)}` : "–");


// the bag's tag, turned over: what it is, what it costs, its numbers and its marks
export function tagCard(r) {

    if(!r)
        return "";
    const t = typeOf(r.slot), tier = tierOf(r.tier);
    const cell = (label, value, title = "") => `<div${title ? ` title="${esc(title)}"` : ""}><dt>${label}</dt><dd>${value}</dd></div>`;
    return `<p class="ev-no">Exhibit ${esc(String(r.item_id).slice(-4))} · <span aria-hidden="true">${t.mark}</span> ${esc(t.label)} · tier ${tier.roman} · ${num(r.cost)} souls${r.active ? " · active" : ""}</p>` +
        `<h3>${esc(r.name)}</h3>` +
        `<dl class="ev-nums">` +
        cell("Win rate", `<b class="${tone(r.win_rate)}">${pct(r.win_rate)}</b>`) +
        cell("Bought by", pct(r.buy, r.buy < 0.1 ? 1 : 0), "Share of players who bought it at least once") +
        cell("Usual buy", mmss(r.avg_buy_s)) +
        cell("Early → late", split(r), "Win rate of players who finished it before and after the usual time") +
        cell("Pros", r.pro ? pct(r.pro.buy_rate, 0) : "–", "Share of pro players' games with the item this week") +
        `</dl>${r.tags.length ? `<p class="ev-marks">${marks(r)}</p>` : ""}`;

}


const COLUMNS = [
    { k: "name", label: "Item", cell: (r) => `<a href="${esc(itemHref(r))}" class="ev-type" data-mark="${typeOf(r.slot).mark}" title="${esc(typeOf(r.slot).label)}">${esc(r.name)}</a>${marks(r)}` },
    { k: "tier", label: "Cost", cell: (r) => num(r.cost) },
    { k: "buy", label: "Bought by", title: "Share of players who bought it at least once", cell: (r, max) => `<span class="ev-bar"><i style="width:${Math.max(2, Math.min(100, (r.buy / max) * 100)).toFixed(1)}%"></i></span>${pct(r.buy, r.buy < 0.1 ? 1 : 0)}` },
    { k: "wr", label: "Win rate", cell: (r) => `<b class="${tone(r.win_rate)}">${pct(r.win_rate)}</b>` },
    { k: "split", label: "Early → late buyers", title: "Win rate of players who finished it before and after the usual time", cell: split },
    { k: "t", label: "Usual buy", cell: (r) => mmss(r.avg_buy_s) },
    { k: "pro", label: "Pros", title: "Share of pro players' games with the item this week", cell: (r) => (r.pro ? pct(r.pro.buy_rate, 0) : "–") },
];


// the type and tier switches, as links that keep the rest of the address
export function filterLinks(state) {

    const link = (extra, k, label, on) => `<a href="${shelfAddress({ ...state, ...extra })}" data-turn="${k}"${on ? ` aria-current="true"` : ""}>${label}</a>`;
    return `<nav class="ev-types" aria-label="Type">${link({ slot: "all" }, "slot-all", "All", state.slot === "all")}` +
        TYPES.map((t) => link({ slot: t.k }, `slot-${t.k}`, `<span aria-hidden="true">${t.mark}</span> ${t.label}`, state.slot === t.k)).join("") + `</nav>` +
        `<nav class="ev-tiers" aria-label="Tier">${link({ tier: "all" }, "tier-all", "All tiers", state.tier === "all")}` +
        TIERS.map((t) => link({ tier: t.k }, `tier-${t.k}`, `<b>${t.roman}</b> ${t.label}`, state.tier === t.k)).join("") + `</nav>`;

}


// the list off the hook: the rows the filters leave, in the address's order
export function listPaper(rows, state, days) {

    const shown = rows.filter((r) => matches(r, state));
    const max = Math.max(...shown.map((r) => r.buy), 0.0001);
    const head = COLUMNS.map((c) => {

        const on = c.k === state.sort;
        const to = shelfAddress({ ...state, list: true, sort: c.k, dir: on && state.dir === "desc" ? "asc" : "desc" });
        return `<th scope="col"${on ? ` aria-sort="${state.dir === "asc" ? "ascending" : "descending"}"` : ""}${c.title ? ` title="${esc(c.title)}"` : ""}><a href="${to}" data-turn="sort-${c.k}">${c.label}</a></th>`;

    }).join("");
    const body = sortRows(shown, state.sort, state.dir).map((r) => `<tr>${COLUMNS.map((c, i) => (i ? `<td>${c.cell(r, max)}</td>` : `<th scope="row">${c.cell(r, max)}</th>`)).join("")}</tr>`).join("");
    return `<header><p class="case-no">Evidence register · ${shown.length} items · ranked, last ${esc(days)} days</p><h2 tabindex="-1">Every item, by the numbers</h2>${filterLinks({ ...state, list: true })}</header>` +
        (shown.length ? `<div class="list-scroll"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>` : `<p class="nothing">No items match.</p>`) +
        `<p class="list-note">A win rate says who bought the item as much as what it does: marked items are bought when already ahead or behind, so read their number with care.</p>`;

}
