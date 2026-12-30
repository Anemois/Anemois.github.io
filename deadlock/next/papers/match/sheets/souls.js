// Who earned the most, and from when? Souls a minute of all twelve against the lobby's middle, everyone's souls over the game, the lanes at 9:00.
// With a player picked: their line, their lane's opponents, and their buys against others who bought in the same order.

import { esc, itemLink, mmss, num, short } from "../../file/parts.js";
import * as sheet from "../../case.js";
import { more } from "../../sheets/pieces.js";
import { ITEM_OFF } from "../../../match/souls.js";
import { LANE_BIG } from "../../../match/lanes.js";
import { LANES } from "../../../data/matchfile.js";
import { TEAMS, beside, inks, median, minutes, people } from "./pieces.js";

const place = (n) => n + (["st", "nd", "rd"][n - 1] || "th");
const apart = (s) => `${s < 0 ? "−" : "+"}${mmss(Math.abs(s))}`;

export const richest = (E) => E.players.reduce((a, P) => ((P.whole ?? -1) > (a?.whole ?? -1) ? P : a), null);


// a value on a [time, value] line, straight between its points
function lineAt(line, t) {

    const i = line.findIndex((x) => x[0] >= t), [b, vb] = line[i < 0 ? line.length - 1 : i], [a, va] = line[Math.max(0, i - 1)];
    return i > 0 && b > a ? va + (vb - va) * (t - a) / (b - a) : vb;

}


// Everyone's souls over the game, one of them dark with their dearer items and deaths on it, the others of their lane dashed
function graph(E, me, picked, who, I) {

    const top = Math.max(1000, ...E.players.flatMap((P) => P.line.map((x) => x[1]))), X = (t) => (Math.min(t, E.dur) / E.dur * 100).toFixed(2), Y = (v) => ((1 - v / top) * 100).toFixed(2);
    const foe = (P) => picked && P.team !== me.team && me.lane != null && P.lane === me.lane, order = [...E.players.filter((P) => P !== me && !foe(P)), ...E.players.filter(foe), me];
    const step = [2000, 5000, 10000, 20000, 25000, 50000].find((s) => top / s <= 4) || 100000, marks = Array.from({ length: Math.floor((top - 1) / step) }, (_, i) => (i + 1) * step);
    const lines = order.map((P) => `<path class="${P === me ? "on" : foe(P) ? "foe" : ""}" d="${P.line.map(([t, v], i) => `${i ? "L" : "M"}${X(t)} ${Y(v)}`).join("")}"><title>${esc(who.of(P.slot).h.name)}: ${short(P.line.at(-1)[1])}</title></path>`).join("");
    const on = !picked ? "" : me.deaths.map((t) => `<i class="died" style="left:${X(t)}%;top:${Y(lineAt(me.line, t))}%" title="Died ${mmss(t)}"></i>`).join("") +
        me.items.filter((x) => x.cost >= LANE_BIG && x.t <= E.dur).map((x) => `<i class="buy" style="left:${X(x.t)}%;top:${Y(lineAt(me.line, x.t))}%" title="${esc(I(x.id).name)}, ${mmss(x.t)}"></i>`).join("");
    const key = !picked ? "" : `<p class="ms-key"><span><i class="buy"></i>an item at 3,200 or more</span>${me.deaths.length ? `<span><i class="died"></i>a death</span>` : ""}${E.players.some(foe) ? `<span><i class="foe"></i>their lane's opponents</span>` : ""}</p>`;
    return `<section class="block"><h3>Souls over the game <small>the dark line: ${esc(who.of(me.slot).name)}, ${short(me.line.at(-1)[1])}</small></h3><div class="ms-souls"><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Each hero's souls over the game">${lines}</svg>` +
        `${marks.map((v) => `<span style="top:${Y(v)}%">${v / 1000}k</span>`).join("")}${on}</div>${minutes(E.dur)}${key}</section>`;

}


// every stretch beside the whole game, with the place among all twelve and each team's middle
function table(E, who) {

    const heads = [...E.stretches.map((x) => x.label.replace("–", " to ")), "Game"], val = (P, i) => (i < E.stretches.length ? P.rates[i] : P.whole);
    const side = (t) => `<tbody><tr><th scope="row" class="team">${TEAMS[t]}</th>${heads.map((_, i) => `<td>${num(E.teamMedian[i][t])}<small>median</small></td>`).join("")}</tr>${E.players.filter((P) => P.team === t).sort((a, b) => (b.whole ?? -1) - (a.whole ?? -1)).map((P) =>
        `<tr><th scope="row">${esc(who.of(P.slot).name)}</th>${heads.map((_, i) => (val(P, i) == null ? "<td>–</td>" : `<td class="${P.mark[i]}">${num(val(P, i))}<small>${place(P.place[i])}</small></td>`)).join("")}</tr>`).join("")}</tbody>`;
    return `<table class="ms-table"><thead><tr><th scope="col">Souls a minute</th>${heads.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead>${side(E.won)}${side(1 - E.won)}</table>`;

}


// what one hero had at 9:00, and their first dear item beside its usual time
function laner(L, p, I) {

    const b = L.big, off = b?.off != null && Math.abs(b.off) >= Math.max(ITEM_OFF[0], ITEM_OFF[1] * b.usual) ? (b.off < 0 ? ", early" : ", late") : "";
    return `<li class="${p.lost ? "lost" : ""}">${sheet.face(p.h.icon, 44)}<span><b>${esc(p.name)}</b><small>${esc(beside(p, TEAMS[p.team]))}</small></span><strong>${num(L.souls)}</strong>` +
        `<p>${L.possible ? `${num(L.lh)} of ${num(L.possible)} last hits` : `${num(L.lh)} last hits`}, ${num(L.denies)} denied, ${L.deaths} death${L.deaths === 1 ? "" : "s"}` +
        `${b ? `. <a href="${itemLink(I, b.id)}">${esc(I(b.id).name)}</a> at ${mmss(b.t)}${b.off == null ? "" : `, ${apart(b.off)} against usual${off}`}` : ". No item at 3,200 or more"}</p></li>`;

}


function lanes(list, who, I, won) {

    if(!list?.length)
        return "";
    const w = won ?? 0, ahead = (x) => (w ? -x.lead : x.lead), most = Math.max(1000, ...list.map((x) => Math.abs(x.lead)));
    return `<section class="block"><h3>Who won the lanes <small>souls ahead at 9:00</small></h3>${sheet.scale(list.map((x) => {

        const race = !x.race ? "" : x.race.team == null ? `First items at 3,200 or more ${x.race.by < 1 ? "at the same time" : `${Math.round(x.race.by)} s apart`}` : `${TEAMS[x.race.team]} had the first item at 3,200 or more, ${mmss(x.race.by)} sooner`;
        return { name: `${LANES[x.lane] || x.lane} lane`, sub: x.lead ? TEAMS[x.lead > 0 ? 0 : 1] : "Even", v: 50 + 50 * ahead(x) / most, says: x.lead ? `+${short(Math.abs(x.lead))}` : "0", key: `lane-${x.lane}`,
            more: `${race ? `<p class="by">${race}</p>` : ""}<ul class="ms-laners">${x.heroes.map((L) => laner(L, who.of(L.slot), I)).join("")}</ul>` };

    }), "Even", { even: true, ends: [TEAMS[1 - w], TEAMS[w]], cls: "broad roomy" })}</section>`;

}


// The picked player's buys in order. The dearer ones beside the usual time of players who bought in the same order
function buys(me, name, I, waits) {

    if(!me.items.length)
        return "";
    const big = me.items.filter((x) => x.cost >= LANE_BIG), known = big.filter((x) => x.off != null), end = Math.max(1, ...big.map((x) => Math.max(x.t, x.usual || 0))) * 1.03;
    const row = (x) => `<li class="${x.late ? "late" : ""}"><a href="${itemLink(I, x.id)}">${sheet.goods(I(x.id), 44)}<span><b>${esc(I(x.id).name)}</b><small>${mmss(x.t)}${x.sold ? `, sold ${mmss(x.sold)}` : ""}</small></span></a>` +
        `<i class="ms-time">${x.usual ? `<i style="left:${Math.min(x.t, x.usual) / end * 100}%;width:${Math.abs(x.t - x.usual) / end * 100}%"></i><u style="left:${x.usual / end * 100}%"></u>` : ""}<b style="left:${x.t / end * 100}%"></b></i>` +
        `<span class="says">${x.share != null ? `<strong>${Math.round((1 - x.share) * 100)}%</strong><small>bought it later, usual ${mmss(x.usual)}</small>` : x.off != null ? `<strong>${apart(x.off)}</strong><small>usual ${mmss(x.usual)}</small>` : `<small>${waits ? "…" : "no usual time"}</small>`}</span></li>`;
    return `<section class="block"><h3>When ${esc(name)} bought <small>red: the usual time in the same order</small></h3>` + (known.length ? sheet.figures([[known.filter((x) => x.early).length, "Sooner than most", `of ${known.length} items at 3,200 or more`], [known.filter((x) => x.late).length, "Later than most", `of ${known.length} items at 3,200 or more`]], true) : "") +
        (big.length ? `<ol class="ms-buys">${big.map(row).join("")}</ol>` : "") + more("buys", `All ${me.items.length} items in order`, sheet.shelf(me.items.map((x) => ({ it: I(x.id), href: itemLink(I, x.id), note: mmss(x.t) + (x.sold ? `, sold ${mmss(x.sold)}` : ""), sold: !!x.sold })))) + `</section>`;

}


export function souls(F, { H, I, pick, to }) {

    const { E } = F, who = people(F, H), picked = pick ? E.players.find((P) => Number(P.account_id) === pick) : null, me = picked || richest(E) || E.players[0], p = who.of(me.slot), last = E.stretches.length;
    const mid = median(E.players.map((P) => P.whole)) || 1, list = E.players.slice().sort((a, b) => (b.whole ?? -1) - (a.whole ?? -1));
    // as far as the one furthest from the middle, in steps of 200
    const reach = Math.max(200, Math.ceil(Math.max(...list.map((P) => Math.abs((P.whole ?? mid) - mid))) / 200) * 200);
    const row = (P) => {

        const x = who.of(P.slot);
        return { name: x.name, sub: beside(x, P.left != null && P.whole == null ? `left at ${mmss(P.left)}` : LANES[P.lane] ? `${LANES[P.lane]} lane` : ""), face: x.h.icon || "", v: P.whole == null ? null : 50 + (P.whole - mid) / reach * 50, says: num(P.whole), href: P.account_id ? to("souls", Number(P.account_id)) : "", on: P === picked };

    };
    return sheet.lead({ value: num(me.whole), word: !picked ? `${p.name} earned most` : me.place[last] ? `${p.name}, ${place(me.place[last])} of ${E.counted[last]}` : p.name, note: `souls a minute, ${short(me.line.at(-1)[1])} in all. The middle player earned ${num(mid)} a minute`, art: p.h.card || "" }) +
        (picked ? graph(E, me, true, who, I) + buys(me, p.name, I, F.group && !me.told) : "") +
        (picked ? `<section class="block"><h3>Souls a minute</h3>` : "") + sheet.scale(list.map(row), `Middle player ${num(mid)}`, { even: true, ends: [num(Math.max(0, mid - reach)), num(mid + reach)], cls: "broad roomy" }) + more("stretches", "Lane, middle and end of the game apart", table(E, who)) + (picked ? "</section>" : graph(E, me, false, who, I)) + lanes(F.lanes, who, I, F.won);

}
