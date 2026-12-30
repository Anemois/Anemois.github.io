// A match's review, three sheets of its file: what decided it (the turning point, the souls lead over
// the match, the facts and notes, the objectives), every player's costliest mistakes, and every fight.
// Rewritten from today's match page (matchreport.js decidedCard, mistakesCard, fightsCard and
// matches.js soulsGraph, objectivesCard), whose words and numbers it keeps. Data in, HTML out; no 3D.
// `pick`: the account id of the player picked; their mistakes and fights are all that is shown.

import { esc, mmss, short } from "../file/parts.js";
import { print } from "../hero/card.js";
import { TEAMS } from "../matches/screen.js";
import { SURE } from "../../match/mistakes.js";
import { REJUV_FOR, bestFight } from "../../match/decided.js";
import { boardLink, objNames, notesOf, factsOf, souls, picker } from "./words.js";

export { boardLink, objNames, picker };

const sureTag = (k) => `<span class="sure s-${k}">${SURE[k]}</span>`;
const team = (t) => `<span class="t${t}">${esc(TEAMS[t])}</span>`;
const fig = (value, label, sub = "") => `<div class="rv-fig"><span>${label}</span><b>${value}</b>${sub ? `<small>${sub}</small>` : ""}</div>`;
const face = (H) => `<i class="rv-face">${print(H?.icon)}<b aria-hidden="true">${esc((H?.name || "?").slice(0, 2))}</b></i>`;
const block = (title, body, cls = "") => `<section class="block rv ${cls}"><h3>${title}</h3>${body}</section>`;

// what the winner did in the turning point, as words: "won a 4-for-1 fight at 21:30, then took the Mid Boss"
function turnWords(A) {

    const T = A.turn, won = A.won;
    if(!T)
        return "pulled ahead steadily";
    // only what fell once the fight had begun came of it
    const fight = bestFight(A), all = T.objectives.filter((o) => o.by === won), after = fight ? all.filter((o) => o.t >= fight.start) : all, before = all.filter((o) => !after.includes(o));
    const fightText = fight ? `won a ${fight.lost[1 - won]}-for-${fight.lost[won]} fight at ${mmss(fight.start)}${fight.size ? `, ${fight.size[won]} heroes against ${fight.size[1 - won]}` : ""}` : "";
    return {
        "fight-objective": `${before.length ? `took ${objNames(before)}, then ` : ""}${fightText}${after.length ? `, then took ${objNames(after)}` : ""}`,
        fight: fightText,
        objective: `took ${objNames(all)}`,
        picks: `picked off ${T.kills[won]} heroes for ${T.kills[1 - won]}`,
        farm: "pulled ahead on farm, without winning a fight",
    }[T.kind];

}


// the verdict in one line, for the left page: "Archmother won it at 21:30: won a 4-for-1 fight..."
export function whyLine(F) {

    const A = F.A;
    if(!A || A.won == null)
        return "";
    return `<p class="rv-why"><span class="case-no">Why ${esc(TEAMS[A.won])} won</span>` +
        `${A.turn ? `From ${mmss(A.turn.from)} to ${mmss(A.turn.to)}, ` : ""}${team(A.won)} ${esc(turnWords(A))}.</p>`;

}


// ------------------------------------------------------------------ what decided it

// team souls difference over time: objectives and Mid Bosses as ticks on the taker's row, won fights as
// dots, the turning point as a band. Lines are an SVG stretched to the box; labels are HTML on top.
function soulsGraph(G, A, toBoard) {

    if(!G)
        return `<p class="nothing">No timeline in this match's data.</p>`;
    const { lead, end, ticks } = G, turn = A?.turn;
    const W = 1000, Hh = 150;
    const top = Math.max(2000, ...lead.map((x) => Math.abs(x[1])));
    const X = (t) => (t / end) * W, Y = (v) => Hh / 2 - (v / top) * (Hh / 2 - 8);
    const px = (t) => ((t / end) * 100).toFixed(2), py = (v) => ((Y(v) / Hh) * 100).toFixed(2);
    const path = lead.map(([t, v], i) => `${i ? "L" : "M"}${X(t).toFixed(1)},${Y(v).toFixed(1)}`).join("");
    const area = `M${X(lead[0][0]).toFixed(1)},${Y(0)}${path.replace(/^M/, "L")}L${X(lead[lead.length - 1][0]).toFixed(1)},${Y(0)}Z`;
    // the Rejuvenator each Mid Boss gave: from the crystals landing to the end of its 3 minutes
    const rejuv = ticks.filter((k) => k.k === "boss").map((k) => {

        const from = k.t + 7, to = Math.min(k.t + 7 + REJUV_FOR, end);
        return to > from ? `<rect class="rejuv r${k.by}" x="${X(from).toFixed(1)}" y="${k.by ? Hh - 10 : 0}" width="${(X(to) - X(from)).toFixed(1)}" height="10"><title>Rejuvenator, ${TEAMS[k.by]}, ${mmss(from)} to ${mmss(to)}</title></rect>` : "";

    }).join("");
    const grid = [], xl = [], yl = [];
    const every = end > 2700 ? 600 : 300;
    for(let t = every; t < end - 60; t += every) {

        grid.push(`<line class="grid" x1="${X(t).toFixed(1)}" x2="${X(t).toFixed(1)}" y1="0" y2="${Hh}"/>`);
        xl.push(`<span class="sg-x" style="left:${px(t)}%">${mmss(t)}</span>`);

    }
    const step = [1000, 2000, 5000, 10000, 20000, 25000, 50000].filter((s) => s <= top * 0.85).pop() || 1000;
    for(const sgn of [1, -1]) {

        grid.push(`<line class="grid" x1="0" x2="${W}" y1="${Y(sgn * step).toFixed(1)}" y2="${Y(sgn * step).toFixed(1)}"/>`);
        yl.push(`<span class="sg-y sg-t${sgn > 0 ? 0 : 1}" style="top:${py(sgn * step)}%">+${short(step)}</span>`);

    }
    const best = lead.reduce((a, b) => (Math.abs(b[1]) > Math.abs(a[1]) ? b : a));
    const bt = best[1] > 0 ? 0 : 1;
    // the peak's label stays clear of the time axis and the top edge
    const peak = `<i class="sg-peak sg-t${bt}" style="left:${px(best[0])}%;top:${py(best[1])}%"></i>` +
        `<span class="sg-peakl sg-t${bt}${X(best[0]) < W * 0.2 ? " right" : ""}" style="left:${px(best[0])}%;top:${Math.min(84, Math.max(8, Number(py(best[1])))).toFixed(2)}%">+${short(Math.abs(best[1]))} · ${mmss(best[0])}</span>`;
    const fights = (A?.fights || []).filter((f) => f.winner != null).map((f) => {

        const d = (5 + Math.min(4, f.list.length) * 1.8 + 2).toFixed(1);
        const title = `Fight at ${mmss(f.start)}: ${TEAMS[f.winner]} won ${f.lost[1 - f.winner]} for ${f.lost[f.winner]}${f.size ? `, ${f.size[f.winner]} heroes against ${f.size[1 - f.winner]}` : ""}${f.took.length ? ", then took " + f.took.map((o) => o.name).join(", ") : ""}`;
        const attr = `class="sg-fight sg-t${f.winner}${f.took.length ? " took" : ""}" style="left:${px((f.start + f.end) / 2)}%;top:${py(0)}%;width:${d}px;height:${d}px" title="${esc(title)}"`;
        return toBoard ? `<a ${attr} href="${esc(toBoard(f.start - 5, "fights", f.list.flatMap((x) => [x.slot, x.killer]).filter((x) => x != null)))}" aria-label="${esc(title)}, on the board"></a>` : `<i ${attr}></i>`;

    }).join("");
    return `<div class="sg-graph"><svg class="souls" viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none" role="img" aria-label="Souls lead over the game">` +
        `<defs><clipPath id="rv-above"><rect x="0" y="0" width="${W}" height="${Y(0)}"/></clipPath><clipPath id="rv-below"><rect x="0" y="${Y(0)}" width="${W}" height="${Hh}"/></clipPath></defs>` +
        grid.join("") +
        (turn ? `<rect class="turn" x="${X(turn.from).toFixed(1)}" y="0" width="${Math.max(2, X(turn.to) - X(turn.from)).toFixed(1)}" height="${Hh}"><title>Turning point, ${mmss(turn.from)} to ${mmss(turn.to)}</title></rect>` : "") +
        rejuv + `<path d="${area}" class="a0" clip-path="url(#rv-above)"/><path d="${area}" class="a1" clip-path="url(#rv-below)"/>` +
        `<line class="zero" x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}"/><path d="${path}" class="ln"/>` +
        ticks.map((k) => `<line class="tick b${k.by} ${k.k}" x1="${X(k.t).toFixed(1)}" x2="${X(k.t).toFixed(1)}" y1="${k.by ? Hh - 10 : 0}" y2="${k.by ? Hh : 10}"><title>${k.k === "boss" ? "Mid boss" : "Objective"} taken by ${TEAMS[k.by]} at ${mmss(k.t)}</title></line>`).join("") +
        `</svg><span class="sg-side sg-t0">${TEAMS[0]}</span><span class="sg-side sg-t1">${TEAMS[1]}</span>` +
        yl.join("") + xl.join("") + fights + peak + `</div>`;

}


// counts, then each objective in order with who took it and the heroes up on each side as it fell
function objectives(F) {

    const { objs, A } = F;
    if(!objs?.any)
        return "";
    const log = (A?.objectives || []).map((o) => {

        const n = o.alive ? o.alive[o.by] - o.alive[1 - o.by] : null;
        return `<li${o.boss ? ` class="boss"` : ""}><span class="tm">${mmss(o.t)}</span><span class="t${o.by}">${esc(o.name)}</span>` +
            (o.alive ? `<span class="nv${n >= 2 ? " up" : n <= -1 ? " down" : ""}" title="Heroes up on each side, the taker's first">${o.alive[o.by]}v${o.alive[1 - o.by]}</span>` : "") + `</li>`;

    }).join("");
    return block("Objectives", `<div class="rv-figs">${fig(objs.lost[1], `${TEAMS[0]} took`)}${fig(objs.lost[0], `${TEAMS[1]} took`)}` +
        `${fig(objs.boss.length, "Mid boss", objs.boss.map((b) => `${TEAMS[b.by]} ${mmss(b.t)}`).join(", "))}` +
        (objs.first ? fig(mmss(objs.first.t), "First objective", TEAMS[objs.first.by]) : "") + `</div>` +
        (log ? `<ol class="objlog">${log}</ol>` : ""), "rv-obj");

}


export function decidedSheet(F) {

    const A = F.A, T = A.turn, won = A.won, toBoard = boardLink(F);
    const at = (t, c, slots = [], lead = 5) => toBoard ? `<a class="to-board" href="${toBoard(t - lead, c, slots)}">${mmss(t)}</a>` : mmss(t);
    const fight = bestFight(A);
    const span = T ? (toBoard ? `<a class="to-board" href="${toBoard(fight ? fight.start - 5 : T.from, "turn", fight ? fight.list.flatMap((d) => [d.slot, d.killer]).filter((x) => x != null) : [])}" title="This stretch on the board"><i aria-hidden="true">⌖</i>${mmss(T.from)} to ${mmss(T.to)}</a>` : `${mmss(T.from)} to ${mmss(T.to)}`) : "";
    const head = `<div class="rv-turn"><p class="ptag">Turning point ${T ? sureTag(T.sure) : ""}</p>` +
        `<h3>${team(won)} ${esc(turnWords(A))}</h3>` +
        (T ? `<p class="dim">${span}: ${T.before >= 0 ? "+" : "−"}${short(Math.abs(T.before))} became ${T.after >= 0 ? "+" : "−"}${short(Math.abs(T.after))}</p>` : "") + `</div>`;
    const facts = `<div class="rv-figs">` +
        (T ? fig(`+${short(T.gain)}`, "Souls won in it", `${Math.round(T.share * 100)}% of the winner's gain`) : "") +
        fig(A.forGood && A.forGood > A.lead[1]?.[0] ? mmss(A.forGood) : "Start", "Ahead for good from") +
        (A.comeback ? fig(`−${short(A.comeback.down)}`, "Came back from", mmss(A.comeback.at)) : "") +
        fig(`${A.fightsWon[won].won} / ${A.fightsWon[1 - won].won}`, "Fights won", `${A.fightsWon[won].converted} / ${A.fightsWon[1 - won].converted} turned into objectives`) +
        fig(A.objectives.filter((o) => o.by === won && !o.boss).length + " / " + A.objectives.filter((o) => o.by !== won && !o.boss).length, "Objectives taken", `${esc(TEAMS[won])} / ${esc(TEAMS[1 - won])}`) +
        `</div>`;
    const notes = notesOf(A, { at, team }).map((x) => `<li>${x.body} <span class="dim">${x.why}</span> ${sureTag(x.sure)}</li>`).join("");
    return head + block("Souls lead", soulsGraph(F.graph, A, toBoard) +
        `<p class="sg-key"><i class="k-turn"></i>Turning point <i class="k-fight"></i>Fight won <i class="k-tick"></i>Objective or Mid Boss</p>`, "rv-souls") + facts +
        (notes ? block("What else the match shows", `<ul class="rv-notes">${notes}</ul>`) : "") + objectives(F);

}


// ------------------------------------------------------------------ mistakes

// the name a player of the analysis goes by: their account's, else the hero's
const nameOf = (F, P) => F.teams[P.team]?.players.find((p) => p.slot === P.slot && p.hero === P.hero_id)?.name || null;


// everyone's mistakes, team by team: a row per player with their total and costliest mistake, opening to
// all of them with the facts and a better option. With a player picked, only their row, open.
export function mistakesSheet(F, { H, I }, pick = null) {

    const A = F.A, toBoard = boardLink(F);
    const most = Math.max(0, ...A.players.map((P) => P.total || 0));
    const me = pick ? A.players.find((P) => Number(P.account_id) === pick) : null;
    const row = (P) => {

        const top = P.mistakes[0], hero = H(P.hero_id), name = nameOf(F, P);
        const income = P.net_worth + P.dropped;
        const gauge = P.total ? `<i class="mi-gauge"><i style="width:${((P.total || 0) / most * 100).toFixed(1)}%"></i></i>` : "";
        const sum = `<summary><span class="who">${face(hero)}<span class="nm">${name ? `${esc(name)}<small>${esc(hero.name)}</small>` : esc(hero.name)}</span></span>` +
            `<span class="top">${top ? esc(top.title) : P.gone != null ? `Left the match at ${mmss(P.gone)}` : "No costly mistake found"}</span>` +
            `<b class="cost${P.total ? "" : " none"}">${P.total ? souls(P.total) : "–"}${P.total && income && P.total < income ? `<small>${Math.round((P.total / income) * 100)}% of income</small>` : ""}${gauge}</b></summary>`;
        const body = P.mistakes.map((m) => `<li><div class="mt"><b>${esc(m.title)}</b>${m.cost != null ? `<span class="cost">${souls(m.cost)}</span>` : ""}${sureTag(m.sure)}</div>` +
            `<p class="facts">${factsOf(m, I, toBoard ? (t, c) => `<a class="to-board" href="${toBoard(t - 5, c, [P.slot])}">${mmss(t)}</a>` : undefined)}</p><p class="better">${esc(m.better)}</p></li>`).join("");
        const mine = P === me;
        return `<details class="mist${top ? "" : " clean"}${mine ? " me" : ""}"${mine ? " open" : ""}>${sum}${body ? `<ul>${body}</ul>` : ""}</details>`;

    };
    const teamTotal = (t) => A.players.filter((P) => P.team === t).reduce((n, P) => n + (P.total || 0), 0);
    if(me)
        return block(`${esc(nameOf(F, me) || H(me.hero_id).name)}'s costliest mistakes`, row(me) +
            `<p class="dim">${team(me.team)} lost ${teamTotal(me.team) ? souls(teamTotal(me.team)) : "–"} to mistakes, ${team(1 - me.team)} ${teamTotal(1 - me.team) ? souls(teamTotal(1 - me.team)) : "–"}.</p>`, "rv-mists");
    const clean = (P) => !P.mistakes.length && P.gone == null;
    const chip = (P) => {

        const hero = H(P.hero_id), name = nameOf(F, P);
        return `<span class="mcl-chip" title="${esc(name ? `${name}, ${hero.name}` : hero.name)}">${face(hero)}<small>${esc(name || hero.name)}</small></span>`;

    };
    const roll = (ps) => !ps.length ? "" : `<div class="mcl"><span class="mcl-k">No costly mistake<b>${ps.length}</b></span><span class="mcl-list">${ps.map(chip).join("")}</span></div>`;
    const side = (t) => {

        const ps = A.players.filter((P) => P.team === t);
        return `<div class="team t${t}${A.won === t ? " won" : ""}"><h4><span>${esc(TEAMS[t])}${A.won === t ? " <em>Victory</em>" : ""}</span>` +
            `<span class="mi-team${teamTotal(t) > teamTotal(1 - t) ? " more" : ""}">${teamTotal(t) ? souls(teamTotal(t)) : "–"}</span></h4>` +
            ps.filter((P) => !clean(P)).sort((a, b) => b.total - a.total).map(row).join("") + roll(ps.filter(clean)) + `</div>`;

    };
    return block("Costliest mistakes", `<p class="dim">Souls each mistake cost, as an estimate; open a player for the facts and the better play.</p><div class="mists">${side(0)}${side(1)}</div>`, "rv-mists");

}


// ------------------------------------------------------------------ fights

const FIGHT_TRADE = 90; // an objective the losers took this soon after a fight's start was taken while it went on
const PH = [[0, "In lane, to 9:00"], [540, "9:00 to 20:00"], [1200, "20:00 on"]];
const phaseOf = (t) => PH.filter((p) => t >= p[0]).length - 1;


// every fight of two deaths or more, by stretch of the game, with who fell on each side and what came of it.
// With a player picked: only the fights they were in.
export function fightsSheet(F, { H }, pick = null) {

    const A = F.A, toBoard = boardLink(F), won = A.won;
    const fights = (A.fights || []).filter((f) => f.list.length >= 2);
    const singles = (A.fights || []).length - fights.length;
    const heroOf = (slot) => {

        const P = A.players.find((x) => x.slot === slot);
        return P ? H(P.hero_id) : null;

    };
    const side = (t) => fights.filter((f) => f.winner === t);
    const even = fights.filter((f) => f.winner == null).length;
    const me = pick ? A.players.find((P) => Number(P.account_id) === pick) : null;
    const inIt = (P, f) => f.who ? f.who[P.team].includes(P.slot) : f.list.some((d) => d.slot === P.slot || d.killer === P.slot);
    const mine = me ? fights.filter((f) => inIt(me, f)) : [];
    const mates = me ? A.players.filter((P) => P.team === me.team && P.slot !== me.slot).map((P) => fights.filter((f) => inIt(P, f)).length).sort((a, b) => a - b) : [];
    const mateMid = mates.length ? (mates.length % 2 ? mates[(mates.length - 1) / 2] : (mates[mates.length / 2 - 1] + mates[mates.length / 2]) / 2) : null;
    const strip = `<div class="rv-figs">` +
        (me ? fig(`${mine.length} / ${fights.length}`, `Fights ${esc(heroOf(me.slot)?.name || "the player")} was in`,
            `${mine.filter((f) => f.winner === me.team).length} won, ${mine.filter((f) => f.winner === 1 - me.team).length} lost; teammates' median ${mateMid ?? "–"}`) : "") +
        [won, 1 - won].map((t) => fig(`${side(t).length} / ${side(1 - t).length}`, `Fights won, ${team(t)}`, `${side(t).filter((f) => f.took.length).length} of them led to an objective`)).join("") +
        fig(String(even), "No clear winner", `of ${fights.length}; ${singles} single ${singles === 1 ? "kill" : "kills"} not listed`) + `</div>`;
    const icons = (ds) => ds.map((d) => {

        const Hd = heroOf(d.slot), K = d.killer != null ? heroOf(d.killer) : null, name = Hd?.name || "A hero";
        return `<span class="fl-dead${me && d.slot === me.slot ? " me" : ""}" title="${esc(name)} died ${mmss(d.t)}${K ? `, killed by ${esc(K.name)}` : ""}">${face(Hd)}</span>`;

    }).join("");
    // whose half a fight was on: where most of its placed deaths were
    const halfOf = new Map((A.map?.deaths || []).filter((d) => d.enemyHalf != null).map((d) => [`${d.slot}:${d.t}`, d.enemyHalf ? 1 - d.team : d.team]));
    const sideOf = (f) => {

        const on = f.list.map((d) => halfOf.get(`${d.slot}:${d.t}`)).filter((x) => x != null);
        const n1 = on.filter((x) => x === 1).length, n0 = on.length - n1;
        return on.length && n0 !== n1 ? (n1 > n0 ? 1 : 0) : null;

    };
    const shown = me ? mine : fights;
    const rows = shown.map((f, i) => {

        const w = f.winner;
        const slots = f.list.flatMap((d) => [d.slot, d.killer]).filter((x) => x != null);
        const time = toBoard ? `<a class="to-board" href="${esc(toBoard(f.start - 5, "fights", slots))}" title="This fight on the board"><i aria-hidden="true">⌖</i>${mmss(f.start)}</a>` : mmss(f.start);
        const result = w == null ? `No clear winner: ${team(0)} lost ${f.lost[0]}, ${team(1)} ${f.lost[1]}` : `${team(w)} won ${f.lost[1 - w]} for ${f.lost[w]}`;
        const where = sideOf(f);
        const there = [
            f.size?.[0] && f.size?.[1] ? `${f.size[w ?? 0]} heroes against ${f.size[1 - (w ?? 0)]}` : "",
            where == null ? "" : `on ${team(where)}'s half`,
        ].filter(Boolean).join(", ");
        const traded = w == null ? [] : (A.objectives || []).filter((o) => o.by === 1 - w && o.t >= f.start && o.t <= f.start + FIGHT_TRADE);
        const after = [
            f.took.length ? `then took ${objNames(f.took)}` : "",
            traded.length ? `${team(1 - w)} took ${objNames(traded)} meanwhile` : "",
        ].filter(Boolean).join("; ");
        const fallen = [0, 1].map((t) => `<span class="fl-side t${t}">${icons(f.list.filter((d) => d.team === t)) || "<i>–</i>"}</span>`).join("");
        const ph = phaseOf(f.start), headRow = i === 0 || phaseOf(shown[i - 1].start) !== ph ? `<li class="fl-phase">${PH[ph][1]}</li>` : "";
        return headRow + `<li class="fl-row${w == null ? " even" : ` w${w}`}${f.took.length ? " took" : ""}${me && inIt(me, f) ? " me" : ""}"><span class="fl-t">${time}</span>` +
            `<span class="fl-what"><b>${result}</b>${there ? `<small>${there}</small>` : ""}${after ? `<small class="fl-after">${after}</small>` : ""}</span>` +
            `<span class="fl-fallen">${fallen}</span></li>`;

    }).join("");
    const title = me ? `The fights ${esc(nameOf(F, me) || heroOf(me.slot)?.name || "the player")} was in` : "Every fight";
    return block(title, strip + `<p class="fl-key"><span class="t0">${esc(TEAMS[0])}</span> fallen · <span class="t1">${esc(TEAMS[1])}</span> fallen</p>` +
        (rows ? `<ol class="fl-list">${rows}</ol>` : `<p class="nothing">No fight of two deaths or more.</p>`), "rv-fights");

}


// the players on the left page: each opens their mistakes (their fights from the fights sheet)
export function cast(F, pick, addressOf, H) {

    const team = (t) => `<ul><li><h4>${TEAMS[t]}</h4></li>${F.teams[t].players.filter((p) => p.account).map((p) => `<li><a data-pick href="${esc(addressOf(p.account))}"${p.account === pick ? ` aria-current="true"` : ""}>` +
        `<span>${esc(p.name || "Account " + p.account)}</span><small>${esc(H(p.hero).name)}</small></a></li>`).join("")}</ul>`;
    return F.A && F.teams.some((t) => t.players.some((p) => p.account)) ? `<nav class="rv-cast" aria-label="Pick a player"><span class="case-no">Pick a player for their mistakes and fights</span><div>${team(0)}${team(1)}</div></nav>` : "";

}
