// The lanes at 9:00: each lane's heroes, who came out ahead, and who had the first big item.
import { LANE_END, byTime, teamOf, valueAt } from "./numbers.js";

// a lane counts as lost when behind the lane opponents by this many souls and this share of theirs (90
// real ranked matches: with both, 14% of winners and 29% of losers; 800 alone, 21% and 34%)
export const LANE_GAP = 800;
export const LANE_SHARE = 0.15;
export const LANE_BIG = 3200; // tier 3: the cheapest price of 3,000 and up in the shop
export const RACE_EVEN = 30; // first big items this close (s) count as a tie in the lane


// one hero at 9:00: souls, last hits out of Valve's possible count (null in older samples), denies,
// deaths and the first big item against its usual time
function laneHero(p, { itemCost, itemTime, badge }) {

    const stats = byTime(p.stats), at9 = (key) => Math.round(valueAt(stats, LANE_END, key));
    const first = (p.items || []).filter((x) => x.game_time_s > 0 && (itemCost(x.item_id) || 0) >= LANE_BIG).sort((a, b) => a.game_time_s - b.game_time_s)[0];
    const usual = first && itemTime(p.hero_id, first.item_id, badge) || null;
    return {
        slot: p.player_slot, account_id: p.account_id, hero_id: p.hero_id, team: teamOf(p.team),
        souls: at9("net_worth"), lh: at9("creep_kills"), denies: at9("denies"),
        possible: stats.some((s) => s.possible_creeps != null) ? at9("possible_creeps") : null,
        deaths: (p.death_details || []).filter((d) => d.game_time_s != null && d.game_time_s <= LANE_END).length,
        big: first ? { id: first.item_id, t: first.game_time_s, usual, off: usual ? first.game_time_s - usual : null } : null,
    };

}


// mi: match_info; itemCost(item) in souls, itemTime(hero, item, badge) the usual buy time or null.
// -> [{lane, souls: [team 0, team 1], lead (team 0 minus team 1), heroes, race}] for lanes with a hero on
// each side and samples reaching 9:00. race: {team, by} for the side with the first big item, {team: null}
// for a tie, null when a side bought none.
export function lanesOf(mi, { itemCost = () => null, itemTime = () => null, badge = null } = {}) {

    const there = (mi.players || []).filter((p) => p.assigned_lane != null && (p.stats || []).some((s) => s.time_stamp_s >= LANE_END));
    return [...new Set(there.map((p) => p.assigned_lane))].sort((a, b) => a - b).map((lane) => {

        const heroes = there.filter((p) => p.assigned_lane === lane).map((p) => laneHero(p, { itemCost, itemTime, badge })).sort((a, b) => a.team - b.team || b.souls - a.souls);
        const sides = [0, 1].map((team) => heroes.filter((H) => H.team === team));
        if(sides.some((side) => !side.length))
            return null;
        const souls = sides.map((side) => side.reduce((n, H) => n + H.souls, 0));
        const firsts = sides.map((side) => Math.min(...side.map((H) => H.big?.t ?? Infinity))), by = Math.abs(firsts[0] - firsts[1]);
        const race = firsts.includes(Infinity) ? null : { team: by < RACE_EVEN ? null : firsts[0] < firsts[1] ? 0 : 1, by };
        for(const H of heroes)
            H.first = race != null && race.team === H.team && H.big?.t === firsts[H.team];
        return { lane, souls, lead: souls[0] - souls[1], heroes, race };

    }).filter(Boolean);

}
