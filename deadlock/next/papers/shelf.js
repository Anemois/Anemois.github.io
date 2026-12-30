// What is written on the item shelf of index.html (shelf.js). Data in, HTML out.

import { esc, pct, mmss } from "./file/parts.js";
import { TYPES, shelfAddress } from "../data/items.js";
import { bests, named, over } from "../data/shelf.js";
import { itemHref } from "./items.js";

const share = (r) => pct(r.buy, r.buy < 0.1 ? 1 : 0);
// (the picture comes once the item is in view: `data-src`; an item newer than our pictures has the game's own)
const picture = (r, icon, size) => `<img alt="" width="${size}" height="${size}" decoding="async" draggable="false" data-src="./web/items/${esc(r.slug)}.webp" data-else="${esc(icon)}">`;


export const shelfTitle = (rack) => (rack.by === "tier" ? `What wins <em>for ${esc(named({ tier: rack.key }).price)} souls</em>` : `What wins <em>among ${esc(named({ slot: rack.key }).type.toLowerCase())} items</em>`);


// the four prices, each with the item that wins most there; or the three types
export function shelfTabs(rack, rows, I) {

    if(rack.by === "slot")
        return TYPES.map((t) => `<a href="${shelfAddress({ slot: t.k })}" data-key="${t.k}"${t.k === rack.key ? ` aria-current="true"` : ""}><span><b>${t.label}</b></span></a>`).join("");
    return bests(rows).map((t) => `<a href="${shelfAddress({ tier: t.k })}" data-key="${t.k}"${t.k === rack.key ? ` aria-current="true"` : ""}${t.best ? ` aria-label="${t.label} souls, ${esc(t.best.name)} wins most"` : ""}>` +
        `${t.best ? picture(t.best, I(t.best.item_id).icon, 40) : ""}<span><b>${t.label}</b>${t.best ? `<small>${esc(t.best.name)}</small>` : ""}</span></a>`).join("");

}


function item(r, foot, icon, first) {

    const { type, price } = named(r);
    return `<li data-slug="${esc(r.slug)}" style="--p:${over(r.win_rate, foot).toFixed(2)}"><a href="${esc(itemHref(r))}" draggable="false" tabindex="${first ? 0 : -1}" ` +
        `aria-label="${esc(`${r.name}, ${pct(r.win_rate)} win rate, ${type.toLowerCase()}, ${price} souls, bought by ${share(r)}`)}">` +
        `${picture(r, icon, 160)}<i></i><span><strong>${(r.win_rate * 100).toFixed(1)}${first ? "<small>%</small>" : ""}</strong><b${r.name.length > 16 ? ` class="long"` : ""}>${esc(r.name).replace(/\S+-\S+/g, "<span>$&</span>")}</b></span></a></li>`;

}


export const shelves = (rack, I) => rack.shelves.map((s) => `<section class="sf-shelf${s.out ? " out" : ""}" data-key="${s.key}" style="--foot:${((0.5 - s.foot) * 100).toFixed(2)}" aria-label="${esc(`${s.label} ${s.unit}`.trim())}">` +
    `<div class="sf-board"></div><div class="sf-side"><a class="sf-name" href="${esc(s.href)}" title="${rack.by === "tier" ? `${esc(s.label)} items at every price` : `Everything for ${s.label} souls`}"><b>${esc(s.label)}</b></a><small>${s.unit ? `${s.unit}, ` : ""}${s.rows.length} item${s.rows.length === 1 ? "" : "s"}</small>` +
    `<span class="sf-steps"><button class="ls-step" type="button" data-way="-1" tabindex="-1" aria-label="Back along the shelf">‹</button><button class="ls-step" type="button" data-way="1" tabindex="-1" aria-label="On along the shelf">›</button></span></div><em class="sf-even" aria-hidden="true">50%</em>` +
    `<ol class="sf-row">${s.rows.map((r, i) => item(r, s.foot, I(r.item_id).icon, !i)).join("")}</ol></section>`).join("");


// under the shelves: what this is, or a few words on the item that is pointed at
export const shelfLine = (n, days, asOf) => `${n} items, ranked games of the last ${days} days, ${asOf}. <span>Compare within one price: the richer team buys more</span>`;
export const itemLine = (r) => `<b>${esc(r.name)}</b> Bought by ${share(r)}, usually at ${mmss(r.avg_buy_s)}${r.pro ? `, by ${pct(r.pro.buy_rate, 0)} of pros` : ""}${r.tags.length ? `. <span>${esc(r.tags[0].t)}: ${esc(r.tags[0].why.replace(/\.$/, "").replace(/^./, (c) => c.toLowerCase()))}</span>` : ""}`;


// what the search says under its field
export function calledLine(got, text) {

    if(!text)
        return "";
    if(!got.length)
        return `No item has “${esc(text)}” in its name.`;
    const { type, price } = named(got[0]);
    return got.length === 1 ? `${esc(got[0].name)}: ${pct(got[0].win_rate)}, ${type.toLowerCase()}, ${price} souls` : `${got.length} items: ${got.slice(0, 3).map((r) => esc(r.name)).join(", ")}${got.length > 3 ? "…" : ""}`;

}
