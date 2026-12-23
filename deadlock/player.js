// Player search (#/players) and one player's page (#/player/<account id>?tab=...). Everything
// here is fetched live from deadlock-api.com in the browser. Each game is scored against typical
// players of the same hero and rank (/v1/analytics/player-stats/metrics); playerstats.js does
// the sums and playerviews.js draws the tabs.
import { RANK_GROUPS, literal } from "./core.js";
import { esc, pct, num, day, href, img, rankImg, rankName, tabs, folder, card, empty } from "./ui.js";
import { analyse, distsByHero, isBrawl } from "./playerstats.js";
import { overviewTab, heroesTab, performanceTab, laningTab, analysisTab, economyTab, buildsTab } from "./playerviews.js";


const STEAM64 = 76561197960265728n;
const DETAIL_LIMIT = 100; // detailed games read per player
const LOBBY_LIMIT = 50; // of those, the newest ones read with all twelve players
const TABS = [
    { k: "overview", label: "Overview" }, { k: "heroes", label: "Heroes" }, { k: "performance", label: "Performance" },
    { k: "laning", label: "Laning" }, { k: "analysis", label: "Analysis" }, { k: "economy", label: "Economy" }, { k: "builds", label: "Builds" },
];
const MODES = [{ k: "all", label: "All modes" }, { k: "ranked", label: "Ranked" }, { k: "standard", label: "Standard" }, { k: "streetbrawl", label: "Street Brawl" }];
const RANGE_TABS = [{ k: "20", label: "Last 20" }, { k: "50", label: "Last 50" }, { k: "all", label: "Last 100" }];
const RESULT_TABS = [{ k: "all", label: "All" }, { k: "win", label: "Wins" }, { k: "loss", label: "Losses" }];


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
            ? `<div class="results">${list.map((p) => `<a class="result" href="${href("player/" + p.account_id)}">${img(p.avatarmedium || p.avatar)}<span><b>${esc(p.personaname)}</b><small>${p.last_team_avg_badge ? esc(rankName(p.last_team_avg_badge)) + " lobbies · " : ""}ID ${p.account_id}</small></span></a>`).join("")}</div>`
            : empty(`No players found for “${text}”. A Steam ID or profile link always works.`);

    }
    const pros = S.pro.players.filter((p) => p.name).slice(0, 12);
    return `<header class="dl-hero"><p class="kicker">Deadlock · player lookup</p><h1>Players</h1>` +
        `<form class="dl-search big" data-search="players"><input name="q" value="${esc(text)}" placeholder="Steam name, profile link or ID" autocomplete="off"><button>Search</button></form></header>` +
        results +
        (pros.length ? card("Pros this week", `<div class="results">${pros.map((p) => `<a class="result" href="${href("player/" + p.account_id)}"><span class="hs">${p.heroes.map(([h]) => img(L.H(h).icon, "")).join("")}</span><span><b>${esc(p.name)}</b><small>${num(p.games)} games · ${pct(p.wins / p.games, 0)} won</small></span></a>`).join("")}</div>`) : "");

}


// ------------------------------------------------------------ loading

const DETAIL_FIELDS = `match_id hero_id start_time duration_s game_mode match_mode assigned_lane won team player_slot average_badge
    kills deaths assists net_worth last_hits denies mvp_rank player_rank_initial_display_rank
    max_player_damage max_player_damage_taken max_boss_damage max_player_healing
    max_shots_hit max_shots_missed max_hero_bullets_hit max_hero_bullets_hit_crit
    max_gold_player max_gold_player_orbs max_gold_lane_creep max_gold_lane_creep_orbs max_gold_neutral_creep
    max_gold_neutral_creep_orbs max_gold_boss max_gold_boss_orb max_gold_treasure max_gold_denied max_gold_death_loss max_gold_assists
    death_details slot_hero_ids upgrades { item_id game_time_s }`;
const LOBBY_FIELDS = `match_id account_id team hero_id assigned_lane duration_s kills deaths assists net_worth last_hits
    player_slot death_details max_player_damage max_boss_damage max_player_healing
    stats { time_stamp_s net_worth kills deaths assists creep_kills }`;


// The player's newest games in full, and the newest of those with everyone in the lobby.
async function loadDetail(api, id) {

    const where = { account_id: { eq: id }, game_mode: { in: ["Normal", "StreetBrawl"] }, match_mode: { in: ["Ranked", "Unranked"] } };
    const d = await api.gql(`{ match_players(where: ${literal(where)}, order_by: START_TIME, order_direction: DESC, limit: ${DETAIL_LIMIT}) { ${DETAIL_FIELDS} } }`);
    const rows = (d.match_players || []).map((r) => ({ ...r, account_id: id, death_details: parseJson(r.death_details), slot_hero_ids: parseJson(r.slot_hero_ids) }));
    const ids = rows.slice(0, LOBBY_LIMIT).map((r) => r.match_id);
    const lobbies = {};
    if(ids.length) {

        const q = await api.gql(`{ match_players(where: {match_id: {in: ${literal(ids)}}}, limit: ${ids.length * 12}) { ${LOBBY_FIELDS} } }`).catch(() => ({}));
        for(const p of q.match_players || [])
            (lobbies[p.match_id] ||= []).push({ ...p, death_details: parseJson(p.death_details) });

    }
    return { rows, lobbies };

}


// JSON columns can come as text.
function parseJson(v) {

    if(typeof v !== "string")
        return v ?? null;
    try {

        return JSON.parse(v);

    }
    catch {

        return null;

    }

}


async function loadPlayer(ctx, id) {

    const { api } = ctx;
    return ctx.live(`player-${id}`, async () => {

        const [profile, rank, history, detail] = await Promise.all([
            api.get("/v1/players/steam", { account_ids: id }).then((r) => r[0] || null).catch(() => null),
            api.get(`/v1/players/${id}/rank`).catch(() => null),
            api.get(`/v1/players/${id}/match-history`).catch(() => []),
            loadDetail(api, id).catch(() => ({ rows: [], lobbies: {} })),
        ]);
        // typical players of every hero, in the player's rank range, over the last 30 days
        const badge = rank?.badge || 0;
        const group = RANK_GROUPS.find((g) => g.key !== "all" && badge >= g.min && badge <= g.max);
        // street brawl has no badges, so its typical players come from every rank
        const [metrics, brawl] = await Promise.all([
            api.get("/v1/analytics/player-stats/metrics", { bucket: "hero", game_mode: "normal", match_mode: "ranked,unranked", min_average_badge: group?.min, max_average_badge: group?.max }).catch(() => []),
            api.get("/v1/analytics/player-stats/metrics", { bucket: "hero", game_mode: "street_brawl", match_mode: "ranked,unranked" }).catch(() => []),
        ]);
        const [mates, enemies] = await Promise.all([
            api.get(`/v1/players/${id}/mate-stats`, { min_matches_played: 2 }).catch(() => []),
            api.get(`/v1/players/${id}/enemy-stats`, { min_matches_played: 2 }).catch(() => []),
        ]);
        const top = (list) => (list || []).slice().sort((a, b) => b.matches_played - a.matches_played).slice(0, 8);
        const m = top(mates), e = top(enemies);
        const ids = [...new Set([...m.map((x) => x.mate_id), ...e.map((x) => x.enemy_id)])];
        const profiles = ids.length ? await api.get("/v1/players/steam", { account_ids: ids }).catch(() => []) : [];
        return {
            profile, rank, group: group?.label || "all ranks", history: history || [], ...detail,
            dists: distsByHero(Array.isArray(metrics) ? metrics : []),
            brawl: distsByHero(Array.isArray(brawl) ? brawl : []),
            mates: m, enemies: e, names: Object.fromEntries((profiles || []).map((p) => [p.account_id, p])),
        };

    });

}


// ------------------------------------------------------------ drawing

// Penalised players lose even when their team won (player_match_outcome 2-4); 0 means unknown.
// Which of the four modes a game is: street brawl, or a normal game that is ranked or standard.
// GraphQL rows name the modes, match-history numbers them (match_mode 4 ranked, 1 unranked).
export function modeOf(m) {

    if(![1, 4, "Ranked", "Unranked"].includes(m.match_mode))
        return null;
    if(isBrawl(m))
        return "streetbrawl";
    return m.match_mode === 4 || m.match_mode === "Ranked" ? "ranked" : "standard";

}


export const wonHist = (m) => (m.player_match_outcome === 1 ? true : m.player_match_outcome >= 2 && m.player_match_outcome <= 4 ? false : m.match_result === m.player_team);


export async function playerView(ctx, idText, q) {

    const { S, L } = ctx;
    const id = Number(idText);
    if(!id)
        return { redirect: href("players", { q: idText }) };
    const tab = TABS.some((t) => t.k === q.tab) ? q.tab : "overview";
    // "unranked" was the old name for standard
    const mode = q.mode === "unranked" ? "standard" : MODES.some((m) => m.k === q.mode) ? q.mode : "all";
    const range = ["20", "all"].includes(q.range) ? q.range : "50";
    const result = ["win", "loss"].includes(q.result) ? q.result : "all";
    const heroPick = q.hero ? Number(q.hero) : null;
    const state = { tab, mode, range, result, hero: q.hero };
    const link = (extra) => {

        const s = { ...state, ...extra };
        return href("player/" + id, { tab: s.tab === "overview" ? null : s.tab, mode: s.mode === "all" ? null : s.mode, range: s.range === "50" ? null : s.range, result: s.result === "all" ? null : s.result, hero: s.hero || null });

    };
    const P = await loadPlayer(ctx, id);

    const p = P.profile;
    const badge = P.rank?.badge || 0;
    const last = P.history[0];
    const head = `<header class="dl-playerhead" data-case="${esc(p?.personaname || "Account " + id)}${badge ? ", " + esc(rankName(badge)) : ""}">${img(p?.avatarfull || p?.avatarmedium, "", "avatar")}<div>` +
        `<p class="kicker">Player · ID ${id}${last ? ` · last match ${esc(day(last.start_time))}` : ""}</p><h1>${esc(p?.personaname || "Account " + id)}</h1>` +
        `<p class="rankline">${rankImg(badge)} ${esc(rankName(badge))}${p?.profileurl && /^https:\/\//.test(p.profileurl) ? ` · <a href="${esc(p.profileurl)}">Steam profile</a>` : ""}</p></div></header>`;
    const nav = tabs(TABS, tab, (k) => link({ tab: k }), "ptabs");
    if(!P.history.length && !P.rows.length)
        return head + folder(nav, empty("No matches found for this account. Private match history or a new account looks like this."));

    // the games every tab works from, after the filters
    const modeOk = (m) => modeOf(m) && (mode === "all" || modeOf(m) === mode);
    const all = P.rows.filter(modeOk);
    const heroIds = [...new Set(all.map((r) => r.hero_id))].sort((a, b) => L.H(a).name.localeCompare(L.H(b).name));
    let rows = all.filter((r) => (heroPick == null || r.hero_id === heroPick) && (result === "all" || r.won === (result === "win")));
    rows = range === "all" ? rows : rows.slice(0, Number(range));
    const A = analyse(rows, { dists: P.dists, brawl: P.brawl, lobbies: P.lobbies, accountId: id });

    const hist = P.history.filter((m) => modeOk(m) && (heroPick == null || m.hero_id === heroPick) && (result === "all" || wonHist(m) === (result === "win")));

    const picker = `<select class="dl-select" data-nav aria-label="Hero"><option value="${link({ hero: null })}">All heroes</option>${heroIds.map((h) => `<option value="${link({ hero: h })}"${h === heroPick ? " selected" : ""}>${esc(L.H(h).name)}</option>`).join("")}</select>`;
    const filters = `<div class="dl-bar pfilters">` +
        `<select class="dl-select" data-nav aria-label="Mode">${MODES.map((m) => `<option value="${link({ mode: m.k })}"${m.k === mode ? " selected" : ""}>${m.label}</option>`).join("")}</select>` +
        `<span class="flabel">Range</span>${tabs(RANGE_TABS, range, (k) => link({ range: k }), "small")}` +
        `<span class="flabel">Result</span>${tabs(RESULT_TABS, result, (k) => link({ result: k }), "small")}` +
        picker + `<span class="count"><b>${A.scored.length}</b> of ${all.length} games scored</span></div>`;

    const env = { ctx, S, L, P, A, rows, hist, link, id, heroPick };
    const draw = { overview: overviewTab, heroes: heroesTab, performance: performanceTab, laning: laningTab, analysis: analysisTab, economy: economyTab, builds: buildsTab }[tab];
    const body = rows.length ? await draw(env) : empty("No games match these filters.");
    return head + folder(nav, filters + body + (tab === "overview" ? peopleCard(P) : ""));

}


function peopleCard(P) {

    const list = (rows, key) => (rows.length
        ? `<ol class="mlist">${rows.map((r) => `<li>${img(P.names[r[key]]?.avatar)}<a class="nm" href="${href("player/" + r[key])}">${esc(P.names[r[key]]?.personaname || "Account " + r[key])}</a><span class="v">${pct(r.wins / r.matches_played, 0)}</span><small>${num(r.matches_played)} games</small></li>`).join("")}</ol>`
        : empty("No one twice or more."));
    return `<div class="dl-cols even">${card("Played with", list(P.mates, "mate_id"))}${card("Played against <small>your win rate</small>", list(P.enemies, "enemy_id"))}</div>`;

}
