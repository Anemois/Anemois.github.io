// What would win them more games? The stat that differs most between their wins and losses, all of them on one scale, then the
// mistakes that come back and the deaths. `extra` (data/playerextra.js): {repeats, timing}; the timing is "ask" until the reader
// wants it (up to 36 slow lookups), "asked" on its way, "failed", null when too few items are known, or {later}.

import { deathsAndSwings } from "../../data/playerform.js";
import { fileAddress } from "../../data/playerfile.js";
import { esc, pct, num, short, dec, day, fmt, r0, block } from "../file/parts.js";
import * as sheet from "../case.js";
import { words, pairs } from "./pieces.js";

const SPANS = ["0 to 10 min", "10 to 20", "20 to 30", "30 and on"];
const REPEAT = {
    "unspent": ["Died with souls unspent", "Stop at a shop before a fight; unspent souls add no power."],
    "lane": ["Behind in lane at 9:00", "Last-hit and deny first; trade only when it costs the enemy a wave."],
    "farm": ["Farmed less than the team", "Push the wave, then clear the nearest camp before the next one arrives."],
    "dead-objective": ["Dead when an objective fell", "Back off before the enemy's push reaches the objective."],
};


// wins beside losses, the widest gap first
function gaps(A) {

    const rows = A.profile.filter((M) => M.pWin != null && M.pLoss != null).sort((a, b) => (b.pWin - b.pLoss) - (a.pWin - a.pLoss));
    return pairs(rows.map((M) => ({ name: M.label, sub: M.sub, win: M.pWin, loss: M.pLoss, says: [fmt(M, M.vWin), fmt(M, M.vLoss)] })), "Typical player");

}


function lever(D, A) {

    const L = D.lever, won = A.games.filter((g) => g.r.won).length;
    if(!L || !won || won === A.games.length)
        return words(won ? "Only wins here" : "Only losses here", `${A.games.length} game${A.games.length === 1 ? "" : "s"}, so there is nothing to hold them against`);
    return words(L.low ? "Die less" : `More ${L.label.toLowerCase()}`, `is what sets their wins apart: ${fmt(L, L.vWin)} ${L.sub} when they win, ${fmt(L, L.vLoss)} when they lose`) + gaps(A);

}


// the mistakes that come back across the newest games, with what they cost and the worst one; and in plain words, when none does
function repeats(R, H, P) {

    const list = R.list.filter((k) => REPEAT[k.key] && k.games >= 2).slice(0, 5);
    if(R.games < 5)
        return "";
    if(!list.length)
        return block(`Mistakes that repeat <small>last ${R.games} games</small>`, `<p>None. We looked for four in every game: ${Object.values(REPEAT).map((x) => x[0].charAt(0).toLowerCase() + x[0].slice(1)).join(", ")}. No one of them came up twice.</p>`);
    const cost = (k) => (k.costPerGame >= 50 ? `, about ${short(Math.round(k.costPerGame / 50) * 50)} souls a game` : "");
    return block(`Mistakes that repeat <small>last ${R.games} games</small>`, sheet.scale(list.map((k) => ({ name: REPEAT[k.key][0], sub: `${k.games} of ${R.games} games${cost(k)}`, v: k.share * 100, says: pct(k.share, 0), key: `mistake-${k.key}`,
        more: `<p>${esc(REPEAT[k.key][1])}</p>` + (k.worst ? `<p class="case-links"><a href="#/match/${k.worst.match_id}?tab=mistakes&amp;p=${P.id}">The worst one: ${esc(H(k.worst.hero_id).name)}, ${esc(day(k.worst.start_time))}</a></p>` : "") })), "", { cls: "long" }));

}


function deaths(D) {

    return block("Deaths", sheet.figures([
        [dec(D.deaths), "Deaths a game", D.typicalDeaths != null ? `typical ${dec(D.typicalDeaths)} on their heroes` : ""], [dec(D.deathsWin), "In wins", "a game"], [dec(D.deathsLoss), "In losses", "a game"],
        [num(D.soulsLost), "Souls lost to death", D.soulsLostShare != null ? `a game, ${pct(D.soulsLostShare, 0)} of their souls` : "a game"],
    ]) + (D.deathCount ? `<h4>When they die <small>${num(D.deathCount)} deaths</small></h4>` + sheet.columns(D.minutes.map((n, i) => ({ n, label: SPANS[i], sub: pct(n / D.deathCount, 0), on: n === Math.max(...D.minutes) }))) : ""));

}


function killers(A, H) {

    const by = new Map();
    for(const g of A.games)
        for(const d of g.deaths)
            if(d.killer) {

                const k = by.get(d.killer) || by.set(d.killer, { n: 0, games: new Set() }).get(d.killer);
                k.n++;
                k.games.add(g.r.match_id);

            }
    const list = [...by].sort((a, b) => b[1].n - a[1].n).slice(0, 6);
    return list.length ? block("Who kills them", sheet.scale(list.map(([h, k]) => ({ name: H(h).name, sub: `in ${k.games.size} game${k.games.size === 1 ? "" : "s"}`, face: H(h).icon || "", v: k.n / list[0][1].n * 100, says: k.n })), "")) : "";

}


const swings = (D) => (D.swingGames ? block(`Games that turned <small>of ${D.swingGames}</small>`, sheet.figures([[D.thrown, "Thrown away", "lost with a lead of 10k souls"], [D.turned, "Turned around", "won from 10k souls down"]])) : "");


// whether their core items come sooner than others' who buy the same ones, in each of its states
function timing(T, P, state) {

    if(!T)
        return "";
    return block("Are their items on time?", T.later != null ? sheet.scale([{ name: "Core items", sub: `sooner than ${r0(T.later * 100)}% with the same build`, v: T.later * 100 }], "Typical player 50", { cls: "long" })
        : T === "ask" ? `<p class="case-links"><a href="${fileAddress(P.id, { ...state, timing: true })}" data-turn="timing">Compare with players of the same build</a></p>`
        : T === "asked" ? `<p class="pending">Asking when players of the same build buy their items</p>` : `<p class="none" role="status">The buy times of the same build didn't come.</p>`);

}


export function analysis({ A, H, P, state, extra }) {

    const D = deathsAndSwings(A);
    return lever(D, A) + repeats(extra.repeats, H, P) + deaths(D) + killers(A, H) + swings(D) + timing(extra.timing, P, state);

}
