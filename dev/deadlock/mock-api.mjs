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
}));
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
        const acct = rnd() < 0.05 ? pick(DLNS) : 10_000_000 + Math.floor(rnd() * 5000);
        const buys = [...ITEMS].sort(() => rnd() - 0.5).slice(0, 9).map((it, k) => ({ item_id: it.id, game_time_s: 60 + k * 150, sold_time_s: k < 2 && rnd() < 0.5 ? 1200 : 0 }));
        return {
            match_id: 110_000_000 + i, account_id: acct, team, hero_id: h.id, won: team === win, kills: Math.floor(rnd() * 15),
            deaths: Math.floor(rnd() * 10), assists: Math.floor(rnd() * 20), net_worth: 20000 + Math.floor(rnd() * 30000),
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
    const json = w ? JSON.parse(w[1].replace(/([{,])(\w+):/g, '$1"$2":')) : {};
    return { w: json, n: n ? Number(n[1]) : 100, ids: json.match_id?.in || [] };
}

function graphql({ query }) {
    const variables = parseArgs(query);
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
            out.push({ hero_id: h.id, bucket, wins: Math.floor(matches * (0.44 + rnd() * 0.12)), losses: 0, matches, matches_per_bucket: 60000, total_kills: matches * 6, total_deaths: matches * 5, total_assists: matches * 9 });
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
        case "/v1/analytics/item-stats": return send(ITEMS.map((i) => ({ item_id: i.id, bucket: 0, wins: 2000, losses: 2000, matches: 2000 + Math.floor(rnd() * 4000), avg_buy_time_s: 600 + rnd() * 900 })));
        case "/v1/analytics/hero-counter-stats": return send(HEROES.flatMap((h) => HEROES.filter((e) => e.id !== h.id).map((e) => ({ hero_id: h.id, enemy_hero_id: e.id, wins: 300 + Math.floor(rnd() * 200), matches_played: 800 }))));
        case "/v1/analytics/hero-synergy-stats": return send(HEROES.flatMap((h) => HEROES.filter((e) => e.id > h.id).map((e) => ({ hero_id1: h.id, hero_id2: e.id, wins: 300 + Math.floor(rnd() * 200), matches_played: 800 }))));
    }
    res.writeHead(404); res.end("{}");
}).listen(port, () => console.log("mock deadlock api on", port));
