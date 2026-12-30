// Which heroes do they win with? Every hero of the match history on one scale of win rates; under each, folded, how they play it.

import { esc, pct, num, dec, kda, short, mmss, day, matchLink, heroLink, r0, block } from "../file/parts.js";
import * as sheet from "../case.js";
import { more } from "./pieces.js";
import { heroTable, detailOf, bestOf } from "../../data/playerheroes.js";

const FIRST = 8;
const games = (n) => `${num(n)} game${n === 1 ? "" : "s"}`;


// their figures on the hero, each beside their average over every hero
function beside(mine, all) {

    const one = (label, k, f) => [f(mine[k]), label, `${f(all[k])} on all heroes`];
    return sheet.figures([
        one("Won", "wr", (x) => pct(x, 0)), one("KDA", "kda", (x) => dec(x, 2)), one("Souls a minute", "spm", num), one("Deaths a game", "deaths", dec),
        one("Damage a game", "dmg", num), one("Accuracy", "acc", (x) => pct(x, 0)), one("Headshots", "hs", (x) => pct(x, 0)), one("Last hits a game", "lh", num),
    ]);

}


// their newest games on the hero, each leading to its match
const last = (list) => `<ol class="case-last">${list.slice(0, 10).map(({ r, score }) => `<li><a class="${r.won ? "w" : "l"}" href="${matchLink(r)}"><b>${r.won ? "Won" : "Lost"}</b><span>${r.kills} / ${r.deaths} / ${r.assists}</span>` +
    `<small>${esc(day(r.start_time))}, ${mmss(r.duration_s)}${score == null ? "" : `, score ${r0(score)}`}</small></a></li>`).join("")}</ol>`;


function under(s, total, own, all, H) {

    const list = own.slice(0, 10), won = list.filter((g) => g.r.won).length;
    return sheet.figures([
        [kda(s.k, s.d, s.a), "KDA", [s.k, s.d, s.a].map((x) => dec(x / s.games)).join(" / ")], [num(s.nw / Math.max(1, s.mins)), "Souls a minute", "over all these games"],
        [pct(s.games / total, 0), "Of their games", `${s.wins} won, ${s.games - s.wins} lost`], [num(s.ranked), "Ranked games", `of ${num(s.games)}`],
    ]) + (own.length ? `<h4>In the ${own.length === 1 ? "game" : `${own.length} games`} picked above</h4>${beside(detailOf(own), all)}<h4>${list.length > 1 ? `Last ${list.length} games <small>${won} won, ${list.length - won} lost</small>` : "Last game"}</h4>${last(list)}` : "") +
        `<p class="case-links"><a href="${heroLink(H, s.hero_id)}">${esc(H(s.hero_id).name)}'s file</a></p>`;

}


export function heroes({ A, hist, H }) {

    const list = heroTable(hist), total = hist.length || 1;
    if(!list.length)
        return `<p class="nothing">No games on file for these filters.</p>`;
    const own = {}, all = detailOf(A.games);
    for(const g of A.games)
        (own[g.r.hero_id] ||= []).push(g);
    const best = bestOf(list), h = H(best.hero_id), of = (n) => pct(list.slice(0, n).reduce((sum, s) => sum + s.games, 0) / total, 0);
    const strong = list.filter((s) => s.games >= 5 && s.wins / s.games >= 0.6), first = list.slice(0, FIRST);
    // (the one the heading names is always in sight)
    if(!first.includes(best))
        first.splice(-1, 1, best);
    const rest = list.filter((s) => !first.includes(s));
    // the scale reaches as far from even as the first ones do, in steps of ten points
    const reach = Math.min(0.5, Math.max(0.2, Math.ceil(Math.max(...first.map((s) => Math.abs(s.wins / s.games - 0.5))) * 10 - 1e-9) / 10));
    const rows = (some) => sheet.scale(some.map((s) => ({ name: H(s.hero_id).name, sub: games(s.games), face: H(s.hero_id).icon || "", v: sheet.onRates(s.wins / s.games, reach), says: pct(s.wins / s.games, 0),
        key: `hero-${s.hero_id}`, more: under(s, total, own[s.hero_id] || [], all, H) })), "Even 50%", { ...sheet.evenly(reach), even: true });
    return sheet.lead({ value: `${Math.round(best.wins / best.games * 100)}<small>%</small>`, word: list.length === 1 ? `Won on ${h.name}` : `Best on ${h.name}`, note: `won ${num(best.wins)} of ${games(best.games)}`, art: h.card || "" }) +
        rows(first) + (rest.length ? more("heroes", `${rest.length} more hero${rest.length === 1 ? "" : "es"}`, rows(rest)) : "") +
        block(`How many heroes they play <small>${games(hist.length)}</small>`, sheet.figures([
            [list.length, "Heroes", "played at all"], [of(1), "On one hero", H(list[0].hero_id).name], [of(3), "On three heroes", list.slice(0, 3).map((s) => H(s.hero_id).name).join(", ")],
            [strong.length, "Strong picks", `60% won in 5 games or more${strong.length ? `: ${strong.slice(0, 8).map((s) => H(s.hero_id).name).join(", ")}` : ""}`],
        ]));

}
