// What decided it: the stretch where the winner pulled ahead, leads nobody used, a Mid Boss let go and a
// Rejuvenator that pushed nothing.
import { isLead, lastOf } from "./numbers.js";
import { tookIn } from "./structures.js";

const TURN_MIN = 1500; // souls: a smaller best stretch decided nothing
const TURN_BEFORE = 20; // a fight that ended this soon before the stretch belongs to it
const LONGER = 1.25; // a stretch of two sample windows must beat one of a single window by this much
const SURE_SHARE = 0.45, LIKELY_SHARE = 0.25; // the stretch's share of the winner's whole gain
const COMEBACK = 3000; // the winner was this far behind
const LEAD_FOR = 300, LEAD_AFTER = 60; // a lead held this long, with no objective until this long after it, was not used
const BOSS_FIGHT = [40, 10]; // a death this many seconds before or after a Mid Boss kill means it was fought over
const BOSS_TRADE = 60; // an objective the other team took this close to it makes it a trade
// The Rejuvenator lasts 3 minutes or until its revives run out (deadlock.wiki, patch of 2026-11-30); its
// crystals land 6.5 s after the kill, and a structure falling 30 s after it ends was pushed under it
export const REJUV_FOR = 180;
const REJUV_WINDOW = 7 + REJUV_FOR + 30;


// The one or two sample windows in which the winner gained most. `w` is the winner's lead: [time, souls].
function bestStretch(w) {

    let best = null;
    for(let i = 0; i < w.length - 1; i++)
        for(const j of [i + 1, i + 2]) {

            if(j >= w.length)
                continue;
            const gain = w[j][1] - w[i][1], score = gain / (j === i + 2 ? LONGER : 1);
            if(!best || score > best.score)
                best = { from: w[i][0], to: w[j][0], gain, score, before: w[i][1], after: w[j][1] };

        }
    return best;

}


// That stretch with what happened in it: its fights, objectives, kills per team, the kind of swing it was
// (fight-objective, fight, objective, picks or farm) and how sure it is that it decided the match.
function turnOf(w, won, fights, objectives, low, high) {

    const turn = bestStretch(w);
    if(!turn || turn.gain < TURN_MIN)
        return null;
    const within = (t) => t > turn.from - TURN_BEFORE && t <= turn.to;
    const all = fights.filter((f) => within(f.end));
    turn.fights = all.filter((f) => f.list.length >= 2);
    turn.objectives = objectives.filter((o) => within(o.t));
    turn.kills = [0, 1].map((team) => all.reduce((n, f) => n + f.lost[1 - team], 0));
    const fought = turn.fights.some((f) => f.winner === won), took = turn.objectives.some((o) => o.by === won);
    turn.kind = fought && took ? "fight-objective" : fought ? "fight" : took ? "objective" : turn.kills[won] > turn.kills[1 - won] ? "picks" : "farm";
    const final = lastOf(w)[1];
    turn.share = Math.max(0, turn.gain) / Math.max(1, Math.max(final, 0) - Math.min(low[1], 0) + Math.max(0, high[1] - final));
    turn.sure = turn.share >= SURE_SHARE ? "sure" : turn.share >= LIKELY_SHARE ? "likely" : "maybe";
    return turn;

}


// the winner's best fight in that stretch, or null
export const bestFight = (A) => A.turn?.fights.filter((f) => f.winner === A.won).sort((a, b) => b.list.length - a.list.length)[0] || null;


// Leads held a while without taking any objective: [{team, from, to, peak}].
function idleLeads(lead, objectives) {

    const idle = [];
    for(const team of [0, 1]) {

        const own = (row) => (team === 0 ? 1 : -1) * row[1];
        let run = [];
        for(const row of [...lead, null]) {

            if(row && isLead(own(row), row[2])) {

                run.push(row);
                continue;

            }
            if(run.length) {

                const from = run[0][0], to = lastOf(run)[0];
                if(to - from >= LEAD_FOR && !tookIn(objectives, team, from, to + LEAD_AFTER))
                    idle.push({ team, from, to, peak: Math.max(...run.map(own)) });

            }
            run = [];

        }

    }
    return idle;

}


// {turn, forGood (when the winner took the lead for good), idle, comeback: {down, at} or null}
export function storyOf({ lead, won, fights, objectives, dur }) {

    const w = lead.map(([t, v]) => [t, (won === 0 ? 1 : -1) * v]);
    const low = w.reduce((a, b) => (b[1] < a[1] ? b : a)), high = w.reduce((a, b) => (b[1] > a[1] ? b : a));
    const behind = w.findLastIndex((row) => row[1] <= 0);
    return {
        turn: turnOf(w, won, fights, objectives, low, high),
        forGood: behind < 0 ? 0 : w[behind + 1]?.[0] ?? dur,
        idle: idleLeads(lead, objectives),
        comeback: low[1] <= -COMEBACK ? { down: -low[1], at: low[0] } : null,
    };

}


// Mid Boss kills the other team let go: they weren't outnumbered, nobody died around it, they took
// nothing at the same time, and didn't kill it themselves only to lose the Rejuvenator. Metro's macro
// guide: contest it almost always, since heroes in the pit take damage. Needs exact death times.
export function freeBossesOf({ objectives, players, precise }) {

    if(!precise)
        return [];
    const deaths = players.flatMap((p) => p.deaths);
    return objectives.filter((o) => o.boss && !o.stolen && o.alive[1 - o.by] >= o.alive[o.by] &&
        !deaths.some((d) => d.t >= o.t - BOSS_FIGHT[0] && d.t <= o.t + BOSS_FIGHT[1]) &&
        !tookIn(objectives, 1 - o.by, o.t - BOSS_TRADE, o.t + BOSS_TRADE)).map(({ t, by, alive }) => ({ t, by, alive }));

}


// Rejuvenators a team took and pushed nothing with: no structure fell to them while it lasted, plus the
// walk to one. Metro and Deathy: take the Mid Boss, then Walkers or the base while the lives last. A game
// that ended inside the window is left out, since its end was the push. The Urn and the Rift aren't in the
// data, so a team that spent it on them reads as unused: never Sure. {t, by, ahead (their souls lead at
// the kill), deaths: [theirs, the enemy's] while it lasted, against (structures they lost), sure}.
export function rejuvsOf({ objectives, fights, lead, dur }) {

    const during = (o, t) => t > o.t && t <= o.t + REJUV_WINDOW;
    const fell = (o, team) => objectives.filter((x) => !x.boss && x.by === team && during(o, x.t));
    return objectives.filter((o) => o.boss && o.t + REJUV_WINDOW < dur && !fell(o, o.by).length).map((o) => {

        const died = fights.flatMap((f) => f.list).filter((d) => during(o, d.t));
        const ahead = (o.by === 0 ? 1 : -1) * (lead.findLast(([t]) => t <= o.t) || [0, 0])[1];
        return {
            t: o.t, by: o.by, ahead, deaths: [o.by, 1 - o.by].map((team) => died.filter((d) => d.team === team).length),
            against: fell(o, 1 - o.by).map((x) => x.name), sure: ahead >= 0 ? "likely" : "maybe",
        };

    });

}
