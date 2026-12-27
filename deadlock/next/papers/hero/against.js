// A hero's file, sheets two and three. "Matchups & items": who and what the hero is up against (the
// heroes they beat, lose to and win beside, and the items bought on them). "Rank & time": by rank, by
// game length, over four weeks, the patch lines that name them and the pros who play them.
// Data in (data/heroagainst.js), HTML out.

import { esc, pct, num, short, mmss, tone, day, itemLink, block } from "../file/parts.js";
import { heroAddress } from "../../data/herofile.js";
import { print } from "./card.js";

const FEW_ITEMS = 12;           // items shown before the rest are unfolded

// +2.3 / −1.1: points over (or under) what was expected
const signed = (x) => (x == null || !isFinite(x) ? "–" : (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(1));
const lean = (x) => (x > 0.005 ? "up" : x < -0.005 ? "down" : "");
const item = (I, id) => `<a href="${itemLink(I, id)}"><span class="pic">${print(I(id).art || I(id).icon)}</span><span>${esc(I(id).name)}</span></a>`;
// a bar from 40% to 60% win rate, as on today's page
const meter = (wr) => `<span class="bar${tone(wr) === "down" ? " bad" : ""}"><i style="width:${Math.max(2, Math.min(100, (Math.max(0, (wr ?? 0.5) - 0.4) / 0.2) * 100)).toFixed(1)}%"></i></span>`;


// one hero met: picture, name (opening their file), edge, and their record together
function met(r, { H, rank }) {

    const h = H(r.other);
    return `<li><a href="${heroAddress(h.slug, { rank, tab: "against" })}"><span class="pic">${print(h.icon)}</span><span class="nm">${esc(h.name)}</span></a>` +
        `<b class="${lean(r.edge)}">${signed(r.edge)}</b><small>${pct(r.win_rate)} · ${num(r.matches)}</small></li>`;

}


// the few things to know before a match: worst and best matchups, best partner, the items that win most
function brief(M, items, { H, I, rank }) {

    const names = (list) => list.map((r) => `<a href="${heroAddress(H(r.other).slug, { rank, tab: "against" })}"><b>${esc(H(r.other).name)}</b></a>`).join(" and ");
    const strong = (items?.rows || []).slice(0, FEW_ITEMS).sort((a, b) => b.wr - a.wr).slice(0, 3);
    const lines = [
        M.hard.length && [`Watch out for`, names(M.hard.slice(0, 2))],
        M.easy.length && [`Easy against`, names(M.easy.slice(0, 2))],
        M.partners.length && [`Best beside`, names(M.partners.slice(0, 1))],
        strong.length && [`Items that win most`, strong.map((r) => `${item(I, r.id)} <small class="${tone(r.wr)}">${pct(r.wr)}</small>`).join("")],
    ].filter(Boolean);
    return lines.length ? `<dl class="hf-brief">${lines.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>` +
        (strong.length ? `<p class="hf-small">Items: the highest win rates among the ${FEW_ITEMS} most bought.</p>` : "") : "";

}


function matchups(name, M, env) {

    if(!M.hard.length && !M.easy.length && !M.partners.length)
        return block("Matchups", `<p class="none">Not enough high-rank games yet.</p>`);
    const list = (title, rows) => (rows.length ? `<div><h4>${title}</h4><ol class="hf-met">${rows.map((r) => met(r, env)).join("")}</ol></div>` : "");
    return block(`Matchups <small>Ascendant and Eternus games</small>`,
        `<div class="hf-mu">${list("Hard against", M.hard)}${list("Easy against", M.easy)}${list("Best partners", M.partners)}</div>` +
        `<p class="hf-small">The big number is the win rate over what both heroes' strength predicts; then the real win rate and the games played. Pairs with 150+ games come first.</p>`);

}


function items(name, X, I) {

    if(!X)
        return "";
    const row = (r) => `<tr><th scope="row">${item(I, r.id)}${r.tags.map((t) => `<span class="tag" title="${esc(t.why)}">${esc(t.t)}</span>`).join("")}</th>` +
        `<td>${pct(r.buy, 0)}</td><td class="${tone(r.wr - X.base + 0.5)}">${pct(r.wr)}</td><td>${mmss(r.t)}</td></tr>`;
    const head = `<thead><tr><th scope="col">Item</th><th scope="col">Bought in</th><th scope="col" title="Coloured against ${name}'s own ${pct(X.base)}">Win rate <small>vs ${pct(X.base)}</small></th><th scope="col">Usual buy</th></tr></thead>`;
    const table = (rows) => `<div class="scroll"><table class="ledger-table hf-items">${head}<tbody>${rows.map(row).join("")}</tbody></table></div>`;
    const more = X.rows.length > FEW_ITEMS ? `<details class="hf-more"><summary>All ${X.rows.length} items</summary>${table(X.rows.slice(FEW_ITEMS))}</details>` : "";
    return block(`Items on ${name} <small>most bought first</small>`, table(X.rows.slice(0, FEW_ITEMS)) + more +
        `<p class="hf-small">An item's win rate carries who buys it and when: counter items are bought when already losing, late items by the rich.</p>`);

}


// "Matchups & items": the brief first, then the matchups and the items
export function againstSheet(F, A, { H, I }) {

    const name = esc(F.hero.name), env = { H, rank: F.rank };
    return block("Before the match", brief(A.matchups, A.items, { H, I, rank: F.rank })) + matchups(name, A.matchups, env) + items(name, A.items, I);

}


// the four weeks as a line around 50%, from 40% to 60%
function line(points) {

    const w = 300, h = 70, x = (i) => (i / (points.length - 1)) * w, y = (v) => h - (Math.max(0.4, Math.min(0.6, v)) - 0.4) / 0.2 * h;
    const d = points.map(([, v], i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
    return `<svg class="hf-line" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Win rate day by day"><line x1="0" x2="${w}" y1="${h / 2}" y2="${h / 2}"/><path d="${d}"/></svg>`;

}


// "Rank and time": by rank, by game length, the last four weeks, recent changes, the pros
export function timeSheet(F, A, changes) {

    const name = esc(F.hero.name);
    const bars = (rows) => `<ol class="hbars">${rows.map((r) => `<li><span class="l">${esc(r.label)}</span>${meter(r.wr)}<b class="${tone(r.wr)}">${pct(r.wr)}</b><small>${short(r.matches)}</small></li>`).join("")}</ol>`;
    const ranks = A.ranks.length ? block("Win rate by rank", bars(A.ranks.map((r) => ({ label: r.label, wr: r.win_rate, matches: r.matches })))) : "";
    const lengths = A.lengths ? block(`${A.lengths.verdict} <small>by game length</small>`, bars(A.lengths.rows)) : "";
    const T = A.trend;
    const weeks = T ? block(`Last 4 weeks${T.change != null ? ` <small class="${lean(T.change)}">${signed(T.change)} this week</small>` : ""}`,
        line(T.points) + `<p class="hf-axis"><span>${day(T.points[0][0])}</span><span>50%</span><span>${day(T.points[T.points.length - 1][0])}</span></p>`) : "";
    const news = changes === undefined ? block("Recent changes", `<p class="pending">Pulling the patch notes</p>`)
        : changes?.length ? block("Recent changes", changes.map((c) => `<h4>${esc(day(c.t))} <small>${esc(c.title)}</small></h4><ul class="hf-notes">${c.lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>`).join("") +
            `<p class="hf-small"><a href="../index.html#/patches">All patch notes ›</a></p>`) : "";
    const P = A.pros;
    const pros = P ? block("Pros on this hero",
        (P.players.length ? `<ol class="hf-pros">${P.players.map((p) => `<li><a href="#/player/${p.id}">${esc(p.name)}</a><small>${p.games} game${p.games === 1 ? "" : "s"}</small></li>`).join("")}</ol>` : "") +
        (P.recent.length ? `<h4>Their latest matches</h4><ol class="hf-pros">${P.recent.map((m) => `<li><a href="../index.html#/match/${m.id}"><b class="${m.won ? "up" : "down"}">${m.won ? "Win" : "Loss"}</b> ${m.k}/${m.d}/${m.a}${m.name ? ` · ${esc(m.name)}` : ""}</a><small>${esc(day(m.t))}</small></li>`).join("")}</ol>` : "")) : "";
    return ranks + lengths + weeks + news + pros || `<p class="nothing">No numbers by rank or time for ${name} yet.</p>`;

}
