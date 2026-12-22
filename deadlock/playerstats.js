// The numbers behind a player's page: per-game scores against typical players of the same hero,
// percentiles, lobby places, lanes, deaths and souls. Plain functions of the loaded data, no DOM,
// so the smoke test can call them directly.
import { spikeTimes } from "./core.js";

export const LANE_END = 540; // 9:00, when deadlock-api's own tracker reads lane results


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

const LEVELS = [1, 5, 10, 25, 50, 75, 90, 95, 99];


// Where a value sits among single games of typical players (0 to 100), read off the nine
// percentiles the API gives, straight lines between them.
export function percentile(v, dist) {

    if(v == null || !isFinite(v) || !dist)
        return null;
    const qs = LEVELS.map((l) => dist["percentile" + l]);
    if(qs.some((q) => q == null || !isFinite(q)))
        return null;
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


// GraphQL names the mode ("StreetBrawl"); match-history numbers it (4).
export const isBrawl = (m) => m.game_mode === "StreetBrawl" || m.game_mode === 4;


// The API answers bucket=hero with a list of {bucket: hero_id, <metric>: {...}}.
export function distsByHero(rows) {

    const out = {};
    for(const r of rows || [])
        if(r.bucket != null)
            out[r.bucket] = r;
    return out;

}


export const verdict = (s) => (s == null ? "–" : s >= 75 ? "Dominant" : s >= 62 ? "Strong" : s >= 54 ? "Solid" : s >= 46 ? "Average" : s >= 38 ? "Below average" : "Struggling");
export const avg = (a) => (a.length ? a.reduce((n, x) => n + x, 0) / a.length : null);
const mean = (rows, f) => avg(rows.map(f).filter((x) => x != null && isFinite(x)));


// The latest stats sample at or before t.
export function at(stats, t) {

    let best = null;
    for(const s of stats || [])
        if(s.time_stamp_s <= t && (!best || s.time_stamp_s > best.time_stamp_s))
            best = s;
    return best;

}


// The player's lane at 9:00 from everyone in it: souls lead of their side, their own numbers
// and the lane opponents' average.
export function laneState(lobby, me) {

    const lane = lobby.filter((p) => p.assigned_lane === me.assigned_lane);
    const mine = lane.find((p) => p.account_id === me.account_id);
    const own = mine && at(mine.stats, LANE_END);
    if(!own || !me.assigned_lane)
        return null;
    let lead = 0;
    const foes = [];
    for(const p of lane) {

        const s = at(p.stats, LANE_END);
        if(!s)
            return null;
        if(p.team === mine.team)
            lead += s.net_worth;
        else {

            lead -= s.net_worth;
            foes.push({ hero_id: p.hero_id, s });

        }

    }
    if(!foes.length)
        return null;
    const foe = (k) => avg(foes.map((f) => f.s[k] || 0));
    return { lead, own, vs: foes.map((f) => f.hero_id), foe: { lh: foe("creep_kills"), k: foe("kills"), d: foe("deaths"), a: foe("assists") } };

}


// Team souls lead over the match, from all twelve players' timelines: the biggest lead each side
// held, to spot thrown and turned games.
export function swing(lobby, team) {

    const times = [...new Set(lobby.flatMap((p) => (p.stats || []).map((s) => s.time_stamp_s)))].sort((a, b) => a - b);
    let best = 0, worst = 0;
    for(const t of times) {

        let d = 0;
        for(const p of lobby)
            d += (p.team === team ? 1 : -1) * (at(p.stats, t)?.net_worth || 0);
        best = Math.max(best, d);
        worst = Math.min(worst, d);

    }
    return { best, worst };

}


// Deaths of one game as [{t, killer}] whichever way the API laid them out: a list of objects,
// a list of tuples in the stored column order (game time, time to kill, killer slot, ...), or
// one object of parallel lists.
export function deathsOf(r) {

    const d = r.death_details;
    if(!d)
        return [];
    const slots = Array.isArray(r.slot_hero_ids) ? r.slot_hero_ids : [];
    const hero = (slot) => slots[slot] || null;
    if(Array.isArray(d))
        return d.map((x) => (Array.isArray(x) ? { t: x[0], killer: hero(x[2]) } : { t: x.game_time_s, killer: hero(x.killer_player_slot) }));
    const ts = d.game_time_s || [];
    return ts.map((t, i) => ({ t, killer: hero(d.killer_player_slot?.[i]) }));

}


// Where the souls came from, per game: the categories of the economy view.
export function soulSources(r) {

    const g = (k) => r["max_gold_" + k] || 0;
    const parts = [
        ["Lane troopers", g("lane_creep")],
        ["Jungle", g("neutral_creep")],
        ["Secured orbs", g("lane_creep_orbs") + g("neutral_creep_orbs") + g("player_orbs")],
        ["Kills", g("player")],
        ["Assists", g("assists")],
        ["Objectives", g("boss") + g("boss_orb")],
        ["Crates and urn", g("treasure")],
        ["Denies", g("denied")],
    ];
    const known = parts.reduce((n, [, v]) => n + v, 0);
    parts.push(["Other", Math.max(0, (r.net_worth || 0) + g("death_loss") - known)]);
    return parts;

}


// Everything the tabs draw, from the filtered detail rows. `lobbies` holds the twelve players of
// the matches that were loaded with their lobby, keyed by match id. Street brawl games are held
// against `brawl`, the typical street brawl players, and the rest against `dists`.
export function analyse(rows, { dists, brawl, lobbies = {}, accountId }) {

    const setOf = (r) => (isBrawl(r) ? brawl : dists);
    const games = rows.map((r) => {

        const s = scoreGame(r, setOf(r));
        const lobby = lobbies[r.match_id];
        let place = null, lane = null, sw = null;
        if(lobby?.length >= 10) {

            const scored = lobby.map((p) => ({ id: p.account_id, s: scoreGame({ ...p, game_mode: r.game_mode }, setOf(r), { aim: false }).score ?? 0 })).sort((a, b) => b.s - a.s);
            place = scored.findIndex((x) => x.id === accountId) + 1 || null;
            lane = laneState(lobby, r);
            sw = swing(lobby, r.team);

        }
        return { r, score: s.score, parts: s.parts, place, lane, swing: sw, deaths: deathsOf(r) };

    });
    const scored = games.filter((g) => g.score != null);
    const wins = games.filter((g) => g.r.won), losses = games.filter((g) => !g.r.won);

    // per stat: the average percentile and value, and in wins and in losses
    const profile = METRICS.map((M) => {

        const of = (list, key) => mean(list, (g) => g.parts[M.k]?.[key]);
        return { ...M, p: of(games, "p"), value: of(games, "value"), pWin: of(wins, "p"), pLoss: of(losses, "p"), vWin: of(wins, "value"), vLoss: of(losses, "value"), typical: mean(games, (g) => setOf(g.r)?.[g.r.hero_id]?.[M.metric]?.percentile50) };

    }).filter((x) => x.p != null);

    // per hero
    const heroes = {};
    for(const g of games)
        (heroes[g.r.hero_id] ||= []).push(g);
    const heroRows = Object.entries(heroes).map(([h, list]) => {

        const prof = METRICS.map((M) => ({ k: M.k, label: M.label, p: mean(list, (g) => g.parts[M.k]?.p) })).filter((x) => x.p != null).sort((a, b) => b.p - a.p);
        return {
            hero_id: Number(h), games: list.length, wins: list.filter((g) => g.r.won).length,
            score: mean(list, (g) => g.score), place: mean(list, (g) => g.place),
            best: prof[0] || null, worst: prof.length > 1 ? prof[prof.length - 1] : null, recent: list.slice(0, 10).map((g) => [g.score, g.r.won]),
        };

    }).sort((a, b) => b.games - a.games);

    // lobby places 1..12
    const places = Array.from({ length: 12 }, () => 0);
    for(const g of games)
        if(g.place)
            places[g.place - 1]++;

    const len = (lo, hi) => games.filter((g) => g.r.duration_s >= lo && g.r.duration_s < hi);
    const lengths = [["Short", "under 25 min", len(0, 1500)], ["Normal", "25 to 35 min", len(1500, 2100)], ["Long", "35 min and over", len(2100, 1e9)]]
        .map(([label, sub, list]) => ({ label, sub, games: list.length, score: mean(list, (g) => g.score), wr: list.length ? list.filter((g) => g.r.won).length / list.length : null }));

    const main = games.length && games.every((g) => isBrawl(g.r)) ? brawl : dists;
    const last10 = mean(scored.slice(0, 10), (g) => g.score), before = mean(scored.slice(10), (g) => g.score);
    return {
        games, scored, profile, heroes: heroRows, places, lengths,
        score: mean(scored, (g) => g.score),
        change: last10 != null && before != null ? last10 - before : null,
        scoreWin: mean(wins, (g) => g.score), scoreLoss: mean(losses, (g) => g.score),
        mvp: games.filter((g) => g.r.mvp_rank === 1).length,
        place: mean(games, (g) => g.place),
        // the typical player's single-game median of a metric on a hero
        typical: (hero, metric) => main?.[hero]?.[metric]?.percentile50 ?? null,
    };

}


// The laning tab's numbers from the games whose lobby was loaded.
export function lanes(A) {

    const ls = A.games.filter((g) => g.lane);
    const won = ls.filter((g) => g.lane.lead >= 500), lost = ls.filter((g) => g.lane.lead <= -500);
    const winIf = (list) => (list.length ? list.filter((g) => g.r.won).length / list.length : null);
    // a lane score: 50 is an even lane, a 2.5k lead at 9:00 is about 70
    const scoreOf = (list) => (list.length ? 50 + 50 * Math.tanh(avg(list.map((g) => g.lane.lead)) / 3500) : null);
    const per = Object.entries({ 1: "Yellow", 4: "Blue", 6: "Green" }).map(([id, name]) => {

        const list = ls.filter((g) => g.r.assigned_lane === Number(id));
        const heroes = {};
        for(const g of list)
            heroes[g.r.hero_id] = (heroes[g.r.hero_id] || 0) + 1;
        return { id: Number(id), name, games: list.length, wr: winIf(list), lead: avg(list.map((g) => g.lane.lead)), score: scoreOf(list), won: list.filter((g) => g.lane.lead >= 500).length, lost: list.filter((g) => g.lane.lead <= -500).length, heroes: Object.entries(heroes).sort((a, b) => b[1] - a[1]).slice(0, 4) };

    });
    const foes = {};
    for(const g of ls)
        for(const h of g.lane.vs) {

            const f = (foes[h] ||= { hero_id: h, games: 0, lead: 0 });
            f.games++;
            f.lead += g.lane.lead;

        }
    return {
        games: ls.length, won: won.length, lost: lost.length, even: ls.length - won.length - lost.length,
        lead: avg(ls.map((g) => g.lane.lead)), score: scoreOf(ls),
        winIfWon: winIf(won), winIfLost: winIf(lost),
        lh: avg(ls.map((g) => g.lane.own.creep_kills || 0)), foeLh: avg(ls.map((g) => g.lane.foe.lh)),
        ka: avg(ls.map((g) => (g.lane.own.kills || 0) + (g.lane.own.assists || 0))), foeKa: avg(ls.map((g) => g.lane.foe.k + g.lane.foe.a)),
        deaths: avg(ls.map((g) => g.lane.own.deaths || 0)), foeDeaths: avg(ls.map((g) => g.lane.foe.d)),
        per, foes: Object.values(foes).filter((f) => f.games >= 2).map((f) => ({ ...f, lead: f.lead / f.games })).sort((a, b) => a.lead - b.lead),
    };

}


// The analysis tab: deaths, swings and the stat that separates wins from losses.
export function deathsAndSwings(A) {

    const g = A.games;
    const wins = g.filter((x) => x.r.won), losses = g.filter((x) => !x.r.won);
    const per = (list, f) => mean(list, f);
    // the stat whose wins-to-losses gap is biggest against typical players' spread
    const levers = A.profile.map((M) => ({ ...M, gap: (M.pWin ?? 0) - (M.pLoss ?? 0) })).sort((a, b) => b.gap - a.gap);
    const killers = {};
    const minutes = [0, 0, 0, 0];
    let deathCount = 0;
    for(const x of g)
        for(const d of x.deaths) {

            deathCount++;
            if(d.killer) {

                const k = (killers[d.killer] ||= { hero_id: d.killer, kills: 0, games: new Set() });
                k.kills++;
                k.games.add(x.r.match_id);

            }
            minutes[Math.min(3, Math.floor((d.t || 0) / 600))]++;

        }
    const swings = g.filter((x) => x.swing);
    const nw = per(g, (x) => x.r.net_worth), lost = per(g, (x) => x.r.max_gold_death_loss);
    return {
        lever: levers[0] || null,
        deaths: per(g, (x) => x.r.deaths), deathsWin: per(wins, (x) => x.r.deaths), deathsLoss: per(losses, (x) => x.r.deaths),
        typicalDeaths: per(g, (x) => A.typical?.(x.r.hero_id, "deaths")),
        thrown: swings.filter((x) => !x.r.won && x.swing.best >= 10000).length,
        turned: swings.filter((x) => x.r.won && x.swing.worst <= -10000).length,
        swingGames: swings.length,
        soulsLost: lost, soulsLostShare: nw && lost != null ? lost / (nw + lost) : null,
        nightmare: Object.values(killers).map((k) => ({ ...k, games: k.games.size })).sort((a, b) => b.kills - a.kills)[0] || null,
        minutes, deathCount,
    };

}


// The economy tab: where the souls came from and where they went.
export function economy(A) {

    const g = A.games;
    const n = g.length || 1;
    const sums = {};
    for(const x of g)
        for(const [k, v] of soulSources(x.r))
            sums[k] = (sums[k] || 0) + v;
    const total = Object.values(sums).reduce((a, b) => a + b, 0);
    const mins = g.reduce((a, x) => a + (x.r.duration_s || 0) / 60, 0) || 1;
    const farm = (sums["Lane troopers"] || 0) + (sums["Jungle"] || 0) + (sums["Secured orbs"] || 0);
    const lost = g.reduce((a, x) => a + (x.r.max_gold_death_loss || 0), 0);
    return {
        perGame: total / n, perMin: total / mins, farmMin: farm / mins, lostMin: lost / mins, lostPerGame: lost / n,
        kept: total ? 1 - lost / total : null,
        // biggest first, "Other" always last
        sources: Object.entries(sums).map(([k, v]) => ({ k, perGame: v / n, share: total ? v / total : 0 })).filter((x) => x.perGame > 0)
            .sort((a, b) => (a.k === "Other") - (b.k === "Other") || b.perGame - a.perGame),
    };

}


// ------------------------------------------------------------ builds

export const BUILD_MIN_SHARE = 0.25; // an item is part of the player's build when a quarter of their games on the hero buy it
export const BUILD_EVEN_S = 60; // buy times within a minute of the baseline count as on time (sell times are missing, see spikeTimes)
const midOf = (a) => {

    if(!a.length)
        return null;
    const s = a.slice().sort((x, y) => x - y), m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;

};


export const BUILD_CORE_SHARE = 0.5; // a big item is part of the player's build order when half their games on the hero buy it


// The player's usual order of big items on a hero, for the same-order buy times (core.js orderTimes):
// items of bigCost souls and up from heroBuild's list that half the games or more buy, in median buy
// order, each with that median time (buys: [{ id, t }], at most max). A pickup in fewer games is left
// out, so it doesn't narrow the players the items after it are held against. group: the rank group
// (from groups, by each game's average badge) that most of the games were in, or null with no badge.
export function buildOrder(B, rows, { assets, groups, bigCost, max = Infinity }) {

    const buys = B.items.filter((i) => i.share >= BUILD_CORE_SHARE && (assets.items[i.item_id]?.cost || 0) >= bigCost)
        .slice(0, max).map((i) => ({ id: i.item_id, t: i.time }));
    const count = {};
    for(const r of rows) {

        const g = r.average_badge ? groups.find((x) => x.key !== "all" && r.average_badge >= x.min && r.average_badge <= x.max) : null;
        if(g)
            count[g.key] = (count[g.key] || 0) + 1;

    }
    const top = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
    return { buys, group: top ? groups.find((x) => x.key === top[0]) : null };

}


// What a player buys on one hero, from their detail rows on it (upgrades with buy times):
//   items   bought in a quarter of the games or more, in the order they usually come: share of
//           games, their median buy time, and the typical time at each game's own rank (timeAt
//           per game, so a mix of ranks is judged fairly), with the typical share of games (share)
//   spikes  median time to 4.8k souls in each shop category, as the pro builds count it
//   missing items most pros on the hero buy (proPath) that the player buys in under a fifth of games
// assets is the snapshot's assets; only shop items in it count (ability points are not items).
export function heroBuild(rows, { assets, timeAt = () => null, share = () => null, proPath = [] } = {}) {

    const n = rows.length;
    const per = {};
    const reach = { weapon: [], vitality: [], spirit: [] };
    for(const r of rows) {

        const first = new Map();
        for(const u of r.upgrades || []) {

            const it = assets.items[u.item_id];
            if(!it || !(it.cost > 0) || u.game_time_s == null)
                continue;
            if(!first.has(u.item_id) || u.game_time_s < first.get(u.item_id))
                first.set(u.item_id, u.game_time_s);

        }
        for(const [id, t] of first) {

            const s = (per[id] ||= { item_id: id, games: 0, times: [], typical: [] });
            s.games++;
            s.times.push(t);
            const ty = timeAt(id, r.average_badge);
            if(ty)
                s.typical.push(ty);

        }
        const sp = spikeTimes([...first].map(([id, t]) => [id, t]), assets);
        for(const k of Object.keys(reach))
            if(sp[k] != null)
                reach[k].push(sp[k]);

    }
    const items = Object.values(per)
        .filter((s) => s.games >= 2 && s.games / n >= BUILD_MIN_SHARE)
        .map((s) => {

            const time = midOf(s.times);
            // the baseline only when it is known for most of the games that bought the item
            const typical = s.typical.length >= s.games / 2 ? midOf(s.typical) : null;
            return { item_id: s.item_id, games: s.games, share: s.games / n, typicalShare: share(s.item_id), time, typical, diff: typical != null ? time - typical : null };

        })
        .sort((a, b) => a.time - b.time);
    const mine = (id) => (per[id]?.games || 0) / (n || 1);
    return {
        games: n, wins: rows.filter((r) => r.won).length, items,
        // the same 30% rule as the pro builds: a category most games never reach has no spike
        spikes: Object.fromEntries(Object.entries(reach).map(([k, ts]) => [k, ts.length >= n * 0.3 ? midOf(ts) : null])),
        missing: n >= 5 ? proPath.filter((p) => mine(p.item_id) < 0.2).slice(0, 4) : [],
    };

}
