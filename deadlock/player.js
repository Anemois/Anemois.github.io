// The player lookup page. Everything is fetched live from deadlock-api.com in the browser
// (the API allows any site). The hourly snapshot is read only for hero and item names and
// for the "average player" numbers the player is compared with.
import { makeClient, fetchAssets, RANK_GROUPS } from "./core.js";

{

    const $ = (id) => document.getElementById(id);
    const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    const pct = (x, d = 1) => (x == null || !isFinite(x) ? "–" : (x * 100).toFixed(d) + "%");
    const num = (x, d = 0) => (x == null || !isFinite(x) ? "–" : Number(x).toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d }));
    const mmss = (s) => (s == null ? "–" : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`);
    const day = (t) => new Date(t * 1000).toLocaleDateString([], { month: "short", day: "numeric" });
    const signed = (x, d = 0) => (x == null || !isFinite(x) ? "–" : (x >= 0 ? "+" : "") + (x * 100).toFixed(d) + "%");
    const tone = (x, good = 0.03) => (x == null ? "" : x >= good ? "up" : x <= -good ? "down" : "");
    const log = (s) => { $("log").textContent += s + "\n"; };
    const params = new URLSearchParams(globalThis.location?.search || "");
    const api = makeClient({ base: params.get("api") || undefined, log });

    const STEAM64 = 76561197960265728n;
    const RANKS = ["Obscurus", "Initiate", "Seeker", "Acolyte", "Sentinel", "Mystic", "Ritualist", "Emissary", "Oracle", "Phantom", "Ascendant", "Eternus"];
    const LANES = { 1: "Yellow", 4: "Blue", 6: "Green" };
    const LANE_END = 540; // 9:00, when deadlock-api's own tracker reads lane results
    const DETAIL_LIMIT = 100;

    let A = null; // assets: heroes and items
    let G = null; // the snapshot's all-rank stats, or null
    const ui = { id: null, mode: "ranked", period: 30, hero: null };
    let P = null; // everything loaded for the current player


    // ------------------------------------------------------------ helpers

    const H = (id) => A?.heroes[id] || { name: `Hero ${id}`, icon: "" };
    const img = (src, alt = "", cls = "") => (src && /^https:\/\//.test(src) ? `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" class="${cls}">` : "");
    const heroCell = (id) => `<span class="hero">${img(H(id).icon)}<span>${esc(H(id).name)}</span></span>`;
    const rankName = (badge) => (badge ? `${RANKS[Math.floor(badge / 10)] || "Rank"} ${badge % 10 || ""}`.trim() : "Unranked");
    const rankImg = (badge) => (badge >= 11 ? img(`https://api.deadlock-api.com/v1/assets/ranks/${Math.floor(badge / 10)}/${badge % 10 || 1}/image?format=webp`, rankName(badge), "rank") : "");


    // A Steam name, a SteamID3 / account id, a SteamID64 or a profile link -> account id or null.
    function parseId(q) {

        const s = q.trim();
        const m = s.match(/steamcommunity\.com\/profiles\/(\d{17})/) || s.match(/^(\d{17})$/);
        if(m)
            return Number(BigInt(m[1]) - STEAM64);
        const s3 = s.match(/^\[?U:1:(\d+)\]?$/i) || s.match(/^(\d{1,10})$/);
        return s3 ? Number(s3[1]) : null;

    }


    // A table whose columns sort on click. cols: [{k, label, get, fmt, n (numeric)}].
    function table(el, cols, rows, state, onRow) {

        const col = cols.find((c) => c.k === state.k) || cols[0];
        const sorted = [...rows].sort((a, b) => {

            const x = col.get(a), y = col.get(b);
            const d = typeof x === "string" ? String(x).localeCompare(y) : (x ?? -Infinity) - (y ?? -Infinity);
            return state.dir * d;

        });
        el.innerHTML =
            `<thead><tr>${cols.map((c) => `<th class="${c.n ? "n " : ""}sort${c.k === col.k ? (state.dir > 0 ? " asc" : " desc") : ""}" data-k="${c.k}" tabindex="0">${esc(c.label)}</th>`).join("")}</tr></thead><tbody>` +
            sorted.map((r) => `<tr${onRow ? ` class="click" data-r="${esc(onRow.key(r))}" tabindex="0"` : ""}>${cols.map((c) => `<td class="${c.n ? "n " : ""}${c.cls ? c.cls(r) : ""}">${c.fmt ? c.fmt(r) : esc(c.get(r))}</td>`).join("")}</tr>`).join("") +
            `</tbody>`;

    }


    // One click handler per sortable table: a header sorts, a row calls its action.
    function sortable(el, state, redraw, onRow) {

        const act = (e) => {

            if(e.type === "keydown" && e.key !== "Enter" && e.key !== " ")
                return;
            const th = e.target.closest?.("th[data-k]");
            if(th) {

                state.dir = state.k === th.dataset.k ? -state.dir : -1;
                state.k = th.dataset.k;
                redraw();
                return;

            }
            const tr = e.target.closest?.("tr[data-r]");
            if(tr && onRow)
                onRow(tr.dataset.r);

        };
        el.addEventListener("click", act);
        el.addEventListener("keydown", act);

    }


    // ------------------------------------------------------------ loading

    async function loadBase() {

        // the hourly snapshot has the assets and this week's averages per hero and rank
        const sources = [
            "https://raw.githubusercontent.com/Anemois/Anemois.github.io/deadlock-data/snapshot.json?h=" + Math.floor(Date.now() / 3.6e6),
            "./data/snapshot.json",
        ];
        for(const url of params.get("data") ? [params.get("data")] : sources) {

            try {

                const r = await fetch(url, { cache: "no-cache" });
                if(!r.ok)
                    throw new Error("HTTP " + r.status);
                const s = await r.json();
                A = s.assets;
                G = s.general;
                return;

            }
            catch(e) {

                log(`No snapshot at ${url.split("?")[0]} (${e.message || e}).`);

            }

        }
        A = await fetchAssets(api);

    }


    async function search(q) {

        $("results").innerHTML = "";
        const id = parseId(q);
        if(id != null)
            return show(id);
        $("status").textContent = `Searching for "${q}"…`;
        let list = [];
        try {

            list = await api.get("/v1/players/steam-search", { search_query: q, limit: 12 });

        }
        catch(e) {

            log("Search: " + e.message);

        }
        if(!list.length) {

            $("status").textContent = `No players found for "${q}". Players need a few recent matches to be listed; a Steam ID or profile link always works.`;
            return;

        }
        $("status").textContent = `${list.length} players match "${q}". Pick one:`;
        $("results").innerHTML = list.map((p) => `<button class="dl-result" data-id="${p.account_id}">${img(p.avatarmedium || p.avatar)}<span><b>${esc(p.personaname)}</b><span class="dl-dim">${p.last_team_avg_badge ? esc(rankName(p.last_team_avg_badge)) + " lobbies · " : ""}ID ${p.account_id}</span></span></button>`).join("");

    }


    async function show(id) {

        ui.id = id;
        ui.hero = null;
        $("results").innerHTML = "";
        $("player").hidden = false;
        $("status").textContent = "Loading the player's matches…";
        try {

            globalThis.history?.replaceState(null, "", "?id=" + id);

        }
        catch {}

        const [profile, rank, history] = await Promise.all([
            api.get("/v1/players/steam", { account_ids: id }).then((r) => r[0] || null).catch(() => null),
            api.get(`/v1/players/${id}/rank`).catch(() => null),
            api.get(`/v1/players/${id}/match-history`).catch((e) => (log("History: " + e.message), [])),
        ]);
        P = { id, profile, rank, history: history || [] };
        drawHead();
        await loadRange();

    }


    // Everything that depends on the mode and time range.
    async function loadRange() {

        const id = ui.id;
        const since = ui.period ? Math.floor(Date.now() / 1000) - ui.period * 86400 : null;
        const modes = ui.mode === "ranked" ? ["ranked"] : ["ranked", "unranked"];
        $("status").textContent = "Loading hero stats and the last 100 matches…";

        const [heroes, detail, mates, enemies] = await Promise.all([
            api.get("/v1/players/hero-stats", { account_ids: id, match_mode: modes, min_unix_timestamp: since }).catch((e) => (log("Hero stats: " + e.message), [])),
            loadDetail(id, modes, since).catch((e) => (log("Match details: " + e.message), [])),
            api.get(`/v1/players/${id}/mate-stats`, { match_mode: modes, min_unix_timestamp: since, min_matches_played: 2 }).catch(() => []),
            api.get(`/v1/players/${id}/enemy-stats`, { match_mode: modes, min_unix_timestamp: since, min_matches_played: 2 }).catch(() => []),
        ]);
        if(id !== ui.id)
            return; // a newer lookup started meanwhile
        Object.assign(P, { heroStats: heroes || [], detail, since, modes });
        $("status").textContent = "";
        drawAll();
        drawPeople(mates || [], enemies || []);

    }


    // The player's last 100 matches with their full stats, plus how their lane stood at 9:00
    // (the same two queries deadlock-api's own tracker makes).
    async function loadDetail(id, modes, since) {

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


    // GraphQL input text from a plain object (same as core.js).
    function literal(v) {

        if(Array.isArray(v))
            return "[" + v.map(literal).join(",") + "]";
        if(v && typeof v === "object")
            return "{" + Object.entries(v).map(([k, x]) => k + ":" + literal(x)).join(",") + "}";
        return JSON.stringify(v);

    }


    // The latest stats sample at or before 9:00.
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


    // ------------------------------------------------------------ drawing

    function drawHead() {

        const p = P.profile;
        const badge = P.rank?.badge || 0;
        const last = P.history[0];
        $("p-head").innerHTML =
            `${img(p?.avatarfull || p?.avatarmedium, "", "avatar")}<div><h2>${esc(p?.personaname || "Account " + P.id)}</h2>` +
            `<p class="dl-dim">${rankImg(badge)} ${esc(rankName(badge))}${last ? ` · last match ${esc(day(last.start_time))}` : ""} · ID ${P.id}` +
            `${p?.profileurl && /^https:\/\//.test(p.profileurl) ? ` · <a href="${esc(p.profileurl)}">Steam profile</a>` : ""}</p></div>`;

    }


    // Match history entries in the current mode and range (normal game mode only).
    function inRange() {

        const modes = ui.mode === "ranked" ? [4] : [1, 4];
        return P.history.filter((m) => m.game_mode === 1 && modes.includes(m.match_mode) && (!P.since || m.start_time >= P.since));

    }


    // Penalised players lose even when their team won (player_match_outcome 2-4); 0 means unknown.
    const won = (m) => (m.player_match_outcome === 1 ? true : m.player_match_outcome >= 2 && m.player_match_outcome <= 4 ? false : m.match_result === m.player_team);


    function drawAll() {

        const ms = inRange();
        const wins = ms.filter(won).length;
        const k = sum(ms, "player_kills"), d = sum(ms, "player_deaths"), a = sum(ms, "player_assists");
        const mins = sum(ms, "match_duration_s") / 60;
        let streak = 0;
        for(const m of ms) {

            if(won(m) !== won(ms[0]))
                break;
            streak++;

        }
        const top = P.heroStats.slice().sort((x, y) => y.matches_played - x.matches_played)[0];
        $("p-kpis").innerHTML = [
            [num(ms.length), "matches"],
            [pct(ms.length ? wins / ms.length : null), "win rate"],
            [ms.length ? ((k + a) / Math.max(1, d)).toFixed(2) : "–", "KDA"],
            [mins ? num(sum(ms, "net_worth") / mins) : "–", "souls per minute"],
            [top ? esc(H(top.hero_id).name) : "–", "most played"],
            [ms.length ? `${streak} ${won(ms[0]) ? "W" : "L"}` : "–", "current streak"],
        ].map(([b, s]) => `<div class="kpi"><b>${b}</b><span>${s}</span></div>`).join("");
        drawHeroes();
        drawLane();
        drawPerf();
        drawMatches();

    }


    const sum = (rows, k) => rows.reduce((n, r) => n + (r[k] || 0), 0);


    // The all-rank averages for a hero in the player's rank range (from the snapshot).
    function avgFor(hero) {

        if(!G)
            return null;
        const badge = P.rank?.badge || 0;
        const group = RANK_GROUPS.find((g) => g.key !== "all" && badge >= g.min && badge <= g.max)?.key || "all";
        return G.groups[group]?.heroes.find((h) => h.hero_id === hero)?.avg || null;

    }


    const heroSort = { k: "games", dir: -1 };


    function drawHeroes() {

        const rows = P.heroStats.map((h) => {

            const games = h.matches_played || 0;
            const mins = (h.time_played || 0) / 60 / Math.max(1, games);
            const avg = avgFor(h.hero_id);
            const nw = h.networth_per_min * mins, dmg = h.damage_per_min * mins;
            return {
                hero: h.hero_id, name: H(h.hero_id).name, games, wr: games ? h.wins / games : null,
                kda: (h.kills + h.assists) / Math.max(1, h.deaths), spm: h.networth_per_min, dpm: h.damage_per_min,
                lhm: h.last_hits_per_min, acc: h.accuracy, crit: h.crit_shot_rate,
                mvp: h.mvp_rated_matches ? (h.mvp_rank_counts?.[0] || 0) / h.mvp_rated_matches : null,
                vsSouls: avg?.nw ? nw / avg.nw - 1 : null, vsDmg: avg?.dmg ? dmg / avg.dmg - 1 : null,
                last: h.last_played,
            };

        });
        $("p-heroes-note").hidden = !rows.length;
        if(!rows.length) {

            $("p-heroes").innerHTML = `<tbody><tr><td class="empty">No matches in this range.</td></tr></tbody>`;
            return;

        }
        const r1 = (x) => (x == null ? "–" : x.toFixed(1));
        table($("p-heroes"), [
            { k: "name", label: "Hero", get: (r) => r.name, fmt: (r) => heroCell(r.hero) },
            { k: "games", label: "Games", n: 1, get: (r) => r.games, fmt: (r) => num(r.games) },
            { k: "wr", label: "Win", n: 1, get: (r) => r.wr, fmt: (r) => pct(r.wr), cls: (r) => tone(r.wr - 0.5, 0.02) },
            { k: "kda", label: "KDA", n: 1, get: (r) => r.kda, fmt: (r) => r.kda.toFixed(2) },
            { k: "spm", label: "Souls/min", n: 1, get: (r) => r.spm, fmt: (r) => num(r.spm) },
            { k: "vsSouls", label: "Souls vs avg", n: 1, get: (r) => r.vsSouls, fmt: (r) => signed(r.vsSouls), cls: (r) => tone(r.vsSouls) },
            { k: "dpm", label: "Damage/min", n: 1, get: (r) => r.dpm, fmt: (r) => num(r.dpm) },
            { k: "vsDmg", label: "Damage vs avg", n: 1, get: (r) => r.vsDmg, fmt: (r) => signed(r.vsDmg), cls: (r) => tone(r.vsDmg) },
            { k: "lhm", label: "Last hits/min", n: 1, get: (r) => r.lhm, fmt: (r) => r1(r.lhm) },
            { k: "acc", label: "Accuracy", n: 1, get: (r) => r.acc, fmt: (r) => pct(r.acc, 0) },
            { k: "crit", label: "Headshots", n: 1, get: (r) => r.crit, fmt: (r) => pct(r.crit, 0) },
            { k: "mvp", label: "MVP", n: 1, get: (r) => r.mvp, fmt: (r) => pct(r.mvp, 0) },
            { k: "last", label: "Last played", n: 1, get: (r) => r.last, fmt: (r) => (r.last ? esc(day(r.last)) : "–") },
        ], rows, heroSort, { key: (r) => r.hero });

    }


    function drawLane() {

        const ls = P.detail.filter((r) => r.lane);
        if(!ls.length) {

            $("p-lane").innerHTML = `<p class="empty">No lane data in this range.</p>`;
            return;

        }
        const wonLane = ls.filter((r) => r.lane.lead > 0);
        const lostLane = ls.filter((r) => r.lane.lead < 0);
        const avg = (rows, f) => (rows.length ? rows.reduce((n, r) => n + f(r), 0) / rows.length : null);
        const winIf = (rows) => (rows.length ? rows.filter((r) => r.won).length / rows.length : null);
        const lanes = Object.entries(LANES).map(([id, name]) => {

            const rs = ls.filter((r) => r.assigned_lane === Number(id));
            return rs.length ? `<tr><td>${name}</td><td class="n">${rs.length}</td><td class="n">${pct(rs.filter((r) => r.lane.lead > 0).length / rs.length, 0)}</td><td class="n">${num(avg(rs, (r) => r.lane.lead))}</td></tr>` : "";

        }).join("");
        $("p-lane").innerHTML =
            `<div class="dl-kpis small">` +
            [
                [pct(wonLane.length / ls.length, 0), "lanes won"],
                [num(avg(ls, (r) => r.lane.lead)), "avg souls lead at 9:00"],
                [num(avg(ls, (r) => r.lane.own.net_worth)), "souls at 9:00"],
                [num(avg(ls, (r) => r.lane.own.creep_kills), 1), "last hits at 9:00"],
                [num(avg(ls, (r) => r.lane.own.denies), 1), "denies at 9:00"],
                [`${num(avg(ls, (r) => r.lane.own.kills), 1)} / ${num(avg(ls, (r) => r.lane.own.deaths), 1)}`, "kills / deaths by 9:00"],
            ].map(([b, s]) => `<div class="kpi"><b>${b}</b><span>${s}</span></div>`).join("") +
            `</div>` +
            `<p class="dl-hint">After winning lane you won ${pct(winIf(wonLane), 0)} of matches (${wonLane.length}); after losing it, ${pct(winIf(lostLane), 0)} (${lostLane.length}).</p>` +
            `<table class="dl-tbl"><thead><tr><th>Lane</th><th class="n">Games</th><th class="n">Won</th><th class="n">Avg lead</th></tr></thead><tbody>${lanes}</tbody></table>`;

    }


    function drawPerf() {

        const rs = P.detail;
        if(!rs.length) {

            $("p-perf").innerHTML = `<p class="empty">No detailed matches in this range.</p>`;
            return;

        }
        const mins = rs.reduce((n, r) => n + (r.duration_s || 0), 0) / 60;
        const tot = (k) => rs.reduce((n, r) => n + (r[k] || 0), 0);
        const shots = tot("max_shots_hit") + tot("max_shots_missed");

        // what the average player would have done on the same heroes, per match
        let exp = null;
        if(G) {

            exp = { dmg: 0, taken: 0, obj: 0, nw: 0, lh: 0, n: 0 };
            for(const r of rs) {

                const a = avgFor(r.hero_id);
                if(!a)
                    continue;
                for(const k of ["dmg", "taken", "obj", "nw", "lh"])
                    exp[k] += a[k];
                exp.n++;

            }

        }
        const own = { dmg: tot("max_player_damage"), taken: tot("max_player_damage_taken"), obj: tot("max_boss_damage"), nw: tot("net_worth"), lh: tot("last_hits") };
        const vs = (k, higherIsGood = true) => {

            if(!exp?.n)
                return "";
            const x = (own[k] / rs.length) / (exp[k] / exp.n) - 1;
            return ` <span class="${tone(higherIsGood ? x : -x)}">${signed(x)}</span>`;

        };
        const line = (label, value, extra = "") => `<div class="row"><span class="lab"><span>${label}</span></span><span class="val">${value}${extra}</span></div>`;
        $("p-perf").innerHTML =
            `<div class="rows">` +
            line("Souls per minute", num(own.nw / mins), vs("nw")) +
            line("Last hits per minute", num(own.lh / mins, 1), vs("lh")) +
            line("Hero damage per minute", num(own.dmg / mins), vs("dmg")) +
            line("Objective damage per minute", num(own.obj / mins), vs("obj")) +
            line("Damage taken per minute", num(own.taken / mins), vs("taken", false)) +
            line("Healing per minute", num(tot("max_player_healing") / mins)) +
            line("Accuracy", pct(shots ? tot("max_shots_hit") / shots : null, 0)) +
            line("Headshot rate (hits on heroes)", pct(tot("max_hero_bullets_hit") ? tot("max_hero_bullets_hit_crit") / tot("max_hero_bullets_hit") : null, 0)) +
            line("Souls from jungle camps", pct(own.nw ? tot("max_gold_neutral_creep") / own.nw : null, 0)) +
            line("Souls lost to deaths per match", num(tot("max_gold_death_loss") / rs.length)) +
            `</div>` +
            `<p class="dl-hint">${rs.length} matches.${exp?.n ? " Coloured numbers compare with the average player on the same heroes at your rank this week; damage taken is better when lower." : ""} Damage taken is not always bad: a frontline hero is meant to take it.</p>`;

    }


    const matchSort = { k: "t", dir: -1 };


    function drawMatches() {

        const detail = Object.fromEntries(P.detail.map((r) => [r.match_id, r]));
        const rows = inRange().filter((m) => !ui.hero || m.hero_id === Number(ui.hero)).slice(0, 300).map((m) => ({
            m, t: m.start_time, name: H(m.hero_id).name, w: won(m) ? 1 : 0,
            kda: (m.player_kills + m.player_assists) / Math.max(1, m.player_deaths),
            spm: m.net_worth / Math.max(1, m.match_duration_s / 60),
            lane: detail[m.match_id]?.lane?.lead ?? null,
        }));
        $("p-matches-title").textContent = ui.hero ? `Matches on ${H(ui.hero).name} (click the hero again to show all)` : "Matches";
        table($("p-matches"), [
            { k: "t", label: "Date", n: 1, get: (r) => r.t, fmt: (r) => esc(day(r.t)) },
            { k: "name", label: "Hero", get: (r) => r.name, fmt: (r) => heroCell(r.m.hero_id) },
            { k: "w", label: "Result", get: (r) => r.w, fmt: (r) => (r.w ? "Win" : "Loss"), cls: (r) => (r.w ? "up" : "down") },
            { k: "kda", label: "K / D / A", n: 1, get: (r) => r.kda, fmt: (r) => `${r.m.player_kills} / ${r.m.player_deaths} / ${r.m.player_assists}` },
            { k: "nw", label: "Souls", n: 1, get: (r) => r.m.net_worth, fmt: (r) => num(r.m.net_worth) },
            { k: "spm", label: "Souls/min", n: 1, get: (r) => r.spm, fmt: (r) => num(r.spm) },
            { k: "lh", label: "Last hits", n: 1, get: (r) => r.m.last_hits, fmt: (r) => num(r.m.last_hits) },
            { k: "lane", label: "Lane at 9:00", n: 1, get: (r) => r.lane, fmt: (r) => (r.lane == null ? "–" : (r.lane > 0 ? "+" : "") + num(r.lane)), cls: (r) => (r.lane == null ? "" : r.lane > 0 ? "up" : "down") },
            { k: "d", label: "Length", n: 1, get: (r) => r.m.match_duration_s, fmt: (r) => mmss(r.m.match_duration_s) },
            { k: "rank", label: "Rank", n: 1, get: (r) => r.m.ranked_display_badge || 0, fmt: (r) => (r.m.ranked_display_badge ? `${esc(rankName(r.m.ranked_display_badge))}${r.m.ranked_delta ? ` <span class="dl-dim">${r.m.ranked_delta > 0 ? "+" : ""}${r.m.ranked_delta}</span>` : ""}` : "–") },
        ], rows, matchSort);

    }


    async function drawPeople(mates, enemies) {

        const top = (list) => list.slice().sort((a, b) => b.matches_played - a.matches_played).slice(0, 10);
        const m = top(mates), e = top(enemies);
        const ids = [...new Set([...m.map((x) => x.mate_id), ...e.map((x) => x.enemy_id)])];
        let names = {};
        if(ids.length) {

            const profiles = await api.get("/v1/players/steam", { account_ids: ids }).catch(() => []);
            names = Object.fromEntries(profiles.map((p) => [p.account_id, p]));

        }
        const list = (rows, key, label) => (rows.length
            ? `<div class="rows">${rows.map((r) => `<button class="row link" data-id="${r[key]}"><span class="lab">${img(names[r[key]]?.avatar)}<span>${esc(names[r[key]]?.personaname || "Account " + r[key])}</span></span><span class="val">${num(r.matches_played)} games · ${label} ${pct(r.wins / r.matches_played, 0)}</span></button>`).join("")}</div>`
            : `<p class="empty">No one twice or more in this range.</p>`);
        $("p-mates").innerHTML = list(m, "mate_id", "won");
        $("p-enemies").innerHTML = list(e, "enemy_id", "won");

    }


    // ------------------------------------------------------------ wiring

    function seg(el, key, cb) {

        el.addEventListener("click", (e) => {

            const b = e.target.closest?.("button");
            if(!b)
                return;
            for(const x of el.querySelectorAll("button"))
                x.setAttribute("aria-selected", x === b);
            ui[key] = key === "period" ? Number(b.dataset.k) : b.dataset.k;
            cb();

        });

    }


    $("search").addEventListener("submit", (e) => {

        e.preventDefault();
        const q = $("q").value.trim();
        if(q)
            search(q);

    });
    const pick = (e) => {

        const b = e.target.closest?.("[data-id]");
        if(b)
            show(Number(b.dataset.id));

    };
    $("results").addEventListener("click", pick);
    $("p-mates").addEventListener("click", pick);
    $("p-enemies").addEventListener("click", pick);
    seg($("mode"), "mode", () => P && loadRange());
    seg($("period"), "period", () => P && loadRange());
    sortable($("p-heroes"), heroSort, drawHeroes, (hero) => {

        ui.hero = ui.hero === hero ? null : hero;
        drawMatches();

    });
    sortable($("p-matches"), matchSort, drawMatches);

    loadBase().then(() => {

        if(params.get("id"))
            show(Number(params.get("id")));

    });


    // for dev/deadlock/smoke.mjs
    globalThis.__deadlockPlayer = { parseId, search, show, ready: () => P };

}
