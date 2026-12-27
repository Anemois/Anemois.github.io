// One match's file, for the desk: the result (who won, kills, souls, length, the lobby's average
// rank), the scoreboard (each player's hero, name, lane, rank, score, souls, K/D/A, damage, healing,
// last hits and the items held at the end) and what each player bought in order. Rewritten from
// today's match page (matches.js), whose numbers it keeps. No DOM, so it runs in Node.

import { teamOf } from "../match/numbers.js";
import { matchBadge, mvpOf } from "../match/record.js";
import { distsByHero, isBrawl, matchScores } from "../../playerstats.js";
import { RANK_GROUPS } from "../../core.js";

export const LANES = { 1: "Yellow", 4: "Blue", 6: "Green" };


// the newest stat row at or before t
function at(stats, t = Infinity) {

    let best = null;
    for(const s of stats || [])
        if(s.time_stamp_s <= t && (!best || s.time_stamp_s > best.time_stamp_s))
            best = s;
    return best;

}


// the match id in an address, or null for one that isn't a number
export function matchId(text) {

    const t = String(text ?? "").trim();
    return /^\d{1,12}$/.test(t) && Number(t) > 0 ? Number(t) : null;

}


// The file, or {wrong} (no id), {none} (the API has no such match) or {failed} (the call broke).
// `S`: the snapshot, `api`, `cache`: as caseFile has them
export async function matchFile({ S, api, cache }, idText) {

    const id = matchId(idText);
    if(!id)
        return { wrong: String(idText ?? "") };
    let meta;
    try {

        meta = await cache.live(`match-${id}`, () => api.get(`/v1/matches/${id}/metadata`));

    }
    catch(e) {

        return /404/.test(e.message) || e.status === 404 ? { none: id } : { failed: e.message };

    }
    const mi = meta?.match_info || meta || {};
    const known = (x) => S?.assets?.items?.[x.item_id];
    const pro = Object.fromEntries((S?.pro?.recent || []).flatMap((m) => m.teams.flat()).map((p) => [p.a, p]));
    const players = (mi.players || []).map((p) => {

        const last = at(p.stats) || {};
        const buys = (p.items || []).filter(known).sort((a, b) => (a.game_time_s || 0) - (b.game_time_s || 0))
            .map((x) => ({ id: x.item_id, t: x.game_time_s, sold: x.sold_time_s || null }));
        return {
            slot: p.player_slot, account: p.account_id || null, hero: p.hero_id, team: teamOf(p.team), level: p.level || null,
            lane: LANES[p.assigned_lane] ? p.assigned_lane : null, badge: p.player_rank_data?.initial_display_rank || 0,
            left: p.abandon_match_time_s || null, mvp: mvpOf(p),
            nw: p.net_worth || 0, k: p.kills || 0, d: p.deaths || 0, a: p.assists || 0,
            dmg: last.player_damage || 0, obj: last.boss_damage || 0, heal: last.player_healing || 0,
            lh: p.last_hits ?? last.creep_kills ?? 0, dn: p.denies ?? last.denies ?? 0,
            buys, final: buys.filter((x) => !x.sold),
            name: pro[p.account_id]?.name || null,
        };

    });
    if(!players.length)
        return { empty: id };

    // names: pros from the snapshot, everyone else from Steam (none when Steam doesn't answer)
    const ids = players.map((p) => p.account).filter(Boolean);
    const steam = await cache.live(`names-${id}`, () => api.get("/v1/players/steam", { account_ids: ids })).catch(() => []);
    const names = Object.fromEntries((steam || []).map((p) => [p.account_id, p.personaname]));
    for(const p of players)
        p.name = p.name || names[p.account] || null;

    const won = mi.winning_team == null ? null : teamOf(mi.winning_team);
    const dur = mi.duration_s || Math.max(...(mi.players || []).map((p) => at(p.stats)?.time_stamp_s || 0));
    const teams = [0, 1].map((t) => {

        const list = players.filter((p) => p.team === t).sort((a, b) => (a.slot || 0) - (b.slot || 0));
        return { players: list, kills: list.reduce((n, p) => n + p.k, 0), souls: list.reduce((n, p) => n + p.nw, 0) };

    });
    const avg = matchBadge(mi);

    // each player's score against typical players of the hero at the match's rank (street brawl: all ranks)
    const brawl = isBrawl(mi);
    const group = RANK_GROUPS.find((g) => g.key !== "all" && avg >= g.min && avg <= g.max);
    const metrics = await cache.live(`metrics-${brawl ? "brawl" : group?.key || "all"}`, () => api.get("/v1/analytics/player-stats/metrics", brawl
        ? { bucket: "hero", game_mode: "street_brawl", match_mode: "ranked,unranked" }
        : { bucket: "hero", game_mode: "normal", match_mode: "ranked,unranked", min_average_badge: group?.min, max_average_badge: group?.max })).catch(() => []);
    const dists = Array.isArray(metrics) && metrics.length ? distsByHero(metrics) : null;
    const scores = matchScores(mi.players || [], dists, dur);
    for(const p of players) {

        const s = scores[p.slot];
        p.score = s?.score ?? null;
        p.place = s?.place ?? null;

    }
    // the best of the lobby in each column is marked, as on today's scoreboard
    const best = {};
    for(const k of ["nw", "k", "a", "dmg", "obj", "heal", "lh"])
        best[k] = Math.max(...players.map((p) => p[k] || 0));
    best.d = Math.min(...players.map((p) => p.d));

    return {
        id, start: mi.start_time || null, ranked: mi.match_mode === 4 || mi.match_mode === "Ranked", brawl,
        won, dur, avg, teams, best, scored: players.some((p) => p.score != null),
        against: brawl ? "street brawl players" : group ? `${group.label} players` : "players of all ranks",
    };

}


// the address of a match's file; `from`: the reel shelf it was picked on, so Back returns there
export function matchAddress(id, from = {}) {

    const q = new URLSearchParams();
    if(from.feed === "top")
        q.set("feed", "top");
    if(from.hero)
        q.set("hero", from.hero);
    if(from.match)
        q.set("match", from.match);
    const text = q.toString();
    return `#/match/${id}` + (text ? "?" + text : "");

}
