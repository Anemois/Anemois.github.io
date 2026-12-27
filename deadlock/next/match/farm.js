// Farmed less than the team: souls a minute against typical players of the hero and against the player's
// own team, so a team that lost doesn't make everyone on it look poor. It names the source that fell short.
import { LANE_END, lastOf, median, valueAt } from "./numbers.js";

const GAP_MIN = 1000; // souls the gap must leave once deaths and the lane are taken off
const BELOW = { typical: 0.9, lobby: 0.8, team: 0.9 }; // under this share of each baseline
const TIME_LOW = 0.8, TIME_SAME = 0.95; // farm time against the teammates' median: spent elsewhere, or all there
const SHORT = { jungle: 0.7, lane: 0.7, early: 0.85, kills: 0.6 }; // a source under this share of the median fell short

const ADVICE = {
    time: "From 10:00 on you spent much less of your time alive on troopers, camps and structures than your teammates did. Between fights, head straight for the nearest wave or camp that is up; the minutes out of combat are where the souls went.",
    pace: "You spent as much of your time farming as your teammates, but earned less from it. Take waves before camps (a wave pays about twice a large camp at 10:00), clear camps with area abilities and kill every neutral in them (a camp only starts to respawn once it is empty), and keep a loop: two waves, a camp or Sinner's Sacrifice on the way, back for the next wave.",
    jungle: "After the lane you took little from jungle camps. Push the wave, then clear the nearest camp before the next wave arrives.",
    lane: "After the lane you took few trooper souls. Keep side waves pushed past the middle; a wave you leave alone is souls for the enemy.",
    early: "By 9:00 you were already well behind your teammates, so much of the gap opened in the lane. Last-hit and deny first; trade only when it costs the enemy a wave.",
    kills: "Your camps and waves were on par, but you shared in few kills. Be near your team when it fights around objectives.",
};
const NO_SOURCE = "No single source stands out: the gap is spread across the game, a little from each.";


// souls a minute a source paid after the lanes
const afterLane = (x, key, dur) => Math.max(0, (lastOf(x.stats)[key] || 0) - valueAt(x.stats, LANE_END, key)) / Math.max(1, (dur - LANE_END) / 60);


// The time a player spent farming against their teammates': {mine, mates, out (share of the time alive out
// of combat), verdict: "time" (short of it), "pace" (it was there, the souls weren't) or null}.
function farmTime(p, { players, timeUse }) {

    const own = timeUse?.get(p.player_slot);
    if(!own)
        return { mine: null, mates: null, out: null, verdict: null };
    const mates = median(players.filter((x) => x.team === p.team && x !== p).map((x) => timeUse.get(x.player_slot)?.farmAlive)), mine = own.farmAlive;
    return { mine, mates, out: own.out / Math.max(1e-9, 1 - own.dead), verdict: !mates ? null : mine < mates * TIME_LOW ? "time" : mine >= mates * TIME_SAME ? "pace" : null };

}


// laneGap: souls the lane check already counts. The part of the gap from being dead longer than the
// teammates' median is left out too: the median (and typical players) spent its own share of the game dead.
export function farmMistake(p, M, laneGap = 0) {

    const { players, dur, dists } = M, mins = Math.max(1, dur / 60);
    const stayed = players.filter((x) => x.gone == null), team = stayed.filter((x) => x.team === p.team);
    const rate = (x) => (x.net_worth || lastOf(x.stats).net_worth || 0) / mins;
    const typical = dists?.[p.hero_id]?.net_worth_per_min?.percentile50 ?? null;
    const perMin = rate(p), teamMed = median(team.map(rate)), base = typical ?? median(stayed.map(rate));
    const ref = base && teamMed ? Math.min(base, teamMed) : base;
    const deadLonger = Math.max(0, M.missedWhileDead(p) - (median(team.filter((x) => x !== p).map(M.missedWhileDead)) || 0));
    const gap = (ref - perMin) * mins - deadLonger - laneGap;
    if(p.gone != null || !ref || perMin >= base * (typical ? BELOW.typical : BELOW.lobby) || perMin >= teamMed * BELOW.team || !(gap >= GAP_MIN))
        return null;

    // jungle, trooper and hero kill souls after the lanes against the lobby, the lane phase against the team
    const against = (key) => ({ mine: afterLane(p, key, dur), med: median(stayed.map((x) => afterLane(x, key, dur))) });
    const jungle = against("gold_neutral_creep"), lane = against("gold_lane_creep"), kills = against("gold_player");
    const early = { mine: valueAt(p.stats, LANE_END), med: median(players.filter((x) => x.team === p.team).map((x) => valueAt(x.stats, LANE_END))) };
    const short = Object.entries({ jungle, lane, early, kills }).find(([k, s]) => s.med && s.mine < s.med * SHORT[k])?.[0];
    // time short comes first: it is the cause, the source that fell short only where it showed
    const time = farmTime(p, M), weak = time.verdict === "time" ? "time" : short || time.verdict;
    return {
        key: "farm", cost: gap, sure: typical ? "likely" : "maybe", perMin, base, teamMed, vsTypical: !!typical,
        jungle: jungle.mine, jungleMed: jungle.med, lane: lane.mine, laneMed: lane.med, farmTime: time.mine, farmTimeMed: time.mates, outTime: time.out,
        title: "Farmed less than your team", better: ADVICE[weak] || NO_SOURCE,
    };

}
