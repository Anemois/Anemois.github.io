// Finding players and loading one player's file, live from deadlock-api.com. Every answer says
// what failed, so the cabinet can tell "nobody by that name" from "the search is down", and the
// folder can say which part of a file is missing. No DOM.

const STEAM64 = 76561197960265728n;
export const SEARCH_LIMIT = 12;
export const DETAIL_LIMIT = 100; // detailed games read per player
export const LOBBY_LIMIT = 50; // of those, the newest ones read with all twelve players
export const PEOPLE_LIMIT = 8; // mates and rivals kept, most games first

// The rank ranges the typical players are compared within (badge = tier * 10 + subrank).
export const RANK_RANGES = [
    { key: "low", label: "Initiate to Ritualist", min: 11, max: 66 },
    { key: "mid", label: "Emissary to Phantom", min: 71, max: 96 },
    { key: "high", label: "Ascendant", min: 101, max: 106 },
    { key: "eternus", label: "Eternus", min: 111, max: 116 },
];


// What someone typed -> an account id, or null when it is a name to search for. Takes a
// SteamID64, a steamcommunity.com/profiles/ link, a SteamID3 ([U:1:123]) or a plain account id.
export function parseId(text) {

    const s = String(text ?? "").trim();
    const big = s.match(/steamcommunity\.com\/profiles\/(\d{17})/) || s.match(/^(\d{17})$/);
    if(big)
        return Number(BigInt(big[1]) - STEAM64);
    const small = s.match(/^\[?U:1:(\d+)\]?$/i) || s.match(/^(\d{1,10})$/);
    return small ? Number(small[1]) : null;

}


// {a: {gte: 1}, b: ["x"]} -> GraphQL text; queries are written out in full, without variables
export function literal(v) {

    if(Array.isArray(v))
        return "[" + v.map(literal).join(",") + "]";
    if(v && typeof v === "object")
        return "{" + Object.entries(v).map(([k, x]) => k + ":" + literal(x)).join(",") + "}";
    return JSON.stringify(v);

}


// One search hit, as a folder tab shows it.
const folderOf = (p) => ({
    id: p.account_id,
    name: p.personaname || `Account ${p.account_id}`,
    avatar: p.avatarmedium || p.avatar || "",
    badge: p.last_team_avg_badge || 0, // average rank of their last team, 0 when unknown
});


// -> { kind: "id", id }          the text was an id or a link: open that file directly
//    { kind: "found", players }  one folder per hit, as the API ranks them
//    { kind: "none" }            the search answered, with nobody
//    { kind: "failed", error }   the search did not answer
//    { kind: "empty" }           nothing typed
export async function findPlayers(api, text, { cache = null, limit = SEARCH_LIMIT } = {}) {

    const q = String(text ?? "").trim();
    if(!q)
        return { kind: "empty" };
    const id = parseId(q);
    if(id != null)
        return { kind: "id", id };
    const ask = () => api.get("/v1/players/steam-search", { search_query: q, limit });
    try {

        const list = await (cache ? cache.live(`search-${q}`, ask) : ask());
        const players = (Array.isArray(list) ? list : []).map(folderOf);
        return players.length ? { kind: "found", players } : { kind: "none" };

    }
    catch(error) {

        return { kind: "failed", error };

    }

}


// ------------------------------------------------------------ one player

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


// rows -> { hero id: row }: the typical player of each hero
const byHero = (rows) => Object.fromEntries((Array.isArray(rows) ? rows : []).filter((r) => r.bucket != null).map((r) => [r.bucket, r]));
const mostPlayed = (list) => (Array.isArray(list) ? list : []).slice().sort((a, b) => b.matches_played - a.matches_played).slice(0, PEOPLE_LIMIT);


// Loads every part of a player's file. Parts that fail are left empty and named in `missing`
// (profile, rank, history, games, lobbies, typical, typicalBrawl, mates, rivals, names).
export async function loadPlayer(api, id, { cache = null } = {}) {

    const run = async () => {

        const missing = [];
        // a part that fails gives `empty` and is named in missing
        const part = (name, promise, empty) => promise.catch(() => {

            missing.push(name);
            return empty;

        });

        const where = { account_id: { eq: id }, game_mode: { in: ["Normal", "StreetBrawl"] }, match_mode: { in: ["Ranked", "Unranked"] } };
        const [profiles, rank, history, detail] = await Promise.all([
            part("profile", api.get("/v1/players/steam", { account_ids: id }), []),
            part("rank", api.get(`/v1/players/${id}/rank`), null),
            part("history", api.get(`/v1/players/${id}/match-history`), []),
            part("games", api.gql(`{ match_players(where: ${literal(where)}, order_by: START_TIME, order_direction: DESC, limit: ${DETAIL_LIMIT}) { ${DETAIL_FIELDS} } }`), {}),
        ]);
        const games = (detail.match_players || []).map((r) => ({ ...r, account_id: id, death_details: parseJson(r.death_details), slot_hero_ids: parseJson(r.slot_hero_ids) }));

        // everyone in the newest games, the typical players of each hero at the player's rank
        // (street brawl has no ranks, so its typical players come from all of them), and the
        // people played with and against most
        const lobbyIds = games.slice(0, LOBBY_LIMIT).map((r) => r.match_id);
        const badge = rank?.badge || 0;
        const range = RANK_RANGES.find((g) => badge >= g.min && badge <= g.max) || null;
        const [lobbyRows, typical, typicalBrawl, mates, rivals] = await Promise.all([
            lobbyIds.length
                ? part("lobbies", api.gql(`{ match_players(where: {match_id: {in: ${literal(lobbyIds)}}}, limit: ${lobbyIds.length * 12}) { ${LOBBY_FIELDS} } }`), {})
                : {},
            part("typical", api.get("/v1/analytics/player-stats/metrics", { bucket: "hero", game_mode: "normal", match_mode: "ranked,unranked", min_average_badge: range?.min, max_average_badge: range?.max }), []),
            part("typicalBrawl", api.get("/v1/analytics/player-stats/metrics", { bucket: "hero", game_mode: "street_brawl", match_mode: "ranked,unranked" }), []),
            part("mates", api.get(`/v1/players/${id}/mate-stats`, { min_matches_played: 2 }), []),
            part("rivals", api.get(`/v1/players/${id}/enemy-stats`, { min_matches_played: 2 }), []),
        ]);
        const lobbies = {};
        for(const p of lobbyRows.match_players || [])
            (lobbies[p.match_id] ||= []).push({ ...p, death_details: parseJson(p.death_details) });

        const m = mostPlayed(mates), e = mostPlayed(rivals);
        const others = [...new Set([...m.map((x) => x.mate_id), ...e.map((x) => x.enemy_id)])];
        const named = others.length ? await part("names", api.get("/v1/players/steam", { account_ids: others }), []) : [];

        return {
            id,
            profile: profiles?.[0] || null,
            rank,
            range: range?.label || "all ranks",
            history: history || [],
            games,
            lobbies,
            typical: byHero(typical),
            typicalBrawl: byHero(typicalBrawl),
            mates: m,
            rivals: e,
            names: Object.fromEntries((named || []).map((p) => [p.account_id, p])),
            missing,
            // nothing to show: no games at all, and none of the calls for them failed
            noGames: !(history || []).length && !games.length && !missing.includes("history") && !missing.includes("games"),
        };

    };
    return cache ? cache.live(`player-${id}`, run) : run();

}
