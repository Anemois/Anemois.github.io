// The small files: the hourly snapshot cut into one file per screen, so a page fetches only the answer
// it is about to show. `pack` makes them (the hourly job, deadlock/files.js, puts them in v2/ of the
// deadlock-data branch) and `unpack` gives a page the same numbers in the snapshot's own shape, so the
// functions that read a snapshot read these too. No DOM, no Node.
//
//   index            {v, t, files, slugs}: each file's hash by name, and the heroes' ids by the name in
//                    their address, and the board's few numbers. The only one that says when it was made
//   boot             every hero and item: id, name, type, cost, picture
//   lineup           each rank's heroes, the bans, this week and the one before
//   hero/<id>        everything about one hero at every rank
//   items/all        the shelf: the numbers of every item
//   items/<slot>     one shelf's records: the numbers, what the items do, who buys them
//   pro/<group>      one group of pros over 7, 30 and 90 days
//   reels            the newest pro matches
//   ladder/<region>  the ranked ladder's names, accounts and heroes
//   typical/<rank>   typical players of every hero: what the scores are read against (also all, brawl), and
//                    the names the Night Shift goes by, as the matches scored with it list players
//   patches          the newest patch notes
//   patch/<time>     the lines of a long one
//
// The last three, and in the others the skill orders, the builds that win and the patch lines of a hero,
// are answers the job asks for in advance (deadlock/answers.js). One that never came is left out of its
// file, so a page can tell "not known" (undefined) from "there is none" (null or an empty list).
//
// The rules of the format:
//   - columns, never one object a row: {id: [..], games: [..], wins: [..]}.
//   - items are written as their place in boot's list. So files of two different indexes never mix:
//     take the hashes, boot's too, from one index.
//   - wins and games are whole, and `unpack` divides. An average is rounded once, to the digits the
//     papers print, so they print the same.
//   - no clock inside: a file whose numbers didn't change has the same text, so the same hash and name.
//   - what no page reads is left out: early and late win rates of the pros' items, their openings, ...

import { slug, makeLookups } from "./lookups.js";
import { RANKS } from "./heroline.js";
import { heroFile } from "./herofile.js";
import { heroPros, changesIn } from "./heroagainst.js";
import { TYPES, itemRecord } from "./items.js";
import { firstOf, LONG } from "./patches.js";
import { METRICS, LEVELS } from "./scores.js";
import { VERSION, pathOf, hashIn } from "./names.js";

export { VERSION, pathOf, hashIn };
export const GROUPS = ["pro", "e6", "dlns"];
const DAY = 86400;
const PICTURES = "https://assets-bucket.deadlock-api.com/assets-api-res/images/";
const TEAMS = ["Team0", "Team1"];
// what the wire prints of a group: more than this is never asked for (data/pro.js)
const PRO_ITEMS = 16, PRO_DUOS = 10, PRO_MATCHES = 8;


// ---------------------------------------------------------------- names

// {"boot": hash, "hero/13": hash, ...} -> the index: folders hold their own files. `boot`: that file's
// content. Its heroes' names in addresses are in the index too, so a page that only knows "haze" can
// ask for hero/13 and boot side by side. `news`: what the board says of this hour (boardnews.js)
export function makeIndex(hashes, t, boot, news) {

    const files = {};
    for(const [name, hash] of Object.entries(hashes)) {

        const [folder, key] = name.split("/");
        key == null ? (files[folder] = hash) : ((files[folder] ||= {})[key] = hash);

    }
    const slugs = {};
    boot?.heroes.id.forEach((id, i) => (slugs[slug(boot.heroes.name[i])] ??= id));
    return { v: VERSION, t, files, slugs, ...(news && { news }) };

}


// ---------------------------------------------------------------- small tools

// rows -> columns: columns(rows, {games: (r) => r.games}) gives {games: [..]}
const columns = (rows, fields) => Object.fromEntries(Object.entries(fields).map(([name, get]) => [name, rows.map(get)]));
// and back: one row for each value of the first column, made by make(i)
const rowsOf = (first, make) => (first || []).map((_, i) => make(i));
// a list as its first value and the steps after it, which zips to half
const steps = (list) => list.map((v, i) => (i ? v - list[i - 1] : v));
const walked = (list) => {

    let at = 0;
    return list.map((v) => (at += v));

};
const rate = (wins, games) => (games ? wins / games : null);
const winsOf = (r) => r.wins ?? Math.round(r.win_rate * (r.matches ?? r.games));

// averages as the papers print them: x.xx, thousands of souls to one decimal, percents to one decimal
const to = (x, digits) => (x == null ? null : Number(x.toFixed(digits)));
const souls = (x) => (x == null ? null : Math.abs(x) >= 1000 ? Math.round(to(x / 1000, 1) * 1000) : Math.round(x));
const share = (x) => (x == null ? null : to(to(x * 100, 1) / 100, 3));

const cutUrl = (url) => (url?.startsWith(PICTURES) ? url.slice(PICTURES.length) : url || "");
const fullUrl = (path) => (!path || /^https?:/.test(path) ? path : PICTURES + path);
// most heroes' card is their small picture's name with another ending: written as 1
const cardOf = (icon) => icon.replace("_sm.webp", "_card.webp");

// updates the rows a list already has (same `key`) and adds the others
function fill(list, key, rows) {

    const by = new Map(list.map((r) => [r[key], r]));
    for(const r of rows)
        by.has(r[key]) ? Object.assign(by.get(r[key]), r) : list.push(r);
    return list;

}


// ---------------------------------------------------------------- pack

// A snapshot -> {name: content} for every file. `S` is left as it is. `A`: the answers asked in advance
// (deadlock/answers.js), as the page's own functions give them:
//   ladders[region]   wantedRow's rows
//   typical[rank]     the API's rows, one a hero
//   patches           patchPile's list
//   orders[hero]      skillOrders' answer
//   builds[hero]      {file: winningBuilds' answer, pro, e6, dlns: proWinningBuilds' on that hero}
//   wins[group]       proWinningBuilds' answer over every hero
//   people            the Night Shift, dlns-players.json: [{account_id, name}]
export function pack(S, A = {}) {

    const G = S.general, look = makeLookups(S);
    const heroes = look.heroIds(), items = look.itemIds();
    const place = new Map(items.map((id, i) => [id, i]));
    const env = { S, G, A, look, heroes, items, place, known: (id) => place.has(id) };

    const out = { boot: packBoot(env), lineup: packLineup(env), "items/all": packShelf(env, items) };
    for(const id of heroes)
        out[`hero/${id}`] = packHero(env, id);
    for(const { k } of TYPES)
        out[`items/${k}`] = packRecords(env, items.filter((id) => S.assets.items[id].slot === k));
    for(const g of GROUPS)
        if(S.pro?.cohorts?.[g])
            out[`pro/${g}`] = packPro(env, g);
    out.reels = packMatches(S.pro?.recent || []);
    for(const [region, rows] of Object.entries(A.ladders || {}))
        out[`ladder/${region}`] = packLadder(rows);
    for(const [rank, rows] of Object.entries(A.typical || {}))
        out[`typical/${rank}`] = packTypical(rows, A.people);
    if(A.patches)
        packPatches(A.patches, out);
    return out;

}


// all of them in one file, but the lines of a long one in its own (`lines` is 0 then): only the one that is shown first has them here
function packPatches(list, out) {

    const first = list[firstOf(list)], apart = (p) => p !== first && p.lines.length > LONG;
    out.patches = { t: steps(list.map((p) => p.t)), ...columns(list, { title: (p) => p.title, link: (p) => p.link || "", n: (p) => p.n, cut: (p) => (p.cut ? 1 : 0), lines: (p) => (apart(p) ? 0 : p.lines) }) };
    for(const p of list.filter(apart))
        out[`patch/${p.t}`] = p.lines;

}


function packBoot({ S, heroes, items }) {

    const hero = heroes.map((id) => S.assets.heroes[id]), item = items.map((id) => S.assets.items[id]);
    return {
        heroes: {
            id: heroes,
            ...columns(hero, { name: (h) => h.name, active: (h) => (h.active ? 1 : 0), type: (h) => h.type || "", icon: (h) => cutUrl(h.icon),
                card: (h) => (h.card && h.card === cardOf(h.icon) ? 1 : cutUrl(h.card)) }),
        },
        items: {
            id: steps(items),
            ...columns(item, { name: (i) => i.name, slot: (i) => i.slot, tier: (i) => i.tier, cost: (i) => i.cost, active: (i) => (i.active ? 1 : 0), icon: (i) => cutUrl(i.icon) }),
            // the wiki's pictures, only in the hours the job could read them
            ...(item.some((i) => i.art) ? { art: item.map((i) => i.art || "") } : {}),
        },
    };

}


// a hero's averages at one rank, for the line-up and the hero's own file
const AVERAGES = {
    k: (h) => to(h?.avg?.k, 1), d: (h) => to(h?.avg?.d, 1), a: (h) => to(h?.avg?.a, 1),
    kda: (h) => to(h?.kda, 2), nw: (h) => souls(h?.avg?.nw), dmg: (h) => souls(h?.avg?.dmg),
};
const RECORD = { games: (h) => h?.matches || 0, wins: (h) => h?.wins || 0 };


function packLineup({ G, heroes }) {

    const played = heroes.filter((id) => G.groups.all.heroes.some((h) => h.hero_id === id));
    const at = (list) => {

        const by = new Map(list.map((x) => [x.hero_id, x]));
        return played.map((id) => by.get(id));

    };
    // the days `from` to `to` of the four weeks, added up
    const days = (from, end) => columns(played.map((id) => (G.trend?.heroes?.[id] || []).slice(from, end)), {
        games: (d) => d.reduce((n, [, m]) => n + m, 0), wins: (d) => d.reduce((n, [w]) => n + w, 0),
    });
    return {
        days: G.window.days, hero: played,
        ranks: Object.fromEntries(RANKS.filter(({ key }) => G.groups[key]).map(({ key }) => [key, { rows: G.groups[key].player_rows, ...columns(at(G.groups[key].heroes), { ...RECORD, ...AVERAGES }) }])),
        bans: columns(at(G.bans || []), { games: (b) => b?.matches || 0, bans: (b) => b?.bans || 0 }),
        ...(G.trend?.days?.length >= 14 ? { week: days(-7), before: days(-14, -7) } : {}),
    };

}


function packHero({ S, G, A, look, heroes, place, known }, id) {

    const hero = S.assets.heroes[id], ranks = RANKS.map((r) => r.key).filter((k) => G.groups[k]);
    const orders = A.orders?.[id], wins = A.builds?.[id];
    const own = (k) => G.groups[k].heroes.find((h) => h.hero_id === id);
    const card = {
        ...(hero.role ? { role: hero.role } : {}), ...(hero.tags?.length ? { tags: hero.tags } : {}), ...(hero.complexity ? { complexity: hero.complexity } : {}),
        abilities: columns((hero.abilities || []).map((a) => ({ id: a, ...S.assets.abilities[a] })), { id: (a) => a.id, name: (a) => a.name, icon: (a) => cutUrl(a.icon) }),
        ...(orders !== undefined ? { orders: orders && packOrders(orders) } : {}),
        ...(wins ? { builds: packBuilds(S, place, wins) } : {}),
        ...(A.patches ? { changes: changesIn(A.patches, [hero.name, ...(hero.abilities || []).map((a) => S.assets.abilities[a]?.name)]) } : {}),
    };
    // a hero nobody plays yet has no numbers
    if(!ranks.some(own))
        return card;

    const files = ranks.map((k) => heroFile(S, look, id, k));
    const bought = (list) => columns(list.filter(([item]) => known(item)), { item: ([item]) => place.get(item), games: (x) => x[1], wins: (x) => x[2], t: (x) => x[3] });
    const ban = (G.bans || []).find((b) => b.hero_id === id);
    const vs = (G.counters || []).filter((c) => c.hero_id === id && c.enemy_hero_id !== id && S.assets.heroes[c.enemy_hero_id]).map((c) => ({ ...c, other: c.enemy_hero_id }));
    const beside = (G.synergies || []).filter((s) => (s.hero_id1 === id) !== (s.hero_id2 === id)).map((s) => ({ ...s, other: s.hero_id1 === id ? s.hero_id2 : s.hero_id1 })).filter((s) => S.assets.heroes[s.other]);
    const pair = { hero: (c) => c.other, games: (c) => c.matches, wins: winsOf };
    // how strong the heroes met are at high ranks: what a matchup is held against
    const strong = heroes.filter((h) => ["high", "eternus"].some((k) => G.groups[k]?.heroes.some((x) => x.hero_id === h)));
    const days = G.trend?.heroes?.[id], lengths = G.lengths?.heroes?.[id];
    const build = S.pro?.cohorts?.pro?.builds?.[id], pros = heroPros(S, id);

    return {
        ...card,
        ranks: { rank: ranks, rows: ranks.map((k) => G.groups[k].player_rows), ...columns(ranks.map(own), { ...RECORD, ...AVERAGES }), place: files.map((f) => f.me?.place ?? null) },
        // the average hero at each of those ranks, and how many heroes that is over
        average: columns(files, { heroes: (f) => f.of, pick: (f) => share(f.average.pick), ban: (f) => share(f.average.ban), kda: (f) => to(f.average.kda, 2), nw: (f) => souls(f.average.nw), dmg: (f) => souls(f.average.dmg) }),
        ...(ban ? { bans: [ban.bans, ban.matches] } : {}),
        items: bought(G.hero_items?.[id] || []),
        // when players of each rank buy the big items
        times: Object.fromEntries(Object.entries(G.item_times || {}).filter(([, by]) => by[id]).map(([k, by]) => [k, columns(by[id].filter(([item]) => known(item)), { item: ([item]) => place.get(item), t: (x) => x[1] })])),
        vs: columns(vs, pair), beside: columns(beside, pair),
        strong: { hero: strong, ...Object.fromEntries(["high", "eternus"].filter((k) => G.groups[k]).map((k) => [k, columns(strong.map((h) => G.groups[k].heroes.find((x) => x.hero_id === h)), RECORD)])) },
        ...(lengths ? { lengths: columns(lengths, { games: ([, m]) => m, wins: ([w]) => w }) } : {}),
        ...(days ? { days: { day: steps(G.trend.days), ...columns(days, { games: ([, m]) => m, wins: ([w]) => w }) } } : {}),
        ...(build ? { path: packBuild(build, place) } : {}),
        ...(pros ? { pros: { players: columns(pros.players, { id: (p) => p.id, name: (p) => p.name, games: (p) => p.games }),
            matches: columns(pros.recent, { id: (m) => m.id, t: (m) => m.t, won: (m) => (m.won ? 1 : 0), k: (m) => m.k, d: (m) => m.d, a: (m) => m.a, name: (m) => m.name }) } } : {}),
    };

}


// The two skill orders: the abilities once, then each order as one digit a point, its ability's place
function packOrders({ top, best }) {

    const ability = [...new Set([top, best].filter(Boolean).flatMap((o) => o.steps.map((s) => s.id)))];
    const one = (o) => o && { games: o.matches, wins: o.wins, steps: o.steps.map((s) => ability.indexOf(s.id)).join("") };
    return { ability, top: one(top), best: one(best) };

}


// Lists of real builds, {list name: [build]}: what is in a build stands once, however many lists show it.
// A build's skill order is one digit a point: its ability's place among the hero's, plus 4 for an upgrade.
// `hero` only where the builds are for several.
function packBuilds(S, place, lists) {

    const all = new Map(Object.values(lists).flat().map((b) => [b.id, b])), builds = [...all.values()], at = [...all.keys()];
    const by = [...new Map(builds.filter((b) => b.author).map((b) => [b.author.id, b.author])).values()];
    const cats = builds.flatMap((b) => b.cats), own = (b) => S.assets.heroes[b.hero].abilities;
    return {
        ...columns(builds, { ...(lists.all ? { hero: (b) => b.hero } : {}), id: (b) => b.id, name: (b) => b.name, by: (b) => by.findIndex((a) => a.id === b.author?.id) + 1, cats: (b) => b.cats.length,
            skills: (b) => b.skills.map((s) => own(b).indexOf(s.id) + (s.up ? 4 : 0)).join("") }),
        cat: columns(cats, { name: (c) => c.name, items: (c) => c.items.map((i) => place.get(i)) }),
        author: columns(by, { id: (a) => a.id, name: (a) => a.name, badge: (a) => a.badge }),
        lists: Object.fromEntries(Object.entries(lists).map(([name, list]) => [name, columns(list, { build: (b) => at.indexOf(b.id), wins: (b) => b.wins, games: (b) => b.matches, players: (b) => b.players,
            ...(name === "file" ? { eternus: (b) => (b.group === "eternus" ? 1 : 0) } : {}) })])),
    };

}


// A region's ladder. `id`: the account, 0 when the name fits none or several (`shared`: how many)
function packLadder(rows) {

    return { rank: steps(rows.map((r) => r.rank)), ...columns(rows, { name: (r) => r.name, id: (r) => r.id || 0, shared: (r) => r.shared, dlns: (r) => (r.dlns ? 1 : 0), heroes: (r) => r.heroes }) };

}


// Typical players: for each measure the scores read, nine percentiles a hero, one hero after the other
function packTypical(rows, people = []) {

    const five = (x) => (x == null ? null : Number(x.toPrecision(5)));
    return { hero: rows.map((r) => r.bucket), people: columns(people, { id: (p) => p.account_id, name: (p) => p.name }), ...Object.fromEntries(METRICS.map(({ metric }) => [metric, rows.flatMap((r) => LEVELS.map((l) => five(r[metric]?.["percentile" + l])))])) };

}


// What the pros buy on a hero: the items once, most bought first; `path`, `also` and `core` name rows of
// that list, and `top` says how many of them the snapshot calls the most bought.
function packBuild(b, place) {

    const rows = [], row = new Map();
    for(const i of [...b.items, ...b.path, ...b.situational])
        if(!row.has(i.item_id))
            row.set(i.item_id, rows.push(i) - 1);
    const at = (list) => list.map((i) => row.get(i.item_id));
    return {
        games: b.games, top: b.items.length, spikes: [b.spikes.weapon, b.spikes.vitality, b.spikes.spirit, b.spikes.t4],
        items: columns(rows, { item: (i) => place.get(i.item_id), games: (i) => i.games, wins: winsOf, t: (i) => i.buy_s }),
        path: at(b.path), also: at(b.situational), core: (b.cores?.[0]?.items || []).filter((id) => row.has(id)).map((id) => row.get(id)),
    };

}


// the numbers of these items, all ranks and the pros' week
function packShelf({ S, G, place }, items) {

    const row = new Map((G.items || []).map((i) => [i.item_id, i])), c = S.pro?.cohorts?.pro, pro = new Map((c?.items || []).map((i) => [i.item_id, i]));
    return {
        days: G.window.days, rows: G.groups.all.player_rows, proRows: c?.player_games || 0, item: items.map((id) => place.get(id)),
        ...columns(items.map((id) => row.get(id)), { games: (i) => i?.matches || 0, wins: (i) => i?.wins || 0, t: (i) => (i?.avg_buy_s == null ? null : Math.round(i.avg_buy_s)),
            // not counts: the API's answer only leaves the rates, kept as exact as the snapshot has them
            early: (i) => to(i?.wr_early, 5), late: (i) => to(i?.wr_late, 5) }),
        ...columns(items.map((id) => pro.get(id)), { proGames: (i) => i?.games || 0, proWins: (i) => i?.wins || 0 }),
    };

}


function packRecords(env, items) {

    const { S, G, look } = env;
    // the heroes who buy an item most, as its record lists them, with their row of that hero's list
    const buyers = items.map((id) => itemRecord(S, look, id).heroes.map(({ hero }) => [hero, ...G.hero_items[hero].find((x) => x[0] === id)]));
    const all = buyers.flat(), met = G.groups.all.heroes.filter((h) => all.some(([hero]) => hero === h.hero_id));
    return {
        ...packShelf(env, items),
        ...columns(items.map((id) => S.assets.items[id]), { desc: (i) => i.desc || "", bullet: (i) => i.res?.[0] || 0, spirit: (i) => i.res?.[1] || 0 }),
        heroes: columns(met, { id: (h) => h.hero_id, ...RECORD }),
        // the buyers of every item one after the other; `count`: how many each item has
        buyers: { count: buyers.map((b) => b.length), ...columns(all, { hero: (x) => x[0], games: (x) => x[2], wins: (x) => x[3], t: (x) => x[4] }) },
    };

}


function packPro({ S, A, place }, group) {

    const P = S.pro;
    const table = (c, from, end) => ({
        from, to: end, matches: c.matches, players: c.players, games: c.player_games,
        heroes: columns(c.heroes, { id: (h) => h.hero_id, games: (h) => h.games, wins: (h) => h.wins, kda: (h) => to(h.kda, 2), nw: (h) => h.avg_nw }),
        items: columns(c.items.slice(0, PRO_ITEMS), { item: (i) => place.get(i.item_id), games: (i) => i.games, wins: (i) => i.wins }),
        duos: columns(c.duos.slice(0, PRO_DUOS), { a: (d) => d.heroes[0], b: (d) => d.heroes[1], games: (d) => d.games, wins: winsOf }),
    });
    const ranges = { 7: table(P.cohorts[group], P.window.from, P.window.to) };
    for(const [days, r] of Object.entries(P.ranges || {})) {

        // a range that simply starts so many days ago is a clock: 0 here, worked out from the index's
        // time by the reader. One that starts at a match keeps that time
        const clock = S.generated_at - days * DAY;
        ranges[days] = table(r.cohorts[group], r.from - clock > 60 ? r.from : 0, P.window.to);

    }
    const wins = A.wins?.[group], shown = [...new Set((wins || []).map((b) => b.hero))];
    return {
        ranges,
        // the builds that win over every hero, and the abilities of the heroes they are for
        ...(wins ? { builds: packBuilds(S, place, { all: wins }),
            abilities: columns(shown.flatMap((h) => S.assets.heroes[h].abilities.map((a) => ({ h, a, ...S.assets.abilities[a] }))), { hero: (x) => x.h, id: (x) => x.a, name: (x) => x.name, icon: (x) => cutUrl(x.icon) }) } : {}),
        people: columns(P.players, { id: (p) => p.account_id, name: (p) => p.name, dlns: (p) => (p.dlns ? 1 : 0), e6: (p) => (p.e6 ? 1 : 0), games: (p) => p.games, wins: (p) => p.wins, heroes: (p) => p.heroes.map(([h]) => h) }),
        // picks a week, all pros together and each hero's
        weeks: { picks: P.weeks.picks, hero: Object.keys(P.weeks.heroes).map(Number), games: Object.values(P.weeks.heroes).map((w) => w.map(([g]) => g)) },
        matches: packMatches((P.recent || []).slice(0, PRO_MATCHES)),
    };

}


// Matches in the feed's shape. The players stand one after the other, first team first; only a pro is
// named: `who` is their place in `people` plus one, 0 for anyone else.
function packMatches(list) {

    const players = list.flatMap((m) => m.teams.flat()), people = new Map(), pro = (p) => p.dl || p.e6 || p.name;
    for(const p of players)
        if(pro(p) && !people.has(p.a))
            people.set(p.a, { id: p.a, name: p.name, dl: p.dl ? 1 : 0, no: people.size + 1 });
    return {
        id: steps(list.map((m) => m.id)), t: steps(list.map((m) => m.t)),
        ...columns(list, { d: (m) => m.d, avg: (m) => m.avg, win: (m) => TEAMS.indexOf(m.win), first: (m) => m.teams[0].length, second: (m) => m.teams[1].length }),
        ...columns(players, { hero: (p) => p.h, k: (p) => p.k, de: (p) => p.de, as: (p) => p.as, nw: (p) => p.nw, who: (p) => (pro(p) ? people.get(p.a).no : 0), e6: (p) => (p.e6 ? 1 : 0) }),
        people: columns([...people.values()], { id: (p) => p.id, name: (p) => p.name, dl: (p) => p.dl }),
    };

}


// ---------------------------------------------------------------- unpack

// The files one screen reads, {name: content}, boot always among them -> a snapshot that holds what is
// in them and nothing else, so give it only that screen's files. `t`: the index's time.
// Two things the page works out from every hero stand ready instead:
//   S.general.weeks[hero]  {now: [wins, games], before: [..]}: this week and the one before (lineup)
//   S.heroes[id]           {ranks: {all: {place, of, average}}, pros}: heroFile's place, of and average,
//                          and heroPros' answer (hero/<id>)
// And these take the place of calls to the API:
//   S.heroes[id]           also {orders, builds, wire: {pro, e6, dlns}, changes}: skillOrders', winningBuilds',
//                          proWinningBuilds' (on that hero) and heroChanges' answers (hero/<id>)
//   S.pro.wins[group]      proWinningBuilds' answer over every hero (pro/<group>)
//   S.ladders[region]      wantedWall's `rows` (ladder/<region>)
//   S.typical[rank]        {hero: row}, the `dists` of scores.js (typical/<rank>)
//   S.pro.names            {account: the name a pro goes by} (typical/<rank>)
//   S.patches              patchPile's list, the lines of a long one only with its patch/<time> (patches)
export function unpack(files, t = 0, news = undefined) {

    const S = { generated_at: t, news, assets: { heroes: {}, items: {}, abilities: {} }, general: { groups: {} }, pro: {}, heroes: {} };
    const items = openBoot(S, files.boot);
    const env = { S, G: S.general, id: (place) => items[place] };
    const each = (folder, open) => Object.keys(files).filter((n) => n.startsWith(folder + "/")).forEach((n) => open(env, files[n], n.slice(folder.length + 1)));

    if(files.lineup)
        openLineup(env, files.lineup);
    each("hero", openHero);
    each("items", openItems);
    each("pro", openPro);
    if(files.reels)
        S.pro.recent = openMatches(files.reels);
    each("ladder", (_, { rank, name, id, shared, dlns, heroes }, k) => {

        const ranks = walked(rank);
        (S.ladders ||= {})[k] = rowsOf(ranks, (i) => ({ rank: ranks[i], name: name[i], id: id[i] || null, shared: shared[i], dlns: !!dlns[i], heroes: heroes[i] }));

    });
    each("typical", (_, F, k) => {

        (S.typical ||= {})[k] = Object.fromEntries(F.hero.map((h, i) => [h, { bucket: h,
            ...Object.fromEntries(METRICS.map(({ metric }) => [metric, Object.fromEntries(LEVELS.map((l, n) => ["percentile" + l, F[metric][i * LEVELS.length + n]]))])) }]));
        S.pro.names = Object.fromEntries(F.people.id.map((id, i) => [id, F.people.name[i]]));

    });
    if(files.patches) {

        const P = files.patches, t = walked(P.t);
        // (`lines` null: they are in a file that wasn't asked for)
        S.patches = rowsOf(t, (i) => ({ title: P.title[i], t: t[i], lines: P.lines[i] || files[`patch/${t[i]}`] || null, n: P.n[i], cut: !!P.cut[i], link: P.link[i] || null }));

    }
    return S;

}


function openBoot(S, { heroes: H, items: I }) {

    H.id.forEach((id, i) => {

        const icon = fullUrl(H.icon[i]);
        S.assets.heroes[id] = { name: H.name[i], slug: slug(H.name[i]), active: !!H.active[i], icon, card: H.card[i] === 1 ? cardOf(icon) : fullUrl(H.card[i]), type: H.type[i] };

    });
    const ids = walked(I.id);
    ids.forEach((id, i) => {

        S.assets.items[id] = { name: I.name[i], slug: slug(I.name[i]), slot: I.slot[i], tier: I.tier[i], cost: I.cost[i], active: !!I.active[i], icon: fullUrl(I.icon[i]), ...(I.art?.[i] ? { art: I.art[i] } : {}) };

    });
    return ids;

}


// one hero's row at one rank, from row `i` of columns `c`; `rows`: the rank's player rows, 12 a match
const heroRow = (hero_id, c, i, rows) => ({
    hero_id, matches: c.games[i], wins: c.wins[i], win_rate: rate(c.wins[i], c.games[i]), pick_rate: rows ? (c.games[i] * 12) / rows : null, kda: c.kda[i],
    avg: { k: c.k[i], d: c.d[i], a: c.a[i], nw: c.nw[i], dmg: c.dmg[i] },
});
const banRow = (hero_id, bans, matches) => ({ hero_id, bans, matches, ban_rate: rate(bans, matches) });


function group(G, key, rows) {

    const g = (G.groups[key] ||= { key, heroes: [] });
    if(rows)
        g.player_rows = rows;
    return g;

}


function openLineup({ G }, L) {

    G.window = { days: L.days };
    for(const [key, c] of Object.entries(L.ranks))
        fill(group(G, key, c.rows).heroes, "hero_id", L.hero.map((id, i) => heroRow(id, c, i, c.rows)).filter((h) => h.matches));
    G.bans = L.hero.map((id, i) => banRow(id, L.bans.bans[i], L.bans.games[i])).filter((b) => b.matches);
    if(L.week)
        G.weeks = Object.fromEntries(L.hero.map((id, i) => [id, { now: [L.week.wins[i], L.week.games[i]], before: [L.before.wins[i], L.before.games[i]] }]));

}


function openHero({ S, G, id: item }, F, name) {

    const id = Number(name), A = F.abilities;
    Object.assign(S.assets.heroes[id], { complexity: F.complexity ?? null, tags: F.tags || [], role: F.role || "", abilities: A.id });
    A.id.forEach((a, i) => (S.assets.abilities[a] = { name: A.name[i], icon: fullUrl(A.icon[i]) }));
    const { file, ...wire } = F.builds ? openBuilds(S, F.builds, item, () => id) : {};
    // undefined: never asked, or it never came. null: there is none
    const asked = {
        ...(F.orders !== undefined ? { orders: F.orders && openOrders(F.orders) } : {}),
        ...(F.builds ? { builds: file, wire } : {}),
        ...(F.changes ? { changes: F.changes } : {}),
    };
    if(!F.ranks) {

        // only when there is something: a hero without a row here has nothing ready
        if(Object.keys(asked).length)
            S.heroes[id] = asked;
        return;

    }

    const R = F.ranks, V = F.average;
    // the heroes met at high ranks first: their wins and games only
    for(const key of ["high", "eternus"])
        if(F.strong[key])
            fill(group(G, key).heroes, "hero_id", F.strong.hero.map((hero_id, i) => ({ hero_id, matches: F.strong[key].games[i], wins: F.strong[key].wins[i] })).filter((h) => h.matches));
    R.rank.forEach((key, i) => R.games[i] && fill(group(G, key, R.rows[i]).heroes, "hero_id", [heroRow(id, R, i, R.rows[i])]));
    S.heroes[id] = {
        ...asked,
        ranks: Object.fromEntries(R.rank.map((key, i) => [key, { place: R.place[i], of: V.heroes[i], average: { pick: V.pick[i], ban: V.ban[i], kda: V.kda[i], nw: V.nw[i], dmg: V.dmg[i] } }])),
        pros: F.pros ? {
            players: rowsOf(F.pros.players.id, (i) => ({ id: F.pros.players.id[i], name: F.pros.players.name[i], games: F.pros.players.games[i] })),
            recent: rowsOf(F.pros.matches.id, (i) => ({ id: F.pros.matches.id[i], t: F.pros.matches.t[i], won: !!F.pros.matches.won[i], k: F.pros.matches.k[i], d: F.pros.matches.d[i], a: F.pros.matches.a[i], name: F.pros.matches.name[i] })),
        } : null,
    };
    if(F.bans)
        fill((G.bans ||= []), "hero_id", [banRow(id, ...F.bans)]);
    (G.hero_items ||= {})[id] = rowsOf(F.items.item, (i) => [item(F.items.item[i]), F.items.games[i], F.items.wins[i], F.items.t[i]]);
    for(const [key, c] of Object.entries(F.times))
        ((G.item_times ||= {})[key] ||= {})[id] = rowsOf(c.item, (i) => [item(c.item[i]), c.t[i]]);
    const met = (c, i) => ({ matches: c.games[i], win_rate: rate(c.wins[i], c.games[i]) });
    (G.counters ||= []).push(...rowsOf(F.vs.hero, (i) => ({ hero_id: id, enemy_hero_id: F.vs.hero[i], ...met(F.vs, i) })));
    // a pair of heroes stands in both their files: once is enough
    const pairs = new Set((G.synergies ||= []).map((s) => `${s.hero_id1}-${s.hero_id2}`));
    G.synergies.push(...rowsOf(F.beside.hero, (i) => ({ hero_id1: Math.min(id, F.beside.hero[i]), hero_id2: Math.max(id, F.beside.hero[i]), ...met(F.beside, i) })).filter((s) => !pairs.has(`${s.hero_id1}-${s.hero_id2}`)));
    if(F.lengths)
        ((G.lengths ||= { heroes: {} }).heroes)[id] = F.lengths.games.map((m, i) => [F.lengths.wins[i], m]);
    if(F.days) {

        G.trend ||= { heroes: {} };
        G.trend.days = walked(F.days.day);
        G.trend.heroes[id] = F.days.games.map((m, i) => [F.days.wins[i], m]);

    }
    if(F.path)
        (((S.pro.cohorts ||= {}).pro ||= {}).builds ||= {})[id] = openBuild(F.path, item);

}


function openOrders({ ability, top, best }) {

    const one = (o) => {

        const seen = {};
        return o && { wins: o.wins, matches: o.games, steps: [...o.steps].map((n) => ({ id: ability[n], up: (seen[n] = (seen[n] ?? -1) + 1) })) };

    };
    return { top: one(top), best: one(best) };

}


// {list name: [build]}, as winningBuilds gives them. `heroOf(i)`: the hero of build i
function openBuilds(S, B, item, heroOf) {

    let at = 0;
    const contents = B.id.map((id, i) => {

        const hero = heroOf(i), own = S.assets.heroes[hero].abilities, tier = {}, a = B.by[i] - 1;
        const cats = Array.from({ length: B.cats[i] }, () => ({ name: B.cat.name[at], items: B.cat.items[at++].map(item) }));
        return { id, hero, name: B.name[i], author: a < 0 ? null : { id: B.author.id[a], name: B.author.name[a], badge: B.author.badge[a] }, cats,
            skills: [...B.skills[i]].map((n) => ({ id: own[n % 4], up: n < 4 ? 0 : (tier[n] = (tier[n] || 0) + 1) })) };

    });
    return Object.fromEntries(Object.entries(B.lists).map(([name, L]) => [name, rowsOf(L.build, (i) => {

        const { id, hero, name, ...rest } = contents[L.build[i]];
        return { id, hero, name, group: L.eternus?.[i] ? "eternus" : "pro", wins: L.wins[i], matches: L.games[i], players: L.players[i], ...rest };

    })]));

}


function openBuild(B, item) {

    const I = B.items, rows = rowsOf(I.item, (i) => ({ item_id: item(I.item[i]), games: I.games[i], buy_rate: I.games[i] / B.games, win_rate: rate(I.wins[i], I.games[i]), buy_s: I.t[i] }));
    const [weapon, vitality, spirit, t4] = B.spikes;
    return { games: B.games, items: rows.slice(0, B.top), path: B.path.map((i) => rows[i]), situational: B.also.map((i) => rows[i]), cores: [{ items: B.core.map((i) => rows[i].item_id) }], spikes: { weapon, vitality, spirit, t4 } };

}


// the shelf, or one shelf's records, which also carry what the items do and who buys them
function openItems({ S, G, id: item }, F) {

    const ids = F.item.map(item);
    G.window = { days: F.days };
    group(G, "all", F.rows);
    fill((G.items ||= []), "item_id", ids.map((item_id, i) => ({ item_id, matches: F.games[i], wins: F.wins[i], win_rate: rate(F.wins[i], F.games[i]), avg_buy_s: F.t[i],
        ...(F.early[i] != null ? { wr_early: F.early[i], wr_late: F.late[i] } : {}) })).filter((i) => i.matches));
    const pro = ((S.pro.cohorts ||= {}).pro ||= {});
    fill((pro.items ||= []), "item_id", ids.map((item_id, i) => ({ item_id, games: F.proGames[i], wins: F.proWins[i], win_rate: rate(F.proWins[i], F.proGames[i]), buy_rate: rate(F.proGames[i], F.proRows) })).filter((i) => i.games));
    if(!F.buyers)
        return;

    ids.forEach((id, i) => Object.assign(S.assets.items[id], { desc: F.desc[i] }, F.bullet[i] || F.spirit[i] ? { res: [F.bullet[i], F.spirit[i]] } : {}));
    fill(group(G, "all").heroes, "hero_id", rowsOf(F.heroes.id, (i) => ({ hero_id: F.heroes.id[i], matches: F.heroes.games[i], wins: F.heroes.wins[i], win_rate: rate(F.heroes.wins[i], F.heroes.games[i]) })));
    const B = F.buyers;
    let at = 0;
    ids.forEach((id, i) => {

        for(let n = 0; n < B.count[i]; n++, at++) {

            const list = ((G.hero_items ||= {})[B.hero[at]] ||= []);
            if(!list.some((x) => x[0] === id))
                list.push([id, B.games[at], B.wins[at], B.t[at]]);

        }

    });

}


function openPro({ S, id: item }, F, key) {

    const P = S.pro;
    const cohort = (c) => ({
        matches: c.matches, player_games: c.games, players: c.players,
        heroes: rowsOf(c.heroes.id, (i) => ({ hero_id: c.heroes.id[i], games: c.heroes.games[i], wins: c.heroes.wins[i], win_rate: rate(c.heroes.wins[i], c.heroes.games[i]), pick_share: c.heroes.games[i] / c.games, kda: c.heroes.kda[i], avg_nw: c.heroes.nw[i] })),
        items: rowsOf(c.items.item, (i) => ({ item_id: item(c.items.item[i]), games: c.items.games[i], wins: c.items.wins[i], win_rate: rate(c.items.wins[i], c.items.games[i]), buy_rate: c.items.games[i] / c.games })),
        duos: rowsOf(c.duos.a, (i) => ({ heroes: [c.duos.a[i], c.duos.b[i]], games: c.duos.games[i], win_rate: rate(c.duos.wins[i], c.duos.games[i]) })),
    });
    for(const [days, c] of Object.entries(F.ranges)) {

        if(days === "7") {

            P.window = { from: c.from, to: c.to };
            // a hero's file may have left its build path here
            (P.cohorts ||= {})[key] = { ...P.cohorts?.[key], ...cohort(c) };

        }
        else
            ((P.ranges ||= {})[days] ||= { from: c.from || S.generated_at - days * DAY, cohorts: {} }).cohorts[key] = cohort(c);

    }
    if(F.builds) {

        const A = F.abilities;
        for(const h of new Set(A.hero))
            S.assets.heroes[h].abilities = A.id.filter((_, i) => A.hero[i] === h);
        A.id.forEach((a, i) => (S.assets.abilities[a] = { name: A.name[i], icon: fullUrl(A.icon[i]) }));
        (P.wins ||= {})[key] = openBuilds(S, F.builds, item, (i) => F.builds.hero[i]).all;

    }
    const W = F.weeks, who = F.people;
    // pages count the weeks and never read when one starts, nor the wins in it
    P.weeks = { starts: W.picks.map(() => null), picks: W.picks, heroes: Object.fromEntries(W.hero.map((id, i) => [id, W.games[i].map((g) => [g])])) };
    P.players = rowsOf(who.id, (i) => ({ account_id: who.id[i], name: who.name[i], dlns: !!who.dlns[i], e6: !!who.e6[i], games: who.games[i], wins: who.wins[i], heroes: who.heroes[i].map((h) => [h]) }));
    P.recent = openMatches(F.matches);

}


// matches as they went in; the account of a player who isn't a pro was left out
function openMatches(F) {

    const ids = walked(F.id), times = walked(F.t);
    let at = 0;
    const team = (n) => Array.from({ length: n }, () => {

        const i = at++, who = F.who[i] - 1;
        return { h: F.hero[i], a: who < 0 ? null : F.people.id[who], e6: !!F.e6[i], dl: who >= 0 && !!F.people.dl[who], name: who < 0 ? null : F.people.name[who], k: F.k[i], de: F.de[i], as: F.as[i], nw: F.nw[i] };

    });
    return ids.map((id, i) => ({ id, t: times[i], d: F.d[i], avg: F.avg[i], win: TEAMS[F.win[i]] ?? null, teams: [team(F.first[i]), team(F.second[i])] }));

}
