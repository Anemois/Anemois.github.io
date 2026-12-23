// Match lists (#/matches) and one match's page (#/match/<id>).
import { literal, RANK_GROUPS, itemTimeAt, orderTimesKept, rivalsOf, ORDER_DAYS } from "./core.js";
import { BALANCE_PATCH } from "./guides.js";
import { analyseMatch, econOf, lanesOf, matchBadge, timing, LANE_BIG, REJUV_FOR, awardsOf, mvpOf, ACCOLADE_BIG, pathsOf, respawnAt } from "./analysis.js";
import { matchBoard } from "./board.js";
import { distsByHero, isBrawl, matchScores, METRICS, verdict } from "./playerstats.js";
import { decidedCard, fightsCard, mistakesCard, timeCard, killedCard, mapCard, econCards, lanesCard } from "./matchreport.js";
import { esc, pct, num, short, mmss, ago, when, href, img, rankImg, rankName, TEAMS, LANES, tabs, folder, card, empty, stat, help } from "./ui.js";


// Each team's share of the match's souls as one split bar across the header, its ends cut, with a
// needle at the even split so the gap reads against it.
function shareBar(a, b) {

    if(!(a + b > 0))
        return "";
    const pa = (100 * a) / (a + b);
    const pct = (x) => `${Math.round(x)}%`;
    return `<div class="mh-share" role="img" aria-label="Share of souls: ${esc(TEAMS[0])} ${pct(pa)}, ${esc(TEAMS[1])} ${pct(100 - pa)}">` +
        `<small class="mh-a">${pct(pa)}</small><div class="mh-bar"><i style="flex:${pa.toFixed(2)}"></i><i style="flex:${(100 - pa).toFixed(2)}"></i></div><small class="mh-b">${pct(100 - pa)}</small></div>`;

}


const FEEDS = [{ k: "pro", label: "Pro matches" }, { k: "top", label: "Eternus lobbies, live" }];
const teamOf = (t) => (t === 1 || t === "Team1" || t === "k_ECitadelLobbyTeam_Team1" ? 1 : 0);
// the team that picked up a Mid Boss's Rejuvenator (it can differ from the one that killed it)
const claimer = (o) => teamOf(o.team_claimed ?? o.team_killed);


// One match in a list: both teams' heroes, their souls, and when. The whole row opens the match.
// m: {id, t, d, avg, win ("Team0"/"Team1" or 0/1), teams: [[{h, k, de, as, nw, name, e6, dl}], [...]]}
export function matchRow(ctx, m, mark = () => false) {

    const { L } = ctx;
    const won = teamOf(m.win);
    // older snapshots have no souls in the feed: show kills then
    const hasSouls = m.teams.flat().some((p) => p.nw);
    const souls = m.teams.map((t) => t.reduce((n, p) => n + (hasSouls ? p.nw || 0 : p.k || 0), 0));
    const side = (t, i) => `<span class="side t${i}${won === i ? " won" : ""}">${t.map((p) => `<span class="hi${p.e6 || p.dl ? " pro" : ""}${mark(p) ? " me" : ""}" title="${esc(L.H(p.h).name + (p.name ? " · " + p.name : "") + ` · ${p.k}/${p.de}/${p.as}`)}">${img(L.H(p.h).icon, L.H(p.h).name)}</span>`).join("")}</span>`;
    const pros = m.teams.flat().filter((p) => p.name).map((p) => p.name);
    return `<a class="mrow" href="${href("match/" + m.id)}">` +
        `<span class="rk">${rankImg(m.avg)}<small>${esc(m.avg ? rankName(m.avg) : "")}</small></span>` +
        side(m.teams[0], 0) +
        `<span class="score" title="${hasSouls ? "Team souls" : "Team kills"}"><b class="t0${won === 0 ? " won" : ""}">${short(souls[0])}</b><i>${hasSouls ? "vs" : "kills"}</i><b class="t1${won === 1 ? " won" : ""}">${short(souls[1])}</b></span>` +
        side(m.teams[1], 1) +
        `<span class="when"><b>${mmss(m.d)}</b><small>${esc(ago(m.t))}</small>${pros.length ? `<small class="pros">${esc(pros.slice(0, 2).join(", "))}</small>` : ""}</span>` +
        `</a>`;

}


export async function matchesView(ctx, q) {

    const { S, L } = ctx;
    const feed = q.feed === "top" ? "top" : "pro";
    const hero = L.heroBySlug(q.hero || "");
    const link = (extra) => href("matches", { feed: feed === "pro" ? null : feed, hero: q.hero, ...extra });
    let list = [];
    let note = "";
    if(feed === "pro") {

        list = S.pro.recent;

    }
    else {

        list = await ctx.live("top-feed", () => topFeed(ctx.api)).catch((e) => {

            note = `Could not reach deadlock-api.com (${e.message}).`;
            return [];

        });

    }
    if(hero != null)
        list = list.filter((m) => m.teams.flat().some((p) => p.h === hero));

    const heroIds = Object.keys(S.assets.heroes).map(Number).filter((id) => L.H(id).active).sort((a, b) => L.H(a).name.localeCompare(L.H(b).name));
    const picker = `<select class="dl-select" data-nav aria-label="Filter by hero"><option value="${link({ hero: null })}">Any hero</option>${heroIds.map((id) => `<option value="${link({ hero: L.H(id).slug })}"${id === hero ? " selected" : ""}>${esc(L.H(id).name)}</option>`).join("")}</select>`;
    return `<header class="dl-hero"><p class="kicker">Deadlock · ${list.length} matches</p><h1>Matches</h1></header>` +
        `<div class="dl-bar">${tabs(FEEDS, feed, (k) => link({ feed: k === "pro" ? null : k }))}${picker}</div>` +
        (list.length ? `<div class="feed">${list.map((m) => matchRow(ctx, m, (p) => p.h === hero)).join("")}</div>` : empty(note || "No matches to show."));

}


// The newest ranked matches with an Eternus player: newest player rows first, then the matches.
async function topFeed(api) {

    const since = Math.floor(Date.now() / 1000) - 6 * 3600;
    const where = { start_time: { gte: since }, match_mode: { eq: "Ranked" }, game_mode: { eq: "Normal" }, player_rank_initial_display_rank: { gte: 111 } };
    const d = await api.gql(`{ match_players(where: ${literal(where)}, order_by: MATCH_ID, order_direction: DESC, limit: 400) { match_id } }`);
    const ids = [...new Set((d.match_players || []).map((r) => r.match_id))].slice(0, 30);
    if(!ids.length)
        return [];
    const m = await api.gql(`{
        matches(where: {match_id: {in: ${literal(ids)}}}, limit: ${ids.length}) {
            match_id start_time duration_s average_badge winning_team
            players { account_id team hero_id kills deaths assists net_worth }
        }
    }`);
    return (m.matches || []).sort((a, b) => b.match_id - a.match_id).map((x) => ({
        id: x.match_id, t: x.start_time, d: x.duration_s, avg: x.average_badge, win: x.winning_team,
        teams: [0, 1].map((i) => (x.players || []).filter((p) => teamOf(p.team) === i).map((p) => ({ h: p.hero_id, a: p.account_id, k: p.kills, de: p.deaths, as: p.assists, nw: p.net_worth }))),
    }));

}


// ------------------------------------------------------------ one match

// The last stats sample at or before t (or the final one).
function at(stats, t = Infinity) {

    let best = null;
    for(const s of stats || [])
        if(s.time_stamp_s <= t && (!best || s.time_stamp_s > best.time_stamp_s))
            best = s;
    return best;

}


export async function matchView(ctx, idText, q = {}) {

    const { S, L } = ctx;
    const id = Number(idText);
    if(!id)
        return `<h1>That is not a match id</h1>`;
    let meta;
    try {

        meta = await ctx.live(`match-${id}`, () => ctx.api.get(`/v1/matches/${id}/metadata`));

    }
    catch(e) {

        return `<header class="dl-hero"><p class="kicker">Match ${id}</p><h1>Match details are not available</h1>` +
            `<p class="lede">${/404/.test(e.message) ? "deadlock-api.com does not have this match yet. Very new matches take a few minutes; some are never recorded." : esc("Could not load it: " + e.message)}</p></header>`;

    }
    const mi = meta.match_info || meta;
    const pro = Object.fromEntries((S.pro.recent || []).flatMap((m) => m.teams.flat()).map((p) => [p.a, p]));
    const players = (mi.players || []).map((p) => {

        const last = at(p.stats) || {};
        const held = (p.items || []).filter((x) => S.assets.items[x.item_id]).sort((a, b) => (a.game_time_s || 0) - (b.game_time_s || 0));
        return {
            ...p, team: teamOf(p.team), last, items: held,
            final: held.filter((x) => !x.sold_time_s),
            dmg: last.player_damage || 0, obj: last.boss_damage || 0, heal: last.player_healing || 0,
            lh: p.last_hits ?? last.creep_kills ?? 0, dn: p.denies ?? last.denies ?? 0,
            badge: p.player_rank_data?.initial_display_rank || 0,
        };

    });
    if(!players.length)
        return `<h1>Match ${id}</h1>` + empty("The match has no player data.");

    // names: pros from the snapshot, everyone else from Steam
    const ids = players.map((p) => p.account_id).filter(Boolean);
    const steam = await ctx.live(`names-${id}`, () => ctx.api.get("/v1/players/steam", { account_ids: ids })).catch(() => []);
    const names = Object.fromEntries((steam || []).map((p) => [p.account_id, p.personaname]));
    for(const p of players)
        p.name = pro[p.account_id]?.name || names[p.account_id] || null;

    const won = teamOf(mi.winning_team);
    const dur = mi.duration_s || Math.max(...players.map((p) => p.last.time_stamp_s || 0));
    const teams = [0, 1].map((t) => players.filter((p) => p.team === t).sort((a, b) => (a.player_slot || 0) - (b.player_slot || 0)));
    const total = (t, k) => teams[t].reduce((n, p) => n + (k === "nw" ? p.net_worth || 0 : p[k] || 0), 0);
    const avg = matchBadge(mi);

    const head =
        `<header class="dl-matchhead" data-case="${esc(won != null && TEAMS[won] ? `${TEAMS[won]} won ${total(won, "kills")} to ${total(1 - won, "kills")}, ${mmss(dur)}` : `Match ${id}, ${mmss(dur)}`)}"><p class="kicker">Match ${id}${mi.start_time ? " · " + esc(when(mi.start_time)) : ""}${mi.match_mode === 4 || mi.match_mode === "Ranked" ? " · ranked" : ""}</p>` +
        `<div class="board">` +
        `<div class="t0${won === 0 ? " won" : ""}"><span>${TEAMS[0]}</span><b>${total(0, "kills")}</b><small>${short(total(0, "nw"))} souls</small>${won === 0 ? "<em>Victory</em>" : ""}</div>` +
        `<div class="mid"><b>${mmss(dur)}</b>${avg ? `${rankImg(avg)}<small>${esc(rankName(avg))} average</small>` : ""}</div>` +
        `<div class="t1${won === 1 ? " won" : ""}"><span>${TEAMS[1]}</span><b>${total(1, "kills")}</b><small>${short(total(1, "nw"))} souls</small>${won === 1 ? "<em>Victory</em>" : ""}</div>` +
        shareBar(total(0, "nw"), total(1, "nw")) +
        `</div></header>`;

    // typical players of each hero at this match's rank, for the farm check (street brawl: all ranks)
    const brawl = isBrawl(mi);
    const group = RANK_GROUPS.find((g) => g.key !== "all" && avg >= g.min && avg <= g.max);
    const metrics = await ctx.live(`metrics-${brawl ? "brawl" : group?.key || "all"}`, () => ctx.api.get("/v1/analytics/player-stats/metrics", brawl
        ? { bucket: "hero", game_mode: "street_brawl", match_mode: "ranked,unranked" }
        : { bucket: "hero", game_mode: "normal", match_mode: "ranked,unranked", min_average_badge: group?.min, max_average_badge: group?.max })).catch(() => []);
    const dists = Array.isArray(metrics) && metrics.length ? distsByHero(metrics) : null;
    const A = analyseMatch(mi, {
        brawl, badge: avg || null,
        itemCost: (item) => S.assets.items[item]?.cost ?? null,
        itemTime: (hero, item, badge) => itemTimeAt(S.general, hero, item, badge),
        dists,
    });
    // each player's game score against typical players of the hero at this rank, and lobby place
    const scores = matchScores(mi.players || [], dists, dur);
    for(const p of players)
        p.sc = scores[p.player_slot] || null;
    const nameOf = (P) => players.find((p) => p.player_slot === P.slot && p.hero_id === P.hero_id)?.name;
    const focus = Number(q.p) || null;

    // the page in tabs, each drawn only when opened; a tab with nothing to show is left out
    const link = (k, extra = {}) => href("match/" + id, { tab: k === "overview" ? null : k, p: q.p, ...extra });
    // the souls tab: souls over the game, souls a minute by stretch, the chosen player's buy times
    // Buy times there are held only against players who bought in the same order (sameOrder below,
    // fetched for the tab that shows them), never against the API's mixed average.
    const E = econOf(mi, {
        itemCost: (item) => S.assets.items[item]?.cost ?? null,
        gone: Object.fromEntries((A?.left || []).map((x) => [x.slot, x.t])),
    });
    // the lanes at 9:00 (street brawl has none)
    const lanes = brawl ? [] : lanesOf(mi, {
        itemCost: (item) => S.assets.items[item]?.cost ?? null,
    });
    const economy = () => econCards(E, L, nameOf, focus, (P) => (P.account_id ? link("souls", { p: P.account_id }) : null));
    // a finding in the review opens the Board tab a few seconds before it, with the heroes it is about
    // marked and a line back to where it came from (CASES); null when the match has no paths
    const toBoard = A?.paths ? (t, c, slots = []) => link("board", { t: Math.max(0, Math.round(t)), c, m: slots.length ? [...new Set(slots)].join(".") : null }) : null;
    const deaths = A ? killedCard(A, L, nameOf, toBoard) + mapCard(A, L, nameOf, focus, q.dm, (k) => link("deaths", { dm: k === "all" ? null : k }), toBoard) : "";
    const list = [
        { k: "overview", label: "Overview" },
        A && { k: "mistakes", label: "Mistakes", n: A.players.reduce((n, P) => n + P.mistakes.length, 0) },
        A?.fights?.some((f) => f.list.length >= 2) && { k: "fights", label: "Fights", n: A.fights.filter((f) => f.list.length >= 2).length },
        A?.time && { k: "time", label: "Time" },
        E && { k: "souls", label: "Souls" },
        deaths && { k: "deaths", label: "Deaths", n: players.reduce((n, p) => n + (p.deaths || 0), 0) },
        A?.paths && { k: "board", label: "Board" },
    ].filter(Boolean);
    const tab = list.some((t) => t.k === q.tab) ? q.tab : "overview";
    const order = (hero, buys, shares) => (group && !brawl ? sameOrder(ctx, hero, buys, group, S.general, shares) : Promise.resolve([]));
    if(tab === "souls" && E && focus) {

        const P = E.players.find((x) => Number(x.account_id) === focus);
        const big = P ? P.items.filter((x) => (x.cost || 0) >= LANE_BIG) : [];
        const o = await order(P?.hero_id, big, true);
        big.forEach((x, i) => Object.assign(x, timing(x.t, o[i]?.usual, o[i]?.share)));

    }
    if(tab === "overview")
        await Promise.all(lanes.flatMap((x) => x.heroes).filter((H) => H.big).map(async (H) => {

            const [o] = await order(H.hero_id, [H.big]);
            Object.assign(H.big, timing(H.big.t, o?.usual));

        }));
    const nav = list.length > 1 ? tabs(list, tab, (k) => link(k), "ptabs mtabs") : "";
    const body = {
        overview: () => (A ? decidedCard(A, toBoard) : "") +
            card("Souls lead", soulsGraph(teams, mi, dur, A, toBoard)) +
            scoreboard(ctx, teams, won, brawl ? "street brawl players" : group ? `${group.label || "same-rank"} players` : "players of all ranks", focus) +
            lanesCard(lanes, L, nameOf, focus) + objectivesCard(mi, A),
        mistakes: () => mistakesCard(A, L, nameOf, focus, toBoard),
        fights: () => fightsCard(A, L, toBoard, focus),
        time: () => timeCard(A, L, nameOf, q.tu, (k) => link("time", { tu: k === "all" ? null : k })),
        souls: economy,
        deaths: () => deaths,
        board: () => boardTab(ctx, mi, players, dur, id, q, link),
    }[tab];
    return head + folder(nav, body());

}


// The findings that link to the board (c= in the address): the line's name and the tab it came from.
const CASES = {
    turn: ["Turning point", "overview"],
    fight: ["Fight lost a hero short", "overview"],
    boss: ["Mid Boss", "overview"],
    rejuv: ["Rejuvenator", "overview"],
    idle: ["Lead not used", "overview"],
    death: ["Death near a fallen objective", "mistakes"],
    unspent: ["Souls unspent", "mistakes"],
    died: ["A death on the map", "deaths"],
    killer: ["First kill by the hero who did the most", "deaths"],
    fights: ["A fight in the list", "fights"],
};


// The Board tab: the strategy board with a timeline of every player's position (board.js).
// Opened from a finding, it marks the heroes in q.m and names the finding with a way back.
function boardTab(ctx, mi, players, dur, id, q, link) {

    const people = players.map((p) => ({
        player_slot: p.player_slot, team: p.team, hero_id: p.hero_id, name: p.name,
        deaths: (p.death_details || []).filter((d) => d.game_time_s != null).map((d) => ({ t: d.game_time_s, dur: d.death_duration_s || respawnAt(d.game_time_s) })),
    }));
    const order = [0, 1].flatMap((t) => people.filter((p) => p.team === t).sort((a, b) => a.player_slot - b.player_slot));
    const objectives = (mi.objectives || []).map((o) => ({ ...o, team: teamOf(o.team) }));
    const bosses = (mi.mid_boss || []).map((b) => ({ destroyed_time_s: b.destroyed_time_s, team: teamOf(b.team_killed ?? b.team_claimed) }));
    const mark = !q.m ? [] : String(q.m).split(".").map(Number).filter((n) => Number.isInteger(n) && order.some((p) => p.player_slot === n));
    const c = CASES[q.c];
    const note = c ? { label: c[0], back: link(c[1]) } : null;
    return matchBoard(ctx, { players: order, at: pathsOf(mi.match_paths, order), dur, objectives, bosses, matchId: id, start: q.t, mark, note });

}


// Each big item's usual time (in buy order) among players of the hero at the match's rank who bought
// it after the same big items and before the hero's other usual ones (core.js orderTimesKept: a big
// item too few of them buy is left out of the order), since the balance patch and at most ORDER_DAYS
// back. A lookup that fails or finds too few games gives none.
export function sameOrder(ctx, hero, buys, group, general, shares = false) {

    if(!hero || !buys.length)
        return Promise.resolve([]);
    const since = Math.max(Math.floor(Date.now() / 1000) - ORDER_DAYS * 86400, Math.floor(Date.parse(BALANCE_PATCH) / 1000) || 0);
    const key = `order-${group.key}-${hero}-${buys.map((x) => x.id + (shares ? "@" + Math.round(x.t) : "")).join(".")}`;
    return ctx.live(key, () => orderTimesKept(ctx.api, { hero, buys, rivals: rivalsOf(general, hero, group), group, since, limit: 3, shares })).catch(() => []);

}


// Team souls difference over time, with destroyed objectives and mid boss kills as ticks, won
// fights as dots and the turning point as a band.
function soulsGraph(teams, mi, dur, A, toBoard = null) {

    const turn = A?.turn;
    const times = [...new Set(teams.flat().flatMap((p) => (p.stats || []).map((s) => s.time_stamp_s)))].sort((a, b) => a - b);
    if(times.length < 3)
        return empty("No timeline in this match's data.");
    const lead = times.map((t) => [t, teams[0].reduce((n, p) => n + (at(p.stats, t)?.net_worth || 0), 0) - teams[1].reduce((n, p) => n + (at(p.stats, t)?.net_worth || 0), 0)]);
    // The lines, bands and ticks are an SVG stretched to the box; everything with a size of its own
    // (labels, fight dots, the peak) is HTML placed in percent on top, so it stays readable on a phone.
    const W = 1000, Hh = 150, end = dur || times[times.length - 1];
    const top = Math.max(2000, ...lead.map((x) => Math.abs(x[1])));
    const X = (t) => (t / end) * W;
    const Y = (v) => Hh / 2 - (v / top) * (Hh / 2 - 8);
    const px = (t) => ((t / end) * 100).toFixed(2), py = (v) => ((Y(v) / Hh) * 100).toFixed(2);
    const path = lead.map(([t, v], i) => `${i ? "L" : "M"}${X(t).toFixed(1)},${Y(v).toFixed(1)}`).join("");
    const area = `M${X(lead[0][0]).toFixed(1)},${Y(0)}${path.replace(/^M/, "L")}L${X(lead[lead.length - 1][0]).toFixed(1)},${Y(0)}Z`;
    const ticks = [
        ...(mi.objectives || []).filter((o) => o.destroyed_time_s).map((o) => ({ t: o.destroyed_time_s, by: 1 - teamOf(o.team), k: "obj" })),
        ...(mi.mid_boss || []).filter((o) => o.destroyed_time_s).map((o) => ({ t: o.destroyed_time_s, by: claimer(o), k: "boss" })),
    ];
    // the Rejuvenator each Mid Boss gave: from the crystals landing to the end of its 3 minutes, on
    // the claiming team's tick row
    const rejuv = ticks.filter((k) => k.k === "boss").map((k) => {

        const from = k.t + 7, to = Math.min(k.t + 7 + REJUV_FOR, dur || Infinity);
        return to > from ? `<rect class="rejuv r${k.by}" x="${X(from).toFixed(1)}" y="${k.by ? Hh - 10 : 0}" width="${(X(to) - X(from)).toFixed(1)}" height="10"><title>Rejuvenator, ${TEAMS[k.by]}, ${mmss(from)} to ${mmss(to)}</title></rect>` : "";

    }).join("");
    const grid = [], xl = [], yl = [];
    const every = end > 2700 ? 600 : 300;
    for(let t = every; t < end - 60; t += every) {

        grid.push(`<line class="grid" x1="${X(t).toFixed(1)}" x2="${X(t).toFixed(1)}" y1="0" y2="${Hh}"/>`);
        xl.push(`<span class="sg-x" style="left:${px(t)}%">${mmss(t)}</span>`);

    }
    // one gridline each side at a round lead, labelled with the team it favours
    const step = [1000, 2000, 5000, 10000, 20000, 25000, 50000].filter((s) => s <= top * 0.85).pop() || 1000;
    for(const sgn of [1, -1]) {

        grid.push(`<line class="grid" x1="0" x2="${W}" y1="${Y(sgn * step).toFixed(1)}" y2="${Y(sgn * step).toFixed(1)}"/>`);
        yl.push(`<span class="sg-y sg-t${sgn > 0 ? 0 : 1}" style="top:${py(sgn * step)}%">+${short(step)}</span>`);

    }
    const best = lead.reduce((a, b) => (Math.abs(b[1]) > Math.abs(a[1]) ? b : a));
    const bt = best[1] > 0 ? 0 : 1;
    // the peak's label sits level with its dot, to its left (right of it near the start), clear of the time axis
    const peak = `<i class="sg-peak sg-t${bt}" style="left:${px(best[0])}%;top:${py(best[1])}%"></i>` +
        `<span class="sg-peakl sg-t${bt}${X(best[0]) < W * 0.2 ? " right" : ""}" style="left:${px(best[0])}%;top:${py(best[1])}%">+${short(Math.abs(best[1]))} · ${mmss(best[0])}</span>`;
    // won fights on the zero line, sized by the heroes that fell; a ring when an objective followed
    const fights = (A?.fights || []).filter((f) => f.winner != null).map((f) => {

        const d = (5 + Math.min(4, f.list.length) * 1.8 + 2).toFixed(1);
        const title = `Fight at ${mmss(f.start)}: ${TEAMS[f.winner]} won ${f.lost[1 - f.winner]} for ${f.lost[f.winner]}${f.size ? `, ${f.size[f.winner]} heroes against ${f.size[1 - f.winner]}` : ""}${f.took.length ? ", then took " + f.took.map((o) => o.name).join(", ") : ""}`;
        // with paths, each dot opens the board just before its fight, everyone who died or killed in it marked
        const attr = `class="sg-fight sg-t${f.winner}${f.took.length ? " took" : ""}" style="left:${px((f.start + f.end) / 2)}%;top:${py(0)}%;width:${d}px;height:${d}px" title="${esc(title)}"`;
        return toBoard ? `<a ${attr} href="${esc(toBoard(f.start - 5, "fights", f.list.flatMap((x) => [x.slot, x.killer]).filter((x) => x != null)))}" aria-label="${esc(title)}, on the board"></a>` : `<i ${attr}></i>`;

    }).join("");
    return `<div class="sg-graph"><svg class="souls" viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none" role="img" aria-label="Souls lead over the game">` +
        `<defs><clipPath id="above"><rect x="0" y="0" width="${W}" height="${Y(0)}"/></clipPath><clipPath id="below"><rect x="0" y="${Y(0)}" width="${W}" height="${Hh}"/></clipPath></defs>` +
        grid.join("") +
        (turn ? `<rect class="turn" x="${X(turn.from).toFixed(1)}" y="0" width="${Math.max(2, X(turn.to) - X(turn.from)).toFixed(1)}" height="${Hh}"><title>Turning point, ${mmss(turn.from)} to ${mmss(turn.to)}</title></rect>` : "") +
        rejuv + `<path d="${area}" class="a0" clip-path="url(#above)"/><path d="${area}" class="a1" clip-path="url(#below)"/>` +
        `<line class="zero" x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}"/><path d="${path}" class="ln"/>` +
        ticks.map((k) => `<line class="tick b${k.by} ${k.k}" x1="${X(k.t).toFixed(1)}" x2="${X(k.t).toFixed(1)}" y1="${k.by ? Hh - 10 : 0}" y2="${k.by ? Hh : 10}"><title>${k.k === "boss" ? "Mid boss" : "Objective"} taken by ${TEAMS[k.by]} at ${mmss(k.t)}</title></line>`).join("") +
        `</svg><span class="sg-side sg-t0">${TEAMS[0]}</span><span class="sg-side sg-t1">${TEAMS[1]}</span>` +
        yl.join("") + xl.join("") + fights + peak + `</div>`;

}


// Both teams' players, sortable by eye: the best value in each column gets a star. The player the
// page was opened for (?p=) is marked and their row starts open.
function scoreboard(ctx, teams, won, against, focus = null) {

    const { L } = ctx;
    const all = teams.flat();
    const scored = all.some((p) => p.sc?.score != null);
    const best = {};
    for(const k of ["net_worth", "kills", "assists", "dmg", "obj", "heal", "lh"])
        best[k] = Math.max(...all.map((p) => p[k] || 0));
    const minDeaths = Math.min(...all.map((p) => p.deaths || 0));
    // kill share: the team's kills the player landed or assisted, against the teammates' median
    // (among regular pro players, a higher share at the same hero and result goes with winning more)
    const median = (xs) => {

        const s = xs.slice().sort((x, y) => x - y);
        return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null;

    };
    for(const team of teams) {

        const kills = team.reduce((n, p) => n + (p.kills || 0), 0);
        for(const p of team)
            p.kp = kills >= 5 ? { share: Math.min(1, ((p.kills || 0) + (p.assists || 0)) / kills), kills, mates: median(team.filter((q) => q !== p).map((q) => Math.min(1, ((q.kills || 0) + (q.assists || 0)) / kills))) } : null;

    }
    // data-l names the column for the phone layout, where the header row is hidden
    const v = (p, k, text, l) => `<td class="n${p[k] && p[k] === best[k] ? " best" : ""}" data-l="${l}">${text}</td>`;
    const rows = (t) => teams[t].map((p, i) => {

        const key = `p${t}${i}`;
        const lane = LANES[p.assigned_lane];
        const items = p.final.map((x) => L.itemIcon(x.item_id, mmss(x.game_time_s))).join("");
        const mine = focus && p.account_id === focus;
        return `<tr class="prow${mine ? " open me" : ""}" data-toggle="${key}" tabindex="0">` +
            `<td class="who"><div class="box">${L.heroIcon(p.hero_id)}<span class="lvl">${p.level || ""}</span><span class="nm"><span class="nmline">${p.account_id ? `<a href="${href("player/" + p.account_id)}">${esc(p.name || "Account " + p.account_id)}</a>` : "Bot"}${medal(p)}</span><small>${esc(L.H(p.hero_id).name)}${lane ? ` · <i class="lane l${p.assigned_lane}">${lane}</i>` : ""}${p.badge ? " · " + esc(rankName(p.badge)) : ""}${p.abandon_match_time_s ? ` · <b class="down">left at ${mmss(p.abandon_match_time_s)}</b>` : ""}</small></span></div></td>` +
            (scored ? scoreCell(p) : "") +
            v(p, "net_worth", short(p.net_worth), "Souls") +
            `<td class="n kda" data-l="K / D / A"><span class="${p.kills && p.kills === best.kills ? "best" : ""}">${p.kills || 0}</span> / <span class="${p.deaths === minDeaths ? "best" : ""}">${p.deaths || 0}</span> / <span class="${p.assists && p.assists === best.assists ? "best" : ""}">${p.assists || 0}</span></td>` +
            v(p, "dmg", short(p.dmg), "Hero dmg") + v(p, "obj", short(p.obj), "Obj dmg") + v(p, "heal", short(p.heal), "Healing") + v(p, "lh", `${p.lh} / ${p.dn}`, "LH / DN") +
            `<td class="its" data-l="Items">${items}</td></tr>` +
            `<tr class="pdetail" data-for="${key}"${mine ? "" : " hidden"}><td colspan="${scored ? 9 : 8}">${playerDetail(ctx, p, against)}</td></tr>`;

    }).join("");
    const table = (t) => `<div class="team t${t}${won === t ? " won" : ""}"><h3>${TEAMS[t]}${won === t ? " <em>Victory</em>" : ""}</h3>` +
        `<div class="dl-scroll"><table class="dl-tbl score"><thead><tr><th>Player${all.some(mvpOf) ? help("mvp") : ""}</th>${scored ? `<th class="n">Score${help("mscore")}</th>` : ""}<th class="n">Souls</th><th class="n">K / D / A</th><th class="n">Hero dmg</th><th class="n">Obj dmg</th><th class="n">Healing</th><th class="n">LH / DN</th><th>Items</th></tr></thead><tbody>${rows(t)}</tbody></table></div></div>`;
    return `<section class="dl-card scoreboard"><header><h3>Scoreboard</h3></header>${table(0)}${table(1)}</section>`;

}


// Valve's own MVP pick (1 to 3 across the lobby) as a small brass medal by the name.
function medal(p) {

    const r = mvpOf(p);
    return r ? `<b class="mvp m${r}" title="${r === 1 ? "Valve's MVP" : `Valve's MVP pick ${r}`}">${r === 1 ? "MVP" : ordinal(r)}</b>` : "";

}


// A player's game score (0 to 100, 50 = the typical player of the hero at this rank) and their
// place in the lobby by it.
function scoreCell(p) {

    const s = p.sc?.score;
    if(s == null)
        return `<td class="n msc" data-l="Score">–</td>`;
    const pl = p.sc.place;
    return `<td class="n msc" data-l="Score"><b class="${grade(s)}" title="${esc(verdict(s))}">${Math.round(s)}</b><small${pl === 1 ? ` class="first"` : ""}>${pl === 1 ? "★ 1st" : ordinal(pl)}</small></td>`;

}


const grade = (p) => (p == null ? "" : p >= 55 ? "up" : p <= 45 ? "down" : "");
const ordinal = (n) => (n == null ? "" : n + (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"));
const fmtStat = (M, v) => (M.fmt === "pct" ? pct(v, 1) : M.fmt === "dec" ? (Math.round(v * 10) / 10).toString() : num(v));


// Each stat of the score as a bar: where the player sits among typical players of the hero (the
// tick is the typical player), with their value and the typical one.
function statBars(p, against) {

    const parts = p.sc?.parts;
    if(!parts || !Object.keys(parts).length)
        return "";
    const rows = METRICS.filter((M) => parts[M.k]).map((M) => {

        const { value, p: q } = parts[M.k];
        // one game: "per game" says nothing here
        const sub = M.sub.replace(/\s*per game$/, "").replace(/^per game$/, "");
        return `<div class="mstat"><span class="nm">${esc(M.label)}${sub ? `<small>${esc(sub)}</small>` : ""}</span>` +
            `<span class="trk"><i class="${grade(q)}" style="width:${Math.max(1, Math.min(100, q)).toFixed(1)}%"></i><b></b></span>` +
            `<span class="v ${grade(q)}">${q >= 50 ? `Top ${Math.max(1, Math.round(100 - q))}%` : `Bottom ${Math.max(1, Math.round(q))}%`}<small>${fmtStat(M, value)}${parts[M.k].typical != null ? ` · typical ${fmtStat(M, parts[M.k].typical)}` : ""}</small></span></div>`;

    }).join("");
    return `<div class="mstats"><h4>Against typical ${esc(against)} on this hero</h4>${rows}</div>`;

}


// Under a scoreboard row: every purchase in order, the sources of the player's souls, and each
// stat of the score against typical players of the hero.
function playerDetail(ctx, p, against) {

    const { L } = ctx;
    const buys = p.items.map((x) => `<span class="buy${x.sold_time_s ? " sold" : ""}">${L.itemIcon(x.item_id)}<small>${mmss(x.game_time_s)}${x.sold_time_s ? ` · sold ${mmss(x.sold_time_s)}` : ""}</small></span>`).join("");
    const s = p.last;
    const src = [
        ["Lane creeps", (s.gold_lane_creep || 0) + (s.gold_lane_creep_orbs || 0)],
        ["Jungle", (s.gold_neutral_creep || 0) + (s.gold_neutral_creep_orbs || 0)],
        ["Heroes", (s.gold_player || 0) + (s.gold_player_orbs || 0)],
        ["Objectives", (s.gold_boss || 0) + (s.gold_boss_orb || 0)],
        ["Crates and statues", s.gold_treasure || 0],
    ].filter(([, n]) => n > 0);
    const sum = src.reduce((n, [, x]) => n + x, 0);
    const ten = at(p.stats, 600);
    const aw = awardsOf(p);
    const awards = aw.length ? `<h4 class="awh">Accolades${help("awards")}</h4><ul class="awards">${aw.map((a) => `<li class="tier${a.tier}"><span class="pips" title="Tier ${a.tier} of 3">${"<i></i>".repeat(a.tier)}</span>${esc(a.name)}${a.value != null && a.id !== 15 ? `<b>${ACCOLADE_BIG.has(a.id) ? short(a.value) : num(a.value)}</b>` : ""}</li>`).join("")}</ul>` : "";
    return `<div class="pd"><div><h4>Build order</h4><div class="buys">${buys || '<span class="dl-dim">No items.</span>'}</div>${awards}</div>` +
        `<div><h4>Souls from</h4>${sum ? `<div class="stack">${src.map(([k, n], i) => `<i class="s${i}" style="width:${((n / sum) * 100).toFixed(1)}%" title="${esc(k)}: ${num(n)}"></i>`).join("")}</div><ul class="legend">${src.map(([k, n], i) => `<li><i class="s${i}"></i>${esc(k)} <b>${pct(n / sum, 0)}</b></li>`).join("")}</ul>` : '<p class="dl-dim">No breakdown.</p>'}` +
        (ten ? `<p class="dl-dim small">At 10:00: ${num(ten.net_worth)} souls, ${ten.creep_kills || 0} last hits, ${ten.kills || 0}/${ten.deaths || 0}/${ten.assists || 0}.</p>` : "") +
        (p.kp ? `<p class="dl-dim small">In <b class="kp">${pct(p.kp.share, 0)}</b> of the team's ${p.kp.kills} kills (teammates' median ${pct(p.kp.mates, 0)}).</p>` : "") +
        (s.gold_death_loss ? `<p class="dl-dim small">Lost ${num(s.gold_death_loss)} souls to deaths.</p>` : "") + `</div>` +
        statBars(p, against) + `</div>`;

}


// Counts, then each objective in order with who took it and the heroes up on each side when it
// fell (taker first), from the analysis when it has recorded death times.
function objectivesCard(mi, A) {

    const obj = (mi.objectives || []).filter((o) => o.destroyed_time_s);
    const boss = (mi.mid_boss || []).filter((o) => o.destroyed_time_s);
    if(!obj.length && !boss.length)
        return "";
    const lost = [0, 1].map((t) => obj.filter((o) => teamOf(o.team) === t).length);
    const first = obj.slice().sort((a, b) => a.destroyed_time_s - b.destroyed_time_s)[0];
    const log = (A?.objectives || []).map((o) => {

        const n = o.alive ? o.alive[o.by] - o.alive[1 - o.by] : null;
        return `<li${o.boss ? ` class="boss"` : ""}><span class="tm">${mmss(o.t)}</span><span class="t${o.by}">${esc(o.name)}</span>` +
            (o.alive ? `<span class="nv${n >= 2 ? " up" : n <= -1 ? " down" : ""}">${o.alive[o.by]}v${o.alive[1 - o.by]}</span>` : "") + `</li>`;

    }).join("");
    const numbers = A?.objectives?.some((o) => o.alive);
    return card("Objectives",
        `<div class="dl-strip small">${stat(lost[1], `${TEAMS[0]} took`)}${stat(lost[0], `${TEAMS[1]} took`)}${stat(boss.length, "Mid boss", boss.map((b) => `${TEAMS[claimer(b)]} ${mmss(b.destroyed_time_s)}`).join(", "))}` +
        (first ? stat(mmss(first.destroyed_time_s), "First objective", TEAMS[1 - teamOf(first.team)]) : "") + `</div>` +
        (log ? `<ol class="objlog">${log}</ol>` : ""), numbers ? help("objnums") : "", "objcard");

}
