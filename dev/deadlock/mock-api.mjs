// Offline stand-in for api.deadlock-api.com, for testing the compiler and page without network.
// Every number it serves is made up. Shapes follow the API source (deadlock-api/deadlock-api).
//   node dev/deadlock/mock-api.mjs 8787  (dev/deadlock/smoke.mjs starts it itself)
import { createServer } from "node:http";

const port = Number(process.argv[2]) || 8787;
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = (a) => a[Math.floor(rnd() * a.length)];

const HEROES = Array.from({ length: 30 }, (_, i) => ({
    id: i + 1, name: `Test Hero ${i + 1}`, player_selectable: true, disabled: false, in_development: false,
    images: { icon_image_small_webp: "" },
}));
const ITEMS = Array.from({ length: 60 }, (_, i) => ({
    id: 1000 + i, type: "upgrade", name: `Test Item ${i + 1}`, item_slot_type: ["weapon", "vitality", "spirit"][i % 3],
    item_tier: 1 + (i % 4), cost: [800, 1600, 3200, 6400][i % 4], shopable: true,
    description: { desc: `<span>Test item ${i + 1} does a <b>thing</b>.</span>` },
})).concat([
    // these must be dropped by fetchAssets: unreleased, and a Street Brawl tier 5
    { id: 1900, type: "upgrade", name: "upgrade_secret", item_slot_type: "spirit", item_tier: 2, cost: 1600, shopable: true },
    { id: 1901, type: "upgrade", name: "Legend Item", item_slot_type: "spirit", item_tier: 5, cost: 9999, shopable: false },
]);
const DLNS = [1049966963, 244109796, 298305257, 87241154];
const NOW = Math.floor(Date.now() / 1000);

// 400 ranked matches over the last 10 days.
const MATCHES = [];
for(let i = 0; i < 400; i++) {
    const heroes = [...HEROES].sort(() => rnd() - 0.5).slice(0, 12);
    const win = rnd() < 0.5 ? "Team0" : "Team1";
    const players = heroes.map((h, j) => {
        const team = j < 6 ? "Team0" : "Team1";
        const badge = rnd() < 0.15 ? 116 : pick([105, 111, 113, 114, 115]);
        const acct = j === 0 ? DLNS[0] : rnd() < 0.05 ? pick(DLNS.slice(1)) : 10_000_000 + Math.floor(rnd() * 5000);
        const buys = [...ITEMS].sort(() => rnd() - 0.5).slice(0, 9).map((it, k) => ({ item_id: it.id, game_time_s: 60 + k * 150, sold_time_s: k < 2 && rnd() < 0.5 ? 1200 : 0 }));
        return {
            match_id: 110_000_000 + i, account_id: acct, team, hero_id: h.id, won: team === win, kills: Math.floor(rnd() * 15),
            deaths: Math.floor(rnd() * 10), assists: Math.floor(rnd() * 20), net_worth: 20000 + Math.floor(rnd() * 30000),
            assigned_lane: [1, 1, 4, 4, 6, 6][j % 6], last_hits: 200, denies: 10,
            player_rank_initial_display_rank: badge, upgrades: buys, start_time: NOW - (400 - i) * 2000,
        };
    });
    MATCHES.push({ match_id: 110_000_000 + i, start_time: NOW - (400 - i) * 2000, duration_s: 1800 + Math.floor(rnd() * 900), average_badge: 112, winning_team: win, match_mode: "Ranked", players });
}

function matchesWhere(w, p) {
    if(w.match_id?.gt != null && p.match_id <= w.match_id.gt) return false;
    if(w.start_time?.gte != null && p.start_time < w.start_time.gte) return false;
    if(w.player_rank_initial_display_rank?.gte != null && p.player_rank_initial_display_rank < w.player_rank_initial_display_rank.gte) return false;
    if(w.account_id?.in && !w.account_id.in.includes(p.account_id)) return false;
    return true;
}

// Reads back what core.js writes inline: where: {...} and limit: n (GraphQL text -> JSON).
function parseArgs(query) {
    const w = query.match(/where: (\{.*?\}), (?:order_by|limit)/s);
    const n = query.match(/limit: (\d+)/);
    const json = w ? JSON.parse(w[1].replace(/([{,]\s*)(\w+)\s*:/g, '$1"$2":')) : {};
    return { w: json, n: n ? Number(n[1]) : 100, ids: json.match_id?.in || [] };
}

function graphql({ query }) {
    const variables = parseArgs(query);
    // the player page: one player's detailed rows, then everyone in a lane with timelines
    if(query.includes("max_player_damage")) {
        const id = variables.w.account_id?.eq;
        const rows = MATCHES.filter((m) => m.players.some((p) => p.account_id === id)).reverse().slice(0, variables.n)
            .map((m) => ({ ...m.players.find((p) => p.account_id === id), duration_s: m.duration_s }))
            .map((p) => ({ ...p, max_player_damage: 20000, max_player_damage_taken: 18000, max_boss_damage: 4000, max_player_healing: 2000,
                max_shots_hit: 900, max_shots_missed: 1100, max_hero_bullets_hit: 500, max_hero_bullets_hit_crit: 90, max_gold_neutral_creep: 6000, max_gold_death_loss: 2500, mvp_rank: 0 }));
        return { data: { match_players: rows } };
    }
    if(query.includes("stats {")) {
        const ids = new Set(variables.ids), lane = variables.w.assigned_lane?.eq;
        const rows = MATCHES.filter((m) => ids.has(m.match_id)).flatMap((m) => m.players.filter((p) => p.assigned_lane === lane))
            .map((p) => ({ match_id: p.match_id, account_id: p.account_id, team: p.team, hero_id: p.hero_id,
                stats: [180, 360, 540, 720].map((t) => ({ time_stamp_s: t, net_worth: t * (8 + (p.match_id + p.hero_id) % 5), kills: 1, deaths: 1, assists: 1, creep_kills: t / 12, denies: 3 })) }));
        return { data: { match_players: rows } };
    }
    if(query.includes("match_players(")) {
        const w = variables.w || {};
        const rows = MATCHES.flatMap((m) => m.players).filter((p) => matchesWhere(w, p)).sort((a, b) => a.match_id - b.match_id).slice(0, variables.n);
        return { data: { match_players: rows.map((p) => ({ match_id: p.match_id, account_id: p.account_id, start_time: p.start_time })) } };
    }
    if(query.includes("matches(")) {
        const ids = new Set(variables.ids);
        return { data: { matches: MATCHES.filter((m) => ids.has(m.match_id)).slice(0, variables.n) } };
    }
    return { errors: [{ message: "mock: unknown query" }] };
}

function heroStats() {
    const out = [];
    for(const bucket of [56, 86, 104, 113, 116])
        for(const h of HEROES) {
            const matches = 500 + Math.floor(rnd() * 2000);
            out.push({ hero_id: h.id, bucket, wins: Math.floor(matches * (0.44 + rnd() * 0.12)), losses: 0, matches, matches_per_bucket: 60000, total_kills: matches * 6, total_deaths: matches * 5, total_assists: matches * 9,
                total_net_worth: matches * 30000, total_last_hits: matches * 200, total_denies: matches * 10, total_player_damage: matches * 19000, total_player_damage_taken: matches * 18000, total_boss_damage: matches * 4500 });
        }
    return out;
}

createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    let body = "";
    for await (const c of req) body += c;
    const send = (o) => { res.writeHead(200, { "content-type": "application/json", "access-control-allow-origin": "*" }); res.end(JSON.stringify(o)); };
    if(req.method === "OPTIONS") { res.writeHead(204, { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" }); return res.end(); }
    switch(url.pathname) {
        case "/v1/assets/heroes": return send(HEROES);
        case "/v1/assets/items": return send(ITEMS);
        case "/v1/graphql": return send(graphql(JSON.parse(body)));
        case "/v1/analytics/hero-stats": return send(heroStats());
        case "/v1/analytics/hero-ban-stats": return send(HEROES.map((h) => ({ hero_id: h.id, bucket: 0, bans: Math.floor(rnd() * 900), matches: 4000 })));
        case "/v1/analytics/item-stats": return send(url.searchParams.get("bucket") === "game_time_min"
            ? ITEMS.flatMap((i) => Array.from({ length: 30 }, (_, m) => ({ item_id: i.id, bucket: m, wins: Math.floor((40 - m) * 10), losses: 0, matches: 600 })))
            : ITEMS.map((i) => ({ item_id: i.id, bucket: 0, wins: 2000, losses: 2000, matches: 2000 + Math.floor(rnd() * 4000), avg_buy_time_s: 600 + rnd() * 900 })));
        case "/v1/analytics/hero-counter-stats": return send(HEROES.flatMap((h) => HEROES.filter((e) => e.id !== h.id).map((e) => ({ hero_id: h.id, enemy_hero_id: e.id, wins: 300 + Math.floor(rnd() * 200), matches_played: 800 }))));
        case "/v1/analytics/hero-synergy-stats": return send(HEROES.flatMap((h) => HEROES.filter((e) => e.id > h.id).map((e) => ({ hero_id1: h.id, hero_id2: e.id, wins: 300 + Math.floor(rnd() * 200), matches_played: 800 }))));
        case "/v1/players/steam-search": return send([{ account_id: DLNS[0], personaname: "Test Pro", avatar: "", avatarmedium: "", last_team_avg_badge: 114 }]);
        case "/v1/players/steam": return send(url.searchParams.get("account_ids").split(",").map((id) => ({ account_id: Number(id), personaname: `Player ${id}`, avatar: "", profileurl: "https://steamcommunity.com/profiles/x" })));
        case "/v1/players/hero-stats": return send(HEROES.slice(0, 6).map((h, i) => ({ account_id: DLNS[0], hero_id: h.id, matches_played: 20 - i, wins: 11, time_played: (20 - i) * 1800,
            kills: 100, deaths: 80, assists: 150, networth_per_min: 1100, damage_per_min: 700, last_hits_per_min: 7, accuracy: 0.45, crit_shot_rate: 0.18, mvp_rank_counts: [3, 2, 1], mvp_rated_matches: 20 - i, last_played: NOW - i * 3600 })));
    }
    const pm = url.pathname.match(/^\/v1\/players\/(\d+)\/(rank|match-history|mate-stats|enemy-stats)$/);
    if(pm) {
        const id = Number(pm[1]);
        if(pm[2] === "rank") return send({ badge: 114, rank: 11, subrank: 4 });
        if(pm[2] === "match-history") return send(MATCHES.filter((m) => m.players.some((p) => p.account_id === id)).reverse().map((m) => {
            const p = m.players.find((x) => x.account_id === id);
            return { account_id: id, match_id: m.match_id, hero_id: p.hero_id, start_time: m.start_time, game_mode: 1, match_mode: 4, player_team: p.team === "Team0" ? 0 : 1,
                player_kills: p.kills, player_deaths: p.deaths, player_assists: p.assists, denies: 10, net_worth: p.net_worth, last_hits: 200, match_duration_s: m.duration_s,
                match_result: m.winning_team === "Team0" ? 0 : 1, player_match_outcome: p.won ? 1 : 2, ranked_display_badge: 114, ranked_delta: p.won ? 120 : -110 };
        }));
        if(pm[2] === "mate-stats") return send([{ mate_id: 10000001, wins: 3, matches_played: 5, matches: [] }]);
        return send([{ enemy_id: 10000002, wins: 1, matches_played: 4, matches: [] }]);
    }
    res.writeHead(404); res.end("{}");
}).listen(port, () => console.log("mock deadlock api on", port));
