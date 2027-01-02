// An item's file: on its left page what it is and whether it wins, on its right one with whom.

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


// how it does beside the others one could buy in its place: nine of them, itself among them
function beside({ item: it, row, peers }) {

    const at = peers.indexOf(row), from = Math.max(0, Math.min(at - 4, peers.length - 9));
    return at < 0 || peers.length < 3 ? "" : block(`Beside the other ${TYPES.find((t) => t.k === it.slot).label.toLowerCase()} items of tier ${it.tier} <small>${at + 1} of ${peers.length} by games won</small>`, sheet.scale(peers.slice(from, from + 9).map((r) => ({
        name: r.name, sub: `${pct(r.buy, 0)} buy it`, v: sheet.onRates(r.win_rate), says: pct(r.win_rate), href: r === row ? "" : recordAddress(r.slug, {}), on: r === row })), sheet.evenly().mark, { even: true, ends: sheet.evenly().ends, cls: "close" }));

}


// `state`: the heroes' order from the address; `H(id)`: a hero's {icon}
export function itemPaper(R, state, H) {

    const it = R.item, r = R.row, kind = [TYPES.find((t) => t.k === it.slot)?.label, `tier ${it.tier}`, `${num(it.cost)} souls`, it.active && "active"].filter(Boolean).join(", ");
    const answer = r ? sheet.lead({ value: `${(r.win_rate * 100).toFixed(1)}<small>%</small>`, word: "Won with it", note: `of ${num(r.matches)} games this week`, rate: r.win_rate }) : `<p class="nothing">No numbers for this item in the last week.</p>`;
    // (an order that an older link asks for and this one doesn't name is left as it is)
    const orders = `<div class="case-order">${sheet.filters([{ label: "Order", options: ORDERS.map(([sort, dir, label]) => ({ href: recordAddress(it.slug, { sort, dir }), label, on: sort === state.sort })) }])}</div>`;
    const heroes = sortHeroes(R.heroes, state).map((x) => ({ name: x.name, face: H(x.hero).icon, href: `#/hero/${encodeURIComponent(x.slug)}`, v: sheet.onRates(x.wr), says: pct(x.wr),
        // (what they are sorted by)
        sub: state.sort === "vs" ? `${points(x.vs)} on own ${pct(x.base, 0)}` : state.sort === "t" ? `at ${mmss(x.t)}` : `${pct(x.buy, 0)} buy it` }));
    return sheet.whole("item", sheet.top(sheet.head({ name: it.name, line: esc(kind.charAt(0).toUpperCase() + kind.slice(1)) }) + answer + `<span class="case-thing">${sheet.goods(it, 160)}</span>`) +
        (r ? numbers(r) : "") + (it.desc ? `<p class="case-does">${esc(it.desc)}</p>` : "") + (R.tags.length ? `<p class="case-note">${R.tags.map((t) => `${esc(t.t)}: ${esc(t.why)}`).join("<br>")}</p>` : "") + (r ? beside(R) : ""),
        `<div class="page" data-sheet="record">` + block("Who wins with it", heroes.length ? orders + sheet.scale(heroes, sheet.evenly().mark, { even: true, ends: sheet.evenly().ends }) + `<p class="case-note">A win rate says who bought the item as much as what it does</p>` : `<p class="nothing">No numbers by hero yet.</p>`) + `</div>`);

}


export const itemWaiting = (name) => sheet.whole("item", sheet.top(sheet.head({ name })), `<p class="nothing pending" role="status">Pulling the file</p>`);


// `gone`: no numbers came at all; otherwise no item has this name
export const itemMissing = (name, gone) => sheet.whole("item", sheet.top(sheet.head({ name })), `<p class="nothing" role="status">${gone ? "No item numbers came in, so this file is empty. Reload the page to ask again."
    : `No item has this name. <a href="#/items">See every item</a>`}</p>`);
