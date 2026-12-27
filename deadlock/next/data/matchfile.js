// One match's file, for the desk: the result (who won, kills, souls, length, the lobby's average
// rank), the scoreboard (each player's hero, name, lane, rank, score, souls, K/D/A, damage, healing,
// last hits and the items held at the end) and what each player bought in order. Rewritten from
// today's match page (matches.js), whose numbers it keeps. No DOM, so it runs in Node.

import { teamOf } from "../match/numbers.js";
import { analyseMatch } from "../match/analyse.js";
import { boardOf, CASES } from "../match/board.js";
import { econOf, timing } from "../match/souls.js";
import { lanesOf, LANE_BIG } from "../match/lanes.js";
import { matchBadge, mvpOf } from "../match/record.js";
import { distsByHero, isBrawl, matchScores } from "../../playerstats.js";
import { RANK_GROUPS, orderTimesKept, rivalsOf, ORDER_DAYS } from "../../core.js";
import { BALANCE_PATCH } from "../../guides.js";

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

    // the review: today's analysis of the match (null when fewer than two players have samples), the
    // souls lead over the game and the objectives that fell, as today's match page reads them
    const A = analyseMatch(mi, { brawl, badge: avg || null, itemCost: (item) => S?.assets?.items?.[item]?.cost ?? null, dists });

    // souls over the game and a minute (each leaver's line ends when they left), and the lanes at 9:00
    // (street brawl has none), as today's Souls tab and lanes card read them
    const itemCost = (item) => S?.assets?.items?.[item]?.cost ?? null;
    const E = econOf(mi, { itemCost, gone: Object.fromEntries((A?.left || []).map((x) => [x.slot, x.t])) });
    const lanes = brawl ? [] : lanesOf(mi, { itemCost });
    return {
        id, start: mi.start_time || null, ranked: mi.match_mode === 4 || mi.match_mode === "Ranked", brawl,
        won, dur, avg, teams, best, scored: players.some((p) => p.score != null),
        against: brawl ? "street brawl players" : group ? `${group.label} players` : "players of all ranks",
        A, graph: soulsLead(mi, dur), objs: objectivesOf(mi), E, lanes, group: brawl ? null : group || null,
        // the match laid out on the map table, second by second (null without paths)
        board: boardOf(mi, dur),
    };

}


// the team souls difference at every sample, and the objectives and Mid Bosses that fell, each on the
// row of the team that took it; null with fewer than three samples
function soulsLead(mi, dur) {

    const ps = mi.players || [];
    const times = [...new Set(ps.flatMap((p) => (p.stats || []).map((s) => s.time_stamp_s)))].sort((a, b) => a - b);
    if(times.length < 3)
        return null;
    const side = (t, s) => ps.filter((p) => teamOf(p.team) === t).reduce((n, p) => n + (at(p.stats, s)?.net_worth || 0), 0);
    return {
        end: dur || times[times.length - 1],
        lead: times.map((s) => [s, side(0, s) - side(1, s)]),
        ticks: [
            ...(mi.objectives || []).filter((o) => o.destroyed_time_s).map((o) => ({ t: o.destroyed_time_s, by: 1 - teamOf(o.team), k: "obj" })),
            ...(mi.mid_boss || []).filter((o) => o.destroyed_time_s).map((o) => ({ t: o.destroyed_time_s, by: claimer(o), k: "boss" })),
        ],
    };

}


const claimer = (o) => teamOf(o.team_claimed ?? o.team_killed);


// objectives each team lost, the Mid Bosses (who claimed each and when) and the first to fall
function objectivesOf(mi) {

    const obj = (mi.objectives || []).filter((o) => o.destroyed_time_s);
    const boss = (mi.mid_boss || []).filter((o) => o.destroyed_time_s).map((o) => ({ by: claimer(o), t: o.destroyed_time_s }));
    const first = obj.slice().sort((a, b) => a.destroyed_time_s - b.destroyed_time_s)[0];
    return {
        lost: [0, 1].map((t) => obj.filter((o) => teamOf(o.team) === t).length), boss,
        first: first ? { t: first.destroyed_time_s, by: 1 - teamOf(first.team) } : null, any: obj.length + boss.length > 0,
    };

}


// the sheets of a match's file, and the ones this match has the data for
export const MATCH_SHEETS = [{ k: "match", label: "Scoreboard" }, { k: "decided", label: "What decided it" }, { k: "mistakes", label: "Mistakes" }, { k: "fights", label: "Fights" },
    { k: "souls", label: "Souls" }, { k: "time", label: "Time" }, { k: "deaths", label: "Deaths" }, { k: "board", label: "Board" }];
const HAS = {
    match: () => true,
    decided: (F) => !!F.A,
    mistakes: (F) => !!F.A,
    fights: (F) => !!F.A?.fights?.some((f) => f.list.length >= 2),
    souls: (F) => !!F.E,
    time: (F) => !!F.A?.time,
    deaths: (F) => !!(F.A && (F.A.killed || F.A.held || F.A.map)),
    board: (F) => !!F.board,
};
export const sheetsOf = (F) => MATCH_SHEETS.filter((s) => HAS[s.k](F));


// The usual buy times the Souls sheet holds buys against: only players of the match's rank who bought
// in the same order (today's sameOrder in matches.js), never the API's mixed average. Fills the lanes'
// first tier 3 items, and with `pick` the picked player's items at 3,200 and up with the share who bought
// later. A lookup that fails or finds too few games leaves the times out.
export async function buyTimes({ S, api, cache }, F, pick = null) {

    if(!F.group || !api)
        return;
    const since = Math.max(Math.floor(Date.now() / 1000) - ORDER_DAYS * 86400, Math.floor(Date.parse(BALANCE_PATCH) / 1000) || 0);
    const order = (hero, buys, shares) => {

        if(!hero || !buys.length)
            return Promise.resolve([]);
        const key = `order-${F.group.key}-${hero}-${buys.map((x) => x.id + (shares ? "@" + Math.round(x.t) : "")).join(".")}`;
        return cache.live(key, () => orderTimesKept(api, { hero, buys, rivals: rivalsOf(S?.general, hero, F.group), group: F.group, since, limit: 3, shares })).catch(() => []);

    };
    const jobs = (F.lanes || []).flatMap((x) => x.heroes).filter((H) => H.big && !H.big.asked).map(async (H) => {

        H.big.asked = true;
        const [o] = await order(H.hero_id, [H.big]);
        Object.assign(H.big, timing(H.big.t, o?.usual));

    });
    const P = pick ? F.E?.players.find((x) => Number(x.account_id) === pick) : null;
    if(P && !P.asked) {

        P.asked = true;
        const big = P.items.filter((x) => (x.cost || 0) >= LANE_BIG);
        jobs.push(order(P.hero_id, big, true).then((o) => big.forEach((x, i) => Object.assign(x, timing(x.t, o[i]?.usual, o[i]?.share)))));

    }
    await Promise.all(jobs);
    return jobs.length > 0;

}


// the sheet the Board goes back to: the one it was opened from, or where its finding is
export const backSheet = (q) => q.f || (q.c ? CASES[q.c][1] : null) || "match";


// `#/match/<id>?tab=&p=` -> the sheet open and the player picked (an account id), and the shelf it came from
export function matchState(query = "") {

    const q = new URLSearchParams(query), tab = q.get("tab"), p = Number(q.get("p"));
    // tu: the Time sheet's stretch ("late", or from 10:00); dm: the stretch of the death map
    return { tab: MATCH_SHEETS.some((s) => s.k === tab) ? tab : "match", p: p > 0 ? p : null, feed: q.get("feed"), hero: q.get("hero"), match: q.get("match"),
        tu: q.get("tu") === "late" ? "late" : null, dm: ["lane", "mid", "late"].includes(q.get("dm")) ? q.get("dm") : null,
        // on the Board: the second, the heroes marked (slots), the finding it came from and the sheet to go back to
        t: Math.max(0, Math.round(Number(q.get("t")) || 0)), m: (q.get("m") || "").split(".").map(Number).filter((n) => Number.isInteger(n) && n > 0),
        c: CASES[q.get("c")] ? q.get("c") : null, f: MATCH_SHEETS.some((s) => s.k === q.get("f") && s.k !== "board") ? q.get("f") : null };

}


// the address of a match's file; `from`: the reel shelf it was picked on, so Back returns there
// `tab`, `p`: the sheet and the player picked
export function matchAddress(id, from = {}, { tab = "match", p = null, tu = null, dm = null, t = null, m = [], c = null, f = null } = {}) {

    const q = new URLSearchParams();
    if(tab !== "match")
        q.set("tab", tab);
    if(p)
        q.set("p", p);
    if(tab === "time" && tu === "late")
        q.set("tu", "late");
    if(tab === "deaths" && dm && dm !== "all")
        q.set("dm", dm);
    if(tab === "board") {

        if(t)
            q.set("t", Math.round(t));
        if(m?.length)
            q.set("m", [...new Set(m)].join("."));
        if(c)
            q.set("c", c);
        if(f && f !== "match")
            q.set("f", f);

    }
    if(from.feed === "top")
        q.set("feed", "top");
    if(from.hero)
        q.set("hero", from.hero);
    if(from.match)
        q.set("match", from.match);
    const text = q.toString();
    return `#/match/${id}` + (text ? "?" + text : "");

}
