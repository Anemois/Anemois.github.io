// Who and what a hero is up against, as its file reads it: the items everyone buys on them, the
// heroes they beat, lose to and win beside, and how they do by rank, by game length, over four
// weeks, with the patch lines that name them and the pros who play them. No DOM.

import { itemTags } from "../../caveats.js";
import { patchLines } from "../../patches.js";

const GROUPS = [["low", "Initiate to Ritualist"], ["mid", "Emissary to Phantom"], ["high", "Ascendant"], ["eternus", "Eternus"]];
const LENGTHS = ["Under 25 min", "25–35 min", "35–45 min", "45+ min"];
const PAIR_GAMES = 150;   // the matchup lists prefer pairs with this many games, as small samples swing most
const SHOWN = 4;          // heroes in each matchup list


// The items bought on hero `id`, most bought first (thirty at most): share of the hero's games at
// this rank (`me`), win rate against the hero's own all-rank one, usual buy time and the warning tags.
export function heroItems(S, look, id, me) {

    const list = S.general?.hero_items?.[id];
    if(!list?.length)
        return null;
    const games = me?.matches || Math.max(...list.map((x) => x[1]));
    const base = S.general.groups.all.heroes.find((h) => h.hero_id === id)?.win_rate ?? 0.5;
    const rows = list.filter(([iid]) => S.assets.items[iid]).slice(0, 30).map(([iid, n, w, t]) => {

        const name = look.item(iid).name;
        return { id: iid, name, buy: n / games, wr: w / n, t, n, tags: itemTags(name, { avg_buy_s: t }) };

    });
    return { base, rows };

}


// The heroes `id` meets, each with its edge: the win rate over what both heroes' strength at high
// ranks predicts. `vs` best edge first, `syn` (partners) best first; both lean on pairs with 150+ games
// when there are at least eight of them.
export function heroMatchups(S, id) {

    const G = S.general, acc = {}, wr = {};
    for(const k of ["high", "eternus"])
        for(const h of G.groups[k]?.heroes || []) {

            const a = (acc[h.hero_id] ||= [0, 0]);
            a[0] += h.wins;
            a[1] += h.matches;

        }
    for(const [hid, [w, m]] of Object.entries(acc))
        wr[hid] = m ? w / m : 0.5;
    const own = wr[id] ?? 0.5;
    const vs = (G.counters || []).filter((c) => c.hero_id === id && c.enemy_hero_id !== id && S.assets.heroes[c.enemy_hero_id])
        .map((c) => ({ other: c.enemy_hero_id, win_rate: c.win_rate, matches: c.matches, edge: c.win_rate - (own - (wr[c.enemy_hero_id] ?? 0.5) + 0.5) }))
        .sort((a, b) => b.edge - a.edge);
    const syn = (G.synergies || []).filter((s) => s.hero_id1 === id || s.hero_id2 === id)
        .map((s) => ({ other: s.hero_id1 === id ? s.hero_id2 : s.hero_id1, win_rate: s.win_rate, matches: s.matches }))
        .filter((s) => S.assets.heroes[s.other] && s.other !== id)
        .map((s) => ({ ...s, edge: s.win_rate - (own + (wr[s.other] ?? 0.5) - 0.5) }))
        .sort((a, b) => b.edge - a.edge);
    const enough = (list) => {

        const big = list.filter((r) => r.matches >= PAIR_GAMES);
        return big.length >= 8 ? big : list;

    };
    const v = enough(vs), s = enough(syn);
    return { hard: v.slice(-SHOWN).reverse(), easy: v.slice(0, SHOWN), partners: s.slice(0, SHOWN) };

}


// The hero's win rate and games at each rank group, low to high
export const heroRanks = (S, id) => GROUPS.map(([key, label]) => ({ key, label, h: S.general.groups[key]?.heroes.find((x) => x.hero_id === id) }))
    .filter((r) => r.h).map(({ key, label, h }) => ({ key, label, win_rate: h.win_rate, matches: h.matches }));


// By game length: each band's win rate (null under 100 games), and the band they do best in
export function heroLengths(S, id) {

    const d = S.general.lengths?.heroes?.[id];
    if(!d)
        return null;
    const rows = d.map(([w, m], i) => ({ label: LENGTHS[i], wr: m >= 100 ? w / m : null, matches: m }));
    const valid = rows.map((r, i) => [r.wr, i]).filter(([x]) => x != null);
    if(!valid.length)
        return null;
    const best = valid.sort((a, b) => b[0] - a[0])[0][1];
    return { rows, best, verdict: best === 0 ? "Strongest in short games" : best === 3 ? "Scales into long games" : `Strongest at ${LENGTHS[best]}` };

}


// The last four weeks, day by day (days with 50+ games), and this week against last week (200+
// games each). Null with fewer than five days.
export function heroTrend(S, id) {

    const t = S.general.trend, d = t?.heroes?.[id];
    if(!d)
        return null;
    const points = d.map(([w, m], i) => [t.days[i], m >= 50 ? w / m : null]).filter((p) => p[1] != null);
    if(points.length < 5)
        return null;
    const week = (part) => {

        const [w, m] = part.reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]);
        return m >= 200 ? w / m : null;

    };
    const now = d.length >= 14 ? week(d.slice(-7)) : null, before = d.length >= 14 ? week(d.slice(-14, -7)) : null;
    return { points, change: now != null && before != null ? now - before : null };

}


// The pros who played the hero this week (most games first, six at most) and their four latest
// matches on it, with the result for the pro's side
export function heroPros(S, id) {

    const pro = S.pro || {};
    const players = (pro.players || []).filter((p) => p.heroes.some(([h]) => h === id))
        .map((p) => ({ id: p.account_id, name: p.name || `Account ${p.account_id}`, games: p.heroes.find(([h]) => h === id)[1] }))
        .sort((a, b) => b.games - a.games).slice(0, 6);
    const recent = (pro.recent || []).filter((m) => m.teams.flat().some((p) => p.h === id && (p.e6 || p.dl))).slice(0, 4).map((m) => {

        const p = m.teams.flat().find((x) => x.h === id), team = m.teams[0].includes(p) ? 0 : 1;
        return { id: m.id, t: m.t, won: m.win === (team ? "Team1" : "Team0"), k: p.k, d: p.de, a: p.as, name: p.name || "" };

    });
    return players.length || recent.length ? { players, recent } : null;

}


// The lines of the six newest patches that name the hero or one of their abilities (whole words,
// same case), from three patches at most. `patches`: the API's list, in any order.
export function heroChanges(patches, names) {

    const list = [...(Array.isArray(patches) ? patches : [])].sort((a, b) => Date.parse(b.pub_date) - Date.parse(a.pub_date));
    const res = names.filter(Boolean).map((n) => new RegExp(`(^|[^A-Za-z])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^A-Za-z])`));
    const out = [];
    for(const p of list.slice(0, 6)) {

        const lines = patchLines(p.content_encoded).filter((l) => res.some((re) => re.test(l)));
        if(lines.length)
            out.push({ t: Date.parse(p.pub_date) / 1000, title: p.title, lines: lines.slice(0, 12).map((l) => l.replace(/^- /, "")) });
        if(out.length >= 3)
            break;

    }
    return out;

}


// Everything the sheets "Who and what against" and "Rank and time" read, from the snapshot
export function heroAgainst(S, look, F) {

    return { items: heroItems(S, look, F.id, F.me), matchups: heroMatchups(S, F.id), ranks: heroRanks(S, F.id),
        lengths: heroLengths(S, F.id), trend: heroTrend(S, F.id), pros: heroPros(S, F.id) };

}
