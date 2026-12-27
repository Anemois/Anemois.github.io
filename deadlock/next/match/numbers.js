// The sums every part of the match analysis shares: teams, medians, distances, and a player's stat or
// a team's lead read at any second between two samples. Plain numbers, no DOM.

export const LANE_END = 540; // 9:00, when lanes are judged (as deadlock-api's own tracker does)
export const UNITS_PER_M = 39.37; // map positions are game units: 39.37 to the metre (deadlock-api's notes)
// a lead counts from this many souls and this share of the trailing team's: 4k is a real edge at 10
// minutes and under 2% of a team's souls at 35 (the game's comeback bonus works in % of the gap)
export const LEAD_HELD = 4000;
export const LEAD_SHARE = 0.05;

// 0 or 1 for any way the API writes a team
export const teamOf = (t) => (t === 1 || t === "Team1" || t === "k_ECitadelLobbyTeam_Team1" ? 1 : 0);

export const metres = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / UNITS_PER_M;
export const lastOf = (list) => list[list.length - 1];
// was the hero dead at that moment? was the player still in the match?
export const downAt = (p, t) => p.deaths.some((d) => d.t <= t && t < d.t + d.dur);
export const stillIn = (p, t) => p.gone == null || p.gone > t;
// a player's stat rows in time order
export const byTime = (stats) => stats.slice().sort((a, b) => a.time_stamp_s - b.time_stamp_s);


export function median(list) {

    const s = list.filter((x) => x != null && isFinite(x)).sort((a, b) => a - b);
    if(!s.length)
        return null;
    const half = s.length / 2;
    return s.length % 2 ? s[Math.floor(half)] : (s[half - 1] + s[half]) / 2;

}


// A stat at time t, read in a straight line between the samples around it (0 at the start).
export function valueAt(stats, t, key = "net_worth") {

    let prev = { time_stamp_s: 0, [key]: 0 };
    for(const s of stats || []) {

        if(s.time_stamp_s >= t) {

            const from = prev[key] || 0, to = s[key] || 0, span = s.time_stamp_s - prev.time_stamp_s;
            return span > 0 ? from + (to - from) * ((t - prev.time_stamp_s) / span) : to;

        }
        prev = s;

    }
    return prev[key] || 0;

}


// Souls per second a player earned over the sample window around t; null after the last sample.
export function rateAt(stats, t) {

    const i = (stats || []).findIndex((s) => s.time_stamp_s >= t);
    if(i < 0)
        return null;
    const a = stats[i - 1] || { time_stamp_s: 0, net_worth: 0 }, b = stats[i];
    return b.time_stamp_s > a.time_stamp_s ? ((b.net_worth || 0) - (a.net_worth || 0)) / (b.time_stamp_s - a.time_stamp_s) : null;

}


// The souls lead at every sample time: [time, team 0's lead, the trailing team's souls].
export function leadOf(players, dur) {

    const times = [...new Set(players.flatMap((p) => p.stats.map((s) => s.time_stamp_s)))].filter((t) => t <= dur).sort((a, b) => a - b);
    const souls = (team, t) => players.filter((p) => p.team === team).reduce((n, p) => n + valueAt(p.stats, t), 0);
    return [[0, 0, 0], ...times.map((t) => {

        const a = souls(0, t), b = souls(1, t);
        return [t, a - b, Math.min(a, b)];

    })];

}


// is this gap a lead that counts, with this many souls on the trailing side?
export const isLead = (gap, trailing) => gap >= Math.max(LEAD_HELD, LEAD_SHARE * trailing);


// How many souls a team was behind at a moment, when the gap was a lead that counts; else 0.
export function behindAt(lead, t, team) {

    if(!lead.length)
        return 0;
    const i = lead.findIndex((row) => row[0] >= t);
    const a = i < 0 ? lastOf(lead) : lead[Math.max(0, i - 1)], b = i < 0 ? a : lead[i];
    const part = b[0] > a[0] ? (t - a[0]) / (b[0] - a[0]) : 0;
    const read = (k) => a[k] + (b[k] - a[k]) * part;
    const gap = team === 0 ? -read(1) : read(1);
    return gap > 0 && isLead(gap, read(2)) ? Math.round(gap) : 0;

}
