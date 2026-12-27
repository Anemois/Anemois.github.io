// The Heroes sheet: every hero in the match history with its record, KDA, souls and damage; the
// hero against the player's own average; its last games; and the hero pool. As today's Heroes tab.

import { esc, pct, num, dec, kda, short, matchLink, heroLink, fig, figs, block } from "./parts.js";


// averages of a set of detailed games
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


export function heroesSheet({ A, hist, H }) {

    // every game in the match history counts here, not only the detailed ones
    const by = {};
    for(const m of hist) {

        const s = (by[m.hero_id] ||= {hero_id: m.hero_id, games: 0, wins: 0, k: 0, d: 0, a: 0, nw: 0, mins: 0, ranked: 0});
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
    if(!list.length)
        return `<p class="nothing">No games on file for these filters.</p>`;
    const detail = {};
    for(const g of A.games)
        (detail[g.r.hero_id] ||= []).push(g);
    const overall = summary(A.games.map((g) => g.r));

    const cards = list.map((s, i) => {

        const ds = detail[s.hero_id] || [];
        const mine = summary(ds.map((g) => g.r));
        const name = esc(H(s.hero_id).name);
        return `<details class="hcard"${i === 0 ? " open" : ""}><summary>` +
            `<span class="who"><b>${name}</b><small>${s.games} games · ${s.wins} W ${s.games - s.wins} L${i === 0 ? ` · <em class="stamp">Main</em>` : ""}${s.ranked ? ` · Ranked ${s.ranked}` : ""}</small></span>` +
            `<span class="n"><b>${pct(s.wins / s.games, 0)}</b><small>won</small></span>` +
            `<span class="n"><b>${dec(s.k / s.games)} / ${dec(s.d / s.games)} / ${dec(s.a / s.games)}</b><small>K / D / A · ${kda(s.k, s.d, s.a)} KDA</small></span>` +
            `<span class="n"><b>${num(s.nw / Math.max(1, s.mins))}</b><small>souls / min</small></span>` +
            `<span class="n"><b>${mine.dmg != null ? short(mine.dmg) : "–"}</b><small>damage</small></span></summary>` +
            (ds.length ? vsYou(name, mine, overall) + lastGames(ds) : `<p class="none">No detailed games on ${name} in the last 100. <a href="${heroLink(H, s.hero_id)}">The hero's page</a></p>`) +
            `</details>`;

    }).join("");
    return pool(list, hist.length || 1, H) + `<div class="hcards">${cards}</div>`;

}


// eight figures for the hero against the player's average over every hero; ▲ better, ▼ worse
function vsYou(name, mine, all) {

    const cell = (label, v, base, f, lower) => {

        const up = v != null && base != null && (lower ? v < base * 0.97 : v > base * 1.03);
        const down = v != null && base != null && (lower ? v > base * 1.03 : v < base * 0.97);
        return fig(label, f(v), `<span class="${down ? "down" : ""}">${up ? "▲" : down ? "▼" : "≈"} avg ${f(base)}</span>`);

    };
    return `<h4>${name} vs your average</h4>` + figs([
        cell("Win rate", mine.wr, all.wr, (x) => pct(x, 0)), cell("KDA", mine.kda, all.kda, (x) => dec(x, 2)),
        cell("Souls / min", mine.spm, all.spm, num), cell("Deaths / game", mine.deaths, all.deaths, dec, true),
        cell("Damage / game", mine.dmg, all.dmg, num), cell("Accuracy", mine.acc, all.acc, (x) => pct(x, 0)),
        cell("Headshots", mine.hs, all.hs, (x) => pct(x, 0)), cell("Last hits", mine.lh, all.lh, num),
    ], "four");

}


// the hero's last ten detailed games as bars of their score, K D A under each
function lastGames(ds) {

    const list = ds.slice(0, 10);
    const w = list.filter((g) => g.r.won).length;
    return `<h4>${list.length > 1 ? `Last ${list.length} games` : "Last game"} <small>${w} W · ${list.length - w} L</small></h4><div class="last">` +
        list.map((g) => `<a href="${matchLink(g.r)}" class="${g.r.won ? "w" : "l"}" style="--h:${(Math.max(18, g.score ?? 40) * 0.75).toFixed(0)}%" aria-label="${g.r.won ? "Win" : "Loss"}, ${g.r.kills} kills, ${g.r.deaths} deaths, ${g.r.assists} assists"><i></i><span>${g.r.kills} ${g.r.deaths} ${g.r.assists}</span></a>`).join("") + `</div>`;

}


// how the games spread over heroes
function pool(list, total, H) {

    const top5 = list.slice(0, 5);
    const core = list.slice(0, 3).reduce((n, s) => n + s.games, 0) / total;
    const strong = list.filter((s) => s.games >= 5 && s.wins / s.games >= 0.6);
    const shades = ["#1c1b18", "#4a4842", "#77746c", "#a29e94", "#c8c4ba"];
    return block(`Hero pool <small>${total} games</small>`,
        `<div class="poolbar" aria-hidden="true">${top5.map((s, i) => `<i style="width:${((s.games / total) * 100).toFixed(1)}%;background:${shades[i]}"></i>`).join("")}</div>` +
        `<ol class="poolkey">${top5.map((s, i) => `<li><i style="background:${shades[i]}"></i>${esc(H(s.hero_id).name)} <b>${pct(s.games / total, 0)}</b></li>`).join("")}</ol>` +
        figs([fig("Favourite hero", pct(list[0].games / total, 0), esc(H(list[0].hero_id).name)), fig("Core pool", pct(core, 0), "three most played together"),
            fig("Variety", list.length, "different heroes played"), fig("Strong picks", strong.length, `60%+ wins in 5+ games${strong.length ? ": " + strong.slice(0, 8).map((s) => esc(H(s.hero_id).name)).join(", ") : ""}`)], "four"));

}
