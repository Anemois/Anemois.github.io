// The whole typed file in the folder: the head (case number, name, rank), the index tabs, the
// filters and the sheet the address names.

import { esc, rankName } from "../folders.js";
import { SHEETS, MODES, RANGES, RESULTS, fileAddress, fileGames, early, inHand, notYet } from "../../data/playerfile.js";
import { asOf } from "../../asof.js";
import { overviewSheet } from "./overview.js";
import { heroesSheet } from "./heroes.js";
import { performanceSheet } from "./performance.js";
import { laningSheet } from "./laning.js";
import { analysisSheet } from "./analysis.js";
import { economySheet } from "./economy.js";
import { buildsSheet } from "./builds.js";

const DRAW = {heroes: heroesSheet, performance: performanceSheet, laning: laningSheet, analysis: analysisSheet, economy: economySheet, builds: buildsSheet};
const PARTS = {profile: "the profile", rank: "the rank", history: "the match history", games: "the recent games", buys: "what was bought", lobbies: "the lobbies",
    typical: "the typical players", typicalBrawl: "the street brawl players", mates: "the people played with", rivals: "the people played against", names: "some names"};
const day = (t) => (t ? new Date(t * 1000).toLocaleDateString("en-GB", {day: "numeric", month: "short", year: "numeric"}) : "");


// The people played with and against, under the Overview sheet as on the flat site. They are asked for when
// this block comes near the reader's eye (playerdesk.js finds it by its data-part)
function company(P) {

    const asked = P.missing.includes("mates") && P.missing.includes("rivals");
    if(!P.mates)
        return asked ? "" : `<div class="company" data-part="people"><section class="block"><h3>Played with and against</h3><p class="pending">Going through who was in their games</p></section></div>`;
    const pct = (x) => `${(x * 100).toFixed(0)}%`;
    const list = (rows, key) => (rows.length
        ? `<ol class="people">${rows.map((r) => `<li><a href="#/player/${r[key]}">${esc(P.names[r[key]]?.personaname || "Account " + r[key])}</a><span>${pct(r.wins / r.matches_played)}</span><small>${r.matches_played.toLocaleString("en-US")} games</small></li>`).join("")}</ol>`
        : `<p class="none">No one twice or more.</p>`);
    return `<div class="company" data-part="people"><section class="block"><h3>Played with</h3>${list(P.mates, "mate_id")}</section>` +
        `<section class="block"><h3>Played against <small>your win rate</small></h3>${list(P.rivals, "enemy_id")}</section></div>`;

}


// what every file starts with: the case number, the name, the rank stamped
function head(P, name) {

    const last = P.history[0] || P.bought?.[0];
    return `<header class="sheet-head"><p class="case-no">Case file No. ${P.id}</p><h2 tabindex="-1">${esc(name)}</h2>` +
        `<p class="rankline"><span class="stamp">${esc(rankName(P.rank?.badge || 0))}</span>${last ? `<span>last seen ${esc(day(last.start_time))}</span>` : ""}</p></header>`;

}


// the index tabs: real links to each sheet's address, the current one marked
function tabs(P, state) {

    return `<nav class="index-tabs" aria-label="Sheets in the file">${SHEETS.map((t) => `<a href="${fileAddress(P.id, {...state, tab: t.k})}" data-turn="${t.k}"` +
        `${t.k === state.tab ? ` aria-current="page"` : ""}>${t.label}</a>`).join("")}</nav>`;

}


// the filters: each choice is the address it leads to
function filters(P, state, F, H) {

    const sel = (label, opts, key) => `<label><span>${label}</span><select data-filter aria-label="${label}">${opts.map((o) => `<option value="${fileAddress(P.id, {...state, timing: false, [key]: o.k})}"${o.k === state[key] ? " selected" : ""}>${o.label}</option>`).join("")}</select></label>`;
    const heroes = [{k: null, label: "All heroes"}, ...F.heroIds.map((h) => ({k: h, label: H(h).name})).sort((a, b) => a.label.localeCompare(b.label))];
    return `<div class="filters">${sel("Mode", MODES, "mode")}${sel("Range", RANGES, "range")}${sel("Result", RESULTS, "result")}${sel("Hero", heroes, "hero")}` +
        `<span class="count">${early(P) ? `<b>${F.all.length}</b> games` : `<b>${F.A.scored.length}</b> of ${F.all.length} games scored`}</span></div>`;

}


const TYPED = {head, tabs, filters, overview: overviewSheet, whole: (html) => html};


// `P`: the player, as far as it is in (playerfile.js); `state`: fileState of the address; `H(id)`: {name, slug} of a hero,
// `I(id)` of an item; `extra`: what the Analysis or Builds sheet reads beside the games (playerdesk.js; null while it is on its way); `look`: how the head, the
// tabs, the filters and the sheets are drawn, when not as office.html has them (case.js; `sheets`: all but the Overview, null while
// their script is on its way, {} when it didn't come)
export function filePaper(P, state, { H, I, patches = [], fallbackName = "", extra = null, look = TYPED }) {

    const name = P.profile?.personaname || fallbackName || `Account ${P.id}`;
    const missing = P.missing.filter((m) => PARTS[m]);
    const gap = missing.length ? `<p class="gap" role="status">Part of this file didn't come: ${esc(missing.map((m) => PARTS[m]).join(", "))}. What's here is what came.</p>`
        : P.asOf ? `<p class="gap" role="status">The newest games couldn't be asked for: this is the file ${esc(asOf(P.asOf / 1000))}.</p>` : "";
    const top = look.head(P, name) + look.tabs(P, state);
    if(P.noGames)
        return look.whole(top + gap + `<p class="nothing">No matches on file. A private match history or a new account looks like this.</p>`);
    if(notYet(P, state))
        return look.whole(top + gap + `<p class="nothing pending" role="status">Pulling these games</p>`);
    if(!P.history.length && !P.games.length && !P.bought?.length)
        return look.whole(top + gap);
    const F = fileGames(inHand(P, state), state);
    const draw = state.tab === "overview" ? look.overview : look.sheets === undefined ? DRAW[state.tab] : look.sheets?.[state.tab];
    const body = !draw ? (look.sheets ? `<p class="none" role="status">This sheet didn't come. <button type="button" class="retry">Ask again</button></p>` : `<p class="pending" role="status">Pulling this sheet</p>`) : F.rows.length ? draw({P, H, I, state, patches, extra, ...F}) : `<p class="nothing">No games match these filters.</p>`;
    return look.whole(top + gap + look.filters(P, state, F, H) +
        `<div class="page" data-sheet="${state.tab}">${body}${state.tab === "overview" ? company(P) : ""}</div>`);

}
