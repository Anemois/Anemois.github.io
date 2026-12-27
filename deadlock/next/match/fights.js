// The fights: deaths close in time are one fight, with who won it, who was in it, what it led to, and
// who was somewhere else.
import { LANE_END, behindAt, metres } from "./numbers.js";
import { doingIn } from "./paths.js";
import { defendingIn, tookIn } from "./structures.js";

const FIGHT_GAP = 20; // deaths this many seconds apart belong to one fight
const CONVERT = 90; // an objective taken this soon after a won fight was taken off the back of it
export const FIGHT_NEAR = 60; // a living hero this close (m) to a death, as it happened, was in the fight
export const ALONE_M = 40; // a living teammate this close could join or trade (most ability ranges are under 40 m)
const ALLY_LOOK = 10; // seconds before a death in which the closest teammate may have been fighting too
export const FOUGHT = 0.25; // a hero who spent this share of a stretch hitting heroes was fighting
const AWAY_BEFORE = 20; // a hero dead this soon before a fight had only just respawned: not counted away
const AWAY_LOOK = 15; // what an away hero was doing is read from this long before the fight to its end
const AWAY_CAME = 0.6; // an away hero who ended under this share of their first distance was on the way
const TRADE = [30, 60]; // an objective the losers took this long before or after the fight makes it a trade

// was a player dead at any moment between two times?
export const deadIn = (p, from, to) => p.deaths.some((d) => d.t < to && d.t + d.dur > from);
// did the hero die in a fight, or land one of its kills?
export const inDeaths = (f, p) => f.list.some((d) => d.slot === p.player_slot || d.killer === p.player_slot);


// Both teams' deaths grouped into fights: {start, end, list, lost: [team 0, team 1], winner}. The winner
// lost two fewer heroes, or none against one or more; null when neither side clearly won.
export function fightsOf(players) {

    const all = players.flatMap((p) => p.deaths.map((d) => ({ ...d, team: p.team, slot: p.player_slot }))).sort((a, b) => a.t - b.t);
    const fights = [];
    for(const d of all) {

        const f = fights[fights.length - 1];
        if(f && d.t - f.end <= FIGHT_GAP) {

            f.list.push(d);
            f.end = d.t;

        }
        else
            fights.push({ start: d.t, end: d.t, list: [d] });

    }
    for(const f of fights) {

        f.lost = [0, 1].map((team) => f.list.filter((d) => d.team === team).length);
        const [a, b] = f.lost, clear = Math.abs(b - a) >= 2 || (f.list.length >= 2 && (!a || !b));
        f.winner = clear ? (b > a ? 0 : 1) : null;

    }
    return fights;

}


// What each won fight led to (f.took), and per team {won, converted}: fights won, and won with an
// objective taken right after.
export function conversions(fights, objectives) {

    for(const f of fights)
        f.took = f.winner == null ? [] : objectives.filter((o) => o.by === f.winner && o.t >= f.start && o.t <= f.end + CONVERT);
    return [0, 1].map((team) => {

        const won = fights.filter((f) => f.winner === team);
        return { won: won.length, converted: won.filter((f) => f.took.length).length };

    });

}


// metres from a player to the closest death of a fight, each as it happened; null when never known
export function nearest(f, p, at) {

    const gaps = f.spots.map((s) => [s, at(p.player_slot, s.t)]).filter(([, q]) => q).map(([s, q]) => metres(q, s.at));
    return gaps.length ? Math.min(...gaps) : null;

}


// Who was in each fight, from positions: f.spots (where its deaths happened), f.who (slots per team) and
// f.size (heroes per team). In it means: died in it, landed one of its kills, or stood alive within
// FIGHT_NEAR of one of its deaths. A fight with no placed death gets no size.
export function sizeFights(players, fights, at) {

    for(const f of fights) {

        f.spots = f.list.map((d) => ({ t: d.t, at: d.pos || at(d.slot, d.t) })).filter((s) => s.at);
        if(!f.spots.length)
            continue;
        const inFight = (p) => inDeaths(f, p) || (!deadIn(p, f.start, f.end + 1) && (nearest(f, p, at) ?? Infinity) <= FIGHT_NEAR);
        f.who = [0, 1].map((team) => players.filter((p) => p.team === team && inFight(p)).map((p) => p.player_slot));
        f.size = f.who.map((slots) => slots.length);

    }

}


// For each death: d.ally, metres to the closest living teammate (null when unknown or all were dead), and
// d.allyFought, whether that teammate was fighting heroes just before (then it was a small fight, not a
// teammate standing by; null without combat_type).
export function markAllies(players, at, combat) {

    for(const p of players)
        for(const d of p.deaths) {

            const here = d.pos || at(p.player_slot, d.t);
            if(!here)
                continue;
            const [ally] = players.filter((x) => x.team === p.team && x !== p && !x.deaths.some((o) => o.t < d.t && d.t < o.t + o.dur))
                .map((x) => ({ slot: x.player_slot, q: at(x.player_slot, d.t) })).filter((x) => x.q)
                .map((x) => ({ slot: x.slot, m: metres(here, x.q) })).sort((a, b) => a.m - b.m);
            d.ally = ally?.m ?? null;
            if(ally) {

                const D = doingIn(combat, ally.slot, d.t - ALLY_LOOK, d.t);
                d.allyFought = D.seen ? D.heroes >= FOUGHT : null;

            }

        }

}


// could this player have joined the fight? In the match past its end, up through it and not only just
// back, and with no part in its deaths
export const freeFor = (f, p) => (p.gone == null || p.gone > f.end) && !inDeaths(f, p) && !deadIn(p, f.start - AWAY_BEFORE, f.end + 1);

// a fight a team clearly lost after the lanes, two or more heroes down, and traded no objective for
const lostFor = (f, team, objectives) => f.winner === 1 - team && !!f.size && f.start > LANE_END && f.lost[team] >= 2 && !tookIn(objectives, team, f.start - TRADE[0], f.end + TRADE[1]);


// Heroes who were up and somewhere else while their team lost a fight, and not fighting heroes there:
// slot -> [{t, end, far, start, came, doing, own, foe, lost, killed, defending, behind}]. Shown as a count on
// fights lost short of heroes, never as a player's mistake (lessons.md, "Tried and retired").
export function awayOf(players, fights, objectives, at, combat, lead = []) {

    const out = new Map();
    for(const f of fights) {

        const team = f.winner == null ? null : 1 - f.winner;
        if(team == null || !lostFor(f, team, objectives))
            continue;
        const defending = defendingIn(objectives, team, f.start, f.end), behind = behindAt(lead, f.start, team) || 0;
        for(const p of players) {

            if(p.team !== team || !freeFor(f, p))
                continue;
            const far = nearest(f, p, at);
            if(far == null || far <= FIGHT_NEAR)
                continue;
            const D = doingIn(combat, p.player_slot, f.start - AWAY_LOOK, f.end);
            if(D.seen && D.heroes >= FOUGHT)
                continue;
            const from = at(p.player_slot, f.start), start = from ? metres(from, f.spots[0].at) : null;
            if(!out.has(p.player_slot))
                out.set(p.player_slot, []);
            out.get(p.player_slot).push({
                t: f.start, end: f.end, far, start, came: start != null && far < start * AWAY_CAME, doing: D.doing,
                own: f.size[team], foe: f.size[1 - team], lost: f.lost[team], killed: f.lost[1 - team], defending, behind,
            });

        }

    }
    return out;

}


// Per team, the fights it lost that way ({lost}) and the ones among them fought with fewer heroes than the
// enemy ({short}). A team down a hero because one left lost to that, not to how it grouped: left out.
export function shortFightsOf(fights, objectives, away) {

    return [0, 1].map((team) => {

        const foe = 1 - team;
        const lost = fights.filter((f) => lostFor(f, team, objectives) && !((f.down?.[team] || 0) > (f.down?.[foe] || 0)));
        return {
            lost: lost.length,
            short: lost.filter((f) => f.size[team] < f.size[foe]).map((f) => ({
                t: f.start, own: f.size[team], foe: f.size[foe], lost: f.lost[team], killed: f.lost[foe],
                away: [...away.values()].filter((list) => list.some((x) => x.t === f.start)).length, slots: f.who?.[team] || [],
            })),
        };

    });

}
