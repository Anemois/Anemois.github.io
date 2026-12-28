// The souls: each player's line over the game, souls a minute by stretch against the lobby, buy times
// against the usual ones, and souls held but not spent.
import { LANE_END, byTime, lastOf, median, teamOf, valueAt } from "./numbers.js";

export const STRETCHES = [{ k: "lane", label: "To 9:00", from: 0, to: LANE_END }, { k: "mid", label: "9–20 min", from: LANE_END, to: 1200 }, { k: "late", label: "20:00 on", from: 1200, to: Infinity }];
const STRETCH_MIN = 180; // a stretch shorter than this (a game that ended just past 20:00) is left out
const TOP_BOTTOM = 3; // in each stretch the lobby's top and bottom three are marked
export const ITEM_OFF = [60, 0.1]; // a buy is early or late when off by this many seconds and this share
export const ITEM_SHARE = 0.25; // with a share known: when in the soonest or the latest quarter


// Souls held but not spent at time t: net worth at the last sample `lag` seconds or more before it, minus
// the items owned at t. Reading the older sample can only make it smaller, so it never overstates. null
// without a sample that early.
export function unspentAt(p, t, itemCost, lag = 0) {

    const sample = (p.stats || []).findLast((s) => s.time_stamp_s <= t - lag);
    if(!sample)
        return null;
    const owned = (p.items || []).filter((x) => (x.game_time_s || 0) <= t && !(x.sold_time_s && x.sold_time_s <= t));
    return (sample.net_worth || 0) - owned.reduce((n, x) => n + (itemCost(x.item_id) || 0), 0);

}


// A buy at t against a usual (average) time, seconds or null. share: the fraction of the players compared
// with who had the item by t. When known it decides the mark, since the average sits late (buy times run
// long to the right).
export function timing(t, usual, share = null) {

    const off = usual ? t - usual : null;
    if(share != null && usual)
        return { usual, off, share, early: share <= ITEM_SHARE, late: share >= 1 - ITEM_SHARE };
    const big = off != null && Math.abs(off) >= Math.max(ITEM_OFF[0], ITEM_OFF[1] * usual);
    return { usual: usual || null, off, share: null, early: big && off < 0, late: big && off > 0 };

}


// one player: their line [[time, souls]], souls a minute per stretch and over the whole game (none for a
// stretch they left before the end of), items in buy order, and death times
function soulsLine(p, { dur, stretches, itemTime, itemCost, badge, gone }) {

    const stats = byTime(p.stats);
    const left = gone[p.player_slot] ?? (Number(p.abandon_match_time_s) || null); // 0 means never left
    // samples stop short of the end: the final net worth closes the line for a player still there
    if(p.net_worth && left == null && lastOf(stats).time_stamp_s < dur - 15)
        stats.push({ time_stamp_s: dur, net_worth: p.net_worth });
    const perMin = (from, to) => (left != null && left < to ? null : ((valueAt(stats, to) - valueAt(stats, from)) / (to - from)) * 60);
    return {
        slot: p.player_slot, account_id: p.account_id, hero_id: p.hero_id, team: teamOf(p.team), lane: p.assigned_lane, left,
        line: [[0, 0], ...stats.filter((s) => s.time_stamp_s <= dur).map((s) => [s.time_stamp_s, s.net_worth || 0])],
        rates: stretches.map((x) => perMin(x.from, x.to)), whole: left != null && left < dur ? null : (valueAt(stats, dur) / dur) * 60,
        items: (p.items || []).filter((x) => x.game_time_s != null && itemCost(x.item_id) > 0).sort((a, b) => a.game_time_s - b.game_time_s)
            .map((x) => ({ id: x.item_id, t: x.game_time_s, sold: x.sold_time_s || null, cost: itemCost(x.item_id), ...timing(x.game_time_s, itemTime(p.hero_id, x.item_id, badge)) })),
        deaths: (p.death_details || []).map((d) => d.game_time_s).filter((t) => t != null && t <= dur).sort((a, b) => a - b),
    };

}


// mi: match_info; itemTime(hero, item, badge) the usual buy time or null; gone: slot -> when a player left.
// -> {dur, won, stretches, players, teamMedian, counted}, the last two and each player's place (in the
// lobby) and mark ("up", "down" or "") per stretch, then for the whole game. null under two players.
export function econOf(mi, { itemTime = () => null, itemCost = () => null, badge = null, gone = {} } = {}) {

    const raw = (mi.players || []).filter((p) => (p.stats || []).length);
    if(raw.length < 2)
        return null;
    const dur = mi.duration_s || Math.max(...raw.map((p) => lastOf(p.stats).time_stamp_s));
    const stretches = STRETCHES.map((x) => ({ ...x, to: Math.min(x.to, dur) })).filter((x) => x.to - x.from >= STRETCH_MIN);
    const players = raw.map((p) => soulsLine(p, { dur, stretches, itemTime, itemCost, badge, gone }));
    for(const P of players) {

        P.place = [];
        P.mark = [];

    }
    const teamMedian = [], counted = [];
    for(const read of [...stretches.map((_, i) => (P) => P.rates[i]), (P) => P.whole]) {

        const ranked = players.filter((P) => read(P) != null).sort((a, b) => read(b) - read(a)), n = ranked.length;
        teamMedian.push([0, 1].map((team) => median(players.filter((P) => P.team === team).map(read))));
        counted.push(n);
        for(const P of players) {

            const place = ranked.indexOf(P) + 1 || null;
            P.place.push(place);
            P.mark.push(!place || n < 2 * TOP_BOTTOM ? "" : place <= TOP_BOTTOM ? "up" : place > n - TOP_BOTTOM ? "down" : "");

        }

    }
    return { dur, won: teamOf(mi.winning_team), stretches, players, teamMedian, counted };

}
