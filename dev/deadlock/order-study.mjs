// Do buy times against the same build order tell losers from winners? For each player in a folder of
// real matches (fetch-study.mjs), their first big items are held against players of the hero at the
// match's rank who bought them in the same order (core.js orderTimes, the Souls tab's baseline), and
// this prints how often winners and losers come out late or early, by item position and by margin.
// The API's answers are kept in <folder>/order-cache.json, so a rerun asks only for what is new.
//
//   NODE_USE_ENV_PROXY=1 node dev/deadlock/order-study.mjs <folder> [items = 3] [matches = all] [--shares]
//
// --shares also asks, per item, how many of those players had it by the buy's time (the Souls tab's
// marks: soonest or latest quarter), one more lookup per item.
//
// Matches are taken in turn from each rank band, so a limit keeps the bands even. About 30 lookups a
// match at 1 to 4 s each: 60 matches take about 20 minutes the first time.

import fs from "node:fs";
import path from "node:path";
import {gunzipSync} from "node:zlib";
import {fileURLToPath, pathToFileURL} from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, "../..");
const load = (f) => import(pathToFileURL(path.join(site, "deadlock", f)));
const {econOf, matchBadge, timing, LANE_BIG, analyseMatch} = await load("analysis.js");
const {orderTimes, rivalsOf, RANK_GROUPS, ORDER_DAYS} = await load("core.js");
const {BALANCE_PATCH} = await load("guides.js");

const folder = process.argv[2];
if(!folder) {

    console.error("usage: node dev/deadlock/order-study.mjs <folder> [items]");
    process.exit(1);

}
const ITEMS = Number(process.argv[3]) || 3;
const MAX = Number(process.argv[4]) || Infinity;
const SHARES = process.argv.includes("--shares");
const read = (f) => fs.readFileSync(path.join(folder, f));
const S = JSON.parse(read("snapshot.json").toString("utf8"));
const index = JSON.parse(read("samples/index.json").toString("utf8"));
const cacheFile = path.join(folder, "order-cache.json");
const cache = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, "utf8")) : {};
let asked = 0;


// The page's API client, cut down: GET with the query in the address, answers kept in the cache.
function query(params) {

    const q = new URLSearchParams();
    for(const [k, v] of Object.entries(params)) {

        if(v == null)
            continue;
        if(v && typeof v === "object" && !Array.isArray(v) && v.each)
            v.each.forEach((x) => q.append(k, x));
        else
            q.set(k, Array.isArray(v) ? v.join(",") : String(v));

    }
    return q.toString();

}
const api = {

    async get(p, params) {

        const key = `${p}?${query(params)}`;
        if(key in cache)
            return cache[key];
        for(let i = 0; i < 3; i++) {

            try {

                const r = await fetch("https://api.deadlock-api.com" + key, {headers: {"user-agent": "Mozilla/5.0"}, signal: AbortSignal.timeout(60000)});
                if(r.ok) {

                    asked++;
                    return (cache[key] = await r.json());

                }
                if(r.status < 500 && r.status !== 429)
                    return (cache[key] = null);

            }
            catch {}
            await new Promise((ok) => setTimeout(ok, 2000 * (i + 1)));

        }
        return null;

    },

};

const since = Math.max(Math.floor(Date.now() / 1000) - ORDER_DAYS * 86400, Math.floor(Date.parse(BALANCE_PATCH) / 1000));
const rows = []; // one per player and item: {won, pos, off, usual, n, band}
const players = []; // one per player: {won, offs: [off or null per position]}
let n = 0;
// one match from each band in turn
const bands = Object.values(Object.groupBy(index.matches, (m) => m.band || ""));
const order = [];
for(let i = 0; order.length < index.matches.length; i++)
    bands.forEach((b) => b[i] && order.push(b[i]));
for(const entry of order.slice(0, MAX)) {

    const meta = JSON.parse(gunzipSync(read(`samples/${entry.file}`)).toString("utf8"));
    const mi = meta.match_info;
    const badge = matchBadge(mi);
    const group = RANK_GROUPS.find((g) => g.key !== "all" && badge >= g.min && badge <= g.max);
    if(!group)
        continue;
    const A = analyseMatch(mi, {});
    const E = econOf(mi, {itemCost: (id) => S.assets.items[id]?.cost ?? null, gone: Object.fromEntries((A?.left || []).map((x) => [x.slot, x.t]))});
    if(!E)
        continue;
    await Promise.all(E.players.map(async (P) => {

        if(P.left)
            return;
        const won = P.team === E.won;
        const big = P.items.filter((x) => (x.cost || 0) >= LANE_BIG).slice(0, ITEMS);
        if(!big.length)
            return;
        const o = await orderTimes(api, {hero: P.hero_id, buys: big, rivals: rivalsOf(S.general, P.hero_id, group), group, since, limit: 3, shares: SHARES});
        const offs = big.map((x, i) => (o[i]?.usual ? x.t - o[i].usual : null));
        big.forEach((x, i) => o[i] && rows.push({won, pos: i, off: offs[i], usual: o[i].usual, n: o[i].n, band: group.key, share: o[i].share, mark: timing(x.t, o[i].usual), qmark: timing(x.t, o[i].usual, o[i].share)}));
        players.push({won, offs, marks: big.map((x, i) => (o[i] ? timing(x.t, o[i].usual) : null)), qmarks: big.map((x, i) => (o[i]?.share != null ? timing(x.t, o[i].usual, o[i].share) : null))});

    }));
    if(++n % 10 === 0) {

        fs.writeFileSync(cacheFile, JSON.stringify(cache));
        console.error(`${n} matches, ${asked} lookups asked`);

    }

}
fs.writeFileSync(cacheFile, JSON.stringify(cache));

const pct = (a, f) => (a.length ? `${Math.round((100 * a.filter(f).length) / a.length)}%` : "-");
const med = (a) => {

    const s = a.filter((x) => x != null).sort((x, y) => x - y);
    return s.length ? Math.round(s[Math.floor(s.length / 2)]) : null;

};
const lift = (a, f) => {

    const w = a.filter((x) => x.won), l = a.filter((x) => !x.won);
    const pw = w.filter(f).length / (w.length || 1), pl = l.filter(f).length / (l.length || 1);
    return `${pct(w, f)} / ${pct(l, f)}  lift ${pw ? (pl / pw).toFixed(1) : "-"}`;

};

console.log(`${n} matches, ${players.length} players, ${rows.length} items with a same-order time (${asked} new lookups)`);
for(let i = 0; i < ITEMS; i++) {

    const r = rows.filter((x) => x.pos === i);
    const tried = players.filter((p) => p.offs.length > i).length;
    console.log(`\nbig item ${i + 1}: usual time found for ${r.length} of ${tried}`);
    console.log(`  median off: winners ${med(r.filter((x) => x.won).map((x) => x.off))} s, losers ${med(r.filter((x) => !x.won).map((x) => x.off))} s`);
    console.log(`  marked late (page rule):  ${lift(r, (x) => x.mark.late)}`);
    console.log(`  marked early (page rule): ${lift(r, (x) => x.mark.early)}`);
    for(const m of [120, 180, 300])
        console.log(`  ${m / 60}+ min late:            ${lift(r, (x) => x.off >= m)}`);
    const q = r.filter((x) => x.share != null);
    if(q.length) {

        console.log(`  with a share (${q.length}): median share winners ${med(q.filter((x) => x.won).map((x) => x.share * 100))}%, losers ${med(q.filter((x) => !x.won).map((x) => x.share * 100))}%`);
        console.log(`  latest quarter:          ${lift(q, (x) => x.qmark.late)}`);
        console.log(`  soonest quarter:         ${lift(q, (x) => x.qmark.early)}`);
        console.log(`  latest tenth:            ${lift(q, (x) => x.share >= 0.9)}`);

    }

}
console.log("\nper player, any of the looked-up items:");
console.log(`  late (page rule): ${lift(players, (p) => p.marks.some((m) => m?.late))}`);
if(SHARES)
    console.log(`  latest quarter:   ${lift(players, (p) => p.qmarks.some((m) => m?.late))}`);
for(const m of [120, 180, 300])
    console.log(`  ${m / 60}+ min late:     ${lift(players, (p) => p.offs.some((o) => o != null && o >= m))}`);
for(const g of RANK_GROUPS.filter((x) => x.key !== "all")) {

    const r = rows.filter((x) => x.band === g.key && x.pos === 0);
    if(r.length)
        console.log(`  first big item 2+ min late, ${g.label || g.key}: ${lift(r, (x) => x.off >= 120)}  (n ${r.length})`);

}
