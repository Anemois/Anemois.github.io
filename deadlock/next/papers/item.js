// An item's record, laid open on the desk beside its evidence bag: what the item is and does, its
// numbers and marks (the same as on its tag at the shelf), and the heroes who buy it most, sortable.
// The bag's card (the picture in its bag, the name, type and price) is pinned inside the cover, and
// typed at the top of the sheet on a phone. Data in, HTML out.

import { esc, pct, num, mmss, tone } from "./file/parts.js";
import { TYPES, TIERS, recordAddress, sortHeroes } from "../data/items.js";
import { print } from "./hero/card.js";

const typeOf = (k) => TYPES.find((t) => t.k === k) || { label: k || "Item", mark: "" };
const tierOf = (k) => TIERS.find((t) => t.k === String(k)) || { roman: String(k ?? "?") };
const head = (no, name, under = "") => `<header class="sheet-head"><p class="case-no">${no}</p><h2 tabindex="-1">${esc(name)}</h2>${under}</header>`;
const marks = (tags) => tags.map((t) => `<span class="ev-mark" title="${esc(t.why)}">${esc(t.t)}</span>`).join("");
// the item's pictures, its drawing first and its shop icon if that fails
const picture = (it) => {

    const ok = (u) => /^https:\/\//.test(u || "");
    const src = ok(it.art) ? it.art : ok(it.icon) ? it.icon : "";
    const back = ok(it.art) && ok(it.icon) ? ` onerror="this.onerror=()=>this.remove();this.src='${esc(it.icon).replace(/'/g, "%27")}'"` : ` onerror="this.remove()"`;
    return src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async"${back}>` : "";

};
export const kindLine = (it) => `<span aria-hidden="true">${typeOf(it.slot).mark}</span> ${esc(typeOf(it.slot).label)} · tier ${tierOf(it.tier).roman} · ${num(it.cost)} souls${it.active ? " · active" : ""}`;


// the bag itself, on the inside of the cover: the item in clear plastic, its seal and its tag
export function bagCard(R) {

    const it = R.item;
    return `<div class="ir-bag"><figure><span class="ir-plastic">${picture(it)}<i class="ir-shape" aria-hidden="true">${typeOf(it.slot).mark}</i><i class="ir-seal" aria-hidden="true"></i></span>` +
        `<figcaption><span class="ir-ev">Evidence · exhibit ${esc(String(R.id).slice(-4))}</span><b>${esc(it.name)}</b><span>${kindLine(it)}</span></figcaption></figure></div>`;

}


const HEROES = [
    { k: "hero", label: "Hero", cell: (x) => `<a href="#/hero/${encodeURIComponent(x.slug)}">${esc(x.name)}</a>` },
    { k: "buy", label: "Bought in", title: "Share of the hero's games with the item", cell: (x) => pct(x.buy, 0) },
    { k: "wr", label: "Win rate", title: "Coloured against the hero's own win rate", cell: (x) => `<b class="${tone(0.5 + x.vs)}">${pct(x.wr)}</b>` },
    { k: "vs", label: "vs hero", title: "Win rate with the item minus the hero's own", cell: (x) => `${x.vs >= 0 ? "+" : "−"}${Math.abs(x.vs * 100).toFixed(1)}` },
    { k: "t", label: "Usual buy", cell: (x) => mmss(x.t) },
];


// the whole record; `state`: the heroes' order from the address
export function itemPaper(R, state) {

    const it = R.item, r = R.row;
    const cell = (label, value, title = "") => `<div class="fig"${title ? ` title="${esc(title)}"` : ""}><dt>${label}</dt><dd>${value}</dd></div>`;
    const nums = r
        ? `<dl class="figs ir-nums">` +
          cell("Win rate", `<b class="${tone(r.win_rate)}">${pct(r.win_rate)}</b>`) +
          cell("Bought by", pct(r.buy, 1), "Share of players who bought it at least once") +
          cell("Usual buy", mmss(r.avg_buy_s)) +
          (r.wr_early != null ? cell("Early → late buyers", `${pct(r.wr_early, 0)} → ${pct(r.wr_late, 0)}`, "Win rate of players who finished it before and after the usual time") : "") +
          cell("Pros", r.pro ? pct(r.pro.buy_rate, 0) : "–", r.pro ? `Pros' games with the item this week; they win ${pct(r.pro.win_rate, 0)}` : "Share of pro players' games with the item this week") +
          (r.pro ? cell("Pros win", pct(r.pro.win_rate, 0)) : "") + `</dl>`
        : `<p class="nothing">No numbers for this item in the last week.</p>`;
    const head2 = HEROES.map((c) => {

        const on = c.k === state.sort;
        const to = recordAddress(it.slug, { sort: c.k, dir: on && state.dir === "desc" ? "asc" : "desc" });
        return `<th scope="col"${on ? ` aria-sort="${state.dir === "asc" ? "ascending" : "descending"}"` : ""}${c.title ? ` title="${esc(c.title)}"` : ""}><a href="${to}" data-turn="sort-${c.k}">${c.label}</a></th>`;

    }).join("");
    const body = sortHeroes(R.heroes, state).map((x) => `<tr>${HEROES.map((c, i) => (i ? `<td>${c.cell(x)}</td>` : `<th scope="row">${c.cell(x)}</th>`)).join("")}</tr>`).join("");
    return head(`Evidence record · exhibit ${esc(String(R.id).slice(-4))}`, it.name, `<p class="rankline">${kindLine(it)}</p>`) + bagCard(R) +
        (R.tags.length ? `<p class="ev-marks ir-marks">${marks(R.tags)}</p>` : "") +
        (it.desc ? `<p class="ir-does"><b>What it does.</b> ${esc(it.desc)}</p>` : "") +
        `<div class="page"><section class="block"><h3>The numbers</h3>${nums}</section>` +
        `<section class="block"><h3>Heroes who buy it most</h3>` +
        (R.heroes.length ? `<div class="list-scroll"><table class="ledger-table ir-heroes"><thead><tr>${head2}</tr></thead><tbody>${body}</tbody></table></div>` : `<p class="nothing">No per-hero numbers yet.</p>`) +
        `</section><p class="list-note">A win rate says who bought the item as much as what it does: marked items are bought when already ahead or behind, so read their number with care.</p></div>`;

}


export const itemWaiting = (name) => head("Evidence record", name) + `<p class="nothing" role="status">Bringing the record in…</p>`;


// `gone`: no numbers came at all; otherwise no item has this name
export function itemMissing(name, gone) {

    return head("Evidence record", name) + (gone
        ? `<p class="stamp big">Record missing</p><p class="nothing" role="status">No item numbers came in, so this record is empty. Reload the page to ask again.</p>`
        : `<p class="stamp big">No record</p><p class="nothing" role="status">No item on the shelf is called &ldquo;${esc(name)}&rdquo;. <a href="#/items">See every item on the evidence shelf</a></p>`);

}
