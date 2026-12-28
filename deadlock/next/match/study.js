// Cases the site doesn't show: rules that were tried and retired, or never shipped (lessons.md), still
// found here so the study script (dev/deadlock/study.mjs) can judge them again on new matches.
import { MAP } from "../data/mapdata.js";
import { LANE_END, behindAt, downAt, lastOf, median, metres, stillIn, teamOf } from "./numbers.js";
import { objectiveName } from "./structures.js";
import { ALONE_M, FIGHT_NEAR, freeFor, nearest } from "./fights.js";
import { sortDeaths } from "./mistakes.js";
import { readMatch } from "./scene.js";

const FALL_FROM = 600, FALL_AWAY = 100, TRADE_WINDOW = 60, TRADE_AT = 40; // s, m, s, m
const WALK_FROM = 90, WALK_TO = 180; // m: near enough to have walked to a fight
const PUSH = { from: 1200, share: 0.4, pct: 20, mates: 4000 }; // little objective damage: game length, share of the teammates', percentile, their damage
const LEVELS = [1, 5, 10, 25, 50, 75, 90, 95, 99];

const sum = (list) => list.reduce((n, x) => n + x.cost, 0);


// where a value sits among single games of typical players, 0 to 100, between the API's nine percentiles
function percentile(v, dist) {

    const qs = LEVELS.map((l) => dist["percentile" + l]);
    if(!isFinite(v) || qs.some((q) => q == null || !isFinite(q)))
        return null;
    if(v <= qs[0])
        return Math.max(0, LEVELS[0] * (qs[0] ? v / qs[0] : 1));
    const i = qs.findIndex((q) => v <= q);
    return i < 0 ? 99 + Math.min(1, (v - qs[8]) / ((qs[8] - qs[7]) || 1)) : LEVELS[i - 1] + (LEVELS[i] - LEVELS[i - 1]) * ((v - qs[i - 1]) / ((qs[i] - qs[i - 1]) || 1));

}


// Lone deaths nothing was taken for: how many, how far the closest teammate was, how many came on the
// enemy's half while behind, and the enemy hero behind two or more of them.
function picksOf(p, deaths, players) {

    if(!deaths.length)
        return null;
    const by = {};
    for(const d of deaths) {

        const k = players.find((x) => x.player_slot === d.killer && x.team !== p.team);
        if(k)
            by[k.hero_id] = (by[k.hero_id] || 0) + 1;

    }
    const [hero, n] = Object.entries(by).sort((a, b) => b[1] - a[1])[0] || [];
    return {
        n: deaths.length, cost: sum(deaths), deaths, deep: deaths.filter((d) => d.deep).length,
        far: deaths.filter((d) => d.ally != null && d.ally > ALONE_M).length, near: deaths.filter((d) => d.ally != null && d.ally <= ALONE_M).length,
        hunter: n >= 2 ? { hero_id: Number(hero), n } : null,
    };

}


// where a structure stands in game units (the inverse of mapdata's toBoard), or null
function structureAt(owner, id) {

    const o = MAP.objectives.find((x) => x.team === owner && x.id === id), { ox, oy, size, sizeY } = MAP.frame;
    return o ? { x: o.x * size + ox, y: -((o.y / MAP.aspect) * sizeY + oy) } : null;

}


// Own structures that fell while a hero was up: slot -> [{t, name, far (m), away, teamTraded (the team took
// one within a minute), atTrade (this hero was there), behind}].
function fallsOf({ mi, players, at, lead }) {

    const all = (mi.objectives || []).filter((o) => o.destroyed_time_s)
        .map((o) => ({ t: o.destroyed_time_s, owner: teamOf(o.team), name: objectiveName(o.team_objective_id), place: structureAt(teamOf(o.team), o.team_objective_id) }));
    const out = new Map();
    for(const o of all.filter((x) => x.t >= FALL_FROM && x.place)) {

        const trades = all.filter((x) => x.owner !== o.owner && Math.abs(x.t - o.t) <= TRADE_WINDOW);
        for(const p of players.filter((x) => x.team === o.owner && stillIn(x, o.t) && !downAt(x, o.t))) {

            const q = at(p.player_slot, o.t);
            if(!q)
                continue;
            const far = Math.round(metres(q, o.place));
            const atTrade = trades.some((x) => {

                const w = x.place && at(p.player_slot, x.t);
                return !!w && metres(w, x.place) <= TRADE_AT;

            });
            if(!out.has(p.player_slot))
                out.set(p.player_slot, []);
            out.get(p.player_slot).push({ t: o.t, name: o.name, far, away: far > FALL_AWAY, teamTraded: trades.length > 0, atTrade, behind: behindAt(lead, o.t, p.team) || 0 });

        }

    }
    return out;

}


// Fights the team opened after the lanes while a hero was free: slot -> {n, absent, list: the ones a short
// walk away, [{t, start (m), came, won, behind}]}.
function lateOf({ players, fights, at, lead }) {

    const out = new Map();
    for(const f of fights) {

        const first = f.spots?.[0];
        if(f.start <= LANE_END || f.list.length < 2 || first?.t !== f.start)
            continue;
        const team = 1 - f.list[0].team; // the side that landed the first kill
        for(const p of players.filter((x) => x.team === team && freeFor(f, x))) {

            const from = at(p.player_slot, f.start), start = from ? metres(from, first.at) : null;
            const far = nearest(f, p, at), came = far != null && far <= FIGHT_NEAR;
            const c = out.get(p.player_slot) || out.set(p.player_slot, { n: 0, absent: 0, list: [] }).get(p.player_slot);
            c.n++;
            c.absent += !came;
            if(start != null && start > WALK_FROM && start <= WALK_TO)
                c.list.push({ t: f.start, start, came, won: f.winner === team, behind: behindAt(lead, f.start, team) || 0 });

        }

    }
    return out;

}


// Little damage on objectives, against the teammates and the hero's typical players, with what the study
// splits it by: souls, hero damage and farm time against the teammates, and the game's state.
function objLowOf(p, { players, dists, brawl, dur, lead, timeUse }) {

    const objOf = (x) => lastOf(x.stats).boss_damage ?? x.max_boss_damage ?? null, stayed = (x) => !x.abandon_match_time_s;
    const team = players.filter((x) => x.team === p.team && x !== p), mates = team.filter(stayed), own = objOf(p), mins = Math.max(1, dur / 60);
    const dist = dists?.[p.hero_id]?.boss_damage_per_min;
    if(brawl || dur < PUSH.from || own == null || !stayed(p) || !mates.length || mates.some((x) => objOf(x) == null) || !dist)
        return null;
    const mateMed = median(mates.map(objOf)), pct = percentile(own / mins, dist), typical = dist.percentile50 ?? null;
    if(pct == null || mateMed < PUSH.mates || own >= mateMed * PUSH.share || pct > PUSH.pct)
        return null;
    const shareOf = (key) => {

        const m = median(mates.map((x) => lastOf(x.stats)[key] || 0));
        return m ? (lastOf(p.stats)[key] || 0) / m : null;

    };
    const farm = timeUse?.get(p.player_slot)?.farmAlive, farmMates = median(team.map((x) => timeUse?.get(x.player_slot)?.farmAlive));
    const every = median(Object.values(dists).map((d) => d?.boss_damage_per_min?.percentile50).filter((v) => v > 0));
    const foes = median(players.filter((x) => x.team !== p.team && stayed(x)).map(objOf));
    return {
        key: "objdmg", cost: null, sure: "likely", title: "Little damage on objectives", mine: own / mins, mates: mateMed / mins, typical, pct,
        soulsShare: shareOf("net_worth"), heroDmgShare: shareOf("player_damage"), farmTimeShare: farm != null && farmMates ? farm / farmMates : null,
        behind20: !!behindAt(lead, 1200, p.team), ahead20: !!behindAt(lead, 1200, 1 - p.team),
        typicalVsMates: typical ? typical / (mateMed / mins) : null, heroPush: every && typical ? typical / every : null, matesVsEnemy: foes ? mateMed / foes : null,
    };

}


// mi, opts: as analyseMatch. -> slot -> {picks, fightsLost, awayFrom, objLow, falls, late, lateRate}, each null
// when nothing was found; null when the match can't be read.
export function studyOf(mi, opts = {}) {

    const M = readMatch(mi, opts);
    if(!M)
        return null;
    const placed = M.at && !M.brawl, falls = placed ? fallsOf(M) : new Map(), late = placed ? lateOf(M) : new Map();
    const listed = (list, extra) => (list?.length ? { ...extra, list } : null);
    return new Map(M.players.map((p) => {

        const slot = p.player_slot, kinds = sortDeaths(p, M), L = late.get(slot), away = p.gone == null ? M.away.get(slot) : null;
        return [slot, {
            picks: picksOf(p, kinds.alone, M.players),
            fightsLost: kinds.fight.length ? { n: kinds.fight.length, cost: sum(kinds.fight), deaths: kinds.fight } : null,
            awayFrom: listed(away, { n: away?.length }), objLow: objLowOf(p, M),
            falls: listed(falls.get(slot), { key: "falls" }), late: listed(L?.list, { key: "late" }),
            lateRate: L ? { n: L.n, absent: L.absent, late: L.list.filter((x) => !x.came).length } : null,
        }];

    }));

}
