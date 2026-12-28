// A match's typed file: the head with the result, the scoreboard of both teams, and each player's
// buys in order; the card pinned in the cover; and the slips for a file loading, missing or wrong.
// Data in, HTML out; no 3D. The numbers are written as today's match page writes them.

import { esc, rankName } from "../folders.js";
import { mmss, short } from "../file/parts.js";
import { print } from "../hero/card.js";
import { TEAMS } from "../matches/screen.js";
import { decidedSheet, mistakesSheet, fightsSheet, picker, whyLine, cast } from "./review.js";
import { soulsSheet, timeSheet, deathsSheet } from "./economy.js";

const ordinal = (n) => (n == null ? "" : n + (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"));
const verdictOf = (s) => (s == null ? "–" : s >= 75 ? "Dominant" : s >= 62 ? "Strong" : s >= 54 ? "Solid" : s >= 46 ? "Average" : s >= 38 ? "Below average" : "Struggling");
const grade = (s) => (s == null ? "" : s >= 55 ? "up" : s <= 45 ? "down" : "");
export const when = (t) => new Date(t * 1000).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

const head = (no, name, under = "") => `<header class="sheet-head"><p class="case-no">${no}</p><h2 tabindex="-1">${esc(name)}</h2>${under}</header>`;


// the result: "Hidden King won 34 to 29"
export function verdict(F) {

    const { won, teams } = F;
    return won == null ? `Match ${F.id}` : `${TEAMS[won]} won ${teams[won].kills} to ${teams[1 - won].kills}`;

}


// the strip under the head: each team's kills and souls, the length and the lobby's rank, and the
// share of the souls as one bar; `brief`: one line, for the sheets after the scoreboard
function result(F, brief = false) {

    if(brief) {

        const side = (t) => `<span class="t${t}${F.won === t ? " won" : ""}">${TEAMS[t]} <b>${F.teams[t].kills}</b> <small>${short(F.teams[t].souls)}</small></span>`;
        return `<p class="mf-result brief">${side(0)}<span class="mf-mid"><b>${mmss(F.dur)}</b></span>${side(1)}</p>`;

    }
    const side = (t) => `<div class="mf-side t${t}${F.won === t ? " won" : ""}"><span>${TEAMS[t]}</span><b>${F.teams[t].kills}</b><small>${short(F.teams[t].souls)} souls</small>${F.won === t ? "<em class=\"stamp\">Victory</em>" : ""}</div>`;
    const all = F.teams[0].souls + F.teams[1].souls;
    const pa = all ? (100 * F.teams[0].souls) / all : 50;
    const pct = (x) => `${Math.round(x)}%`;
    return `<div class="mf-result">${side(0)}<div class="mf-mid"><b>${mmss(F.dur)}</b>${F.avg ? `<small>${esc(rankName(F.avg))} average</small>` : ""}</div>${side(1)}` +
        (all ? `<p class="mf-share" role="img" aria-label="Share of souls: ${TEAMS[0]} ${pct(pa)}, ${TEAMS[1]} ${pct(100 - pa)}"><small>${pct(pa)}</small><span><i style="width:${pa.toFixed(1)}%"></i></span><small>${pct(100 - pa)}</small></p>` : "") + `</div>`;

}


// one player's line on the scoreboard: who, their score, then the columns of today's table
function player(F, p, { H, I }) {

    const b = F.best;
    const mark = (k, text) => `<span class="${p[k] && p[k] === b[k] ? "best" : ""}">${text}</span>`;
    const hero = H(p.hero);
    const who = p.account ? `<a href="#/player/${p.account}">${esc(p.name || "Account " + p.account)}</a>` : "Bot";
    const medal = p.mvp ? `<b class="mvp" title="${p.mvp === 1 ? "Valve's MVP" : `Valve's MVP pick ${p.mvp}`}">${p.mvp === 1 ? "MVP" : ordinal(p.mvp)}</b>` : "";
    const lane = p.lane ? ` · <i class="lane">${({ 1: "Yellow", 4: "Blue", 6: "Green" })[p.lane]}</i>` : "";
    const score = F.scored ? `<p class="mf-score" title="Score against typical ${esc(F.against)} on this hero">${p.score == null ? (F.waits ? "…" : "–") : `<b class="${grade(p.score)}" title="${esc(verdictOf(p.score))}">${Math.round(p.score)}</b><small>${p.place === 1 ? "★ 1st" : ordinal(p.place)}</small>`}</p>` : "";
    const items = p.final.map((x) => `<span class="it" title="${esc(I(x.id).name)} · ${mmss(x.t)}">${print(I(x.id).icon)}<i>${esc(I(x.id).name.slice(0, 2))}</i></span>`).join("");
    return `<li class="mf-player${p.left ? " gone" : ""}"><div class="mf-who"><span class="pic">${print(hero.icon)}<i aria-hidden="true">${esc(hero.name.slice(0, 1))}</i></span>` +
        `<span class="lvl" title="Level">${p.level || ""}</span><p><span class="nm">${who}${medal}</span><small>${esc(hero.name)}${lane}${p.badge ? " · " + esc(rankName(p.badge)) : ""}${p.left ? ` · <b class="down">left at ${mmss(p.left)}</b>` : ""}</small></p>${score}</div>` +
        `<dl class="mf-cols"><div><dt>Souls</dt><dd>${mark("nw", short(p.nw))}</dd></div>` +
        `<div><dt>K / D / A</dt><dd>${mark("k", p.k)} / <span class="${p.d === b.d ? "best" : ""}">${p.d}</span> / ${mark("a", p.a)}</dd></div>` +
        `<div><dt>Hero dmg</dt><dd>${mark("dmg", short(p.dmg))}</dd></div><div><dt>Obj dmg</dt><dd>${mark("obj", short(p.obj))}</dd></div>` +
        `<div><dt>Healing</dt><dd>${mark("heal", short(p.heal))}</dd></div><div><dt>LH / DN</dt><dd>${mark("lh", p.lh)} / ${p.dn}</dd></div></dl>` +
        `<div class="mf-items" aria-label="Items at the end">${items || '<small class="dim">No items.</small>'}</div></li>`;

}


// every purchase of one player in order, sold ones struck out
function buys(p, { H, I }) {

    const list = p.buys.map((x) => `<li class="${x.sold ? "sold" : ""}"><b>${mmss(x.t)}</b> ${esc(I(x.id).name)}${x.sold ? ` <small>sold ${mmss(x.sold)}</small>` : ""}</li>`).join("");
    return `<details data-build="m${p.slot}"><summary><span>${esc(p.name || (p.account ? "Account " + p.account : "Bot"))}</span><small>${esc(H(p.hero).name)} · ${p.buys.length} buys</small></summary>` +
        `<ol class="mf-buys">${list || "<li>No items.</li>"}</ol></details>`;

}


// `tab`: the sheet open; `sheets`: the ones this match has ({k, label}); `pick`: a player's account id;
// `tu`, `dm`: the stretch of the Time sheet and of the death map; `addressOf(tab, pick, {tu, dm})`: the
// address of a sheet
export function matchPaper(F, look, { tab = "match", sheets = [], pick = null, tu = null, dm = null, addressOf = null } = {}) {

    const kicker = `Match ${F.id}${F.start ? " · " + esc(when(F.start)) : ""}${F.ranked ? " · ranked" : ""}`;
    const tabs = sheets.length > 1 && addressOf ? `<nav class="index-tabs mf-tabs n${sheets.length}" aria-label="Sheets in the file">${sheets.map((t) => t.k === "board"
        // the Board is a step to the map table, so Back returns to this sheet
        ? `<a href="${addressOf("board", pick, { f: tab })}" class="mf-board" data-board><i aria-hidden="true">⌖</i>${esc(t.label)}</a>`
        : `<a href="${addressOf(t.k, pick)}" data-turn="${t.k}"${t.k === tab ? ` aria-current="page"` : ""}>${esc(t.label)}</a>`).join("")}</nav>` : "";
    const pickOn = ["mistakes", "fights", "souls", "time", "deaths"].includes(tab);
    const keep = { tu, dm };
    const filters = pickOn && addressOf ? `<div class="filters">${picker(F, pick, (a) => addressOf(tab, a, keep), look.H)}</div>` : "";
    let sheet;
    if(tab === "souls")
        sheet = soulsSheet(F, look, pick, (a) => addressOf(tab, a));
    else if(tab === "time")
        sheet = timeSheet(F, look, pick, tu, (k) => addressOf(tab, pick, { tu: k }));
    else if(tab === "deaths")
        sheet = deathsSheet(F, look, pick, dm, (k) => addressOf(tab, pick, { dm: k }));
    else if(tab === "decided")
        sheet = decidedSheet(F);
    else if(tab === "mistakes")
        // farm is judged against typical players: no verdict before they are here
        sheet = F.waits ? `<p class="pending">Asking how the typical player of each hero farms</p>` : mistakesSheet(F, look, pick);
    else if(tab === "fights")
        sheet = fightsSheet(F, look, pick);
    else {

        const teams = [0, 1].map((t) => `<section class="block mf-team t${t}${F.won === t ? " won" : ""}"><h3>${TEAMS[t]}${F.won === t ? " <em>Victory</em>" : ""}</h3>` +
            `<ol>${F.teams[t].players.map((p) => player(F, p, look)).join("")}</ol></section>`).join("");
        const built = [0, 1].map((t) => `<div class="mf-built"><h4>${TEAMS[t]}</h4>${F.teams[t].players.map((p) => buys(p, look)).join("")}</div>`).join("");
        sheet = `<h3 class="mf-title">Scoreboard</h3>${teams}<section class="block"><h3>What each player built</h3>${built}</section>`;

    }
    return head(kicker, verdict(F)) + result(F, tab !== "match") + tabs + filters + `<div class="page" data-sheet="${tab}">${sheet}</div>`;

}


// pinned inside the cover: the reel's label, as an exhibit card
// `pick`, `castOf(account)`: the player picked, and the address that picks one (none: no list)
export function matchCard(F, { pick = null, castOf = null, H = null } = {}) {

    return whyLine(F) + `<div class="mf-card"><p class="case-no">Exhibit</p><p class="mf-reel" aria-hidden="true"></p><b>Match ${F.id}</b>` +
        `<span>${F.won == null ? "" : esc(TEAMS[F.won]) + " won"}</span><span>${mmss(F.dur)}${F.avg ? " · " + esc(rankName(F.avg)) : ""}</span>${F.start ? `<small>${esc(when(F.start))}</small>` : ""}</div>` + (castOf ? cast(F, pick, castOf, H) : "");

}


export const matchWaiting = (id) => head(`Match file No. ${esc(id)}`, "Threading the reel…") + `<p class="nothing" role="status">The match is coming in.</p>`;


// The file can't be shown: `got` is {wrong: the text that is no id}, {none: id} (the API has no such match),
// {empty: id} (no players in it) or {failed: why}
export function matchMissing(got) {

    if(got.wrong != null)
        return head("Match file", "No such reel") + `<p class="stamp big">No file</p><p class="nothing" role="status">&ldquo;${esc(got.wrong)}&rdquo; is no match id: an id is the number in a match's address, like 61234567. <a href="#/matches">Back to the reels</a></p>`;
    if(got.none != null)
        return head(`Match file No. ${got.none}`, "Reel not found") + `<p class="stamp big">No file</p><p class="nothing" role="status">deadlock-api.com does not have this match yet. Very new matches take a few minutes; some are never recorded. <a href="#/matches">Back to the reels</a></p>`;
    if(got.empty != null)
        return head(`Match file No. ${got.empty}`, "A blank reel") + `<p class="nothing" role="status">The match has no player data.</p>`;
    return head("Match file", "The reel snapped") + `<p class="stamp big">File missing</p><p class="nothing" role="status">The match couldn't be fetched (${esc(got.failed)}). <button type="button" class="retry">Try again</button></p>`;

}
