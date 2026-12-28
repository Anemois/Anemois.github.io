// One match read once: the players with their deaths, the fights, the objectives, the souls lead and
// everyone's position, in the shape every question of the analysis starts from.
import { downAt, lastOf, leadOf, median, rateAt, stillIn, teamOf } from "./numbers.js";
import { combatOf, goneAt, pathsOf, tracksOf } from "./paths.js";
import { objectivesOf } from "./structures.js";
import { awayOf, conversions, fightsOf, markAllies, sizeFights } from "./fights.js";
import { timeUseOf } from "./timeuse.js";
import { deathMapOf } from "./deathmap.js";

// Respawn seconds at a game time, for deaths recorded without a duration: straight lines between points
// of the wiki's table (Respawn time, patch of 2026-09-16), never above 90 s.
const RESPAWN = [[0, 8], [300, 8], [1200, 38], [1800, 70], [2400, 85], [2700, 90]];
export function respawnAt(t) {

    const i = RESPAWN.findIndex(([to], k) => k > 0 && t <= to);
    if(i < 0)
        return 90;
    const [from, a] = RESPAWN[i - 1], [to, b] = RESPAWN[i];
    return a + (b - a) * ((t - from) / (to - from));

}

const spot = (q) => (q && isFinite(q.x) && isFinite(q.y) ? { x: q.x, y: q.y } : null);


// A player's deaths: {t, dur, killer, rough, pos, kpos}. Without death_details, one per death the stats
// samples count, in the middle of its window and marked rough.
function deathsOf(p) {

    if(Array.isArray(p.death_details) && p.death_details.length)
        return p.death_details.map((d) => {

            const t = d.game_time_s || 0;
            return { t, dur: d.death_duration_s || respawnAt(t), killer: d.killer_player_slot ?? null, rough: false, pos: spot(d.death_pos), kpos: spot(d.killer_pos) };

        });
    const out = [];
    let prev = { time_stamp_s: 0, deaths: 0 };
    for(const s of p.stats || []) {

        const t = Math.round((prev.time_stamp_s + s.time_stamp_s) / 2);
        for(let k = (prev.deaths || 0); k < (s.deaths || 0); k++)
            out.push({ t, dur: respawnAt(t), killer: null, rough: true });
        prev = s;

    }
    return out;

}


// mi: match_info. opts: {itemCost(id) in souls, badge, dists: typical players per hero (from
// /v1/analytics/player-stats/metrics), brawl: street brawl, which has no lane phase to judge}.
// -> the scene, or null when fewer than two players have samples.
export function readMatch(mi, { itemCost = () => null, dists = null, brawl = false } = {}) {

    const raw = (mi.players || []).filter((p) => (p.stats || []).length);
    if(raw.length < 2)
        return null;
    const dur = mi.duration_s || Math.max(...raw.map((p) => lastOf(p.stats).time_stamp_s));
    const players = raw.map((p) => ({ ...p, team: teamOf(p.team), deaths: deathsOf(p) }));
    const tracks = tracksOf(mi.match_paths, players), at = pathsOf(mi.match_paths, players, tracks), combat = combatOf(tracks);
    for(const p of players)
        p.gone = goneAt(p, tracks);

    const lead = leadOf(players, dur), objectives = objectivesOf(mi);
    // heroes up on each side as each objective fell, when every death time is recorded
    const precise = players.every((p) => p.deaths.every((d) => !d.rough));
    if(precise)
        for(const o of objectives)
            o.alive = [0, 1].map((team) => players.filter((p) => p.team === team && stillIn(p, o.t) && !downAt(p, o.t)).length);

    const fights = fightsOf(players), fightsWon = conversions(fights, objectives);
    for(const f of fights) // a side whose player had left fought a hero short
        f.down = [0, 1].map((team) => players.filter((p) => p.team === team && !stillIn(p, f.start)).length);
    if(at) {

        markAllies(players, at, combat);
        sizeFights(players, fights, at);

    }

    // souls a second of the lobby's middle player, and the farm a hero missed while dead (never past the end)
    const rates = new Map();
    const lobbyRate = (t) => {

        if(!rates.has(t))
            rates.set(t, median(players.filter((p) => stillIn(p, t)).map((p) => rateAt(p.stats, t))) || 0);
        return rates.get(t);

    };
    const missedIn = (d) => Math.max(0, Math.min(d.dur, dur - d.t)) * lobbyRate(d.t) || 0;
    return {
        mi, won: teamOf(mi.winning_team), dur, players, fights, fightsWon, objectives, precise, lead, tracks, at, combat, itemCost, dists, brawl,
        missedIn, missedWhileDead: (p) => p.deaths.reduce((n, d) => n + missedIn(d), 0),
        timeUse: at ? timeUseOf(mi.match_paths, players, dur, tracks) : null,
        away: at && !brawl ? awayOf(players, fights, objectives, at, combat, lead) : new Map(),
        map: at ? deathMapOf(mi.match_paths, players, fights, objectives, tracks) : null,
    };

}
