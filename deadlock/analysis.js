// One match, read for macro: what decided it, and each player's costliest mistakes in souls.
// Plain functions of the match metadata (deadlock-api /v1/matches/{id}/metadata), no DOM, so the
// smoke test can call them. Each rule, and where it comes from, is in deadlock/.claude-auto/knowledge/.
// Numbers marked as estimates are ours: they rank mistakes, they are not exact.
import { percentile } from "./playerstats.js";
import { MAP } from "./mapdata.js";

const FIGHT_GAP = 20; // deaths this many seconds apart belong to one fight
const OBJ_GRACE = 20; // an objective lost this soon after a respawn still fell while the player was away
const CONVERT = 90; // an objective taken this soon after a won fight was taken off the back of it
const LANE_END = 540; // 9:00, when lanes are judged (as deadlock-api's own tracker does)
export const LEAD_HELD = 4000; // a lead this big, and ...
export const LEAD_SHARE = 0.05; // ... this share of the trailing team's souls (comeback souls scale with the gap in %), ...
const LEAD_FOR = 300; // ... held this long without taking an objective is a lead not used
const BOSS_FIGHT = [40, 10]; // a death this many seconds before or after a Mid Boss kill means it was fought over
const TRADE = 60; // an objective the other team took this close to a Mid Boss kill makes it a trade
// The Rejuvenator lasts 3 minutes or until its revives run out (deadlock.wiki, patch of 2026-11-30); its
// crystals land 6.5 s after the kill, and a structure falling 30 s after it ends was pushed under it
export const REJUV_FOR = 180;
const REJUV_WINDOW = 7 + REJUV_FOR + 30;
const HELD_FOR = 60; // souls counted as unspent at a death were already held this long before it
const UNSPENT_FROM = 1200; // 20:00: unspent souls are judged only at deaths from here (see the rule)
const NEXT_MIN = 1600; // the next purchase that counts for "unspent": tier 2 and up, not a cheap add-on
export const UNITS_PER_M = 39.37; // map positions are game units: 39.37 to the metre (deadlock-api metadata notes)
export const ALONE_M = 40; // a living teammate this close could join or trade (gun and most ability ranges are under 40 m)
export const SURE = { sure: "Sure", likely: "Likely", maybe: "Possible" };
const OBJ_MIN_S = 1200; // objective damage is judged only in games this long (structures fall from mid game on)
const OBJ_TEAM = 0.4; // ... below this share of the teammates' median objective damage, ...
const OBJ_PCT = 20; // ... and at or under this percentile of typical players of the hero, ...
const OBJ_TEAM_MIN = 4000; // ... when the teammates' median did this much (the team did push)
export const TIME_FROM = 600; // time use is read from 10:00 on, when most heroes have left their lane
const TIME_MIN = 300; // ... and only in games that went at least this long past it
const TIME_LOW = 0.8; // farm time under this share of the teammates' median: the gap is time spent elsewhere
const TIME_SAME = 0.95; // farm time at least this share of it: the time was there, the pace wasn't
export const LATE_FROM = 1200; // the late game's time use is read from 20:00 on, ...
const LATE_ALIVE = 300; // ... when the hero was alive for at least this long of it
export const FIGHT_NEAR = 60; // a living hero this close to a death of a fight, at that moment, was in the fight
const AWAY_BEFORE = 20; // a hero who was dead this soon before a fight had only just respawned: not counted away
const AWAY_TRADE = [30, 60]; // an objective the team took this long before or after a lost fight makes absence a trade
const AWAY_LOOK = 15; // what an away hero was doing: combat_type from this long before the fight to its end
const AWAY_CAME = 0.6; // an away hero who ended under this share of their first distance was on the way

const mmssOf = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const teamOf = (t) => (t === 1 || t === "Team1" || t === "k_ECitadelLobbyTeam_Team1" ? 1 : 0);
const median = (a) => {

    const s = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y);
    return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null;

};


// The structure behind team_objective_id (Valve's ECitadelTeamObjective, as a number or its name).
// 9 (Titan) is the Patron's first phase; 0 (Core) is its second, the Weakened Patron, whose fall ends
// the game (36 real matches: 9 falls first, and either team's can fall; 0 only at the very end).
const OBJ_NUM = ["Weakened Patron", "Guardian", "Guardian", "Guardian", "Guardian", "Walker", "Walker", "Walker", "Walker", "Patron", "Shrine", "Shrine", "Base Guardian", "Base Guardian", "Base Guardian", "Base Guardian"];
export function objectiveName(id) {

    if(typeof id === "number")
        return OBJ_NUM[id] || "Objective";
    const s = String(id || "");
    return /Tier1/i.test(s) ? "Guardian" : /Tier2/i.test(s) ? "Walker" : /BarrackBoss/i.test(s) ? "Base Guardian" : /Shield/i.test(s) ? "Shrine" : /Titan/i.test(s) ? "Patron" : /Core/i.test(s) ? "Weakened Patron" : "Objective";

}


// Souls a structure gives the team that destroys it (deadlock.wiki Soul and Walkers pages, read
// 2026-12-20; the Walker's 3,675 is the 2026-09-16 patch's +5%): part to the heroes nearby, the
// rest split across their team.
// objectives a death can be blamed for (the dead-objective rule): the Mid Boss and the base
const OBJ_COUNTED = (o) => o.boss || (o.name !== "Guardian" && o.name !== "Walker");
export const OBJ_SOULS = { Guardian: 1375, Walker: 3675, "Base Guardian": 1000, Shrine: 2000 };


// Respawn seconds at a game time, for matches whose deaths carry no duration. From the wiki's
// table (Respawn time, patch of 2026-09-16): 8 s at 5:00, 38 s at 20:00, 70 s at 30:00, 85 s at
// 40:00, never above 90 s. Straight lines between those points.
const RESPAWN = [[0, 8], [300, 8], [1200, 38], [1800, 70], [2400, 85], [2700, 90]];
export function respawnAt(t) {

    for(let i = 1; i < RESPAWN.length; i++)
        if(t <= RESPAWN[i][0])
            return RESPAWN[i - 1][1] + (RESPAWN[i][1] - RESPAWN[i - 1][1]) * ((t - RESPAWN[i - 1][0]) / (RESPAWN[i][0] - RESPAWN[i - 1][0]));
    return 90;

}


// Which path sample belongs to which moment. deadlock-api's notes on the metadata (OpenAPI description
// of /v1/matches/{id}/metadata, read 2026-12-21): samples carry no timestamps and are only nominally
// interval_s apart, because a path can start late, stop early or run at a different pace; each death
// lines up with a drop of `health` to 0, usually one sample after it; some drops are Rejuvenator revives
// (no death) and some deaths have no drop, so they say to line deaths up with drops by the shift that
// matches most of them. That is done here, with the pace as well: index = pace / interval_s x t + shift.
// Per path: {pace, shift, matched (deaths within a sample of a drop), deaths, nominal (0:00 at sample 0,
// one every interval_s), ok}. ok is false when the path's own deaths say its timing can't be trusted
// (2+ deaths, and no timing lines up half of them): such a path gives no positions at all.
const PACE = [0.9, 1.1, 0.0025]; // paces tried: 90% to 110% of nominal
const SHIFT_MAX = 900; // samples a path may be shifted either way
const MOVE_MIN = 3, MOVE_SHARE = 0.6; // deaths a timing other than nominal must line up: at least this many and this share
const LEAVE_WINDOW = 300; // abandon_match_time_s is set when a reconnect window of about this long runs out (deadlock-api)
export function tracksOf(mp, players = []) {

    const paths = mp && Array.isArray(mp.paths) ? mp.paths : [];
    const step = Number(mp?.interval_s) || 0;
    if(!paths.length || !step)
        return null;
    const deathsBy = new Map(players.map((p) => [p.player_slot, (p.deaths || []).filter((d) => !d.rough).map((d) => d.t)]));
    const out = new Map();
    for(const p of paths) {

        const h = Array.isArray(p.health) ? p.health : null;
        const deaths = deathsBy.get(p.player_slot) || [];
        const track = { pace: 1, shift: 0, matched: null, deaths: deaths.length, nominal: true, ok: true };
        if(h && deaths.length) {

            // a drop is the first sample at 0 health after one above it
            const drop = new Uint8Array(h.length + 2);
            const drops = [];
            for(let i = 1; i < h.length; i++)
                if(h[i - 1] > 0 && !(h[i] > 0)) {

                    drop[i] = 1;
                    drops.push(i);

                }
            // Score a timing (sample index = a x t + b): a death at t shows as a drop at the first sample
            // after it, floor(a x t + b) + 1. 2 points for a death whose drop is there, 1 for a sample off.
            const fit = (a, b) => {

                let score = 0, matched = 0;
                for(const t of deaths) {

                    const r = Math.floor(a * t + b) + 1;
                    if(r >= 0 && drop[r]) {

                        score += 2;
                        matched++;

                    }
                    else if((r >= 1 && drop[r - 1]) || (r >= -1 && drop[r + 1])) {

                        score += 1;
                        matched++;

                    }

                }
                return { score, matched };

            };
            // nominal: sample i is second i x interval_s from 0:00
            const nominal = { ...fit(1 / step, 0), pace: 1, b: 0 };
            let best = nominal;
            if(drops.length)
                for(let k = 0, pace = PACE[0]; pace <= PACE[1] + 1e-9; pace = PACE[0] + ++k * PACE[2]) {

                    const a = pace / step;
                    const tried = new Set();
                    for(const t of deaths)
                        for(const i of drops) {

                            // the shift that puts this death's drop exactly on sample i
                            const b = Math.ceil(i - 1 - a * t);
                            if(Math.abs(b) > SHIFT_MAX || tried.has(b))
                                continue;
                            tried.add(b);
                            const s = fit(a, b);
                            // ties go to the timing nearest nominal
                            const off = (x) => Math.abs(x.pace - 1) * 100 + Math.abs(x.b) / 1000;
                            if(s.score > best.score || (s.score === best.score && off({ pace, b }) < off(best)))
                                best = { ...s, pace, b };

                        }

                }
            // Nominal is the documented timing, so half its deaths lined up is enough. Moving off it takes
            // more: with many paces and shifts tried, two deaths can line up with two drops by chance
            // (smoke test), so it needs three and 60% of the deaths, and more than nominal matched.
            const good = (x) => (x === nominal ? x.matched * 2 >= deaths.length : x.matched >= MOVE_MIN && x.matched >= Math.ceil(deaths.length * MOVE_SHARE));
            if(best !== nominal && !(best.matched > nominal.matched && good(best)))
                best = nominal;
            track.pace = best.pace;
            track.shift = best.b;
            track.matched = best.matched;
            track.nominal = best === nominal;
            track.ok = deaths.length < 2 || good(best);

        }
        const a = track.pace / step;
        // the sample at moment t (-1 outside the path), and the moment of sample i
        track.index = (t) => {

            const i = Math.round(a * t + track.shift);
            return track.ok && i >= 0 ? i : -1;

        };
        track.time = (i) => (i - track.shift) / a;
        // at 0 health the hero is dead or being revived: deadlock-api writes 0, 0 as the position then
        track.alive = (i) => !h || h[i] > 0;
        track.path = p;
        out.set(p.player_slot, track);

    }
    return out;

}


// Where each player stood over the match, from match_paths (Valve's CMsgMatchPlayerPathsData): one
// position a sample, stored as steps of 1/x_resolution between that path's own x_min and x_max (the
// same for y), timed by tracksOf. Returns (slot, t) => {x, y} in game units, or null without paths.
// With `players` (player_slot, deaths) each path is lined up with its deaths first; without them
// sample i is taken as second i x interval_s. No position at 0 health (dead or being revived).
export function pathsOf(mp, players = []) {

    const rx = Number(mp?.x_resolution) || 0, ry = Number(mp?.y_resolution) || 0;
    const tracks = rx && ry ? tracksOf(mp, players) : null;
    if(!tracks)
        return null;
    return (slot, t) => {

        const k = tracks.get(slot), p = k?.path;
        let i = k ? k.index(t) : -1;
        // at a death the nearest sample can be the first one at 0 health: the one before is where they fell
        if(i > 0 && !k.alive(i) && k.alive(i - 1))
            i--;
        if(!p || !Array.isArray(p.x_pos) || !Array.isArray(p.y_pos) || i < 0 || i >= p.x_pos.length || i >= p.y_pos.length || !k.alive(i))
            return null;
        return { x: p.x_min + (p.x_pos[i] / rx) * (p.x_max - p.x_min), y: p.y_min + (p.y_pos[i] / ry) * (p.y_max - p.y_min) };

    };

}


// The match's average rank as a badge (tier * 10 + subrank), or 0. Real metadata (Dec 21 sample) has no
// average_badge and 0 in average_badge_team0/1, but each player's rank is in player_rank_data. Ranks
// are averaged on a flat scale (tier * 6 + subrank, as the badges skip 7 to 9): a plain mean of 106 and
// 111 would be 108, which is no rank and falls between the rank groups. On the first real sample this
// gives Valve's own average (113) where the plain mean gave 112.
const flatRank = (b) => Math.floor(b / 10) * 6 + (b % 10);
const fromFlat = (f) => Math.floor((f - 1) / 6) * 10 + ((f - 1) % 6) + 1;
export function matchBadge(mi) {

    if(mi?.average_badge > 0)
        return mi.average_badge;
    const mean = (badges) => {

        const ok = badges.map(Number).filter((b) => b > 0 && b % 10 >= 1 && b % 10 <= 6);
        return ok.length ? fromFlat(Math.round(ok.reduce((n, b) => n + flatRank(b), 0) / ok.length)) : 0;

    };
    const teams = [mi?.average_badge_team0, mi?.average_badge_team1];
    if(teams.every((b) => b > 0))
        return mean(teams);
    return mean((mi?.players || []).map((p) => p.player_rank_data?.initial_display_rank ?? p.player_rank_initial_display_rank ?? 0));

}


// When a player who left the match was last in it, or null for one who stayed. deadlock-api's notes:
// abandon_match_time_s is set when the reconnect window of about 300 s runs out, so a leaver's path
// usually ends about 300 s before it (or at it, for one who left on purpose), and a path stops when its
// player disconnects. The path's end when it is trusted and not after the abandon time, else 300 s before it.
export function goneAt(p, tracks) {

    const a = Number(p.abandon_match_time_s) || 0;
    if(!a)
        return null;
    const k = tracks?.get(p.player_slot), n = Math.min(k?.path?.x_pos?.length ?? 0, k?.path?.y_pos?.length ?? Infinity);
    const end = k?.ok && n ? k.time(n - 1) : null;
    return Math.round(Math.max(0, end != null && end <= a + 5 ? end : a - LEAVE_WINDOW));

}


// Valve's combat_type for each path sample (ECombatType), as a number or its enum name.
const COMBAT = ["out", "heroes", "npc", "neutral"];
function combatKind(v) {

    if(typeof v === "number")
        return COMBAT[v] || "out";
    const s = String(v);
    return /EnemyNPC/i.test(s) ? "npc" : /Neutral/i.test(s) ? "neutral" : /Player/i.test(s) ? "heroes" : "out";

}


// Where each player's time went from 10:00 on: hitting enemy troopers and structures (npc), neutrals
// (camps, Sinners, Mid Boss), fighting heroes, out of combat, and dead, each as a share of the time.
// From Valve's combat_type in match_paths, one entry every interval_s from 0:00. Dead comes from the
// deaths, so a respawn timer never reads as time out of combat. `farm` is npc + neutral; `farmAlive`
// is the same share of the time alive, so deaths (costed on their own) don't lower it.
// null when the paths carry no combat_type or cover too little of the game after 10:00.
export function timeUseOf(mp, players, dur) {

    const step = Number(mp?.interval_s) || 0;
    const tracks = tracksOf(mp, players);
    if(!step || !tracks || dur < TIME_FROM + TIME_MIN)
        return null;
    const first = Math.ceil(TIME_FROM / step), last = Math.floor(dur / step);
    const out = new Map();
    for(const p of players) {

        const k = tracks.get(p.player_slot), ct = k?.path.combat_type;
        if(!Array.isArray(ct))
            continue;
        const n = { npc: 0, neutral: 0, heroes: 0, out: 0, dead: 0 };
        // the same counts from 20:00 on, alive samples only
        const late = { npc: 0, neutral: 0, heroes: 0, out: 0 };
        let total = 0, lateAlive = 0;
        for(let j = first; j <= last; j++) {

            const t = j * step, i = k.index(t);
            if(i < 0 || i >= ct.length)
                continue;
            // 0 health without a death is a Rejuvenator revive: a few seconds that count as down
            const kind = p.deaths.some((d) => d.t <= t && t < d.t + d.dur) || !k.alive(i) ? "dead" : combatKind(ct[i]);
            n[kind]++;
            total++;
            if(t >= LATE_FROM && kind !== "dead") {

                late[kind]++;
                lateAlive++;

            }

        }
        // a path that stops well before the end, or whose timing can't be trusted, can't speak for the game
        if(total < (last - first + 1) * 0.9)
            continue;
        const share = Object.fromEntries(Object.entries(n).map(([key, v]) => [key, v / total]));
        // late: shares of the time alive from 20:00 on (null when the hero was alive too little of it)
        const lateShare = lateAlive * step >= LATE_ALIVE ? { npc: late.npc / lateAlive, neutral: late.neutral / lateAlive, heroes: late.heroes / lateAlive, out: late.out / lateAlive, dead: 0, farm: (late.npc + late.neutral) / lateAlive, alive: lateAlive * step } : null;
        out.set(p.player_slot, { ...share, farm: share.npc + share.neutral, farmAlive: total > n.dead ? (n.npc + n.neutral) / (total - n.dead) : 0, late: lateShare });

    }
    return out.size ? out : null;

}


// For each death, metres to the closest teammate who was alive at that moment (null when the data
// can't tell, or when every teammate was dead). The dead hero's spot is death_pos when recorded. With
// combat_type, d.allyFought says whether that teammate spent a quarter or more of the ALLY_LOOK seconds
// before the death fighting heroes (null without combat_type): then it was a small fight, not a teammate
// standing by.
const ALLY_LOOK = 10;
function markAllies(players, at, combat = () => null) {

    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / UNITS_PER_M;
    for(const p of players)
        for(const d of p.deaths) {

            const here = d.pos || at(p.player_slot, d.t);
            if(!here)
                continue;
            const near = players.filter((x) => x.team === p.team && x !== p && !x.deaths.some((o) => o.t < d.t && d.t < o.t + o.dur))
                .map((x) => [x, at(x.player_slot, d.t)]).filter(([, pos]) => pos).map(([x, pos]) => [x, dist(here, pos)]).sort((a, b) => a[1] - b[1]);
            d.ally = near.length ? near[0][1] : null;
            if(near.length) {

                let seen = 0, heroes = 0;
                for(let t = Math.max(0, d.t - ALLY_LOOK); t <= d.t; t++) {

                    const k = combat(near[0][0].player_slot, t);
                    if(k) {

                        seen++;
                        heroes += k === "heroes";

                    }

                }
                d.allyFought = seen ? heroes / seen >= 0.25 : null;

            }

        }

}


// Valve's combat_type at time t for a player, as "out", "heroes", "npc" or "neutral" (null without it,
// and at 0 health). Timed by tracksOf.
function combatOf(tracks) {

    return (slot, t) => {

        const k = tracks?.get(slot), ct = k?.path.combat_type;
        if(!Array.isArray(ct))
            return null;
        const i = k.index(t);
        return i >= 0 && i < ct.length && k.alive(i) ? combatKind(ct[i]) : null;

    };

}


// Who was in each fight, from positions. Each fight gets f.spots (where each of its deaths happened:
// death_pos, else the dead hero's path at that moment), f.near(p) (metres from p to the closest of
// those deaths, at the moment each happened; null when p's position isn't known) and f.size: heroes of
// each team in the fight, [team 0, team 1]. In the fight means: died in it, landed one of its kills, or
// stood alive within FIGHT_NEAR of one of its deaths when it happened. A fight with no placed death
// gets no size.
function sizeFights(players, fights, at) {

    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / UNITS_PER_M;
    for(const f of fights) {

        f.spots = f.list.map((d) => ({ t: d.t, at: d.pos || at(d.slot, d.t) })).filter((x) => x.at);
        f.near = (p) => {

            const ds = f.spots.map((s) => {

                const here = at(p.player_slot, s.t);
                return here ? dist(here, s.at) : null;

            }).filter((v) => v != null);
            return ds.length ? Math.min(...ds) : null;

        };
        if(!f.spots.length)
            continue;
        const took = (p) => f.list.some((d) => d.slot === p.player_slot || d.killer === p.player_slot);
        const inFight = (p) => took(p) || (!deadIn(p, f.start, f.end + 1) && (f.near(p) ?? Infinity) <= FIGHT_NEAR);
        // who was in it on each side (slots), for the board to mark
        f.who = [0, 1].map((team) => players.filter((p) => p.team === team && inFight(p)).map((p) => p.player_slot));
        f.size = f.who.map((l) => l.length);

    }

}


const MAP_COLS = 64; // cells across the walked-ground grid behind the deaths map


// Where every death happened, for the match page's map. The ground behind is everywhere a living hero
// stood in this match (their paths, binned into a grid), so the map draws itself from the data and no
// picture or coordinate frame has to be guessed. It is turned (in steps of 90 degrees, never mirrored)
// so each team's base, where its heroes stood at 0:00, is at its own end: team 0 at the bottom, team 1
// at the top. Positions are 0..1 across (x) and 0..aspect down (y).
// Returns {aspect, cols, rows, cells: [[col, row, level 1..4]], base: [{x, y}, {x, y}] or null, mid
// (the line halfway between the bases, or null), deaths: [{x, y, t, team, slot, killer, kx, ky, alone,
// fight: [lost by team 0, lost by team 1], enemyHalf, depth, fell}], unplaced (a count), unplacedAt (their times)} or null
// without positions.
export function deathMapOf(mp, players, fights, objectives = []) {

    const paths = Array.isArray(mp?.paths) ? mp.paths : [];
    const step = Number(mp?.interval_s) || 0, rx = Number(mp?.x_resolution) || 0, ry = Number(mp?.y_resolution) || 0;
    if(!paths.length || !step || !rx || !ry)
        return null;
    const tracks = tracksOf(mp, players);
    const point = (p, i) => (i >= 0 && i < p.x_pos.length && i < p.y_pos.length && isFinite(p.x_pos[i]) && isFinite(p.y_pos[i]) && tracks.get(p.player_slot).alive(i)
        ? { x: p.x_min + (p.x_pos[i] / rx) * (p.x_max - p.x_min), y: p.y_min + (p.y_pos[i] / ry) * (p.y_max - p.y_min) } : null);
    const bySlot = new Map(players.map((p) => [p.player_slot, p]));
    const walked = paths.filter((p) => Array.isArray(p.x_pos) && Array.isArray(p.y_pos) && bySlot.has(p.player_slot) && tracks.get(p.player_slot)?.ok);
    if(!walked.length)
        return null;
    const at = pathsOf(mp, players);

    // each team's base: the middle of where its heroes stood at 0:00 (a path that starts late has no 0:00)
    const base = [0, 1].map((team) => {

        const at0 = walked.filter((p) => bySlot.get(p.player_slot).team === team).map((p) => at(p.player_slot, 0)).filter(Boolean);
        return at0.length ? { x: at0.reduce((n, q) => n + q.x, 0) / at0.length, y: at0.reduce((n, q) => n + q.y, 0) / at0.length } : null;

    });
    // "up" points from team 0's base to team 1's along the map's nearer axis; "right" is up turned a
    // quarter clockwise, so the map is only turned, never flipped
    let up = { x: 0, y: 1 };
    if(base[0] && base[1]) {

        const dx = base[1].x - base[0].x, dy = base[1].y - base[0].y;
        if(Math.abs(dx) > Math.abs(dy))
            up = { x: Math.sign(dx) || 1, y: 0 };
        else if(dy)
            up = { x: 0, y: Math.sign(dy) };

    }
    const turn = (q) => ({ x: q.x * up.y - q.y * up.x, y: -(q.x * up.x + q.y * up.y) });

    // ground walked by living heroes
    const ground = [];
    for(const p of walked) {

        const dead = bySlot.get(p.player_slot).deaths, k = tracks.get(p.player_slot);
        const n = Math.min(p.x_pos.length, p.y_pos.length);
        for(let i = 0; i < n; i++) {

            const t = k.time(i);
            if(dead.some((d) => d.t <= t && t < d.t + d.dur))
                continue;
            const q = point(p, i);
            if(q)
                ground.push(turn(q));

        }

    }
    const placed = [], unplacedAt = [];
    for(const f of fights)
        for(const d of f.list) {

            const q = d.pos || at(d.slot, d.t);
            if(!q) {

                unplacedAt.push(d.t);
                continue;

            }
            placed.push({ d, f, q: turn(q), k: d.kpos ? turn(d.kpos) : null });

        }
    const all = [...ground, ...placed.map((x) => x.q)];
    if(!all.length)
        return null;
    // a loop, not Math.min(...list): a long match at one sample a second has tens of thousands of points
    const lo = { x: Infinity, y: Infinity }, hi = { x: -Infinity, y: -Infinity };
    for(const q of all) {

        lo.x = Math.min(lo.x, q.x);
        lo.y = Math.min(lo.y, q.y);
        hi.x = Math.max(hi.x, q.x);
        hi.y = Math.max(hi.y, q.y);

    }
    // a frame at most twice as tall as wide (and the other way round), with a small margin, centred
    const span = { x: hi.x - lo.x, y: hi.y - lo.y };
    const size = Math.max(span.x, span.y / 2, 1) * 1.06;
    const sizeY = Math.max(span.y, size / 2, 1) * 1.06;
    const aspect = Math.min(2, sizeY / size);
    const ox = lo.x - (size - span.x) / 2, oy = lo.y - (sizeY - span.y) / 2;
    const norm = (q) => ({ x: (q.x - ox) / size, y: ((q.y - oy) / sizeY) * aspect });

    const cols = MAP_COLS, rows = Math.max(1, Math.round(cols * aspect));
    const count = new Map();
    for(const g of ground) {

        const q = norm(g);
        const c = Math.min(cols - 1, Math.max(0, Math.floor(q.x * cols))), r = Math.min(rows - 1, Math.max(0, Math.floor((q.y / aspect) * rows)));
        count.set(r * cols + c, (count.get(r * cols + c) || 0) + 1);

    }
    // four shades, on a log scale so a lane walked all game doesn't wash out a jungle path
    const top = Math.log1p([...count.values()].reduce((a, b) => Math.max(a, b), 1));
    const cells = [...count].map(([k, n]) => [k % cols, Math.floor(k / cols), 1 + Math.min(3, Math.floor((Math.log1p(n) / top) * 4))]);
    const bases = base[0] && base[1] ? base.map((b) => norm(turn(b))) : null;
    const mid = bases ? (bases[0].y + bases[1].y) / 2 : null;
    // depth: how far the death was from the dead hero's own base toward the enemy's, 0 at its own base and
    // 1 at theirs (measured along the line between them; a little under 0 or over 1 behind a base)
    const gap = bases ? bases[0].y - bases[1].y : 0;
    const deaths = placed.map(({ d, f, q, k }) => {

        const n = norm(q), kn = k ? norm(k) : null;
        return { x: n.x, y: n.y, t: d.t, team: d.team, slot: d.slot, killer: d.killer, kx: kn?.x ?? null, ky: kn?.y ?? null,
            alone: f.list.length === 1, fight: f.lost, enemyHalf: mid == null ? null : d.team === 0 ? n.y < mid : n.y > mid,
            // the enemy took one of this team's objectives during the fight or just after it (as playerMistakes' defending)
            fell: objectives.some((o) => o.by !== d.team && o.t >= f.start - 30 && o.t <= f.end + 60),
            depth: !gap ? null : d.team === 0 ? (bases[0].y - n.y) / gap : (n.y - bases[1].y) / gap };

    }).sort((a, b) => a.t - b.t);
    return { aspect, cols, rows, cells, base: bases, mid, deaths, unplaced: unplacedAt.length, unplacedAt };

}


// Was a player dead at any moment between from and to?
const deadIn = (p, from, to) => p.deaths.some((d) => d.t < to && d.t + d.dur > from);


// Where a structure stands in game units (the inverse of mapdata's toBoard), or null when the map has
// no place for it. Places are the middle of the heroes hitting it as it fell, over many matches.
function structureAt(owner, id) {

    const o = MAP.objectives.find((x) => x.team === owner && x.id === id);
    if(!o)
        return null;
    const { ox, oy, size, sizeY } = MAP.frame;
    // the board is turned so "up" (0, 1) points to the top: board x is game x, board y is minus game y
    return { x: o.x * size + ox, y: -((o.y / MAP.aspect) * sizeY + oy) };

}


// Each living hero's own-structure falls after FALL_FROM (lane towers to the base, not the Mid Boss), for
// the study script's trade question (roadmap 1, not shown): was the hero away from the structure as it
// fell (FALL_AWAY), did their team take an enemy structure within TRADE_WINDOW of it, and was the hero at
// that trade (TRADE_AT of the enemy structure). Returns slot => [{t, name, far, away, teamTraded, atTrade, behind}].
const FALL_FROM = 600, FALL_AWAY = 100, TRADE_WINDOW = 60, TRADE_AT = 40;
function fallsOf(players, raw, at, lead = []) {

    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / UNITS_PER_M;
    const all = (raw || []).filter((o) => o.destroyed_time_s).map((o) => ({ t: o.destroyed_time_s, owner: teamOf(o.team), id: o.team_objective_id, name: objectiveName(o.team_objective_id) }));
    const out = new Map();
    const up = (p, t) => (p.gone == null || p.gone > t) && !p.deaths.some((d) => d.t <= t && t < d.t + d.dur);
    for(const o of all) {

        const place = structureAt(o.owner, o.id);
        if(o.t < FALL_FROM || !place)
            continue;
        const trades = all.filter((x) => x.owner !== o.owner && Math.abs(x.t - o.t) <= TRADE_WINDOW).map((x) => ({ ...x, place: structureAt(x.owner, x.id) }));
        for(const p of players.filter((x) => x.team === o.owner && up(x, o.t))) {

            const q = at(p.player_slot, o.t);
            if(!q)
                continue;
            const far = Math.round(dist(q, place));
            // at a trade: within TRADE_AT of an enemy structure as it fell
            const atTrade = trades.some((x) => {

                const w = x.place && at(p.player_slot, x.t);
                return !!w && dist(w, x.place) <= TRADE_AT;

            });
            const e = { t: o.t, name: o.name, far, away: far > FALL_AWAY, teamTraded: trades.length > 0, atTrade, behind: behindAt(lead, o.t, p.team) || 0 };
            (out.get(p.player_slot) || out.set(p.player_slot, []).get(p.player_slot)).push(e);

        }

    }
    return out;

}


// The team that lost a fight took an objective around it: a split push that took something while the
// rest fought is a trade (Metro), not a hero missing or a fight taken short.
const traded = (f, objectives, team) => objectives.some((o) => o.by === team && o.t >= f.start - AWAY_TRADE[0] && o.t <= f.end + AWAY_TRADE[1]);


// Heroes who were alive and away while their team lost a fight (lost two or more heroes after the lane
// phase): never within FIGHT_NEAR of any of its deaths at the moment it happened, not dead or only just
// respawned, not fighting heroes elsewhere, and their team took no objective around it (a split push
// that takes a Walker while the team fights is a trade: Metro). Who was in the fight on each side is
// f.size (sizeFights). Returns slot => list of {t, end, far, start, came, doing, own, foe, lost}. Needs
// positions; combat_type only adds what the hero was doing. Deadlock Handbook mid game (2026-11-28):
// group when there is something to take, arrive about 30 s early; a hero who farms all game and never
// joins fights hurts the team. Each entry also says whether the enemy took one of the team's objectives
// around the fight (defending: the fight came to the team) and how far behind the team was (behind, souls),
// so the study script can tell fights the team chose from fights forced on it.
function awayOf(players, fights, objectives, at, combat, lead = []) {

    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / UNITS_PER_M;
    const out = new Map();
    for(const f of fights) {

        if(f.winner == null || f.start <= LANE_END || !f.size)
            continue;
        const lost = 1 - f.winner;
        if(f.lost[lost] < 2 || traded(f, objectives, lost))
            continue;
        const own = f.size[lost], foe = f.size[f.winner];
        const defending = objectives.some((o) => o.by === f.winner && o.t >= f.start - 30 && o.t <= f.end + 60);
        const behind = behindAt(lead, f.start, lost) || 0;
        for(const p of players) {

            if(p.team !== lost || (p.gone != null && p.gone <= f.end) || f.list.some((d) => d.slot === p.player_slot || d.killer === p.player_slot) || deadIn(p, f.start - AWAY_BEFORE, f.end + 1))
                continue;
            const far = f.near(p);
            if(far == null || far <= FIGHT_NEAR)
                continue;
            // what the hero was doing meanwhile, from combat_type: fighting heroes elsewhere isn't away
            const kinds = { out: 0, heroes: 0, npc: 0, neutral: 0 };
            let seen = 0;
            for(let t = Math.max(0, f.start - AWAY_LOOK); t <= f.end; t++) {

                const k = combat(p.player_slot, t);
                if(k) {

                    kinds[k]++;
                    seen++;

                }

            }
            if(seen && kinds.heroes / seen >= 0.25)
                continue;
            const doing = seen ? Object.entries(kinds).sort((a, b) => b[1] - a[1])[0][0] : null;
            const from = at(p.player_slot, f.start), first = f.spots[0].at;
            const start = from ? dist(from, first) : null;
            const list = out.get(p.player_slot) || [];
            list.push({ t: f.start, end: f.end, far, start, came: start != null && far < start * AWAY_CAME, doing, own, foe, lost: f.lost[lost], killed: f.lost[f.winner], defending, behind });
            out.set(p.player_slot, list);

        }

    }
    return out;

}


// Fights each team lost after the lane phase with fewer heroes there than the enemy, and traded nothing
// for. Per team: {lost: lost fights with a known size, short: [{t, own, foe, lost, killed, away, slots}]}
// (away: heroes of that team counted away from it; slots: its heroes that were in the fight). Fights are often lost to numbers: the Deadlock
// Handbook (mid game, 2026-11-28) and Metro say to group before taking a fight or an objective, and
// to back off when heroes are missing.
function shortFightsOf(fights, objectives, away) {

    return [0, 1].map((team) => {

        // a team down a hero because one left lost it to that, not to how it grouped
        const lost = fights.filter((f) => f.winner === 1 - team && f.size && f.start > LANE_END && f.lost[team] >= 2 && !traded(f, objectives, team) && !((f.down?.[team] || 0) > (f.down?.[1 - team] || 0)));
        const short = lost.filter((f) => f.size[team] < f.size[1 - team]).map((f) => ({ t: f.start, own: f.size[team], foe: f.size[1 - team], lost: f.lost[team], killed: f.lost[1 - team],
            away: [...away.values()].filter((l) => l.some((x) => x.t === f.start)).length, slots: f.who?.[team] || [] }));
        return { lost: lost.length, short };

    });

}


// Late to a fight the team opened (study only): after the lanes, the team drew first blood in a fight of
// two or more deaths, and a hero of that team who was up, not leaving and had no part in the deaths
// stood WALK_FROM to WALK_TO m from that first death as it happened, close enough to have been there.
// It is a moment the hero chose, unlike a fight that came to them (roadmap 1). Each entry: {t, start
// (m at the first death), came (got within FIGHT_NEAR before it ended), won (the team won the fight
// by the fight rule), behind (souls behind at the start, 0 if not)}.
const WALK_FROM = 90, WALK_TO = 180;
function lateOf(players, fights, at, lead = []) {

    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / UNITS_PER_M;
    const out = new Map(), chances = new Map();
    out.chances = chances;
    for(const f of fights) {

        if(f.start <= LANE_END || f.list.length < 2 || !f.spots?.length)
            continue;
        const team = 1 - f.list[0].team; // the side that landed the first kill
        const first = f.spots[0];
        if(first.t !== f.start)
            continue;
        for(const p of players) {

            if(p.team !== team || (p.gone != null && p.gone <= f.end) || f.list.some((d) => d.slot === p.player_slot || d.killer === p.player_slot) || deadIn(p, f.start - AWAY_BEFORE, f.end + 1))
                continue;
            const from = at(p.player_slot, f.start);
            const start = from ? dist(from, first.at) : null;
            const far = f.near(p);
            // every fight the team opened while the hero was free counts as a chance, wherever they stood
            const c = chances.get(p.player_slot) || { n: 0, absent: 0 };
            c.n++;
            if(far == null || far > FIGHT_NEAR)
                c.absent++;
            chances.set(p.player_slot, c);
            if(start == null || start <= WALK_FROM || start > WALK_TO)
                continue;
            const list = out.get(p.player_slot) || [];
            list.push({ t: f.start, start, came: far != null && far <= FIGHT_NEAR, won: f.winner === team, behind: behindAt(lead, f.start, team) || 0 });
            out.set(p.player_slot, list);

        }

    }
    return out;

}


// How far behind a team was at a moment: the souls gap, read in a straight line between the samples around
// it, when it was at least LEAD_HELD and LEAD_SHARE of the team's own souls (as for a lead not used), else 0.
// `lead` holds [time, hidden king's lead, the trailing team's souls] rows in time order.
export function behindAt(lead, t, team) {

    if(!lead.length)
        return 0;
    // the rows on either side of t (the first or last row alone outside them)
    const i = lead.findIndex((r) => r[0] >= t);
    const a = i < 0 ? lead[lead.length - 1] : lead[Math.max(0, i - 1)], b = i < 0 ? a : lead[i];
    const f = b[0] > a[0] ? (t - a[0]) / (b[0] - a[0]) : 0;
    const at = a[1] + (b[1] - a[1]) * f, low = a[2] + (b[2] - a[2]) * f;
    const gap = team === 0 ? -at : at;
    return gap > 0 && gap >= Math.max(LEAD_HELD, LEAD_SHARE * low) ? Math.round(gap) : 0;

}


// A stat at time t, read in a straight line between the samples around it (0 at the start).
export function valueAt(stats, t, key = "net_worth") {

    let prev = { time_stamp_s: 0, [key]: 0 };
    for(const s of stats || []) {

        if(s.time_stamp_s >= t) {

            const span = s.time_stamp_s - prev.time_stamp_s;
            return span > 0 ? (prev[key] || 0) + ((s[key] || 0) - (prev[key] || 0)) * ((t - prev.time_stamp_s) / span) : s[key] || 0;

        }
        prev = s;

    }
    return prev[key] || 0;

}


// Souls a player held but had not spent at time t: net worth at the last sample at or before
// t - lag, minus the cost of the items owned at t. Net worth counts owned items at their price plus
// the souls in hand (in 17,500 pro games on the data branch, net worth minus owned items was never
// below zero at the end). Reading the sample before t and the items at t can only make the
// number smaller, so it never overstates. null when there is no sample that early or no prices.
export function unspentAt(p, t, itemCost, lag = 0) {

    const at = (p.stats || []).filter((s) => s.time_stamp_s <= t - lag).pop();
    if(!at)
        return null;
    let owned = 0;
    for(const x of p.items || []) {

        const c = itemCost(x.item_id);
        if(c && (x.game_time_s || 0) <= t && !(x.sold_time_s && x.sold_time_s <= t))
            owned += c;

    }
    return (at.net_worth || 0) - owned;

}


// Souls per second a player earned over the sample window around t.
function rateAt(stats, t) {

    const list = stats || [];
    let a = { time_stamp_s: 0, net_worth: 0 }, b = null;
    for(const s of list) {

        if(s.time_stamp_s < t)
            a = s;
        else {

            b = s;
            break;

        }

    }
    b ||= list[list.length - 1];
    if(!b || b.time_stamp_s <= a.time_stamp_s)
        return null;
    return ((b.net_worth || 0) - (a.net_worth || 0)) / (b.time_stamp_s - a.time_stamp_s);

}


// ---- the souls tab: each player's souls over the game, souls a minute in each stretch against
// the lobby, and each item's buy time against the hero's usual time at the match's rank.
export const STRETCHES = [{ k: "lane", label: "To 9:00", from: 0, to: LANE_END }, { k: "mid", label: "9–20 min", from: LANE_END, to: 1200 }, { k: "late", label: "20:00 on", from: 1200, to: Infinity }];
const STRETCH_MIN = 180; // a stretch shorter than this (a game that ended just past 20:00) is left out
export const ITEM_OFF = [60, 0.1]; // a buy counts as earlier or later than usual when off by this many seconds and this share
const TOP_BOTTOM = 3; // in each stretch the lobby's top and bottom three are marked

export const ITEM_SHARE = 0.25; // with a share known, a buy is marked when in the soonest or the latest quarter

// A buy at t against a usual (average) time, seconds or null: how far off, and whether by enough to
// mark. share (core.js orderTimes): the fraction of those players who had the item by t. When known it
// decides the mark, since the average sits late (buy times run long to the right).
export function timing(t, usual, share = null) {

    const off = usual ? t - usual : null;
    if(share != null && usual)
        return { usual, off, share, early: share <= ITEM_SHARE, late: share >= 1 - ITEM_SHARE };
    const big = off != null && Math.abs(off) >= Math.max(ITEM_OFF[0], ITEM_OFF[1] * usual);
    return { usual: usual || null, off, share: null, early: big && off < 0, late: big && off > 0 };

}


// mi: match_info. itemTime(hero, item, badge) is the hero's usual buy time of an item at that rank
// (seconds, or null); gone (slot -> seconds) says when a player left, else abandon_match_time_s.
// Returns null when fewer than two players have samples.
export function econOf(mi, { itemTime = () => null, itemCost = () => null, badge = null, gone = {} } = {}) {

    const raw = (mi.players || []).filter((p) => (p.stats || []).length);
    if(raw.length < 2)
        return null;
    const dur = mi.duration_s || Math.max(...raw.map((p) => p.stats[p.stats.length - 1].time_stamp_s));
    const stretches = STRETCHES.map((x) => ({ ...x, to: Math.min(x.to, dur) })).filter((x) => x.to - x.from >= STRETCH_MIN);
    const players = raw.map((p) => {

        const stats = p.stats.slice().sort((a, b) => a.time_stamp_s - b.time_stamp_s);
        // real metadata has abandon_match_time_s 0 for everyone who stayed: 0 is "never left"
        const left = gone[p.player_slot] ?? (Number(p.abandon_match_time_s) || null);
        // the samples stop short of the end: the final net worth closes the line at the match's end
        // (for a player still there), so the graph, the last stretch and the whole game reach it
        const last = stats[stats.length - 1];
        if(p.net_worth && left == null && last.time_stamp_s < dur - 15)
            stats.push({ time_stamp_s: dur, net_worth: p.net_worth });
        const line = [[0, 0], ...stats.filter((s) => s.time_stamp_s <= dur).map((s) => [s.time_stamp_s, s.net_worth || 0])];
        // souls a minute in a stretch; none for a player who had left before it ended
        const rate = (x) => (left != null && left < x.to ? null : ((valueAt(stats, x.to) - valueAt(stats, x.from)) / (x.to - x.from)) * 60);
        const items = (p.items || []).filter((x) => x.game_time_s != null && (itemCost(x.item_id) || 0) > 0).sort((a, b) => a.game_time_s - b.game_time_s).map((x) => {

            return { id: x.item_id, t: x.game_time_s, sold: x.sold_time_s || null, cost: itemCost(x.item_id), ...timing(x.game_time_s, itemTime(p.hero_id, x.item_id, badge)) };

        });
        return {
            slot: p.player_slot, account_id: p.account_id, hero_id: p.hero_id, team: teamOf(p.team), lane: p.assigned_lane, left,
            line,
            // the whole game read from the same samples as the stretches and the graph, so the numbers agree
            rates: stretches.map(rate), whole: left != null && left < dur ? null : (valueAt(stats, dur) / dur) * 60,
            items, deaths: (p.death_details || []).map((d) => d.game_time_s).filter((t) => t != null && t <= dur).sort((a, b) => a - b),
        };

    });
    // each stretch (and the whole game, last): lobby place among the players who were there, and
    // each team's median
    const cols = [...stretches.map((_, i) => (P) => P.rates[i]), (P) => P.whole];
    const place = cols.map((f) => {

        const ranked = players.filter((P) => f(P) != null).sort((a, b) => f(b) - f(a));
        return { n: ranked.length, of: new Map(ranked.map((P, i) => [P.slot, i + 1])), team: [0, 1].map((t) => median(players.filter((P) => P.team === t).map(f))) };

    });
    for(const P of players) {

        P.place = place.map((c) => c.of.get(P.slot) ?? null);
        P.mark = place.map((c, i) => (P.place[i] == null || c.n < 2 * TOP_BOTTOM ? "" : P.place[i] <= TOP_BOTTOM ? "up" : P.place[i] > c.n - TOP_BOTTOM ? "down" : ""));

    }
    return { dur, won: teamOf(mi.winning_team), stretches, players, teamMedian: place.map((c) => c.team), counted: place.map((c) => c.n) };

}


// ---- the lanes card: each lane's heroes at 9:00 (souls, last hits out of Valve's possible count,
// denies, deaths) and each hero's first item of LANE_BIG souls and up against that item's usual
// time at the match's rank. The lane opponents are each number's baseline; the big item is the
// one where the top quarter of pro regulars pulls ahead (knowledge/top-players.md, hour 19).
// a lane counts as lost when behind the lane opponents at 9:00 by this many souls and this share of
// theirs (90 real ranked matches: 800 alone marked 21% of winners and 34% of losers; with 15% too,
// 14% and 29%, and the same 800 matters more at 5k than at 8k)
export const LANE_GAP = 800;
export const LANE_SHARE = 0.15;
export const LANE_BIG = 3200; // tier 3: the cheapest price of 3,000 and up in the shop
export const RACE_EVEN = 30; // first big items this close count as a tie in the lane

// mi: match_info. itemCost(item) in souls, itemTime(hero, item, badge) the usual buy time (seconds,
// or null). Returns [{lane, souls: [team 0, team 1], lead (team 0 minus team 1), heroes, race}] for
// lanes with a hero on each side and samples reaching 9:00; race is {team, by} when one side's first
// big item came RACE_EVEN s or more before the other's, {team: null} for a tie, null when a side
// bought none.
export function lanesOf(mi, { itemCost = () => null, itemTime = () => null, badge = null } = {}) {

    const reach = (p) => (p.stats || []).some((s) => s.time_stamp_s >= LANE_END);
    const byLane = new Map();
    for(const p of mi.players || []) {

        if(p.assigned_lane == null || !reach(p))
            continue;
        const stats = p.stats.slice().sort((a, b) => a.time_stamp_s - b.time_stamp_s);
        const first = (p.items || []).filter((x) => x.game_time_s > 0 && (itemCost(x.item_id) || 0) >= LANE_BIG).sort((a, b) => a.game_time_s - b.game_time_s)[0];
        const usual = first ? itemTime(p.hero_id, first.item_id, badge) || null : null;
        // possible_creeps: Valve's count of the troopers the hero could have last-hit (its exact rule
        // isn't published; on the first real match every hero's last hits were at or under it). Older
        // samples don't have it, and then no share is shown
        const possible = stats.some((s) => s.possible_creeps != null) ? Math.round(valueAt(stats, LANE_END, "possible_creeps")) : null;
        const H = {
            slot: p.player_slot, account_id: p.account_id, hero_id: p.hero_id, team: teamOf(p.team),
            souls: Math.round(valueAt(stats, LANE_END)), lh: Math.round(valueAt(stats, LANE_END, "creep_kills")), possible,
            denies: Math.round(valueAt(stats, LANE_END, "denies")),
            deaths: (p.death_details || []).filter((d) => d.game_time_s != null && d.game_time_s <= LANE_END).length,
            big: first ? { id: first.item_id, t: first.game_time_s, usual, off: usual ? first.game_time_s - usual : null } : null,
        };
        if(!byLane.has(p.assigned_lane))
            byLane.set(p.assigned_lane, []);
        byLane.get(p.assigned_lane).push(H);

    }
    return [...byLane.entries()].sort((a, b) => a[0] - b[0]).map(([lane, heroes]) => {

        heroes.sort((a, b) => a.team - b.team || b.souls - a.souls);
        const side = (t) => heroes.filter((H) => H.team === t);
        if(!side(0).length || !side(1).length)
            return null;
        const souls = [0, 1].map((t) => side(t).reduce((n, H) => n + H.souls, 0));
        // each side's first big item: the sooner of its heroes'
        const firsts = [0, 1].map((t) => Math.min(...side(t).map((H) => H.big?.t ?? Infinity)));
        const race = firsts.some((t) => t === Infinity) ? null
            : Math.abs(firsts[0] - firsts[1]) < RACE_EVEN ? { team: null, by: Math.abs(firsts[0] - firsts[1]) }
                : { team: firsts[0] < firsts[1] ? 0 : 1, by: Math.abs(firsts[0] - firsts[1]) };
        for(const H of heroes)
            H.first = race != null && race.team === H.team && H.big?.t === firsts[H.team];
        return { lane, souls, lead: souls[0] - souls[1], heroes, race };

    }).filter(Boolean);

}


// ---- what killed each hero, from Valve's damage matrix (match_info.damage_matrix). Lethal damage
// (stat_type 4) is the damage a target took in the moments (about 40 s) before each time its health
// reached 0, revives included; each series is cumulative and right-aligned to sample_time_s
// (deadlock-api's notes). Damage is listed under a group (Bullet, Ability, Melee, Misc,
// UnknownAbility) and again under the exact source, so one of the two is read: the groups where a
// dealer has them, else the exact sources sorted by their class names (marked `guess`). Slot 0 is
// every unit that is not a hero (troopers, structures, neutrals, the Mid Boss, summons).
export const KILL_KINDS = ["gun", "ability", "melee", "other", "units"];
const KILL_GROUP = { Bullet: "gun", Ability: "ability", UnknownAbility: "ability", Melee: "melee", Misc: "other" };
const LETHAL = 4;
const statType = (v) => (typeof v === "number" ? v : /lethal/i.test(String(v)) ? LETHAL : -1);
// an exact source's kind from its class name: weapons, melee, items (upgrade_...), else a hero's ability
const sourceKind = (name) => (/weapon|bullet/i.test(name) ? "gun" : /melee/i.test(name) ? "melee" : /^upgrade_/i.test(name) ? "other" : "ability");
export function lethalOf(dm) {

    const det = dm?.source_details, times = dm?.sample_time_s;
    if(!det || !Array.isArray(times) || !times.length || !Array.isArray(dm.damage_dealers))
        return null;
    const N = times.length;
    // target slot -> dealer slot -> { group: [series], exact: [series] }
    const T = new Map();
    for(const D of dm.damage_dealers) {

        const dealer = D.dealer_player_slot ?? 0;
        for(const S of D.damage_sources || []) {

            const i = S.source_details_index ?? 0;
            if(statType(det.stat_type?.[i]) !== LETHAL)
                continue;
            const name = String(det.source_name?.[i] ?? "");
            const group = Object.hasOwn(KILL_GROUP, name);
            for(const P of S.damage_to_players || []) {

                const arr = P.damage || [];
                if(!arr.length || arr.length > N)
                    continue;
                const target = P.target_player_slot ?? 0;
                if(!T.has(target))
                    T.set(target, new Map());
                const by = T.get(target);
                if(!by.has(dealer))
                    by.set(dealer, { group: [], exact: [] });
                by.get(dealer)[group ? "group" : "exact"].push({ kind: dealer ? (group ? KILL_GROUP[name] : sourceKind(name)) : "units", arr, off: N - arr.length });

            }

        }

    }
    if(!T.size)
        return null;
    // a cumulative series at the last sample at or before time t
    const atIdx = (k, x) => (k - x.off >= 0 ? x.arr[k - x.off] || 0 : 0);
    const index = (t) => {

        let k = -1;
        for(let i = 0; i < N; i++)
            if(times[i] <= t)
                k = i;
        return k;

    };
    // lethal damage a target took between two moments, by kind and by dealer. `to` is read at the
    // first sample at or after it, so a death just before `to` counts in full.
    const between = (target, from, to, skip = () => false) => {

        const by = T.get(target);
        const out = { total: 0, kinds: Object.fromEntries(KILL_KINDS.map((k) => [k, 0])), dealers: {}, guess: false };
        if(!by)
            return out;
        const a = index(from);
        let b = times.findIndex((x) => x >= to);
        if(b < 0)
            b = N - 1;
        for(const [dealer, lists] of by) {

            if(dealer && skip(dealer))
                continue;
            const use = lists.group.length ? lists.group : lists.exact;
            if(!lists.group.length && lists.exact.length && dealer)
                out.guess = true;
            for(const x of use) {

                const v = Math.max(0, atIdx(b, x) - (a >= 0 ? atIdx(a, x) : 0));
                if(!v)
                    continue;
                out.total += v;
                out.kinds[x.kind] += v;
                out.dealers[dealer] = (out.dealers[dealer] || 0) + v;

            }

        }
        return out;

    };
    return { between, end: times[N - 1] };

}


// One hero's deaths over the whole game by kind of damage, and the enemy hero who did most of it.
function killedOf(p, players, lethal) {

    if(!lethal || !p.deaths.length)
        return null;
    const own = new Set(players.filter((x) => x.team === p.team).map((x) => x.player_slot));
    const L = lethal.between(p.player_slot, 0, Infinity, (d) => own.has(d));
    if(!L.total)
        return null;
    const top = Object.entries(L.dealers).filter(([d]) => Number(d)).sort((a, b) => b[1] - a[1])[0];
    const by = top ? players.find((x) => x.player_slot === Number(top[0])) : null;
    return { total: L.total, shares: Object.fromEntries(KILL_KINDS.map((k) => [k, L.kinds[k] / L.total])), guess: L.guess,
        top: by ? { hero_id: by.hero_id, slot: by.player_slot, share: top[1] / L.total } : null };

}


// ---- crowd control each hero took, from the same damage matrix: stat_type 6 is milliseconds of the
// effect its source names (Citadel_Graph_CrowdControl_Stun, _Slow, _Root, _Tether, _Sleep, _Silence),
// per dealer and target, cumulative and right-aligned to sample_time_s like the damage (deadlock-api's
// notes). The samples are minutes apart, so this says how much a hero was held over a stretch of the
// game, not in the seconds before one death. "Held" counts the effects that stop a hero moving:
// stun, sleep, tether and root (two of them at once count twice); slows and silences are kept apart.
export const CC_KINDS = ["stun", "sleep", "tether", "root", "silence", "slow"];
export const HELD = ["stun", "sleep", "tether", "root"];
const CROWD = 6;
const ccType = (v) => (typeof v === "number" ? v : /crowd/i.test(String(v)) ? CROWD : -1);
const ccKind = (name) => {

    const k = /CrowdControl_?([A-Za-z]+)$/i.exec(String(name))?.[1].toLowerCase();
    return CC_KINDS.includes(k) ? k : null;

};
export function ccOf(dm) {

    const det = dm?.source_details, times = dm?.sample_time_s;
    if(!det || !Array.isArray(times) || !times.length || !Array.isArray(dm.damage_dealers))
        return null;
    const N = times.length;
    // target slot -> [{dealer, kind, arr, off}]
    const T = new Map();
    for(const D of dm.damage_dealers) {

        const dealer = D.dealer_player_slot ?? 0;
        for(const S of D.damage_sources || []) {

            const i = S.source_details_index ?? 0;
            const kind = ccType(det.stat_type?.[i]) === CROWD ? ccKind(det.source_name?.[i]) : null;
            if(!kind)
                continue;
            for(const P of S.damage_to_players || []) {

                const arr = P.damage || [];
                if(!arr.length || arr.length > N)
                    continue;
                const target = P.target_player_slot ?? 0;
                if(!T.has(target))
                    T.set(target, []);
                T.get(target).push({ dealer, kind, arr, off: N - arr.length });

            }

        }

    }
    if(!T.size)
        return null;
    // crowd control a target took from 0:00 to the first sample at or after `t` (the sample that holds
    // the moment), in seconds, by kind and by dealer. skip(dealer) leaves a dealer out.
    const upTo = (target, t, skip = () => false) => {

        let k = times.findIndex((x) => x >= t);
        if(k < 0)
            k = N - 1;
        const out = { held: 0, kinds: Object.fromEntries(CC_KINDS.map((x) => [x, 0])), dealers: {} };
        for(const x of T.get(target) || []) {

            if(skip(x.dealer))
                continue;
            const v = k - x.off >= 0 ? (x.arr[k - x.off] || 0) / 1000 : 0;
            if(!(v > 0))
                continue;
            out.kinds[x.kind] += v;
            if(HELD.includes(x.kind)) {

                out.held += v;
                out.dealers[x.dealer] = (out.dealers[x.dealer] || 0) + v;

            }

        }
        return out;

    };
    return { upTo, end: times[N - 1] };

}


// How long enemy heroes held one hero over the game (troopers, structures and teammates left out),
// and the enemy hero who held them most.
function heldOf(p, players, cc) {

    if(!cc)
        return null;
    const own = new Set(players.filter((x) => x.team === p.team).map((x) => x.player_slot));
    const C = cc.upTo(p.player_slot, Infinity, (d) => !d || own.has(d));
    const top = Object.entries(C.dealers).sort((a, b) => b[1] - a[1])[0];
    const by = top ? players.find((x) => x.player_slot === Number(top[0])) : null;
    return { held: C.held, kinds: C.kinds, top: by && C.held ? { hero_id: by.hero_id, share: top[1] / C.held } : null };

}


// Every death in the match: from death_details when the data has them, else spread over the stats
// samples (one per counted death, in the middle of its window, marked rough). Without a recorded
// duration, the respawn time comes from the wiki's table.
function deathsOf(p) {

    if(Array.isArray(p.death_details) && p.death_details.length)
        return p.death_details.map((d) => ({ t: d.game_time_s || 0, dur: d.death_duration_s || respawnAt(d.game_time_s || 0), killer: d.killer_player_slot ?? null, rough: false,
            pos: d.death_pos && isFinite(d.death_pos.x) && isFinite(d.death_pos.y) ? { x: d.death_pos.x, y: d.death_pos.y } : null,
            kpos: d.killer_pos && isFinite(d.killer_pos.x) && isFinite(d.killer_pos.y) ? { x: d.killer_pos.x, y: d.killer_pos.y } : null }));
    const out = [];
    let prev = { time_stamp_s: 0, deaths: 0 };
    for(const s of p.stats || []) {

        for(let k = 0; k < (s.deaths || 0) - (prev.deaths || 0); k++) {

            const t = Math.round((prev.time_stamp_s + s.time_stamp_s) / 2);
            out.push({ t, dur: respawnAt(t), killer: null, rough: true });

        }
        prev = s;

    }
    return out;

}


// Group deaths of both teams into fights: deaths no more than FIGHT_GAP seconds apart.
function fightsOf(players) {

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

        f.lost = [0, 1].map((t) => f.list.filter((d) => d.team === t).length);
        // a fight is won by the side that lost two fewer heroes, or lost none against one or more
        const gap = f.lost[1] - f.lost[0];
        f.winner = Math.abs(gap) >= 2 || (f.list.length >= 2 && (f.lost[0] === 0 || f.lost[1] === 0)) ? (gap > 0 ? 0 : 1) : null;

    }
    return fights;

}


// The whole analysis. opts: {itemCost(id), itemTime(hero, item, badge) typical buy s at the match's
// rank, badge: the match's average rank badge, dists: per hero metric percentiles from
// /v1/analytics/player-stats/metrics, brawl: street brawl, which has no lane phase to judge}.
// unspentFrom moves the unspent rule's 20:00 start (the tests use 0 to check its working on an early death).
export function analyseMatch(mi, { itemCost = () => null, itemTime = () => null, badge = null, dists = null, brawl = false, unspentFrom = UNSPENT_FROM } = {}) {

    const raw = (mi.players || []).filter((p) => (p.stats || []).length);
    if(raw.length < 2)
        return null;
    const won = teamOf(mi.winning_team);
    const dur = mi.duration_s || Math.max(...raw.map((p) => p.stats[p.stats.length - 1].time_stamp_s));
    const players = raw.map((p) => ({ ...p, team: teamOf(p.team), deaths: deathsOf(p) }));
    const fights = fightsOf(players);
    const at = pathsOf(mi.match_paths, players);
    const tracks = tracksOf(mi.match_paths, players);
    for(const p of players)
        p.gone = goneAt(p, tracks);
    // who had left by a moment: their side played a hero short from then on
    const left = players.filter((p) => p.gone != null).map((p) => ({ team: p.team, slot: p.player_slot, hero_id: p.hero_id, t: p.gone, abandon: p.abandon_match_time_s })).sort((a, b) => a.t - b.t);
    const here = (p, t) => p.gone == null || p.gone > t;
    for(const f of fights)
        f.down = [0, 1].map((team) => players.filter((p) => p.team === team && !here(p, f.start)).length);
    if(at)
        markAllies(players, at, combatOf(tracks));
    const objectives = [
        ...(mi.objectives || []).filter((o) => o.destroyed_time_s).map((o) => ({ t: o.destroyed_time_s, by: 1 - teamOf(o.team), name: objectiveName(o.team_objective_id), boss: false })),
        // the team that picked up the Rejuvenator (team_claimed) gets it, even when the other one landed the kill
        ...(mi.mid_boss || []).filter((o) => o.destroyed_time_s).map((o) => ({ t: o.destroyed_time_s, by: teamOf(o.team_claimed ?? o.team_killed), name: "Mid Boss", boss: true,
            stolen: o.team_claimed != null && o.team_killed != null && teamOf(o.team_claimed) !== teamOf(o.team_killed) })),
    ].sort((a, b) => a.t - b.t);

    // heroes up on each side when each objective fell (only with recorded death times and respawns)
    const precise = players.every((p) => p.deaths.every((d) => !d.rough));
    if(precise)
        for(const o of objectives)
            o.alive = [0, 1].map((t) => players.filter((p) => p.team === t && here(p, o.t) && !p.deaths.some((d) => d.t <= o.t && o.t < d.t + d.dur)).length);
    const freeBoss = precise ? freeBossesOf(objectives, players) : [];

    // the souls lead of the hidden king side at every sample time
    const times = [...new Set(players.flatMap((p) => p.stats.map((s) => s.time_stamp_s)))].filter((t) => t <= dur).sort((a, b) => a - b);
    // each entry: [time, lead, the trailing team's souls]
    const lead = [[0, 0, 0], ...times.map((t) => {

        const sum = (team) => players.filter((p) => p.team === team).reduce((n, p) => n + valueAt(p.stats, t), 0);
        const a = sum(0), b = sum(1);
        return [t, a - b, Math.min(a, b)];

    })];
    const lobbyRate = (t) => median(players.filter((p) => here(p, t)).map((p) => rateAt(p.stats, t))) || 0;

    // a won fight is converted when the winners take an objective (Mid Boss included) right after
    for(const f of fights)
        f.took = f.winner == null ? [] : objectives.filter((o) => o.by === f.winner && o.t >= f.start && o.t <= f.end + CONVERT);
    const fightsWon = [0, 1].map((t) => {

        const list = fights.filter((f) => f.winner === t);
        return { won: list.length, converted: list.filter((f) => f.took.length).length };

    });
    const team = teamStory(lead, won, fights, objectives, dur);
    const timeOf = (hero, item) => itemTime(hero, item, brawl ? null : badge);
    const timeUse = at ? timeUseOf(mi.match_paths, players, dur) : null;
    if(at)
        sizeFights(players, fights, at);
    const away = at && !brawl ? awayOf(players, fights, objectives, at, combatOf(tracks), lead) : new Map();
    const short = at && !brawl ? shortFightsOf(fights, objectives, away) : null;
    const falls = at && !brawl ? fallsOf(players, mi.objectives, at, lead) : new Map();
    const lateTo = at && !brawl ? lateOf(players, fights, at, lead) : new Map();
    const map = at ? deathMapOf(mi.match_paths, players, fights, objectives) : null;
    // which half of the map each placed death was on (the death map's line between the bases)
    const half = new Map((map?.deaths || []).map((d) => [`${d.slot}:${d.t}`, d.enemyHalf]));
    const depth = new Map((map?.deaths || []).map((d) => [`${d.slot}:${d.t}`, d.depth]));
    const lethal = lethalOf(mi.damage_matrix);
    const cc = ccOf(mi.damage_matrix);
    const people = players.map((p) => playerMistakes(p, { players, fights, objectives, lobbyRate, dur, itemCost, itemTime: timeOf, dists, brawl, timeUse, away, half, depth, lead, unspentFrom }));
    for(const P of people) {

        P.time = timeUse?.get(P.slot) || null;
        // own structures that fell while this hero was up, for the study script (not shown)
        P.falls = falls.has(P.slot) ? { key: "falls", list: falls.get(P.slot) } : null;
        // fights the team opened while this hero was a short walk off, for the study script (not shown)
        P.late = lateTo.has(P.slot) ? { key: "late", list: lateTo.get(P.slot) } : null;
        // the same as a share of the fights the team opened while this hero was free (study only)
        const ch = lateTo.chances?.get(P.slot);
        P.lateRate = ch ? { n: ch.n, absent: ch.absent, late: (lateTo.get(P.slot) || []).filter((x) => !x.came).length } : null;
        P.killed = killedOf(players.find((p) => p.player_slot === P.slot), players, lethal);
        P.held = heldOf(players.find((p) => p.player_slot === P.slot), players, cc);

    }
    const stolen = objectives.filter((o) => o.stolen);
    const rejuv = rejuvsOf(objectives, fights, lead, dur);
    return { won, dur, lead, fights, fightsWon, objectives, freeBoss, stolen, rejuv, short, left, paths: !!at, map, time: !!timeUse, killed: people.some((P) => P.killed), held: !!cc && people.some((P) => P.held?.held > 0), away: [...away.values()].reduce((n, l) => n + l.length, 0), ...team, players: people };

}


// Mid Boss kills the other team let go: nobody on either side died around it, the other team was not
// outnumbered, and took no objective of its own around the same time (which would make it a trade).
// Metro's macro guide: contest it almost always, since heroes in the pit take damage and a free
// Rejuvenator gives extra lives for the next fights.
function freeBossesOf(objectives, players) {

    const deaths = players.flatMap((p) => p.deaths);
    return objectives.filter((o) => {

        const other = 1 - o.by;
        // a Mid Boss the other team killed and lost the Rejuvenator of was fought for, not let go
        return o.boss && !o.stolen && o.alive[other] >= o.alive[o.by] &&
            !deaths.some((d) => d.t >= o.t - BOSS_FIGHT[0] && d.t <= o.t + BOSS_FIGHT[1]) &&
            !objectives.some((x) => x.by === other && Math.abs(x.t - o.t) <= TRADE);

    }).map((o) => ({ t: o.t, by: o.by, alive: o.alive }));

}


// Rejuvenators a team took and pushed nothing with: no structure fell to them while it lasted (plus the
// walk to one). Metro and Deathy: take the Mid Boss, then Walkers or the base while the lives last.
// Games that ended inside the window are left out (the end itself was the push). The Urn and the Rift
// aren't in the match data, so a team that spent it on them reads as unused: never Sure.
function rejuvsOf(objectives, fights, lead, dur) {

    return objectives.filter((o) => o.boss && o.t + REJUV_WINDOW < dur).filter((o) =>
        !objectives.some((x) => !x.boss && x.by === o.by && x.t > o.t && x.t <= o.t + REJUV_WINDOW)
    ).map((o) => {

        const deaths = fights.flatMap((f) => f.list).filter((d) => d.t > o.t && d.t <= o.t + REJUV_WINDOW);
        // the souls lead of the claiming team at the last sample before the kill
        const before = lead.filter(([t]) => t <= o.t).pop() || [0, 0, 0];
        const ahead = (o.by === 0 ? 1 : -1) * before[1];
        return {
            t: o.t, by: o.by, ahead,
            // deaths on each side while it lasted: [the claiming team's, the other team's] (a revive
            // from the Rejuvenator may also be recorded as a death)
            deaths: [o.by, 1 - o.by].map((side) => deaths.filter((d) => d.team === side).length),
            // structures the other team took meanwhile
            against: objectives.filter((x) => !x.boss && x.by !== o.by && x.t > o.t && x.t <= o.t + REJUV_WINDOW).map((x) => x.name),
            sure: ahead >= 0 ? "likely" : "maybe",
        };

    });

}


// What decided the match: the stretch where the winner gained the most souls, what happened in it,
// when the winner took the lead for good, and leads either side held without taking anything.
function teamStory(lead, won, fights, objectives, dur) {

    const sign = won === 0 ? 1 : -1;
    const w = lead.map(([t, v]) => [t, sign * v]);
    // the best one or two sample windows for the winner (samples are usually 3 minutes apart)
    let turn = null;
    for(let i = 0; i < w.length - 1; i++)
        for(const j of [i + 1, i + 2]) {

            if(j >= w.length)
                continue;
            const gain = w[j][1] - w[i][1];
            // a longer window must beat a shorter one clearly to be chosen
            const score = gain / (j - i === 2 ? 1.25 : 1);
            if(!turn || score > turn.score)
                turn = { from: w[i][0], to: w[j][0], gain, score, before: w[i][1], after: w[j][1] };

        }
    const final = w[w.length - 1][1];
    const low = w.reduce((a, b) => (b[1] < a[1] ? b : a));
    const high = w.reduce((a, b) => (b[1] > a[1] ? b : a));
    // the last sample where the winner was not ahead: from the next one on, they led for good
    let forGood = 0;
    for(let i = w.length - 1; i >= 0; i--)
        if(w[i][1] <= 0) {

            forGood = w[i + 1]?.[0] ?? dur;
            break;

        }

    if(turn && turn.gain >= 1500) {

        const inWin = (t) => t > turn.from - FIGHT_GAP && t <= turn.to;
        turn.fights = fights.filter((f) => inWin(f.end) && f.list.length >= 2);
        turn.objectives = objectives.filter((o) => inWin(o.t));
        turn.kills = [0, 1].map((t) => fights.filter((f) => inWin(f.end)).reduce((n, f) => n + f.lost[1 - t], 0));
        const wonFights = turn.fights.filter((f) => f.winner === won).length;
        const took = turn.objectives.filter((o) => o.by === won).length;
        turn.kind = wonFights && took ? "fight-objective" : wonFights ? "fight" : took ? "objective" : turn.kills[won] > turn.kills[1 - won] ? "picks" : "farm";
        // how much of the winner's whole gain this stretch is: the bigger, the surer
        turn.share = Math.max(0, turn.gain) / Math.max(1, Math.max(final, 0) - Math.min(low[1], 0) + Math.max(0, high[1] - final));
        turn.sure = turn.share >= 0.45 ? "sure" : turn.share >= 0.25 ? "likely" : "maybe";

    }
    else
        turn = null;

    // leads held a while without taking any objective
    const idle = [];
    for(const side of [0, 1]) {

        const s = side === 0 ? 1 : -1;
        let start = null;
        for(let i = 0; i <= lead.length; i++) {

            // a lead is judged against the trailing team's souls too: 4k is a real edge at 10 minutes
            // and under 2% of a team's souls at 35 (the game's comeback bonus works in % of the gap)
            const ahead = i < lead.length && s * lead[i][1] >= Math.max(LEAD_HELD, LEAD_SHARE * lead[i][2]);
            if(ahead && start == null)
                start = lead[i][0];
            if(!ahead && start != null) {

                const end = lead[i - 1][0];
                const took = objectives.some((o) => o.by === side && o.t >= start && o.t <= end + 60);
                if(end - start >= LEAD_FOR && !took)
                    idle.push({ team: side, from: start, to: end, peak: Math.max(...lead.filter(([t]) => t >= start && t <= end).map(([, v]) => s * v)) });
                start = null;

            }

        }

    }
    return {
        turn, forGood, idle,
        // the loser's biggest lead: a comeback seen from the other side
        comeback: low[1] <= -3000 ? { down: -low[1], at: low[0] } : null,
    };

}


// One player's mistakes, each {key, cost (souls, or null), sure, facts, better}. Sorted by cost.
function playerMistakes(p, { players, fights, objectives, lobbyRate, dur, itemCost, itemTime, dists, brawl, timeUse, away = new Map(), half = new Map(), depth = new Map(), lead = [], unspentFrom = UNSPENT_FROM }) {

    const out = [];
    const last = p.stats[p.stats.length - 1];
    const mins = Math.max(1, dur / 60);
    const lostTotal = last.gold_death_loss || 0;

    // ---- deaths: souls dropped plus farm missed while dead, sorted into what kind of death
    let farmWhileDead = 0;
    const kinds = { objective: [], alone: [], fight: [] };
    for(const d of p.deaths) {

        // souls dropped: the gold_death_loss added over the sample window, shared by its deaths
        const before = p.stats.filter((s) => s.time_stamp_s < d.t).pop() || { time_stamp_s: 0, gold_death_loss: 0 };
        const after = p.stats.find((s) => s.time_stamp_s >= d.t) || last;
        const inWin = p.deaths.filter((x) => x.t > before.time_stamp_s && x.t <= after.time_stamp_s).length || 1;
        const drop = Math.max(0, ((after.gold_death_loss || 0) - (before.gold_death_loss || 0)) / inWin);
        // farm missed while dead stops at the match's end
        const missed = (Math.max(0, Math.min(d.dur, dur - d.t)) * lobbyRate(d.t)) || 0;
        farmWhileDead += missed;
        const cost = drop + missed;
        const fight = fights.find((f) => f.list.some((x) => x.slot === p.player_slot && x.t === d.t));
        // an objective your own team took around the death makes it a trade, not a mistake
        const traded = objectives.some((o) => o.by === p.team && o.t >= d.t - 30 && o.t <= d.t + d.dur);
        // a structure of your own team's taken while this one was down is a structure trade: the ones
        // lost then are not this death's doing
        const swapped = objectives.some((o) => o.by === p.team && !o.boss && o.t >= d.t - 30 && o.t <= d.t + d.dur + OBJ_GRACE);
        // a fall counts against this death only when it left the team exactly one hero short as the
        // objective fell (with them up it would have been even). Further behind, one hero more would not
        // have held it: that is a lost fight (sorted, not marked). With as many up or more, the team had the
        // heroes to defend. Unknown when death times are missing (then every fall counts, as Likely).
        const short1 = (o) => !o.alive || o.alive[p.team] + 1 === o.alive[1 - p.team];
        const fellAll = swapped ? [] : objectives.filter((o) => o.by !== p.team && o.t > d.t && o.t <= d.t + d.dur + OBJ_GRACE && short1(o));
        // only the Mid Boss and the base (Base Guardians, Shrines, Patron) count. Deaths while a Guardian or
        // a Walker fell said nothing beyond the death count on two sets of 120 real ranked matches (Guardian
        // odds 0.75 and 0.93, Walker 0.72 and 1.93, 1.10 pooled); the lane towers fall in most games and a
        // hero short there is a lost fight or a lane. `fellAll` stays for the study script.
        const lost = fellAll.filter(OBJ_COUNTED);
        const e = { ...d, cost, drop, missed, fellAll, fell: [...lost.filter((o) => !o.boss), ...lost.filter((o) => o.boss)] };
        // kept for the study script's sub-cases: the team's souls gap at the death and the half it came on
        e.behind = brawl ? 0 : behindAt(lead, d.t, p.team) || 0;
        e.theirHalf = half.get(`${p.player_slot}:${d.t}`) ?? null;
        e.depth = depth.get(`${p.player_slot}:${d.t}`) ?? null;
        // defending: the enemy took an objective of this team's (Mid Boss included) during the fight or
        // just after it, so the fight came to the team rather than the team going out to it
        const from = fight ? fight.start : d.t, to = fight ? fight.end : d.t;
        e.defending = objectives.some((o) => o.by !== p.team && o.t >= from - 30 && o.t <= to + 60);
        if(e.fell.length)
            kinds.objective.push(e);
        // lane deaths are judged by the lane check, which already counts what they cost
        else if(traded || (d.t <= LANE_END && !brawl))
            continue;
        else if(!fight || fight.list.length === 1) {

            // on the enemy's half while the team was clearly behind in souls (not in street brawl, a map of its own)
            if(e.theirHalf === true && e.behind)
                e.deep = e.behind;
            kinds.alone.push(e);

        }
        // a lost fight counts when your side fought it with fewer heroes (36 real matches: every lost
        // fight marked 93% of losers and 51% of winners; outnumbered ones 66% and 27%). An even fight
        // lost is execution more than a macro choice. Without positions the sizes are unknown: all count.
        else if(fight.winner != null && fight.winner !== p.team && (!fight.size || fight.size[p.team] < fight.size[1 - p.team])) {

            e.own = fight.size?.[p.team];
            e.foe = fight.size?.[1 - p.team];
            kinds.fight.push(e);

        }

    }
    const sum = (list, k = "cost") => list.reduce((n, x) => n + x[k], 0);
    const rough = p.deaths.some((d) => d.rough);
    // the title counts the objectives, and the deaths when there were several (one death can see a
    // Walker and a Shrine fall, and two deaths the same Base Guardian)
    const fellSet = new Set(kinds.objective.flatMap((d) => d.fell));
    const nDead = kinds.objective.length;
    if(nDead)
        out.push({
            key: "dead-objective", cost: sum(kinds.objective), sure: rough ? "likely" : "sure", n: nDead, team: p.team,
            deaths: kinds.objective,
            title: fellSet.size > 1 ? `${nDead > 1 ? `${nDead} deaths` : "Dead"} while ${fellSet.size} objectives fell` : `Dead when the ${kinds.objective[0].fell[0].name} fell${nDead > 1 ? ` (${nDead} deaths)` : ""}`,
            better: rough ? "Back off before the enemy's push reaches the objective. Alive, you can defend it with the wave; dead, your team defends it a hero short."
                : "Back off before the enemy's push reaches the objective. Alive, your team would have had as many heroes as theirs to defend it; dead, it was one short.",
        });
    // ---- picked off: not marked. A lone death (no other hero within 20 s, nothing taken for it) needs a
    // death, and losers die more, so it marked losers 1.4 times as often as winners; among players with the
    // same number of deaths after 9:00 it said nothing more (Mantel-Haenszel odds 0.96 on 120 real ranked
    // matches, Dec 22; 1.09 and 0.84 on the two halves). No sub-case held up either: alone, a teammate
    // close by, before or after 20:00 all sit near 1. On the enemy's half while behind looked strong (1.81),
    // but a lone death on the team's own half while behind marked losers more (3.26, both halves agree), so
    // that sign was the team being behind, not where the death came. The deaths still count in the souls
    // dropped (scoreboard), the unspent check and the Deaths tab; what was found stays in P.picks for the study script.
    let picks = null;
    if(kinds.alone.length) {

        // the enemy hero who made most of these picks, when one made two or more
        const by = {};
        for(const d of kinds.alone) {

            const k = players.find((x) => x.player_slot === d.killer && x.team !== p.team);
            if(k)
                by[k.hero_id] = (by[k.hero_id] || 0) + 1;

        }
        const hunter = Object.entries(by).sort((a, b) => b[1] - a[1])[0];
        // with positions: picks with no living teammate within ALONE_M, and picks with one close by
        const far = kinds.alone.filter((d) => d.ally != null && d.ally > ALONE_M).length;
        const near = kinds.alone.filter((d) => d.ally != null && d.ally <= ALONE_M).length;
        picks = {
            n: kinds.alone.length, cost: sum(kinds.alone), far, near, deep: kinds.alone.filter((d) => d.deep).length, deaths: kinds.alone,
            hunter: hunter && hunter[1] >= 2 ? { hero_id: Number(hunter[0]), n: hunter[1] } : null,
        };

    }
    // ---- lost fights: not marked. A death in a fight the side lost with fewer heroes marked losers 3 times as
    // often as winners with the same death count, but split by where the fight came (two sets of 120 real
    // ranked matches, Dec 22) all of it sat in fights the team lost while behind and while the enemy took one
    // of its structures (odds 11.6 pooled; 11.2 and 11.7): a losing team losing its base, the result rather
    // than a choice. Fights lost out on the map, where the team chose to be, said nothing beyond the death
    // count (1.07; while not behind 0.59, so winners were marked more). The deaths still count in the souls
    // dropped, the unspent check and the Deaths tab; what was found stays in P.fightsLost for the study script.
    const fightsLost = kinds.fight.length ? { n: kinds.fight.length, cost: sum(kinds.fight), deaths: kinds.fight } : null;

    // ---- away while the team lost a fight (positions needed). Retired as a mistake (Dec 22): on two sets of
    // 120 real ranked matches it marked losers 2.5 to 2.9 times as often as winners with the same deaths, but
    // held at the same number of fights the team lost (each one a chance to be away) the odds fell to 0.55 and
    // 0.82, and away from fights out on the map while not behind (the case the advice is about) marked winners
    // more (0.49 / 0.64). It counted the team's lost fights, not where this hero stood. What was found stays
    // in P.awayFrom for the study script; "What decided it" still counts heroes away from fights lost short.
    const gone = p.gone != null ? [] : away.get(p.player_slot) || [];
    const awayFrom = gone.length ? { n: gone.length, list: gone } : null;

    // ---- souls unspent at deaths that mattered: the player already held, for a minute or more, the
    // souls for the next item they went on to buy, and died without it (Wouks and Dignitas: spend as
    // you go; Deathy: reset and buy before the next fight). The souls aren't lost, so no soul cost.
    // Only deaths from 20:00 (Dec 22, three sets of 120 ranked matches, knowledge/match-data.md "Lane and
    // unspent, split"): there it beat the death count on all three (odds 1.91, 2.04, 1.35; 1.68 with the
    // game's state at 15:00 held equal); before 20:00 it marked winners more (0.47 pooled).
    const counted = [...kinds.objective, ...kinds.alone, ...kinds.fight].filter((d) => d.t >= unspentFrom).sort((a, b) => a.t - b.t);
    const unspent = [];
    for(const d of counted) {

        const next = (p.items || []).filter((x) => x.game_time_s > d.t && (itemCost(x.item_id) || 0) >= NEXT_MIN).sort((a, b) => a.game_time_s - b.game_time_s)[0];
        const held = unspentAt(p, d.t, itemCost, HELD_FOR);
        // the souls this death dropped may not have been spendable, so they don't count
        const free = held == null ? null : held - d.drop;
        if(next && free != null && free >= itemCost(next.item_id))
            unspent.push({ t: d.t, souls: free, item: next.item_id, bought: next.game_time_s });

    }
    if(unspent.length)
        out.push({
            key: "unspent", cost: null, sure: "maybe", n: unspent.length, list: unspent,
            title: unspent.length > 1 ? `Died ${unspent.length} times with an item's souls unspent` : `Died with ${Math.round(Math.max(...unspent.map((x) => x.souls)) / 100) / 10}k souls unspent`,
            better: "You already had the souls for your next item and fought without it. Stop at a shop before you join a fight or go into enemy ground; unspent souls add no power.",
        });

    // ---- no resist and no crowd control answer: not marked. Both rules (three or more deaths after the
    // lane, most of the lethal damage of one kind or a lot of stuns and roots, and no item answering it
    // until two deaths had passed) marked more losers than winners only because they need several deaths.
    // Among players with the same number of deaths after 9:00, the players they marked lost less often
    // than the ones they didn't (Mantel-Haenszel odds 0.59 for resist, 0.74 for crowd control, on 120 real
    // ranked matches, Dec 22; both halves of the set agree; knowledge/match-data.md). So they said nothing
    // true about what lost the game. What killed each hero and how long they were held stay on the Deaths
    // tab, without a verdict.

    // ---- lane: souls at 9:00 against the enemy heroes in the same lane, only when the lane was lost
    // without a death in it (Dec 22, same three sets): lanes lost with a death (795 of 843 marked) said
    // nothing beyond the deaths and the game's state (pooled 0.97 with the state held equal), while a lane
    // lost on the wave alone beat both on every set (2.50, 2.85, 4.60). The deaths already cost their
    // souls elsewhere, and the Lanes card still shows every lane.
    const foes = players.filter((x) => x.team !== p.team && x.assigned_lane === p.assigned_lane && p.assigned_lane != null);
    // a lane lost by the rule's margin, marked or not: the farm check below leaves it out either way,
    // so narrowing the lane rule doesn't move that gap into farm
    let laneLost = 0;
    if(!brawl && foes.length && dur > LANE_END + 60 && (p.gone == null || p.gone > LANE_END + 60)) {

        const mine = valueAt(p.stats, LANE_END);
        const theirs = foes.reduce((n, x) => n + valueAt(x.stats, LANE_END), 0) / foes.length;
        const gap = theirs - mine;
        const lh = valueAt(p.stats, LANE_END, "creep_kills"), foeLh = foes.reduce((n, x) => n + valueAt(x.stats, LANE_END, "creep_kills"), 0) / foes.length;
        const laneDeaths = p.deaths.filter((d) => d.t <= LANE_END).length;
        if(gap >= LANE_GAP && gap >= theirs * LANE_SHARE)
            laneLost = gap;
        if(!laneDeaths && laneLost)
            out.push({
                key: "lane", cost: gap, sure: "sure", mine, theirs, lh, foeLh, laneDeaths,
                title: `Behind in lane by ${Math.round(gap / 100) / 10}k at 9:00`,
                better: lh < foeLh - 5
                        ? "You took fewer last hits than your lane opponent. Finish troopers yourself and deny theirs; a wave is worth more than chip damage."
                        : "Your opponent out-earned you without killing you: they took more of the wave's souls and orbs. Shove the wave first, then trade.",
            });

    }

    // ---- farm: souls per minute against typical players of the same hero (or the lobby), and
    // against the player's own team, so a team that lost the game doesn't make everyone on it look poor
    const nwOf = (x) => x.net_worth || x.stats[x.stats.length - 1].net_worth || 0;
    const perMin = nwOf(p) / mins;
    const dist = dists?.[p.hero_id]?.net_worth_per_min;
    const typical = dist?.percentile50 ?? null;
    // players who left the match stay out of the medians, and aren't judged on farm or items themselves
    const stayed = players.filter((x) => x.gone == null);
    const teamMed = median(stayed.filter((x) => x.team === p.team).map((x) => nwOf(x) / mins));
    const base = typical ?? median(stayed.map((x) => nwOf(x) / mins));
    const ref = base && teamMed ? Math.min(base, teamMed) : base;
    // the part of the gap that deaths or a lost lane already explain is counted there, not here. Only
    // time dead beyond the teammates' median counts: the team's median (and typical players) already
    // spent their own share of the game dead, so taking all of it off judged the farm twice over and
    // kept the rule from firing at all (90 real matches: 1% of winners, 0% of losers)
    const deadFarm = (x) => x.deaths.reduce((n, d) => n + (Math.max(0, Math.min(d.dur, dur - d.t)) * lobbyRate(d.t) || 0), 0);
    const matesDead = median(stayed.filter((x) => x.team === p.team && x !== p).map(deadFarm)) || 0;
    const extraDead = Math.max(0, farmWhileDead - matesDead);
    const gapSouls = (ref - perMin) * mins - extraDead - laneLost;
    if(p.gone == null && ref && perMin < base * (typical ? 0.9 : 0.8) && perMin < teamMed * 0.9 && gapSouls >= 1000) {

        // which source fell short: the lane phase against the team, then jungle, troopers and hero
        // kills after it against the lobby's median
        const after = (x, k) => Math.max(0, (x.stats[x.stats.length - 1][k] || 0) - valueAt(x.stats, LANE_END, k)) / Math.max(1, (dur - LANE_END) / 60);
        const med = (k) => median(stayed.map((x) => after(x, k)));
        const jungle = after(p, "gold_neutral_creep"), lane = after(p, "gold_lane_creep"), kills = after(p, "gold_player");
        const jungleMed = med("gold_neutral_creep"), laneMed = med("gold_lane_creep"), killsMed = med("gold_player");
        const early = valueAt(p.stats, LANE_END), earlyMed = median(players.filter((x) => x.team === p.team).map((x) => valueAt(x.stats, LANE_END)));
        // with combat_type in the paths: was the time spent farming short (time went elsewhere), or
        // there but slow (pace)? Against the teammates' median share of their time alive.
        const tu = timeUse?.get(p.player_slot) || null;
        const tuMed = tu ? median(players.filter((x) => x.team === p.team && x !== p).map((x) => timeUse.get(x.player_slot)?.farmAlive).filter((v) => v != null)) : null;
        const time = tu && tuMed ? (tu.farmAlive < tuMed * TIME_LOW ? "time" : tu.farmAlive >= tuMed * TIME_SAME ? "pace" : null) : null;
        const where = jungleMed && jungle < jungleMed * 0.7 ? "jungle" : laneMed && lane < laneMed * 0.7 ? "lane" : earlyMed && early < earlyMed * 0.85 ? "early" : killsMed && kills < killsMed * 0.6 ? "kills" : null;
        // time short comes first: it is the cause, the source that fell short only where it showed
        const weak = time === "time" ? "time" : where || (time === "pace" ? "pace" : null);
        out.push({
            key: "farm", cost: gapSouls, sure: typical ? "likely" : "maybe", perMin, base, teamMed, vsTypical: !!typical, jungle, jungleMed, lane, laneMed,
            farmTime: tu?.farmAlive ?? null, farmTimeMed: tuMed, outTime: tu ? tu.out / Math.max(1e-9, 1 - tu.dead) : null,
            title: "Farmed less than your team",
            better: {
                time: "From 10:00 on you spent much less of your time alive on troopers, camps and structures than your teammates did. Between fights, head straight for the nearest wave or camp that is up; the minutes out of combat are where the souls went.",
                pace: "You spent as much of your time farming as your teammates, but earned less from it. Take waves before camps (a wave pays about twice a large camp at 10:00), clear camps with area abilities and kill every neutral in them (a camp only starts to respawn once it is empty), and keep a loop: two waves, a camp or Sinner's Sacrifice on the way, back for the next wave.",
                jungle: "After the lane you took little from jungle camps. Push the wave, then clear the nearest camp before the next wave arrives.",
                lane: "After the lane you took few trooper souls. Keep side waves pushed past the middle; a wave you leave alone is souls for the enemy.",
                early: "By 9:00 you were already well behind your teammates, so much of the gap opened in the lane. Last-hit and deny first; trade only when it costs the enemy a wave.",
                kills: "Your camps and waves were on par, but you shared in few kills. Be near your team when it fights around objectives.",
            }[weak] || "No single source stands out: the gap is spread across the game, a little from each.",
        });

    }

    // ---- items: no mistake for late big items. The usual time per item is the API's average over
    // every buyer, so it mixes players who rush an item with players who pick it up sixth: in 120
    // real ranked matches (Dec 22) the first big item came about 3 minutes before that "usual" time
    // for winners and losers alike, and the rule marked 12% of winners and 13% of losers. With farm
    // on par (the only case it added anything) it marked winners more often than losers, so it said
    // nothing true about what lost the game. Buy times stay on the Souls tab, without a verdict.

    // ---- objectives: no mistake for little damage on structures and the Mid Boss (retired Dec 22). It was
    // judged against the teammates and typical players of the hero, but a team's objective damage is close
    // to the result itself: in 353 of 360 real ranked matches the winners' median was the higher (about 290
    // a minute against 108). So the rule marked only winners where the player's team out-pushed the other
    // and only losers where it didn't, and any bar against typical players measures which team won (odds
    // vs deaths 1.13 / 1.37 / 1.19 on three sets). Found cases stay in `objLow` for study.mjs.
    let objLow = null;
    const objOf = (x) => x.stats[x.stats.length - 1].boss_damage ?? x.max_boss_damage ?? null;
    const mates = players.filter((x) => x.team === p.team && x !== p && !x.abandon_match_time_s).map(objOf);
    const myObj = objOf(p);
    if(!brawl && dur >= OBJ_MIN_S && myObj != null && !p.abandon_match_time_s && mates.length && mates.every((x) => x != null)) {

        const mateMed = median(mates);
        const objDist = dists?.[p.hero_id]?.boss_damage_per_min;
        const pct = objDist ? percentile(myObj / mins, objDist) : null;
        // only with the hero's typical players known: against teammates alone it marked winners about
        // twice as often as losers in 90 real ranked matches (winners' teammates push a lot)
        if(pct != null && mateMed >= OBJ_TEAM_MIN && myObj < mateMed * OBJ_TEAM && pct <= OBJ_PCT) {

            // for the study only (study.mjs --split): the player's souls and hero damage against the
            // teammates' medians, the team's state at 20:00 and how the hero's typical player compares
            const mateRows = players.filter((x) => x.team === p.team && x !== p && !x.abandon_match_time_s).map((x) => x.stats[x.stats.length - 1]);
            const shareOf = (key) => {

                const m = median(mateRows.map((s) => s[key] || 0));
                return m ? (last[key] || 0) / m : null;

            };
            const tu = timeUse?.get(p.player_slot);
            const tuMates = median(players.filter((x) => x.team === p.team && x !== p).map((x) => timeUse?.get(x.player_slot)?.farmAlive).filter((v) => v != null));
            objLow = {
                key: "objdmg", cost: null, sure: "likely", mine: myObj / mins, mates: mateMed / mins,
                typical: objDist?.percentile50 ?? null, pct,
                soulsShare: shareOf("net_worth"), heroDmgShare: shareOf("player_damage"),
                farmTimeShare: tu && tuMates ? tu.farmAlive / tuMates : null,
                behind20: !!behindAt(lead, 1200, p.team), ahead20: !!behindAt(lead, 1200, 1 - p.team),
                typicalVsMates: objDist?.percentile50 ? objDist.percentile50 / (mateMed / mins) : null,
                // the hero's typical player against the typical player of every hero (the hero's kind, apart
                // from this game), and the teammates against the other team (the game's own state)
                heroPush: (() => {

                    const all = median(Object.values(dists || {}).map((d) => d?.boss_damage_per_min?.percentile50).filter((v) => v > 0));
                    return all && objDist?.percentile50 ? objDist.percentile50 / all : null;

                })(),
                matesVsEnemy: (() => {

                    const foes = median(players.filter((x) => x.team !== p.team && !x.abandon_match_time_s).map(objOf).filter((v) => v != null));
                    return foes ? mateMed / foes : null;

                })(),
                title: "Little damage on objectives",
            };

        }

    }

    // ---- no mistake for little farm time after 20:00. Measured Dec 22 on both 120-match sets (half the
    // teammates' late farm share or less, time gone out of combat): odds vs deaths 0.95 / 1.36 next to the
    // farm mistake, 1.57 / 1.05 on its own; it holds on one set only (knowledge/match-data.md, "Late farm
    // time"). The late shares stay in timeUseOf for the Time tab.

    out.sort((a, b) => (b.cost ?? -1) - (a.cost ?? -1));
    const total = out.reduce((n, m) => n + (m.cost || 0), 0);
    return {
        slot: p.player_slot, account_id: p.account_id, hero_id: p.hero_id, team: p.team, net_worth: p.net_worth || last.net_worth || 0,
        deaths: p.deaths.length, dropped: lostTotal, farmWhileDead, mistakes: out, total, gone: p.gone, picks, fightsLost, awayFrom, objLow,
    };

}


// The same reading over a player's recent games, from the lobbies the player page loads: which
// mistakes come back. Lobby rows carry less than a match's metadata (no objectives, no souls
// dropped, no soul sources), so this counts how often each kind happens, with the farm it cost.
// rows: the player's own detail rows; lobbies: {match_id: [all twelve players' rows]}; opts as for
// analyseMatch, plus brawlOf(row) and distsOf(brawl) to pick the typical players per game.
export function recurring(rows, lobbies, accountId, opts = {}) {

    const per = {};
    let games = 0;
    for(const r of rows) {

        const lobby = lobbies[r.match_id];
        if(!lobby || lobby.length < 10 || !lobby.every((x) => x.player_slot != null))
            continue;
        const mine = teamOf(r.team);
        const mi = {
            duration_s: r.duration_s,
            winning_team: r.won ? mine : 1 - mine,
            players: lobby.map((x) => ({
                player_slot: x.player_slot, account_id: x.account_id, team: x.team, hero_id: x.hero_id, assigned_lane: x.assigned_lane, net_worth: x.net_worth, max_boss_damage: x.max_boss_damage,
                stats: (x.stats || []).slice().sort((a, b) => a.time_stamp_s - b.time_stamp_s), death_details: x.death_details,
                // only the player's own row has purchases
                items: Number(x.account_id) === Number(accountId) ? r.upgrades : [],
            })),
        };
        const brawl = !!opts.brawlOf?.(r);
        const A = analyseMatch(mi, { ...opts, brawl, badge: r.average_badge || null, dists: opts.distsOf ? opts.distsOf(brawl) : opts.dists });
        const me = A?.players.find((p) => Number(p.account_id) === Number(accountId));
        if(!me)
            continue;
        games++;
        for(const m of me.mistakes) {

            const k = (per[m.key] ||= { key: m.key, games: 0, n: 0, cost: 0, worst: null });
            k.games++;
            k.n += m.n || 1;
            k.cost += m.cost || 0;
            if(m.cost != null && (!k.worst || m.cost > k.worst.cost))
                k.worst = { match_id: r.match_id, start_time: r.start_time, hero_id: r.hero_id, cost: m.cost };

        }

    }
    const list = Object.values(per).map((k) => ({ ...k, share: k.games / games, perGame: k.n / games, costPerGame: k.cost / games }))
        .sort((a, b) => b.costPerGame - a.costPerGame || b.share - a.share);
    return { games, list };

}


// Valve's post-game accolades: the stat each accolade_id tracks (scripts/accolades.vdata in
// SteamDatabase's GameTracking-Deadlock, read 2026-12-21).
export const ACCOLADES = {
    1: "Kills", 2: "Assists", 3: "Healing", 4: "Hero damage", 5: "Souls", 6: "Trooper last hits",
    7: "Jungle last hits", 8: "Last hits", 9: "Orbs secured", 10: "Denies", 11: "Breakables smashed",
    12: "Power-ups taken", 13: "Idol returned", 14: "Sinner's Sacrifice jackpots", 15: "First blood",
    16: "Killstreak kills", 17: "Close-range kills", 18: "Long-range kills", 19: "Gun kills", 20: "Melee kills",
    21: "Ability kills", 22: "Bullet damage", 23: "Melee damage", 24: "Ability damage", 25: "Weapon damage",
    26: "Damage absorbed", 27: "Damage mitigated", 28: "Headshots", 29: "Headshot damage",
    30: "Close-range damage", 31: "Long-range damage",
};
// the stats whose values are damage or healing totals (shown short, "23.0k")
export const ACCOLADE_BIG = new Set([3, 4, 5, 22, 23, 24, 25, 26, 27, 29, 30, 31]);


// A player's earned accolades, best tier first, at most `max`. accolade_threshold_achieved reads
// -1 for none and 0, 1, 2 for tiers 1 to 3: first blood, whose one threshold is 1, reads 0 for the
// player who drew it (real match 158145996). Ties keep Valve's own order. Unknown ids are left out.
export function awardsOf(p, max = 5) {

    return (p?.accolades || [])
        .map((a, i) => ({ id: a.accolade_id, name: ACCOLADES[a.accolade_id], value: a.accolade_stat_value ?? null, tier: (a.accolade_threshold_achieved ?? -1) + 1, i }))
        .filter((a) => a.name && a.tier >= 1 && a.tier <= 3)
        .sort((a, b) => b.tier - a.tier || a.i - b.i)
        .slice(0, max)
        .map(({ i, ...a }) => a);

}


// Valve's own MVP pick for a player: 1 to 3 across the lobby, or null.
export const mvpOf = (p) => ([1, 2, 3].includes(p?.mvp_rank) ? p.mvp_rank : null);
