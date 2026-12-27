// One match, read for macro: what decided it, and each player's costliest mistakes in souls. This joins the
// answers; each question has its own file beside it. Plain functions of the match metadata (deadlock-api
// /v1/matches/{id}/metadata), no DOM. Costs marked as estimates are ours: they rank mistakes, they are not
// exact. Where each rule comes from is in deadlock/.claude-auto/knowledge/.
import { readMatch } from "./scene.js";
import { shortFightsOf } from "./fights.js";
import { freeBossesOf, rejuvsOf, storyOf } from "./decided.js";
import { ccOf, heldOf, killedOf, lethalOf } from "./killers.js";
import { reviewOf } from "./mistakes.js";


// opts: scene.js readMatch's, and unspentFrom for mistakes.js. -> null when fewer than two players have samples.
export function analyseMatch(mi, opts = {}) {

    const M = readMatch(mi, opts);
    if(!M)
        return null;
    const { won, dur, lead, players, fights, fightsWon, objectives, at, away, map, timeUse } = M;
    const lethal = lethalOf(mi.damage_matrix), cc = ccOf(mi.damage_matrix);
    const people = players.map((p) => ({
        ...reviewOf(p, M, opts), time: timeUse?.get(p.player_slot) || null, killed: killedOf(p, players, lethal), held: heldOf(p, players, cc),
    }));
    return {
        won, dur, lead, ...storyOf(M), fights, fightsWon, short: at && !M.brawl ? shortFightsOf(fights, objectives, away) : null,
        objectives, freeBoss: freeBossesOf(M), stolen: objectives.filter((o) => o.stolen), rejuv: rejuvsOf(M),
        // who had left, and when: their side played a hero short from then on
        left: players.filter((p) => p.gone != null).map((p) => ({ team: p.team, slot: p.player_slot, hero_id: p.hero_id, t: p.gone, abandon: p.abandon_match_time_s })).sort((a, b) => a.t - b.t),
        map, players: people, away: [...away.values()].reduce((n, list) => n + list.length, 0),
        // what the data could tell: positions, time use, killers, crowd control
        paths: !!at, time: !!timeUse, killed: people.some((P) => P.killed), held: people.some((P) => P.held?.held > 0),
    };

}
