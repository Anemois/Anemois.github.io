// A match's file: on its left page who won, what decided it, the lead over the whole game and the lanes, on its right one every player,
// one line each, with what they did and bought folded inside. The sheets behind it are a script of their own (sheets/, `papers`).

import { esc, rankName } from "../folders.js";
import { block, mmss, num, short, itemLink } from "../file/parts.js";
import * as sheet from "../case.js";
import { TEAMS } from "../matches/screen.js";
import { objNames, picker } from "./words.js";
import { bestFight } from "../../match/decided.js";
import { LANES } from "../../data/matchfile.js";

const REVIEW = ["mistakes", "fights", "souls", "time", "deaths"];
const when = (t) => new Date(t * 1000).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const LABEL = { match: "Result", decided: "Turning point" };
const whole = (x) => (x >= 1e5 ? `${Math.round(x / 1e3)}k` : short(x));
const ordinal = (n) => n + (["st", "nd", "rd"][n - 1] || "th");
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);


// what the winner did where the match turned: [the act, what came of it]
export function turned(A) {

    const T = A.turn, won = A.won, fight = bestFight(A);
    if(!T)
        return ["Pulled ahead bit by bit", "No single stretch decided it"];
    const said = (list) => {

        // (the Patron falls twice, and the match ends with it)
        const took = list.filter((o) => !/Patron/.test(o.name));
        return [took.length && `took ${objNames(took)}`, list.some((o) => o.name === "Weakened Patron") && "ended the game"].filter(Boolean).join(" and ");

    };
    const all = T.objectives.filter((o) => o.by === won), then = said(all);
    if(fight) {

        // only what fell after the fight came of it
        const after = said(all.filter((o) => o.t >= fight.start));
        return [`Won a fight ${fight.lost[1 - won]} for ${fight.lost[won]} at ${mmss(fight.start)}`, after ? `Then ${after}` : then && `Before it, ${then}`];

    }
    if(T.kind === "picks")
        return [`Picked off ${T.kills[won]} heroes for ${T.kills[1 - won]}`, then && `And ${then}`];
    return then ? [capital(then), ""] : ["Pulled ahead on farm", "Without winning a fight"];

}


// The winner's lead in souls over the match, above the red line when ahead, and under it what fell, all over one clock: the stretch where the
// match turned is a darker ground through both
function graph({ graph: G, A, won }) {

    if(!G || won == null)
        return "";
    const T = A?.turn, lead = [[0, 0], ...G.lead.map(([t, v]) => [t, won ? -v : v])], W = 1000, H = 100, part = (t) => Math.min(100, t / G.end * 100).toFixed(1);
    const high = Math.max(1000, ...lead.map((x) => x[1])), low = Math.min(0, ...lead.map((x) => x[1]));
    const X = (t) => (t / G.end * W).toFixed(1), Y = (v) => ((high - v) / (high - low) * H).toFixed(1), even = Y(0), end = lead.at(-1);
    const area = `M${X(lead[0][0])},${even}` + lead.map(([t, v]) => `L${X(t)},${Y(v)}`).join("") + `L${X(end[0])},${even}Z`;
    const dark = T ? `<clipPath id="mc-turn"><rect x="${X(T.from)}" y="0" width="${(X(T.to) - X(T.from)).toFixed(1)}" height="${H}"/></clipPath><path class="on" d="${area}" clip-path="url(#mc-turn)"/>` : "";
    // its words stand over it, inside the paper at both ends
    const mid = T ? (T.from + T.to) / 2 / G.end * 100 : 0, side = mid > 70 ? "right:0" : mid < 30 ? "left:0" : `left:${mid.toFixed(1)}%;transform:translateX(-50%)`;
    const says = T ? `${T.sure === "sure" ? "Decided" : "Largest swing"} ${mmss(T.from)} to ${mmss(T.to)}, +${short(T.gain)} souls` : "", every = G.end > 2700 ? 600 : 300;
    const fell = G.ticks.map((o) => `<i class="${o.k === "boss" ? "boss" : ""}${o.by === won ? " w" : ""}" style="left:${part(o.t)}%" title="${o.k === "boss" ? "Mid Boss" : "Objective"}, ${esc(TEAMS[o.by])}, ${mmss(o.t)}"></i>`).join("");
    const minutes = Array.from({ length: Math.floor((G.end - 60) / every) }, (_, i) => (i + 1) * every).map((t) => `<span style="left:${part(t)}%">${mmss(t)}</span>`).join("");
    return `<figure class="case-swing"><figcaption>${says ? `<span style="${side}">${says}</span>` : ""}</figcaption><div class="ground">${T ? `<u style="left:${part(T.from)}%;right:${(100 - part(T.to)).toFixed(1)}%"></u>` : ""}` +
        `<div class="ahead"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(TEAMS[won])}'s lead in souls over the match${says ? `. ${says}` : ""}"><path d="${area}"/>${dark}</svg><i style="top:${even}%"></i><span>${esc(TEAMS[won])} ahead in souls</span></div>` +
        `<div class="fell">${fell}</div></div><p class="clock">${minutes}</p><p class="key"><i class="w"></i> objective <i class="boss w"></i> Mid Boss<span>dark: ${esc(TEAMS[won])}, pale: ${esc(TEAMS[1 - won])}</span></p></figure>`;

}


// Who came out of each lane ahead, and by how much: the winner's two heroes to the left, the lane's losers pale
function lanes({ lanes: list, won }, { H }) {

    const w = won ?? 0, faces = (x, t) => `<span class="two${(x.lead > 0 ? 0 : 1) === t ? "" : " behind"}">${x.heroes.filter((h) => h.team === t).map((h) => `<img src="${esc(H(h.hero_id).icon)}" alt="${esc(H(h.hero_id).name)}" title="${esc(H(h.hero_id).name)}" width="34" height="34">`).join("")}</span>`;
    const by = (x, t) => `<b>${(x.lead > 0 ? 0 : 1) === t ? `+${short(Math.abs(x.lead))}` : ""}</b>`;
    return list?.length ? block("Who won the lanes <small>souls ahead at 9:00</small>", `<ol class="case-lanes">${list.map((x) => `<li><span>${LANES[x.lane] || "Lane"}</span>${faces(x, w)}${by(x, w)}${by(x, 1 - w)}${faces(x, 1 - w)}</li>`).join("")}</ol>`) : "";

}


// Both teams on one scale, the winner's share dark, even in the middle. `rows`: [name, the winner's, the loser's, says (a number in words)]
export function both(won, rows, says = whole) {

    const w = won ?? 0;
    return `<div class="case-versus"><p class="case-mark"><b>${esc(TEAMS[w])}</b><span>Even</span><b>${esc(TEAMS[1 - w])}</b></p><ol>${rows.map(([name, a, b]) =>
        `<li><span>${name}</span><strong>${says(a)}</strong><i class="track" style="--v:${(a + b ? a / (a + b) * 100 : 50).toFixed(1)}%"></i><strong>${says(b)}</strong></li>`).join("")}</ol></div>`;

}


function versus({ teams, won, A, objs }) {

    const w = won ?? 0, l = 1 - w;
    const rows = [["Kills", teams[w].kills, teams[l].kills], ["Souls", teams[w].souls, teams[l].souls], A?.fightsWon && ["Fights won", A.fightsWon[w].won, A.fightsWon[l].won],
        objs?.any && ["Objectives", objs.lost[l], objs.lost[w]]].filter(Boolean);
    return both(won, rows);

}


// the left page under its head: what decided it
function result(F, look) {

    return (F.won == null ? "" : graph(F)) + versus(F) + lanes(F, look);

}


const why = ({ A, won }) => {

    const [act, then] = A && won != null ? turned(A) : [];
    return act ? `<p class="case-why"><strong>${esc(act)}</strong>${then ? `<span>${esc(then)}</span>` : ""}</p>` : "";

};


// one player: a line, and folded in it their other numbers and all they bought, in order
function player(F, p, { H, I }, toMistakes) {

    const h = H(p.hero), name = p.name || (p.account ? `Account ${p.account}` : "Bot"), most = (k) => (p[k] && p[k] === F.best[k] ? "most of all" : "");
    const line = [esc(h.name), p.left && `left at ${mmss(p.left)}`].filter(Boolean).join(", ") + (LANES[p.lane] ? `<span class="lane">, ${LANES[p.lane]} lane</span>` : "");
    const more = [p.level && `Level ${p.level}`, p.badge && rankName(p.badge), p.place && `${ordinal(p.place)} of ${F.teams[0].players.length + F.teams[1].players.length} by score`, p.mvp > 1 && `Valve's MVP pick ${p.mvp}`].filter(Boolean).join(", ");
    const links = p.account ? `<p class="case-links"><a href="#/player/${p.account}">Open ${esc(name)}'s file</a>${toMistakes ? `<a href="${esc(toMistakes(p.account))}">Their mistakes here</a>` : ""}</p>` : "";
    // (an amount with its bar beside the match's most)
    const amount = (k) => `<span class="amount ${k}"><b>${short(p[k])}${p[k] && p[k] === F.best[k] ? `<em>best</em>` : ""}</b><i style="--v:${(p[k] / (F.best[k] || 1) * 100).toFixed(1)}%"></i></span>`;
    return `<li class="mf-player"><details class="case-fold" data-build="p${p.slot}"><summary>${sheet.face(h.icon, 40)}<span><b>${esc(name)}</b><small>${p.mvp === 1 ? `<em>MVP</em>, ` : ""}${line}</small></span>` +
        `<span class="kda">${p.k} / ${p.d} / ${p.a}</span>${amount("nw")}${amount("dmg")}${F.scored ? `<strong>${p.score == null ? (F.waits ? "…" : "–") : Math.round(p.score)}</strong>` : ""}</summary>` +
        `<div>${links}${more ? `<p class="by">${esc(more)}</p>` : ""}${sheet.figures([[short(p.dmg), "Hero damage", most("dmg")], [short(p.obj), "Objective damage", most("obj")], [short(p.heal), "Healing", most("heal")], [num(p.lh), "Last hits", `${p.dn} denied`]])}` +
        (p.buys.length ? sheet.shelf(p.buys.map((x) => ({ it: I(x.id), href: itemLink(I, x.id), note: mmss(x.t) + (x.sold ? `, sold ${mmss(x.sold)}` : ""), sold: !!x.sold }))) : `<p class="none">No items.</p>`) + `</div></details></li>`;

}


// both teams, the winner first, by souls: the score comes later, and nobody is to move then
function players(F, look, toMistakes) {

    const w = F.won ?? 0;
    return [w, 1 - w].map((t) => `<section class="block case-team${F.won != null && t !== F.won ? " lost" : ""}"><h3>${esc(TEAMS[t])}<span>K / D / A</span><span>Souls</span><span class="dmg">Damage</span>${F.scored ? `<span class="n" title="Score against typical ${esc(F.against)} on this hero">Score</span>` : ""}</h3>` +
        `<ol>${F.teams[t].players.slice().sort((a, b) => b.nw - a.nw).map((p) => player(F, p, look, toMistakes)).join("")}</ol></section>`).join("");

}


// `tab`: the sheet open; `papers`: how the ones behind the first are written ({decided(F, env), ...}; null on the way, {} when they didn't come);
// `sheets`: the ones this match has ({k, label}); `pick`: a player's account id; `tu`, `dm`: the stretch of the Time sheet and of the death map;
// `addressOf(tab, pick, {tu, dm})`: the address of a sheet
export function matchPaper(F, look, { tab = "match", sheets = [], papers = null, pick = null, tu = null, dm = null, addressOf = null } = {}) {

    const line = [`${mmss(F.dur)} long`, F.start && when(F.start), F.won != null && `match ${F.id}`].filter(Boolean).map(esc).join(" · "), has = (k) => addressOf && sheets.some((s) => s.k === k);
    // the Board is a step to the map table, so Back returns to this sheet
    const tabs = has("match") && sheets.length > 1 ? sheet.tabs(sheets.map((t) => ({ ...t, label: LABEL[t.k] || t.label, href: esc(t.k === "board" ? addressOf("board", pick, { f: tab }) : addressOf(t.k, pick)) })), tab) : "";
    const filters = REVIEW.includes(tab) && addressOf ? `<div class="filters">${picker(F, pick, (a) => addressOf(tab, a, { tu, dm }), look.H)}</div>` : "";
    const env = { ...look, pick, tu, dm, to: (k, p = pick, keep = {}) => (addressOf ? addressOf(k, p, keep) : "#") };
    // (what decided it is the Turning point's own heading.) Farm is judged against typical players: no verdict before they are here
    const body = tab === "match" ? players(F, look, has("mistakes") ? (a) => addressOf("mistakes", a) : null)
        : !papers ? `<p class="pending">Pulling this sheet</p>` : !papers[tab] ? `<p class="none" role="status">This sheet didn't come. <button type="button" class="retry">Ask again</button></p>`
        : tab === "mistakes" && F.waits ? `<p class="pending">Asking how the typical player of each hero farms</p>` : papers[tab](F, env);
    return sheet.whole("match", sheet.top(sheet.head({ name: F.won == null ? `Match ${F.id}` : `${TEAMS[F.won]} won`, line, rank: F.avg ? { name: rankName(F.avg), tier: Math.floor(F.avg / 10) } : null }) + (tab === "decided" ? "" : why(F))) + result(F, look), tabs + filters +
        `<div class="page" data-sheet="${tab}">${body}</div>`, tab === "match");

}


const slip = (name, says) => sheet.whole("match", sheet.top(sheet.head({ name })), says);
export const matchWaiting = (id) => slip(`Match ${id}`, `<p class="nothing pending" role="status">Pulling the match</p>`);


// The file can't be shown: `got` as in file.js
export function matchMissing(got) {

    const back = `<a href="#/matches">Back to the matches</a>`, says = (text) => `<p class="nothing" role="status">${text}</p>`;
    if(got.wrong != null)
        return slip("No such match", says(`&ldquo;${esc(got.wrong)}&rdquo; is no match id: an id is the number in a match's address, like 61234567. ${back}`));
    if(got.none != null)
        return slip(`Match ${got.none}`, says(`deadlock-api.com does not have this match yet. Very new matches take a few minutes; some are never recorded. ${back}`));
    if(got.empty != null)
        return slip(`Match ${got.empty}`, says(`The match has no player data. ${back}`));
    return slip("The match didn't come", says(`It couldn't be fetched (${esc(got.failed)}).`) + `<p><button type="button" class="retry">Ask again</button></p>`);

}
