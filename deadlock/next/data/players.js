// Finding players, live from deadlock-api.com. An answer says what failed, so the cabinet can tell
// "nobody by that name" from "the search is down". One player's own file: dossier.js. No DOM.

const STEAM64 = 76561197960265728n;
export const SEARCH_LIMIT = 12;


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


// One search hit, as a folder tab shows it.
const folderOf = (p) => ({
    id: p.account_id,
    name: p.personaname || `Account ${p.account_id}`,
    avatar: p.avatarmedium || p.avatar || "",
    badge: p.last_team_avg_badge || 0, // average rank of their last team, 0 when unknown
    games: p.matches_played_last_30d ?? null, // null: an answer without it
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
