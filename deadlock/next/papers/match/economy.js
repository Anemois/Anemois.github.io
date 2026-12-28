// The last three sheets of a match's file: Souls (every hero's souls over the game, souls a minute by
// stretch, the picked player's buys against players who bought in the same order, the lanes at 9:00),
// Time (what each hero spent the game on) and Deaths (what killed each hero, and the map of where they
// died). Rewritten from today's match page (matchreport.js econCards, lanesCard, timeCard, killedCard,
// mapCard), whose words and numbers it keeps. Data in, HTML out; no 3D.
// `pick`: the account id of the player picked; their line, row and deaths are marked in red.

import { esc, num, mmss, short } from "../file/parts.js";
import { print } from "../hero/card.js";
import { TEAMS } from "../matches/screen.js";
import { ITEM_OFF } from "../../match/souls.js";
import { LANE_BIG } from "../../match/lanes.js";
import { KILL_KINDS, HELD } from "../../match/killers.js";
import { TIME_FROM, LATE_FROM } from "../../match/timeuse.js";
import { groundPaths } from "../../data/ground.js";
import { boardLink } from "./review.js";

const pct = (x) => `${Math.round(x * 100)}%`;
const secs = (x) => `${Math.round(x)} s`;
const place = (n) => n + (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th");
const LANES = { 1: "Yellow", 4: "Blue", 6: "Green" };
const HELD_WORD = { stun: "stunned", sleep: "asleep", tether: "tethered", root: "rooted" };
const block = (title, body, cls = "") => `<section class="block rv ec ${cls}"><h3>${title}</h3>${body}</section>`;
const legend = (items) => `<ul class="ec-legend">${items.join("")}</ul>`;
const median = (a) => {

    const s = [...a].sort((x, y) => x - y), m = s.length >> 1;
    return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0;

};


// the names of the file's players by slot, and one player's cell: their face, name and hero
function people(F, H) {

    const by = new Map(F.teams.flatMap((t) => t.players).map((p) => [p.slot, p]));
    const nameOf = (P) => by.get(P.slot)?.name || null;
    const who = (P) => {

        const h = H(P.hero_id), name = nameOf(P);
        return `<span class="ec-who"><i class="rv-face">${print(h.icon)}<b aria-hidden="true">${esc(h.name.slice(0, 2))}</b></i>` +
            `<span class="nm">${name ? `${esc(name)}<small>${esc(h.name)}</small>` : esc(h.name)}</span></span>`;

    };
    return { nameOf, who };

}


// small tabs inside a sheet: a stretch of the game ({k, label, n}), each its own address
const stretchTabs = (list, on, linkOf, label) => `<nav class="ec-stretch" aria-label="${label}">${list.map((x) =>
    `<a href="${esc(linkOf(x.k))}" data-turn="${x.k}"${x.k === on ? ' aria-current="page"' : ""}>${esc(x.label)}${x.n != null ? ` <small>${x.n}</small>` : ""}</a>`).join("")}</nav>`;


// ---- Souls

const ITEM_DOT = LANE_BIG; // items this dear (tier 3 and up) are marked on the picked player's line


// a value on a [time, value] line, straight between its points
function lineAt(line, t) {

    for(let i = 1; i < line.length; i++)
        if(line[i][0] >= t) {

            const [a, va] = line[i - 1], [b, vb] = line[i];
            return b > a ? va + (vb - va) * ((t - a) / (b - a)) : vb;

        }
    return line[line.length - 1][1];

}


// every hero's souls over the game; the picked player's line bold in red over the rest, their lane
// opponents dashed, their dearer items as dots and their deaths as crosses
function soulsGraph(E, H, I, me) {

    const W = 1000, Hh = 300;
    const top = Math.max(1000, ...E.players.flatMap((P) => P.line.map((x) => x[1])));
    const step = [2000, 5000, 10000, 20000, 25000, 50000].find((s) => top / s <= 5) || 100000;
    const X = (t) => (t / E.dur) * W, Y = (v) => Hh - (v / top) * Hh;
    const px = (t) => ((t / E.dur) * 100).toFixed(2), py = (v) => ((1 - v / top) * 100).toFixed(2);
    const opp = me ? E.players.filter((P) => P.team !== me.team && me.lane != null && P.lane === me.lane) : [];
    const cls = (P) => `el t${P.team}${!me ? "" : P === me ? " me" : opp.includes(P) ? " opp" : " dim"}`;
    const line = (P) => `<path class="${cls(P)}" d="${P.line.map(([t, v], i) => `${i ? "L" : "M"}${X(t).toFixed(1)},${Y(v).toFixed(1)}`).join("")}"><title>${esc(H(P.hero_id).name)}: ${short(P.line[P.line.length - 1][1])}</title></path>`;
    const grid = [], yl = [], xl = [];
    for(let v = step; v < top; v += step) {

        grid.push(`<line class="grid" x1="0" x2="${W}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/>`);
        yl.push(`<span class="ec-y" style="top:${py(v)}%">${short(v)}</span>`);

    }
    const every = E.dur > 2700 ? 600 : 300;
    for(let t = every; t < E.dur - 60; t += every) {

        grid.push(`<line class="grid" x1="${X(t).toFixed(1)}" x2="${X(t).toFixed(1)}" y1="0" y2="${Hh}"/>`);
        xl.push(`<span class="ec-x" style="left:${px(t)}%">${mmss(t)}</span>`);

    }
    const order = [...E.players.filter((P) => P !== me && !opp.includes(P)), ...opp, ...(me ? [me] : [])];
    const dots = me ? me.items.filter((x) => (x.cost || 0) >= ITEM_DOT && x.t <= E.dur).map((x) =>
        `<i class="ec-dot" style="left:${px(x.t)}%;top:${py(me.line.length > 1 ? lineAt(me.line, x.t) : 0)}%" title="${esc(I(x.id).name)} · ${mmss(x.t)}"></i>`).join("") : "";
    const died = me ? me.deaths.map((t) => `<i class="ec-death" style="left:${px(t)}%;top:${py(lineAt(me.line, t))}%" title="Died ${mmss(t)}"></i>`).join("") : "";
    return `<div class="ec-graph"><svg viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none" role="img" aria-label="Each hero's souls over the game">` +
        grid.join("") + order.map(line).join("") + `</svg>${yl.join("")}${xl.join("")}${died}${dots}</div>`;

}


// souls a minute in each stretch and over the game, every player with their place in the lobby (the
// top and bottom three marked) and each team's median; a name picks that player
function soulsTable(E, who, me, pickOf) {

    const heads = [...E.stretches.map((x) => x.label), "Game"];
    const val = (P, i) => (i < E.stretches.length ? P.rates[i] : P.whole);
    const cell = (P, i) => {

        const v = val(P, i);
        return v == null ? `<td class="n none">–</td>` : `<td class="n ${P.mark[i]}">${num(v)}<small>${place(P.place[i])}</small></td>`;

    };
    const row = (P) => {

        const to = P.account_id ? pickOf(Number(P.account_id)) : null;
        return `<tr class="${P === me ? "me" : ""}"><td class="pl">${to ? `<a href="${esc(to)}">${who(P)}</a>` : who(P)}</td>${heads.map((_, i) => cell(P, i)).join("")}</tr>`;

    };
    const side = (t) => `<tbody class="t${t}"><tr class="tm"><th colspan="${heads.length + 1}">${esc(TEAMS[t])}${E.won === t ? " <em>Victory</em>" : ""}</th></tr>` +
        E.players.filter((P) => P.team === t).sort((a, b) => (b.whole ?? -1) - (a.whole ?? -1)).map(row).join("") +
        `<tr class="med"><td class="pl">Median</td>${heads.map((_, i) => `<td class="n">${num(E.teamMedian[i][t])}</td>`).join("")}</tr></tbody>`;
    return `<div class="ec-scroll"><table class="ec-tab"><thead><tr><th>Player</th>${heads.map((h) => `<th class="n">${esc(h)}</th>`).join("")}</tr></thead>${side(0)}${side(1)}</table></div>`;

}


// the picked player's buys in order on one time scale: a mark at each buy and, for big items with a
// same-order usual time, a tick there and a bar between the two, in red when off by enough to count
function buyTimes(me, I, dur, name) {

    if(!me.items.length)
        return "";
    const end = Math.max(dur, ...me.items.map((x) => Math.max(x.t, x.usual || 0))) || 1;
    const at = (t) => ((Math.min(t, end) / end) * 100).toFixed(2);
    const diff = (x) => (x.off == null ? "–" : `${x.off < 0 ? "−" : "+"}${mmss(Math.abs(x.off))}`);
    const ticks = [];
    for(let t = 600; t < end - 150; t += 600)
        ticks.push(`<span style="left:${at(t)}%">${mmss(t)}</span>`);
    const row = (x) => {

        const big = (x.cost || 0) >= ITEM_DOT, mark = x.early ? "up" : x.late ? "down" : "";
        const span = x.usual ? `<i class="bt-span" style="left:${at(Math.min(x.t, x.usual))}%;width:${(at(Math.max(x.t, x.usual)) - at(Math.min(x.t, x.usual))).toFixed(2)}%"></i><i class="bt-usual" style="left:${at(x.usual)}%" title="Average ${mmss(x.usual)}"></i>` : "";
        // with the share known: how many of the same-order players bought it later; else the gap to the average
        const fig = x.share != null ? `<b title="Average ${mmss(x.usual)} (${diff(x)})">${Math.round((1 - x.share) * 100)}%</b><small>bought it later</small>` :
            `<b>${diff(x)}</b><small>${x.usual ? `avg ${mmss(x.usual)}` : "no usual"}</small>`;
        return `<li class="bt-row${big ? " big" : ""}${mark ? " " + mark : ""}"><span class="bt-it"><i class="it">${print(I(x.id).icon)}</i><span>${esc(I(x.id).name)}<small>${mmss(x.t)}${x.sold ? ` · sold ${mmss(x.sold)}` : ""}</small></span></span>` +
            `<span class="bt-track">${span}<i class="bt-gem" style="left:${at(x.t)}%"></i></span><span class="bt-off">${big ? fig : ""}</span></li>`;

    };
    const big = me.items.filter((x) => (x.cost || 0) >= ITEM_DOT && x.off != null);
    const figs = big.length ? `<div class="rv-figs"><div class="rv-fig"><span>Sooner than most</span><b>${big.filter((x) => x.early).length}</b><small>of ${big.length} items at 3,200+</small></div>` +
        `<div class="rv-fig"><span>Later than most</span><b>${big.filter((x) => x.late).length}</b><small>of ${big.length} items at 3,200+</small></div></div>` : "";
    return block(`Buy times, ${esc(name)}`, figs + `<div class="bt"><div class="bt-scale">${ticks.join("")}</div><ol class="bt-list">${me.items.map(row).join("")}</ol></div>`, "ec-buys");

}


// the lanes at 9:00: per lane, which side was ahead in souls and which bought its first tier 3 item
// sooner, then each hero's souls, last hits, denies, deaths and first tier 3 item against its usual time
function lanesBlock(lanes, I, who, pick) {

    if(!lanes?.length)
        return "";
    const off = (b) => {

        if(b.off == null)
            return "";
        const big = Math.abs(b.off) >= Math.max(ITEM_OFF[0], ITEM_OFF[1] * b.usual);
        return `<small class="${big ? (b.off < 0 ? "up" : "down") : ""}">${b.off < 0 ? "−" : "+"}${mmss(Math.abs(b.off))}</small>`;

    };
    const row = (L) => {

        const lh = L.possible ? `${num(L.lh)}<small>of ${num(L.possible)}</small>` : num(L.lh);
        const big = L.big ? `<span class="ln-big${L.first ? " first" : ""}" title="${esc(I(L.big.id).name)} · ${mmss(L.big.t)}"><i class="it">${print(I(L.big.id).icon)}</i><span><b>${mmss(L.big.t)}</b>${off(L.big)}</span></span>` : '<span class="dim">–</span>';
        return `<tr class="t${L.team}${pick && Number(L.account_id) === pick ? " me" : ""}"><td class="pl">${who(L)}</td><td class="n">${num(L.souls)}</td><td class="n">${lh}</td>` +
            `<td class="n">${num(L.denies)}</td><td class="n${L.deaths ? " down" : ""}">${L.deaths}</td><td class="n">${big}</td></tr>`;

    };
    const lane = (x) => {

        const ahead = x.lead > 0 ? 0 : 1;
        const race = !x.race ? "" : x.race.team == null
            ? `<span class="ln-race">${x.race.by < 1 ? "First tier 3 items at the same time" : `First tier 3 items ${secs(x.race.by)} apart`}</span>`
            : `<span class="ln-race">Tier 3 first: <b class="t${x.race.team}">${esc(TEAMS[x.race.team])}</b>, ${mmss(x.race.by)} sooner</span>`;
        return `<tbody class="ln"><tr class="ln-h"><th colspan="6"><span class="ln-top"><i class="lane">${esc(LANES[x.lane] || "Lane " + x.lane)}</i>` +
            `<span class="ln-lead">${x.lead ? `<b class="t${ahead}">${esc(TEAMS[ahead])} +${short(Math.abs(x.lead))}</b>` : "Even"}</span></span>${race}</th></tr>` + x.heroes.map(row).join("") + `</tbody>`;

    };
    return block("Lanes at 9:00", `<div class="ec-scroll"><table class="ec-tab ln-tab"><thead><tr><th>Player</th><th class="n">Souls</th><th class="n">Last hits</th><th class="n">Denies</th><th class="n">Deaths</th><th class="n">First tier 3</th></tr></thead>${lanes.map(lane).join("")}</table></div>`, "ec-lanes");

}


// `pickOf(account)`: the address of this sheet with that player picked
export function soulsSheet(F, { H, I }, pick, pickOf) {

    const E = F.E, { nameOf, who } = people(F, H);
    const me = pick ? E.players.find((P) => Number(P.account_id) === pick) || null : null;
    const keys = [`<li><i class="ec-key t0"></i>${esc(TEAMS[0])}</li>`, `<li><i class="ec-key t1"></i>${esc(TEAMS[1])}</li>`];
    if(me) {

        keys.push(`<li><i class="ec-key me"></i>${esc(nameOf(me) || H(me.hero_id).name)}</li>`);
        if(E.players.some((P) => P.team !== me.team && me.lane != null && P.lane === me.lane))
            keys.push(`<li><i class="ec-key opp"></i>Lane opponents</li>`);
        if(me.items.some((x) => (x.cost || 0) >= ITEM_DOT))
            keys.push(`<li><i class="ec-dot key"></i>Items at 3,200+</li>`);
        if(me.deaths.length)
            keys.push(`<li><i class="ec-death key"></i>Deaths</li>`);

    }
    const hint = me ? "" : `<p class="dim ec-hint">Pick a player to see their line, their lane opponents and their buys.</p>`;
    return block("Souls over the game", legend(keys) + soulsGraph(E, H, I, me) + hint, "ec-souls") +
        block("Souls a minute", soulsTable(E, who, me, pickOf), "ec-rate") + (me ? buyTimes(me, I, E.dur, nameOf(me) || H(me.hero_id).name) : "") +
        lanesBlock(F.lanes, I, who, pick);

}


// ---- Time

const TIME_PARTS = [["npc", "Troopers, structures"], ["neutral", "Camps, Sinners, Mid Boss"], ["heroes", "Fighting heroes"], ["out", "Out of combat"], ["dead", "Dead"]];


// where each player's time went from 10:00 on (or from 20:00, alive), one bar each; the tick on every
// bar is the lobby's median farm share. `stretch`: "late" or null; `linkOf(k)`: a stretch's address
export function timeSheet(F, { H }, pick, stretch, linkOf) {

    const A = F.A, { who } = people(F, H);
    const late = stretch === "late" && A.players.some((P) => P.time?.late);
    const T0 = (P) => (late ? P.time?.late : P.time) || null;
    const shares = A.players.map((P) => T0(P)?.farm).filter((v) => v != null).sort((a, b) => a - b);
    const mid = shares.length ? shares[Math.floor((shares.length - 1) / 2)] / 2 + shares[Math.ceil((shares.length - 1) / 2)] / 2 : null;
    const parts = late ? TIME_PARTS.filter(([k]) => k !== "dead") : TIME_PARTS;
    const row = (P) => {

        const T = T0(P);
        const bar = T ? parts.map(([k, label]) => `<i class="tu-${k}" style="width:${(T[k] * 100).toFixed(1)}%" title="${esc(label)}: ${pct(T[k])}"></i>`).join("") : "";
        return `<div class="tu-row${pick && Number(P.account_id) === pick ? " me" : ""}">${who(P)}` +
            (T ? `<span class="tu-bar">${bar}${mid != null ? `<b class="tu-mid" style="--at:${mid.toFixed(3)}"></b>` : ""}</span><b class="tu-farm">${pct(T.farm)}</b>`
                : `<span class="tu-bar none"></span><b class="tu-farm none">–</b>`) + `</div>`;

    };
    const side = (t) => `<div class="ec-team t${t}"><h4>${esc(TEAMS[t])}${A.won === t ? " <em>Victory</em>" : ""}</h4>` +
        A.players.filter((P) => P.team === t).sort((a, b) => (T0(b)?.farm ?? -1) - (T0(a)?.farm ?? -1)).map(row).join("") + `</div>`;
    const keys = parts.map(([k, label]) => `<li><i class="tu-${k}"></i>${esc(label)}</li>`);
    if(mid != null)
        keys.push(`<li><b class="tu-mid"></b>Lobby median farming ${pct(mid)}</li>`);
    const tabs = A.players.some((P) => P.time?.late) ? stretchTabs([{ k: "all", label: `From ${mmss(TIME_FROM)}` }, { k: "late", label: `From ${mmss(LATE_FROM)}, alive` }], late ? "late" : "all", linkOf, "Stretch of the game") : "";
    return block(late ? `Time alive from ${mmss(LATE_FROM)}` : `Time from ${mmss(TIME_FROM)}`, tabs + legend(keys) + `<div class="ec-teams">${side(0)}${side(1)}</div>`, "ec-time");

}


// ---- Deaths

const KILL_PARTS = { gun: "Guns", ability: "Abilities", melee: "Melee", other: "Items, other", units: "Troopers, structures" };
export const PHASES = [
    { k: "all", label: "All", from: 0, to: Infinity },
    { k: "lane", label: "To 9:00", from: 0, to: 540 },
    { k: "mid", label: "9:00 to 20:00", from: 540, to: 1200 },
    { k: "late", label: "20:00 on", from: 1200, to: Infinity },
];


// what killed each hero, from the lethal damage: one bar per player split by kind, the enemy hero who
// did the most of it, and the seconds they were held by enemy heroes against the lobby
function killedBlock(A, H, who, pick, toBoard) {

    if(!A.killed && !A.held)
        return "";
    const helds = A.players.map((P) => P.held?.held || 0);
    const most = Math.max(...helds, 1), mid = median(helds);
    const row = (P) => {

        const K = P.killed, C = P.held;
        const bar = K ? KILL_KINDS.filter((k) => K.shares[k] > 0).map((k) => `<i class="kb-${k}" style="width:${(K.shares[k] * 100).toFixed(1)}%" title="${esc(KILL_PARTS[k])}: ${pct(K.shares[k])}"></i>`).join("") : "";
        const top = K?.top ? H(K.top.hero_id) : null;
        // the hero who did the most leads to the map table just before the first death they finished, both marked
        const inner = top ? `<i class="rv-face">${print(top.icon)}<b aria-hidden="true">${esc(top.name.slice(0, 2))}</b></i><b>${pct(K.top.share)}</b>` : "";
        const by = top ? A.players.find((x) => x.team !== P.team && x.hero_id === K.top.hero_id)?.slot : null;
        const first = toBoard && by != null ? A.map?.deaths?.find((x) => x.slot === P.slot && x.killer === by) : null;
        const topHtml = !top ? `<span class="kb-top none">–</span>` : first
            ? `<a class="kb-top" href="${esc(toBoard(first.t - 8, "killer", [P.slot, by]))}" title="${esc(top.name)}: their first kill on ${esc(H(P.hero_id).name)}, ${mmss(first.t)}, on the board">${inner}</a>`
            : `<span class="kb-top" title="${esc(top.name)}">${inner}</span>`;
        const gauge = `<i class="kb-gauge"><i style="width:${((C?.held || 0) / most * 100).toFixed(1)}%"></i><i class="kb-mid" style="left:${(mid / most * 100).toFixed(1)}%"></i></i>`;
        const cc = !A.held ? "" : C?.held >= 0.5
            ? `<span class="kb-cc" title="${esc(HELD.filter((k) => C.kinds[k] >= 0.5).map((k) => `${HELD_WORD[k]} ${secs(C.kinds[k])}`).join(", "))}"><b>${secs(C.held)}</b>${gauge}</span>`
            : `<span class="kb-cc none"><b>–</b>${gauge}</span>`;
        return `<div class="kb-row${A.held ? " cc" : ""}${pick && Number(P.account_id) === pick ? " me" : ""}">${who(P)}<span class="kb-died">${P.deaths} ${P.deaths === 1 ? "death" : "deaths"}</span>` +
            `<span class="kb-bar${K ? "" : " none"}">${bar}</span>${topHtml}${cc}</div>`;

    };
    const side = (t) => `<div class="ec-team t${t}"><h4>${esc(TEAMS[t])}${A.won === t ? " <em>Victory</em>" : ""}</h4>` +
        A.players.filter((P) => P.team === t).sort((a, b) => b.deaths - a.deaths).map(row).join("") + `</div>`;
    const keys = KILL_KINDS.map((k) => `<li><i class="kb-${k}"></i>${esc(KILL_PARTS[k])}</li>`);
    keys.push(`<li><b class="kb-key">%</b>Enemy hero who did the most</li>`);
    if(A.held)
        keys.push(`<li><b class="kb-key">s</b>Stunned, asleep, tethered or rooted by enemy heroes</li>`, `<li><i class="kb-midkey"></i>Lobby's median</li>`);
    return block("What killed them", legend(keys) + `<div class="ec-teams">${side(0)}${side(1)}</div>`, "ec-killed");

}


// where each death happened, over the ground heroes walked in this match, each team's base at its own
// end: a filled dot died in a fight, a ring alone; the picked player's deaths in red on top, with their
// time and a line from where the killer stood. `phase`: a PHASES key; `linkOf(k)` its address
function mapBlock(A, H, nameOf, pick, phase, linkOf, toBoard) {

    const M = A.map;
    if(!M)
        return "";
    const P = PHASES.find((x) => x.k === phase) || PHASES[0];
    const inPhase = (d, x = P) => d.t >= x.from && d.t < x.to;
    const W = 1000, Hh = Math.round(W * M.aspect);
    const X = (v) => Math.max(0, Math.min(W, v * W)).toFixed(1), Y = (v) => Math.max(0, Math.min(Hh, v * W)).toFixed(1);
    const by = new Map(A.players.map((x) => [x.slot, x]));
    const heroOf = (slot) => (by.has(slot) ? H(by.get(slot).hero_id).name : "a hero");
    const mine = (d) => pick != null && Number(by.get(d.slot)?.account_id) === pick;
    const shades = new Map(M.cells.map(([c, r, g]) => [r * M.cols + c, g]));
    const ground = groundPaths((r, c) => shades.get(r * M.cols + c) || 0, M.cols, M.rows, W, Hh);
    const shown = M.deaths.filter((d) => inPhase(d));
    const dot = (d) => {

        const name = nameOf(by.get(d.slot) || {});
        const how = d.alone ? "alone" : `in a fight, ${TEAMS[0]} lost ${d.fight[0]} and ${TEAMS[1]} ${d.fight[1]}`;
        const c = `<circle class="dd d${d.team}${d.alone ? " alone" : ""}${mine(d) ? " me" : ""}" cx="${X(d.x)}" cy="${Y(d.y)}" r="${mine(d) ? 15 : 10}">` +
            `<title>${esc(heroOf(d.slot))}${name ? ` (${esc(name)})` : ""} died at ${mmss(d.t)}${d.killer != null && by.has(d.killer) ? ` to ${esc(heroOf(d.killer))}` : ""}, ${how}</title></circle>`;
        // each death leads to the map table a few seconds before it, the dead hero and the killer marked
        return toBoard ? `<a href="${esc(boardOf(d))}">${c}</a>` : c;

    };
    const boardOf = (d) => toBoard(d.t - 8, "died", [d.slot, ...(d.killer != null && by.has(d.killer) ? [d.killer] : [])]);
    const focused = shown.filter(mine);
    const marks = focused.filter((d) => d.kx != null).map((d) => `<line class="kl" x1="${X(d.kx)}" y1="${Y(d.ky)}" x2="${X(d.x)}" y2="${Y(d.y)}"/>`).join("") +
        shown.filter((d) => !mine(d)).map(dot).join("") + focused.map(dot).join("") +
        focused.map((d) => `<text class="dt" x="${(d.x > 0.7 ? d.x * W - 24 : d.x * W + 24).toFixed(1)}" y="${(Math.max(30, Math.min(Hh - 20, d.y * W)) + 10).toFixed(1)}"${d.x > 0.7 ? ' text-anchor="end"' : ""}>${mmss(d.t)}</text>`).join("");
    const bases = M.base ? M.base.map((b, t) => `<rect class="base b${t}" x="${(b.x * W - 14).toFixed(1)}" y="${(b.y * W - 14).toFixed(1)}" width="28" height="28" ` +
        `transform="rotate(45 ${(b.x * W).toFixed(1)} ${(b.y * W).toFixed(1)})"><title>${esc(TEAMS[t])} base</title></rect>`).join("") : "";
    const svg = `<svg class="dmap" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Map of where heroes died"><rect class="bg" width="${W}" height="${Hh}"/>${ground}` +
        (M.mid != null ? `<line class="half" x1="0" x2="${W}" y1="${Y(M.mid)}" y2="${Y(M.mid)}"/>` : "") + bases + marks +
        (M.base ? `<text class="side s1" x="16" y="38">${esc(TEAMS[1])}</text><text class="side s0" x="16" y="${Hh - 18}">${esc(TEAMS[0])}</text>` : "") + `</svg>`;
    // per team in the stretch shown: two counts on one scale, growing out from the middle
    const count = (t, f) => shown.filter((d) => d.team === t && f(d)).length;
    const rows = [["Deaths", () => true], ["Died alone", (d) => d.alone], ...(M.mid != null ? [["On the enemy's half", (d) => d.enemyHalf]] : []), ["As an objective fell", (d) => d.fell]];
    const most = Math.max(1, count(0, () => true), count(1, () => true));
    const arm = (t, n) => `<span class="dm-arm a${t}"><i style="width:${n ? `max(3px, calc((100% - 2.4em) * ${(n / most).toFixed(3)}))` : 0}"></i><b>${n}</b></span>`;
    const tug = `<div class="dm-tug" role="table" aria-label="Deaths per team"><div class="dm-head" role="row"><span class="t0" role="columnheader">${esc(TEAMS[0])}</span><span class="t1" role="columnheader">${esc(TEAMS[1])}</span></div>` +
        rows.map(([label, f]) => `<div class="dm-row" role="row"><span class="dm-lab" role="rowheader">${label}</span>${arm(0, count(0, f))}${arm(1, count(1, f))}</div>`).join("") + `</div>`;
    const me = pick != null ? A.players.find((x) => Number(x.account_id) === pick) : null;
    const mineNote = me ? `<p class="dm-me">${esc(nameOf(me) || H(me.hero_id).name)}: ${focused.length ? focused.map((d) => (toBoard ? `<a href="${esc(boardOf(d))}">${mmss(d.t)}</a>` : mmss(d.t))).join(", ") : "no deaths"}${P.k !== "all" ? ` (${esc(P.label)})` : ""}</p>` : "";
    const keys = [`<li><i class="dm-key d0"></i>${esc(TEAMS[0])}</li>`, `<li><i class="dm-key d1"></i>${esc(TEAMS[1])}</li>`, `<li><i class="dm-key"></i>Died in a fight</li>`, `<li><i class="dm-key alone"></i>Died alone</li>`];
    if(me)
        keys.push(`<li><i class="dm-key me"></i>${esc(nameOf(me) || H(me.hero_id).name)}</li>`);
    if(focused.some((d) => d.kx != null))
        keys.push(`<li><i class="dm-key kl"></i>From the killer</li>`);
    const lost = (M.unplacedAt || []).filter((t) => inPhase({ t })).length;
    const missing = lost ? `<p class="dim dm-miss">${lost} death${lost > 1 ? "s" : ""} without a position</p>` : "";
    const tabs = stretchTabs(PHASES.map((x) => ({ k: x.k, label: x.label, n: M.deaths.filter((d) => inPhase(d, x)).length })), P.k, linkOf, "Stretch of the game");
    return block("Where heroes died", tabs + `<div class="dm-wrap"><div class="dm-map">${svg}</div><div class="dm-side">${legend(keys)}${tug}${mineNote}${missing}</div></div>`, "ec-map");

}


export function deathsSheet(F, { H }, pick, phase, linkOf) {

    const { nameOf, who } = people(F, H);
    const toBoard = boardLink(F);
    return killedBlock(F.A, H, who, pick, toBoard) + mapBlock(F.A, H, nameOf, pick, phase, linkOf, toBoard);

}
