// What a player's file asks deadlock-api.com for, and the answers in the shapes the sheets read. Each
// question names only the fields that are read: the API sends and counts no others. No DOM.
// When each is asked: dossier.js.

export const RECENT_LIMIT = 200; // games of the short list, a line each
export const DETAIL_LIMIT = 100; // detailed games read per player
export const BOUGHT_LIMIT = 50; // the newest ones the Builds sheet starts from: its usual range
export const LOBBY_LIMIT = 50; // of those, the newest ones read with all twelve players
export const PEOPLE_LIMIT = 8; // mates and rivals kept, most games first
const EVERY_GAME = 10000;

// a game in the match history: how it ended, as the older ones are counted; with the rank after it, as the
// climb draws it; and a line of the short list, both and more
const ENDED = "hero_id game_mode match_mode player_team match_result player_match_outcome";
const OLDER = `${ENDED} player_kills player_deaths player_assists net_worth match_duration_s`;
const RANKED = `match_id start_time ${ENDED} ranked_display_badge ranked_delta`;
const RECENT = `match_id start_time last_hits ranked_display_badge ranked_delta ${OLDER}`;
// the player's own row of a detailed game: what the scores and the souls ledger read
const GAME = `match_id hero_id start_time duration_s game_mode match_mode assigned_lane won team player_slot average_badge
    kills deaths assists net_worth last_hits mvp_rank player_rank_initial_display_rank max_player_damage max_boss_damage max_player_healing
    max_shots_hit max_shots_missed max_hero_bullets_hit max_hero_bullets_hit_crit
    max_gold_player max_gold_player_orbs max_gold_lane_creep max_gold_lane_creep_orbs max_gold_neutral_creep
    max_gold_neutral_creep_orbs max_gold_boss max_gold_boss_orb max_gold_treasure max_gold_denied max_gold_death_loss max_gold_assists`;
// more of that row: the deaths, for the Analysis sheet, and what was bought, for that one and the Builds sheet
const MORE = "match_id death_details slot_hero_ids";
const BUYS = "match_id upgrades { item_id game_time_s }";
// all that the Builds sheet reads of a game
const BOUGHT = `${BUYS} hero_id start_time game_mode match_mode won average_badge`;
// everyone in a game: what places them by score, and what the lanes and the match analysis read
const LOBBY = "match_id player_slot account_id hero_id kills deaths assists net_worth last_hits max_player_damage max_boss_damage max_player_healing";
// what fell in a game and to whom, and the souls the player lost to deaths by each sample: the match analysis of the Analysis sheet reads them
const FELL = "match_id objectives mid_boss";
const DROPPED = "match_id stats { time_stamp_s gold_death_loss }";
const LANES = "match_id player_slot team assigned_lane death_details stats { time_stamp_s net_worth kills deaths assists creep_kills }";

const NEWEST = "order_by: START_TIME, order_direction: DESC";
const COUNTED = `match_mode: {in: ["Ranked","Unranked"]}`;
const PLAYED = `game_mode: {in: ["Normal","StreetBrawl"]}, ${COUNTED}`;


// The parts of one GraphQL question, by the name their answer comes under. `ids`: match ids
export const ASK = {
    history: (id) => `match_history(where: {account_id: {eq: ${id}}}, ${NEWEST}, limit: ${RECENT_LIMIT}) { ${RECENT} }`,
    games: (id) => `match_players(where: {account_id: {eq: ${id}}, ${PLAYED}}, ${NEWEST}, limit: ${DETAIL_LIMIT}) { ${GAME} }`,
    // the same two, only what came after these matches
    newHistory: (id, after) => `match_history(where: {account_id: {eq: ${id}}, match_id: {gt: ${after}}}, ${NEWEST}, limit: ${RECENT_LIMIT}) { ${RECENT} }`,
    newGames: (id, after) => `match_players(where: {account_id: {eq: ${id}}, ${PLAYED}, match_id: {gt: ${after}}}, ${NEWEST}, limit: ${DETAIL_LIMIT}) { ${GAME} }`,
    // the match history from before `t`, private lobbies left out: no sheet counts them
    older: (id, t) => `match_history(where: {account_id: {eq: ${id}}, ${COUNTED}, start_time: {lt: ${t}}}, ${NEWEST}, limit: ${EVERY_GAME}) { ${OLDER} }`,
    // every ranked game, and the rank the player entered each one with
    climb: (id) => `match_history(where: {account_id: {eq: ${id}}, match_mode: {in: ["Ranked"]}}, ${NEWEST}, limit: ${EVERY_GAME}) { ${RANKED} }`,
    entries: (id) => `match_players(where: {account_id: {eq: ${id}}, match_mode: {in: ["Ranked"]}}, ${NEWEST}, limit: ${EVERY_GAME}) { match_id player_rank_initial_display_rank }`,
    more: (id, ids) => `match_players(where: {account_id: {eq: ${id}}, match_id: {in: [${ids}]}}, limit: ${ids.length}) { ${MORE} }`,
    buys: (id, ids) => `match_players(where: {account_id: {eq: ${id}}, match_id: {in: [${ids}]}}, limit: ${ids.length}) { ${BUYS} }`,
    // the newest games with what was bought in them, in one question: the Builds sheet's own first wave
    bought: (id, n) => `match_players(where: {account_id: {eq: ${id}}, ${PLAYED}}, ${NEWEST}, limit: ${n}) { ${BOUGHT} }`,
    lobbies: (id, ids) => `match_players(where: {match_id: {in: [${ids}]}}, limit: ${ids.length * 12}) { ${LOBBY} }`,
    lanes: (id, ids) => `match_players(where: {match_id: {in: [${ids}]}}, limit: ${ids.length * 12}) { ${LANES} }`,
    fell: (id, ids) => `matches(where: {match_id: {in: [${ids}]}}, limit: ${ids.length}) { ${FELL} }`,
    dropped: (id, ids) => `match_players(where: {account_id: {eq: ${id}}, match_id: {in: [${ids}]}}, limit: ${ids.length}) { ${DROPPED} }`,
};


// {name: ASK part} in one question -> {name: rows}
export async function askAll(api, parts) {

    const got = await api.gql(`{ ${Object.entries(parts).map(([name, part]) => `${name}: ${part}`).join(" ")} }`);
    return Object.fromEntries(Object.keys(parts).map((name) => [name, got?.[name] || []]));

}


// ---------------------------------------------------------------- the answers

// JSON columns can come as text.
export function parseJson(v) {

    if(typeof v !== "string")
        return v ?? null;
    try {

        return JSON.parse(v);

    }
    catch {

        return null;

    }

}


// GraphQL names what the match history numbers. An outcome with another name is a penalty's (3 and 4). A game
// that moved no rank holds one all the same
const MODE = { Normal: 1, StreetBrawl: 4 }, MATCH = { Unranked: 1, PrivateLobby: 2, Ranked: 4 }, OUTCOME = { Invalid: 0, Win: 1, Loss: 2, NotScored: 5 };
export const historyRow = (r) => ({ ...r, game_mode: MODE[r.game_mode] ?? 0, match_mode: MATCH[r.match_mode] ?? 0, player_team: r.player_team === "Team1" ? 1 : r.player_team === "Team0" ? 0 : null,
    player_match_outcome: r.player_match_outcome == null ? 0 : OUTCOME[r.player_match_outcome] ?? 3, ranked_display_badge: r.ranked_delta == null ? null : r.ranked_display_badge });


// The rank after a ranked game. Within Eternus the game itself misreports it, so there the API's own match
// history shows the rank the player came with (`entry`), unless this game took them into Eternus
const ETERNUS = 111;
export const badgeAfter = (badge, entry) => (badge >= ETERNUS && entry >= ETERNUS ? entry : badge);
export const needsEntry = (badge) => badge >= ETERNUS;


// rows of several matches -> {match id: rows}
export function byMatch(rows) {

    const out = {};
    for(const r of rows)
        (out[r.match_id] ||= []).push(r.death_details === undefined ? r : { ...r, death_details: parseJson(r.death_details) });
    return out;

}


// the player's own further row of each game -> {match id: {death_details, slot_hero_ids}}
export const moreByMatch = (rows) => Object.fromEntries(rows.map(({ match_id, ...r }) => [match_id, { ...r, death_details: parseJson(r.death_details), slot_hero_ids: parseJson(r.slot_hero_ids) }]));

// what was bought in each game -> {match id: [{item_id, game_time_s}]}
export const buysByMatch = (rows) => Object.fromEntries(rows.map((r) => [r.match_id, r.upgrades || []]));

// what fell in each game -> {match id: {objectives, mid_boss}}, as a match's own record has them; and the souls lost to deaths -> {match id: [[second, souls]]}
export const fellByMatch = (rows) => Object.fromEntries(rows.map((r) => [r.match_id, {
    objectives: (parseJson(r.objectives) || []).filter((o) => o.destroyed_time_s).map((o) => ({ team: o.team, team_objective_id: o.team_objective_id ?? o.team_objective, destroyed_time_s: o.destroyed_time_s })),
    mid_boss: (parseJson(r.mid_boss) || []).filter((o) => o.destroyed_time_s).map(({ team_killed, team_claimed, destroyed_time_s }) => ({ team_killed, team_claimed, destroyed_time_s })),
}]));
export const droppedByMatch = (rows) => Object.fromEntries(rows.map((r) => [r.match_id, (r.stats || []).map((s) => [s.time_stamp_s, s.gold_death_loss || 0])]));


// The people played with and against most, eight of each, with their names. Someone with a long history
// has met thousands twice, so ten games together are asked for first and two only when that finds too few.
// A part that fails is left empty and named in `missing`
export async function askPeople(api, id) {

    const missing = [];
    const most = async (kind, path) => {

        const ask = async (least) => {

            const list = await api.get(`/v1/players/${id}/${path}`, { min_matches_played: least });
            return Array.isArray(list) ? list : [];

        };
        try {

            let list = await ask(10);
            if(list.length < PEOPLE_LIMIT)
                list = await ask(2);
            // (without the ids of every match together, which no sheet shows)
            return list.sort((a, b) => b.matches_played - a.matches_played).slice(0, PEOPLE_LIMIT).map(({ matches, ...x }) => x);

        }
        catch {

            missing.push(kind);
            return [];

        }

    };
    const [mates, rivals] = await Promise.all([most("mates", "mate-stats"), most("rivals", "enemy-stats")]);
    const ids = [...new Set([...mates.map((x) => x.mate_id), ...rivals.map((x) => x.enemy_id)])];
    const named = ids.length ? await api.get("/v1/players/steam", { account_ids: ids }).catch(() => (missing.push("names"), [])) : [];
    return { mates, rivals, names: Object.fromEntries((named || []).map((p) => [p.account_id, { personaname: p.personaname }])), missing };

}
