// A hero's file in the new look: does this hero win now, and how is it built, on its first screen. Drawn in godot.html in the
// place of file.js and card.js, which today's page keeps until the swap (goal 25): the same names, the same data.

import { esc, pct, num, short, mmss, day, itemLink, block } from "../file/parts.js";
import * as sheet from "../case.js";
import { builds } from "../buildcase.js";
import { RANKS } from "../../data/heroline.js";
import { heroAddress, HERO_SHEETS } from "../../data/herofile.js";
import { skillGrid } from "./skills.js";
import { items, line, signed } from "./against.js";

const ordinal = (n) => n + (n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th");


// does this hero win: the rate, where that puts them, and how far from even
function answer({ hero, me, of }) {

    if(!me)
        return `<p class="nothing">No ranked games on ${esc(hero.name)} in this range.</p>`;
    const turn = me.trend == null ? "" : Math.abs(me.trend) < 0.003 ? ", as last week" : `, ${Math.abs(me.trend * 100).toFixed(1)} points ${me.trend > 0 ? "up" : "down"} on last week`;
    return sheet.lead({ value: `${(me.win_rate * 100).toFixed(1)}<small>%</small>`, word: `${ordinal(me.place)} of ${of} heroes`, note: `games won${turn}`, art: hero.card || "", rate: me.win_rate });

}


// the order the abilities are levelled in: the most common one, and the one that wins most if that is another
function skills(orders, abilities) {

    if(!orders)
        return block("Skill order", orders === undefined ? `<p class="pending">Pulling the skill orders</p>` : `<p class="none" role="status">No skill order came in for the last two weeks.</p>`);
    const own = abilities.length ? abilities : [...new Set(orders.top.steps.map((s) => s.id))].map((id) => ({ id, name: `Ability ${id}`, icon: "" }));
    const one = (o, label) => `<h4>${label} <small>won ${pct(o.wins / o.matches)} of ${short(o.matches)} games</small></h4>${skillGrid(own, o.steps)}`;
    return block("Skill order", one(orders.top, "Most common") + (orders.best ? one(orders.best, "Wins most") : ""));

}


function beside({ me, average }) {

    if(!me)
        return "";
    const usual = (text) => `average hero ${text}`;
    return block("Beside the average hero", sheet.figures([
        [pct(me.pick_rate, 0), "Picked", usual(pct(average.pick, 0))], [pct(me.ban, 0), "Banned", usual(pct(average.ban, 0))],
        [me.kda.toFixed(2), "KDA", usual(average.kda.toFixed(2))], [short(me.avg?.nw), "Souls a game", usual(short(average.nw))], [short(me.avg?.dmg), "Damage a game", usual(short(average.dmg))],
        [short(me.matches), "Games", "this week"],
    ], true));

}


// the order pros finish their items in, with when each one is done
function path(name, p, I, more) {

    if(!p)
        return block("The pros' build path", `<p class="none">Pros played ${name} fewer than 5 times this week, so there is no pro build.</p>`);
    const row = (list, note) => sheet.shelf(list.map((i) => ({ it: I(i.item_id), href: itemLink(I, i.item_id), note: note(i) })));
    const often = (i) => `${pct(i.buy_rate, 0)} of games`, at = (i) => mmss(i.buy_s);
    return block(`The pros' build path <small>${num(p.games)} pro games, <a href="${more}">all pro stats</a></small>`,
        p.phases.map((f) => (f.items.length || f.mix.length ? `<h4>${f.name} <small>${f.span}</small></h4>${row([...f.items, ...f.mix], (i) => (f.mix.includes(i) ? often(i) : at(i)))}` : "")).join("") +
        (p.also.length || p.spikes.length ? `<details class="case-more" data-build="path"><summary>Also common, and power spikes</summary>${p.also.length ? row(p.also, often) : ""}` +
            `${p.spikes.length ? sheet.figures(p.spikes.map((s) => [mmss(s.at), s.label, s.what])) : ""}</details>` : ""));

}


function playSheet(F, { I, live }) {

    const name = esc(F.hero.name), env = { I, order: (b) => (b.skills.length >= 4 ? `<h4>Skill order</h4>${skillGrid(F.abilities, b.skills)}` : "") };
    const pros = path(name, F.path, I, `#/pro?hero=${encodeURIComponent(F.hero.slug)}`), won = builds(name, live.builds, env), rest = skills(live.orders, F.abilities) + beside(F);
    // without a build that wins, what the pros buy says how they are built
    return answer(F) + won + (live.builds?.length === 0 && F.path ? pros + rest : rest + pros);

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


// where and when they win: by rank, by length, over four weeks, what changed, and who plays them best
function timeSheet({ hero }, A, changes) {

    const rows = (list) => sheet.scale(list.map((r) => ({ name: r.label, sub: `${short(r.matches)} games`, v: r.wr == null ? null : sheet.onRates(r.wr), says: pct(r.wr) })), sheet.evenly().mark, { even: true, ends: sheet.evenly().ends });
    const T = A.trend, P = A.pros, now = T?.change == null ? "" : ` <small>${signed(T.change)} this week</small>`;
    const news = changes === undefined ? block("What changed", `<p class="pending">Pulling the patch notes</p>`)
        : changes?.length ? block(`What changed <small><a href="#/patches">all patch notes</a></small>`, changes.map((c) => `<h4>${esc(day(c.t))} <small>${esc(c.title)}</small></h4><ul class="hf-notes">${c.lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>`).join("")) : "";
    const pros = P ? block("Pros on this hero", (P.players.length ? `<ol class="hf-pros">${P.players.map((p) => `<li><a href="#/player/${p.id}">${esc(p.name)}</a><small>${p.games} game${p.games === 1 ? "" : "s"}</small></li>`).join("")}</ol>` : "") +
        (P.recent.length ? `<h4>Their latest matches</h4><ol class="hf-pros">${P.recent.map((m) => `<li><a href="#/match/${m.id}">${m.won ? "Won" : "Lost"}, ${m.k} / ${m.d} / ${m.a}${m.name ? `, ${esc(m.name)}` : ""}</a><small>${esc(day(m.t))}</small></li>`).join("")}</ol>` : "")) : "";
    return (A.ranks.length ? block("By rank", rows(A.ranks.map((r) => ({ label: r.label, wr: r.win_rate, matches: r.matches })))) : "") + (A.lengths ? block(A.lengths.verdict, rows(A.lengths.rows)) : "") +
        (T ? block(`Last 4 weeks${now}`, line(T.points) + `<p class="case-days"><span>${day(T.points[0][0])}</span><span>red: even, 50%</span><span>${day(T.points.at(-1)[0])}</span></p>`) : "") + news + pros
        || `<p class="nothing">No numbers by rank or time for ${esc(hero.name)} yet.</p>`;

}


// `tab`: the sheet open; `A`: heroAgainst's answer; `live`: {builds, orders, changes}, each undefined while on its way
export function heroPaper(F, { H, I, live, A, tab = "play" }) {

    const { hero, rank, me } = F, body = tab === "against" ? againstSheet(F, A, { H, I }) : tab === "time" ? timeSheet(F, A, live.changes) : playSheet(F, { I, live });
    return sheet.whole("hero", sheet.head({ name: hero.name, line: esc(hero.role || ""), rank: me ? { name: `Tier ${me.tier}` } : null }) +
        sheet.tabs(HERO_SHEETS.map((t) => ({ ...t, href: heroAddress(hero.slug, { rank, tab: t.k }) })), tab) +
        sheet.filters([{ label: "Rank", options: RANKS.map((r) => ({ href: heroAddress(hero.slug, { rank: r.key, tab }), label: r.label, on: r.key === rank })) }]) +
        `<div class="page" data-sheet="${tab}">${body}</div>`);

}


// the inside of the front cover: the hero, whole
export const heroCard = ({ hero }) => (hero.card ? `<div class="case-cover"><img src="${esc(hero.card)}" alt="" width="280" height="380"></div>` : "");


export const heroWaiting = (name) => sheet.whole("hero", sheet.head({ name }) + `<p class="nothing pending" role="status">Pulling the file</p>`);


// `gone`: the hero numbers didn't come at all; otherwise nobody has this name
export const heroMissing = (name, gone) => sheet.whole("hero", sheet.head({ name }) + `<p class="nothing" role="status">${gone ? "No hero numbers came in, so this file is empty. Reload the page to ask again."
    : `No hero has this name. <a href="#/heroes">See everyone in the line-up</a>`}</p>`);
