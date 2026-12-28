// The Economy sheet: the souls score, souls per game and minute, farm, what deaths cost, where the
// souls come from and souls by hero against typical players. As today's Economy tab.

import { economy } from "../../data/playerform.js";
import { esc, pct, num, r0, avg, heroLink, fig, figs, block, scoreBlock, callList } from "./parts.js";


export function economySheet({ A, H }) {

    const E = economy(A);
    const typicalSpm = avg(A.games.map((g) => A.typical(g.r.hero_id, "net_worth_per_min")).filter((x) => x != null));
    const soulsP = A.profile.find((M) => M.k === "souls")?.p ?? null;
    const farmer = A.heroes.map((h) => ({...h, p: avg(A.games.filter((g) => g.r.hero_id === h.hero_id).map((g) => g.parts.souls?.p).filter((x) => x != null))}))
        .filter((h) => h.games >= 3 && h.p != null).sort((a, b) => b.p - a.p)[0];
    const lostShare = 1 - (E.kept ?? 1);
    const top = `<div class="lead">${scoreBlock(soulsP, null, "Souls score", typicalSpm ? `${num(E.perMin)} souls a minute, typical ${num(typicalSpm)} on your heroes` : "")}` + figs([
        fig("Souls per game", num(E.perGame), `${num(E.perMin)} per minute`),
        fig("Farm / min", num(E.farmMin), "troopers, jungle and orbs"),
        fig("Lost / min", `<span class="down">${num(E.lostMin)}</span>`, "to deaths"),
        fig("Souls kept", pct(E.kept, 0), `${num(E.lostPerGame)} lost per game`),
    ], "four") + `</div>` + callList([
        soulsP != null && {tag: soulsP >= 50 ? "Strength" : "Weak spot", text: `Souls per minute: better than <b>${r0(soulsP)}%</b> of games on your heroes`, p: soulsP, bad: soulsP < 50},
        farmer && {tag: "Best farmer", text: `${esc(H(farmer.hero_id).name)}: souls better than ${r0(farmer.p)}% of games, in ${farmer.games} games`, p: farmer.p},
        {tag: "Lost to deaths", text: `${num(E.lostPerGame)} souls a game, ${pct(lostShare, 0)} of what you earn`, p: Math.min(100, lostShare * 500), bad: true},
    ]);

    // the sources as a ledger: a bar per source, the total and what deaths took off it
    const max = Math.max(...E.sources.map((s) => s.perGame), 1);
    const ledger = `<div class="ledger"><ol>${E.sources.map((s) => `<li><span class="nm">${esc(s.k)}</span>` +
        `<span class="bar"><i style="width:${((s.perGame / max) * 100).toFixed(1)}%"></i></span><b>${num(s.perGame)}</b><small>${pct(s.share, 0)}</small></li>`).join("")}</ol>` +
        `<p class="sum"><small>Earned</small><b>${num(E.perGame)}</b><small>souls per game · ${num(E.perMin)} per minute</small><span class="down">−${num(E.lostPerGame)} to deaths</span></p></div>`;
    return top + block(`Where your souls come from <small>per game, ${A.games.length} games</small>`, ledger) + byHero(A, H);

}


// per hero (the 12 most played): souls a minute against typical, jungle share, souls lost a game
function byHero(A, H) {

    const by = {};
    for(const g of A.games)
        (by[g.r.hero_id] ||= []).push(g);
    const rows = Object.entries(by).map(([h, gs]) => {

        const mins = gs.reduce((n, g) => n + g.r.duration_s / 60, 0) || 1;
        const lane = gs.reduce((n, g) => n + (g.r.max_gold_lane_creep || 0), 0), jungle = gs.reduce((n, g) => n + (g.r.max_gold_neutral_creep || 0), 0);
        const nw = gs.reduce((n, g) => n + g.r.net_worth, 0);
        return {h: Number(h), games: gs.length, spm: nw / mins, typical: A.typical(Number(h), "net_worth_per_min"), jungle: jungle / Math.max(1, lane + jungle), lost: gs.reduce((n, g) => n + (g.r.max_gold_death_loss || 0), 0) / gs.length};

    }).sort((a, b) => b.games - a.games).slice(0, 12);
    if(!rows.length)
        return "";
    const body = rows.map((x) => `<tr><th scope="row"><a href="${heroLink(H, x.h)}">${esc(H(x.h).name)}</a></th><td>${x.games}</td>` +
        `<td><b class="${x.typical ? (x.spm >= x.typical ? "up" : "down") : ""}">${num(x.spm)}</b> <small>${x.typical ? num(x.typical) : ""}</small></td>` +
        `<td>${pct(x.jungle, 0)}</td><td>${num(x.lost)}</td></tr>`).join("");
    return block("Souls by hero", `<div class="scroll"><table class="ledger-table"><thead><tr><th scope="col">Hero</th><th scope="col">Games</th><th scope="col">Souls / min <small>vs typical</small></th>` +
        `<th scope="col">Jungle share</th><th scope="col">Lost / game</th></tr></thead><tbody>${body}</tbody></table></div>`);

}
