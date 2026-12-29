// The Overview sheet: score, record, findings, the trend, hero form, the recent matches, the ranked
// climb, places in the lobby and game lengths. The same figures as today's Overview tab.

import { rankName } from "../folders.js";
import { early, climbOf } from "../../data/playerfile.js";
import { esc, pct, dec, r0, kda, day, mmss, short, grade, tone, matchLink, fig, figs, block, scoreBlock, findings, trend, heroForm, places, lengths } from "./parts.js";


export function overviewSheet({ P, A, rows, H, state }) {

    const wins = rows.filter((r) => r.won).length;
    const k = rows.reduce((n, r) => n + r.kills, 0), d = rows.reduce((n, r) => n + r.deaths, 0), a = rows.reduce((n, r) => n + r.assists, 0);
    // what is still on its way says so: a dash means that there is none
    const scoring = early(P), placing = scoring || P.waits.has("lobbies");
    const top = `<div class="lead">${scoring ? `<div class="score"><span class="lbl">Score</span><p class="pending">Scoring these games</p></div>` : scoreBlock(A.score, A.change)}` + figs([
        fig("Win rate", `<span class="${tone(wins / rows.length)}">${pct(wins / rows.length, 0)}</span>`, `${wins} W · ${rows.length - wins} L`),
        fig("Avg. place", A.place != null ? `${dec(A.place)}<small>/ 12</small>` : placing ? "…" : "–", "by score in the lobby"),
        fig("KDA", kda(k, d, a), `${dec(k / rows.length)} / ${dec(d / rows.length)} / ${dec(a / rows.length)}`),
        fig("Lobby MVP", scoring ? "…" : `${A.mvp}×`, `in ${rows.length} games`),
    ], "four") + `</div>`;
    const matches = block("Recent matches", matchList(rows, A, H, scoring, placing)) + rankBlock(P, climbOf(P, state).reverse());
    if(scoring)
        return top + matches;
    return top + findings(A, H) + block("Score per game", trend(A)) + block("Hero form", heroForm(A, H, 5)) + matches + places(A) + lengths(A);

}


// the last 20 detailed games, newest first; each row opens today's match page
function matchList(rows, A, H, scoring, placing) {

    const byId = Object.fromEntries(A.games.map((g) => [g.r.match_id, g]));
    const list = rows.slice(0, 20).map((r) => ({r, g: byId[r.match_id]})).sort((x, y) => y.r.start_time - x.r.start_time);
    return `<div class="wide"><table class="games"><thead><tr><th scope="col">Date</th><th scope="col">Hero</th><th scope="col">Result</th><th scope="col">Score</th><th scope="col">Place</th><th scope="col">K / D / A</th><th scope="col">Souls</th><th scope="col">Length</th></tr></thead><tbody>` +
        list.map(({r, g}) => `<tr class="${r.won ? "w" : "l"}"><td><a href="${matchLink(r)}">${esc(day(r.start_time))}</a></td><th scope="row">${esc(H(r.hero_id).name)}</th>` +
            `<td><b>${r.won ? "Win" : "Loss"}</b></td><td class="${scoring ? "" : grade(g?.score)}">${scoring ? "…" : r0(g?.score)}</td><td>${g?.place ? `${g.place}<small>/12</small>` : placing ? "…" : "–"}</td>` +
            `<td>${r.kills} / ${r.deaths} / ${r.assists}</td><td>${short(r.net_worth)}</td><td>${mmss(r.duration_s)}</td></tr>`).join("") + `</tbody></table></div>`;

}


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
