// An item's file in the new look: does it win, and with whom. Drawn in godot.html in the place of item.js, which today's page
// keeps until the swap (goal 25): the same names, the same data.

import { esc, pct, num, mmss, block } from "./file/parts.js";
import * as sheet from "./case.js";
import { TYPES, recordAddress, sortHeroes } from "../data/items.js";

const points = (x) => `${x >= 0 ? "+" : "−"}${Math.abs(x * 100).toFixed(1)}`;
// the heroes' orders: [sort, dir, what it is called]
const ORDERS = [["buy", "desc", "Most bought first"], ["wr", "desc", "Wins most first"], ["vs", "desc", "Gains most first"], ["t", "asc", "Bought earliest first"], ["hero", "asc", "By name"]];


function numbers(r) {

    return sheet.figures([
        [pct(r.buy, 0), "Buy it", "of all players"], [mmss(r.avg_buy_s), "Usual buy", "minutes into the game"],
        ...(r.wr_early != null ? [[pct(r.wr_early, 0), "Won when early", `${pct(r.wr_late, 0)} when late`]] : []),
        [r.pro ? pct(r.pro.buy_rate, 0) : "–", "Pros buy it", r.pro ? `and win ${pct(r.pro.win_rate, 0)}` : "none this week"],
    ]);

}


// `state`: the heroes' order from the address; `H(id)`: a hero's {icon}
export function itemPaper(R, state, H) {

    const it = R.item, r = R.row, kind = [TYPES.find((t) => t.k === it.slot)?.label, `tier ${it.tier}`, `${num(it.cost)} souls`, it.active && "active"].filter(Boolean).join(", ");
    const art = `<span class="case-art thing">${sheet.goods(it, 160)}</span>`;
    const top = r ? sheet.lead({ value: `${(r.win_rate * 100).toFixed(1)}<small>%</small>`, word: "Won with it", note: `of ${num(r.matches)} games this week`, art, rate: r.win_rate }) : `<p class="nothing">No numbers for this item in the last week.</p>`;
    // (an order today's page can ask for and this one doesn't name is left as it is)
    const orders = `<div class="case-order">${sheet.filters([{ label: "Order", options: ORDERS.map(([sort, dir, label]) => ({ href: recordAddress(it.slug, { sort, dir }), label, on: sort === state.sort })) }])}</div>`;
    const heroes = sortHeroes(R.heroes, state).map((x) => ({ name: x.name, face: H(x.hero).icon, href: `#/hero/${encodeURIComponent(x.slug)}`, v: sheet.onRates(x.wr), says: pct(x.wr),
        // (what they are sorted by)
        sub: state.sort === "vs" ? `${points(x.vs)} on own ${pct(x.base, 0)}` : state.sort === "t" ? `at ${mmss(x.t)}` : `${pct(x.buy, 0)} buy it` }));
    return sheet.whole("item", sheet.head({ name: it.name, line: esc(kind.charAt(0).toUpperCase() + kind.slice(1)) }) + `<div class="page" data-sheet="record">` + top +
        (it.desc ? `<p class="case-does">${esc(it.desc)}</p>` : "") + (r ? numbers(r) : "") + (R.tags.length ? `<p class="case-note">${R.tags.map((t) => `${esc(t.t)}: ${esc(t.why)}`).join("<br>")}</p>` : "") +
        block("Who wins with it", heroes.length ? orders + sheet.scale(heroes, sheet.evenly().mark, { even: true, ends: sheet.evenly().ends }) + `<p class="case-note">A win rate says who bought the item as much as what it does</p>` : `<p class="nothing">No numbers by hero yet.</p>`) + `</div>`);

}


// the inside of the front cover: the item, as the shop shows it
export const bagCard = (R) => `<div class="case-cover thing">${sheet.goods(R.item, 160)}</div>`;


export const itemWaiting = (name) => sheet.whole("item", sheet.head({ name }) + `<p class="nothing pending" role="status">Pulling the file</p>`);


// `gone`: no numbers came at all; otherwise no item has this name
export const itemMissing = (name, gone) => sheet.whole("item", sheet.head({ name }) + `<p class="nothing" role="status">${gone ? "No item numbers came in, so this file is empty. Reload the page to ask again."
    : `No item has this name. <a href="#/items">See every item</a>`}</p>`);
