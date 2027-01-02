// The ranked climb on a player's first sheet (case.js).

import { rankName } from "../folders.js";
import { early } from "../../data/playerfile.js";
import { esc, fig, figs, block } from "./parts.js";


// the rank now, and the rank after each ranked game in range as a stepped line
export function rankBlock(P, ranked) {

    if(P.waits.has("climb") || (early(P) && ranked.some((m) => m.unsure)))
        return block("Ranked", `<p class="rankhead"><span class="stamp">${esc(rankName(P.rank?.badge || 0))}</span></p><p class="pending">Going back through the ranked games</p>`);
    const badge = P.rank?.badge || 0;
    const won = (m) => m.match_result === m.player_team;
    const wins = ranked.filter(won).length;
    const lastWon = ranked.length ? won(ranked[ranked.length - 1]) : false;
    let streak = 0;
    for(let i = ranked.length - 1; i >= 0 && won(ranked[i]) === lastWon; i--)
        streak++;
    const pts = ranked.map((m) => m.ranked_display_badge);
    let body = `<p class="rankhead"><span class="stamp">${esc(rankName(badge))}</span><small>${ranked.length ? `${wins}–${ranked.length - wins} in ${ranked.length} ranked games` : "no ranked games in range"}</small></p>`;
    if(pts.length > 1) {

        const lo = Math.min(...pts, badge || 999) - 1, hi = Math.max(...pts, badge) + 1, W = 300, Hh = 64;
        const X = (i) => (i / (pts.length - 1)) * W, Y = (v) => Hh - ((v - lo) / (hi - lo || 1)) * Hh;
        const step = pts.map((v, i) => (i ? `H${X(i).toFixed(1)}V${Y(v).toFixed(1)}` : `M0,${Y(v).toFixed(1)}`)).join("");
        const move = pts[pts.length - 1] - pts[0];
        body += figs([fig("Movement", `${move >= 0 ? "+" : "−"}${Math.abs(move)}`, `${esc(rankName(pts[0]))} → ${esc(rankName(pts[pts.length - 1]))}`), fig("Streak", `${streak} ${lastWon ? "W" : "L"}`)], "two") +
            `<svg class="climb" viewBox="-6 -6 ${W + 12} ${Hh + 12}" role="img" aria-label="Rank after each ranked game"><line class="start" x1="0" x2="${W}" y1="${Y(pts[0]).toFixed(1)}" y2="${Y(pts[0]).toFixed(1)}"/><path d="${step}"/>` +
            pts.map((v, i) => `<circle class="${won(ranked[i]) ? "w" : "l"}" cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="3.5"><title>${esc(rankName(v))}</title></circle>`).join("") + `</svg>`;

    }
    return block("Ranked", body);

}
