// One game scored against typical players of the same hero: each stat's percentile, their weighted
// score, and the twelve players of a match placed by it. Plain functions of loaded data, no DOM.

import { RANK_GROUPS } from "../../core.js";
import { isBrawl } from "./modes.js";

// Each stat the score is built from: how to read it from a detail row, the matching metric of
// /v1/analytics/player-stats/metrics, and whether lower is better.
export const METRICS = [
    { k: "dmg", group: "Combat", label: "Damage", sub: "per min", metric: "player_damage_per_min", w: 1.5, get: (r, m) => r.max_player_damage / m, fmt: "num" },
    { k: "ka", group: "Combat", label: "Kills + assists", sub: "per game", metric: "kills_plus_assists", w: 1.5, get: (r) => r.kills + r.assists, fmt: "dec" },
    { k: "surv", group: "Combat", label: "Survival", sub: "deaths per game", metric: "deaths", w: 1.5, low: true, get: (r) => r.deaths, fmt: "dec" },
    { k: "souls", group: "Farm", label: "Souls", sub: "per min", metric: "net_worth_per_min", w: 1.5, get: (r, m) => r.net_worth / m, fmt: "num" },
    { k: "lh", group: "Farm", label: "Last hits", sub: "per game", metric: "last_hits", w: 0.5, get: (r) => r.last_hits, fmt: "num" },
    { k: "obj", group: "Team", label: "Objectives", sub: "damage per min", metric: "boss_damage_per_min", w: 1, get: (r, m) => r.max_boss_damage / m, fmt: "num" },
    { k: "heal", group: "Team", label: "Healing", sub: "per min", metric: "player_healing_per_min", w: 0.5, get: (r, m) => r.max_player_healing / m, fmt: "num" },
    { k: "acc", group: "Aim", label: "Accuracy", sub: "of shots", metric: "accuracy", w: 0.5, aim: true, get: (r) => r.max_shots_hit / Math.max(1, r.max_shots_hit + r.max_shots_missed), fmt: "pct" },
    { k: "hs", group: "Aim", label: "Headshots", sub: "of hero hits", metric: "crit_shot_rate", w: 0.5, aim: true, get: (r) => r.max_hero_bullets_hit_crit / Math.max(1, r.max_hero_bullets_hit), fmt: "pct" },
];

// the percentiles the API gives of each metric
export const LEVELS = [1, 5, 10, 25, 50, 75, 90, 95, 99];
const NAMES = LEVELS.map((l) => "percentile" + l);


// Where a value sits among single games of typical players (0 to 100), read off the nine
// percentiles the API gives, straight lines between them.
export function percentile(v, dist) {

    if(v == null || !isFinite(v) || !dist)
        return null;
    const qs = [];
    for(const name of NAMES) {

        const q = dist[name];
        if(q == null || !isFinite(q))
            return null;
        qs.push(q);

    }
    if(v <= qs[0])
        return Math.max(0, LEVELS[0] * (qs[0] ? v / qs[0] : 1));
    for(let i = 1; i < qs.length; i++)
        if(v <= qs[i])
            return LEVELS[i - 1] + (LEVELS[i] - LEVELS[i - 1]) * ((v - qs[i - 1]) / ((qs[i] - qs[i - 1]) || 1));
    return 99 + Math.min(1, (v - qs[8]) / ((qs[8] - qs[7]) || 1));

}


// One game: the percentile of every stat against the hero's typical player, and the weighted
// score. `aim` false leaves out the stats the lobby query has no data for.
export function scoreGame(r, dists, { aim = true } = {}) {

    const d = dists?.[r.hero_id];
    const mins = Math.max(1, (r.duration_s || 0) / 60);
    const parts = {};
    let sum = 0, weight = 0;
    for(const M of METRICS) {

        if(M.aim && !aim)
            continue;
        const value = M.get(r, mins);
        let p = percentile(value, d?.[M.metric]);
        if(p == null)
            continue;
        if(M.low)
            p = 100 - p;
        parts[M.k] = { value, p };
        sum += p * M.w;
        weight += M.w;

    }
    return { score: weight ? sum / weight : null, parts };

}


// One match's metadata player as the detail row scoreGame reads: the totals from the player and
// the rest from the last stats sample (the API's max_* fields are that sample's values).
export function rowOfMeta(p, dur) {

    const s = (p.stats || []).reduce((a, b) => ((b.time_stamp_s || 0) >= (a?.time_stamp_s || 0) ? b : a), null) || {};
    return {
        hero_id: p.hero_id, duration_s: dur,
        kills: p.kills ?? s.kills ?? 0, deaths: p.deaths ?? s.deaths ?? 0, assists: p.assists ?? s.assists ?? 0,
        net_worth: p.net_worth ?? s.net_worth ?? 0, last_hits: p.last_hits ?? s.creep_kills ?? 0,
        max_player_damage: s.player_damage, max_boss_damage: s.boss_damage, max_player_healing: s.player_healing,
        max_shots_hit: s.shots_hit, max_shots_missed: s.shots_missed,
        max_hero_bullets_hit: s.hero_bullets_hit, max_hero_bullets_hit_crit: s.hero_bullets_hit_crit,
    };

}


// Every player of one match scored against typical players of their hero (dists: by hero, at the
// match's rank), and placed 1 to 12 in the lobby by that score. Aim counts only when the samples
// carry shots, so a missing field doesn't sink a score. Players with no score get no place.
// Returns {[player_slot]: {score, parts, place}}.
export function matchScores(players, dists, dur) {

    if(!dists)
        return {};
    const aim = players.every((p) => (p.stats || []).some((s) => s.shots_hit != null));
    const out = {};
    for(const p of players) {

        const g = scoreGame(rowOfMeta(p, dur), dists, { aim });
        // the typical player's value next to each stat, for the page
        for(const M of METRICS)
            if(g.parts[M.k])
                g.parts[M.k].typical = dists[p.hero_id]?.[M.metric]?.percentile50 ?? null;
        out[p.player_slot] = { ...g, place: null };

    }
    const ranked = players.filter((p) => out[p.player_slot].score != null).sort((a, b) => out[b.player_slot].score - out[a.player_slot].score);
    ranked.forEach((p, i) => (out[p.player_slot].place = i + 1));
    return out;

}


export { isBrawl };


// The API answers bucket=hero with a list of {bucket: hero_id, <metric>: {...}}.
export function distsByHero(rows) {

    const out = {};
    for(const r of rows || [])
        if(r.bucket != null)
            out[r.bucket] = r;
    return out;

}


// The typical players of every hero, {hero: percentiles}, asked of the API: a rank group's, every
// rank's ("all") or street brawl's ("brawl"). The page asks only where the hourly job has no answer yet
export function askTypical(api, key) {

    const range = key === "all" ? null : RANK_GROUPS.find((g) => g.key === key);
    return api.get("/v1/analytics/player-stats/metrics", { bucket: "hero",
        game_mode: key === "brawl" ? "street_brawl" : "normal", match_mode: "ranked,unranked", min_average_badge: range?.min, max_average_badge: range?.max }).then(distsByHero);

}


export const verdict = (s) => (s == null ? "–" : s >= 75 ? "Dominant" : s >= 62 ? "Strong" : s >= 54 ? "Solid" : s >= 46 ? "Average" : s >= 38 ? "Below average" : "Struggling");
export const avg = (a) => (a.length ? a.reduce((n, x) => n + x, 0) / a.length : null);
export const mean = (rows, f) => avg(rows.map(f).filter((x) => x != null && isFinite(x)));
