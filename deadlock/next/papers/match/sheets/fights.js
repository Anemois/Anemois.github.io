// Who won the fights, and what did they lead to? The count, then every fight of two deaths or more in order: when, who won it, what came of it,
// and the fallen of each side. With a player picked, only the ones they were in.

import { esc, mmss } from "../../file/parts.js";
import * as sheet from "../../case.js";
import { words } from "../../sheets/pieces.js";
import { objNames } from "../words.js";
import { TEAMS, clock, median, numbers, people } from "./pieces.js";

const TRADE = 90; // an objective the losers took this soon after a fight's start was taken while it went on
const PHASES = [[0, "In lane, to 9:00"], [540, "9:00 to 20:00"], [1200, "20:00 on"]];
const phaseOf = (t) => PHASES.findLastIndex((p) => t >= p[0]);
const inIt = (P, f) => (f.who ? f.who[P.team].includes(P.slot) : f.list.some((d) => d.slot === P.slot || d.killer === P.slot));


// whose half a fight was on: where most of its placed deaths were
function halves(A) {

    const of = new Map((A.map?.deaths || []).filter((d) => d.enemyHalf != null).map((d) => [`${d.slot}:${d.t}`, d.enemyHalf ? 1 - d.team : d.team]));
    return (f) => {

        const on = f.list.map((d) => of.get(`${d.slot}:${d.t}`)).filter((x) => x != null), n = on.filter((x) => x === 1).length * 2;
        return n === on.length ? null : n > on.length ? 1 : 0;

    };

}


export function fights(F, { H, pick }) {

    const { A } = F, w = A.won ?? 0, all = A.fights.filter((f) => f.list.length >= 2), singles = A.fights.length - all.length, who = people(F, H), at = clock(F), half = halves(A);
    const me = pick ? A.players.find((P) => Number(P.account_id) === pick) : null, shown = me ? all.filter((f) => inIt(me, f)) : all;
    const won = (t, list = shown) => list.filter((f) => f.winner === t), led = (t) => won(t, all).filter((f) => f.took.length).length, open = all.filter((f) => f.winner == null).length;
    const left = `${open} of ${all.length} had no clear winner`;
    const top = () => {

        if(me) {

            const mates = median(A.players.filter((P) => P.team === me.team && P !== me).map((P) => all.filter((f) => inIt(P, f)).length));
            return sheet.lead({ value: `${shown.length}<small> of ${all.length}</small>`, word: `Fights ${who.of(me.slot).name} was in`, note: `${won(me.team).length} won, ${won(1 - me.team).length} lost. A teammate's usual: ${mates ?? "–"}`, art: H(me.hero_id).card || "" });

        }
        const n = [won(w).length, won(1 - w).length], more = n[1] > n[0] ? 1 : 0, side = more ? 1 - w : w;
        return n[0] === n[1] ? words(n[0] ? `${n[0]} fight${n[0] === 1 ? "" : "s"} each` : "No fight had a winner", left) : sheet.lead({ value: `${n[more]}<small> to ${n[1 - more]}</small>`, word: `${TEAMS[side]} won more fights`, note: left });

    };
    const fallen = (f, t) => `<p class="ms-fallen${t === w ? "" : " lost"}">${f.list.filter((d) => d.team === t).map((d) => {

        const p = who.of(d.slot), k = who.of(d.killer);
        return `<span${me && d.slot === me.slot ? ` class="on"` : ""} title="${esc(p?.h.name || "A hero")} died ${mmss(d.t)}${k ? `, killed by ${esc(k.h.name)}` : ""}">${sheet.face(p?.h.icon, 36)}</span>`;

    }).join("") || "<small>nobody</small>"}</p>`;
    const row = (f) => {

        const x = f.winner, traded = x == null ? [] : A.objectives.filter((o) => o.by === 1 - x && o.t >= f.start && o.t <= f.start + TRADE), on = half(f);
        const there = [f.size?.[0] && f.size?.[1] ? numbers(f, x ?? w) : "", on == null ? "" : `on ${TEAMS[on]}'s half`].filter(Boolean).join(", ");
        const after = [f.took.length && `Then took ${objNames(f.took)}`, traded.length && `${TEAMS[1 - x]} took ${objNames(traded)} meanwhile`].filter(Boolean).join(". ");
        return `<li class="${x == null ? "even" : x === w ? "won" : "lost"}"><b class="t">${at(f.start, "fights", f.list.flatMap((d) => [d.slot, d.killer]))}</b><div><b>${x == null ? `No winner, ${f.lost[1 - w]} for ${f.lost[w]}` : `${TEAMS[x]} won ${f.lost[1 - x]} for ${f.lost[x]}`}</b>` +
            `${there ? `<small>${there}</small>` : ""}${after ? `<span>${after}</span>` : ""}</div>${fallen(f, w)}${fallen(f, 1 - w)}</li>`;

    };
    const part = (i) => {

        const list = shown.filter((f) => phaseOf(f.start) === i);
        return list.length ? `<h4>${PHASES[i][1]} <small>${list.length} fight${list.length === 1 ? "" : "s"}</small></h4><ol class="ms-fightlist">${list.map(row).join("")}</ol>` : "";

    };
    return top() + sheet.figures([...[w, 1 - w].map((t) => [`${led(t)} of ${won(t, all).length}`, "Led to an objective", `the fights ${TEAMS[t]} won`]), [singles, "Single kills", "not in the list"]], true) +
        `<section class="block"><h3>Every fight</h3><p class="ms-heads"><span>${TEAMS[w]}'s dead</span><span>${TEAMS[1 - w]}'s dead</span></p>${shown.length ? PHASES.map((_, i) => part(i)).join("") : `<p class="none">${me ? "They were in no fight of two deaths or more." : "No fight of two deaths or more."}</p>`}</section>`;

}
