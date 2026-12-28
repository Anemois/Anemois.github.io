// What kind of game one was, and whether the player won it. Loaded among the first (dossier.js), so it
// stays small. No DOM.

// GraphQL names the mode ("StreetBrawl"); the match history numbers it (4).
export const isBrawl = (m) => m.game_mode === "StreetBrawl" || m.game_mode === 4;


// which of the four modes a game is; detailed rows name the modes, the match history numbers them
export function modeOf(m) {

    if(![1, 4, "Ranked", "Unranked"].includes(m.match_mode))
        return null;
    if(isBrawl(m))
        return "streetbrawl";
    return m.match_mode === 4 || m.match_mode === "Ranked" ? "ranked" : "standard";

}


// penalised players lose even when their team won (outcome 2 to 4); 0 means unknown
export const wonHist = (m) => (m.player_match_outcome === 1 ? true : m.player_match_outcome >= 2 && m.player_match_outcome <= 4 ? false : m.match_result === m.player_team);
