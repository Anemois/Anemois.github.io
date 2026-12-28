// The Laning sheet: the lane score, lanes won, the lead and last hits at 9:00, what a won lane is
// worth, each of the three lanes, and the hardest and easiest lane opponents. As today's Laning tab.

import { lanes } from "../../data/playerform.js";
import { esc, pct, num, r0, dec, grade, tone, fig, figs, block, scoreBlock, callList } from "./parts.js";

const signed = (x) => (x == null ? "–" : (x >= 0 ? "+" : "−") + num(Math.abs(x)));
// won, even and lost as one ruled strip
const strip = (w, e, l) => `<span class="tri" aria-hidden="true"><i class="w" style="flex:${w}"></i><i class="e" style="flex:${e}"></i><i class="l" style="flex:${l}"></i></span>`;


export function laningSheet({ A, H }) {

    const N = lanes(A);
    if(!N.games)
        return `<p class="nothing">No lane data for these games.</p>`;
    const best = N.per.filter((x) => x.games >= 3).sort((a, b) => b.score - a.score)[0];
    // each side's bar: the player against the lane opponents, 50 = level
    const lhP = N.foeLh ? 50 + 50 * Math.tanh((N.lh - N.foeLh) / Math.max(5, N.foeLh * 0.3)) : null;
    const kaP = N.foeKa != null ? 50 + 50 * Math.tanh((N.ka - N.foeKa) / 2) : null;
    const strongLh = lhP != null && lhP >= (kaP ?? 0);
    const top = `<div class="lead">${scoreBlock(N.score, null, "Lane score")}` + figs([
        fig("Lanes won", `<span class="${tone(N.won / N.games)}">${pct(N.won / N.games, 0)}</span>`, `${N.won} W · ${N.even} E · ${N.lost} L${strip(N.won, N.even, N.lost)}`),
        fig("Lead at 9:00", `<span class="${N.lead >= 0 ? "up" : "down"}">${signed(N.lead)}</span>`, "souls, your side of the lane"),
        fig("Last hits at 9:00", dec(N.lh, 0), `lane opponents ${dec(N.foeLh, 0)}`),
        fig("Lane → win", `${N.winIfWon != null ? r0(N.winIfWon * 100) : "–"}<small>/ ${N.winIfLost != null ? r0(N.winIfLost * 100) : "–"}%</small>`, "wins after a won / lost lane"),
    ], "four") + `</div>` + callList([
        {tag: strongLh ? "Strength" : "Weak spot", text: `Last hits: ${dec(N.lh, 0)} at 9:00, lane opponents ${dec(N.foeLh, 0)}`, p: lhP, bad: !strongLh},
        {tag: strongLh ? "Weak spot" : "Strength", text: `Kills + assists: ${dec(N.ka)} at 9:00, lane opponents ${dec(N.foeKa)}`, p: kaP, bad: strongLh},
        best && {tag: "Best lane", text: `${esc(best.name)} with lane score ${r0(best.score)} in ${best.games} lanes`, p: best.score},
    ]);

    const per = N.per.map((x) => `<li><span class="who"><b>${esc(x.name)}</b>` +
        `<small>${x.games} lanes · ${x.wr != null ? pct(x.wr, 0) + " wins" : "–"} · ${x.lead != null ? signed(x.lead) : "–"} at 9:00</small>` +
        (x.heroes.length ? `<small>${x.heroes.map(([h, n]) => `${esc(H(Number(h)).name)} ${n}`).join(" · ")}</small>` : "") + `</span>` +
        `<span class="sc ${grade(x.score)}"><b>${r0(x.score)}</b><small>lane score</small></span>${strip(x.won, x.games - x.won - x.lost, x.lost)}</li>`).join("");
    const foeList = (list) => `<ol class="people">${list.map((f) => `<li><b>${esc(H(f.hero_id).name)}</b><span class="${f.lead >= 0 ? "up" : "down"}">${signed(f.lead)}</span><small>${f.games} lanes</small></li>`).join("")}</ol>`;
    const foes = N.foes.length
        ? `<div class="company">${block("Hardest lane opponents", foeList(N.foes.slice(0, 5)))}${block("Easiest lane opponents", foeList(N.foes.slice(-5).reverse()))}</div>`
        : "";
    return top + block("Your three lanes", `<ol class="lanes">${per}</ol>`) + foes;

}
