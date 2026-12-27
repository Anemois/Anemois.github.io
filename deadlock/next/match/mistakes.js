// One player's mistakes in souls: deaths that cost an objective, souls held through a death, a lane lost
// without dying, and farm (farm.js). Each is {key, cost (souls or null), sure, title, better, ...facts}. What was
// tried and retired as a rule is in lessons.md; its cases are still counted in study.js.
import { LANE_END, behindAt, lastOf, valueAt } from "./numbers.js";
import { defendingIn, tookIn } from "./structures.js";
import { LANE_GAP, LANE_SHARE } from "./lanes.js";
import { unspentAt } from "./souls.js";
import { farmMistake } from "./farm.js";

export const SURE = { sure: "Sure", likely: "Likely", maybe: "Possible" };
const OBJ_GRACE = 20; // an objective lost this soon after a respawn still fell while the player was away
const HELD_FOR = 60; // souls counted as unspent at a death were already held this long before it
const UNSPENT_FROM = 1200; // 20:00: before it, this rule marked winners more
const NEXT_MIN = 1600; // the next purchase that counts for it: tier 2 and up, not a cheap add-on
const BEHIND_HITS = 5; // this many last hits under the lane opponents changes the lane's advice

const sum = (list, k = "cost") => list.reduce((n, x) => n + x[k], 0);
const thousands = (v) => `${Math.round(v / 100) / 10}k`;


// what one death cost: the souls dropped (gold_death_loss added over the sample window, shared by its
// deaths) and the farm missed while dead
function costOf(d, p, M) {

    const before = p.stats.findLast((s) => s.time_stamp_s < d.t) || { time_stamp_s: 0, gold_death_loss: 0 };
    const after = p.stats.find((s) => s.time_stamp_s >= d.t) || lastOf(p.stats);
    const sharing = p.deaths.filter((x) => x.t > before.time_stamp_s && x.t <= after.time_stamp_s).length || 1;
    const drop = Math.max(0, ((after.gold_death_loss || 0) - (before.gold_death_loss || 0)) / sharing), missed = M.missedIn(d);
    return { cost: drop + missed, drop, missed };

}


// The enemy's objectives that fell because of this death. It counts only when it left the team exactly one
// hero short as the objective fell: further behind, one hero more would not have held it; with as many up,
// the team had the heroes to defend. Unknown when death times are rough (then every fall counts). None when
// the team took a structure meanwhile: that is a trade.
function fellFor(d, p, { objectives }) {

    const back = d.t + d.dur + OBJ_GRACE;
    if(tookIn(objectives, p.team, d.t - 30, back, (o) => !o.boss))
        return [];
    return objectives.filter((o) => o.by !== p.team && o.t > d.t && o.t <= back && (!o.alive || o.alive[p.team] + 1 === o.alive[1 - p.team]));

}


// A player's deaths by kind: `objective` (one fell for it), `alone` (no other death around it) and `fight`
// (a lost fight with fewer heroes; an even one lost is execution, not a macro choice). Deaths the team
// traded for, and lane deaths (the lane check has them), are left out. Each death carries its cost and
// where it came: behind (souls), theirHalf, depth, defending.
export function sortDeaths(p, M) {

    const kinds = { objective: [], alone: [], fight: [] };
    for(const d of p.deaths) {

        const fight = M.fights.find((f) => f.list.some((x) => x.slot === p.player_slot && x.t === d.t));
        const spot = M.map?.deaths.findLast((x) => x.slot === p.player_slot && x.t === d.t);
        // Only the Mid Boss and the base count. Deaths while a Guardian or a Walker fell said nothing beyond
        // the death count (knowledge/match-data.md); fellAll keeps them for the study.
        const fellAll = fellFor(d, p, M), counted = fellAll.filter((o) => o.name !== "Guardian" && o.name !== "Walker");
        const e = {
            ...d, ...costOf(d, p, M), fellAll, fell: [...counted.filter((o) => !o.boss), ...counted.filter((o) => o.boss)],
            behind: M.brawl ? 0 : behindAt(M.lead, d.t, p.team) || 0, theirHalf: spot?.enemyHalf ?? null, depth: spot?.depth ?? null,
            defending: defendingIn(M.objectives, p.team, fight ? fight.start : d.t, fight ? fight.end : d.t),
        };
        const traded = tookIn(M.objectives, p.team, d.t - 30, d.t + d.dur);
        if(e.fell.length)
            kinds.objective.push(e);
        else if(traded || (d.t <= LANE_END && !M.brawl))
            continue;
        else if(!fight || fight.list.length === 1)
            kinds.alone.push(e.theirHalf === true && e.behind ? { ...e, deep: e.behind } : e);
        else if(fight.winner != null && fight.winner !== p.team && (!fight.size || fight.size[p.team] < fight.size[1 - p.team]))
            kinds.fight.push({ ...e, own: fight.size?.[p.team], foe: fight.size?.[1 - p.team] });

    }
    return kinds;

}


// dead while the Mid Boss or a part of the base fell
function deadObjective(p, deaths) {

    if(!deaths.length)
        return null;
    const rough = p.deaths.some((d) => d.rough), n = deaths.length, fell = new Set(deaths.flatMap((d) => d.fell)).size;
    return {
        key: "dead-objective", cost: sum(deaths), sure: rough ? "likely" : "sure", n, team: p.team, deaths,
        title: fell > 1 ? `${n > 1 ? `${n} deaths` : "Dead"} while ${fell} objectives fell` : `Dead when the ${deaths[0].fell[0].name} fell${n > 1 ? ` (${n} deaths)` : ""}`,
        better: "Back off before the enemy's push reaches the objective. " + (rough ? "Alive, you can defend it with the wave; dead, your team defends it a hero short."
            : "Alive, your team would have had as many heroes as theirs to defend it; dead, it was one short."),
    };

}


// Deaths from `from` on with the souls for the next item they went on to buy already held for a minute.
// Those souls aren't lost, so it costs none. It is never more than Possible: it fails one of the study's
// controls (lessons.md).
function unspentMistake(p, kinds, { itemCost }, from) {

    const list = [];
    for(const d of [...kinds.objective, ...kinds.alone, ...kinds.fight].filter((x) => x.t >= from).sort((a, b) => a.t - b.t)) {

        const next = (p.items || []).filter((x) => x.game_time_s > d.t && (itemCost(x.item_id) || 0) >= NEXT_MIN).sort((a, b) => a.game_time_s - b.game_time_s)[0];
        const held = unspentAt(p, d.t, itemCost, HELD_FOR);
        // the souls this death dropped may not have been spendable, so they don't count
        if(next && held != null && held - d.drop >= itemCost(next.item_id))
            list.push({ t: d.t, souls: held - d.drop, item: next.item_id, bought: next.game_time_s });

    }
    return list.length ? {
        key: "unspent", cost: null, sure: "maybe", n: list.length, list,
        title: list.length > 1 ? `Died ${list.length} times with an item's souls unspent` : `Died with ${thousands(list[0].souls)} souls unspent`,
        better: "You already had the souls for your next item and fought without it. Stop at a shop before you join a fight or go into enemy ground; unspent souls add no power.",
    } : null;

}


// The lane at 9:00 against the heroes in it: {gap (0 unless the lane was lost), mistake}. Only a lane lost
// without a death is a mistake (the deaths already cost their souls elsewhere), but the gap is handed on
// either way, so the farm check doesn't count it again.
function laneMistake(p, { players, dur, brawl }) {

    const foes = players.filter((x) => x.team !== p.team && x.assigned_lane === p.assigned_lane && p.assigned_lane != null);
    if(brawl || !foes.length || dur <= LANE_END + 60 || (p.gone != null && p.gone <= LANE_END + 60))
        return { gap: 0, mistake: null };
    const theirsAt9 = (key) => foes.reduce((n, x) => n + valueAt(x.stats, LANE_END, key), 0) / foes.length;
    const mine = valueAt(p.stats, LANE_END), theirs = theirsAt9("net_worth"), gap = theirs - mine;
    if(gap < LANE_GAP || gap < theirs * LANE_SHARE)
        return { gap: 0, mistake: null };
    if(p.deaths.some((d) => d.t <= LANE_END))
        return { gap, mistake: null };
    const lh = valueAt(p.stats, LANE_END, "creep_kills"), foeLh = theirsAt9("creep_kills");
    return { gap, mistake: {
        key: "lane", cost: gap, sure: "sure", mine, theirs, lh, foeLh, laneDeaths: 0,
        title: `Behind in lane by ${thousands(gap)} at 9:00`,
        better: lh < foeLh - BEHIND_HITS
            ? "You took fewer last hits than your lane opponent. Finish troopers yourself and deny theirs; a wave is worth more than chip damage."
            : "Your opponent out-earned you without killing you: they took more of the wave's souls and orbs. Shove the wave first, then trade.",
    } };

}


// One player of a scene (scene.js): who they are, what their deaths cost, and their mistakes, costliest first.
// unspentFrom moves the unspent rule's start (the tests use 0).
export function reviewOf(p, M, { unspentFrom = UNSPENT_FROM } = {}) {

    const last = lastOf(p.stats), kinds = sortDeaths(p, M), lane = laneMistake(p, M);
    const mistakes = [deadObjective(p, kinds.objective), unspentMistake(p, kinds, M, unspentFrom), lane.mistake, farmMistake(p, M, lane.gap)]
        .filter(Boolean).sort((a, b) => (b.cost ?? -1) - (a.cost ?? -1));
    return {
        slot: p.player_slot, account_id: p.account_id, hero_id: p.hero_id, team: p.team, gone: p.gone,
        net_worth: p.net_worth || last.net_worth || 0, deaths: p.deaths.length, dropped: last.gold_death_loss || 0,
        farmWhileDead: M.missedWhileDead(p), mistakes, total: mistakes.reduce((n, m) => n + (m.cost || 0), 0),
    };

}
