// A match on the map table: where every hero stood each second, who was dead and for how long, the
// structures and Mid Bosses that fell and the kills so far. Today's matchBoard and timeline in board.js,
// without the page: `boardOf` reads the match once, `boardAt` answers for any second (no DOM; runs in Node).

import { toBoard } from "../data/mapdata.js";
import { pathsOf } from "./paths.js";
import { respawnAt } from "./scene.js";
import { teamOf } from "./numbers.js";


// The match's metadata -> the board, or null without paths. Players run team 0 then team 1, each by slot.
export function boardOf(mi, dur) {

    const end = Math.max(1, Math.floor(dur || mi?.duration_s || 0));
    const order = [0, 1].flatMap((team) => (mi?.players || []).filter((p) => teamOf(p.team) === team).sort((a, b) => a.player_slot - b.player_slot));
    const people = order.map((p) => ({
        slot: p.player_slot, team: teamOf(p.team), hero: p.hero_id,
        deaths: (p.death_details || []).filter((d) => d.game_time_s != null).map((d) => ({ t: d.game_time_s, dur: d.death_duration_s || respawnAt(d.game_time_s) })),
    }));
    const at = pathsOf(mi?.match_paths, people.map((p) => ({ player_slot: p.slot, deaths: p.deaths })));
    if(!at || !people.length)
        return null;
    // one position a second per player (NaN where the data has none: dead, or the path doesn't reach)
    const pos = people.map((p) => {

        const a = new Float32Array((end + 1) * 2).fill(NaN);
        for(let t = 0; t <= end; t++) {

            const q = at(p.slot, t);
            if(q) {

                const b = toBoard(q);
                a[t * 2] = b.x;
                a[t * 2 + 1] = b.y;

            }

        }
        return a;

    });
    const fell = (mi.objectives || []).filter((o) => o.destroyed_time_s).map((o) => ({ k: `${teamOf(o.team)}:${o.team_objective_id}`, t: o.destroyed_time_s, by: 1 - teamOf(o.team) }));
    const boss = (mi.mid_boss || []).filter((b) => b.destroyed_time_s).map((b) => ({ t: b.destroyed_time_s, by: teamOf(b.team_killed ?? b.team_claimed) }));
    const kills = people.flatMap((p) => p.deaths.map((d) => ({ t: d.t, by: 1 - p.team })));
    // moments worth stopping at: the second before every kill, and every structure or Mid Boss taken
    const events = [...new Set([...kills.map((k) => k.t - 1), ...fell.map((o) => o.t), ...boss.map((b) => b.t)].map(Math.round).filter((t) => t >= 0 && t <= end))].sort((a, b) => a - b);
    return { people, pos, dead: people.map((p) => p.deaths.map((d) => [d.t, d.t + d.dur])), fell, boss, kills, events, end };

}


// the last position the data gives at or before second t, up to two minutes back (a death's spot, for the dead)
function last(B, i, t) {

    const a = B.pos[i];
    for(let s = Math.min(B.end, t); s >= Math.max(0, t - 120); s--)
        if(!isNaN(a[s * 2]))
            return [a[s * 2], a[s * 2 + 1]];
    return null;

}


// The board at second t (a fraction glides between two seconds): each piece ({team, hero, slot, x, y,
// dead, respawn}, x null with no position), kills and alive per team, the Mid Bosses so far, the heroes
// with no position and the fallen structures ("team:id").
export function boardAt(B, t) {

    const s = Math.max(0, Math.min(B.end, Math.floor(t))), f = Math.max(0, Math.min(B.end, t)) - s;
    const alive = [0, 0], lost = [];
    const pieces = B.people.map((p, i) => {

        const d = B.dead[i].find(([a, b]) => s >= a && s < b);
        let q = last(B, i, d ? Math.round(d[0]) : s);
        // in play the living glide to the next second's spot
        if(q && !d && f > 0 && s < B.end) {

            const n = B.pos[i], x = n[(s + 1) * 2], y = n[(s + 1) * 2 + 1];
            if(!isNaN(x) && !B.dead[i].some(([a, b]) => s + 1 >= a && s + 1 < b))
                q = [q[0] + (x - q[0]) * f, q[1] + (y - q[1]) * f];

        }
        if(!d)
            alive[p.team]++;
        if(!q)
            lost.push(p.slot);
        return { team: p.team, hero: p.hero, slot: p.slot, x: q ? q[0] : null, y: q ? q[1] : null, dead: !!d, respawn: d ? Math.ceil(d[1] - s) : 0 };

    });
    return {
        t: s, pieces, alive, lost,
        kills: [0, 1].map((team) => B.kills.filter((k) => k.by === team && k.t <= s).length),
        boss: B.boss.filter((b) => b.t <= s),
        fallen: B.fell.filter((o) => o.t <= s).map((o) => o.k),
    };

}


// the next (dir 1) or last (dir -1) kill or structure from second t, or the end or start
export function jumpFrom(B, t, dir) {

    const to = dir > 0 ? B.events.find((e) => e > t) : [...B.events].reverse().find((e) => e < t);
    return to ?? (dir > 0 ? B.end : 0);

}


// where a time in the review came from: its label and the sheet it leads back to (today's CASES)
export const CASES = {
    turn: ["Turning point", "decided"],
    fight: ["Fight lost a hero short", "decided"],
    boss: ["Mid Boss", "decided"],
    rejuv: ["Rejuvenator", "decided"],
    idle: ["Lead not used", "decided"],
    death: ["Death near a fallen objective", "mistakes"],
    unspent: ["Souls unspent", "mistakes"],
    died: ["A death on the map", "deaths"],
    killer: ["First kill by the hero who did the most", "deaths"],
    fights: ["A fight in the list", "fights"],
};
