// The items bought on a hero, for the second sheet of their file (case.js). Data in (data/heroagainst.js), HTML out.

import { esc, pct, mmss, tone, itemLink, block } from "../file/parts.js";
import { print } from "./card.js";

const FEW_ITEMS = 12;           // items shown before the rest are unfolded

// +2.3 / −1.1: points over (or under) what was expected
export const signed = (x) => (x == null || !isFinite(x) ? "–" : (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(1));
const item = (I, id) => `<a href="${itemLink(I, id)}"><span class="pic">${print(I(id).art || I(id).icon)}</span><span>${esc(I(id).name)}</span></a>`;


export function items(name, X, I) {

    if(!X)
        return "";
    const row = (r) => `<tr><th scope="row">${item(I, r.id)}${r.tags.map((t) => `<span class="tag" title="${esc(t.why)}">${esc(t.t)}</span>`).join("")}</th>` +
        `<td>${pct(r.buy, 0)}</td><td class="${tone(r.wr - X.base + 0.5)}">${pct(r.wr)}</td><td>${mmss(r.t)}</td></tr>`;
    const head = `<thead><tr><th scope="col">Item</th><th scope="col">Bought in</th><th scope="col" title="Coloured against ${name}'s own ${pct(X.base)}">Win rate <small>vs ${pct(X.base)}</small></th><th scope="col">Usual buy</th></tr></thead>`;
    const table = (rows) => `<div class="scroll"><table class="ledger-table hf-items">${head}<tbody>${rows.map(row).join("")}</tbody></table></div>`;
    const more = X.rows.length > FEW_ITEMS ? `<details class="hf-more"><summary>All ${X.rows.length} items</summary>${table(X.rows.slice(FEW_ITEMS))}</details>` : "";
    return block(`Items on ${name} <small>most bought first</small>`, table(X.rows.slice(0, FEW_ITEMS)) + more +
        `<p class="hf-small">An item's win rate carries who buys it and when: counter items are bought when already losing, late items by the rich.</p>`);

}
