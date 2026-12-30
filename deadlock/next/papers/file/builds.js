// The Builds sheet: on the picked hero, else the three most played, what the player buys and when,
// against players of the hero who bought in the same order and against the pros; the 4.8k spikes;
// what pros buy that the player rarely does; and the real builds that win on the main hero, with
// their ids. As today's Builds tab. `extra` (playerdesk.js) carries it: {sets: [{hero, B, pro, times}], wins}; the same
// order's times wait for a press ("ask", "asked", "failed", or a Map).

import { rankName } from "../folders.js";
import { esc, pct, num, mmss, heroLink, itemLink, catName, block } from "./parts.js";
import { fileAddress } from "../../data/playerfile.js";
import { BUILD_MIN } from "../../data/builds.js";
import { BUILD_EVEN_S } from "../../data/playerbuild.js";

const SPIKES = [["weapon", "Weapon"], ["vitality", "Vitality"], ["spirit", "Spirit"]];


export function buildsSheet({ H, I = (id) => ({name: `Item ${id}`, slug: String(id)}), P, state, extra = null }) {

    if(!extra)
        return `<p class="pending">Pulling the build records: your buys and the pros'…</p>`;
    if(extra.failed)
        return `<p class="vs" role="status">The build records didn't come. Turn to another sheet and back to ask again.</p>`;
    if(!extra.sets.length)
        return `<p class="nothing">Three or more games on a hero are needed to read a build.</p>`;
    const [first, ...rest] = extra.sets;
    const one = (x) => buildBlock(H, I, x, fileAddress(P.id, {...state, timing: x.hero}));
    return one(first) + winning(H, I, first.hero, extra.wins) + rest.map(one).join("");

}


// "1:20 sooner" / "on time" / "2:05 later" against the pros' spike
function gap(d) {

    if(d == null)
        return "";
    if(Math.abs(d) < BUILD_EVEN_S)
        return `<small class="vs">on time</small>`;
    return `<small class="vs ${d < 0 ? "up" : "down"}">${mmss(Math.abs(d))} ${d < 0 ? "sooner" : "later"}</small>`;

}


// beside the player's usual buy: how many same-order players bought later, marked only when sooner or
// later than three quarters of them; without that share, the gap to their average when big enough
function buyFig(t) {

    if(!t)
        return "";
    const cls = t.early ? " up" : t.late ? " down" : "";
    if(t.share != null)
        return `<small class="vs${cls}">${Math.round((1 - t.share) * 100)}% bought later</small>`;
    return cls ? `<small class="vs${cls}">${mmss(Math.abs(t.off))} ${t.early ? "sooner" : "later"}</small>` : "";

}


// one hero's build: the items on one time line (you, same order, pros), then spikes and missing items
function buildBlock(H, I, { hero, B, pro, times: known }, compare) {

    const times = known instanceof Map ? known : new Map();
    const asks = known === "ask" ? `<p><a href="${compare}" data-turn="timing-${hero}">Compare with players of the same build</a></p>`
        : known === "asked" ? `<p class="pending">Asking when players of the same build buy these…</p>` : known === "failed" ? `<p class="none" role="status">The buy times of the same build didn't come.</p>` : "";
    const name = H(hero).name;
    const title = `${esc(name)} <small>${B.games} games · ${pct(B.wins / B.games, 0)} won · <a href="${heroLink(H, hero)}">Pro build ›</a></small>`;
    if(!B.items.length)
        return `<section class="block pbuild"><h3>${title}</h3><p class="none">No item comes back in a quarter of these ${esc(name)} games.</p></section>`;
    const proItem = (id) => pro?.items?.find((i) => i.item_id === id);
    const proT = (id) => proItem(id)?.buy_s || null;
    const end = Math.max(...B.items.map((i) => Math.max(i.time, times.get(i.item_id)?.usual || 0, proT(i.item_id) || 0))) + 60;
    const at = (t) => ((Math.min(t, end) / end) * 100).toFixed(2);
    const scale = [];
    for(let t = 600; t < end - 120; t += 600)
        scale.push(`<span style="left:${at(t)}%">${mmss(t)}</span>`);
    const line = (i, t) => {

        const p = proT(i.item_id);
        const span = t?.usual ? `<i class="span" style="left:${at(Math.min(i.time, t.usual))}%;width:${(at(Math.max(i.time, t.usual)) - at(Math.min(i.time, t.usual))).toFixed(2)}%"></i><i class="usual" style="left:${at(t.usual)}%"></i>` : "";
        return `<span class="tl">${span}${p ? `<i class="pro" style="left:${at(p)}%"></i>` : ""}<i class="you" style="left:${at(i.time)}%"></i></span>`;

    };
    const rows = B.items.map((i, n) => {

        const t = times.get(i.item_id), p = proItem(i.item_id);
        const cls = [times.has(i.item_id) && "core", t?.early && "early", t?.late && "late"].filter(Boolean).join(" ");
        return `<tr class="${cls}"><td class="no">${n + 1}</td><th scope="row"><a href="${itemLink(I, i.item_id)}">${esc(I(i.item_id).name)}</a>${line(i, t)}</th>` +
            `<td>${i.games}<small>/${B.games}</small><small class="sub">${i.typicalShare == null ? "" : i.typicalShare > 0 ? `typical ${pct(i.typicalShare, 0)}` : "typical <3%"}</small></td>` +
            `<td><b>${mmss(i.time)}</b>${buyFig(t)}</td><td>${t?.usual ? mmss(t.usual) : "–"}</td><td>${p ? mmss(p.buy_s) : "–"}</td></tr>`;

    }).join("");
    const key = `<p class="tl-key"><span><i class="you"></i>You</span><span><i class="usual"></i>Same order at your rank</span><span><i class="pro"></i>Pros</span></p>`;
    const table = key + `<div class="scroll"><table class="buys"><thead><tr><th scope="col"><span class="vh">Order</span></th><th scope="col" class="it">Item <span class="vh">and its buy times</span><span class="scale">${scale.join("")}</span></th>` +
        `<th scope="col">Games</th><th scope="col">You</th><th scope="col">Same build</th><th scope="col">Pros</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    const spikes = SPIKES.filter(([k]) => B.spikes[k] != null || pro?.spikes?.[k] != null).map(([k, label]) => {

        const me = B.spikes[k], them = pro?.spikes?.[k];
        return `<div class="fig"><dt>${label} 4.8k</dt><dd>${me != null ? mmss(me) : "–"}</dd><small>${them != null ? `pros ${mmss(them)}` : "no pro time"}</small>${me != null && them != null ? gap(me - them) : ""}</div>`;

    }).join("");
    const missing = B.missing.length
        ? `<h4>Most pros buy, you rarely do</h4><ul class="chips">${B.missing.map((i) => `<li><a href="${itemLink(I, i.item_id)}">${esc(I(i.item_id).name)}</a><small>${pct(i.buy_rate, 0)} of pros · ${mmss(i.buy_s)}</small></li>`).join("")}</ul>`
        : "";
    return `<section class="block pbuild"><h3>${title}</h3>${spikes ? `<dl class="figs three">${spikes}</dl>` : ""}${asks}${table}${missing}</section>`;

}


// the real builds that win on the hero: Eternus games and the pros' own, each with its id to copy
function winning(H, I, hero, builds) {

    const name = esc(H(hero).name);
    if(builds === undefined)
        return block(`Winning builds on ${name}`, `<p class="pending">Pulling the builds that win…</p>`);
    if(!builds?.length)
        return block(`Winning builds on ${name}`, `<p class="none">${builds ? `No build has won more than it lost in ${BUILD_MIN.eternus}+ Eternus games or ${BUILD_MIN.pro}+ pro games on ${name} this month.` : "Builds could not be loaded."}</p>`);
    const one = (b) => {

        const rate = b.wins / b.matches;
        const author = b.author ? `<a href="#/player/${b.author.id}">${esc(b.author.name)}</a>${b.author.badge >= 11 ? ` · ${esc(rankName(b.author.badge))}` : ""}` : "";
        return `<li class="wb"><p class="wb-head"><b>${esc(b.name)}</b><span class="wb-id" title="Build id: search it in the game's build browser">${esc(String(b.id))}</span>` +
            `<span class="wb-group">${b.group === "pro" ? "Pros" : "Eternus"}</span>${author ? `<span class="wb-by">${author}</span>` : ""}</p>` +
            `<p class="wb-rate"><b class="${rate >= 0.515 ? "up" : rate <= 0.485 ? "down" : ""}">${pct(rate)}</b><small>${num(b.matches)} games · ${num(b.players)} player${b.players === 1 ? "" : "s"}</small></p>` +
            (b.cats.length ? `<dl class="wb-cats">${b.cats.map((c) => `<div><dt>${esc(catName(c.name))}</dt><dd>${c.items.map((i) => `<a href="${itemLink(I, i)}">${esc(I(i).name)}</a>`).join(", ")}</dd></div>`).join("")}</dl>` : "") + `</li>`;

    };
    return block(`Winning builds on ${name}`, `<ol class="winning">${builds.map(one).join("")}</ol>`);

}
