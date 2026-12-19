// Player search (#/players) and one player's page (#/player/<account id>). Everything here is
// fetched live from deadlock-api.com in the browser; the hourly snapshot gives names and the
// average player's numbers to compare with.
import { RANK_GROUPS, literal } from "./core.js";
import { esc, pct, num, mmss, day, href, img, rankImg, rankName, tone, tabs, sortTable, card, empty, stat, LANES } from "./ui.js";


const STEAM64 = 76561197960265728n;
const LANE_END = 540; // 9:00, when deadlock-api's own tracker reads lane results
const DETAIL_LIMIT = 100;
const MODE_TABS = [{ k: "ranked", label: "Ranked" }, { k: "all", label: "Ranked + unranked" }];
const PERIOD_TABS = [{ k: "30", label: "30 days" }, { k: "90", label: "90 days" }, { k: "0", label: "All time" }];
const sgn = (x) => (x == null || !isFinite(x) ? "–" : (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(0) + "%");


// A Steam name, a SteamID3 / account id, a SteamID64 or a profile link -> account id or null.
export function parseId(q) {

    const s = String(q).trim();
    const m = s.match(/steamcommunity\.com\/profiles\/(\d{17})/) || s.match(/^(\d{17})$/);
    if(m)
        return Number(BigInt(m[1]) - STEAM64);
    const s3 = s.match(/^\[?U:1:(\d+)\]?$/i) || s.match(/^(\d{1,10})$/);
    return s3 ? Number(s3[1]) : null;

}


// ------------------------------------------------------------ search

export async function playersView(ctx, q) {

    const { S, L } = ctx;
    const text = (q.q || "").trim();
    const id = text ? parseId(text) : null;
    if(id != null)
        return { redirect: href("player/" + id) };
    // a hero's name goes to its page
    const hero = text && Object.keys(S.assets.heroes).map(Number).find((h) => L.H(h).name.toLowerCase() === text.toLowerCase());
    if(hero)
        return { redirect: href("hero/" + L.H(hero).slug) };

    let results = "";
    if(text) {

        const list = await ctx.live(`search-${text}`, () => ctx.api.get("/v1/players/steam-search", { search_query: text, limit: 12 })).catch(() => []);
        results = list.length
            ? `<p class="dl-dim">${list.length} players match “${esc(text)}”.</p><div class="results">${list.map((p) => `<a class="result" href="${href("player/" + p.account_id)}">${img(p.avatarmedium || p.avatar)}<span><b>${esc(p.personaname)}</b><small>${p.last_team_avg_badge ? esc(rankName(p.last_team_avg_badge)) + " lobbies · " : ""}ID ${p.account_id}</small></span></a>`).join("")}</div>`
            : empty(`No players found for “${text}”. Players need a few recent matches to be listed; a Steam ID or profile link always works.`);

    }
    const pros = S.pro.players.filter((p) => p.name).slice(0, 12);
    return `<header class="dl-hero"><p class="kicker">Deadlock · player lookup</p><h1>Players <span>lanes, heroes and every match</span></h1>` +
        `<p class="lede">Search a Steam name, or paste a Steam profile link or ID.</p>` +
        `<form class="dl-search big" data-search="players"><input name="q" value="${esc(text)}" placeholder="Steam name, profile link or ID" autocomplete="off"><button>Search</button></form></header>` +
        results +
        (pros.length ? card("Pros this week", `<div class="results">${pros.map((p) => `<a class="result" href="${href("player/" + p.account_id)}"><span class="hs">${p.heroes.map(([h]) => img(L.H(h).icon, "")).join("")}</span><span><b>${esc(p.name)}</b><small>${num(p.games)} games · ${pct(p.wins / p.games, 0)} won</small></span></a>`).join("")}</div>`) : "");

}


// ------------------------------------------------------------ loading

// The player's last 100 matches with their full stats, plus how their lane stood at 9:00
// (the same two queries deadlock-api's own tracker makes).
async function loadDetail(api, id, modes, since) {

    const where = {
        account_id: { eq: id },
        game_mode: { eq: "Normal" },
        match_mode: { in: modes.map((m) => (m === "ranked" ? "Ranked" : "Unranked")) },
        ...(since ? { start_time: { gte: since } } : {}),
    };
    const d = await api.gql(`{
        match_players(where: ${literal(where)}, order_by: START_TIME, order_direction: DESC, limit: ${DETAIL_LIMIT}) {
            match_id hero_id duration_s assigned_lane won kills deaths assists net_worth last_hits denies mvp_rank
            max_player_damage max_player_damage_taken max_boss_damage max_player_healing
            max_shots_hit max_shots_missed max_hero_bullets_hit max_hero_bullets_hit_crit
            max_gold_neutral_creep max_gold_death_loss
        }
    }`);
    const rows = d.match_players || [];
    const byLane = {};
    for(const r of rows)
        if(r.assigned_lane && r.duration_s >= LANE_END)
            (byLane[r.assigned_lane] ||= []).push(r.match_id);
    const laners = {};
    await Promise.all(Object.entries(byLane).map(async ([lane, ids]) => {

        const q = await api.gql(`{
            match_players(where: {match_id: {in: ${literal(ids)}}, assigned_lane: {eq: ${Number(lane)}}}, limit: ${ids.length * 6}) {
                match_id account_id team hero_id
                stats { time_stamp_s net_worth kills deaths assists creep_kills denies }
            }
        }`);
        for(const p of q.match_players || [])
            (laners[p.match_id] ||= []).push(p);

    }));
    for(const r of rows)
        r.lane = laneState(laners[r.match_id] || [], id);
    return rows;

}


// The latest stats sample at or before t.
function at(stats, t) {

    let best = null;
    for(const s of stats || [])
        if(s.time_stamp_s <= t && (!best || s.time_stamp_s > best.time_stamp_s))
            best = s;
    return best;

}


// Souls lead of the player's side of the lane at 9:00, and their own numbers then.
function laneState(players, id) {

    const me = players.find((p) => p.account_id === id);
    const own = me && at(me.stats, LANE_END);
    if(!own)
        return null;
    let lead = 0, allies = 0, foes = 0;
    const vs = [];
    for(const p of players) {

        const s = at(p.stats, LANE_END);
        if(!s)
            return null;
        if(p.team === me.team) {

            lead += s.net_worth;
            allies++;

        }
        else {

            lead -= s.net_worth;
            foes++;
            vs.push(p.hero_id);

        }

    }
    return allies && foes ? { lead, own, vs } : null;

}


async function loadPlayer(ctx, id, mode, period) {

    const { api } = ctx;
    const base = await ctx.live(`player-${id}`, async () => {

        const [profile, rank, history] = await Promise.all([
            api.get("/v1/players/steam", { account_ids: id }).then((r) => r[0] || null).catch(() => null),
            api.get(`/v1/players/${id}/rank`).catch(() => null),
            api.get(`/v1/players/${id}/match-history`).catch(() => []),
        ]);
        return { profile, rank, history: history || [] };

    });
    const since = period ? Math.floor(Date.now() / 1000) - period * 86400 : null;
    const modes = mode === "ranked" ? ["ranked"] : ["ranked", "unranked"];
    const range = await ctx.live(`player-${id}-${mode}-${period}`, async () => {

        const [heroStats, detail, mates, enemies] = await Promise.all([
            api.get("/v1/players/hero-stats", { account_ids: id, match_mode: modes, min_unix_timestamp: since }).catch(() => []),
            loadDetail(api, id, modes, since).catch(() => []),
            api.get(`/v1/players/${id}/mate-stats`, { match_mode: modes, min_unix_timestamp: since, min_matches_played: 2 }).catch(() => []),
            api.get(`/v1/players/${id}/enemy-stats`, { match_mode: modes, min_unix_timestamp: since, min_matches_played: 2 }).catch(() => []),
        ]);
        const top = (list) => (list || []).slice().sort((a, b) => b.matches_played - a.matches_played).slice(0, 10);
        const m = top(mates), e = top(enemies);
        const ids = [...new Set([...m.map((x) => x.mate_id), ...e.map((x) => x.enemy_id)])];
        const profiles = ids.length ? await api.get("/v1/players/steam", { account_ids: ids }).catch(() => []) : [];
        return { heroStats: heroStats || [], detail, mates: m, enemies: e, names: Object.fromEntries(profiles.map((p) => [p.account_id, p])) };

    });
    return { ...base, ...range, since, mode };

}


// ------------------------------------------------------------ drawing

// Penalised players lose even when their team won (player_match_outcome 2-4); 0 means unknown.
const won = (m) => (m.player_match_outcome === 1 ? true : m.player_match_outcome >= 2 && m.player_match_outcome <= 4 ? false : m.match_result === m.player_team);
const sum = (rows, k) => rows.reduce((n, r) => n + (r[k] || 0), 0);


export async function playerView(ctx, idText, q) {

    const { S, L } = ctx;
    const id = Number(idText);
    if(!id)
        return { redirect: href("players", { q: idText }) };
    const mode = q.mode === "all" ? "all" : "ranked";
    const period = q.period != null ? Number(q.period) : 30;
    const P = await loadPlayer(ctx, id, mode, period);
    const heroPick = q.hero ? Number(q.hero) : null;
    const link = (extra) => href("player/" + id, { mode: mode === "ranked" ? null : mode, period: period === 30 ? null : period, hero: q.hero, hs: q.hs, hd: q.hd, ms: q.ms, md: q.md, ...extra });

    // the average player's numbers per hero, in the player's rank range (from the snapshot)
    const badge = P.rank?.badge || 0;
    const group = RANK_GROUPS.find((g) => g.key !== "all" && badge >= g.min && badge <= g.max)?.key || "all";
    const avgFor = (hero) => S.general.groups[group]?.heroes.find((h) => h.hero_id === hero)?.avg || null;

    const ms = P.history.filter((m) => m.game_mode === 1 && (mode === "ranked" ? [4] : [1, 4]).includes(m.match_mode) && (!P.since || m.start_time >= P.since));
    const p = P.profile;
    const last = P.history[0];
    const head = `<header class="dl-playerhead">${img(p?.avatarfull || p?.avatarmedium, "", "avatar")}<div>` +
        `<p class="kicker">Player · ID ${id}${last ? ` · last match ${esc(day(last.start_time))}` : ""}</p><h1>${esc(p?.personaname || "Account " + id)}</h1>` +
        `<p class="dl-dim">${rankImg(badge)} ${esc(rankName(badge))}${p?.profileurl && /^https:\/\//.test(p.profileurl) ? ` · <a href="${esc(p.profileurl)}">Steam profile</a>` : ""}</p></div></header>`;
    const bar = `<div class="dl-bar">${tabs(MODE_TABS, mode, (k) => link({ mode: k === "ranked" ? null : k }))}${tabs(PERIOD_TABS, String(period), (k) => link({ period: k === "30" ? null : k }), "small")}</div>`;
    if(!P.history.length && !P.heroStats.length)
        return head + bar + empty("No matches found for this account. Private match history or a new account looks like this.");

    const wins = ms.filter(won).length;
    let streak = 0;
    for(const m of ms) {

        if(won(m) !== won(ms[0]))
            break;
        streak++;

    }
    const mins = sum(ms, "match_duration_s") / 60;
    const top = P.heroStats.slice().sort((x, y) => y.matches_played - x.matches_played)[0];
    const kpis = `<div class="dl-strip">` +
        stat(num(ms.length), "Matches") +
        stat(`<span class="${tone(ms.length ? wins / ms.length : null)}">${pct(ms.length ? wins / ms.length : null)}</span>`, "Win rate") +
        stat(ms.length ? ((sum(ms, "player_kills") + sum(ms, "player_assists")) / Math.max(1, sum(ms, "player_deaths"))).toFixed(2) : "–", "KDA") +
        stat(mins ? num(sum(ms, "net_worth") / mins) : "–", "Souls / min") +
        stat(top ? esc(L.H(top.hero_id).name) : "–", "Most played") +
        stat(ms.length ? `${streak} ${won(ms[0]) ? "W" : "L"}` : "–", "Streak") +
        `</div>`;

    return head + bar + kpis +
        `<div class="dl-cols"><div class="main">${heroesCard(ctx, P, avgFor, heroPick, q, link)}${matchesCard(ctx, P, ms, heroPick, q, link)}</div>` +
        `<aside>${laneCard(P)}${perfCard(P, avgFor)}${peopleCard(P)}</aside></div>`;

}


function heroesCard(ctx, P, avgFor, heroPick, q, link) {

    const { L } = ctx;
    const rows = P.heroStats.map((h) => {

        const games = h.matches_played || 0;
        const mins = (h.time_played || 0) / 60 / Math.max(1, games);
        const avg = avgFor(h.hero_id);
        return {
            hero: h.hero_id, name: L.H(h.hero_id).name, games, wr: games ? h.wins / games : null,
            kda: (h.kills + h.assists) / Math.max(1, h.deaths), spm: h.networth_per_min, dpm: h.damage_per_min,
            acc: h.accuracy, crit: h.crit_shot_rate,
            vsSouls: avg?.nw ? (h.networth_per_min * mins) / avg.nw - 1 : null,
            vsDmg: avg?.dmg ? (h.damage_per_min * mins) / avg.dmg - 1 : null,
        };

    });
    if(!rows.length)
        return card("Heroes", empty("No matches in this range."));
    const cols = [
        { k: "name", label: "Hero", get: (r) => r.name, fmt: (r) => `<a class="hero${r.hero === heroPick ? " on" : ""}" href="${link({ hero: r.hero === heroPick ? null : r.hero })}" title="Show only these matches">${img(L.H(r.hero).icon, "")}<span>${esc(r.name)}</span></a>` },
        { k: "games", label: "Games", n: 1, get: (r) => r.games, fmt: (r) => num(r.games) },
        { k: "wr", label: "Win", n: 1, get: (r) => r.wr, fmt: (r) => `<span class="${tone(r.wr)}">${pct(r.wr)}</span>` },
        { k: "kda", label: "KDA", n: 1, get: (r) => r.kda, fmt: (r) => r.kda.toFixed(2) },
        { k: "spm", label: "Souls/min", n: 1, get: (r) => r.spm, fmt: (r) => num(r.spm) },
        { k: "vsSouls", label: "vs avg", n: 1, get: (r) => r.vsSouls, fmt: (r) => `<span class="${tone(r.vsSouls, 0, 0.03)}">${sgn(r.vsSouls)}</span>`, title: "Souls per match against the average player on this hero at this rank" },
        { k: "dpm", label: "Dmg/min", n: 1, get: (r) => r.dpm, fmt: (r) => num(r.dpm) },
        { k: "vsDmg", label: "vs avg", n: 1, get: (r) => r.vsDmg, fmt: (r) => `<span class="${tone(r.vsDmg, 0, 0.03)}">${sgn(r.vsDmg)}</span>`, title: "Hero damage per match against the average player on this hero at this rank" },
        { k: "acc", label: "Accuracy", n: 1, get: (r) => r.acc, fmt: (r) => pct(r.acc, 0) },
        { k: "crit", label: "Headshots", n: 1, get: (r) => r.crit, fmt: (r) => pct(r.crit, 0) },
    ];
    return card("Heroes", `<p class="dl-dim small">Click a hero to show only its matches. “vs avg” compares with the average player on that hero at this rank this week.</p>` +
        sortTable({ cols, rows, sort: q.hs || "games", dir: q.hd, link: (k, dir) => link({ hs: k, hd: dir }), cls: "compact" }));

}


function matchesCard(ctx, P, ms, heroPick, q, link) {

    const { L } = ctx;
    const detail = Object.fromEntries(P.detail.map((r) => [r.match_id, r]));
    const rows = ms.filter((m) => !heroPick || m.hero_id === heroPick).slice(0, 300).map((m) => ({
        m, t: m.start_time, name: L.H(m.hero_id).name, w: won(m) ? 1 : 0,
        kda: (m.player_kills + m.player_assists) / Math.max(1, m.player_deaths),
        spm: m.net_worth / Math.max(1, m.match_duration_s / 60),
        lane: detail[m.match_id]?.lane?.lead ?? null,
    }));
    const cols = [
        { k: "t", label: "Date", n: 1, get: (r) => r.t, fmt: (r) => esc(day(r.t)) },
        { k: "name", label: "Hero", get: (r) => r.name, fmt: (r) => `<span class="hero">${img(L.H(r.m.hero_id).icon, "")}<span>${esc(r.name)}</span></span>` },
        { k: "w", label: "Result", get: (r) => r.w, fmt: (r) => `<b class="${r.w ? "up" : "down"}">${r.w ? "Win" : "Loss"}</b>` },
        { k: "kda", label: "K / D / A", n: 1, get: (r) => r.kda, fmt: (r) => `${r.m.player_kills} / ${r.m.player_deaths} / ${r.m.player_assists}` },
        { k: "spm", label: "Souls/min", n: 1, get: (r) => r.spm, fmt: (r) => num(r.spm) },
        { k: "lane", label: "Lane at 9:00", n: 1, get: (r) => r.lane, fmt: (r) => (r.lane == null ? "–" : `<span class="${r.lane > 0 ? "up" : "down"}">${r.lane > 0 ? "+" : "−"}${num(Math.abs(r.lane))}</span>`) },
        { k: "d", label: "Length", n: 1, get: (r) => r.m.match_duration_s, fmt: (r) => mmss(r.m.match_duration_s) },
        { k: "rank", label: "Rank", n: 1, get: (r) => r.m.ranked_display_badge || 0, fmt: (r) => (r.m.ranked_display_badge ? `${esc(rankName(r.m.ranked_display_badge))}${r.m.ranked_delta ? ` <small>${r.m.ranked_delta > 0 ? "+" : ""}${r.m.ranked_delta}</small>` : ""}` : "–") },
        { k: "open", label: "", fmt: (r) => `<a class="open" href="${href("match/" + r.m.match_id)}">Open ›</a>` },
    ];
    const title = heroPick ? `Matches on ${esc(L.H(heroPick).name)} <a class="more" href="${link({ hero: null })}">show all</a>` : "Matches";
    return card(title, rows.length
        ? sortTable({ cols, rows, sort: q.ms || "t", dir: q.md, link: (k, dir) => link({ ms: k, md: dir }), rowAttr: (r) => `data-href="${href("match/" + r.m.match_id)}" class="click"`, cls: "compact" })
        : empty("No matches in this range."));

}


function laneCard(P) {

    const ls = P.detail.filter((r) => r.lane);
    if(!ls.length)
        return card("Laning", empty("No lane data in this range."));
    const wonLane = ls.filter((r) => r.lane.lead > 0);
    const lostLane = ls.filter((r) => r.lane.lead < 0);
    const avg = (rows, f) => (rows.length ? rows.reduce((n, r) => n + f(r), 0) / rows.length : null);
    const winIf = (rows) => (rows.length ? rows.filter((r) => r.won).length / rows.length : null);
    const lanes = Object.entries(LANES).map(([lid, name]) => {

        const rs = ls.filter((r) => r.assigned_lane === Number(lid));
        return rs.length ? `<li><i class="lane l${lid}">${name}</i><span class="nm">${rs.length} games</span><span class="v">${pct(rs.filter((r) => r.lane.lead > 0).length / rs.length, 0)} won</span><small>${num(avg(rs, (r) => r.lane.lead))}</small></li>` : "";

    }).join("");
    return card("Laning <small>at 9:00</small>",
        `<div class="dl-strip small">` +
        stat(pct(wonLane.length / ls.length, 0), "Lanes won") +
        stat(num(avg(ls, (r) => r.lane.lead)), "Avg lead") +
        stat(num(avg(ls, (r) => r.lane.own.creep_kills), 1), "Last hits") +
        stat(`${num(avg(ls, (r) => r.lane.own.kills), 1)} / ${num(avg(ls, (r) => r.lane.own.deaths), 1)}`, "Kills / deaths") +
        `</div>` +
        `<p class="dl-dim small">After winning lane you won ${pct(winIf(wonLane), 0)} of matches (${wonLane.length}); after losing it, ${pct(winIf(lostLane), 0)} (${lostLane.length}).</p>` +
        `<ol class="mlist">${lanes}</ol>`);

}


function perfCard(P, avgFor) {

    const rs = P.detail;
    if(!rs.length)
        return "";
    const mins = rs.reduce((n, r) => n + (r.duration_s || 0), 0) / 60;
    const tot = (k) => rs.reduce((n, r) => n + (r[k] || 0), 0);
    const shots = tot("max_shots_hit") + tot("max_shots_missed");
    const exp = { dmg: 0, taken: 0, obj: 0, nw: 0, lh: 0, n: 0 };
    for(const r of rs) {

        const a = avgFor(r.hero_id);
        if(!a)
            continue;
        for(const k of ["dmg", "taken", "obj", "nw", "lh"])
            exp[k] += a[k];
        exp.n++;

    }
    const own = { dmg: tot("max_player_damage"), taken: tot("max_player_damage_taken"), obj: tot("max_boss_damage"), nw: tot("net_worth"), lh: tot("last_hits") };
    const vs = (k, good = true) => {

        if(!exp.n)
            return "";
        const x = own[k] / rs.length / (exp[k] / exp.n) - 1;
        return `<span class="${tone(good ? x : -x, 0, 0.03)}">${sgn(x)}</span>`;

    };
    const line = (label, value, extra = "") => `<li><span class="nm">${label}</span><span class="v">${value}</span><small>${extra}</small></li>`;
    return card("Performance <small>last 100 matches</small>",
        `<ol class="mlist">` +
        line("Souls / min", num(own.nw / mins), vs("nw")) +
        line("Last hits / min", num(own.lh / mins, 1), vs("lh")) +
        line("Hero damage / min", num(own.dmg / mins), vs("dmg")) +
        line("Objective damage / min", num(own.obj / mins), vs("obj")) +
        line("Damage taken / min", num(own.taken / mins), vs("taken", false)) +
        line("Accuracy", pct(shots ? tot("max_shots_hit") / shots : null, 0)) +
        line("Headshots", pct(tot("max_hero_bullets_hit") ? tot("max_hero_bullets_hit_crit") / tot("max_hero_bullets_hit") : null, 0)) +
        line("Souls from jungle", pct(own.nw ? tot("max_gold_neutral_creep") / own.nw : null, 0)) +
        line("Souls lost to deaths", num(tot("max_gold_death_loss") / rs.length), "per match") +
        `</ol><p class="dl-dim small">Coloured: against the average player on the same heroes at this rank. Damage taken is better lower, though a frontline hero is meant to take it.</p>`);

}


function peopleCard(P) {

    const list = (rows, key) => (rows.length
        ? `<ol class="mlist">${rows.map((r) => `<li>${img(P.names[r[key]]?.avatar)}<a class="nm" href="${href("player/" + r[key])}">${esc(P.names[r[key]]?.personaname || "Account " + r[key])}</a><span class="v">${pct(r.wins / r.matches_played, 0)}</span><small>${num(r.matches_played)} games</small></li>`).join("")}</ol>`
        : empty("No one twice or more."));
    return card("Played with", list(P.mates, "mate_id")) + card("Played against <small>your win rate</small>", list(P.enemies, "enemy_id"));

}
