// The tabs of a player's page. Each takes the loaded and analysed player (see player.js) and
// returns HTML. Every number sits next to what a typical player of the same hero does.
import { esc, pct, num, short, mmss, day, href, img, itemImg, rankImg, rankName, tone, card, empty, sortTable, help, LANES } from "./ui.js";
import { lanes, deathsAndSwings, economy, verdict, avg, isBrawl, heroBuild, buildOrder, BUILD_EVEN_S } from "./playerstats.js";
import { recurring, timing, LANE_BIG } from "./analysis.js";
import { RANK_GROUPS, ORDER_ITEMS, itemTimeAt } from "./core.js";
import { sameOrder } from "./matches.js";
import { topBuilds, buildsCard } from "./heroes.js";


const r0 = (x) => (x == null || !isFinite(x) ? "–" : String(Math.round(x)));
const dec = (x, d = 1) => (x == null || !isFinite(x) ? "–" : x.toFixed(d));
const sgnNum = (x, d = 1) => (x == null || !isFinite(x) ? "–" : (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(d));
const fmt = (M, v) => (M.fmt === "pct" ? pct(v, 1) : M.fmt === "dec" ? dec(v) : num(v));
// green above typical, red below
const grade = (p) => (p == null ? "" : p >= 55 ? "up" : p <= 45 ? "down" : "");
const kda = (k, d, a) => ((k + a) / Math.max(1, d)).toFixed(2);


// ------------------------------------------------------------ shared pieces

// The card that leads each tab: the score on a case-file gauge (a half dial from 0 to 100 over a faint
// ruled face, the needle at the score, a pin at the typical player's 50), then the number and its verdict.
// The arc is red below 45 and green from 55, the same lines as the numbers' colours.
function dial(v) {

    const cx = 110, cy = 112, at = (x, r) => {

        const a = Math.PI * (1 - Math.max(0, Math.min(100, x)) / 100);
        return [(cx + r * Math.cos(a)).toFixed(1), (cy - r * Math.sin(a)).toFixed(1)];

    };
    const arc = (a, b, r) => `M${at(a, r).join(" ")}A${r} ${r} 0 0 1 ${at(b, r).join(" ")}`;
    // the face: three faint ruled arcs, like the lines of a form under the dial
    const rules = [40, 58, 76].map((r) => `<path d="${arc(0, 100, r)}"/>`).join("");
    const ticks = Array.from({ length: 21 }, (_, i) => i * 5).map((x) => `<line class="${x % 50 ? (x % 10 ? "mn" : "md") : "mj"}" x1="${at(x, 96).join('" y1="')}" x2="${at(x, x % 50 ? (x % 10 ? 100 : 103) : 107).join('" y2="')}"/>`).join("");
    const [nx, ny] = at(v, 84), [tx, ty] = at(50, 114);
    return `<svg class="dial" viewBox="0 0 220 128" role="img" aria-label="${r0(v)} of 100, typical 50">` +
        `<g class="rules">${rules}</g>` +
        `<path class="arc down" d="${arc(0, 45, 88)}"/><path class="arc mid" d="${arc(45, 55, 88)}"/><path class="arc up" d="${arc(55, 100, 88)}"/>` +
        `<g class="ticks">${ticks}</g>` +
        // the typical player's mark: a pin pushed in just outside the scale
        `<g class="typ"><line x1="${tx}" y1="${(+ty + 1).toFixed(1)}" x2="${tx}" y2="${(+ty + 6).toFixed(1)}"/><circle cx="${tx}" cy="${(+ty - 2).toFixed(1)}" r="3.6"/></g>` +
        `<line class="needle" x1="${cx}" y1="${cy}" x2="${nx}" y2="${ny}"/><circle class="hub" cx="${cx}" cy="${cy}" r="7"/><circle class="hub-in" cx="${cx}" cy="${cy}" r="2.5"/>` +
        `<text x="12" y="126">0</text><text class="typ-l" x="${cx}" y="${(ty - 9).toFixed(1)}">typical</text><text x="208" y="126">100</text></svg>`;

}


function scoreCard(title, score, foot = "") {

    if(score == null)
        return `<section class="pdial"><span class="ptag">${esc(title)}</span><div class="big">–</div></section>`;
    return `<section class="pdial"><span class="ptag">${esc(title)}</span>${dial(score)}` +
        `<div class="big ${grade(score)}">${r0(score)}<small>/ 100</small></div><p class="verdict ${grade(score)}">${esc(verdict(score))}</p>` +
        (foot ? `<p class="foot">${foot}</p>` : "") + `</section>`;

}


const tile = (label, value, sub = "", cls = "") => `<div class="ptile ${cls}"><span class="lbl">${esc(label)}</span><b>${value}</b>${sub ? `<small>${sub}</small>` : ""}</div>`;


// A highlighted finding with a bar from 0 to 100 and the typical player's tick at 50.
function callout(kind, title, text, p, icon) {

    return `<div class="pcall ${kind}"><span class="ico">${icon}</span><div><span class="ptag ${kind}">${esc(title)}</span><p>${text}</p>` +
        (p != null ? `<div class="pbar"><i style="width:${Math.max(0, Math.min(100, p)).toFixed(1)}%"></i><b></b></div>` : "") + `</div></div>`;

}


// The opening row of a tab: the score card, four tiles and three callouts.
const topRow = (score, tiles, calls) => `<div class="ptop">${score}<div class="ptiles">${tiles.join("")}</div><div class="pcalls">${calls.join("")}</div></div>`;


function strengths(A, L) {

    const prof = A.profile.slice().sort((a, b) => b.p - a.p);
    const best = prof[0], worst = prof[prof.length - 1];
    const bestHero = A.heroes.filter((h) => h.games >= 3 && h.score != null).sort((a, b) => b.score - a.score)[0];
    return [
        best ? callout("good", "Strength", `${esc(best.label)}: better than <b>${r0(best.p)}%</b> of games on your heroes`, best.p, "✓") : "",
        worst && worst !== best ? callout("bad", "Weak spot", `${esc(worst.label)}: ${fmt(worst, worst.value)} where ${fmt(worst, worst.typical)} is typical`, worst.p, "!") : "",
        bestHero ? callout("hero", "Best hero", `${esc(L.H(bestHero.hero_id).name)} with score <b>${r0(bestHero.score)}</b> in ${bestHero.games} games`, bestHero.score, img(L.H(bestHero.hero_id).icon, "")) : "",
    ];

}


// One bar per game, oldest left, coloured by result, with a five-game average line.
function trendChart(A) {

    const g = A.scored.slice().reverse();
    if(g.length < 3)
        return empty("Not enough scored games for a trend.");
    const W = 1000, H = 220, n = g.length, bw = W / n;
    const Y = (v) => H - (v / 100) * H;
    const bars = g.map((x, i) => `<rect class="${x.r.won ? "w" : "l"}" x="${(i * bw + bw * 0.12).toFixed(1)}" y="${Y(x.score).toFixed(1)}" width="${(bw * 0.76).toFixed(1)}" height="${(H - Y(x.score)).toFixed(1)}"><title>${esc(day(x.r.start_time))} · ${x.r.won ? "win" : "loss"} · score ${r0(x.score)}</title></rect>`).join("");
    const roll = g.map((_, i) => avg(g.slice(Math.max(0, i - 4), i + 1).map((x) => x.score)));
    const line = roll.map((v, i) => `${i ? "L" : "M"}${(i * bw + bw / 2).toFixed(1)},${Y(v).toFixed(1)}`).join("");
    const best = g.reduce((a, b, i) => (b.score > g[a].score ? i : a), 0);
    const bx = best * bw + bw / 2;
    const dates = [0, Math.floor(n / 3), Math.floor((2 * n) / 3), n - 1].map((i) => `<text x="${(i * bw + bw / 2).toFixed(1)}" y="${H + 18}">${esc(day(g[i].r.start_time))}</text>`).join("");
    return `<svg class="ptrend" viewBox="0 -28 ${W} ${H + 50}">` +
        `<line class="mid" x1="0" x2="${W}" y1="${Y(50)}" y2="${Y(50)}"/>${bars}<path class="avg" d="${line}"/>` +
        `<text class="best" x="${Math.min(Math.max(bx, 60), W - 60).toFixed(1)}" y="${(Y(g[best].score) - 10).toFixed(1)}">Best · ${r0(g[best].score)}</text>${dates}</svg>`;

}


// ------------------------------------------------------------ overview

export async function overviewTab({ L, A, P, hist, rows }) {

    const wins = rows.filter((r) => r.won).length;
    const k = rows.reduce((n, r) => n + r.kills, 0), d = rows.reduce((n, r) => n + r.deaths, 0), a = rows.reduce((n, r) => n + r.assists, 0);
    const foot = A.change != null ? `Last 10 games <b class="${A.change >= 0 ? "up" : "down"}">${sgnNum(A.change)}</b> against the games before` : "";
    const top = topRow(scoreCard("Score", A.score, foot), [
        tile("Win rate", `<span class="${tone(wins / rows.length)}">${pct(wins / rows.length, 0)}</span>`, `${wins} W · ${rows.length - wins} L`),
        tile("Avg. place", A.place != null ? `${dec(A.place)}<small>/ 12</small>` : "–", "by score in the lobby"),
        tile("KDA", kda(k, d, a), `${dec(k / rows.length)} / ${dec(d / rows.length)} / ${dec(a / rows.length)}`),
        tile("Lobby MVP", `${A.mvp}×`, `in ${rows.length} games`),
    ], strengths(A, L));
    return top +
        `<div class="dl-cols"><div class="main">${card("Performance", trendChart(A))}${heroForm(L, A, 5)}${matchList(L, rows, A)}</div>` +
        `<aside>${rankCard(P, hist)}${placesCard(A)}${lengthCard(A)}</aside></div>`;

}


// Ranked: the rank now, and the rank after each ranked game in range.
function rankCard(P, hist) {

    const ranked = hist.filter((m) => m.match_mode === 4 && m.ranked_display_badge).slice(0, 30).reverse();
    const badge = P.rank?.badge || 0;
    const wins = ranked.filter((m) => m.match_result === m.player_team).length;
    let streak = 0;
    for(let i = ranked.length - 1; i >= 0; i--) {

        if((ranked[i].match_result === ranked[i].player_team) !== (ranked[ranked.length - 1].match_result === ranked[ranked.length - 1].player_team))
            break;
        streak++;

    }
    const pts = ranked.map((m) => m.ranked_display_badge);
    const lo = Math.min(...pts, badge || 999) - 1, hi = Math.max(...pts, badge) + 1;
    const W = 300, H = 70;
    const X = (i) => (pts.length > 1 ? (i / (pts.length - 1)) * W : W / 2), Y = (v) => H - ((v - lo) / (hi - lo || 1)) * H;
    // a rank moves in steps, so the line runs flat between games and climbs or drops at each one;
    // the starting rank is a beaded brass rule, so the climb reads against where the range began
    const step = pts.map((v, i) => (i ? `H${X(i).toFixed(1)}V${Y(v).toFixed(1)}` : `M${X(0).toFixed(1)},${Y(v).toFixed(1)}`)).join("");
    const gem = (x, y, r) => `${x},${(y - r).toFixed(1)} ${(x + r).toFixed(1)},${y} ${x},${(y + r).toFixed(1)} ${(x - r).toFixed(1)},${y}`;
    const chart = pts.length > 1
        ? `<svg class="prank" viewBox="-6 -6 ${W + 12} ${H + 12}"><line class="start" x1="0" x2="${W}" y1="${Y(pts[0]).toFixed(1)}" y2="${Y(pts[0]).toFixed(1)}"/><path d="${step}"/>` +
            pts.map((v, i) => `<polygon class="${ranked[i].match_result === ranked[i].player_team ? "w" : "l"}" points="${gem(+X(i).toFixed(1), +Y(v).toFixed(1), 4)}"><title>${esc(rankName(v))}</title></polygon>`).join("") + `</svg>`
        : "";
    return card("Ranked",
        `<div class="prankhead">${rankImg(badge, "rank big")}<div><b>${esc(rankName(badge))}</b><small>${ranked.length ? `${wins}–${ranked.length - wins} in ${ranked.length} ranked games` : "no ranked games in range"}</small></div></div>` +
        (pts.length > 1 ? `<div class="ptiles two">${tile("Movement", `${pts[pts.length - 1] - pts[0] >= 0 ? "+" : "−"}${Math.abs(pts[pts.length - 1] - pts[0])}`, `${esc(rankName(pts[0]))} → ${esc(rankName(pts[pts.length - 1]))}`)}${tile("Streak", `${streak} ${ranked[ranked.length - 1].match_result === ranked[ranked.length - 1].player_team ? "W" : "L"}`)}</div>` : "") +
        chart);

}


function placesCard(A) {

    const total = A.places.reduce((a, b) => a + b, 0);
    if(!total)
        return "";
    const max = Math.max(...A.places);
    const top3 = (A.places[0] + A.places[1] + A.places[2]) / total, bot3 = (A.places[9] + A.places[10] + A.places[11]) / total;
    return card("Your place in the lobby",
        `<div class="places">${A.places.map((n, i) => `<div class="${i < 3 ? "top" : i > 8 ? "bot" : ""}"><span>${n || ""}</span><i style="height:${((n / max) * 70).toFixed(0)}%"></i><b>${i === 0 ? "★" : i + 1}</b></div>`).join("")}</div>` +
        `<div class="ptiles three">${tile("Top 3", `<span class="up">${pct(top3, 0)}</span>`)}${tile("Avg. place", dec(A.place))}${tile("Bottom 3", `<span class="down">${pct(bot3, 0)}</span>`)}</div>`);

}


function lengthCard(A) {

    if(!A.lengths.some((x) => x.games))
        return "";
    return card("When it works",
        `<div class="ptiles three">${A.lengths.map((x) => tile(x.label, `<span class="${grade(x.score)}">${r0(x.score)}</span>`, `${x.games} games · ${x.wr != null ? pct(x.wr, 0) + " won" : "–"}`)).join("")}</div>` +
        `<div class="wl"><div><span class="w">Wins</span>${gaugeMini(A.scoreWin)}</div><div><span class="l">Losses</span>${gaugeMini(A.scoreLoss)}</div></div>`);

}


const gaugeMini = (v) => `<div class="pbar"><i style="width:${Math.max(0, Math.min(100, v ?? 0)).toFixed(1)}%"></i><b></b></div><em>${r0(v)}</em>`;


// Per hero: score, games, record, best and worst stat, recent scores, average place.
function heroForm(L, A, limit = 20) {

    const list = A.heroes.filter((h) => h.score != null).slice(0, limit);
    if(!list.length)
        return "";
    return card("Hero form", `<div class="hform">${list.map((h) => `<div class="hrow">` +
        `<span class="pic">${img(L.H(h.hero_id).card || L.H(h.hero_id).icon, "")}<b>${pct(h.wins / h.games, 0)}</b></span>` +
        `<div class="who"><a href="${href("hero/" + L.H(h.hero_id).slug)}">${esc(L.H(h.hero_id).name)}</a><small>${h.games} games · ${h.wins}–${h.games - h.wins}</small>` +
        `<span class="chips">${h.best ? `<em class="up">▲ ${esc(h.best.label)}</em>` : ""}${h.worst ? `<em class="down">▼ ${esc(h.worst.label)}</em>` : ""}</span></div>` +
        `<div class="sc ${grade(h.score)}"><b>${r0(h.score)}</b><small>${esc(verdict(h.score))}</small></div>` +
        `<div class="spark-bars"><s></s>${h.recent.slice().reverse().map(([s, w]) => `<i class="${w ? "w" : "l"}" style="height:${Math.max(6, s ?? 0).toFixed(0)}%"></i>`).join("")}</div>` +
        `<div class="pl">${h.place != null ? `<b>${dec(h.place)}</b><small>avg. place</small>` : ""}</div></div>`).join("")}</div>`);

}


function matchList(L, rows, A) {

    const byId = Object.fromEntries(A.games.map((g) => [g.r.match_id, g]));
    const list = rows.slice(0, 20).map((r) => ({ r, g: byId[r.match_id] }));
    const cols = [
        { k: "t", label: "Date", n: 1, get: (x) => x.r.start_time, fmt: (x) => esc(day(x.r.start_time)) },
        { k: "h", label: "Hero", get: (x) => L.H(x.r.hero_id).name, fmt: (x) => `<span class="hero">${img(L.H(x.r.hero_id).icon, "")}<span>${esc(L.H(x.r.hero_id).name)}</span></span>` },
        { k: "w", label: "Result", get: (x) => x.r.won, fmt: (x) => `<b class="${x.r.won ? "up" : "down"}">${x.r.won ? "Win" : "Loss"}</b>` },
        { k: "s", label: "Score", n: 1, get: (x) => x.g?.score, fmt: (x) => `<b class="${grade(x.g?.score)}">${r0(x.g?.score)}</b>` },
        { k: "pl", label: "Place", n: 1, get: (x) => x.g?.place, fmt: (x) => (x.g?.place ? `${x.g.place}<small>/12</small>` : "–") },
        { k: "kda", label: "K / D / A", n: 1, get: (x) => x.r.kills, fmt: (x) => `${x.r.kills} / ${x.r.deaths} / ${x.r.assists}` },
        { k: "nw", label: "Souls", n: 1, get: (x) => x.r.net_worth, fmt: (x) => short(x.r.net_worth) },
        { k: "d", label: "Length", n: 1, get: (x) => x.r.duration_s, fmt: (x) => mmss(x.r.duration_s) },
    ];
    return card("Recent matches", sortTable({ cols, rows: list, sort: "t", dir: "desc", rowAttr: (x) => `data-href="${href("match/" + x.r.match_id, { p: x.r.account_id })}" class="click"`, cls: "compact" }));

}


// ------------------------------------------------------------ heroes

export async function heroesTab({ L, A, hist, rows }) {

    // every game in the match history counts here, not only the detailed ones
    const by = {};
    for(const m of hist) {

        const s = (by[m.hero_id] ||= { hero_id: m.hero_id, games: 0, wins: 0, k: 0, d: 0, a: 0, nw: 0, mins: 0, ranked: 0 });
        s.games++;
        s.wins += m.match_result === m.player_team ? 1 : 0;
        s.k += m.player_kills;
        s.d += m.player_deaths;
        s.a += m.player_assists;
        s.nw += m.net_worth;
        s.mins += (m.match_duration_s || 0) / 60;
        s.ranked += m.match_mode === 4 ? 1 : 0;

    }
    const list = Object.values(by).sort((a, b) => b.games - a.games);
    const total = hist.length || 1;
    const detail = {};
    for(const g of A.games)
        (detail[g.r.hero_id] ||= []).push(g);
    const overall = summary(A.games.map((g) => g.r));

    const rowsHtml = list.map((s, i) => {

        const ds = detail[s.hero_id] || [];
        const mine = summary(ds.map((g) => g.r));
        return `<details class="phcard"${i === 0 ? " open" : ""}><summary>` +
            `<span class="pic">${img(L.H(s.hero_id).card || L.H(s.hero_id).icon, "")}<b>${pct(s.wins / s.games, 0)}</b></span>` +
            `<span class="who"><b>${esc(L.H(s.hero_id).name)}</b><small>${s.games} games · ${s.wins} W ${s.games - s.wins} L</small>${i === 0 ? '<em class="main">Main</em>' : ""}${s.ranked ? `<em class="rk">Ranked ${s.ranked}</em>` : ""}</span>` +
            `<span class="kda"><b><i class="k">${dec(s.k / s.games)}</i> / <i class="d">${dec(s.d / s.games)}</i> / <i class="a">${dec(s.a / s.games)}</i></b><small>K / D / A · ${kda(s.k, s.d, s.a)} KDA</small></span>` +
            `<span class="num"><b>${num(s.nw / Math.max(1, s.mins))}</b><small>souls / min</small></span>` +
            `<span class="num"><b>${mine.dmg != null ? short(mine.dmg) : "–"}</b><small>damage</small></span>` +
            `</summary>` +
            (ds.length ? heroVsYou(L, s.hero_id, mine, overall) + lastTen(ds) : `<p class="pempty">No detailed games on ${esc(L.H(s.hero_id).name)} in the last 100.</p>`) +
            `</details>`;

    }).join("");
    return `<div class="dl-cols"><div class="main"><div class="phcards">${rowsHtml}</div></div><aside>${poolCard(L, list, total)}</aside></div>`;

}


// Averages of a set of detail rows.
function summary(rs) {

    if(!rs.length)
        return {};
    const s = (f) => rs.reduce((n, r) => n + f(r), 0);
    const mins = s((r) => r.duration_s / 60) || 1;
    return {
        wr: s((r) => (r.won ? 1 : 0)) / rs.length,
        kda: (s((r) => r.kills) + s((r) => r.assists)) / Math.max(1, s((r) => r.deaths)),
        spm: s((r) => r.net_worth) / mins,
        deaths: s((r) => r.deaths) / rs.length,
        dmg: s((r) => r.max_player_damage) / rs.length,
        acc: s((r) => r.max_shots_hit) / Math.max(1, s((r) => r.max_shots_hit + r.max_shots_missed)),
        hs: s((r) => r.max_hero_bullets_hit_crit) / Math.max(1, s((r) => r.max_hero_bullets_hit)),
        lh: s((r) => r.last_hits) / rs.length,
    };

}


function heroVsYou(L, hero, mine, all) {

    const cell = (label, v, base, f, lower) => {

        const up = v != null && base != null && (lower ? v < base * 0.97 : v > base * 1.03);
        const down = v != null && base != null && (lower ? v > base * 1.03 : v < base * 0.97);
        return `<div><span class="lbl">${label}</span><b>${f(v)}</b><small class="${up ? "up" : down ? "down" : ""}">${up ? "▲" : down ? "▼" : "≈"} avg ${f(base)}</small></div>`;

    };
    return `<div class="vsyou"><h4>${esc(L.H(hero).name)} vs your average</h4><div class="grid">` +
        cell("Win rate", mine.wr, all.wr, (x) => pct(x, 0)) + cell("KDA", mine.kda, all.kda, (x) => dec(x, 2)) +
        cell("Souls / min", mine.spm, all.spm, num) + cell("Deaths / game", mine.deaths, all.deaths, dec, true) +
        cell("Damage / game", mine.dmg, all.dmg, num) + cell("Accuracy", mine.acc, all.acc, (x) => pct(x, 0)) +
        cell("Headshots", mine.hs, all.hs, (x) => pct(x, 0)) + cell("Last hits", mine.lh, all.lh, num) + `</div></div>`;

}


function lastTen(ds) {

    const list = ds.slice(0, 10);
    const w = list.filter((g) => g.r.won).length;
    return `<div class="last10"><h4>${list.length > 1 ? `Last ${list.length} games` : "Last game"} <small>${w} W · ${list.length - w} L</small></h4><div class="sq">` +
        list.map((g) => `<a href="${href("match/" + g.r.match_id, { p: g.r.account_id })}" class="${g.r.won ? "w" : "l"}" style="--h:${(Math.max(18, g.score ?? 40) * 0.75).toFixed(0)}%"><i></i><span>${g.r.kills} ${g.r.deaths} ${g.r.assists}</span></a>`).join("") +
        `</div></div>`;

}


function poolCard(L, list, total) {

    if(!list.length)
        return "";
    const top5 = list.slice(0, 5);
    const core = list.slice(0, 3).reduce((n, s) => n + s.games, 0) / total;
    const strong = list.filter((s) => s.games >= 5 && s.wins / s.games >= 0.6);
    const colors = ["#f28a2e", "#58c46c", "#5b8def", "#a46ee8", "#e9c33f"];
    return card(`Hero pool <small>${total} games</small>`,
        `<div class="pool">${top5.map((s, i) => `<div><span class="ring" style="--c:${colors[i]}">${img(L.H(s.hero_id).icon, "")}</span><b>${pct(s.games / total, 0)}</b><small>${esc(L.H(s.hero_id).name)}</small></div>`).join("")}</div>` +
        `<div class="poolbar">${top5.map((s, i) => `<i style="width:${((s.games / total) * 100).toFixed(1)}%;background:${colors[i]}"></i>`).join("")}</div>` +
        `<ol class="mlist style">` +
        `<li><span class="nm">Favourite hero<small>${esc(L.H(list[0].hero_id).name)}</small></span><span class="v">${pct(list[0].games / total, 0)}</span></li>` +
        `<li><span class="nm">Core pool<small>three most played together</small></span><span class="v">${pct(core, 0)}</span></li>` +
        `<li><span class="nm">Variety<small>different heroes played</small></span><span class="v">${list.length}</span></li>` +
        `<li><span class="nm">Strong picks<small>60%+ wins in 5+ games</small></span><span class="v">${strong.length}</span></li>` +
        `</ol>` + (strong.length ? `<div class="hs">${strong.slice(0, 8).map((s) => L.heroIcon(s.hero_id, "small")).join("")}</div>` : ""));

}


// ------------------------------------------------------------ performance

export async function performanceTab({ ctx, L, A }) {

    const patches = await ctx.live("patches", () => ctx.api.get("/v1/patches")).catch(() => []);
    const foot = A.change != null ? `Last 10 games <b class="${A.change >= 0 ? "up" : "down"}">${sgnNum(A.change)}</b> against the games before` : "";
    const top = topRow(scoreCard("Score", A.score, foot), [
        tile("Avg. place", A.place != null ? `${dec(A.place)}<small>/ 12</small>` : "–"),
        tile("Lobby MVP", `${A.mvp}×`),
        tile("Score in wins", `<span class="${grade(A.scoreWin)}">${r0(A.scoreWin)}</span>`),
        tile("Score in losses", `<span class="${grade(A.scoreLoss)}">${r0(A.scoreLoss)}</span>`),
    ], strengths(A, L));
    return top + card("Score per game", trendChart(A)) + patchCard(A, patches) +
        `<div class="dl-cols"><div class="main">${profileCard(A)}${heroForm(L, A)}</div><aside>${placesCard(A)}${lengthCard(A)}</aside></div>`;

}


// Score per balance patch, newest last, from the official patch list.
function patchCard(A, patches) {

    const list = (Array.isArray(patches) ? patches : []).map((p) => ({ t: Date.parse(p.pub_date) / 1000, title: p.title || "" })).filter((p) => isFinite(p.t)).sort((a, b) => a.t - b.t);
    if(!list.length || A.scored.length < 5)
        return "";
    const groups = list.map((p, i) => ({ ...p, games: A.scored.filter((g) => g.r.start_time >= p.t && (i === list.length - 1 || g.r.start_time < list[i + 1].t)) })).filter((p) => p.games.length);
    if(groups.length < 2)
        return "";
    const shown = groups.slice(-6);
    let prev = null;
    const cells = shown.map((p, i) => {

        const s = avg(p.games.map((g) => g.score));
        const w = p.games.filter((g) => g.r.won).length / p.games.length;
        const change = prev != null ? s - prev : null;
        prev = s;
        return `<div class="${i === shown.length - 1 ? "now" : ""}">${i === shown.length - 1 ? '<span class="ptag">Current</span>' : ""}<small>${/hero|major|big/i.test(p.title) ? "Big update" : "Update"}</small><b class="date">${esc(day(p.t))}</b>` +
            `<b class="sc ${grade(s)}">${r0(s)}</b><em class="${change == null ? "" : change >= 0 ? "up" : "down"}">${change == null ? "&nbsp;" : sgnNum(change)}</em>` +
            `<div class="wlbar"><i style="width:${(w * 100).toFixed(0)}%"></i></div><small>${p.games.length} games · ${pct(w, 0)}</small></div>`;

    }).join("");
    return card("Patch by patch", `<div class="patches">${cells}</div>`);

}


// Each stat against typical players of the same heroes: a bar to the player's percentile, a dot
// for their wins and one for their losses.
function profileCard(A) {

    const groups = [...new Set(A.profile.map((M) => M.group))];
    return `<section class="dl-card paper"><header><h3>Where you're strong</h3><span class="legend"><i class="avg"></i>your average <i class="w"></i>in wins <i class="l"></i>in losses</span></header>` +
        groups.map((gname) => `<h4>${esc(gname)}</h4>` + A.profile.filter((M) => M.group === gname).map((M) => `<div class="prow">` +
            `<div class="nm"><b>${esc(M.label)}</b><small>${esc(M.sub)}</small></div>` +
            `<div class="track"><i class="fill ${grade(M.p)}" style="width:${M.p.toFixed(1)}%"></i><b class="mid"></b>` +
            (M.pWin != null ? `<em class="w" style="left:${M.pWin.toFixed(1)}%" title="In wins: ${fmt(M, M.vWin)}"></em>` : "") +
            (M.pLoss != null ? `<em class="l" style="left:${M.pLoss.toFixed(1)}%" title="In losses: ${fmt(M, M.vLoss)}"></em>` : "") + `</div>` +
            `<div class="v"><b class="${grade(M.p)}">${M.p >= 50 ? `Top ${r0(100 - M.p)}%` : `Bottom ${r0(M.p)}%`}</b><small>${fmt(M, M.value)} · typical ${fmt(M, M.typical)}</small></div></div>`).join("")).join("") +
        `</section>`;

}


// ------------------------------------------------------------ laning

export async function laningTab({ L, A }) {

    const N = lanes(A);
    if(!N.games)
        return empty("No lane data for these games.");
    const best = N.per.filter((x) => x.games >= 3).sort((a, b) => b.score - a.score)[0];
    const lhP = N.foeLh ? 50 + 50 * Math.tanh((N.lh - N.foeLh) / Math.max(5, N.foeLh * 0.3)) : null;
    const kaP = N.foeKa != null ? 50 + 50 * Math.tanh((N.ka - N.foeKa) / 2) : null;
    const strongLh = lhP != null && lhP >= (kaP ?? 0);
    const top = topRow(scoreCard("Lane score", N.score), [
        tile("Lanes won", `<span class="${tone(N.won / N.games)}">${pct(N.won / N.games, 0)}</span>`, `${N.won} W · ${N.even} E · ${N.lost} L` + `<span class="tri"><i class="w" style="flex:${N.won}"></i><i class="e" style="flex:${N.even}"></i><i class="l" style="flex:${N.lost}"></i></span>`),
        tile("Avg. lead at 9:00", `<span class="${N.lead >= 0 ? "up" : "down"}">${N.lead >= 0 ? "+" : "−"}${num(Math.abs(N.lead))}</span>`, "souls, your side of the lane"),
        tile("Last hits at 9:00", dec(N.lh, 0), `lane opponents ${dec(N.foeLh, 0)}`),
        tile("Lane → win", `${N.winIfWon != null ? r0(N.winIfWon * 100) : "–"}<small>/ ${N.winIfLost != null ? r0(N.winIfLost * 100) : "–"}%</small>`, "wins after a won / lost lane"),
    ], [
        callout(strongLh ? "good" : "bad", strongLh ? "Strength" : "Weak spot", `Last hits: ${dec(N.lh, 0)} at 9:00, lane opponents ${dec(N.foeLh, 0)}`, lhP, strongLh ? "✓" : "!"),
        callout(strongLh ? "bad" : "good", strongLh ? "Weak spot" : "Strength", `Kills + assists: ${dec(N.ka)} at 9:00, lane opponents ${dec(N.foeKa)}`, kaP, strongLh ? "!" : "✓"),
        best ? callout("hero", "Best lane", `${esc(best.name)} with lane score ${r0(best.score)} in ${best.games} lanes`, best.score, `<i class="lane l${best.id}">${esc(best.name[0])}</i>`) : "",
    ]);
    const per = N.per.map((x) => `<div class="lanecard l${x.id}"><div class="head"><i class="lane l${x.id}">${esc(x.name)}</i><b class="${grade(x.score)}">${r0(x.score)}</b></div>` +
        `<small>${x.games} lanes · ${x.wr != null ? pct(x.wr, 0) + " wins" : "–"} · ${x.lead != null ? (x.lead >= 0 ? "+" : "−") + num(Math.abs(x.lead)) : "–"} at 9:00</small>` +
        `<span class="tri"><i class="w" style="flex:${x.won}"></i><i class="e" style="flex:${x.games - x.won - x.lost}"></i><i class="l" style="flex:${x.lost}"></i></span>` +
        (x.heroes.length ? `<div class="hs">${x.heroes.map(([h, n]) => `<span>${L.heroIcon(Number(h), "small")}<b>${n}</b></span>`).join("")}</div>` : "") + `</div>`).join("");
    const foes = N.foes.slice(0, 5), easy = N.foes.slice(-5).reverse();
    const foeList = (list) => `<ol class="mlist">${list.map((f) => `<li>${L.heroIcon(f.hero_id, "small")}<span class="nm">${esc(L.H(f.hero_id).name)}</span><span class="v ${f.lead >= 0 ? "up" : "down"}">${f.lead >= 0 ? "+" : "−"}${num(Math.abs(f.lead))}</span><small>${f.games} lanes</small></li>`).join("")}</ol>`;
    return top + `<h2 class="dl-h2">Your three lanes</h2><div class="lanecards">${per}</div>` +
        (N.foes.length ? `<div class="dl-cols even">${card("Hardest lane opponents", foeList(foes))}${card("Easiest lane opponents", foeList(easy))}</div>` : "");

}


// ------------------------------------------------------------ analysis

export async function analysisTab({ ctx, S, L, A, P, rows, id }) {

    const D = deathsAndSwings(A);
    const T = await itemTiming(ctx, S, rows);
    const lever = D.lever;
    const leverCard = lever
        ? `<section class="pscore lever"><span class="ptag">Your biggest lever</span><p class="kick">${esc(lever.group)}</p><h3>${esc(lever.low ? "Die less" : "More " + lever.label.toLowerCase())}</h3>` +
          `<div class="wlrow"><span class="w">Wins</span><i class="w" style="width:${Math.min(100, lever.pWin ?? 0).toFixed(0)}%"></i><b>${fmt(lever, lever.vWin)}</b></div>` +
          `<div class="wlrow"><span class="l">Losses</span><i class="l" style="width:${Math.min(100, lever.pLoss ?? 0).toFixed(0)}%"></i><b>${fmt(lever, lever.vLoss)}</b></div></section>`
        : scoreCard("Score", A.score);
    const nm = D.nightmare;
    const top = topRow(leverCard, [
        tile("Deaths per game", `<span class="${D.typicalDeaths != null && D.deaths > D.typicalDeaths ? "down" : "up"}">${dec(D.deaths)}</span>`, D.typicalDeaths != null ? `typical ${dec(D.typicalDeaths)} on your heroes` : ""),
        tile("Wins vs losses", `${dec(D.deathsWin)}<small>/ ${dec(D.deathsLoss)}</small>`, "deaths in your wins / losses"),
        tile("Thrown / turned", `<span class="down">${D.thrown}</span><small>/</small> <span class="up">${D.turned}</span>`, `lost with a 10k lead / won from 10k down, of ${D.swingGames}`),
        tile("Souls lost to death", num(D.soulsLost), D.soulsLostShare != null ? `per game · ${pct(D.soulsLostShare, 0)} of your souls` : "per game"),
    ], [
        nm ? callout("bad", "Your nightmare", `${esc(L.H(nm.hero_id).name)}: ${nm.kills} kills on you in ${nm.games} games`, Math.min(100, (nm.kills / Math.max(1, D.deathCount)) * 300), img(L.H(nm.hero_id).icon, "")) : "",
        T ? callout(T.later >= ITEM_LEAN ? "good" : T.later <= 1 - ITEM_LEAN ? "bad" : "hero", "Item timing", `Core items sooner than ${pct(T.later, 0)} of players with the same build`, T.later * 100, T.later >= 0.5 ? "▲" : "▼") : "",
        callout("hero", "Deadliest stretch", deadliest(D), null, "⌚"),
    ]);
    return top + repeatCard(L, S, P, rows, id) + `<div class="dl-cols even">${deathTimes(D)}${killersCard(L, A)}</div>`;

}


const ITEM_LEAN = 0.6; // the callout turns green or red when the core items average sooner (or later) than 60% of the same build


// Across the three most played heroes: on average, what share of players with the same build bought
// each core big item later than the player's usual time ({ later, n }), or null with under 3 items known.
async function itemTiming(ctx, S, rows) {

    const by = {};
    for(const r of rows)
        (by[r.hero_id] ||= []).push(r);
    const heroes = Object.keys(by).map(Number).filter((h) => by[h].length >= 3).sort((a, b) => by[b].length - by[a].length).slice(0, 3);
    const sets = await Promise.all(heroes.map((h) => buildTimes(ctx, S, h, by[h])));
    const later = sets.flatMap((x) => [...x.times.values()].filter((t) => t?.share != null).map((t) => 1 - t.share));
    return later.length >= 3 ? { later: avg(later), n: later.length } : null;

}


// The match analysis run over the newest games with full lobby data: the mistakes that come back.
const REPEAT = {
    "unspent": ["Died with an item's souls unspent", "Stop at a shop before a fight; unspent souls add no power."],
    "lane": ["Behind in lane at 9:00", "Last-hit and deny first; trade only when it costs the enemy a wave."],
    "farm": ["Farmed less than your team", "Push the wave, then clear the nearest camp before the next one arrives."],
    "dead-objective": ["Dead when an objective fell", "Back off before the enemy's push reaches the objective."],
};


function repeatCard(L, S, P, rows, id) {

    const R = recurring(rows, P.lobbies || {}, Number(id), {
        itemCost: (item) => S.assets.items[item]?.cost ?? null,
        itemTime: (hero, item, badge) => itemTimeAt(S.general, hero, item, badge),
        brawlOf: isBrawl,
        distsOf: (brawl) => (brawl ? P.brawl : P.dists),
    });
    const list = R.list.filter((k) => REPEAT[k.key] && k.games >= 2);
    if(R.games < 5 || !list.length)
        return "";
    const rowsHtml = list.slice(0, 5).map((k) => `<li><div class="rt"><b>${esc(REPEAT[k.key][0])}</b>` +
        `<span class="v">${k.games}<small> of ${R.games} games</small></span>` +
        (k.costPerGame >= 50 ? `<span class="c">≈${short(Math.round(k.costPerGame / 50) * 50)}<small> souls a game</small></span>` : "") +
        (k.worst ? `<a class="w" href="${href("match/" + k.worst.match_id, { tab: "mistakes", p: id })}">${img(L.H(k.worst.hero_id).icon, "")}${esc(day(k.worst.start_time))}</a>` : "") + `</div>` +
        `<span class="bar"><i style="width:${(k.share * 100).toFixed(0)}%"></i></span><p>${esc(REPEAT[k.key][1])}</p></li>`).join("");
    return card(`Mistakes that repeat <small>last ${R.games} games</small>`, `<ol class="repeat">${rowsHtml}</ol>`, help("repeat"), "repeat");

}


const deadliest = (D) => {

    const labels = ["0–10 min", "10–20 min", "20–30 min", "30+ min"];
    const i = D.minutes.indexOf(Math.max(...D.minutes));
    return D.deathCount ? `${labels[i]}: ${D.minutes[i]} of ${D.deathCount} deaths` : "No deaths recorded";

};


function deathTimes(D) {

    if(!D.deathCount)
        return "";
    const labels = ["0–10 min", "10–20 min", "20–30 min", "30+ min"];
    const max = Math.max(...D.minutes);
    return card(`When you die <small>${D.deathCount} deaths</small>`,
        `<div class="hbars">${D.minutes.map((n, i) => `<div><span class="l">${labels[i]}</span><span class="bar"><i style="width:${((n / max) * 100).toFixed(0)}%"></i></span><b>${n}</b><small>${pct(n / D.deathCount, 0)}</small></div>`).join("")}</div>`);

}


function killersCard(L, A) {

    const by = {};
    for(const g of A.games)
        for(const d of g.deaths)
            if(d.killer)
                by[d.killer] = (by[d.killer] || 0) + 1;
    const list = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 6);
    if(!list.length)
        return "";
    const max = list[0][1];
    return card("Who kills you", `<div class="hbars">${list.map(([h, n]) => `<div><span class="l">${L.heroIcon(Number(h), "small")} ${esc(L.H(Number(h)).name)}</span><span class="bar"><i class="bad" style="width:${((n / max) * 100).toFixed(0)}%"></i></span><b>${n}</b></div>`).join("")}</div>`);

}


// ------------------------------------------------------------ economy

export async function economyTab({ L, A }) {

    const E = economy(A);
    const typicalSpm = avg(A.games.map((g) => A.typical(g.r.hero_id, "net_worth_per_min")).filter((x) => x != null));
    const soulsP = A.profile.find((M) => M.k === "souls")?.p ?? null;
    const farmer = A.heroes.map((h) => ({ ...h, p: avg(A.games.filter((g) => g.r.hero_id === h.hero_id).map((g) => g.parts.souls?.p).filter((x) => x != null)) }))
        .filter((h) => h.games >= 3 && h.p != null).sort((a, b) => b.p - a.p)[0];
    const top = topRow(scoreCard("Souls score", soulsP, typicalSpm ? `${num(E.perMin)} souls a minute, typical ${num(typicalSpm)} on your heroes` : ""), [
        tile("Souls per game", num(E.perGame), `${num(E.perMin)} per minute`),
        tile("Farm / min", num(E.farmMin), "troopers, jungle and orbs"),
        tile("Lost / min", `<span class="down">${num(E.lostMin)}</span>`, "to deaths"),
        tile("Souls kept", pct(E.kept, 0), `${num(E.lostPerGame)} lost per game`),
    ], [
        soulsP != null ? callout(soulsP >= 50 ? "good" : "bad", soulsP >= 50 ? "Strength" : "Weak spot", `Souls per minute: better than <b>${r0(soulsP)}%</b> of games on your heroes`, soulsP, soulsP >= 50 ? "✓" : "!") : "",
        farmer ? callout("hero", "Best farmer", `${esc(L.H(farmer.hero_id).name)}: souls better than ${r0(farmer.p)}% of games, in ${farmer.games} games`, farmer.p, img(L.H(farmer.hero_id).icon, "")) : "",
        callout("bad", "Lost to deaths", `${num(E.lostPerGame)} souls a game, ${pct(1 - (E.kept ?? 1), 0)} of what you earn`, Math.min(100, (1 - (E.kept ?? 1)) * 500), "☠"),
    ]);
    const max = Math.max(...E.sources.map((s) => s.perGame), 1);
    const colours = { "Lane troopers": "#4fbf7f", Jungle: "#b5d548", "Secured orbs": "#6fd6b5", Kills: "#e0525e", Assists: "#e88f6a", Objectives: "#5b8def", "Crates and urn": "#a46ee8", Denies: "#46b8c9", Other: "#8b8b8b" };
    const flow = `<div class="vault"><div class="srcs">${E.sources.map((s) => `<div class="src" style="--c:${colours[s.k] || "#888"}"><span class="nm">${esc(s.k)}</span>` +
        `<span class="bar"><i style="width:${((s.perGame / max) * 100).toFixed(1)}%"></i></span><b>${num(s.perGame)}</b><small>${pct(s.share, 0)}</small></div>`).join("")}</div>` +
        `<div class="earned"><small>Earned</small><b>${num(E.perGame)}</b><small>souls per game</small><em>${num(E.perMin)} per minute</em><span class="lost">−${num(E.lostPerGame)} to deaths</span></div></div>`;
    return top + card(`Where your souls come from <small>per game, ${A.games.length} games</small>`, flow) + farmByHero(L, A);

}


function farmByHero(L, A) {

    const by = {};
    for(const g of A.games)
        (by[g.r.hero_id] ||= []).push(g);
    const rows = Object.entries(by).map(([h, gs]) => {

        const mins = gs.reduce((n, g) => n + g.r.duration_s / 60, 0) || 1;
        const lane = gs.reduce((n, g) => n + (g.r.max_gold_lane_creep || 0), 0), jungle = gs.reduce((n, g) => n + (g.r.max_gold_neutral_creep || 0), 0);
        const nw = gs.reduce((n, g) => n + g.r.net_worth, 0);
        return { h: Number(h), games: gs.length, spm: nw / mins, typical: A.typical(Number(h), "net_worth_per_min"), jungle: jungle / Math.max(1, lane + jungle), lost: gs.reduce((n, g) => n + (g.r.max_gold_death_loss || 0), 0) / gs.length };

    }).sort((a, b) => b.games - a.games).slice(0, 12);
    const cols = [
        { k: "h", label: "Hero", get: (x) => L.H(x.h).name, fmt: (x) => L.heroLink(x.h) },
        { k: "g", label: "Games", n: 1, get: (x) => x.games, fmt: (x) => x.games },
        { k: "spm", label: "Souls / min <small>vs typical</small>", n: 1, get: (x) => x.spm, fmt: (x) => `<b class="${x.typical ? (x.spm >= x.typical ? "up" : "down") : ""}">${num(x.spm)}</b> <small>${x.typical ? num(x.typical) : ""}</small>` },
        { k: "j", label: "Jungle share", n: 1, get: (x) => x.jungle, fmt: (x) => pct(x.jungle, 0) },
        { k: "l", label: "Lost / game", n: 1, get: (x) => x.lost, fmt: (x) => num(x.lost) },
    ];
    return card("Souls by hero", sortTable({ cols, rows, sort: "g", dir: "desc", rowAttr: (x) => `data-href="${href("hero/" + L.H(x.h).slug)}" class="click"`, cls: "compact" }));

}


// ------------------------------------------------------------ builds tab

// What the player buys on each hero and when, against players of the same hero at each game's
// rank and against the pro build. The picked hero, else the three most played (3+ games).
export async function buildsTab({ ctx, S, L, rows, heroPick }) {

    const by = {};
    for(const r of rows)
        (by[r.hero_id] ||= []).push(r);
    const heroes = heroPick != null
        ? [heroPick].filter((h) => by[h])
        : Object.keys(by).map(Number).filter((h) => by[h].length >= 3).sort((a, b) => by[b].length - by[a].length).slice(0, 3);
    if(!heroes.length)
        return empty("Three or more games on a hero are needed to read a build.");
    // beside the player's own build, the real in-game builds that win on their main (or picked) hero
    const [sets, wins] = await Promise.all([
        Promise.all(heroes.map((h) => buildTimes(ctx, S, h, by[h]))),
        topBuilds(ctx, heroes[0]).catch(() => null),
    ]);
    return buildCard(L, sets[0]) + buildsCard(ctx, heroes[0], wins) + sets.slice(1).map((x) => buildCard(L, x)).join("");

}


// A hero's build from the player's games on it (playerstats heroBuild), with each core big item's
// same-order buy time (matches.js sameOrder): players of the hero at the rank most of these games were
// in, who bought it after the same big items, their average and the share of them who had it by the
// player's median buy. Street brawl buys run on another clock, so brawl games are left out when there
// are three others, and a hero played mostly in brawl gets no baseline. Cached by ctx.live, so the
// Builds and Analysis tabs share the lookups.
async function buildTimes(ctx, S, hero, games) {

    const G = S.general || {};
    const all = G.groups?.all?.heroes?.find((x) => x.hero_id === hero);
    const typical = G.hero_items?.[hero] || [];
    const pro = S.pro?.cohorts?.pro?.builds?.[hero];
    const normal = games.filter((r) => !isBrawl(r));
    const brawl = normal.length < 3;
    const list = brawl ? games : normal;
    const B = heroBuild(list, {
        assets: S.assets,
        // hero_items lists items in 3% of the hero's games and up, so a missing one is under 3%
        share: (id) => (all?.matches && typical.length ? (typical.find((x) => x[0] === id)?.[1] || 0) / all.matches : null),
        proPath: pro?.path || [],
    });
    const O = brawl ? { buys: [], group: null } : buildOrder(B, list, { assets: S.assets, groups: RANK_GROUPS, bigCost: LANE_BIG, max: ORDER_ITEMS });
    const got = O.group && O.buys.length ? await sameOrder(ctx, hero, O.buys, O.group, G, true) : [];
    const times = new Map(O.buys.map((b, i) => [b.id, got[i] ? timing(b.t, got[i].usual, got[i].share) : null]));
    return { hero, B, pro, times };

}


// "1:20 sooner" / "on time" / "2:05 later" against a baseline, coloured (the 4.8k spikes against pros).
function gap(d) {

    if(d == null)
        return "";
    if(Math.abs(d) < BUILD_EVEN_S)
        return `<small class="gap">on time</small>`;
    return `<small class="gap ${d < 0 ? "up" : "down"}">${mmss(Math.abs(d))} ${d < 0 ? "sooner" : "later"}</small>`;

}


// Beside the player's median buy: how many same-build players bought later, coloured only when the
// buy is sooner or later than three quarters of them (analysis.js timing); without that share, the
// gap to their average, when it is big enough to mark.
function buyFig(t) {

    if(!t)
        return "";
    const cls = t.early ? " up" : t.late ? " down" : "";
    if(t.share != null)
        return `<small class="gap${cls}">${Math.round((1 - t.share) * 100)}% bought later</small>`;
    return cls ? `<small class="gap${cls}">${mmss(Math.abs(t.off))} ${t.early ? "sooner" : "later"}</small>` : "";

}


function buildCard(L, { hero, B, pro, times }) {

    const proItem = (id) => pro?.items?.find((i) => i.item_id === id);
    const name = L.H(hero).name;
    const title = `${img(L.H(hero).icon, "")} ${esc(name)} <small>${B.games} games · ${pct(B.wins / B.games, 0)} won</small>`;
    const more = `<a class="more" href="${href("hero/" + L.H(hero).slug)}">Pro build ›</a>`;
    if(!B.items.length)
        return card(title, empty(`No item comes back in a quarter of these ${name} games.`), more, "pbuild");

    // every row on one time scale, so the gaps between items read as the build's rhythm
    const proT = (id) => proItem(id)?.buy_s || null;
    const end = Math.max(...B.items.map((i) => Math.max(i.time, times.get(i.item_id)?.usual || 0, proT(i.item_id) || 0))) + 60;
    const at = (t) => ((Math.min(t, end) / end) * 100).toFixed(2);
    const scale = [];
    for(let t = 600; t < end - 120; t += 600)
        scale.push(`<span${(t / 600) % 2 ? ' class="odd"' : ""} style="left:${at(t)}%">${mmss(t)}</span>`);
    const line = (i, t) => {

        const p = proT(i.item_id);
        const span = t?.usual ? `<i class="ptl-span" style="left:${at(Math.min(i.time, t.usual))}%;width:${(at(Math.max(i.time, t.usual)) - at(Math.min(i.time, t.usual))).toFixed(2)}%"></i><i class="ptl-usual" style="left:${at(t.usual)}%"></i>` : "";
        return `<div class="ptl-track">${span}${p ? `<i class="ptl-pro" style="left:${at(p)}%"></i>` : ""}<i class="ptl-gem" style="left:${at(i.time)}%"></i></div>`;

    };
    const rowsHtml = B.items.map((i, n) => {

        const it = L.I(i.item_id);
        const p = proItem(i.item_id);
        const t = times.get(i.item_id);
        const cls = [`slot-${esc(it.slot)}`, times.has(i.item_id) && "ptl-core", t?.early && "ptl-up", t?.late && "ptl-down"].filter(Boolean).join(" ");
        return `<tr class="${cls}"><td class="no">${n + 1}</td>` +
            `<td class="it"><a href="${href("item/" + it.slug)}">${itemImg(it)}<span>${esc(it.name)}</span></a></td>` +
            `<td class="tl">${line(i, t)}</td>` +
            `<td class="n">${i.games}<small>/${B.games}</small><small class="sub">${i.typicalShare == null ? "" : i.typicalShare > 0 ? `typical ${pct(i.typicalShare, 0)}` : "typical <3%"}</small></td>` +
            `<td class="n"><b>${mmss(i.time)}</b>${buyFig(t)}</td>` +
            `<td class="n">${t?.usual ? mmss(t.usual) : "–"}</td>` +
            `<td class="n">${p ? mmss(p.buy_s) : "–"}</td></tr>`;

    }).join("");
    const key = `<div class="ptl-key"><span><i class="ptl-gem"></i>You</span><span><i class="ptl-usual"></i>Same build</span><span><i class="ptl-pro"></i>Pros</span></div>`;
    const table = key + `<div class="dl-scroll"><table class="dl-tbl pbuild-tbl"><thead><tr><th></th><th>Item</th><th class="tl"><div class="ptl-scale">${scale.join("")}</div></th><th class="n">Games</th><th class="n">You</th><th class="n">Same build ${help("builds")}</th><th class="n">Pros</th></tr></thead><tbody>${rowsHtml}</tbody></table></div>`;

    const SPIKES = [["weapon", "Weapon"], ["vitality", "Vitality"], ["spirit", "Spirit"]];
    const spikes = SPIKES.filter(([k]) => B.spikes[k] != null || pro?.spikes?.[k] != null).map(([k, label]) => {

        const me = B.spikes[k], them = pro?.spikes?.[k];
        return `<div class="slot-${k}"><span>${label} 4.8k</span><b>${me != null ? mmss(me) : "–"}</b>` +
            `<small>${them != null ? `pros ${mmss(them)}` : "no pro time"}</small>${me != null && them != null ? gap(me - them) : ""}</div>`;

    }).join("");
    const missing = B.missing.length
        ? `<h4 class="sub">Most pros buy, you rarely do</h4><div class="chips">${B.missing.map((i) => {

            const it = L.I(i.item_id);
            return `<a class="chip slot-${esc(it.slot)}" href="${href("item/" + it.slug)}">${itemImg(it)}${esc(it.name)}<small>${pct(i.buy_rate, 0)} of pros · ${mmss(i.buy_s)}</small></a>`;

        }).join("")}</div>`
        : "";
    return card(title, (spikes ? `<div class="spikes pspikes">${spikes}</div>` : "") + table + missing, more, "pbuild");

}
