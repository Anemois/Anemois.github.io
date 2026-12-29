// Do they win their lane? The lane score against an even lane, each of the three lanes, and who beats them there.

import { lanes } from "../../data/playerform.js";
import { esc, pct, num, r0, dec, block } from "../file/parts.js";
import * as sheet from "../case.js";

const signed = (x) => (x == null ? "–" : (x >= 0 ? "+" : "−") + num(Math.abs(x)));
const ahead = (x) => (x == null ? "" : `${num(Math.abs(x))} souls ${x >= 0 ? "ahead" : "behind"}`);
const count = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;


// a lane's own story: how often it was won, what came of it, and on whom
const under = (x, H) => sheet.figures([
    [x.won, "Won", `of ${count(x.games, "lane")}`], [x.games - x.won - x.lost, "Even", "under 500 souls apart"], [x.lost, "Lost", x.lead == null ? "" : `${ahead(x.lead)} at 9:00`], [x.wr != null ? pct(x.wr, 0) : "–", "Games won", "after this lane"],
]) + (x.heroes.length ? `<ul class="case-who">${x.heroes.map(([h, n]) => `<li>${sheet.face(H(Number(h)).icon, 36)}<span>${esc(H(Number(h)).name)} <small>${count(n, "game")}</small></span></li>`).join("")}</ul>` : "");


// the heroes met twice or more, from the one who gets furthest ahead of them to the one they beat most: souls at 9:00
function opponents(N, H) {

    const list = N.foes.length > 10 ? [...N.foes.slice(0, 5), ...N.foes.slice(-5)] : N.foes;
    if(!list.length)
        return "";
    const most = Math.max(...list.map((f) => Math.abs(f.lead)), 1);
    return block("Hardest and easiest opponents <small>souls ahead at 9:00</small>", sheet.scale(list.map((f) => ({ name: H(f.hero_id).name, sub: count(f.games, "lane"), face: H(f.hero_id).icon || "", v: 50 + 50 * f.lead / most, says: signed(f.lead) })), "Even", { even: true, cls: "roomy" }));

}


export function laning({ A, H }) {

    const N = lanes(A);
    if(!N.games)
        return `<p class="nothing">No lane data for these games.</p>`;
    const word = N.score >= 54 ? "Ahead in lane" : N.score <= 46 ? "Behind in lane" : "Even in lane";
    const after = [["After a won lane", N.winIfWon, N.won], ["After a lost lane", N.winIfLost, N.lost]].filter(([, rate]) => rate != null);
    return sheet.lead({ value: r0(N.score), word, note: `won ${N.won} of ${count(N.games, "lane")}, ${ahead(N.lead)} at 9:00` }) +
        sheet.scale(N.per.map((x) => ({ name: `${x.name} lane`, sub: x.games ? `won ${x.won} of ${x.games}` : "never played", v: x.games ? x.score : null, key: `lane-${x.id}`, more: x.games ? under(x, H) : "" })), "Even lane 50") +
        sheet.figures([
            [pct(N.won / N.games, 0), "Lanes won", `${N.won} won, ${N.even} even, ${N.lost} lost`], [signed(N.lead), "Souls at 9:00", "their side of the lane"],
            [dec(N.lh, 0), "Last hits at 9:00", `opponents ${dec(N.foeLh, 0)}`], [dec(N.ka), "Kills and assists", `at 9:00, opponents ${dec(N.foeKa)}`],
        ]) + opponents(N, H) +
        (after.length ? block("What the lane is worth", sheet.scale(after.map(([name, rate, n]) => ({ name, sub: count(n, "game"), v: sheet.onRates(rate, 0.3), says: pct(rate, 0) })), "Even 50%", { ...sheet.evenly(0.3), even: true, cls: "roomy" })) : "");

}
