// The sheet "How to play it": the hero's rates at one rank beside the average hero's, the real
// builds that win on them with the id to look up in the game, the skill orders people play, and the
// order pros finish their items in. Data in (data/herofile.js), HTML out.

import { esc, pct, num, short, mmss, tone, itemLink, catName, block } from "../file/parts.js";
import { rankName } from "../folders.js";
import { BUILD_MIN } from "../../data/builds.js";
import { print } from "./card.js";
import { skillGrid } from "./skills.js";

const itemPicture = (it) => it.art || it.icon;


// the strip: every rate with the average hero's under it, and the win rate on a scale around 50%
function strip({ hero, me, of, average }) {

    if(!me)
        return `<p class="nothing">No ranked games on ${esc(hero.name)} in this range.</p>`;
    const change = me.trend == null || Math.abs(me.trend) < 0.003 ? "" : ` · <span title="This week against last week, all ranks">${me.trend > 0 ? "▲" : "▼"}${Math.abs(me.trend * 100).toFixed(1)}</span>`;
    const usual = (text) => `average ${text}`;
    const fig = (label, value, ...subs) => `<div class="fig"><dt>${label}</dt><dd>${value}</dd>${subs.filter(Boolean).map((s) => `<small>${s}</small>`).join("")}</div>`;
    const at = Math.max(0, Math.min(1, (me.win_rate - 0.42) / 0.16)) * 100;
    return `<dl class="hf-strip"><div class="fig hf-win"><dt>Win rate</dt><dd class="${tone(me.win_rate)}">${pct(me.win_rate)}</dd>` +
        `<span class="hf-scale" aria-hidden="true"><i class="${tone(me.win_rate)}" style="left:${at.toFixed(1)}%"></i><b>42%</b><b>50%</b><b>58%</b></span>` +
        `<small>#${me.place} / ${of}${change}</small></div>` +
        fig("Pick rate", pct(me.pick_rate), usual(pct(average.pick))) +
        fig("Ban rate", pct(me.ban), usual(pct(average.ban))) +
        fig("KDA", me.kda.toFixed(2), me.avg ? `${me.avg.k.toFixed(1)}/${me.avg.d.toFixed(1)}/${me.avg.a.toFixed(1)}` : "", usual(average.kda.toFixed(2))) +
        fig("Souls", short(me.avg?.nw), "per match", usual(short(average.nw))) +
        fig("Damage", short(me.avg?.dmg), "per match", usual(short(average.dmg))) +
        fig("Matches", short(me.matches)) + `</dl>`;

}


// an item: its picture and its name
const item = (I, id) => `<a href="${itemLink(I, id)}"><span class="pic">${print(itemPicture(I(id)))}</span><span>${esc(I(id).name)}</span></a>`;


// one real build: name, id to copy, who it's by and who played it, its record on a 30 to 70% scale,
// then its items by category and its skill order
function build(b, i, I, abilities) {

    const rate = b.wins / b.matches;
    const by = b.author ? `<span class="hf-by">by <a href="#/player/${b.author.id}">${esc(b.author.name)}</a>${b.author.badge >= 11 ? `, ${esc(rankName(b.author.badge))}` : ""}</span>` : "";
    const inside = (b.cats.length ? `<dl class="hf-cats">${b.cats.map((c) => `<div>${c.name ? `<dt>${esc(catName(c.name))}</dt>` : ""}<dd>${c.items.map((x) => item(I, x)).join("")}</dd></div>`).join("")}</dl>` : "") +
        (b.skills.length >= 4 ? `<h4>Skill order</h4>${skillGrid(abilities, b.skills)}` : "");
    return `<li class="hf-build"><h4 class="nm">${esc(b.name)}</h4>` +
        `<p class="hf-rate"><b class="${tone(rate)}">${pct(rate)}</b><span class="hf-gauge" aria-hidden="true"><i class="${tone(rate)}" style="left:${(Math.max(0, Math.min(1, (rate - 0.3) / 0.4)) * 100).toFixed(1)}%"></i></span>` +
        `<small>${num(b.matches)} games · ${num(b.players)} player${b.players === 1 ? "" : "s"}</small></p>` +
        `<p class="hf-id"><span>Build id <b>${esc(b.id)}</b></span><button type="button" data-copy="${esc(b.id)}" aria-label="Copy build id ${esc(b.id)}">Copy</button><span class="wb-group">${b.group === "pro" ? "Pros" : "Eternus"}</span>${by}</p>` +
        (inside ? `<details data-build="${esc(b.id)}"${i ? "" : " open"}><summary>Items and skill order</summary>${inside}</details>` : "") + `</li>`;

}


function builds(name, list, I, abilities) {

    if(list === undefined)
        return `<p class="pending">Pulling the builds that win</p>`;
    if(!list?.length)
        return `<p class="none" role="status">${list ? `No build has won more than it lost in ${BUILD_MIN.eternus}+ Eternus games or ${BUILD_MIN.pro}+ pro games on ${name} this month.` : `Builds could not be loaded. <button type="button" class="retry">Ask again</button>`}</p>`;
    return `<ol class="hf-builds">${list.map((b, i) => build(b, i, I, abilities)).join("")}</ol>`;

}


// the skill orders people play: the most common one, and the one that wins most if that is another
function skills(orders, abilities) {

    if(orders === undefined)
        return `<p class="pending">Pulling the skill orders</p>`;
    if(!orders)
        return `<p class="none" role="status">No skill order came in for the last two weeks.</p>`;
    const own = abilities.length ? abilities : [...new Set(orders.top.steps.map((s) => s.id))].map((id) => ({ id, name: `Ability ${id}`, icon: "" }));
    const one = (o, label) => `<h4>${label} <small>${short(o.matches)} games · <b class="${tone(o.wins / o.matches)}">${pct(o.wins / o.matches)}</b></small></h4>${skillGrid(own, o.steps)}`;
    return one(orders.top, "Most common") + (orders.best ? one(orders.best, "Highest win rate") : "");

}


// the order pros finish their items in, by phase, with when each one is done
function path(name, p, I, more) {

    if(!p)
        return block("The pros' build path", `<p class="none">Pros played ${name} fewer than 5 times this week, so there is no pro build.</p>`);
    const row = (i, no, note) => `<li${i.core ? ` class="core"` : ""}><span class="no">${no}</span>${item(I, i.item_id)}${note}<span class="t">~${mmss(i.buy_s)}</span></li>`;
    const phases = p.phases.map((f) => `<div><h4>${f.name} <small>${f.span}</small></h4>` + (f.items.length || f.mix.length
        ? `<ol>${f.items.map((i) => row(i, i.no, i.core ? `<em>core</em>` : "")).join("")}${f.mix.map((i) => row(i, "·", `<small>${pct(i.buy_rate, 0)} of games</small>`)).join("")}</ol>`
        : `<p class="none">Nothing most pros agree on.</p>`) + `</div>`).join("");
    const also = p.also.length ? `<h4>Also common</h4><ul class="chips">${p.also.map((i) => `<li>${item(I, i.item_id)}<small>${pct(i.buy_rate, 0)} of games</small></li>`).join("")}</ul>` : "";
    const spikes = p.spikes.length ? `<h4>Power spikes</h4><dl class="hf-spikes">${p.spikes.map((s) => `<div class="fig"><dt>${s.label}</dt><dd>${mmss(s.at)}</dd><small>${s.what}</small></div>`).join("")}</dl>` : "";
    return block(`The pros' build path <small>${num(p.games)} pro games · <a href="${more}">Pro stats ›</a></small>`, `<div class="hf-path">${phases}</div>${also}${spikes}`);

}


// `F`: heroFile's answer; `live`: {builds, orders}, each undefined while on its way, null when it didn't come
export function playSheet(F, { I, live }) {

    const name = esc(F.hero.name);
    return strip(F) + block(`Winning builds on ${name}`, builds(name, live.builds, I, F.abilities)) +
        block(`Skill order <small>last 14 days</small>`, skills(live.orders, F.abilities)) +
        path(name, F.path, I, `../index.html#/pro?hero=${encodeURIComponent(F.hero.slug)}`);

}
