// The numbers behind a player's file, from their detailed games: scores, heroes, lanes at 9:00, lobby
// places, deaths, swings and where the souls came from. Plain functions of loaded data, no DOM.

import { METRICS, scoreGame, isBrawl, avg, mean } from "./scores.js";

export const LANE_END = 540; // 9:00, when deadlock-api's own tracker reads lane results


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

            const scored = lobby.map((p) => ({ id: p.account_id, s: scoreGame({ ...p, game_mode: r.game_mode, duration_s: r.duration_s }, setOf(r), { aim: false }).score ?? 0 })).sort((a, b) => b.s - a.s);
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
