// A hero's file: on its left page whether they win now, at which rank, since when and against whom; on its right one how they are played: what the
// pros buy and when, the skill order, builds to copy. In the place of file.js and card.js: the same names, the same data.

import { esc, pct, num, short, mmss, day, itemLink, block } from "../file/parts.js";
import * as sheet from "../case.js";
import { copies } from "../buildcase.js";
import { RANKS } from "../../data/heroline.js";
import { heroAddress, HERO_SHEETS } from "../../data/herofile.js";
import { items, signed } from "./against.js";

const ordinal = (n) => n + (n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th");
const KINDS = [["weapon", "Weapon"], ["vitality", "Vitality"], ["spirit", "Spirit"]];


// ------------------------------------------------------------ the left page

// does this hero win: the rate, where that puts them, and whether that changes
function answer({ hero, me, of }) {

    if(!me)
        return `<p class="nothing">No ranked games on ${esc(hero.name)} in this range.</p>`;
    const turn = me.trend == null ? "" : Math.abs(me.trend) < 0.003 ? ", as last week" : `, ${Math.abs(me.trend * 100).toFixed(1)} points ${me.trend > 0 ? "up" : "down"} on last week`;
    return sheet.lead({ value: `${(me.win_rate * 100).toFixed(1)}<small>%</small>`, word: `${ordinal(me.place)} of ${of} heroes`, note: `tier ${me.tier}${turn}` });

}


function beside({ me, average }) {

    const usual = (text) => `usual ${text}`;
    return !me ? "" : sheet.figures([[pct(me.pick_rate, 0), "Picked", usual(pct(average.pick, 0))], [pct(me.ban, 0), "Banned", usual(pct(average.ban, 0))],
        [me.kda.toFixed(2), "KDA", usual(average.kda.toFixed(2))], [short(me.avg?.nw), "Souls a game", usual(short(average.nw))]]);

}


// win rates in rows on one scale, as narrow as they allow. `list`: [{label, wr (null: too few games), matches}]
function rates(list, cls = "") {

    const reach = list.every((r) => r.wr == null || Math.abs(r.wr - 0.5) <= 0.05) ? 0.05 : 0.1, { mark, ends } = sheet.evenly(reach);
    return sheet.scale(list.map((r) => ({ name: r.label, sub: `${short(r.matches)} games`, v: r.wr == null ? null : sheet.onRates(r.wr, reach), says: pct(r.wr) })), mark, { even: true, ends, cls });

}


function byRank({ ranks }) {

    if(!ranks.length)
        return "";
    const by = ranks.at(-1).win_rate - ranks[0].win_rate;
    return block(ranks.length < 2 ? "By rank" : Math.abs(by) < 0.01 ? "Much the same at every rank" : `${by > 0 ? "Stronger" : "Weaker"} the higher the rank`, rates(ranks.map((r) => ({ label: r.label, wr: r.win_rate, matches: r.matches })), "close"));

}


// the last four weeks as a line over or under even, and where it stands today
function weeks({ trend: T }) {

    if(!T)
        return "";
    const list = T.points.map((p) => p[1]), high = Math.max(0.51, ...list), low = Math.min(0.49, ...list), Y = (v) => ((high - v) / (high - low) * 100).toFixed(1), X = (i) => (i / (list.length - 1) * 100).toFixed(1);
    return block(`Four weeks <small>games won, day by day${T.change == null ? "" : `, ${signed(T.change)} points this week`}</small>`, `<div class="case-weeks"><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Win rate day by day"><path d="${list.map((v, i) => `${i ? "L" : "M"}${X(i)},${Y(v)}`).join("")}"/></svg>` +
        `<i style="top:${Y(0.5)}%"></i><b style="top:${Y(list.at(-1))}%"></b></div><p class="case-days"><span>${day(T.points[0][0])}</span><span>red: even, 50%</span><span>${pct(list.at(-1))} on ${day(T.points.at(-1)[0])}</span></p>`);

}


// the heroes they beat, lose to and win beside, by how many points
function company({ matchups: M }, { H, rank }) {

    const met = (title, rows) => (rows.length ? `<div><h4>${title}</h4><ol>${rows.map((r) => `<li><a href="${heroAddress(H(r.other).slug, { rank })}" title="${esc(H(r.other).name)}">${sheet.face(H(r.other).icon, 44)}<b>${(r.edge >= 0 ? "+" : "−") + Math.abs(r.edge * 100).toFixed(0)}</b></a></li>`).join("")}</ol></div>` : "");
    const all = met("Good against", M.easy) + met("Bad against", M.hard) + met("Good beside", M.partners);
    return all ? `<section class="block"><div class="case-foes">${all}</div><p class="case-note">Points over or under what both heroes' own win rates predict</p></section>` : "";

}


// ------------------------------------------------------------ how they are played

// Things on one line of `WIDE` each, in % of it: as near to where they belong (`t`, in order) as they can stand without touching
const WIDE = 11.75, MOST = Math.floor(100 / WIDE);

function spread(t) {

    const left = t.slice(), right = t.slice(), last = t.length - 1;
    for(let i = last - 1; i >= 0; i--)
        left[i] = Math.min(left[i], left[i + 1] - WIDE);
    for(let i = 1; i <= last; i++)
        right[i] = Math.max(right[i], right[i - 1] + WIDE);
    // halfway between those pushed to the left and to the right, and on the line
    return left.map((x, i) => Math.max((i + 0.5) * WIDE, Math.min((x + right[i]) / 2, 100 - (last - i + 0.5) * WIDE)));

}


// What the pros buy, each item at the minute it is done, a row for each kind of item: two lines where one would push them too far (in %) from
// their minutes. On a phone one after the other. `p`: buildPath's answer
const FAR = 12;

function clock(name, p, I, all) {

    if(!p)
        return block("What pros buy, and when", `<p class="none">Pros played ${name} fewer than 5 times this week, so there is no pro build.</p>`);
    const kindOf = (i) => (KINDS.some(([k]) => k === I(i.item_id).slot) ? I(i.item_id).slot : KINDS[0][0]);
    const list = p.phases.flatMap((f) => [...f.items, ...f.mix]).sort((a, b) => a.buy_s - b.buy_s), end = Math.max(25, Math.ceil(list.at(-1)?.buy_s / 300) * 5) + 1, at = new Map(), labels = [];
    let lanes = 0;
    for(const [kind, label] of KINDS) {

        const row = list.filter((i) => kindOf(i) === kind), least = Math.ceil(row.length / MOST);
        // (every second one on the other line)
        const on = (n) => Array.from({ length: n }, (_, l) => row.filter((_, i) => i % n === l)).map((line) => { const t = line.map((i) => i.buy_s / 60 / end * 100), x = spread(t); return { line, x, off: Math.max(...x.map((v, i) => Math.abs(v - t[i]))) }; });
        let lines = on(least);
        if(least === 1 && lines[0].off > FAR)
            lines = on(2);
        lines.forEach(({ line, x }, l) => line.forEach((i, n) => at.set(i, `--x:${x[n].toFixed(1)}%;--row:${lanes + l}`)));
        if(row.length)
            labels.push(`<p class="${kind}" style="--row:${lanes};--lines:${lines.length}">${label}</p>`);
        lanes += lines.length;

    }
    const one = (i) => `<li class="${kindOf(i)}${i.core ? " core" : ""}" style="${at.get(i)}"><a href="${itemLink(I, i.item_id)}"${i.buy_rate ? ` title="${esc(I(i.item_id).name)}, bought in ${pct(i.buy_rate, 0)} of games"` : ""}>${sheet.goods(I(i.item_id), 54)}<b>${mmss(i.buy_s)}</b><span>${esc(I(i.item_id).name)}</span></a></li>`;
    const more = (p.also.length ? sheet.shelf(p.also.map((i) => ({ it: I(i.item_id), href: itemLink(I, i.item_id), note: `${pct(i.buy_rate, 0)} of games` }))) : "") + (p.spikes.length ? sheet.figures(p.spikes.map((s) => [mmss(s.at), s.label, s.what])) : "");
    return block(`What pros buy, and when <small>${num(p.games)} pro games${list.some((i) => i.core) ? ", the core in a frame" : ""}, <a href="${all}">all pro stats</a></small>`,
        `<div class="case-clock" style="--lanes:${lanes}">${labels.join("")}<div>${Array.from({ length: Math.floor((end - 1) / 5) }, (_, i) => (i + 1) * 5).map((m) => `<i style="--x:${(m / end * 100).toFixed(1)}%">${m} min</i>`).join("")}<ol>${list.map(one).join("")}</ol></div></div>` +
        (more ? sheet.more("path", "Also common, and power spikes", more) : ""));

}


// a row for each ability, and in it the number of every point that goes there. `steps`: [{id, up}]
function points(abilities, steps) {

    const own = abilities.length ? abilities : [...new Set(steps.map((s) => s.id))].map((id) => ({ id, name: `Ability ${id}`, icon: "" }));
    return `<ol class="case-points" style="--n:${steps.length}">${own.map((a) => `<li>${sheet.face(a.icon, 32)}<b>${esc(a.name)}</b><span>${steps.map((s, i) => `<i${s.id === a.id ? ` class="on">${i + 1}` : ">"}</i>`).join("")}</span></li>`).join("")}</ol>`;

}


// the order the abilities are levelled in: the most common one, and folded the one that wins most if that is another
function skills(orders, abilities) {

    const says = (o) => `won ${pct(o.wins / o.matches, 0)} of ${short(o.matches)} games`;
    if(!orders)
        return block("Skill order", orders === undefined ? `<p class="pending">Pulling the skill orders</p>` : `<p class="none" role="status">No skill order came in for the last two weeks.</p>`);
    return block(`Skill order <small>the most common one ${says(orders.top)}</small>`, points(abilities, orders.top.steps) + (orders.best ? sheet.more("order", `The order that wins most: ${says(orders.best)}`, points(abilities, orders.best.steps)) : ""));

}


function playSheet(F, { I, live }) {

    const name = esc(F.hero.name);
    return clock(name, F.path, I, `#/pro?hero=${encodeURIComponent(F.hero.slug)}`) + skills(live.orders, F.abilities) + copies(name, live.builds, { I, order: (b) => (b.skills.length >= 4 ? `<h4>Skill order</h4>${points(F.abilities, b.skills)}` : "") });

}


// who and what decides a game on them: the heroes they lose to, beat and win beside, then the items
function againstSheet({ hero, rank }, { matchups: M, items: X }, { H, I }) {

    const met = (title, rows) => (rows.length ? `<section><h3>${title}</h3><ol>${rows.map((r) => {

        const h = H(r.other);
        return `<li><a href="${heroAddress(h.slug, { rank, tab: "against" })}">${sheet.face(h.icon, 44)}<span><b>${esc(h.name)}</b><small>${pct(r.win_rate, 0)} of ${num(r.matches)} won</small></span><strong>${signed(r.edge)}</strong></a></li>`;

    }).join("")}</ol></section>` : "");
    const all = met("Loses to", M.hard) + met("Beats", M.easy) + met("Wins beside", M.partners);
    return (all ? `<div class="case-met">${all}</div><p class="case-note">Points above or below what both heroes' own win rates predict, in Ascendant and Eternus games</p>` : `<p class="none">Not enough high-rank games yet.</p>`) +
        items(esc(hero.name), X, sheet.inShop(I));

}


// when they win: by length, what changed, and who plays them best (rank and weeks are on the left page; where that isn't there, here)
function timeSheet({ hero, me, average }, A, changes) {

    const P = A.pros;
    const news = changes === undefined ? block("What changed", `<p class="pending">Pulling the patch notes</p>`)
        : changes?.length ? block(`What changed <small><a href="#/patches">all patch notes</a></small>`, changes.map((c) => `<h4>${esc(day(c.t))} <small>${esc(c.title)}</small></h4><ul class="hf-notes">${c.lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>`).join("")) : "";
    const pros = P ? block("Pros on this hero", (P.players.length ? `<ol class="hf-pros">${P.players.map((p) => `<li><a href="#/player/${p.id}">${esc(p.name)}</a><small>${p.games} game${p.games === 1 ? "" : "s"}</small></li>`).join("")}</ol>` : "") +
        (P.recent.length ? `<h4>Their latest matches</h4><ol class="hf-pros">${P.recent.map((m) => `<li><a href="#/match/${m.id}">${m.won ? "Won" : "Lost"}, ${m.k} / ${m.d} / ${m.a}${m.name ? `, ${esc(m.name)}` : ""}</a><small>${esc(day(m.t))}</small></li>`).join("")}</ol>` : "")) : "";
    const both = byRank(A) + weeks(A);
    return (both ? `<div class="alone">${both}</div>` : "") + (A.lengths ? block(A.lengths.verdict, rates(A.lengths.rows)) : "") + (me ? block("In a game", sheet.figures([[short(me.avg?.dmg), "Damage", `usual ${short(average.dmg)}`], [short(me.matches), "Games", "this week"]])) : "") + news + pros
        || `<p class="nothing">No numbers by rank or time for ${esc(hero.name)} yet.</p>`;

}


// `tab`: the sheet open; `A`: heroAgainst's answer; `live`: {builds, orders, changes}, each undefined while on its way
export function heroPaper(F, { H, I, live, A, tab = "play" }) {

    const { hero, rank, me } = F, body = tab === "against" ? againstSheet(F, A, { H, I }) : tab === "time" ? timeSheet(F, A, live.changes) : playSheet(F, { I, live });
    const pick = sheet.choose({ label: "Rank", options: RANKS.map((r) => ({ href: heroAddress(hero.slug, { rank: r.key, tab }), label: r.label, on: r.key === rank })) });
    return sheet.whole("hero", sheet.top(sheet.head({ name: hero.name, line: [esc(hero.role || ""), pick].filter(Boolean).join(" · ") }) + answer(F), hero.card) + beside(F) + (A ? byRank(A) + weeks(A) + company(A, { H, rank }) : ""),
        sheet.tabs(HERO_SHEETS.map((t) => ({ ...t, href: heroAddress(hero.slug, { rank, tab: t.k }) })), tab) + `<div class="page" data-sheet="${tab}">${body}</div>`, tab === "play");

}


export const heroWaiting = (name) => sheet.whole("hero", sheet.top(sheet.head({ name })), `<p class="nothing pending" role="status">Pulling the file</p>`);


// `gone`: the hero numbers didn't come at all; otherwise nobody has this name
export const heroMissing = (name, gone) => sheet.whole("hero", sheet.top(sheet.head({ name })), `<p class="nothing" role="status">${gone ? "No hero numbers came in, so this file is empty. Reload the page to ask again."
    : `No hero has this name. <a href="#/heroes">See everyone in the line-up</a>`}</p>`);
