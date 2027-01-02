// How a match is spoken of: the teams, who won, how long ago. No DOM.

export const TEAMS = ["Hidden King", "Archmother"];


// the result: "Hidden King won 34 to 29"
export function verdict(F) {

    const { won, teams } = F;
    return won == null ? `Match ${F.id}` : `${TEAMS[won]} won ${teams[won].kills} to ${teams[1 - won].kills}`;

}


export function ago(t) {

    const m = Math.round((Date.now() / 1000 - t) / 60);
    return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`;

}
