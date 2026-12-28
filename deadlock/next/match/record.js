// What the match's own record already says: its average rank, and Valve's accolades and MVP picks.

// Badges are tier * 10 + subrank and skip 7 to 9, so ranks are averaged on a flat scale: a plain mean of
// 106 and 111 would be 108, which is no rank.
const flat = (b) => Math.floor(b / 10) * 6 + (b % 10);
const badge = (f) => Math.floor((f - 1) / 6) * 10 + ((f - 1) % 6) + 1;
const mean = (badges) => {

    const ok = badges.map(Number).filter((b) => b > 0 && b % 10 >= 1 && b % 10 <= 6);
    return ok.length ? badge(Math.round(ok.reduce((n, b) => n + flat(b), 0) / ok.length)) : 0;

};


// The match's average rank as a badge, or 0: Valve's own figure, else the two teams', else the players'.
export function matchBadge(mi) {

    if(mi?.average_badge > 0)
        return mi.average_badge;
    const teams = [mi?.average_badge_team0, mi?.average_badge_team1];
    return mean(teams.every((b) => b > 0) ? teams : (mi?.players || []).map((p) => p.player_rank_data?.initial_display_rank ?? p.player_rank_initial_display_rank ?? 0));

}


// The stat behind each accolade_id (scripts/accolades.vdata in SteamDatabase's GameTracking-Deadlock,
// read 2026-12-21).
export const ACCOLADES = {
    1: "Kills", 2: "Assists", 3: "Healing", 4: "Hero damage", 5: "Souls", 6: "Trooper last hits",
    7: "Jungle last hits", 8: "Last hits", 9: "Orbs secured", 10: "Denies", 11: "Breakables smashed",
    12: "Power-ups taken", 13: "Idol returned", 14: "Sinner's Sacrifice jackpots", 15: "First blood",
    16: "Killstreak kills", 17: "Close-range kills", 18: "Long-range kills", 19: "Gun kills", 20: "Melee kills",
    21: "Ability kills", 22: "Bullet damage", 23: "Melee damage", 24: "Ability damage", 25: "Weapon damage",
    26: "Damage absorbed", 27: "Damage mitigated", 28: "Headshots", 29: "Headshot damage",
    30: "Close-range damage", 31: "Long-range damage",
};
// the stats whose values are damage, healing or souls totals (shown short, "23.0k")
export const ACCOLADE_BIG = new Set([3, 4, 5, 22, 23, 24, 25, 26, 27, 29, 30, 31]);


// A player's earned accolades, best tier first, at most `max`: {id, name, value, tier 1..3}.
// accolade_threshold_achieved reads -1 for none and 0 to 2 for the tiers. Unknown ids are left out.
export function awardsOf(p, max = 5) {

    return (p?.accolades || [])
        .map((a) => ({ id: a.accolade_id, name: ACCOLADES[a.accolade_id], value: a.accolade_stat_value ?? null, tier: (a.accolade_threshold_achieved ?? -1) + 1 }))
        .filter((a) => a.name && a.tier >= 1 && a.tier <= 3)
        .sort((a, b) => b.tier - a.tier)
        .slice(0, max);

}


// Valve's own MVP pick for a player: 1 to 3 across the lobby, or null.
export const mvpOf = (p) => ([1, 2, 3].includes(p?.mvp_rank) ? p.mvp_rank : null);
