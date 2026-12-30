// A player's heroes over the whole match history: record, KDA and souls of each, and which one they win most with. No DOM.

const shrunk = 20;


// `hist`: rows of the match history -> [{hero_id, games, wins, k, d, a, nw, mins, ranked}], most played first
export function heroTable(hist) {

    const by = {};
    for(const m of hist) {

        const s = (by[m.hero_id] ||= { hero_id: m.hero_id, games: 0, wins: 0, k: 0, d: 0, a: 0, nw: 0, mins: 0, ranked: 0 });
        s.games++;
        s.wins += m.match_result === m.player_team ? 1 : 0;
        s.k += m.player_kills;
        s.d += m.player_deaths;
        s.a += m.player_assists;
        s.nw += m.net_worth;
        s.mins += (m.match_duration_s || 0) / 60;
        s.ranked += m.match_mode === 4 ? 1 : 0;

    }
    return Object.values(by).sort((a, b) => b.games - a.games);

}


// The hero they win most with. Each starts from twenty games at even, so three lucky ones don't beat a hundred good ones
export const bestOf = (list) => list.reduce((a, b) => ((b.wins + shrunk / 2) / (b.games + shrunk) > (a.wins + shrunk / 2) / (a.games + shrunk) ? b : a));


// averages of detailed games (analyse's: {r})
export function detailOf(games) {

    if(!games.length)
        return {};
    const s = (f) => games.reduce((n, g) => n + f(g.r), 0);
    return {
        wr: s((r) => (r.won ? 1 : 0)) / games.length,
        kda: (s((r) => r.kills) + s((r) => r.assists)) / Math.max(1, s((r) => r.deaths)),
        spm: s((r) => r.net_worth) / (s((r) => r.duration_s / 60) || 1),
        deaths: s((r) => r.deaths) / games.length,
        dmg: s((r) => r.max_player_damage) / games.length,
        acc: s((r) => r.max_shots_hit) / Math.max(1, s((r) => r.max_shots_hit + r.max_shots_missed)),
        hs: s((r) => r.max_hero_bullets_hit_crit) / Math.max(1, s((r) => r.max_hero_bullets_hit)),
        lh: s((r) => r.last_hits) / games.length,
    };

}
