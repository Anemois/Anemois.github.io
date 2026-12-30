// The player's file in the new look: how good they are and with whom, on its first screen. A drop-in for what file.js, overview.js
// and cover.js draw on today's page, which keeps its own until the swap (goal 25).

import { esc, rankName } from "../folders.js";
import * as sheet from "../case.js";
import { SHEETS, MODES, fileAddress, gamesOf, histOf, inHand, notYet, early, climbOf } from "../../data/playerfile.js";
import { heroTable, bestOf } from "../../data/playerheroes.js";
import { isBrawl } from "../../data/modes.js";
import { rankBlock } from "./overview.js";
import { block, day, dec, fmt, kda, matchLink, mmss, pct, r0, short, verdict } from "./parts.js";

const HEROES = 5;
const RANGES = { 20: "Last 20", 50: "Last 50", all: "Last 100" }, RESULTS = { all: "Won and lost", win: "Won", loss: "Lost" };
// (other games are other lookups: they wait for a press of their own)
const options = (P, state, key, list) => list.map(([k, label]) => ({ href: fileAddress(P.id, { ...state, timing: false, [key]: k }), label, on: k === state[key] }));


function head(P, name) {

    const badge = P.rank?.badge || 0, last = P.history[0] || P.bought[0], steam = P.profile?.profileurl;
    const line = [last && `Last game ${esc(day(last.start_time))}`, /^https:\/\//.test(steam || "") && `<a href="${esc(steam)}" rel="noopener">Steam profile</a>`].filter(Boolean).join(" · ");
    return sheet.head({ name, line, rank: P.waits.has("rank") ? null : { name: rankName(badge), tier: Math.floor(badge / 10) } });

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
    return [...by].sort((a, b) => b[1] - a[1])[0] || null;

}


function overview({ P, A, rows, H, state }) {

    const scoring = early(P), placing = scoring || P.waits.has("lobbies");
    const sum = (k) => rows.reduce((n, r) => n + r[k], 0), wins = rows.filter((r) => r.won).length, n = rows.length;
    const among = rows.every(isBrawl) ? "street brawl players" : P.range === "all ranks" ? "players of all ranks" : `${P.range} players`;
    const counted = scoring ? n : A.scored.length, games = `${counted} game${counted === 1 ? "" : "s"}`;
    const top = sheet.lead({ value: scoring ? "…" : r0(A.score), word: scoring ? "Scoring" : verdict(A.score), note: scoring ? `${games} against typical players` : `among ${among}, over ${games}`, art: H(most(rows)[0]).card || "" });
    // the same order from the first look on: how often they play them
    const heroes = sheet.scale(A.heroes.slice(0, HEROES).map((h) => ({ name: H(h.hero_id).name, sub: `${h.games} game${h.games === 1 ? "" : "s"}, ${h.wins} won`, v: scoring ? undefined : h.score, face: H(h.hero_id).icon || "", href: fileAddress(P.id, { ...state, hero: h.hero_id }) })), "Typical player 50");
    const figures = sheet.figures([
        [pct(wins / n, 0), "Won", `${wins} of ${n} games`],
        [A.place != null ? dec(A.place) : placing ? "…" : "–", "Average place", "of 12 players"],
        [scoring ? "…" : `${A.mvp}`, "Times MVP", `in ${n} games`],
        [kda(sum("kills"), sum("deaths"), sum("assists")), "KDA", ["kills", "deaths", "assists"].map((k) => dec(sum(k) / n)).join(" / ")],
    ]);
    const recent = block("Recent matches", matchList(rows, A, H, scoring, placing)), ranked = rankBlock(P, climbOf(P, state).reverse());
    return top + heroes + figures + (scoring ? "" : strengths(A) + trend(A)) + recent + ranked + (scoring ? "" : places(A) + lengths(A));

}


// the two things they do best and the two they do worst, on the heroes' scale
function strengths(A) {

    const all = A.profile.slice().sort((a, b) => b.p - a.p);
    if(all.length < 4)
        return "";
    return block("Strongest and weakest", sheet.scale([...all.slice(0, 2), ...all.slice(-2)].map((M) => ({ name: M.label, sub: `${fmt(M, M.value)} ${M.sub}, typical ${fmt(M, M.typical)}`, v: M.p })), "Typical player 50", { cls: "wide" }));

}


function trend(A) {

    const g = A.scored.slice().reverse();
    if(g.length < 3)
        return "";
    const c = A.change, turn = c == null ? "" : Math.abs(c) < 0.5 ? "last 10 games as before" : `last 10 games ${dec(Math.abs(c), 0)} ${c > 0 ? "better" : "worse"} than before`;
    return block(`Score per game${turn ? ` <small>${turn}</small>` : ""}`,
        sheet.bars(g.map((x) => ({ v: x.score, won: x.r.won, title: `${day(x.r.start_time)}, ${x.r.won ? "won" : "lost"}, score ${r0(x.score)}` })), "Score per game, oldest first", [day(g[0].r.start_time), "dark: won, pale: lost", day(g.at(-1).r.start_time)]));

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


// the last 20 games, newest first; each leads to its match
function matchList(rows, A, H, scoring, placing) {

    const by = new Map(A.games.map((g) => [g.r.match_id, g]));
    return `<ol class="case-games">${rows.slice(0, 20).sort((a, b) => b.start_time - a.start_time).map((r) => {

        const g = by.get(r.match_id), h = H(r.hero_id);
        return `<li><a class="${r.won ? "w" : "l"}" href="${matchLink(r)}">${sheet.face(h.icon, 36)}<span><b>${esc(h.name)}</b><small>${esc(day(r.start_time))}, ${mmss(r.duration_s)}</small></span>` +
            `<span><b>${r.won ? "Won" : "Lost"}</b><small>${g?.place ? `place ${g.place}` : placing ? "…" : ""}</small></span><span class="n"><b>${scoring ? "…" : r0(g?.score)}</b><small>score</small></span>` +
            `<span class="n"><b>${r.kills} / ${r.deaths} / ${r.assists}</b><small>${short(r.net_worth)} souls</small></span></a></li>`;

    }).join("")}</ol>`;

}


// what filePaper draws with
export const look = { head, tabs, filters, overview, whole: (html) => sheet.whole("player", html) };


// The inside of the front cover, whole and with nothing over them: who they play most in the games the sheet is about, on the
// Heroes sheet the one its heading names
export function cover(P, state, { H }) {

    const { rows } = gamesOf(inHand(P, state), state), page = (id, line) => (H(id).card ? `<div class="case-cover"><p><b>${esc(H(id).name)}</b><span>${line}</span></p><img src="${esc(H(id).card)}" alt="" width="280" height="380"></div>` : "");
    if(state.tab === "heroes") {

        const list = notYet(P, state) || !rows.length ? [] : heroTable(histOf(P, state)), best = list.length && bestOf(list);
        return best ? page(best.hero_id, "wins most") : "";

    }
    const got = most(rows);
    return got ? page(got[0], got[1] === rows.length ? `in all ${rows.length} games` : `most played, ${got[1]} of ${rows.length} games`) : "";

}


export const waiting = (id, name) => look.whole(sheet.head({ name: name || `Account ${id}` }) + `<p class="nothing pending" role="status">Pulling the file</p>`);
export const failed = (id, name) => look.whole(sheet.head({ name: name || `Account ${id}` }) + `<p class="nothing" role="status">This file didn't come.</p><p><button type="button" class="retry">Ask again</button></p>`);
