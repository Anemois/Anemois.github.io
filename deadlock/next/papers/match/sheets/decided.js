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


// Marks in one row that would lie over each other, moved aside by as little as it takes: how many px each goes to the side, on a wide sheet
// (`--w`) and on a phone's (`--n`). `list`: [where, 0 to 100, width in px], in order of time
const ROW = { w: 520, n: 258 }, GAP = 1;
export function aside(list, row) {

    const at = list.map(([x, wide]) => x / 100 * row);
    // those that touch are one heap, which stays round its own middle
    let heaps = list.map(([, wide], i) => ({ from: i, to: i, wide, mid: at[i] }));
    for(let again = true; again;) {

        again = false;
        heaps = heaps.reduce((out, h) => {

            const last = out.at(-1), low = (x) => Math.max(0, Math.min(row - x.wide, x.mid - x.wide / 2));
            if(!last || low(last) + last.wide + GAP <= low(h))
                return [...out, h];
            const n = last.to - last.from + 1, m = h.to - h.from + 1;
            again = true;
            out[out.length - 1] = { from: last.from, to: h.to, wide: last.wide + GAP + h.wide, mid: (last.mid * n + h.mid * m) / (n + m) };
            return out;

        }, []);

    }
    return heaps.flatMap((h) => {

        let x = Math.max(0, Math.min(row - h.wide, h.mid - h.wide / 2));
        return list.slice(h.from, h.to + 1).map(([, wide], i) => {

            const by = x + wide / 2 - at[h.from + i];
            x += wide + GAP;
            return by;

        });

    });

}
const places = (list) => {

    const wide = aside(list, ROW.w), narrow = aside(list, ROW.n);
    return list.map(([x], i) => `left:${x.toFixed(2)}%;--w:${wide[i].toFixed(1)}px;--n:${narrow[i].toFixed(1)}px`);

};


// the match in rows over one clock, the stretch that decided it a darker ground through all of them
function story(F, at) {

    const { graph: G, A } = F, won = A.won, T = A.turn;
    if(!G)
        return `<p class="none">No timeline in this match's data.</p>`;
    const end = G.end, X = (t) => (Math.min(t, end) / end * 100).toFixed(2), lead = G.lead.map(([t, v]) => [t, won ? -v : v]);
    const high = Math.max(1000, ...lead.map((x) => x[1])), low = Math.min(0, ...lead.map((x) => x[1])), Y = (v) => ((high - v) / (high - low) * 100).toFixed(2);
    const area = `M${X(lead[0][0])} ${Y(0)}` + lead.map(([t, v]) => `L${X(t)} ${Y(v)}`).join("") + `L${X(end)} ${Y(lead.at(-1)[1])}V${Y(0)}Z`;
    const most = lead.reduce((a, b) => (Math.abs(b[1]) > Math.abs(a[1]) ? b : a));
    const souls = `<div class="ms-lead"><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="${esc(TEAMS[won])}'s lead in souls over the match"><path d="${area}"/>` +
        (T ? `<clipPath id="ms-turn"><rect x="${X(T.from)}" y="0" width="${(X(T.to) - X(T.from)).toFixed(2)}" height="100"/></clipPath><path class="on" d="${area}" clip-path="url(#ms-turn)"/>` : "") + `</svg><i class="even" style="top:${Y(0)}%"></i>` +
        `<i class="most" style="left:${X(most[0])}%;top:${Y(most[1])}%"></i></div>`;
    // a bar a fight: up for the winner's, down for the other side's, as high as heroes fell in it; full where it led to an objective
    const pos = (t) => Number(X(t)), all = A.fights.filter((f) => f.winner != null), spots = [won, 1 - won].map((t) => all.filter((f) => f.winner === t)).map((list) => places(list.map((f) => [pos((f.start + f.end) / 2), 7])));
    const seen = [0, 0], fights = all.map((f) => {

        const says = `${mmss(f.start)}: ${TEAMS[f.winner]} won ${f.lost[1 - f.winner]} for ${f.lost[f.winner]}${f.size ? `, ${numbers(f, f.winner)}` : ""}${f.took.length ? `, then took ${f.took.map((o) => o.name).join(", ")}` : ""}`;
        const row = f.winner === won ? 0 : 1, how = `class="ms-bar${row ? "" : " won"}${f.took.length ? " took" : ""}" style="${spots[row][seen[row]++]};--h:${Math.min(1, 0.25 + 0.094 * f.list.length).toFixed(2)}" title="${esc(says)}"`, to = at.to?.(f.start - 5, "fights", slotsOf(f));
        return to ? `<a ${how} href="${esc(to)}" aria-label="${esc(says)}, on the map"></a>` : `<i ${how}></i>`;

    }).join("");
    const took = (t) => {

        // the Mid Boss has a line of its own under the others, and on it the Rejuvenator he gave: from the crystals landing to the end of its three minutes
        const boss = G.ticks.filter((k) => k.k === "boss" && k.by === t).map((k) => {

            const from = k.t + 7, to = Math.min(from + REJUV_FOR, end);
            return to > from ? `<i class="ms-rejuv" style="left:${X(from)}%;width:${(X(to) - X(from)).toFixed(2)}%" title="Rejuvenator, ${mmss(from)} to ${mmss(to)}"></i>` : "";

        }).join(""), mine = A.objectives.filter((o) => o.by === t), rows = [mine.filter((o) => !o.boss), mine.filter((o) => o.boss)];
        return `<div class="ms-took${t === won ? " won" : ""}${rows[1].length ? " two" : ""}">${boss}${rows.map((list, i) => {

            const at = places(list.map((o) => [pos(o.t), i ? 15 : 3]));
            return list.map((o, k) => `<i class="ms-fell${i ? " boss" : ""}" style="${at[k]}" title="${esc(o.name)}, ${mmss(o.t)}"></i>`).join("");

        }).join("")}</div>`;

    };
    const mid = T ? (T.from + T.to) / 2 / end * 100 : 0, over = mid > 65 ? "right:0" : mid < 35 ? "left:0" : `left:${mid.toFixed(1)}%;transform:translateX(-50%)`;
    const row = (name, html) => `<span>${name}</span>${html}`;
    return `<div class="ms-story">` + (T ? `<p class="ms-when"><span style="${over}">${T.sure === "sure" ? "Decided here" : "Largest swing"} <small>${SURE[T.sure].toLowerCase()}</small></span></p><div class="ms-ground"><i style="left:${X(T.from)}%;width:${(X(T.to) - X(T.from)).toFixed(2)}%"></i></div>` : "") +
        row(`Souls lead<small>${esc(TEAMS[most[1] >= 0 ? won : 1 - won])} ${signed(Math.abs(most[1]))} at ${mmss(most[0])}</small>`, souls) + row("Fights won", `<div class="ms-fights" data-near="x">${fights}</div>`) + row(`${TEAMS[won]} took`, took(won)) + row(`${TEAMS[1 - won]} took`, took(1 - won)) + minutes(end) + `</div>` +
        `<p class="ms-key"><span><i class="ms-bar won took"></i>led to an objective</span><span><i class="ms-bar won"></i>didn't</span><span><i class="ms-fell boss won"></i>Mid Boss, and how long its Rejuvenator lasts</span></p>`;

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
