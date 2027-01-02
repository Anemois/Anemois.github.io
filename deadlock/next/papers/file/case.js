// The player's file: on its left page who they are and how good, on its right one the open sheet, first of all whom they play and their last games.

import { esc, rankName } from "../folders.js";
import * as sheet from "../case.js";
import { asOf } from "../../asof.js";
import { SHEETS, MODES, fileAddress, fileGames, inHand, notYet, early, climbOf } from "../../data/playerfile.js";
import { METRICS } from "../../data/scores.js";
import { isBrawl } from "../../data/modes.js";
import { rankBlock } from "./overview.js";
import { block, day, dec, fmt, kda, matchLink, mmss, pct, r0, short, verdict } from "./parts.js";

const HEROES = 6, GAMES = 10;
const RANGES = { 20: "Last 20", 50: "Last 50", all: "Last 100" }, RESULTS = { all: "Won and lost", win: "Won", loss: "Lost" };
// what a part of the file is called, where it didn't come
const PARTS = {profile: "the profile", rank: "the rank", history: "the match history", games: "the recent games", buys: "what was bought", lobbies: "the lobbies",
    typical: "the typical players", typicalBrawl: "the street brawl players", mates: "the people played with", rivals: "the people played against", names: "some names"};
const TYPICAL = "Typical player 50";
// (other games are other lookups: they wait for a press of their own)
const options = (P, state, key, list) => list.map(([k, label]) => ({ href: fileAddress(P.id, { ...state, timing: false, [key]: k }), label, on: k === state[key] }));
const count = (n, what = "game") => `${n} ${what}${n === 1 ? "" : "s"}`;


function head(P, name) {

    const badge = P.rank?.badge || 0, last = P.history[0] || P.bought?.[0], steam = P.profile?.profileurl, month = P.profile?.matches_played_last_30d;
    const line = [last && `last game ${esc(day(last.start_time))}`, month && `${count(month)} in 30 days`, /^https:\/\//.test(steam || "") && `<a href="${esc(steam)}" rel="noopener">Steam profile</a>`].filter(Boolean).join(" · ");
    return sheet.head({ name, line, rank: P.waits.has("rank") ? {} : { name: rankName(badge), tier: Math.floor(badge / 10) } });

}


const tabs = (P, state) => sheet.tabs(SHEETS.map((t) => ({ ...t, href: fileAddress(P.id, { ...state, tab: t.k }) })), state.tab);


const filters = (P, state, F, H) => sheet.filters([
    { label: "Range", options: options(P, state, "range", ["20", "50", "all"].map((k) => [k, RANGES[k]])) },
    { label: "Mode", options: options(P, state, "mode", MODES.map((m) => [m.k, m.label])) },
    { label: "Result", options: options(P, state, "result", Object.entries(RESULTS)) },
    { label: "Hero", options: options(P, state, "hero", [[null, "All heroes"], ...F.heroIds.map((h) => [h, H(h).name]).sort((a, b) => a[1].localeCompare(b[1]))]) },
]);


// who they play most in these games
function most(rows) {

    const by = new Map();
    for(const r of rows)
        by.set(r.hero_id, (by.get(r.hero_id) || 0) + 1);
    return [...by].sort((a, b) => b[1] - a[1])[0]?.[0];

}


// ------------------------------------------------------------ the left page

// The score of these games and what it is made of. While they are being scored everything has its place already
function about({ P, A, rows, H, state }, name) {

    const scoring = early(P), placing = scoring || P.waits.has("lobbies"), n = rows.length, wins = rows.filter((r) => r.won).length, sum = (k) => rows.reduce((all, r) => all + r[k], 0);
    const they = rows.every(isBrawl) ? "street brawl player" : P.range === "all ranks" ? "player" : `${P.range} player`, among = P.range === "all ranks" && they === "player" ? "players of all ranks" : `${they}s`;
    const lead = sheet.lead({ value: scoring ? "…" : r0(A.score), word: scoring ? "Scoring" : verdict(A.score), note: scoring ? `${count(n)} against typical players` : `among ${among}, over ${count(A.scored.length)}` });
    const figures = sheet.figures([
        [pct(wins / n, 0), "Won", `${wins} of ${count(n)}`],
        // (only some sheets ask for the lobbies)
        A.place != null || placing ? [A.place != null ? dec(A.place) : "…", "Average place", "of 12 players"] : [A.heroes.length, "Heroes", "in these games"],
        [scoring ? "…" : `${A.mvp}`, "Times MVP", `in ${count(n)}`],
        [kda(sum("kills"), sum("deaths"), sum("assists")), "KDA", ["kills", "deaths", "assists"].map((k) => dec(sum(k) / n)).join(" / ")],
    ]);
    // (the Performance sheet beside it has every stat: there this page says whom they play)
    const under = state.tab === "performance" ? heroes({ P, A, H, state }) : measures(A, scoring, they);
    return sheet.top(head(P, name) + lead, H(most(rows)).card) + figures + everyGame(A, scoring) + under;

}


function everyGame(A, scoring) {

    const g = A.scored.slice().reverse();
    if(!scoring && g.length < 3)
        return "";
    const c = A.change, by = Math.abs(c), turn = c == null ? "" : by < 0.5 ? "the last 10 as good as before" : `the last 10 are ${dec(by, 0)} point${by < 1.5 ? "" : "s"} ${c > 0 ? "better" : "worse"}`;
    return block(`Score in every game${turn ? ` <small>${turn}</small>` : ""}`, sheet.ups(g.map((x) => ({ v: x.score, won: x.r.won, title: `${day(x.r.start_time)}, ${x.r.won ? "won" : "lost"}, score ${r0(x.score)}` })), "Score in every game, oldest first, up or down from a typical player's 50") +
        `<p class="case-days"><span>${g.length ? esc(day(g[0].r.start_time)) : ""}</span><span>dark: won, pale: lost</span><span>${g.length ? esc(day(g.at(-1).r.start_time)) : ""}</span></p>`);

}


// every stat beside a typical player's, the strongest first
function measures(A, scoring, they) {

    const all = scoring ? METRICS.map((M) => ({ name: M.label, sub: M.sub, v: undefined, usual: "" })) : A.profile.slice().sort((a, b) => b.p - a.p).map((M) => ({ name: M.label, sub: M.sub, v: M.p, says: fmt(M, M.value), usual: fmt(M, M.typical) }));
    return all.length ? block(`Against a typical ${esc(they)}`, sheet.scale(all, "Typical player", { cls: "measures", heads: ["Theirs", "Typical"] })) : "";

}


// ------------------------------------------------------------ the first sheet

// (the same order from the first look on: how often they play them)
function heroes({ P, A, H, state }) {

    const rows = A.heroes.slice(0, HEROES).map((h) => ({ name: H(h.hero_id).name, sub: `${count(h.games)}, ${h.wins} won`, v: early(P) ? undefined : h.score, face: H(h.hero_id).icon || "", href: fileAddress(P.id, { ...state, hero: h.hero_id }) }));
    return block("Who they play", sheet.scale(rows, TYPICAL, { heads: ["Score"] }));

}


function overview(F) {

    const { P, A, rows, H, state } = F, scoring = early(P);
    return heroes(F) + block("Last games", lastGames(rows, A, H, scoring, scoring || P.waits.has("lobbies"))) + rankBlock(P, climbOf(P, state).reverse()) + (scoring ? "" : places(A) + lengths(A)) + company(P);

}


// how often they came first, second and so on (also on the Performance sheet)
export function places(A) {

    const total = A.places.reduce((a, b) => a + b, 0);
    if(!total)
        return "";
    const of = (list) => pct(list.reduce((a, b) => a + b, 0) / total, 0);
    return block(`Place among the 12 players <small>top three in ${of(A.places.slice(0, 3))} of games, bottom three in ${of(A.places.slice(9))}</small>`,
        sheet.columns(A.places.map((n, i) => ({ n, says: n || "", label: i + 1, on: i < 3 }))));

}


export function lengths(A) {

    return A.lengths.some((x) => x.games) ? block("Score by length of the game", sheet.scale(A.lengths.map((x) => ({ name: x.label, v: x.score, sub: `${x.sub}: ${x.games} game${x.games === 1 ? "" : "s"}${x.wr != null ? `, ${pct(x.wr, 0)} won` : ""}` })), "Typical player 50", { cls: "long" })) : "";

}


// the last 20 games, newest first, ten of them folded away; each leads to its match
function lastGames(rows, A, H, scoring, placing) {

    const by = new Map(A.games.map((g) => [g.r.match_id, g]));
    const list = rows.slice(0, 2 * GAMES).sort((a, b) => b.start_time - a.start_time).map((r) => {

        const g = by.get(r.match_id), h = H(r.hero_id);
        return `<li><a class="${r.won ? "w" : "l"}" href="${matchLink(r)}">${sheet.face(h.icon, 38)}<span><b>${esc(h.name)}</b><small>${esc(day(r.start_time))}, ${mmss(r.duration_s)}</small></span>` +
            `<span><b>${r.won ? "Won" : "Lost"}</b><small>${g?.place ? `place ${g.place}` : placing ? "…" : ""}</small></span><span><b>${r.kills} / ${r.deaths} / ${r.assists}</b><small>${short(r.net_worth)} souls</small></span>` +
            `${sheet.track(scoring ? undefined : g?.score, false, !r.won)}<strong>${scoring ? "…" : r0(g?.score)}</strong></a></li>`;

    });
    const some = (part) => `<ol class="case-games">${part.join("")}</ol>`;
    return sheet.over(TYPICAL, null, ["Score"]).replace("case-mark", "case-mark of-games") + some(list.slice(0, GAMES)) + (list.length > GAMES ? sheet.more("games", `${count(list.length - GAMES, "more game")}`, some(list.slice(GAMES))) : "");

}


// The people played with and against. They are asked for when this block comes near the reader's eye (playerdesk.js finds it by its data-part)
function company(P) {

    const part = (html) => `<div class="company" data-part="people">${html}</div>`;
    if(!P.mates)
        return P.missing.includes("mates") && P.missing.includes("rivals") ? "" : part(block("Played with and against", `<p class="pending">Going through who was in their games</p>`));
    const list = (rows, key) => (rows.length ? `<ol class="people">${rows.map((r) => `<li><a href="#/player/${r[key]}">${esc(P.names[r[key]]?.personaname || "Account " + r[key])}</a><span>${pct(r.wins / r.matches_played, 0)}</span><small>${r.matches_played.toLocaleString("en-US")} games</small></li>`).join("")}</ol>`
        : `<p class="none">No one twice or more.</p>`);
    return part(block("Played with <small>share won together</small>", list(P.mates, "mate_id")) + block("Played against <small>share won against them</small>", list(P.rivals, "enemy_id")));

}


// ------------------------------------------------------------ the whole file

// `P`: the player, as far as it is in (playerfile.js); `state`: fileState of the address; `H(id)`: {name, slug, icon, card} of a hero, `I(id)` of an item; `extra`: what the
// Analysis or Builds sheet reads beside the games (playerdesk.js; null while it is on its way); `sheets`: how all sheets but the first are
// written (papers/sheets/all.js), null while their script is on its way, {} when it didn't come
export function playerPaper(P, state, { H, I, patches = [], fallbackName = "", extra = null, sheets = null }) {

    const name = P.profile?.personaname || fallbackName || `Account ${P.id}`, missing = P.missing.filter((m) => PARTS[m]), own = state.tab === "overview";
    const gap = missing.length ? `<p class="gap" role="status">Part of this file didn't come: ${esc(missing.map((m) => PARTS[m]).join(", "))}. What's here is what came.</p>`
        : P.asOf ? `<p class="gap" role="status">The newest games couldn't be asked for: this is the file ${esc(asOf(P.asOf / 1000))}.</p>` : "";
    const only = (html) => sheet.whole("player", sheet.top(head(P, name)), tabs(P, state) + gap + html, own);
    if(P.noGames)
        return only(`<p class="nothing">No matches on file. A private match history or a new account looks like this.</p>`);
    if(notYet(P, state))
        return only(`<p class="nothing pending" role="status">Pulling these games</p>`);
    if(!P.history.length && !P.games.length && !P.bought?.length)
        return only("");
    const F = { P, H, I, state, patches, extra, ...fileGames(inHand(P, state), state) }, draw = own ? overview : sheets?.[state.tab];
    const body = !draw ? (sheets ? `<p class="none" role="status">This sheet didn't come. <button type="button" class="retry">Ask again</button></p>` : `<p class="pending" role="status">Pulling this sheet</p>`)
        : F.rows.length ? draw(F) : `<p class="nothing">No games match these filters.</p>`;
    return sheet.whole("player", F.rows.length ? about(F, name) : sheet.top(head(P, name)), tabs(P, state) + gap + filters(P, state, F, H) + `<div class="page" data-sheet="${state.tab}">${body}</div>`, own);

}


const slip = (id, name, says) => sheet.whole("player", sheet.top(sheet.head({ name: name || `Account ${id}`, rank: {} })), says);
export const waiting = (id, name) => slip(id, name, `<p class="nothing pending" role="status">Pulling the file</p>`);
export const failed = (id, name) => slip(id, name, `<p class="nothing" role="status">This file didn't come.</p><p><button type="button" class="retry">Ask again</button></p>`);
