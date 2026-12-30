// When did the match turn, and by what? The stretch and the act; then the whole match in rows over one clock: the lead in souls, the
// fights, what each team took. Then what fell, one after the other, and what else the match shows.

import { esc, mmss, short } from "../../file/parts.js";
import * as sheet from "../../case.js";
import { words } from "../../sheets/pieces.js";
import { SURE } from "../../../match/mistakes.js";
import { REJUV_FOR, bestFight } from "../../../match/decided.js";
import { both, turned } from "../case.js";
import { notesOf, pct } from "../words.js";
import { TEAMS, clock, minutes, numbers } from "./pieces.js";

const signed = (x) => (x >= 0 ? "+" : "−") + short(Math.abs(x));
const slotsOf = (f) => f.list.flatMap((d) => [d.slot, d.killer]);


// the match in rows over one clock, the stretch that decided it a darker ground through all of them
function story(F, at) {

    const { graph: G, A } = F, won = A.won, T = A.turn;
    if(!G)
        return `<p class="none">No timeline in this match's data.</p>`;
    const end = G.end, X = (t) => (Math.min(t, end) / end * 100).toFixed(2), lead = G.lead.map(([t, v]) => [t, won ? -v : v]);
    const high = Math.max(1000, ...lead.map((x) => x[1])), low = Math.min(0, ...lead.map((x) => x[1])), Y = (v) => ((high - v) / (high - low) * 100).toFixed(2);
    const area = `M${X(lead[0][0])} ${Y(0)}` + lead.map(([t, v]) => `L${X(t)} ${Y(v)}`).join("") + `L${X(end)} ${Y(lead.at(-1)[1])}V${Y(0)}Z`;
    const most = lead.reduce((a, b) => (Math.abs(b[1]) > Math.abs(a[1]) ? b : a)), side = T && most[0] >= T.from && most[0] <= T.to ? Number(X(T.from)) : Number(X(most[0])), right = side > 40;
    const souls = `<div class="ms-lead"><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="${esc(TEAMS[won])}'s lead in souls over the match"><path d="${area}"/>` +
        (T ? `<clipPath id="ms-turn"><rect x="${X(T.from)}" y="0" width="${(X(T.to) - X(T.from)).toFixed(2)}" height="100"/></clipPath><path class="on" d="${area}" clip-path="url(#ms-turn)"/>` : "") + `</svg><i class="even" style="top:${Y(0)}%"></i>` +
        `<b style="${right ? `right:${(100 - side).toFixed(2)}%` : `left:${side}%`};top:${Math.min(80, Math.max(0, Number(Y(most[1])))).toFixed(1)}%">${esc(TEAMS[most[1] >= 0 ? won : 1 - won])} ${signed(Math.abs(most[1]))} at ${mmss(most[0])}</b></div>`;
    const fights = A.fights.filter((f) => f.winner != null).map((f) => {

        const says = `${mmss(f.start)}: ${TEAMS[f.winner]} won ${f.lost[1 - f.winner]} for ${f.lost[f.winner]}${f.size ? `, ${numbers(f, f.winner)}` : ""}${f.took.length ? `, then took ${f.took.map((o) => o.name).join(", ")}` : ""}`;
        const how = `class="ms-dot${f.winner === won ? " won" : ""}${f.took.length ? " took" : ""}" style="left:${X((f.start + f.end) / 2)}%;--d:${0.5 + 0.1 * Math.min(6, f.list.length)}rem" title="${esc(says)}"`, to = at.to?.(f.start - 5, "fights", slotsOf(f));
        return to ? `<a ${how} href="${esc(to)}" aria-label="${esc(says)}, on the map"></a>` : `<i ${how}></i>`;

    }).join("");
    const took = (t) => `<div class="ms-took${t === won ? " won" : ""}">` + G.ticks.filter((k) => k.k === "boss" && k.by === t).map((k) => {

        // the Rejuvenator each Mid Boss gave: from the crystals landing to the end of its three minutes
        const from = k.t + 7, to = Math.min(from + REJUV_FOR, end);
        return to > from ? `<i class="ms-rejuv" style="left:${X(from)}%;width:${(X(to) - X(from)).toFixed(2)}%" title="Rejuvenator, ${mmss(from)} to ${mmss(to)}"></i>` : "";

    }).join("") + A.objectives.filter((o) => o.by === t).map((o) => `<i class="ms-fell${o.boss ? " boss" : ""}" style="left:${X(o.t)}%" title="${esc(o.name)}, ${mmss(o.t)}"></i>`).join("") + `</div>`;
    const mid = T ? (T.from + T.to) / 2 / end * 100 : 0, over = mid > 65 ? "right:0" : mid < 35 ? "left:0" : `left:${mid.toFixed(1)}%;transform:translateX(-50%)`;
    const row = (name, html) => `<span>${name}</span>${html}`;
    return `<div class="ms-story">` + (T ? `<p class="ms-when"><span style="${over}">${T.sure === "sure" ? "Decided here" : "Largest swing"} <small>${SURE[T.sure].toLowerCase()}</small></span></p><div class="ms-ground"><i style="left:${X(T.from)}%;width:${(X(T.to) - X(T.from)).toFixed(2)}%"></i></div>` : "") +
        row("Souls lead", souls) + row("Fights won", `<div class="ms-fights">${fights}</div>`) + row(`${TEAMS[won]} took`, took(won)) + row(`${TEAMS[1 - won]} took`, took(1 - won)) + minutes(end) + `</div>` +
        `<p class="ms-key"><span><i class="ms-dot won took"></i>led to an objective</span><span><i class="ms-fell boss won"></i>Mid Boss, and how long its Rejuvenator lasts</span></p>`;

}


// everything that fell, in order, each on the side of the team that took it; beside it the heroes up on each side at that second
function fell({ objs, A }) {

    if(!objs?.any)
        return "";
    const w = A.won, side = (t) => `<b>${objs.lost[1 - t]}<small>${TEAMS[t]} took${objs.boss.some((b) => b.by === t) ? `, and ${objs.boss.filter((b) => b.by === t).length > 1 ? `${objs.boss.filter((b) => b.by === t).length} Mid Bosses` : "the Mid Boss"}` : ""}</small></b>`;
    return `<section class="block"><h3>What fell, in order <small>and the heroes up on each side, the taker's first</small></h3><div class="ms-sides">${side(w)}${side(1 - w)}</div><ol class="ms-log">${A.objectives.map((o) =>
        `<li class="${o.by === w ? "won" : ""}${o.boss ? " boss" : ""}"><span>${esc(o.name)}${o.alive ? ` <small>${o.alive[o.by]} v ${o.alive[1 - o.by]}</small>` : ""}</span><time>${mmss(o.t)}</time></li>`).join("")}</ol></section>`;

}


function notes(A, at) {

    const list = notesOf(A, { at, team: (t) => esc(TEAMS[t]) });
    return list.length ? `<section class="block"><h3>What else the match shows</h3>${list.map((x, i) => `<details class="ms-note" data-build="note-${i}"><summary><span><b>${x.title} <small>${SURE[x.sure]}</small></b><span>${x.body}</span></span></summary><p>${x.why}</p></details>`).join("")}</section>` : "";

}


export function decided(F) {

    const A = F.A, T = A.turn, w = A.won, fight = bestFight(A), at = clock(F), [act, then] = turned(A);
    const won = A.fightsWon;
    // (the stretch is what is known: the souls are counted minutes apart, and its largest fight may come late in it)
    const top = !T ? words(act, then) : `<div class="case-lead words"><b class="case-big">${mmss(T.from)} to ${mmss(T.to)}</b><p><strong>${esc(act)}</strong><span>${esc([fight?.size && numbers(fight, w), then].filter(Boolean).join(". "))}</span></p></div>`;
    const map = at.to && T ? `<p class="case-links"><a href="${esc(at.to(fight ? fight.start - 5 : T.from, "turn", fight ? slotsOf(fight) : []))}">${fight ? "The fight" : "This stretch"} on the map</a></p>` : "";
    return top + map + story(F, at) + sheet.figures([
        ...(T ? [[`+${short(T.gain)}`, "Souls won in it", `${pct(T.share)} of the winner's gain`], [signed(T.after), "Their lead after it", `${signed(T.before)} before`]] : []),
        // (known only at the samples, minutes apart)
        A.forGood && A.forGood > A.lead[1]?.[0] ? [mmss(A.forGood), "Ahead for good by", "their first lead that lasted"] : ["Start", "Ahead for good from", "never behind after it"],
        ...(A.comeback ? [[`−${short(A.comeback.down)}`, "Came back from", `at ${mmss(A.comeback.at)}`]] : []),
    ]) + both(w, [["Fights won", won[w].won, won[1 - w].won], ["Led to an objective", won[w].converted, won[1 - w].converted], ["Objectives", ...[w, 1 - w].map((t) => A.objectives.filter((o) => o.by === t && !o.boss).length)]]) + notes(A, at) + fell(F);

}
