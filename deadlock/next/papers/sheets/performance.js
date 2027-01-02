// What are they good at, and what not? Nine stats on one scale against typical players of the same heroes, the strongest first.

import { esc, pct, r0, dec, day, sgnNum, verdict, avg, fmt, block, num } from "../file/parts.js";
import * as sheet from "../case.js";
import { places, lengths } from "../file/case.js";

const TYPICAL = "Typical player 50";
const games = (n) => `${n} game${n === 1 ? "" : "s"}`;


// the score of every game, and what it comes to (on two pages the left one has it)
function scores(A) {

    const g = A.scored.slice().reverse();
    if(g.length < 3)
        return "";
    const best = g.reduce((a, b) => (b.score > a.score ? b : a)), c = A.change;
    const turn = c == null ? "" : ` <small>last 10 games ${Math.abs(c) < 0.05 ? "as before" : `${dec(Math.abs(c))} ${c > 0 ? "better" : "worse"} than before`}</small>`;
    return block(`Score per game${turn}`, sheet.bars(g.map((x) => ({ v: x.score, won: x.r.won, title: `${day(x.r.start_time)}, ${x.r.won ? "won" : "lost"}, score ${r0(x.score)}` })),
        `Score per game, oldest first, the best ${r0(best.score)}`, [day(g[0].r.start_time), `dark: won, pale: lost. Best: ${r0(best.score)}, ${day(best.r.start_time)}`, day(g.at(-1).r.start_time)]));

}


// `patches`: [{t, title}] or as the API gives it. The score under each balance patch, the newest first
function byPatch(A, patches) {

    const list = (Array.isArray(patches) ? patches : []).map((p) => ({ t: p.t ?? Date.parse(p.pub_date) / 1000, title: p.title || "" })).filter((p) => isFinite(p.t)).sort((a, b) => a.t - b.t);
    if(!list.length || A.scored.length < 5)
        return "";
    const groups = list.map((p, i) => ({ ...p, games: A.scored.filter((g) => g.r.start_time >= p.t && (i === list.length - 1 || g.r.start_time < list[i + 1].t)) })).filter((p) => p.games.length)
        .map((p) => ({ ...p, score: avg(p.games.map((g) => g.score)), won: p.games.filter((g) => g.r.won).length / p.games.length }));
    if(groups.length < 2)
        return "";
    const shown = groups.slice(-6);
    return block("Patch by patch", sheet.scale(shown.map((p, i) => ({ name: `${day(p.t)}${i === shown.length - 1 ? ", now" : /hero|major|big/i.test(p.title) ? ", big update" : ""}`, v: p.score,
        sub: `${games(p.games.length)}, ${pct(p.won, 0)} won${i ? `, ${sgnNum(p.score - shown[i - 1].score)}` : ""}` })).reverse(), TYPICAL));

}


function byHero(A, H) {

    const list = A.heroes.filter((h) => h.score != null).slice(0, 20);
    return block("Score by hero", list.length ? sheet.scale(list.map((h) => ({ name: H(h.hero_id).name, sub: `${games(h.games)}, ${pct(h.wins / h.games, 0)} won`, face: H(h.hero_id).icon || "", v: h.score, key: `form-${h.hero_id}`,
        more: sheet.figures([[esc(verdict(h.score)), "In a word", `${h.wins} won, ${h.games - h.wins} lost`], ...(h.place != null ? [[dec(h.place), "Average place", "of 12 players"]] : []),
            ...(h.best ? [[r0(h.best.p), "Best at", h.best.label]] : []), ...(h.worst ? [[r0(h.worst.p), "Weakest at", h.worst.label]] : [])]) +
            (h.recent.length > 2 ? `<h4>Last ${h.recent.length} games</h4>${sheet.bars(h.recent.slice().reverse().map(([s, w]) => ({ v: s, won: w, title: `${w ? "won" : "lost"}, score ${r0(s)}` })), "Score per game, oldest first", ["oldest", "newest"])}` : "") })), TYPICAL, { cls: "broad" }) : "");

}


export function performance({ A, H, P, patches = [] }) {

    const all = A.profile.slice().sort((a, b) => b.p - a.p), best = all[0], last = all.at(-1), wait = P.waits.has("lobbies") ? "…" : "–";
    if(!best)
        return `<p class="nothing">None of these games can be scored.</p>`;
    return sheet.lead({ value: r0(best.p), word: `Best at ${best.label.toLowerCase()}`, note: `better than ${r0(best.p)}% of games on the same heroes${last === best ? "" : `. Weakest: ${last.label.toLowerCase()}, ${r0(last.p)}`}` }) +
        sheet.scale(all.map((M) => ({ name: M.label, sub: `${fmt(M, M.value)} ${M.sub}, typical ${fmt(M, M.typical)}`, v: M.p })), TYPICAL, { cls: "wide" }) +
        sheet.figures([
            [r0(A.score), "Score", verdict(A.score)], [r0(A.scoreWin), "In wins", `${num(A.games.filter((g) => g.r.won).length)} games`], [r0(A.scoreLoss), "In losses", `${num(A.games.filter((g) => !g.r.won).length)} games`],
            [A.place != null ? dec(A.place) : wait, "Average place", `of 12, MVP ${A.mvp} time${A.mvp === 1 ? "" : "s"}`],
        ]) + `<div class="alone">${scores(A)}</div>` + byHero(A, H) + byPatch(A, patches) + places(A) + lengths(A);

}
