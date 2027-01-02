// What the sheets of a player's file share: number formats (the same as the flat site, so the
// numbers match), the score gauge, findings, the trend, hero form, places and game lengths.
// Data in, HTML out. Red marks what points at something; the rest is ink.

import { esc } from "../folders.js";
import { verdict, avg } from "../../data/scores.js";

export { esc };
export const pct = (x, d = 1) => (x == null || !isFinite(x) ? "–" : (x * 100).toFixed(d) + "%");
// (toLocaleString and toLocaleDateString look their language up anew each time: a third of the work of typing a file)
const figures = {}, days = new Intl.DateTimeFormat("en-US", {month: "short", day: "numeric"});
export const num = (x, d = 0) => (x == null || !isFinite(x) ? "–" : (figures[d] ||= new Intl.NumberFormat("en-US", {maximumFractionDigits: d, minimumFractionDigits: d})).format(x));
export const r0 = (x) => (x == null || !isFinite(x) ? "–" : String(Math.round(x)));
export const dec = (x, d = 1) => (x == null || !isFinite(x) ? "–" : x.toFixed(d));
export const sgnNum = (x, d = 1) => (x == null || !isFinite(x) ? "–" : (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(d));
export const kda = (k, d, a) => ((k + a) / Math.max(1, d)).toFixed(2);
export const day = (t) => (isFinite(t) ? days.format(t * 1000) : "–");
export const mmss = (s) => {

    if(s == null || !isFinite(s))
        return "–";
    const t = Math.round(s);
    return `${t < 0 ? "-" : ""}${Math.floor(Math.abs(t) / 60)}:${String(Math.abs(t) % 60).padStart(2, "0")}`;

};
export const short = (x) => {

    if(x == null || !isFinite(x))
        return "–";
    return Math.abs(x) >= 1e6 ? (x / 1e6).toFixed(1) + "M" : Math.abs(x) >= 1e3 ? (x / 1e3).toFixed(1) + "k" : String(Math.round(x));

};
// above typical is underlined, below typical is red
export const grade = (p) => (p == null ? "" : p >= 55 ? "up" : p <= 45 ? "down" : "");
export const tone = (x) => (x == null ? "" : x >= 0.515 ? "up" : x <= 0.485 ? "down" : "");
export { verdict, avg };
// a build category's name; the game's own default names come as tokens: "#Citadel_HeroBuilds_EarlyGame" -> "Early game"
export const catName = (n) => {

    const m = /^#Citadel_HeroBuilds_(\w+)$/.exec(n || "");
    if(!m)
        return n || "";
    const words = m[1].replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").toLowerCase();
    return words.charAt(0).toUpperCase() + words.slice(1);

};

// the files a name or a game leads to
export const heroLink = (H, h) => `#/hero/${encodeURIComponent(H(h).slug || h)}`;
export const itemLink = (I, id) => `#/item/${encodeURIComponent(I(id).slug || id)}`;
export const matchLink = (r) => `#/match/${r.match_id}?p=${r.account_id}`;

const fmt = (M, v) => (M.fmt === "pct" ? pct(v, 1) : M.fmt === "dec" ? dec(v) : num(v));
export { fmt };


// a labelled figure
export const fig = (label, value, sub = "") => `<div class="fig"><dt>${esc(label)}</dt><dd>${value}</dd>${sub ? `<small>${sub}</small>` : ""}</div>`;
export const figs = (list, cls = "") => `<dl class="figs ${cls}">${list.join("")}</dl>`;
export const block = (title, body) => (body ? `<section class="block"><h3>${title}</h3>${body}</section>` : "");


// the score on a half gauge drawn in ink, the typical player's 50 pinned on it
export function scoreBlock(score, change, label = "Score", foot = "") {

    if(score == null)
        return `<div class="score"><span class="lbl">${esc(label)}</span><b class="big">–</b></div>`;
    const at = (x, r) => {

        const a = Math.PI * (1 - Math.max(0, Math.min(100, x)) / 100);
        return [(60 + r * Math.cos(a)).toFixed(1), (58 - r * Math.sin(a)).toFixed(1)];

    };
    const ticks = Array.from({length: 11}, (_, i) => i * 10).map((x) => `<line x1="${at(x, 46).join('" y1="')}" x2="${at(x, x % 50 ? 50 : 54).join('" y2="')}"/>`).join("");
    const [nx, ny] = at(score, 42), [tx, ty] = at(50, 56);
    const last = change != null ? `<small>Last 10 games <b class="${change >= 0 ? "up" : "down"}">${sgnNum(change)}</b> against the games before</small>` : "";
    return `<div class="score"><svg viewBox="0 0 120 64" aria-hidden="true"><path class="face" d="M${at(0, 50).join(" ")}A50 50 0 0 1 ${at(100, 50).join(" ")}"/>` +
        `<g class="ticks">${ticks}</g><circle class="pin" cx="${tx}" cy="${ty}" r="2.4"/><line class="needle" x1="60" y1="58" x2="${nx}" y2="${ny}"/><circle cx="60" cy="58" r="3.5"/><text x="6" y="64">0</text><text x="114" y="64">100</text></svg>` +
        `<span class="lbl">${esc(label)}</span><b class="big ${grade(score)}">${r0(score)}<small>/ 100</small></b><span class="verdict ${grade(score)}">${esc(verdict(score))}</span>${last}${foot ? `<small>${foot}</small>` : ""}</div>`;

}


// findings as a list: each a tag, a sentence and a bar to 100 with the typical 50 marked;
// `bad` ones are marked red. Empty entries are left out.
export function callList(list) {

    const bar = (p) => `<span class="meter"><i style="width:${Math.max(0, Math.min(100, p)).toFixed(1)}%"></i></span>`;
    const items = list.filter(Boolean).map((c) => `<li class="${c.bad ? "bad" : ""}"><b>${esc(c.tag)}</b><p>${c.text}</p>${c.p != null ? bar(c.p) : ""}</li>`).join("");
    return items ? `<ul class="findings">${items}</ul>` : "";

}


// the best and worst stat and the best hero, each with a bar to 100 and the typical 50 marked
export function findings(A, H) {

    const prof = A.profile.slice().sort((a, b) => b.p - a.p);
    const best = prof[0], worst = prof[prof.length - 1];
    const bestHero = A.heroes.filter((h) => h.games >= 3 && h.score != null).sort((a, b) => b.score - a.score)[0];
    const bar = (p) => `<span class="meter"><i style="width:${Math.max(0, Math.min(100, p)).toFixed(1)}%"></i></span>`;
    const one = (tag, text, p, cls = "") => `<li class="${cls}"><b>${tag}</b><p>${text}</p>${p != null ? bar(p) : ""}</li>`;
    const list = [
        best ? one("Strength", `${esc(best.label)}: better than <b>${r0(best.p)}%</b> of games on your heroes`, best.p) : "",
        worst && worst !== best ? one("Weak spot", `${esc(worst.label)}: ${fmt(worst, worst.value)} where ${fmt(worst, worst.typical)} is typical`, worst.p, "bad") : "",
        bestHero ? one("Best hero", `${esc(H(bestHero.hero_id).name)} with score <b>${r0(bestHero.score)}</b> in ${bestHero.games} games`, bestHero.score) : "",
    ].join("");
    return list ? `<ul class="findings">${list}</ul>` : "";

}


// one bar per scored game, oldest left, a loss in red, with a five-game average line
export function trend(A) {

    const g = A.scored.slice().reverse();
    if(g.length < 3)
        return `<p class="none">Not enough scored games for a trend.</p>`;
    const W = 1000, H = 200, n = g.length, bw = W / n, Y = (v) => H - (v / 100) * H;
    const bars = g.map((x, i) => `<rect class="${x.r.won ? "w" : "l"}" x="${(i * bw + bw * 0.15).toFixed(1)}" y="${Y(x.score).toFixed(1)}" width="${(bw * 0.7).toFixed(1)}" height="${(H - Y(x.score)).toFixed(1)}"><title>${esc(day(x.r.start_time))} · ${x.r.won ? "win" : "loss"} · score ${r0(x.score)}</title></rect>`).join("");
    const line = g.map((_, i) => avg(g.slice(Math.max(0, i - 4), i + 1).map((x) => x.score))).map((v, i) => `${i ? "L" : "M"}${(i * bw + bw / 2).toFixed(1)},${Y(v).toFixed(1)}`).join("");
    const best = g.reduce((a, b, i) => (b.score > g[a].score ? i : a), 0);
    const bx = Math.min(Math.max(best * bw + bw / 2, 70), W - 70);
    const dates = [0, Math.floor(n / 3), Math.floor((2 * n) / 3), n - 1].map((i) => `<text x="${(i * bw + bw / 2).toFixed(1)}" y="${H + 26}">${esc(day(g[i].r.start_time))}</text>`).join("");
    return `<svg class="trend" viewBox="0 -34 ${W} ${H + 66}" role="img" aria-label="Score per game, oldest first"><line class="mid" x1="0" x2="${W}" y1="${Y(50)}" y2="${Y(50)}"/>${bars}` +
        `<path class="avg" d="${line}"/><text class="best" x="${bx.toFixed(1)}" y="${(Y(g[best].score) - 12).toFixed(1)}">Best · ${r0(g[best].score)}</text>${dates}</svg>`;

}


// per hero: score, games, record, best and worst stat, recent scores, average place
export function heroForm(A, H, limit = 20) {

    const list = A.heroes.filter((h) => h.score != null).slice(0, limit);
    if(!list.length)
        return "";
    return `<ol class="form">${list.map((h) => `<li>` +
        `<span class="who"><a href="${heroLink(H, h.hero_id)}">${esc(H(h.hero_id).name)}</a><small>${h.games} games · ${h.wins}–${h.games - h.wins} · ${pct(h.wins / h.games, 0)}</small>` +
        `<small>${h.best ? `▲ ${esc(h.best.label)}` : ""}${h.best && h.worst ? " · " : ""}${h.worst ? `<em>▼ ${esc(h.worst.label)}</em>` : ""}</small></span>` +
        `<span class="sc ${grade(h.score)}"><b>${r0(h.score)}</b><small>${esc(verdict(h.score))}</small></span>` +
        `<span class="spark" aria-hidden="true">${h.recent.slice().reverse().map(([s, w]) => `<i class="${w ? "w" : "l"}" style="height:${Math.max(6, s ?? 0).toFixed(0)}%"></i>`).join("")}</span>` +
        `<span class="pl">${h.place != null ? `<b>${dec(h.place)}</b><small>avg. place</small>` : ""}</span></li>`).join("")}</ol>`;

}


// how often each place in the lobby came, by score
export function places(A) {

    const total = A.places.reduce((a, b) => a + b, 0);
    if(!total)
        return "";
    const max = Math.max(...A.places);
    const top3 = (A.places[0] + A.places[1] + A.places[2]) / total, bot3 = (A.places[9] + A.places[10] + A.places[11]) / total;
    return block("Your place in the lobby", `<div class="places">${A.places.map((n, i) => `<div class="${i < 3 ? "top" : i > 8 ? "bot" : ""}"><span>${n || ""}</span><i style="height:${((n / max) * 70).toFixed(0)}%"></i><b>${i === 0 ? "★" : i + 1}</b></div>`).join("")}</div>` +
        figs([fig("Top 3", pct(top3, 0)), fig("Avg. place", dec(A.place)), fig("Bottom 3", `<span class="down">${pct(bot3, 0)}</span>`)], "three"));

}


// short, medium and long games, and the score in wins against losses
export function lengths(A) {

    if(!A.lengths.some((x) => x.games))
        return "";
    const gauge = (v) => `<span class="meter"><i style="width:${Math.max(0, Math.min(100, v ?? 0)).toFixed(1)}%"></i></span><em>${r0(v)}</em>`;
    return block("When it works", figs(A.lengths.map((x) => fig(x.label, `<span class="${grade(x.score)}">${r0(x.score)}</span>`, `${x.games} games · ${x.wr != null ? pct(x.wr, 0) + " won" : "–"}`)), "three") +
        `<div class="wl"><span>Wins</span>${gauge(A.scoreWin)}<span class="down">Losses</span>${gauge(A.scoreLoss)}</div>`);

}
