// The projector's data: the two feeds of recent matches (the pros' from the snapshot, Eternus
// lobbies asked live), one match called up by its id, and each match as a reel with what today's
// match list shows on its row. No DOM, so it runs in Node.

import { literal } from "./players.js";

export const FEEDS = [{ key: "pro", label: "Pro matches" }, { key: "top", label: "Eternus lobbies, live" }];

// 0 or 1 for any way the API writes a team
export const teamOf = (t) => (t === 1 || t === "Team1" || t === "k_ECitadelLobbyTeam_Team1" ? 1 : 0);


// what the address asks for: the feed, a hero to filter by (slug), a match called up by id
export function reelState(query) {

    const q = new URLSearchParams(query);
    const id = (q.get("match") || "").trim();
    return { feed: q.get("feed") === "top" ? "top" : "pro", hero: q.get("hero") || null, match: id || null };

}


export function reelAddress({ feed = "pro", hero = null, match = null }) {

    const q = new URLSearchParams();
    if(feed === "top")
        q.set("feed", "top");
    if(hero)
        q.set("hero", hero);
    if(match)
        q.set("match", match);
    const text = q.toString();
    return "#/matches" + (text ? "?" + text : "");

}


// the newest ranked matches with an Eternus player: newest player rows first, then the matches
export async function topFeed(api) {

    const since = Math.floor(Date.now() / 1000) - 6 * 3600;
    const where = { start_time: { gte: since }, match_mode: { eq: "Ranked" }, game_mode: { eq: "Normal" }, player_rank_initial_display_rank: { gte: 111 } };
    const d = await api.gql(`{ match_players(where: ${literal(where)}, order_by: MATCH_ID, order_direction: DESC, limit: 400) { match_id } }`);
    const ids = [...new Set((d.match_players || []).map((r) => r.match_id))].slice(0, 30);
    return ids.length ? matchesById(api, ids) : [];

}


// matches by id, newest first, in the feed's shape
export async function matchesById(api, ids) {

    const m = await api.gql(`{
        matches(where: {match_id: {in: ${literal(ids)}}}, limit: ${ids.length}) {
            match_id start_time duration_s average_badge winning_team
            players { account_id team hero_id kills deaths assists net_worth }
        }
    }`);
    return (m.matches || []).sort((a, b) => b.match_id - a.match_id).map((x) => ({
        id: x.match_id, t: x.start_time, d: x.duration_s, avg: x.average_badge, win: x.winning_team,
        teams: [0, 1].map((i) => (x.players || []).filter((p) => teamOf(p.team) === i).map((p) => ({ h: p.hero_id, a: p.account_id, k: p.kills, de: p.deaths, as: p.assists, nw: p.net_worth }))),
    }));

}


// one match by the id typed on a reel's label: {match} or {wrong} when the text is no id, {none}
// when no match has it; a failed call throws
export async function callUp(api, text) {

    const id = String(text).trim();
    if(!/^\d{1,12}$/.test(id))
        return { wrong: id };
    const [match] = await matchesById(api, [Number(id)]);
    return match ? { match } : { none: id };

}


// A match as a reel: who played (both teams, hero and any pro's name and K/D/A), each team's souls
// (kills when the feed has no souls), who won, the length, when, the average rank and the pros in it.
// `H`: hero id -> {name, slug, icon}.
export function reel(m, H) {

    const won = teamOf(m.win);
    const hasSouls = m.teams.flat().some((p) => p.nw);
    const souls = m.teams.map((t) => t.reduce((n, p) => n + (hasSouls ? p.nw || 0 : p.k || 0), 0));
    const sides = m.teams.map((t) => t.map((p) => ({ h: p.h, name: H(p.h).name, slug: H(p.h).slug, icon: H(p.h).icon || "",
        pro: !!(p.e6 || p.dl), player: p.name || null, k: p.k, de: p.de, as: p.as })));
    return { id: m.id, t: m.t, d: m.d, avg: m.avg || 0, won, hasSouls, souls, sides, pros: m.teams.flat().filter((p) => p.name).map((p) => p.name) };

}


// the reels on a shelf: the feed's matches with the hero in them (all when no hero), the match
// called up first
export function shelf(list, H, hero = null, called = null) {

    const rows = (list || []).filter((m) => hero == null || m.teams.flat().some((p) => p.h === hero));
    const all = called ? [called, ...rows.filter((m) => m.id !== called.id)] : rows;
    return all.map((m) => reel(m, H));

}
