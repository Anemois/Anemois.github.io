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
    hero_type: ["assassin", "brawler", "marksman", "mystic"][i % 4], complexity: 1 + (i % 3), tags: ["Initiator", "#Citadel_Token"],
    description: { role: `Test hero ${i + 1} dives in.` },
    images: { icon_image_small_webp: "", icon_hero_card_webp: "" },
    items: { signature1: `ab_${i}_1`, signature2: `ab_${i}_2`, signature3: `ab_${i}_3`, signature4: `ab_${i}_4` },
}));
// four abilities per hero, listed with the items like the real asset list
const ABILITIES = HEROES.flatMap((h, i) => [1, 2, 3, 4].map((k) => ({ id: 5000 + i * 4 + k, type: "ability", class_name: `ab_${i}_${k}`, name: `Ability ${h.id}.${k}` })));
const RESIST = {
    1: { BulletResist: { value: "18", provided_property_type: "MODIFIER_VALUE_BULLET_ARMOR_DAMAGE_RESIST", usage_flags: ["IntrinsicallyProvidedInAbility"] } },
    5: { ArmorUp: { value: 20, provided_property_type: "MODIFIER_VALUE_BULLET_ARMOR_DAMAGE_RESIST" } },
    4: { TechResist: { value: "15", provided_property_type: "MODIFIER_VALUE_TECH_RESIST" } },
    10: { TechResist: { value: "18", provided_property_type: "MODIFIER_VALUE_TECH_RESIST" } },
    16: { TechResist: { value: "20", provided_property_type: "MODIFIER_VALUE_TECH_RESIST", usage_flags: ["ConditionallyApplied"] } },
    19: { TechResist: { value: "8", provided_property_type: "MODIFIER_VALUE_TECH_RESIST" } },
};
// the crowd control answers by their shop names (Debuff Reducer, Dispel Magic, Unstoppable)
const NAMED = { 45: "Debuff Reducer", 46: "Dispel Magic", 47: "Unstoppable" };
const ITEMS = Array.from({ length: 60 }, (_, i) => ({
    id: 1000 + i, type: "upgrade", name: NAMED[i] || `Test Item ${i + 1}`, item_slot_type: ["weapon", "vitality", "spirit"][i % 3],
    item_tier: 1 + (i % 4), cost: [800, 1600, 3200, 6400][i % 4], shopable: true,
    description: { desc: `<span>Test item ${i + 1} does a <b>thing</b>.</span>` },
    // a few items give bullet or spirit resist, written as the real asset list does (one only under a
    // condition, one too small to count)
    ...(RESIST[i] ? { properties: RESIST[i] } : {}),
})).concat([
    // these must be dropped by fetchAssets: unreleased, and a Street Brawl tier 5
    { id: 1900, type: "upgrade", name: "upgrade_secret", item_slot_type: "spirit", item_tier: 2, cost: 1600, shopable: true },
    { id: 1901, type: "upgrade", name: "Legend Item", item_slot_type: "spirit", item_tier: 5, cost: 9999, shopable: false },
]);
// Valve's damage matrix for a mock match: lethal damage (stat_type 4) before each death from its
// killer, guns for even killer slots and abilities for odd ones, listed under the group and again under
// an exact source as the real data does, a little from troopers (slot 0), and plain damage (stat_type
// 0) that the page must not read as lethal. Cumulative and right-aligned to sample_time_s.
function damageMatrix(m) {

    const times = Array.from({ length: Math.floor(m.duration_s / 180) }, (_, k) => (k + 1) * 180);
    const source_details = { stat_type: [4, 4, 4, 4, 4, 0, 6, 6, 6], source_name: ["Bullet", "Ability", "citadel_weapon_mock", "ability_mock", "Bullet", "Ability",
        "Citadel_Graph_CrowdControl_Stun", "Citadel_Graph_CrowdControl_Root", "Citadel_Graph_CrowdControl_Slow"] };
    const dealers = new Map();
    const add = (dealer, src, target, deathTimes, amount) => {

        if(!dealers.has(dealer))
            dealers.set(dealer, new Map());
        const by = dealers.get(dealer);
        const key = src + ":" + target;
        const arr = by.get(key) || { src, target, damage: times.map(() => 0) };
        times.forEach((t, i) => { arr.damage[i] += deathTimes.filter((d) => d <= t).length * amount; });
        by.set(key, arr);

    };
    const most = m.players.reduce((b, p, j) => (p.deaths > m.players[b].deaths ? j : b), 0);
    m.players.forEach((p, j) => {

        for(let k = 0; k < p.deaths; k++) {

            const t = 200 + k * 240 + (j % 6) * 4, killer = ((j + 6 + k) % 12) + 1;
            const gun = killer % 2 === 0;
            add(killer, gun ? 0 : 1, j + 1, [t], 1200);
            add(killer, gun ? 2 : 3, j + 1, [t], 1200);
            add(killer, gun ? 1 : 0, j + 1, [t], 300);
            add(0, 4, j + 1, [t], 150);
            add(killer, 5, j + 1, [t], 5000);
            // crowd control in milliseconds: a stun and a slow around every death, and the player who
            // died most is stunned and rooted far more than the rest
            add(killer, 6, j + 1, [t], j === most ? 9000 : 1500);
            add(killer, 8, j + 1, [t], 4000);
            if(j === most)
                add(killer, 7, j + 1, [t], 4000);

        }

    });
    // right-aligned: drop the leading zeros of each series, as the real data may start late
    const trim = (d) => { const i = d.findIndex((v) => v > 0); return i < 0 ? [] : d.slice(Math.max(0, i - 1)); };
    return { sample_time_s: times, source_details, damage_dealers: [...dealers].map(([slot, by]) => ({
        ...(slot ? { dealer_player_slot: slot } : {}),
        damage_sources: [...by.values()].map((x) => ({ source_details_index: x.src, damage_to_players: [{ target_player_slot: x.target, damage: trim(x.damage) }] })),
    })) };

}


const DLNS = [1049966963, 244109796, 298305257, 87241154];
const NOW = Number(process.env.NOW) || Math.floor(Date.now() / 1000);
// the patch notes, as the game's forum had them whole
const PATCHES = [{ title: "Gameplay Update - 12-01-2026", pub_date: new Date((NOW - 43200) * 1000).toISOString(), link: "https://forums.playdeadlock.com/threads/1/",
    content_encoded: "<p>[ Heroes ]</p><ul><li>Test Hero 3: Ability 3.2 cooldown reduced from 20s to 18s</li><li>Test Hero 4: base health +20</li></ul><p>[ Items ]</p><ul><li>Test Item 2: cost reduced</li></ul>" },
    { title: "Gameplay Update - 11-20-2026", pub_date: new Date((NOW - 20 * 86400) * 1000).toISOString(), link: "https://forums.playdeadlock.com/threads/0/", content_encoded: "<p>[ Items ]</p><ul><li>Test Item 5: cost raised</li></ul>" },
    // fourteen older ones, so the typewriter's pile shows its fifteen and leaves the last out
    ...Array.from({ length: 14 }, (_, i) => ({ title: `Gameplay Update - old ${i + 1}`, pub_date: new Date((NOW - (30 + i * 7) * 86400) * 1000).toISOString(),
        link: i === 0 ? "https://evil.example.com/x" : `https://forums.playdeadlock.com/threads/old-${i}/`, content_encoded: `<p>[ General ]</p><ul><li>Map: change number ${i + 1}</li><li>Souls: tweak &amp; more</li></ul>` }))];

// 400 ranked matches over the last 10 days, then 120 older ones reaching 60 days back.
const MATCHES = [];
const startOf = (i) => (i < 120 ? NOW - 10 * 86400 - (120 - i) * 36000 : NOW - (520 - i) * 2000);
for(let i = 0; i < 520; i++) {
    const heroes = [...HEROES].sort(() => rnd() - 0.5).slice(0, 12);
    const win = rnd() < 0.5 ? "Team0" : "Team1";
    const players = heroes.map((h, j) => {
        const team = j < 6 ? "Team0" : "Team1";
        const badge = rnd() < 0.15 ? 116 : pick([105, 111, 113, 114, 115]);
        const acct = j === 0 ? DLNS[0] : rnd() < 0.05 ? pick(DLNS.slice(1)) : 10_000_000 + Math.floor(rnd() * 5000);
        // the tested player (j 0) always buys two big items fourth and sixth, a core build for the Builds tab
        const core = j === 0 ? [1002, 1003] : [];
        const picks = [...ITEMS].sort(() => rnd() - 0.5).slice(0, 9).map((it) => it.id).filter((id) => !core.includes(id)).slice(0, 9 - core.length);
        if(core.length) picks.splice(3, 0, core[0]), picks.splice(5, 0, core[1]);
        const buys = picks.map((item_id, k) => ({ item_id, game_time_s: 60 + k * 150, sold_time_s: k < 2 && rnd() < 0.5 ? 1200 : 0 }));
        return {
            match_id: 110_000_000 + i, account_id: acct, team, hero_id: h.id, won: team === win, kills: Math.floor(rnd() * 15),
            deaths: Math.floor(rnd() * 10), assists: Math.floor(rnd() * 20), net_worth: 20000 + Math.floor(rnd() * 30000),
            assigned_lane: [1, 1, 4, 4, 6, 6][j % 6], last_hits: 200, denies: 10,
            player_rank_initial_display_rank: badge, upgrades: buys, start_time: startOf(i),
        };
    });
    MATCHES.push({ match_id: 110_000_000 + i, start_time: startOf(i), duration_s: 1800 + Math.floor(rnd() * 900), average_badge: 112, winning_team: win, match_mode: "Ranked", players });
}

function matchesWhere(w, p) {
    if(w.match_id?.gt != null && p.match_id <= w.match_id.gt) return false;
    if(w.start_time?.gte != null && p.start_time < w.start_time.gte) return false;
    if(w.start_time?.lt != null && p.start_time >= w.start_time.lt) return false;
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

// The player page mixes modes: every fifth game is street brawl, the next one standard, the rest ranked.
const modesOf = (id) => (id % 5 === 0 ? { game_mode: "StreetBrawl", match_mode: "Unranked" } : id % 5 === 1 ? { game_mode: "Normal", match_mode: "Unranked" } : { game_mode: "Normal", match_mode: "Ranked" });
const NUM = { Normal: 1, StreetBrawl: 4, Unranked: 1, Ranked: 4 };


// one build as the game saves it
function buildOf(bid) {

    const hero = Math.floor(bid / 1000), ids = ITEMS.map((i) => i.id);
    // the skill order: four unlocks (currency 2), then upgrades costing 1, 2 and 5 points
    // (currency 1); an ability that isn't the hero's and a refund (+1) must be left out
    const ab = ABILITIES.filter((x) => x.class_name.startsWith(`ab_${hero - 1}_`)).map((x) => x.id);
    const step = (a, type, delta) => ({ ability_id: a, currency_type: type, delta, annotation: null });
    const ability_order = { currency_changes: [...ab.map((a) => step(a, 2, -1)), step(ab[1], 1, -1), step(ab[1], 1, -2), step(999999, 1, -1), step(ab[0], 1, -1),
        step(ab[0], 1, 1), step(ab[1], 1, -5), step(ab[2], 1, -1)] };
    return { hero_id: hero, hero_build_id: bid, author_account_id: bid % 2 ? 1049966963 : 22, name: `Test build ${bid % 1000}`, version: 4, last_updated_timestamp: NOW - 86400,
        details: { mod_categories: [{ name: "#Citadel_HeroBuilds_EarlyGame", mods: ids.slice(0, 5).map((a) => ({ ability_id: a })) }, { name: "Mid game, a long category name that wraps", mods: ids.slice(5, 11).map((a) => ({ ability_id: a })) },
            { name: "", mods: [...ids.slice(11, 15).map((a) => ({ ability_id: a })), { ability_id: 999999 }] }], ability_order } };

}


// what fell in every match, and to whom
const FELL = { objectives: [{ team: 1, team_objective_id: 3, destroyed_time_s: 700 }, { team: 0, team_objective_id: 4, destroyed_time_s: 1300 }], mid_boss: [{ team_killed: 1, team_claimed: 0, destroyed_time_s: 1500 }] };

// The player's questions of the office (next/data/playerask.js), each under a name of its own: only the
// fields asked for come back, null for one this file doesn't make, the history's modes by name as GraphQL has them.
const NAMES = { game_mode: { 1: "Normal", 4: "StreetBrawl" }, match_mode: { 1: "Unranked", 4: "Ranked" }, player_team: ["Team0", "Team1"], player_match_outcome: { 1: "Win", 2: "Loss" } };
function playerQuestions(query, full) {

    const out = {}, ok = (f, v) => Object.entries(f).every(([op, x]) => (op === "eq" ? v === x : op === "in" ? x.includes(v) : op === "gt" ? v > x : op === "lt" ? v < x : false));
    for(const [, name, what, where, limit, fields] of query.matchAll(/(\w+): (match_history|match_players|matches)\(where: (\{.*?\}), (?:order_by: START_TIME, order_direction: DESC, )?limit: (\d+)\) \{ ((?:[^{}]|\{[^{}]*\})*) \}/gs)) {

        const w = JSON.parse(where.replace(/([{,]\s*)(\w+)\s*:/g, '$1"$2":'));
        // what fell in a game: the same for each, as in a match's own record below
        const rows = what === "matches" ? MATCHES.map((m) => ({ ...m, ...FELL })) : what === "match_history" ? MATCHES.flatMap((m) => m.players.map((p) => historyOf(m, p.account_id))).map((r) => ({ ...r, ranked_display_badge: 114, ...Object.fromEntries(Object.entries(NAMES).map(([k, to]) => [k, to[r[k]]])) }))
            : MATCHES.flatMap((m) => m.players.map((p, j) => full(m, p, j)));
        const keys = fields.replace(/\{[^{}]*\}/g, "").trim().split(/\s+/);
        out[name] = rows.filter((r) => Object.entries(w).every(([k, f]) => ok(f, r[k]))).sort((x, y) => y.start_time - x.start_time).slice(0, Number(limit)).map((r) => Object.fromEntries(keys.map((k) => [k, r[k] ?? null])));

    }
    return { data: out };

}


// one line of a player's match history, as /v1/players/<id>/match-history gives it
function historyOf(m, id) {

    const p = m.players.find((x) => x.account_id === id);
    return { account_id: id, match_id: m.match_id, hero_id: p.hero_id, start_time: m.start_time, game_mode: NUM[modesOf(m.match_id).game_mode], match_mode: NUM[modesOf(m.match_id).match_mode], player_team: p.team === "Team0" ? 0 : 1,
        player_kills: p.kills, player_deaths: p.deaths, player_assists: p.assists, denies: 10, net_worth: p.net_worth, last_hits: 200, match_duration_s: m.duration_s,
        match_result: m.winning_team === "Team0" ? 0 : 1, player_match_outcome: p.won ? 1 : 2,
        // the rank after a ranked game (114); in Eternus the one they came with, which GraphQL doesn't know to say
        ...(modesOf(m.match_id).match_mode === "Ranked" ? { ranked_display_badge: p.player_rank_initial_display_rank >= 111 ? p.player_rank_initial_display_rank : 114, ranked_delta: p.won ? 120 : -110 }
            : { ranked_display_badge: null, ranked_delta: null }) };

}


function graphql({ query }) {
    // many builds in one call, each under a name of its own
    if(query.includes("hero_builds("))
        return { data: Object.fromEntries([...query.matchAll(/(\w+): hero_builds\(where: \{build_id: (\d+)/g)].map(([, name, id]) => [name, [{ hero_build: buildOf(Number(id)) }]])) };
    const variables = parseArgs(query);
    // the player page: one player's detailed rows, then everyone in their newest lobbies
    const full = (m, p, j) => ({ ...p, duration_s: m.duration_s, average_badge: m.average_badge, ...modesOf(m.match_id), player_slot: j + 1,
        max_player_damage: 15000 + ((p.hero_id * 977 + p.match_id) % 12000), max_player_damage_taken: 18000, max_boss_damage: 2000 + (p.match_id % 5000), max_player_healing: 2000, steam: { personaname: `Player ${p.account_id}` },
        max_shots_hit: 900, max_shots_missed: 1100, max_hero_bullets_hit: 500, max_hero_bullets_hit_crit: 90, max_gold_neutral_creep: 6000, max_gold_lane_creep: 9000,
        max_gold_player: 7000, max_gold_boss: 2500, max_gold_treasure: 900, max_gold_death_loss: 2500, mvp_rank: p.match_id % 7 === 0 ? 1 : 3,
        death_details: Array.from({ length: p.deaths }, (_, k) => ({ game_time_s: 200 + k * 250, killer_player_slot: ((j + 6 + k) % 12) + 1 })),
        slot_hero_ids: [0, ...m.players.map((x) => x.hero_id)],
        stats: [180, 360, 540, 720, 1200, 1800].map((t) => ({ time_stamp_s: t, net_worth: t * (8 + (p.match_id + p.hero_id) % 5) * (p.won ? 1.2 : 1), kills: 1, deaths: 1, assists: 1, creep_kills: t / 12 })) });
    if(/\w: match_(history|players)\(/.test(query))
        return playerQuestions(query, full);
    // the lobby query asks for stats (and death_details too), the player's own rows only for death_details
    if(query.includes("stats {")) {
        const ids = new Set(variables.ids);
        const rows = MATCHES.filter((m) => ids.has(m.match_id)).flatMap((m) => m.players.map((p, j) => full(m, p, j)));
        return { data: { match_players: rows } };
    }
    if(query.includes("death_details")) {
        const id = variables.w.account_id?.eq;
        const rows = MATCHES.filter((m) => m.players.some((p) => p.account_id === id)).reverse().slice(0, variables.n)
            .map((m) => { const j = m.players.findIndex((p) => p.account_id === id); const r = full(m, m.players[j], j); delete r.stats; return r; });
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
    // at a fixed moment the same question always has the same answer, whatever was asked before (a clock's second in it doesn't count)
    if(process.env.NOW)
        seed = [...url.pathname, ...url.search.replace(/min_unix_timestamp=\d+/, ""), ...body].reduce((h, c) => (h * 31 + c.codePointAt(0)) % 2147483646, 7) + 1;
    switch(url.pathname) {
        case "/v1/assets/heroes": return send(HEROES);
        case "/v1/assets/items": return send([...ITEMS, ...ABILITIES]);
        case "/v1/graphql": return send(graphql(JSON.parse(body)));
        case "/v1/analytics/hero-stats": return send(url.searchParams.get("bucket") === "start_time_day"
            ? HEROES.flatMap((h) => Array.from({ length: 28 }, (_, d) => ({ hero_id: h.id, bucket: NOW - NOW % 86400 - (27 - d) * 86400, wins: 300 + ((h.id * 7 + d) % 60), losses: 0, matches: 600 })))
            : heroStats());
        // builds players picked when the game started, with their results; the pro query (account_ids) gets fewer games
        case "/v1/analytics/hero-build-stats": {
            // as the real API: with no hero_ids every hero's rows, each the same as when asked alone; later heroes have better records
            const pro = url.searchParams.has("account_ids"), ids = url.searchParams.has("hero_ids") ? [Number(url.searchParams.get("hero_ids"))] : HEROES.map((h) => h.id);
            return send(ids.flatMap((id) => [[1, 61, 40, 30], [2, 52, 48, 20], [3, 70, 75, 41], [4, 6, 9, 2]].map(([k, w, l, n]) => {
                const bonus = id * 6;
                return { hero_id: id, hero_build_id: id * 1000 + k + (pro ? 10 : 0), bucket: 0,
                    wins: (pro ? Math.round(w / 6) : w) + (w > l ? bonus : 0), losses: pro ? Math.round(l / 6) : l, matches: (pro ? Math.round(w / 6) + Math.round(l / 6) : w + l) + (w > l ? bonus : 0), players: n };
            })));
        }
        case "/v1/builds": return send([{ hero_build: buildOf(Number(url.searchParams.get("build_id"))) }]);
        case "/v1/analytics/ability-order-stats": {
            const id = Number(url.searchParams.get("hero_id")), a = ABILITIES.filter((x) => x.class_name.startsWith(`ab_${id - 1}_`)).map((x) => x.id);
            const order = [a[0], a[1], a[2], a[3], a[0], a[0], a[1], a[2], a[0], a[3], a[1], a[2]];
            return send([{ abilities: order, avg_upgrade_times_s: order.map((_, i) => i * 120), wins: 900, losses: 800, matches: 1700, players: 1500 },
                { abilities: [...order].reverse(), avg_upgrade_times_s: order.map((_, i) => i * 120), wins: 700, losses: 500, matches: 1200, players: 1100 }]);
        }
        case "/v1/patches": return send(PATCHES);
        // both feeds: the same posts whole, as Steam has them; the forum's card for one of them, and one of its own, cut off after some lines
        case "/v2/patches": return send([...PATCHES.map(({ content_encoded, link, ...p }, i) => ({ source: "steam", ...p, link: link.replace(/^https:\/\/forums.*threads/, "https://store.steampowered.com/news/app/1422450/view"),
                content: i === 6 ? content_encoded.replace("</ul>", Array.from({ length: 70 }, (_, k) => `<li>Test Hero ${1 + k % 9}: Ability ${k % 4 + 1} - Damage increased from ${k} to ${k + 5}</li>`).join("") + "</ul>") : content_encoded })),
            { source: "forum", title: "12-01-2026", pub_date: new Date((NOW - 40000) * 1000).toISOString(), link: "https://forums.playdeadlock.com/threads/1/", content: `<div data-url="https://store.steampowered.com/news/app/1422450/view/1/">Deadlock - Gameplay Update - Steam News</div><div>store.steampowered.com</div>` },
            { source: "forum", title: "04-10-2025 Update", pub_date: new Date((NOW - 400 * 86400) * 1000).toISOString(), link: "https://forums.playdeadlock.com/threads/2/",
                content: `<h3>Deadlock - Minor Update - 04-10-2025 - Steam News</h3><div>[ General ] - Map: smaller - Test Hero 2: Ability 1 cooldown reduced from 9s to 8s - Test Item 3:...</div><div>store.steampowered.com</div>` }]);
        case "/v1/analytics/hero-ban-stats": return send(HEROES.map((h) => ({ hero_id: h.id, bucket: 0, bans: Math.floor(rnd() * 900), matches: 4000 })));
        case "/v1/analytics/item-stats": return send(url.searchParams.get("bucket") === "hero"
            // Eternus lobbies buy each item 3 minutes sooner, so the match analysis can be seen to use them
            ? HEROES.flatMap((h) => ITEMS.slice(0, 40).map((i) => ({ item_id: i.id, bucket: h.id, wins: 400 + ((h.id + i.id) % 90), losses: 0, matches: 800,
                avg_buy_time_s: 200 + (i.id % 40) * 60 - (Number(url.searchParams.get("min_average_badge")) >= 111 ? 180 : 0) })))
            : url.searchParams.get("bucket") === "game_time_min"
            ? ITEMS.flatMap((i) => Array.from({ length: 30 }, (_, m) => ({ item_id: i.id, bucket: m, wins: Math.floor((40 - m) * 10), losses: 0, matches: 600 })))
            // with max_bought_at_s, only the buys by then (the buy-time fractions on the Souls tab): more the later it is
            : url.searchParams.has("max_bought_at_s")
            ? ITEMS.map((i) => ({ item_id: i.id, bucket: 0, wins: 500, losses: 500, matches: Math.round(2000 * Math.min(1, Math.max(0, (Number(url.searchParams.get("max_bought_at_s")) - 300) / 1800))), avg_buy_time_s: 600 }))
            : ITEMS.map((i) => ({ item_id: i.id, bucket: 0, wins: 2000, losses: 2000, matches: 2000 + Math.floor(rnd() * 4000), avg_buy_time_s: 600 + rnd() * 900 })));
        case "/v1/analytics/hero-counter-stats": return send(HEROES.flatMap((h) => HEROES.filter((e) => e.id !== h.id).map((e) => ({ hero_id: h.id, enemy_hero_id: e.id, wins: 300 + Math.floor(rnd() * 200), matches_played: 800 }))));
        case "/v1/analytics/hero-synergy-stats": return send(HEROES.flatMap((h) => HEROES.filter((e) => e.id > h.id).map((e) => ({ hero_id1: h.id, hero_id2: e.id, wins: 300 + Math.floor(rnd() * 200), matches_played: 800 }))));
        case "/v1/analytics/player-stats/metrics": {
            // like the real API: street brawl games have no average badge to filter on
            if(url.searchParams.get("game_mode") === "street_brawl" && url.searchParams.has("min_average_badge")) { res.writeHead(400); return res.end("{}"); }
            // typical single-game spreads per hero, shaped like the API's percentiles
            const spread = (mid) => Object.fromEntries([["avg", mid], ["std", mid / 3], ...[1, 5, 10, 25, 50, 75, 90, 95, 99].map((l) => ["percentile" + l, mid * (0.3 + l / 70)])]);
            return send(HEROES.map((h) => ({ bucket: h.id, player_damage_per_min: spread(600), kills_plus_assists: spread(16), deaths: spread(6), net_worth_per_min: spread(1100),
                last_hits: spread(190), boss_damage_per_min: spread(110), player_healing_per_min: spread(70), accuracy: spread(0.42), crit_shot_rate: spread(0.16) })));
        }
        case "/api.php": {
            // the Deadlock wiki: pictures for the first ten items; the Items page uses "(item)" for item 3
            if(url.searchParams.get("action") === "parse") return send({ parse: { images: ["Test_Item_1.png", "Test_Item_3_(item).png"] } });
            const titles = (url.searchParams.get("titles") || "").split("|");
            return send({ query: { normalized: titles.filter((t) => t.includes("_")).map((t) => ({ from: t, to: t.replace(/_/g, " ") })),
                pages: Object.fromEntries(titles.map((t, i) => [String(-1 - i), /Test Item ([1-9]|10)( \(item\))?\.png$/.test(t) ? { title: t, imageinfo: [{ url: `https://cdn.deadlock.wiki/${t.slice(5).replace(/ /g, "_")}` }] } : { title: t, missing: "" }])) } });
        }
        case "/v1/players/steam-search": return send([{ account_id: DLNS[0], personaname: "Test Pro", avatar: "", avatarmedium: "", last_team_avg_badge: 114, matches_played_last_30d: 37 }]);
        case "/v1/players/steam": return send(url.searchParams.get("account_ids").split(",").map((id) => ({ account_id: Number(id), personaname: `Player ${id}`, avatar: "", profileurl: "https://steamcommunity.com/profiles/x" })));
        // current ranks as the real list answers (badge 0 = no rank): account 22 is Eternus 4
        case "/v1/players/rank": return send(url.searchParams.get("account_ids").split(",").map((id) => ({ account_id: Number(id), badge: Number(id) === 22 ? 114 : 0, rank: 0, subrank: 0 })));
        case "/v1/players/hero-stats": return send(HEROES.slice(0, 6).map((h, i) => ({ account_id: DLNS[0], hero_id: h.id, matches_played: 20 - i, wins: 11, time_played: (20 - i) * 1800,
            kills: 100, deaths: 80, assists: 150, networth_per_min: 1100, damage_per_min: 700, last_hits_per_min: 7, accuracy: 0.45, crit_shot_rate: 0.18, mvp_rank_counts: [3, 2, 1], mvp_rated_matches: 20 - i, last_played: NOW - i * 3600 })));
    }
    const lb = url.pathname.match(/^\/v1\/leaderboard\/(\w+)(?:\/(\d+))?$/);
    if(lb)
        return send({ entries: Array.from({ length: 150 }, (_, i) => ({ account_name: `Leader ${i + 1}`, possible_account_ids: i === 0 ? [DLNS[0]] : i % 7 ? [20_000_000 + i] : [1, 2], rank: i + 1, top_hero_ids: [1 + (i % 30), 1 + ((i + 3) % 30)] })) });
    const md = url.pathname.match(/^\/v1\/matches\/(\d+)\/metadata$/);
    if(md) {
        const m = MATCHES.find((x) => x.match_id === Number(md[1]));
        if(!m) { res.writeHead(404); return res.end("{}"); }
        // as real metadata (Dec 21 sample): no average_badge, 0 in the team averages, and
        // abandon_match_time_s 0 for everyone who stayed; the rank is in each player's player_rank_data
        return send({ match_info: { match_id: m.match_id, start_time: m.start_time, duration_s: m.duration_s, match_mode: 4, game_mode: 1, winning_team: m.winning_team === "Team1" ? 1 : 0,
            average_badge_team0: 0, average_badge_team1: 0,
            ...FELL,
            // positions every 5 s: each team in a loose line on its own side, the last hero of each far out
            // the last hero's path starts 30 s late (deadlock-api: a path can start late), so the page must
            // line it up with that hero's deaths; health is 0 from the sample after each death until respawn
            match_paths: { interval_s: 5, x_resolution: 16383, y_resolution: 16383, paths: m.players.map((p, j) => {

                const late = j === 11 ? 6 : 0, n = Math.ceil(m.duration_s / 5) + 1 - late;
                const health = Array(n).fill(600);
                for(let k = 0; k < p.deaths; k++)
                    for(let i = Math.floor((200 + k * 240 + (j % 6) * 4) / 5) + 1 - late, end = i + Math.ceil(Math.min(90, 8 + k * 9) / 5); i < end && i < n; i++)
                        if(i >= 0)
                            health[i] = 0;
                return { player_slot: j + 1, x_min: -10000, x_max: 10000, y_min: -10000, y_max: 10000, health,
                    // deadlock-api writes 0, 0 as the position at 0 health
                    x_pos: health.map((v) => (v ? Math.round(16383 * (0.5 + (p.team === "Team1" ? 0.2 : -0.2) + (j % 6 === 5 ? 0.25 : (j % 6) * 0.02) * (p.team === "Team1" ? 1 : -1))) : 0)),
                    y_pos: health.map((v) => (v ? 8191 : 0)),
                    // what each hero is doing every 5 s: a repeating minute, more farming for lower slots
                    combat_type: Array.from({ length: n }, (_, i) => { const k = (i + late + j) % 12; return k < 4 + (j % 3) ? 2 : k < 7 ? 3 : k < 9 ? 1 : 0; }) };

            }) },
            damage_matrix: damageMatrix(m),
            players: m.players.map((p, j) => ({ account_id: p.account_id, player_slot: j + 1, team: p.team === "Team1" ? 1 : 0, hero_id: p.hero_id, assigned_lane: p.assigned_lane, kills: p.kills, deaths: p.deaths, assists: p.assists, abandon_match_time_s: 0,
                // the final net worth carries on the samples' pace to the end (the last sample is before it)
                net_worth: Math.round((m.duration_s / 180) * (1000 + j * 40) * (1 + (p.won ? 0.05 : 0) * Math.max(0, m.duration_s / 180 - 4))), level: 20, last_hits: 200, denies: 10, player_rank_data: { initial_display_rank: p.player_rank_initial_display_rank },
                // Valve's MVP picks (1 to 3 across the lobby, one on the losing side as in the real sample) and
                // accolades as real metadata has them: tiers -1 (none) to 2, Valve's own order, an unknown id
                mvp_rank: { 0: 1, 7: 2, 3: 3 }[j] ?? null,
                accolades: [{ accolade_id: 24, accolade_stat_value: 22985 + j, accolade_threshold_achieved: j % 3 === 0 ? 2 : 0 }, { accolade_id: 1, accolade_stat_value: 12, accolade_threshold_achieved: 1 },
                    { accolade_id: 99, accolade_stat_value: 5, accolade_threshold_achieved: 2 }, { accolade_id: 28, accolade_stat_value: 41, accolade_threshold_achieved: 0 },
                    ...(j === 2 ? [{ accolade_id: 15, accolade_stat_value: 1, accolade_threshold_achieved: 0 }] : []), { accolade_id: 11, accolade_stat_value: 119, accolade_threshold_achieved: -1 }],
                items: [...p.upgrades, { item_id: 5001, game_time_s: 30, sold_time_s: 0 }],
                // deaths in waves every ~4 minutes, a few seconds apart across the lobby, so they group into fights
                death_details: Array.from({ length: p.deaths }, (_, k) => ({ game_time_s: 200 + k * 240 + (j % 6) * 4, killer_player_slot: ((j + 6 + k) % 12) + 1, death_duration_s: Math.min(90, 8 + k * 9) })),
                // the winners pull ahead from the 12th minute on, so the match has a turning point
                // the second hero's lane goes badly (about 45% fewer souls by 9:00), so the Mistakes tab has a cost to draw
                stats: Array.from({ length: Math.floor(m.duration_s / 180) }, (_, k) => ({ time_stamp_s: (k + 1) * 180, net_worth: Math.round((k + 1) * (1000 + j * 40) * (1 + (p.won ? 0.05 : 0) * Math.max(0, k - 3)) * (j === 1 && k < 3 ? 0.55 : 1)), kills: k, assists: k, creep_kills: k * 10, possible_creeps: k * 14, denies: k,
                    deaths: Math.min(p.deaths, Math.max(0, Math.floor(((k + 1) * 180 - 200) / 240) + 1)),
                    player_damage: (k + 1) * (700 + j * 40), boss_damage: k * 200, player_healing: k * 50,
                    shots_hit: (k + 1) * 60, shots_missed: (k + 1) * (70 + j), hero_bullets_hit: (k + 1) * 30, hero_bullets_hit_crit: (k + 1) * (3 + (j % 4)), gold_lane_creep: k * 400, gold_neutral_creep: k * 300, gold_player: k * 200, gold_boss: k * 100, gold_treasure: 50,
                    gold_death_loss: 150 * Math.min(p.deaths, Math.max(0, Math.floor(((k + 1) * 180 - 200) / 240) + 1)) })) })) } });
    }
    const pm = url.pathname.match(/^\/v1\/players\/(\d+)\/(rank|match-history|mate-stats|enemy-stats)$/);
    if(pm) {
        const id = Number(pm[1]);
        if(pm[2] === "rank") return send({ badge: 114, rank: 11, subrank: 4 });
        if(pm[2] === "match-history") return send(MATCHES.filter((m) => m.players.some((p) => p.account_id === id)).reverse().map((m) => historyOf(m, id)));
        if(pm[2] === "mate-stats") return send([{ mate_id: 10000001, wins: 3, matches_played: 5, matches: [] }]);
        return send([{ enemy_id: 10000002, wins: 1, matches_played: 4, matches: [] }]);
    }
    res.writeHead(404); res.end("{}");
}).listen(port, () => console.log("mock deadlock api on", port));
