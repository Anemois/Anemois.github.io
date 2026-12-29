// What the leads on the board say of this hour: a few numbers so small that they travel in the index of the small files
// (v2.js), which every visit reads anyway. The hourly job asks for them, and so does a page that only has snapshot.json. No DOM.

import { makeLookups } from "./lookups.js";
import { heroLine } from "./heroline.js";
import { firstOf } from "./patches.js";
import { teamOf } from "../match/numbers.js";


// `A`: the answers asked in advance (answers.js). What isn't known is left out:
//   heroes   the three who win most, at all ranks: [id, win rate]
//   match    the newest pro match: when, both teams' heroes and kills, the winners first, as the projector has it (papers/matches/film.js)
//   first    who leads the ladder of Europe, the one it opens with
//   patch    when the newest patch with changes came
export function boardNews(S, A = {}) {

    const news = {}, line = heroLine(S, makeLookups(S).hero), match = S?.pro?.recent?.[0];
    if(line?.rows.length)
        news.heroes = [...line.rows].sort((a, b) => b.win_rate - a.win_rate).slice(0, 3).map((r) => [r.hero_id, +r.win_rate.toFixed(3)]);
    if(match?.teams) {

        const teams = teamOf(match.win) === 1 ? [...match.teams].reverse() : match.teams;
        news.match = { t: match.t, heroes: teams.map((team) => team.map((p) => p.h)), kills: teams.map((team) => team.reduce((sum, p) => sum + p.k, 0)) };

    }
    const first = A.ladders?.Europe?.[0]?.name, patch = A.patches?.[firstOf(A.patches)]?.t;
    return { ...news, ...(first && { first }), ...(patch && { patch }) };

}
