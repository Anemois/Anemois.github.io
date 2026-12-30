// What do they build, and when? On the picked hero, else the three they play most: the items in their usual order with the minute
// each one comes, their power spikes beside the pros', what pros buy that they don't, and the build that wins on their main hero.
// `extra` (data/playerextra.js) carries all of it.

import { esc, pct, mmss, itemLink, heroLink, block } from "../file/parts.js";
import * as sheet from "../case.js";
import { more } from "./pieces.js";
import { builds as winning } from "../buildcase.js";
import { BUILD_EVEN_S, BUILD_CORE_SHARE } from "../../data/playerbuild.js";

const SPIKES = [["weapon", "Weapon"], ["vitality", "Vitality"], ["spirit", "Spirit"]];
const PHASES = [["First 10 minutes", 0, 600], ["10 to 20 minutes", 600, 1200], ["After 20 minutes", 1200, Infinity]];
const games = (n) => `${n} game${n === 1 ? "" : "s"}`;
const apart = (d) => (Math.abs(d) < BUILD_EVEN_S ? "on time" : `${mmss(Math.abs(d))} ${d < 0 ? "sooner" : "later"}`);


// Every buy as a line: theirs, then players' of the hero who bought the same big items in the same order, then the pros'
function table(B, I, times, pro) {

    // how many of the same order bought it later; without that share, the gap to their usual time when it is large
    const beside = (t) => (!t ? "" : t.share != null ? `${Math.round((1 - t.share) * 100)}% buy it later` : t.early || t.late ? apart(t.off) : "");
    const typical = (i) => (i.typicalShare == null ? "" : `, typical ${i.typicalShare > 0 ? pct(i.typicalShare, 0) : "under 3%"}`);
    return `<table class="case-buys"><thead><tr><th scope="col">Item</th><th scope="col">Theirs</th><th scope="col">Same build</th><th scope="col">Pros</th></tr></thead><tbody>${B.items.map((i) => {

        const t = times.get(i.item_id), p = pro?.items?.find((x) => x.item_id === i.item_id), said = beside(t);
        return `<tr><th scope="row"><a href="${itemLink(I, i.item_id)}">${sheet.goods(I(i.item_id), 40)}<span>${esc(I(i.item_id).name)}<small>${i.games} of ${games(B.games)}${typical(i)}</small></span></a></th>` +
            `<td>${mmss(i.time)}${said ? `<small>${said}</small>` : ""}</td><td>${t?.usual ? mmss(t.usual) : "–"}</td><td>${p ? mmss(p.buy_s) : "–"}</td></tr>`;

    }).join("")}</tbody></table>`;

}


// one hero's build under its heading: what they buy in half their games, by the minute
function body({ hero, B, pro, times }, { H, I }) {

    if(!B.items.length)
        return `<p class="none">No item comes back in a quarter of these games.</p>`;
    // (someone who builds another way each time has nothing in half of them)
    const half = B.items.filter((i) => i.share >= BUILD_CORE_SHARE), usual = half.length ? half : B.items;
    const rows = PHASES.map(([name, from, to]) => [name, usual.filter((i) => i.time >= from && i.time < to)]).filter(([, list]) => list.length);
    const late = (i) => (times.get(i.item_id)?.early ? ", early" : times.get(i.item_id)?.late ? ", late" : "");
    const spikes = SPIKES.filter(([k]) => B.spikes[k] != null || pro?.spikes?.[k] != null).map(([k, label]) => {

        const me = B.spikes[k], them = pro?.spikes?.[k];
        return [me != null ? mmss(me) : "–", label, them == null ? "no pro time" : `pros ${mmss(them)}${me != null ? `, ${apart(me - them)}` : ""}`];

    });
    return rows.map(([name, list]) => `<h4>${name}</h4>${sheet.shelf(list.map((i) => ({ it: I(i.item_id), href: itemLink(I, i.item_id), note: mmss(i.time) + late(i) })))}`).join("") +
        more(`buys-${hero}`, `All ${B.items.length} items, beside the same build and the pros`, table(B, I, times, pro)) +
        (spikes.length ? `<h4>4,800 souls in one kind of item</h4>${sheet.figures(spikes, true)}` : "") +
        (B.missing.length ? `<h4>Most pros buy these, they rarely do <small>share of the pros, and when</small></h4>${sheet.shelf(B.missing.map((i) => ({ it: I(i.item_id), href: itemLink(I, i.item_id), note: `${pct(i.buy_rate, 0)}, ${mmss(i.buy_s)}` })))}` : "") +
        `<p class="case-links"><a href="${heroLink(H, hero)}">How pros build ${esc(H(hero).name)}</a></p>`;

}


export function builds({ H, I, extra = null }) {

    if(!extra)
        return `<p class="pending">Pulling their builds, others' of the same order, and the pros'</p>`;
    if(extra.failed)
        return `<p class="none" role="status">The build records didn't come. Turn to another sheet and back to ask again.</p>`;
    if(!extra.heroes.length)
        return `<p class="nothing">Three or more games on a hero are needed to read a build.</p>`;
    const [first, ...rest] = extra.sets, env = { H, I }, { name, icon } = H(first.hero), { B } = first;
    return `<section class="case-usual"><header>${sheet.face(icon || "", 72)}<div><strong>Their ${esc(name)} build</strong><span>won ${pct(B.wins / B.games, 0)} of ${games(B.games)}</span></div></header>${body(first, env)}</section>` +
        (rest.length ? block("Their other builds", rest.map((x) => `<details class="case-fold faced" data-build="on-${x.hero}"><summary>${sheet.face(H(x.hero).icon || "", 44)}<span><b>${esc(H(x.hero).name)}</b><small>${games(x.B.games)}</small></span><strong>${pct(x.B.wins / x.B.games, 0)}</strong></summary>` +
            `<div>${body(x, env)}</div></details>`).join("")) : "") +
        winning(esc(name), extra.wins, { I }, `The ${esc(name)} build that wins most`);

}
