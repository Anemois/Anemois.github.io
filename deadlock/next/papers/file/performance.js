// The Performance sheet: the score in wins and losses, the score per game and per patch, each stat
// against typical players of the same heroes, and hero form. As today's Performance tab.

import { esc, pct, r0, dec, day, grade, sgnNum, avg, fmt, fig, figs, block, scoreBlock, findings, trend, heroForm, places, lengths } from "./parts.js";


// `patches`: the official patch list (may be empty), [{t, title}] or as the API gives it
export function performanceSheet({ A, H, P, patches = [] }) {

    const top = `<div class="lead">${scoreBlock(A.score, A.change)}` + figs([
        fig("Avg. place", A.place != null ? `${dec(A.place)}<small>/ 12</small>` : P.waits.has("lobbies") ? "…" : "–"),
        fig("Lobby MVP", `${A.mvp}×`),
        fig("Score in wins", `<span class="${grade(A.scoreWin)}">${r0(A.scoreWin)}</span>`),
        fig("Score in losses", `<span class="${grade(A.scoreLoss)}">${r0(A.scoreLoss)}</span>`),
    ], "four") + `</div>`;
    return top + findings(A, H) + block("Score per game", trend(A)) + patchBlock(A, patches) + profile(A) +
        block("Hero form", heroForm(A, H)) + places(A) + lengths(A);

}


// the score under each balance patch, the newest last
function patchBlock(A, patches) {

    const list = (Array.isArray(patches) ? patches : []).map((p) => ({t: p.t ?? Date.parse(p.pub_date) / 1000, title: p.title || ""})).filter((p) => isFinite(p.t)).sort((a, b) => a.t - b.t);
    if(!list.length || A.scored.length < 5)
        return "";
    const groups = list.map((p, i) => ({...p, games: A.scored.filter((g) => g.r.start_time >= p.t && (i === list.length - 1 || g.r.start_time < list[i + 1].t))})).filter((p) => p.games.length);
    if(groups.length < 2)
        return "";
    let prev = null;
    const shown = groups.slice(-6);
    const rows = shown.map((p, i) => {

        const s = avg(p.games.map((g) => g.score));
        const w = p.games.filter((g) => g.r.won).length / p.games.length;
        const change = prev != null ? s - prev : null;
        prev = s;
        return `<tr${i === shown.length - 1 ? ` class="now"` : ""}><th scope="row">${esc(day(p.t))}<small>${i === shown.length - 1 ? "Current · " : ""}${/hero|major|big/i.test(p.title) ? "Big update" : "Update"}</small></th>` +
            `<td class="${grade(s)}">${r0(s)}</td><td class="${change != null && change < 0 ? "down" : ""}">${change == null ? "" : sgnNum(change)}</td><td>${p.games.length} games · ${pct(w, 0)}</td></tr>`;

    }).join("");
    return block("Patch by patch", `<table class="patches"><thead><tr><th scope="col">Patch</th><th scope="col">Score</th><th scope="col">Change</th><th scope="col">Games</th></tr></thead><tbody>${rows}</tbody></table>`);

}


// each stat as a bar to the player's percentile among typical players, a tick for wins and losses
function profile(A) {

    if(!A.profile.length)
        return "";
    const groups = [...new Set(A.profile.map((M) => M.group))];
    return block(`Where you're strong <small>bar: your average · ▲ in wins · ▼ in losses</small>`, groups.map((g) => `<h4>${esc(g)}</h4>` + A.profile.filter((M) => M.group === g).map((M) => `<div class="prow">` +
        `<span class="nm"><b>${esc(M.label)}</b><small>${esc(M.sub)}</small></span>` +
        `<span class="track"><i class="${grade(M.p)}" style="width:${M.p.toFixed(1)}%"></i><b></b>` +
        (M.pWin != null ? `<em class="w" style="left:${M.pWin.toFixed(1)}%" title="In wins: ${fmt(M, M.vWin)}">▲</em>` : "") +
        (M.pLoss != null ? `<em class="l" style="left:${M.pLoss.toFixed(1)}%" title="In losses: ${fmt(M, M.vLoss)}">▼</em>` : "") + `</span>` +
        `<span class="v"><b class="${grade(M.p)}">${M.p >= 50 ? `Top ${r0(100 - M.p)}%` : `Bottom ${r0(M.p)}%`}</b><small>${fmt(M, M.value)} · typical ${fmt(M, M.typical)}</small></span></div>`).join("")).join(""));

}
