// Do they earn enough souls, and where do they come from? The souls score, every source on one scale, then each hero.

import { economy as sums } from "../../data/playerform.js";
import { pct, num, r0, avg, verdict, heroLink, esc, block } from "../file/parts.js";
import * as sheet from "../case.js";

const HEROES = 12;


// per hero: how their souls a minute compare with typical players', the jungle's share, and what deaths cost
function byHero(A, H) {

    const by = {};
    for(const g of A.games)
        (by[g.r.hero_id] ||= []).push(g);
    const rows = Object.entries(by).sort((a, b) => b[1].length - a[1].length).slice(0, HEROES).map(([id, gs]) => {

        const sum = (f) => gs.reduce((n, g) => n + (f(g.r) || 0), 0), h = Number(id), typical = A.typical(h, "net_worth_per_min");
        const lane = sum((r) => r.max_gold_lane_creep), jungle = sum((r) => r.max_gold_neutral_creep), spm = sum((r) => r.net_worth) / (sum((r) => r.duration_s / 60) || 1);
        return { name: H(h).name, sub: `${num(spm)} a minute${typical ? `, typical ${num(typical)}` : ""}`, face: H(h).icon || "", v: avg(gs.map((g) => g.parts.souls?.p).filter((x) => x != null)), key: `souls-${h}`,
            more: sheet.figures([[gs.length, "Games", `of ${A.games.length}`], [pct(jungle / Math.max(1, lane + jungle), 0), "From the jungle", "of troopers and jungle"], [num(sum((r) => r.max_gold_death_loss) / gs.length), "Lost to deaths", "souls a game"]], true) +
                `<p class="case-links"><a href="${heroLink(H, h)}">${esc(H(h).name)}'s file</a></p>` };

    });
    return rows.length ? block("Souls by hero", sheet.scale(rows, "Typical player 50", { cls: "broad" })) : "";

}


export function economy({ A, H }) {

    const E = sums(A), M = A.profile.find((x) => x.k === "souls"), most = Math.max(...E.sources.map((s) => s.perGame), 1);
    const top = M ? sheet.lead({ value: r0(M.p), word: `${verdict(M.p)} on souls`, note: `${num(M.value)} a minute, typical ${num(M.typical)} on their heroes` })
        : sheet.lead({ value: "–", word: "Not scored", note: "no typical players to hold these games against" });
    return top + `<section class="block first"><h3>Where they come from <small>souls a game</small></h3>` + sheet.scale(E.sources.map((s) => ({ name: s.k, sub: pct(s.share, 0), v: s.perGame / most * 100, says: num(s.perGame) })), "", { cls: "close" }) + `</section>` +
        sheet.figures([
            [num(E.perGame), "Earned a game", `${num(E.perMin)} a minute`], [num(E.farmMin), "Farmed a minute", "troopers, jungle and orbs"],
            [num(E.lostPerGame), "Lost to deaths", `a game, ${num(E.lostMin)} a minute`], [pct(E.kept, 0), "Kept", "of what they earn"],
        ]) + byHero(A, H);

}
