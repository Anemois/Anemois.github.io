// The typed sheet in a player's folder: who they are, how their recent games went, the heroes they
// play and the people they play with. Data in (what loadPlayer gave), HTML out. The rest of the
// file (scores against typical players, laning, builds) comes in goals 7 and 8; until then the
// sheet links to today's player page for it.

import { esc, rankName } from "./folders.js";

const RECENT = 50;

// a game from the match history: penalised players lose even when their team won
const won = (m) => (m.player_match_outcome === 1 ? true : m.player_match_outcome >= 2 && m.player_match_outcome <= 4 ? false : m.match_result === m.player_team);
const pct = (x) => (x == null || !isFinite(x) ? "–" : `${Math.round(x * 100)}%`);
const dec = (x) => (x == null || !isFinite(x) ? "–" : x.toFixed(1));
const day = (t) => (t ? new Date(t * 1000).toLocaleDateString("en-GB", {day: "numeric", month: "short", year: "numeric"}) : "");
const mmss = (s) => (s ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}` : "–");

// what each part of the file is called on the paper, when it didn't come
const PARTS = {profile: "the profile", rank: "the rank", history: "the match history", games: "the recent games", lobbies: "the lobbies",
    typical: "the typical players", typicalBrawl: "the street brawl players", mates: "the people played with", rivals: "the people played against", names: "some names"};

export const fullFile = (id) => `../index.html#/player/${id}`;


// a row of people played with or against
function people(rows, key, names) {

    if(!rows.length)
        return `<p class="none">Nobody twice or more.</p>`;
    return `<ol class="people">${rows.slice(0, 4).map((r) => {

        const id = r[key];
        return `<li><a href="#/player/${id}">${esc(names[id]?.personaname || `Account ${id}`)}</a><span>${pct(r.wins / r.matches_played)} won</span><small>${r.matches_played} games</small></li>`;

    }).join("")}</ol>`;

}


// `P`: loadPlayer's answer; `hero(id)`: the hero's name; `fallbackName`: the name on the folder's tab
export function overviewPaper(P, {hero = (id) => `Hero ${id}`, fallbackName = ""} = {}) {

    const name = P.profile?.personaname || fallbackName || `Account ${P.id}`;
    const badge = P.rank?.badge || 0;
    const games = P.history.slice(0, RECENT);
    const last = P.history[0];
    const head = `<header class="sheet-head"><p class="case-no">Case file No. ${P.id}</p>` +
        `<h2 tabindex="-1">${esc(name)}</h2>` +
        `<p class="rankline"><span class="stamp">${esc(rankName(badge))}</span>${last ? `<span>last seen ${esc(day(last.start_time))}</span>` : ""}</p></header>`;
    const missing = P.missing.filter((m) => PARTS[m]);
    const gap = missing.length ? `<p class="gap" role="status">Part of this file didn't come: ${esc(missing.map((m) => PARTS[m]).join(", "))}. What's here is what came.</p>` : "";
    if(P.noGames)
        return head + `<p class="nothing">No matches on file. A private match history or a new account looks like this.</p>` + more(P.id);
    if(!games.length)
        return head + gap + `<p class="nothing">The match history didn't come, so there is nothing to sum up yet.</p>` + more(P.id);

    // the record over the recent games
    const wins = games.filter(won).length;
    const sum = (k) => games.reduce((n, m) => n + (m[k] || 0), 0);
    const k = sum("player_kills"), d = sum("player_deaths"), a = sum("player_assists");
    const length = sum("match_duration_s") / games.length;
    const record = `<dl class="record">` +
        `<div><dt>Record</dt><dd>${wins}–${games.length - wins}</dd><small>last ${games.length} games</small></div>` +
        `<div><dt>Won</dt><dd>${pct(wins / games.length)}</dd></div>` +
        `<div><dt>KDA</dt><dd>${((k + a) / Math.max(1, d)).toFixed(2)}</dd><small>${dec(k / games.length)} / ${dec(d / games.length)} / ${dec(a / games.length)}</small></div>` +
        `<div><dt>Game length</dt><dd>${mmss(length)}</dd><small>on average</small></div></dl>`;

    // the ranked climb: the rank after the oldest and newest ranked game in range
    const ranked = games.filter((m) => m.match_mode === 4 && m.ranked_display_badge);
    const climb = ranked.length > 1
        ? `<p class="climb">Ranked: ${esc(rankName(ranked[ranked.length - 1].ranked_display_badge))} to ${esc(rankName(ranked[0].ranked_display_badge))} over ${ranked.length} games.</p>`
        : "";

    // the heroes played most in those games
    const by = new Map();
    for(const m of games) {

        const h = by.get(m.hero_id) || {id: m.hero_id, games: 0, wins: 0, k: 0, d: 0, a: 0};
        h.games++;
        h.wins += won(m) ? 1 : 0;
        h.k += m.player_kills || 0;
        h.d += m.player_deaths || 0;
        h.a += m.player_assists || 0;
        by.set(m.hero_id, h);

    }
    const heroes = [...by.values()].sort((x, y) => y.games - x.games).slice(0, 5);
    const heroTable = `<table class="heroes"><caption>Heroes played most</caption><thead><tr><th scope="col">Hero</th><th scope="col">Games</th><th scope="col">Won</th><th scope="col">KDA</th></tr></thead><tbody>` +
        heroes.map((h) => `<tr><th scope="row">${esc(hero(h.id))}</th><td>${h.games}</td><td>${pct(h.wins / h.games)}</td><td>${((h.k + h.a) / Math.max(1, h.d)).toFixed(2)}</td></tr>`).join("") + `</tbody></table>`;

    // the last ten games, newest first; a loss is marked in red, the one thing that points
    const recent = `<ol class="recent" aria-label="Last ten games">${games.slice(0, 10).map((m) => {

        const w = won(m);
        return `<li class="${w ? "w" : "l"}"><b>${w ? "W" : "L"}</b><span>${esc(hero(m.hero_id))}</span><span>${m.player_kills}/${m.player_deaths}/${m.player_assists}</span><small>${esc(day(m.start_time))}</small></li>`;

    }).join("")}</ol>`;

    const company = `<div class="company"><section><h3>Played with</h3>${people(P.mates, "mate_id", P.names)}</section>` +
        `<section><h3>Played against <small>their win rate</small></h3>${people(P.rivals, "enemy_id", P.names)}</section></div>`;

    return head + gap + record + climb + heroTable + `<h3>Last ten games</h3>` + recent + company + more(P.id);

}


// the rest of the file is still on today's page
const more = (id) => `<p class="more"><a href="${fullFile(id)}">The full file (scores, heroes, laning, builds) is on today's player page &rarr;</a></p>`;


// while the file is being pulled, and when it didn't come at all
export function waitingPaper(id, name) {

    return `<header class="sheet-head"><p class="case-no">Case file No. ${id}</p><h2 tabindex="-1">${esc(name || `Account ${id}`)}</h2></header>` +
        `<p class="nothing" role="status">Pulling the file…</p>`;

}


export function failedPaper(id, name) {

    return `<header class="sheet-head"><p class="case-no">Case file No. ${id}</p><h2 tabindex="-1">${esc(name || `Account ${id}`)}</h2></header>` +
        `<p class="stamp big">File missing</p><p class="nothing" role="status">The records office didn't answer, so this file is empty for now.</p>` +
        `<p><button type="button" class="retry">Ask again</button></p>` + more(id);

}
