// The hourly job and the match analysis without network or browser (a few seconds):
//   1. starts the fake API (mock-api.mjs, made-up numbers),
//   2. runs deadlock/compile.mjs against it twice (fresh, then an hourly update),
//   3. reads hand-made matches and games whose story is known with the page's own analysis (deadlock/next/match/, next/data/).
//
//   node dev/deadlock/smoke.mjs

import {spawn, spawnSync} from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {code, load} from "./code.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, "../..");
const out = fs.mkdtempSync(path.join(os.tmpdir(), "deadlock-"));
const port = 8790 + Math.floor(Math.random() * 100);
const fail = (msg) => {

    console.error("FAIL:", msg);
    process.exitCode = 1;

};
const expect = (ok, msg) => ok || fail(msg);

const mock = spawn(process.execPath, [path.join(here, "mock-api.mjs"), String(port)], {stdio: "ignore"});
await new Promise((r) => setTimeout(r, 500));

try {

    // 1-2. compile twice: the second run must find nothing new and keep the database
    // the first run reaches the whole fake history (60 days), so the second has nothing to add
    const env = {...process.env, DEADLOCK_API: `http://127.0.0.1:${port}`, DEADLOCK_WIKI: `http://127.0.0.1:${port}/api.php`, PRO_DAYS: "60", BACKFILL_DAYS: "60", NO_PROXY: "127.0.0.1", no_proxy: "127.0.0.1"};
    for(const run of ["first", "second"]){

        const r = spawnSync(process.execPath, [path.join(site, "deadlock/compile.mjs"), "--out", out], {env, encoding: "utf8"});
        const last = r.stdout.trim().split("\n").pop();
        console.log(`compile (${run}):`, last);
        if(r.status !== 0)
            fail(r.stderr);
        if(run === "second" && !/Done: 0 new/.test(last))
            fail("the hourly update downloaded matches again");
        // the pro store: the first run writes every week, an hourly run only the weeks that changed
        const store = r.stdout.match(/Pro store: (\d+) weeks, (\d+) rewritten/);
        if(!store || Number(store[1]) < 8 || (run === "second" && Number(store[2]) > 2))
            fail(`pro store: ${store?.[0] || "no summary"} (expected 8+ weeks, at most 2 rewritten on the hourly run)`);
        // sample matches: the first run adds one, the hourly run keeps it and adds none
        const samples = r.stdout.match(/Samples: (\d+) kept(, added (\d+))?/);
        if(!samples || samples[1] !== "1" || (run === "first") !== !!samples[3])
            fail(`samples: ${samples?.[0] || "no summary"} (expected one added on the first run, none on the second)`);

    }
    // the sample file is the whole metadata, and the index lists it
    {

        const {gunzipSync} = await import("node:zlib");
        const index = JSON.parse(fs.readFileSync(path.join(out, "samples", "index.json"), "utf8"));
        const one = index.matches?.[0];
        const meta = one && JSON.parse(gunzipSync(fs.readFileSync(path.join(out, "samples", one.file))).toString("utf8"));
        if(!meta?.match_info?.players?.length || meta.match_info.match_id !== one.id)
            fail("samples: the stored file is not the match's metadata");
        // the fake match's last path starts 30 s late: lined up with that hero's deaths, the rest stay on time
        const {tracksOf} = code;
        const who = meta.match_info.players.map((p) => ({player_slot: p.player_slot, deaths: (p.death_details || []).map((d) => ({t: d.game_time_s}))}));
        const tr = tracksOf(meta.match_info.match_paths, who);
        const last = tr.get(12), lastDeaths = who.find((p) => p.player_slot === 12).deaths.length;
        if(lastDeaths >= 3 ? last.shift !== -6 || !last.ok || last.matched !== lastDeaths : last.ok && lastDeaths >= 2)
            fail(`paths: the late path is not lined up with its deaths ${JSON.stringify({...last, path: undefined})}, ${lastDeaths} deaths`);
        if([...tr].some(([slot, k]) => slot !== 12 && k.deaths && (!k.nominal || k.matched !== k.deaths)))
            fail("paths: a path on time was moved");

    }

    // times round to the second before splitting: the API's averages have fractions (1259.7 s is 21:00, not 20:60)
    const {mmss} = await load("next/papers/file/parts.js");
    for(const [s, want] of [[1259.7, "21:00"], [59.5, "1:00"], [0, "0:00"], [-30, "-0:30"], [null, "–"]])
        if(mmss(s) !== want)
            fail(`mmss(${s}) gave ${mmss(s)}, not ${want}`);

    // the weekly files give back exactly the matches that went in, and an old single-file database moves over
    const {encodeWeek, decodeWeek, loadStore, saveStore} = await load("store.js");
    const kept = await loadStore(out);
    const sample = Object.values(kept.db.matches).sort((x, y) => x.id - y.id).slice(0, 300);
    if(!sample.length || JSON.stringify(decodeWeek(JSON.parse(JSON.stringify(encodeWeek(sample))))) !== JSON.stringify(sample))
        fail("pro store: a week does not decode to the matches that were stored");
    const old = fs.mkdtempSync(path.join(os.tmpdir(), "deadlock-old-"));
    fs.writeFileSync(path.join(old, "pro-db.json"), JSON.stringify(kept.db));
    const moved = await loadStore(old);
    await saveStore(old, moved.db, moved);
    if(Object.keys((await loadStore(old)).db.matches).length !== Object.keys(kept.db.matches).length)
        fail("pro store: the old pro-db.json was not moved into weekly files");
    fs.rmSync(old, {recursive: true, force: true});

    const snap = JSON.parse(fs.readFileSync(path.join(out, "snapshot.json"), "utf8"));
    // the snapshot is the page's first download: rates and averages are cut to 5 decimals
    if(/\d\.\d{6,}/.test(fs.readFileSync(path.join(out, "snapshot.json"), "utf8")))
        fail("snapshot: numbers with more than 5 decimals (the trim in compile.mjs is gone)");
    for(const k of ["e6", "dlns", "pro"]){

        const c = snap.pro.cohorts[k];
        if(!c.matches || !c.heroes.length || (k === "pro" ? !Object.keys(c.builds || {}).length : c.builds))
            fail(`pro cohort ${k} is empty, or keeps build paths no page reads (only "pro" has them)`);

    }
    if(Object.keys(snap.assets.items).some((id) => Number(id) >= 1900))
        fail("unreleased, tier 5 or ability entries were kept as items");
    const h1 = snap.assets.heroes[1];
    if(!h1.slug || h1.abilities?.length !== 4 || !snap.assets.abilities[h1.abilities[0]] || h1.tags.join() !== "Initiator")
        fail("hero assets have no slug, abilities or clean tags");
    const b = Object.values(snap.pro.cohorts.pro.builds)[0];
    if(!Array.isArray(b.path) || !b.spikes || !b.situational?.length)
        fail("pro builds have no path or spikes");
    const G = snap.general;
    if(!G.items.some((i) => i.wr_early != null))
        fail("items have no early vs late split");
    if(!G.groups.all.heroes[0].avg?.nw)
        fail("heroes have no per-match averages");
    if(!G.hero_items?.[1]?.length || !G.lengths?.heroes?.[1] || G.trend?.days?.length !== 28 || !G.patch?.title)
        fail("per-hero items, match length, trend or latest patch missing");
    if(!snap.pro.recent[0].teams[0][0].nw)
        fail("the pro match feed has no souls");
    // big item timings by rank: Eternus lobbies (the fake API makes them 3 min sooner) are used for
    // an Eternus match, all ranks when the match has no badge, and only items of 3,000+ souls are kept
    {

        const {itemTimeAt} = await load("core.js");
        const [hero, list] = Object.entries(G.item_times?.eternus || {})[0] || [];
        const item = list?.[0]?.[0];
        const all = item && itemTimeAt(G, hero, item, null), ete = item && itemTimeAt(G, hero, item, 114);
        if(!item || all - ete !== 180)
            fail(`item timings by rank: ${item ? `all ${all}, Eternus ${ete}` : "none in the snapshot"}`);
        if(Object.values(G.item_times).some((t) => Object.values(t).flat().some(([id]) => !((snap.assets.items[id]?.cost || 0) >= 3000))))
            fail("item timings by rank keep items under 3,000 souls");

    }
    // older pro matches: the database reaches back past 30 days, with weekly picks
    if(!snap.pro.ranges?.["30"]?.cohorts?.pro?.heroes?.length || (snap.pro.weeks?.starts?.length || 0) < 5)
        fail("no 30-day pro tables or weekly picks from the older matches");
    const arts = Object.values(snap.assets.items).filter((it) => it.art);
    if(arts.length !== 10 || !arts.every((it) => it.art.startsWith("https://cdn.deadlock.wiki/")))
        fail(`wiki item pictures: ${arts.length} found, expected 10`);
    // the wiki's Items page names some icons "<item> (item).png"; those must win
    if(!arts.some((it) => it.art.endsWith("Test_Item_3_(item).png")))
        fail("wiki item pictures: the Items page's own file was not used");

    // the map's numbers
    {

        const {MAP, toBoard} = await load("next/data/mapdata.js"), back = toBoard({x: MAP.frame.ox, y: 0});
        expect(MAP.ground.length === MAP.rows && MAP.ground.every((r) => r.length === MAP.cols && /^[0-4]+$/.test(r)) && MAP.base[0].y > MAP.base[1].y,
            "map data: ground rows are malformed, or team 0 does not spawn at the bottom");
        expect(isFinite(back.x) && isFinite(back.y), "map data: toBoard gives no number");

    }
    // 3. what the match's paper says of a match besides the numbers (papers/match/words.js), as text
    const {notesOf, factsOf} = await load("next/papers/match/words.js");
    const says = (G) => notesOf(G, {at: (t) => mmss(t), team: (t) => ["Hidden King", "Archmother"][t]}).map((n) => n.body).join(" ");
    // the match analysis on a hand-made match whose story is known:
    // even until 15:00, then Hidden King wins a 4-for-1 fight at 15:50 and takes a Walker at 16:40
    const {analyseMatch, respawnAt, objectiveName} = code;

    // the Souls tab's numbers (econOf): a 30-minute match, six players a side, net worth growing at a
    // known pace; player 0 of team 0 earns 600 a minute to 9:00 then 300, the others 500 throughout
    {

        const {econOf} = code;
        const pace = (j, t) => (j === 0 ? (t <= 540 ? t * 10 : 5400 + (t - 540) * 5) : t * (500 + j) / 60);
        const ps = Array.from({length: 12}, (_, j) => ({
            player_slot: j + 1, account_id: 100 + j, hero_id: j + 1, team: j < 6 ? 0 : 1, assigned_lane: [1, 4, 6][j % 3],
            stats: [180, 360, 540, 720, 900, 1200, 1500, 1800].map((t) => ({time_stamp_s: t, net_worth: Math.round(pace(j, t))})),
            items: [{item_id: 1, game_time_s: 300}, {item_id: 2, game_time_s: 900}, {item_id: 3, game_time_s: 1000}, {item_id: 4, game_time_s: 1300}],
        }));
        for(const p of ps)
            p.abandon_match_time_s = 0; // as real metadata: 0 for everyone who stayed
        ps[11].abandon_match_time_s = 1000;
        const usual = {1: 280, 2: 1000, 3: 600, 4: null};
        const E = econOf({duration_s: 1800, winning_team: 1, players: ps}, {itemTime: (h, i) => usual[i], itemCost: (i) => i * 1000});
        const P0 = E.players[0];
        expect(E.stretches.length === 3 && Math.abs(P0.rates[0] - 600) < 1 && Math.abs(P0.rates[1] - 300) < 1 && Math.abs(P0.rates[2] - 300) < 1, "souls tab: souls a minute by stretch are wrong");
        expect(Math.abs(P0.whole - (5400 + 1260 * 5) / 30) < 1, "souls tab: the whole game does not read the same samples as the stretches");
        expect(P0.place[0] === 1 && P0.mark[0] === "up" && P0.place[1] === 11 && P0.mark[1] === "down", "souls tab: lobby places or their marks are wrong");
        // the player who left at 16:40 has no number for the stretches after, and isn't placed in them
        const gone = E.players[11];
        expect(gone.rates[0] != null && gone.rates[1] == null && gone.rates[2] == null && gone.whole == null && E.counted[1] === 11, "souls tab: a player who left is judged after leaving");
        expect(E.players.find((P) => P.slot === 12).place[1] == null && E.won === 1, "souls tab: leaver placed, or the winner is wrong");
        // buy times: 20 s off is on time, 400 s early and 100 s early (over a tenth of 1000) are marked, no usual time no mark
        const [a, b, c, d] = P0.items;
        expect(!a.early && !a.late && a.off === 20 && b.early && b.off === -100 && c.late && c.off === 400 && d.off == null && !d.late, "souls tab: buy times against the usual ones are wrong");
        expect(E.players.every((P) => P.line[0][0] === 0 && P.line.length === 9), "souls tab: lines don't start at 0:00 or miss samples");
        // a game that ended at 21:30 has no 20:00-on stretch (too short to read)
        const short20 = econOf({duration_s: 1290, players: ps.map((p) => ({...p, abandon_match_time_s: undefined, stats: p.stats.filter((x) => x.time_stamp_s <= 1290)}))});
        expect(short20.stretches.length === 2 && short20.players[0].rates.length === 2, "souls tab: a stretch too short to read is kept");
        expect(econOf({players: [ps[0]]}) === null, "souls tab: one player is not a match");
        expect(E.players.filter((P) => P.left == null).length === 11 && E.players.every((P) => P.slot === 12 || P.rates.every((r) => r != null)), "souls tab: abandon time 0 is read as having left");
        // buy times against the same build order (orderQuery / orderTimes): earlier big items must come
        // first, the hero's other usual items after, never more pairs than the API takes, and a thin or
        // failed lookup gives no usual time (never the mixed average)
        const {orderQuery, orderTimes, ORDER_PAIRS, ORDER_MIN} = await load("core.js");
        const grp = {key: "mid", min: 71, max: 96};
        const oq = orderQuery(7, [11, 12], 13, [13, 11, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30], grp, 1000);
        expect(oq.include_item_ids.join() === "11,12,13" && oq.item_order.each.length === ORDER_PAIRS && oq.item_order.each[0] === "11,13" && oq.item_order.each[1] === "12,13" &&
            oq.item_order.each[2] === "13,21" && !oq.item_order.each.includes("13,13") && !oq.item_order.each.includes("13,11") && oq.hero_ids === 7 && oq.min_average_badge === 71, "buy order: the same-order query is wrong");
        const fake = {get: async (_, q) => (q.include_item_ids.at(-1) === 2 ? [{item_id: 2, matches: ORDER_MIN - 1, avg_buy_time_s: 700}] : q.include_item_ids.at(-1) === 3 ? Promise.reject(new Error("504")) : [{item_id: 9, matches: 999, avg_buy_time_s: 1}, {item_id: q.include_item_ids.at(-1), matches: 500, avg_buy_time_s: 610.4}])};
        const ot = await orderTimes(fake, {hero: 7, buys: [{id: 1}, {id: 2}, {id: 3}, {id: 4}], rivals: [], group: grp, since: 0});
        expect(ot[0]?.usual === 610 && ot[0].n === 500 && ot[1] === null && ot[2] === null && ot[3]?.usual === 610, "buy order: thin or failed lookups are not left empty");
        // with shares: a second lookup with max_bought_at_s at the buy's own time gives the fraction who
        // had it by then, and the mark comes from that fraction, not from the (late-sitting) average
        const fake2 = {get: async (_, q) => [{item_id: q.include_item_ids.at(-1), matches: q.max_bought_at_s ? (q.max_bought_at_s < 600 ? 100 : 450) : 500, avg_buy_time_s: 700}]};
        const os = await orderTimes(fake2, {hero: 7, buys: [{id: 1, t: 500.4}, {id: 2, t: 650}], rivals: [], group: grp, since: 0, shares: true});
        const {timing} = code;
        const t1 = timing(500, os[0]?.usual, os[0]?.share), t2 = timing(650, os[1]?.usual, os[1]?.share), t3 = timing(650, 700, 0.5);
        expect(os[0]?.share === 0.2 && os[1]?.share === 0.9 && t1.early && !t1.late && t2.late && !t2.early && !t3.early && !t3.late && ot[0]?.share === null, "buy order: shares or the marks from them are wrong");
        // a rare pickup (99) leaves the items after it thin, since each asks for buyers of it too: orderTimesKept
        // asks for them again without it, keeps 99 empty and keeps what the first round found
        const {orderTimesKept} = await load("core.js");
        let asked = 0;
        const fake3 = {get: async (_, q) => (asked++, [{item_id: q.include_item_ids.at(-1), matches: q.include_item_ids.includes(99) ? 5 : 500, avg_buy_time_s: 100 * q.include_item_ids.length}])};
        const ok3 = await orderTimesKept(fake3, {hero: 7, buys: [{id: 11}, {id: 99}, {id: 12}, {id: 13}], rivals: [], group: grp, since: 0});
        expect(ok3[0]?.usual === 100 && ok3[1] === null && ok3[2]?.usual === 200 && ok3[3]?.usual === 300 && asked === 6, `buy order: a rare pickup still blanks the items after it (${JSON.stringify(ok3)}, ${asked} lookups)`);
        asked = 0;
        const fake4 = {get: async (_, q) => (asked++, [{item_id: q.include_item_ids.at(-1), matches: 500, avg_buy_time_s: 600}])};
        expect((await orderTimesKept(fake4, {hero: 7, buys: [{id: 11}, {id: 12}], rivals: [], group: grp, since: 0})).every(Boolean) && asked === 2, "buy order: lookups repeated when nothing was thin");
        const noAvg = econOf({duration_s: 1800, players: ps}, {itemCost: (i) => i * 1000});
        expect(noAvg.players.every((P) => P.items.every((x) => x.usual == null && !x.early && !x.late)), "souls tab: buy times have a usual time without a same-order lookup");
        // the match's rank (matchBadge): Valve's average when there; else the team averages, else the
        // players' ranks, averaged on the flat rank scale (badges skip 7 to 9)
        const {matchBadge} = code;
        const ranked = (badges) => ({players: badges.map((b) => ({player_rank_data: {initial_display_rank: b}}))});
        expect(matchBadge({...ranked([105]), average_badge: 92}) === 92, "match rank: Valve's average_badge not used");
        expect(matchBadge({...ranked([105]), average_badge_team0: 0, average_badge_team1: 0}) === 105, "match rank: team averages of 0 not skipped");
        expect(matchBadge({average_badge_team0: 106, average_badge_team1: 112}) === 111, "match rank: team averages not on the flat scale");
        // the first real sample: Valve's own average is 113, a plain mean of the badges gives 112
        expect(matchBadge(ranked([116, 113, 115, 106, 114, 114, 116, 114, 105, 105, 115, 113])) === 113, "match rank: the real sample's rank is not 113");
        expect(matchBadge(ranked([106, 111])) === 111 && matchBadge(ranked([106, 106, 111])) === 106, "match rank: a mean across tiers lands on no rank");
        expect(matchBadge(ranked([0, 0, 110, 0])) === 0 && matchBadge({}) === 0 && matchBadge(ranked([0, 0, 96])) === 96, "match rank: unranked players or no rank counted");
        // samples that stop at 25:00 of a 30:00 game: the final net worth closes the line at 30:00, but
        // not for a player who left
        const early = econOf({duration_s: 1800, players: ps.map((p, j) => ({...p, net_worth: 20000 + j, stats: p.stats.filter((x) => x.time_stamp_s <= 1500)}))});
        const e0 = early.players[0];
        expect(e0.line[e0.line.length - 1][0] === 1800 && e0.line[e0.line.length - 1][1] === 20000 && Math.abs(e0.whole - 20000 / 30) < 1 && early.players[11].line[early.players[11].line.length - 1][0] === 1500, "souls tab: the final net worth does not close the line, or closes a leaver's");
        // the lanes card (lanesOf): two heroes a side in two lanes, samples at 6:00 and 12:00 (9:00 read
        // between them), tier 3 is 3,200 souls
        const {lanesOf, LANE_BIG} = code;
        const cost = {1: 800, 2: 1600, 3: 3200, 4: 6400};
        const laner = (slot, team, lane, nw, buys, deaths = []) => ({player_slot: slot, account_id: slot, hero_id: slot, team, assigned_lane: lane,
            stats: [{time_stamp_s: 360, net_worth: nw - 1000, creep_kills: 20, possible_creeps: 30, denies: 2}, {time_stamp_s: 720, net_worth: nw + 1000, creep_kills: 40, possible_creeps: 50, denies: 6}],
            items: buys.map(([id, t]) => ({item_id: id, game_time_s: t})), death_details: deaths.map((t) => ({game_time_s: t}))});
        const lanes = lanesOf({players: [
            laner(1, 0, 1, 6000, [[1, 100], [3, 600]], [300, 500, 700]), laner(2, 0, 1, 5000, [[3, 700]]),
            laner(3, 1, 1, 5500, [[2, 200], [3, 650]]), laner(4, 1, 1, 5000, [[4, 900]]),
            laner(5, 0, 4, 5000, [[3, 800]]), laner(6, 1, 4, 5000, [[3, 820]]),
            laner(7, 0, 6, 5000, []), laner(8, 1, 6, 5000, [[3, 500]]),
            laner(9, 0, 9, 5000, [[3, 500]]),
            {...laner(10, 1, 4, 9000, [[3, 100]]), stats: [{time_stamp_s: 360, net_worth: 3000}]},
        ]}, {itemCost: (i) => cost[i] ?? null, itemTime: (h, i) => (i === 3 ? 640 : null)});
        const yellow = lanes.find((x) => x.lane === 1), blue = lanes.find((x) => x.lane === 4), green = lanes.find((x) => x.lane === 6);
        const h1 = yellow.heroes.find((H) => H.slot === 1);
        expect(LANE_BIG === 3200 && lanes.length === 3 && !lanes.some((x) => x.lane === 9), "lanes: a lane with one side, or samples short of 9:00, not left out");
        expect(yellow.souls[0] === 11000 && yellow.souls[1] === 10500 && yellow.lead === 500 && h1.lh === 30 && h1.possible === 40 && h1.denies === 4, "lanes: souls, last hits or denies not read at 9:00 between samples");
        expect(h1.deaths === 2 && h1.big.id === 3 && h1.big.t === 600 && h1.big.off === -40 && h1.big.usual === 640, "lanes: deaths to 9:00 or the first tier 3 item against its usual time wrong");
        expect(yellow.race.team === 0 && yellow.race.by === 50 && h1.first && !yellow.heroes.find((H) => H.slot === 2).first && !yellow.heroes.find((H) => H.slot === 3).first, "lanes: the side first to tier 3, or its hero, not found");
        expect(blue.heroes.length === 2 && blue.race.team === null && blue.race.by === 20 && !blue.heroes.some((H) => H.first), "lanes: tier 3 items 20 s apart not a tie, or a hero who had no 9:00 sample counted");
        expect(green.race === null && green.heroes.find((H) => H.slot === 7).big === null, "lanes: a side with no tier 3 item still raced");
        expect(lanesOf({players: [{...laner(1, 0, 1, 5000, []), stats: [{time_stamp_s: 600, net_worth: 6000, creep_kills: 10}]}, laner(2, 1, 1, 5000, [])]})[0].heroes[0].possible === null, "lanes: last hits share shown without possible_creeps");
        // Valve's accolades (awardsOf): tiers 1 to 3 from -1..2, best first, Valve's order kept in a tie,
        // unknown ids and -1 left out, capped; MVP picks 1 to 3 only
        const {awardsOf, mvpOf} = code;
        const acc = (id, v, t) => ({accolade_id: id, accolade_stat_value: v, accolade_threshold_achieved: t});
        const aw = awardsOf({accolades: [acc(1, 5, 0), acc(24, 9000, 2), acc(99, 1, 2), acc(28, 40, 1), acc(11, 119, -1), acc(2, 9, 0), acc(3, 100, 1), acc(4, 2, 0), acc(6, 1, 0)]});
        expect(aw.map((a) => a.id + ":" + a.tier).join() === "24:3,28:2,3:2,1:1,2:1" && aw[0].name === "Ability damage" && aw[0].value === 9000, "accolades: tiers, order, unknown or unearned ids, or the cap wrong");
        expect(awardsOf({}).length === 0 && awardsOf({accolades: [acc(15, 1, 0)]})[0].tier === 1 && awardsOf({accolades: [acc(15, 1, 3)]}).length === 0, "accolades: no list, first blood, or a tier past 3 wrong");
        expect(mvpOf({mvp_rank: 1}) === 1 && mvpOf({mvp_rank: 3}) === 3 && mvpOf({mvp_rank: 0}) === null && mvpOf({mvp_rank: 4}) === null && mvpOf({}) === null, "mvp: Valve's picks not read as 1 to 3 only");

    }
    const rate = (j, t) => {

        if(j === 0 && t < 540)
            return 7; // the yellow lane hero falls behind in lane
        if(j < 6 && t >= 900 && t < 1080)
            return 10 + 6000 / 6 / 180;
        return 10;

    };
    const nwAt = (j, t) => {

        let n = 0;
        for(let s = 0; s < t; s += 10)
            n += rate(j, s) * Math.min(10, t - s);
        return n;

    };
    const DEATHS = {6: [[700, 20]], 7: [[950, 40]], 8: [[955, 40]], 9: [[960, 40]], 10: [[962, 40], [1500, 60]], 11: [[1505, 60]], 1: [[958, 40]]};
    const made = {
        duration_s: 1800, winning_team: 0,
        objectives: [{team: 1, team_objective_id: 5, destroyed_time_s: 1000}],
        // a Mid Boss nobody fought over, with Archmother all up: let go for free
        mid_boss: [{team_claimed: 0, destroyed_time_s: 1400}],
        players: Array.from({length: 12}, (_, j) => {

            const ds = DEATHS[j] || [];
            const stats = Array.from({length: 10}, (_, k) => {

                const t = (k + 1) * 180;
                const dead = ds.filter(([d]) => d <= t).length;
                return {time_stamp_s: t, net_worth: nwAt(j, t), deaths: dead, gold_death_loss: dead * 200, creep_kills: t / 10, gold_neutral_creep: t * 3, gold_lane_creep: t * 4};

            });
            return {player_slot: j + 1, team: j < 6 ? 0 : 1, hero_id: j + 1, assigned_lane: [1, 1, 4, 4, 6, 6][j % 6], net_worth: nwAt(j, 1800), stats,
                death_details: ds.map(([t, dur]) => ({game_time_s: t, death_duration_s: dur, killer_player_slot: 1}))};

        }),
    };
    const A = analyseMatch(made);
    const P = (slot) => A.players.find((x) => x.slot === slot);
    const has = (slot, key) => P(slot).mistakes.some((m) => m.key === key);
    expect(A.turn && A.turn.from === 900 && A.turn.to === 1080 && A.turn.kind === "fight-objective", `analysis: wrong turning point ${JSON.stringify(A.turn && {from: A.turn.from, to: A.turn.to, kind: A.turn.kind})}`);
    expect(A.turn.fights[0]?.lost.join() === "1,4" && A.turn.sure === "sure", "analysis: the deciding fight is not 4 for 1");
    expect(A.fightsWon[0].won === 2 && A.fightsWon[0].converted === 1 && A.fightsWon[1].won === 0, `analysis: fights won or turned into objectives are miscounted ${JSON.stringify(A.fightsWon)}`);
    expect(P(7).picks?.n === 1 && !has(7, "picked") && !has(7, "lost-fights"), "analysis: a lone death is not a pick, or is still marked as a mistake (retired Dec 22)");
    // heroes up when objectives fell: at 16:40 slot 11 (index 10) is still dead, slot 2 back up
    expect(A.objectives[0].alive?.join() === "6,5", `analysis: heroes up at the Walker are wrong ${A.objectives[0].alive}`);
    expect(A.freeBoss.length === 1 && A.freeBoss[0].by === 0 && A.freeBoss[0].alive.join() === "6,6", `analysis: the uncontested Mid Boss is not found ${JSON.stringify(A.freeBoss)}`);
    // objective damage (retired as a mistake Dec 22: a team's objective damage is close to the result): the
    // case is still found for the study (slot 3 barely hit structures while its teammates did; slot 9's team
    // did nothing; a hero whose typical player hits little isn't found), and never shown as a mistake
    const withObj = (dmgOf, dists) => analyseMatch({...made, players: made.players.map((p, j) => ({...p, stats: p.stats.map((x) => ({...x, boss_damage: Math.round(dmgOf(j) * x.time_stamp_s / 1800)}))}))}, {dists});
    const objDmg = (j) => (j === 2 ? 900 : j < 6 ? 9000 : j === 8 ? 100 : 300);
    const objSpread = (mid) => Object.fromEntries([1, 5, 10, 25, 50, 75, 90, 95, 99].map((l) => ["percentile" + l, mid * (0.3 + l / 70)]));
    const oA = withObj(objDmg), oP = (slot) => oA.players.find((x) => x.slot === slot).objLow;
    expect(!oP(3), "analysis: little objective damage judged against teammates alone (anti-predictive on real matches)");
    const tA = withObj(objDmg, Object.fromEntries(Array.from({length: 12}, (_, j) => [j + 1, {boss_damage_per_min: objSpread(300)}]))), tP = (slot) => tA.players.find((x) => x.slot === slot).objLow;
    expect(tP(3) && !tP(1) && !tP(9), "analysis: little objective damage not found for the study, or found where the team didn't push");
    expect(tP(3).soulsShare > 0.9 && tP(3).matesVsEnemy > 1 && tP(3).pct <= 10, `analysis: objective damage study fields are wrong ${JSON.stringify(tP(3))}`);
    expect(!withObj(objDmg, {3: {boss_damage_per_min: objSpread(25)}}).players.find((x) => x.slot === 3).objLow, "analysis: a hero that rarely hits objectives is found");
    expect(!tA.players.some((x) => x.mistakes.some((m) => m.key === "objdmg")) && !A.players.some((x) => x.objLow), "analysis: little objective damage is still marked as a mistake (retired Dec 22), or found without the field");
    expect(/Archmother let Hidden King take the Mid Boss at 23:20/.test(says(A)), "analysis: the uncontested Mid Boss is not on the match page");

    // positions: paths decode between each path's own bounds; slot 7's pick at 11:40 is alone or not
    // depending on where its living teammates stand (game units, 39.37 to the metre)
    const {pathsOf} = code;
    const decode = pathsOf({interval_s: 2, x_resolution: 100, y_resolution: 100, paths: [{player_slot: 1, x_min: -1000, x_max: 1000, y_min: 0, y_max: 500, x_pos: [0, 50, 100], y_pos: [0, 50, 100]}]});
    expect(decode && decode(1, 2).x === 0 && decode(1, 2).y === 250 && decode(1, 4).x === 1000 && decode(1, 9) === null && decode(2, 0) === null, "analysis: match_paths positions decode wrongly");
    expect(pathsOf({interval_s: 1, paths: []}) === null && pathsOf(null) === null, "analysis: empty paths are read as positions");
    // path timing (deadlock-api's notes): samples are lined up with the player's deaths, each of which
    // shows as health dropping to 0 about a sample later. x_pos holds the sample's own index here, so a
    // position tells which sample was read.
    const {tracksOf, timeUseOf: timeUse} = code;
    const who = [{player_slot: 1, deaths: [{t: 100, dur: 20}, {t: 250, dur: 20}, {t: 400, dur: 20}]}];
    const timed = (index, extra = {}) => {

        const health = Array(700).fill(100);
        for(const d of who[0].deaths)
            for(let i = index(d.t) + 1; i < index(d.t) + 21; i++)
                health[i] = 0;
        return {interval_s: 1, x_resolution: 1000, y_resolution: 1, paths: [{player_slot: 1, x_min: 0, x_max: 1000, y_min: 0, y_max: 0,
            x_pos: Array.from({length: 700}, (_, i) => i), y_pos: Array(700).fill(0), health, ...extra}]};

    };
    const nominal = tracksOf(timed((t) => t), who).get(1);
    expect(nominal.nominal && nominal.ok && nominal.matched === 3 && pathsOf(timed((t) => t), who)(1, 200).x === 200, `analysis: a path on time is moved ${JSON.stringify(nominal)}`);
    // at a death the nearest sample may be the first at 0 health: the one before it is where the hero fell
    expect(pathsOf(timed((t) => t), who)(1, 100.6)?.x === 100 && pathsOf(timed((t) => t), who)(1, 110) === null, "analysis: a death's spot is lost when the nearest sample is the first at 0 health");
    const lateP = timed((t) => t - 30), lateT = tracksOf(lateP, who).get(1);
    expect(lateT.shift === -30 && lateT.pace === 1 && lateT.ok && pathsOf(lateP, who)(1, 200).x === 170 && pathsOf(lateP, who)(1, 10) === null, `analysis: a path that starts 30 s late is read from 0:00 ${JSON.stringify(lateT)}`);
    const slowP = timed((t) => Math.round(0.95 * t)), slow = tracksOf(slowP, who).get(1);
    expect(Math.abs(slow.pace - 0.95) < 0.003 && slow.matched === 3 && Math.abs(pathsOf(slowP, who)(1, 500).x - 475) <= 1, `analysis: a path at 95% pace is read at 100% ${JSON.stringify(slow)}`);
    // 0 health without a death (a Rejuvenator revive) gives no position and doesn't move the timing
    const revive = timed((t) => t - 30);
    revive.paths[0].health = revive.paths[0].health.map((v, i) => (i >= 300 && i < 303 ? 0 : v));
    expect(tracksOf(revive, who).get(1).shift === -30 && pathsOf(revive, who)(1, 331) === null && pathsOf(revive, who)(1, 340).x === 310, "analysis: a revive's 0 health is read as a position, or moves the timing");
    // deaths that line up with no drops: the path's timing can't be trusted, so it gives no positions
    const lost = timed((t) => t);
    lost.paths[0].health = Array(700).fill(100).map((v, i) => (i % 97 === 50 ? 0 : v));
    expect(!tracksOf(lost, who).get(1).ok && pathsOf(lost, who)(1, 200) === null, "analysis: a path whose deaths match no health drop still gives positions");
    // without health or without deaths: sample i is second i (as before)
    expect(pathsOf(timed((t) => t - 30, {health: undefined}), who)(1, 200).x === 200 && pathsOf(lateP)(1, 200).x === 200, "analysis: a path without health or deaths is not read from 0:00");
    // time use: a revive's seconds at 0 health count as down, not as farming
    const rv = {interval_s: 1, paths: [{player_slot: 1, health: Array(1201).fill(100).map((v, i) => (i >= 700 && i < 703 ? 0 : v)), combat_type: Array(1201).fill(2)}]};
    const rvT = timeUse(rv, [{player_slot: 1, deaths: []}], 1200).get(1);
    expect(Math.abs(rvT.dead - 3 / 601) < 1e-9 && Math.abs(rvT.npc - 598 / 601) < 1e-9, `analysis: a revive's 0 health counts as time on troopers ${JSON.stringify(rvT)}`);
    const placed = (where, extra = {}) => ({...made, ...extra, match_paths: {interval_s: 1, x_resolution: 20000, y_resolution: 1, paths: made.players.map((p) => ({
        player_slot: p.player_slot, x_min: -10000, x_max: 10000, y_min: 0, y_max: 0, x_pos: Array(1800).fill(10000 + (where[p.player_slot] ?? (p.team ? 0 : -8000))), y_pos: Array(1800).fill(0)}))}});
    // picks are no longer a mistake (Dec 22), but the analysis still sorts them for the study script
    const pick = (G) => G.players.find((x) => x.slot === 7).picks;
    // team 1 stands at 0; slot 7 at 5,000 units (127 m from them)
    const far = analyseMatch(placed({7: 5000}));
    expect(far.paths && pick(far)?.far === 1 && Math.round(pick(far).deaths[0].ally) === 127, `analysis: a pick 127 m from every teammate is not alone ${JSON.stringify(pick(far) && {a: pick(far).deaths[0].ally})}`);
    const close = analyseMatch(placed({7: 1000}));
    expect(pick(close)?.near === 1 && pick(close).far === 0, "analysis: a pick 25 m from a teammate is called alone");
    // with combat_type: the close teammate fighting heroes before the death makes it a small fight;
    // one hitting troopers stood by (slot 7 dies at 950; its closest teammate is slot 8)
    const withCt = (kind) => ({...placed({7: 1000}), match_paths: {...placed({7: 1000}).match_paths, paths: placed({7: 1000}).match_paths.paths.map((p) => ({...p, combat_type: Array(1800).fill(p.player_slot === 8 ? kind : 0)}))}});
    const pFought = pick(analyseMatch(withCt(1))), pIdle = pick(analyseMatch(withCt(2)));
    expect(pFought?.deaths[0].allyFought === true, "analysis: a close teammate fighting heroes is read as standing by");
    expect(pIdle?.deaths[0].allyFought === false, "analysis: a close teammate hitting troopers is read as fighting");
    expect(pick(close).deaths[0].allyFought == null, "analysis: without combat_type a close teammate is said to have fought or not");
    // death_pos wins over the path; a teammate who is dead at the time doesn't count as near
    const byPos = analyseMatch({...placed({7: 0}), players: placed({}).players.map((p) => p.player_slot === 7 ? {...p, death_details: [{game_time_s: 700, death_duration_s: 20, death_pos: {x: 5000, y: 0, z: 0}}]} : p)});
    expect(pick(byPos)?.far === 1, "analysis: death_pos is not used for where a hero died");
    const deadMate = placed({7: 5000, 8: 5000}, {});
    deadMate.players = deadMate.players.map((p) => p.player_slot === 8 ? {...p, death_details: [{game_time_s: 660, death_duration_s: 60}, ...p.death_details]} : p);
    expect(pick(analyseMatch(deadMate))?.far === 1, "analysis: a dead teammate counts as close by");

    // deaths map: the bases at their own ends (team 0 at the bottom, whichever world axis they lie on),
    // deaths on each half, alone, the killer's spot, nothing drawn from time spent dead, no map without paths
    {

        const mapG = placed({});
        mapG.players = mapG.players.map((p) => p.player_slot === 7 ? {...p, account_id: 777, death_details: [{game_time_s: 700, death_duration_s: 20, killer_player_slot: 1,
            death_pos: {x: -7000, y: 0, z: 0}, killer_pos: {x: -7500, y: 0, z: 0}}]} : p);
        // slot 2 stands far past Archmother's base only while dead (958 to 998)
        mapG.match_paths.paths = mapG.match_paths.paths.map((x) => x.player_slot === 2 ? {...x, x_pos: x.x_pos.map((v, i) => (i >= 962 && i < 995 ? 19000 : v))} : x);
        const MA = analyseMatch(mapG), M = MA.map;
        const total = mapG.players.reduce((n, p) => n + p.death_details.length, 0);
        expect(M && M.base && M.base[0].y > M.base[1].y && M.deaths.length === total && M.unplaced === 0, `map: bases or deaths wrong ${JSON.stringify(M && {base: M.base, n: M.deaths.length, total})}`);
        const d7 = M.deaths.find((d) => d.slot === 7);
        expect(d7.enemyHalf === true && d7.alone && d7.kx != null && d7.ky > d7.y, `map: a lone death near the enemy base is not on their half, or the killer's spot is wrong ${JSON.stringify(d7)}`);
        expect(M.deaths.filter((d) => d.slot !== 7).every((d) => d.enemyHalf === false), "map: deaths at a team's own base read as on the enemy's half");
        expect(d7.depth > 0.5 && M.deaths.filter((d) => d.slot !== 7).every((d) => d.depth < 0.5), `map: how deep a death was (own base 0, enemy base 1) is wrong ${d7.depth}`);
        expect(M.base[1].y < 0.2 && M.cells.length && M.cells.every(([, , g]) => g >= 1 && g <= 4), `map: ground walked while dead was drawn, or shades out of range ${M.base[1].y}`);
        expect(M.deaths.every((d) => typeof d.fell === "boolean") && analyseMatch(made).map === null, "map: deaths don't say whether an objective fell, or are placed without positions");
        // a pick on the enemy's half is marked only while the team was clearly behind in souls
        const pick7 = (G) => G.players.find((x) => x.slot === 7).picks;
        const gapAt = (G, t) => { const r = G.lead.filter((x) => x[0] <= t).pop(); return r[1]; };
        // team 1's souls moved by `by` a player from 9:00 on, so the gap at 11:40 (Archmother's lead) is set by the test
        const shifted = (by) => ({...mapG, players: mapG.players.map((p) => p.team ? {...p, stats: p.stats.map((s) => ({...s, net_worth: s.net_worth + (s.time_stamp_s >= 540 ? by : 0)}))} : p)});
        const base = gapAt(MA, 700);
        const behind = analyseMatch(shifted(Math.round((base - 12000) / 6)));
        expect(pick7(behind)?.deep === 1 && pick7(behind).deaths[0].deep >= 11000 && pick7(behind).deaths[0].behind >= 11000 && pick7(behind).deaths[0].theirHalf === true,
            `analysis: a pick on the enemy's half while behind is not marked ${JSON.stringify(pick7(behind) && {deep: pick7(behind).deep, gap: gapAt(behind, 700)})}`);
        const ahead = analyseMatch(shifted(Math.round((base + 12000) / 6)));
        expect(pick7(ahead)?.deep === 0 && !pick7(ahead).deaths[0].deep, "analysis: a pick on the enemy's half while ahead is marked as behind");
        // 3,000 behind is under the 4,000 line
        const little = analyseMatch(shifted(Math.round((base - 3000) / 6)));
        expect(pick7(little)?.deep === 0, `analysis: a small souls gap marks a pick as behind ${gapAt(little, 700)}`);
        // behind, but at its own base: not marked
        const homeG = shifted(Math.round((base - 12000) / 6));
        homeG.players = homeG.players.map((p) => p.player_slot === 7 ? {...p, death_details: [{...p.death_details[0], death_pos: {x: 7000, y: 0, z: 0}}]} : p);
        expect(pick7(analyseMatch(homeG))?.deep === 0, "analysis: a pick on the team's own half is marked as on the enemy's");

    }
    expect(pick(analyseMatch(placed({7: 5000, 8: 5000})))?.near === 1, "analysis: a living teammate next to the pick is not seen");
    expect(pick(A) && pick(A).far === 0 && pick(A).near === 0 && !A.paths, "analysis: a match without positions claims where heroes were");
    // away from a lost fight: Archmother loses 4 for 1 at 15:50-16:02 while slot 12 stands 6,000 units
    // (152 m) from it; Hidden King had 6 there, Archmother 5. Still found (for the study and the count of
    // heroes away in "What decided it"), no longer marked as a mistake (retired Dec 22: it counted the
    // team's lost fights, not where the hero stood)
    const pathOf = (G, slot, fn) => ({...G, match_paths: {...G.match_paths, paths: G.match_paths.paths.map((x) => x.player_slot === slot ? {...x, ...fn(x)} : x)}});
    const awayM = (G, slot = 12) => G.players.find((x) => x.slot === slot).awayFrom;
    const aw = analyseMatch(placed({12: 6000}));
    const aw12 = awayM(aw);
    expect(aw12 && aw12.n === 1 && aw12.list[0].own === 5 && aw12.list[0].foe === 6 && Math.round(aw12.list[0].far) === 152 && aw12.list[0].defending === true && typeof aw12.list[0].behind === "number" && aw.away === 1,
        `analysis: a hero away from a lost fight is not found ${JSON.stringify(aw12)}`);
    // players with nothing to show sit on one line per team (portraits), not a row each
    expect(aw.players.every((x) => !x.mistakes.some((m) => m.key === "away")), "analysis: being away from a lost fight is still marked as a mistake");
    // Archmother's Walker fell at 16:40, 38 s after the fight: the fight came to the team (defending); without it, out on the map
    expect(awayM(analyseMatch({...placed({12: 6000}), objectives: []}))?.list[0].defending === false, "analysis: a fight out on the map is marked as defending");
    expect(!analyseMatch(placed({})).players.some((x) => awayM(analyseMatch(placed({})), x.slot)) && !A.away, "analysis: heroes next to the fight, or a match without positions, count as away");
    expect(!awayM(analyseMatch({...placed({12: 6000}), objectives: [...made.objectives, {team: 0, team_objective_id: 1, destroyed_time_s: 990}]})), "analysis: a hero who was away while the team took a Guardian is flagged");
    // the trade question (study only): Archmother's Walker falls at 16:40 and her team takes the other side's
    // Guardian at 17:00; one of her heroes stands at that Guardian, the rest at the Walker
    {

        const {MAP: M} = await load("next/data/mapdata.js");
        const spot = (team, id) => {

            const o = M.objectives.find((x) => x.team === team && x.id === id);
            return {x: o.x * M.frame.size + M.frame.ox, y: -((o.y / M.aspect) * M.frame.sizeY + M.frame.oy)};

        };
        const walker = spot(1, 5), guardian = spot(0, 1);
        const mine = made.players.filter((p) => p.team).map((p) => p.player_slot), trader = mine[0];
        const G = analyseMatch({...made, objectives: [...made.objectives, {team: 0, team_objective_id: 1, destroyed_time_s: 1020}],
            match_paths: {interval_s: 1, x_resolution: 1, y_resolution: 1, paths: made.players.map((p) => {

                const q = p.player_slot === trader ? guardian : p.team ? walker : {x: 0, y: 0};
                return {player_slot: p.player_slot, x_min: q.x, x_max: q.x, y_min: q.y, y_max: q.y, x_pos: Array(1800).fill(0), y_pos: Array(1800).fill(0)};

            })}});
        const fall = (slot) => G.players.find((x) => x.slot === slot).falls?.list.find((e) => e.t === 1000);
        const t = fall(trader), d = fall(mine[1]);
        expect(t?.away && t.atTrade && t.teamTraded && d && !d.away && !d.atTrade && d.teamTraded && d.far < 5,
            `analysis: a structure fall is not read as away, at a trade or defended ${JSON.stringify({t, d})}`);

    }
    const busy = (kind) => analyseMatch(pathOf(placed({12: 6000}), 12, (x) => ({combat_type: x.x_pos.map((_, i) => kind(i))})));
    expect(!awayM(busy((i) => (i >= 935 && i <= 962 ? 1 : 0))), "analysis: a hero fighting heroes elsewhere counts as away");
    const wave = awayM(busy(() => 2)), camps = awayM(busy(() => 3));
    expect(wave?.list[0].doing === "npc" && camps?.list[0].doing === "neutral", "analysis: what an away hero was doing is misread");
    // a hero who landed one of the fight's kills from afar took part in it
    const sniped = placed({12: 6000});
    sniped.players = sniped.players.map((p) => p.player_slot === 2 ? {...p, death_details: p.death_details.map((d) => ({...d, killer_player_slot: 12}))} : p);
    expect(!awayM(analyseMatch(sniped)), "analysis: a hero who landed a kill in the fight counts as away");
    // walking in from 152 m to 76 m during the fight: late, not away
    const late = awayM(analyseMatch(pathOf(placed({12: 6000}), 12, (x) => ({x_pos: x.x_pos.map((v, i) => (i <= 950 ? v : i >= 962 ? 13000 : 16000 - (i - 950) * 250))}))));
    expect(late?.list[0].came === true && Math.round(late.list[0].far) === 76, `analysis: a hero on the way to a fight is not late ${JSON.stringify(late)}`);
    // back from a death 10 s before the fight: not away
    const respawned = placed({12: 6000});
    respawned.players = respawned.players.map((p) => p.player_slot === 12 ? {...p, death_details: [{game_time_s: 900, death_duration_s: 40}, ...p.death_details]} : p);
    expect(!awayM(analyseMatch(respawned)), "analysis: a hero who just respawned counts as away");
    // late to a fight the team opened (study only): slot 12, 152 m off at 15:50, is late only when its side
    // landed that fight's first kill; at 25 m (in the fight) or 203 m (too far to have been there) never
    {

        const f = aw.fights.find((x) => x.start === 950);
        const opened = 1 - f.list[0].team;
        const lt = aw.players.find((P) => P.slot === 12);
        const l950 = lt.late?.list.find((x) => x.t === 950);
        expect(opened === lt.team ? l950 && Math.round(l950.start) === 152 && l950.came === false : !l950, `analysis: late to a fight the team opened is misread ${JSON.stringify(l950)} opened by ${opened}`);
        // the side that opened it: one of its heroes with no part in the deaths, moved 152 m off the first death
        const idle = aw.players.find((P) => P.team === opened && !f.list.some((d) => d.slot === P.slot || d.killer === P.slot) && !P.gone);
        const spot = f.spots[0].at.x; // the first death (placed() offsets are map units)
        const lt2 = idle && analyseMatch(placed({12: 6000, [idle.slot]: spot + 6000})).players.find((P) => P.slot === idle.slot).late?.list.find((x) => x.t === 950);
        expect(idle && lt2 && Math.round(lt2.start) === 152 && lt2.came === false && lt2.won === (f.winner === opened), `analysis: a hero 152 m off a fight their side opened is not late to it ${idle?.slot} ${JSON.stringify(lt2)}`);
        expect(!analyseMatch(placed({12: 1000})).players.find((P) => P.slot === 12).late?.list.some((x) => x.t === 950) &&
            !analyseMatch(placed({12: 8000})).players.find((P) => P.slot === 12).late?.list.some((x) => x.t === 950), "analysis: a hero in the fight, or too far off, counts as late to it");

    }
    // heroes in each fight: Hidden King had 6 at the 15:50 fight, Archmother 5 (slot 12 away)
    const f950 = aw.fights.find((f) => f.start === 950);
    expect(f950?.size?.join() === "6,5" && analyseMatch(placed({})).fights.find((f) => f.start === 950).size.join() === "6,6" && !A.fights.some((f) => f.size), `analysis: heroes in a fight are miscounted ${f950?.size}`);
    // fights lost a hero short: at 25:00 both Archmother deaths happen where Hidden King stands while
    // the rest of Archmother is 203 m off: 2 against 6, and 15:50 was 5 against 6
    const shortG = placed({12: 6000});
    shortG.players = shortG.players.map((p) => p.player_slot >= 11 ? {...p, death_details: p.death_details.map((d) => d.game_time_s >= 1500 ? {...d, death_pos: {x: -8000, y: 0, z: 0}} : d)} : p);
    const sh = analyseMatch(shortG);
    expect(sh.short?.[1].lost === 2 && sh.short[1].short.map((f) => `${f.own}v${f.foe}/${f.away}`).join() === "5v6/1,2v6/4" && sh.short[0].short.length === 0, `analysis: fights lost a hero short are miscounted ${JSON.stringify(sh.short)}`);
    expect(/Archmother lost both fights after the lanes with fewer heroes there than the enemy: 5 against 6 at 15:50 with 1 away and 2 against 6 at 25:00 with 4 away/.test(says(sh)), "analysis: fights lost a hero short are not on the match page");
    // each of those times opens the board with the short side's heroes that were there marked
    const shSlots = sh.short?.[1].short.map((f) => f.slots.length).join();
    const m2500 = sh.short?.[1].short[1].slots;
    expect(shSlots === "5,2" && m2500.every((x) => sh.players.find((P) => P.slot === x)?.team === 1), `analysis: a fight lost short does not mark the short side's heroes on the board ${shSlots} ${m2500}`);
    expect(!/fewer heroes/.test(says(aw)) && !/fewer heroes/.test(says(analyseMatch(placed({})))) && A.short === null && analyseMatch(placed({})).short[1].short.length === 0, "analysis: one fight lost short, even fights, or no positions make the fewer-heroes note");
    // a death in a lost fight is sorted (for the study) only when the side fought it with fewer heroes;
    // without positions every lost fight is. It is no longer marked as a mistake (retired Dec 22: on two sets
    // of 120 real ranked matches its signal was all fights lost at the team's own structures while behind)
    const lf = (X) => X.players.find((x) => x.slot === 11).fightsLost;
    expect(lf(sh)?.deaths.at(-1).own === 2 && lf(sh).deaths.at(-1).foe === 6 && !lf(analyseMatch(placed({}))) && lf(A),
        `analysis: a lost fight with even numbers is sorted as fought short, or one fought short isn't ${JSON.stringify(lf(sh)?.deaths)}`);
    expect(lf(sh).deaths.every((d) => typeof d.defending === "boolean" && (d.depth == null || isFinite(d.depth))) && [sh, A].every((X) => X.players.every((x) => !x.mistakes.some((m) => m.key === "lost-fights"))),
        "analysis: a lost fight is still marked as a mistake, or its deaths lack where they came");
    const tradedShort = analyseMatch({...shortG, objectives: [...made.objectives, {team: 0, team_objective_id: 1, destroyed_time_s: 1520}]});
    expect(tradedShort.short[1].short.length === 1, "analysis: a fight traded for a Guardian counts as taken short");
    // a player who left (abandon_match_time_s, set ~300 s after they dropped): slot 12 gone from 15:00, so
    // Archmother's later fights were lost a hero short for that reason, not grouping; slot 12 isn't away
    // or judged on farm; the free Mid Boss at 23:20 was 6 up against 5, not let go
    const leftG = {...shortG, players: shortG.players.map((p) => (p.player_slot === 12 ? {...p, abandon_match_time_s: 1200} : p))};
    const lg = analyseMatch(leftG);
    const lgP = lg.players.find((x) => x.slot === 12);
    expect(lg.left.length === 1 && lg.left[0].t === 900 && lg.left[0].team === 1 && lgP.gone === 900, `analysis: a player who left is not found, or at the wrong time ${JSON.stringify(lg.left)}`);
    expect(lg.short[1].short.length === 0 && !lgP.awayFrom && !lgP.mistakes.some((m) => ["farm", "items"].includes(m.key)) && lg.freeBoss.length === 0, `analysis: a player who left is read as away, short of farm, or the Mid Boss as let go ${JSON.stringify({short: lg.short, m: lgP.mistakes.map((m) => m.key), fb: lg.freeBoss})}`);
    expect(/Archmother played a hero short from 15:00, after one of its players left the match/.test(says(lg)) && !/fewer heroes/.test(says(lg)), "analysis: a player who left is not on the match page");
    // the path stops when they disconnect: its end, when before the abandon time, is when they left
    const cut = {...leftG, match_paths: {...leftG.match_paths, paths: leftG.match_paths.paths.map((x) => (x.player_slot === 12 ? {...x, x_pos: x.x_pos.slice(0, 1000), y_pos: x.y_pos.slice(0, 1000)} : x))}};
    expect(analyseMatch(cut).left[0].t === 999, `analysis: a leaver's path end is not used ${JSON.stringify(analyseMatch(cut).left)}`);
    // a Mid Boss killed by one team and claimed by the other
    const stole = analyseMatch({...made, mid_boss: [{team_killed: 1, team_claimed: 0, destroyed_time_s: 1400}]});
    expect(stole.stolen.length === 1 && stole.stolen[0].by === 0 && analyseMatch(made).stolen.length === 0, "analysis: a stolen Mid Boss is not found");
    expect(stole.freeBoss.length === 0 && !/ let /.test(says(stole)), "analysis: a Mid Boss the enemy killed and lost is called let go");
    expect(/Archmother killed the Mid Boss at 23:20 and Hidden King took the Rejuvenator/.test(says(stole)), "analysis: the stolen Mid Boss is not on the match page");
    const fought = analyseMatch({...made, mid_boss: [{team_claimed: 0, destroyed_time_s: 1490}]});
    expect(!fought.freeBoss.length, "analysis: a Mid Boss with a fight around it counts as let go");
    const traded = analyseMatch({...made, mid_boss: [{team_claimed: 0, destroyed_time_s: 1400}], objectives: [...made.objectives, {team: 0, team_objective_id: 6, destroyed_time_s: 1430}]});
    expect(!traded.freeBoss.length, "analysis: a Mid Boss traded for a Walker counts as let go");
    // a Rejuvenator (23:20, Hidden King, ahead) with no structure taken while it lasted (3 min + walk)
    expect(A.rejuv.length === 1 && A.rejuv[0].by === 0 && A.rejuv[0].deaths.join() === "0,2" && A.rejuv[0].sure === "likely" && !A.rejuv[0].against.length, `analysis: an unused Rejuvenator is not found ${JSON.stringify(A.rejuv)}`);
    expect(/Hidden King took the Rejuvenator at 23:20 and no structure fell to them in the 3 minutes it lasted, while none of them died and Archmother died 2 times\./.test(says(A)), "analysis: the unused Rejuvenator is not on the match page");
    expect(traded.rejuv.length === 1 && traded.rejuv[0].against.join() === "Walker" && /Archmother died 2 times and took the Walker\./.test(says(traded)), "analysis: a structure lost while holding the Rejuvenator is not named");
    expect(/in the 3 minutes it lasted, while nobody died\./.test(says({...A, rejuv: [{...A.rejuv[0], deaths: [0, 0]}]})), "analysis: a quiet Rejuvenator window reads wrongly");
    const pushed = (t) => analyseMatch({...made, objectives: [...made.objectives, {team: 1, team_objective_id: 6, destroyed_time_s: t}]});
    expect(!pushed(1600).rejuv.length && pushed(1640).rejuv.length === 1, "analysis: a Walker taken under the Rejuvenator still counts it unused, or one taken long after counts as used");
    expect(!analyseMatch({...made, duration_s: 1550}).rejuv.length, "analysis: a Rejuvenator in the game's last minutes is judged");
    expect(analyseMatch({...made, mid_boss: [{team_claimed: 1, destroyed_time_s: 1400}]}).rejuv[0]?.sure === "maybe", "analysis: an unused Rejuvenator of the team behind is more than Possible");
    const rough = analyseMatch({...made, players: made.players.map((p) => ({...p, death_details: []}))});
    expect(!rough.freeBoss.length && rough.objectives.every((o) => !o.alive), "analysis: heroes up are guessed without death times");
    const twice = analyseMatch({...made, players: made.players.map((p) => p.player_slot === 7 ? {...p, death_details: [{game_time_s: 700, death_duration_s: 20, killer_player_slot: 3}, {game_time_s: 1300, death_duration_s: 30, killer_player_slot: 3}]} : p)});
    expect(twice.players.find((x) => x.slot === 7).picks?.hunter?.hero_id === 3, "analysis: the hero who keeps picking a player off is not found");
    // dying while a Walker or a Guardian fell is not a mistake of its own (two sets of 120 real ranked
    // matches: no signal beyond the death count); the made match's Walker at 16:40 then counts the death
    // as the lost fight it was. The same fall as a Shrine (the base) still counts.
    expect(!has(8, "dead-objective") && !has(11, "dead-objective") && P(11).fightsLost && P(8).mistakes.length === P(8).mistakes.filter((m) => m.key !== "dead-objective").length,
        "analysis: dying while a Walker fell still counts as a mistake");
    const madeB = {...made, objectives: [{team: 1, team_objective_id: 10, destroyed_time_s: 1000}]};
    const AB = analyseMatch(madeB);
    const PB = (slot) => AB.players.find((x) => x.slot === slot);
    const hasB = (slot, key) => PB(slot).mistakes.some((m) => m.key === key);
    expect(hasB(8, "dead-objective") && /Shrine/.test(PB(8).mistakes.find((m) => m.key === "dead-objective").title), "analysis: dying before a Shrine fell is not found");
    expect(PB(11).fightsLost && hasB(11, "dead-objective"), "analysis: a death in a lost fight is not found");
    expect(PB(8).mistakes.find((m) => m.key === "dead-objective").deaths[0].fellAll.length === 1, "analysis: the fall is not kept for the study");
    // a fall counts against a death only when it left the team exactly one hero short (36 real
    // matches: counting every fall flagged 100% of losers and 69% of winners). The Shrine at 16:40, 5 up
    // against 6; one more death on either side changes it.
    const extra = (j, t) => analyseMatch({...madeB, players: madeB.players.map((p, k) => (k === j ? {...p, death_details: [...p.death_details, {game_time_s: t, death_duration_s: 40, killer_player_slot: 1}]} : p))});
    const deadObj = (X, slot) => X.players.find((x) => x.slot === slot).mistakes.some((m) => m.key === "dead-objective");
    expect(AB.objectives[0].alive.join() === "6,5" && deadObj(AB, 8), `analysis: the made Shrine fall is not 6 against 5 ${JSON.stringify(AB.objectives[0].alive)}`);
    expect(!deadObj(extra(11, 990), 8), "analysis: a fall two heroes short is counted against one death (one more hero would not have held it)");
    expect(!deadObj(extra(2, 990), 8), "analysis: a fall with as many heroes up on both sides is counted against a death");
    expect(!deadObj(analyseMatch({...madeB, objectives: [...madeB.objectives, {team: 0, team_objective_id: 1, destroyed_time_s: 1005}]}), 8), "analysis: a structure trade is counted as dying while an objective fell");
    // the title counts objectives, not deaths: the real sample had "Dead while 5 objectives fell" for
    // 5 deaths that saw 9 objectives fall, and "Dead when the Walker fell" for one death and two Walkers
    const d8 = PB(8).mistakes.find((m) => m.key === "dead-objective").deaths[0];
    const titleOf = (extra, deaths) => analyseMatch({...madeB, objectives: [...madeB.objectives, ...extra], players: madeB.players.map((p) => p.player_slot === 8 && deaths ? {...p, death_details: deaths} : p)})
        .players.find((x) => x.slot === 8).mistakes.find((m) => m.key === "dead-objective")?.title;
    const foe = d8.fell[0].by === 0 ? 0 : 1;
    expect(titleOf([{team: 1 - foe, team_objective_id: 12, destroyed_time_s: d8.t + 2}]) === "Dead while 2 objectives fell", `analysis: one death and two objectives titled ${titleOf([{team: 1 - foe, team_objective_id: 12, destroyed_time_s: d8.t + 2}])}`);
    expect(titleOf([{team: 1 - foe, team_objective_id: 6, destroyed_time_s: d8.t + 2}]) === "Dead when the Shrine fell", "analysis: a Walker falling with the Shrine is counted in the title");
    const both = titleOf([], [{game_time_s: d8.t - 2, death_duration_s: d8.dur + 5, killer_player_slot: 2}, {game_time_s: d8.t, death_duration_s: d8.dur, killer_player_slot: 2}]);
    expect(/^Dead when the \w+ fell \(2 deaths\)$/.test(both), `analysis: two deaths and one objective titled ${both}`);
    const many = titleOf([{team: 1 - foe, team_objective_id: 12, destroyed_time_s: d8.t + 2}], [{game_time_s: d8.t - 2, death_duration_s: d8.dur + 5, killer_player_slot: 2}, {game_time_s: d8.t, death_duration_s: d8.dur, killer_player_slot: 2}]);
    expect(many === "2 deaths while 2 objectives fell", `analysis: two deaths and two objectives titled ${many}`);
    expect(!P(2).fightsLost && !P(2).picks, "analysis: a death in a won fight counts as a mistake");
    expect(!analyseMatch({...made, players: made.players.map((p) => p.player_slot === 7 ? {...p, death_details: [{game_time_s: 300, death_duration_s: 15}]} : p)}).players.find((x) => x.slot === 7).picks, "analysis: a lane death is counted twice, as a pick and in the lane");
    expect(has(1, "lane") && Math.abs(P(1).mistakes.find((m) => m.key === "lane").cost - 3 * 540) < 1, "analysis: the lost lane is missing or costed wrong");
    // the same lane lost with a death in it is not marked: the death says it already (study, Dec 22)
    expect(!analyseMatch({...made, players: made.players.map((p) => p.player_slot === 1 ? {...p, death_details: [{game_time_s: 300, death_duration_s: 15}, ...p.death_details]} : p)}).players.find((x) => x.slot === 1).mistakes.some((m) => m.key === "lane"),
        "analysis: a lane lost with a lane death is still marked");
    // the same 1,620 souls behind, but under 15% of the lane opponent's souls (everyone 10k richer)
    const richer = {...made, players: made.players.map((p) => ({...p, net_worth: p.net_worth + 10000, stats: p.stats.map((s) => ({...s, net_worth: s.net_worth + 10000}))}))};
    expect(!analyseMatch(richer).players.find((x) => x.slot === 1).mistakes.some((m) => m.key === "lane"), "analysis: a lane 1.6k behind at 15k a side (11%) counts as lost");
    expect(A.players.every((x) => x.mistakes.every((m) => m.cost == null || (isFinite(m.cost) && m.cost >= 0))), "analysis: a mistake has a negative or broken cost");
    // farm: typical players far richer than this whole lobby must not flag everyone; one player
    // well below their team, with no jungle after the lane, is flagged and pointed at the jungle
    const rich = Object.fromEntries(Array.from({length: 12}, (_, j) => [j + 1, {net_worth_per_min: {percentile50: 900}}]));
    expect(!analyseMatch(made, {dists: rich}).players.some((x) => x.mistakes.some((m) => m.key === "farm")), "analysis: farm is judged against typical players alone, not the team");
    const poor = {...made, players: made.players.map((p) => p.player_slot !== 12 ? p : {...p, net_worth: p.net_worth * 0.6,
        stats: p.stats.map((s) => ({...s, net_worth: s.net_worth * (s.time_stamp_s > 540 ? 0.6 : 1), gold_neutral_creep: Math.min(s.gold_neutral_creep, 540 * 3)}))})};
    const farm = analyseMatch(poor, {dists: rich}).players.find((x) => x.slot === 12).mistakes.find((m) => m.key === "farm");
    expect(farm && /jungle camps/.test(farm.better) && farm.cost > 0, "analysis: a player who stopped farming the jungle is not flagged");
    // farm: time dead the whole team shared doesn't excuse a farm gap. Every hero on team 1 is dead
    // 5 minutes; slot 12 ends at 85% of the team's souls: 2.7k short, while its own time dead is worth
    // about 3k (taking all of it off, as before, hid the gap)
    const allDead = {...made, players: made.players.map((p) => {

        if(p.team !== 1)
            return p;
        const f = p.player_slot === 12 ? 0.85 : 1;
        return {...p, net_worth: p.net_worth * f, stats: p.stats.map((s) => ({...s, net_worth: s.net_worth * (s.time_stamp_s > 540 ? f : 1)})),
            death_details: [1100, 1250, 1400, 1550, 1700].map((t) => ({game_time_s: t + p.player_slot, death_duration_s: 60, killer_player_slot: 1}))};

    })};
    const shared = analyseMatch(allDead, {dists: rich}).players.find((x) => x.slot === 12).mistakes.find((m) => m.key === "farm");
    expect(shared && shared.cost > 2000 && shared.cost < 3000, `analysis: a farm gap hidden by time dead that teammates shared too ${shared && Math.round(shared.cost)}`);
    // time use from combat_type (one entry a second here): slot 2 hits troopers the whole game and is
    // dead 9:58 to 10:38 (40 s of the 1,201 samples from 10:00); names work like numbers; no
    // combat_type, or a path that stops early, gives nothing
    const {timeUseOf} = code;
    const combat = (G, kind, len = 1801) => ({...G, match_paths: {...placed({}).match_paths, paths: placed({}).match_paths.paths.map((p) => ({...p, combat_type: Array.from({length: len}, (_, i) => kind(p.player_slot, i))}))}});
    const T1 = analyseMatch(combat(made, () => 2));
    const t1 = T1.players.find((x) => x.slot === 2).time;
    expect(T1.time && Math.abs(t1.dead - 40 / 1201) < 1e-9 && Math.abs(t1.npc - 1161 / 1201) < 1e-9 && t1.farmAlive === 1 && t1.out === 0, `analysis: time use from combat_type is wrong ${JSON.stringify(t1)}`);
    const named = analyseMatch(combat(made, (s, i) => ["k_eCombatType_Out", "k_eCombatType_Player", "k_eCombatType_EnemyNPC", "k_eCombatType_Neutral"][i % 4])).players.find((x) => x.slot === 3).time;
    expect(named && Math.abs(named.neutral - 0.25) < 0.01 && Math.abs(named.heroes - 0.25) < 0.01, "analysis: combat_type given as enum names is misread");
    expect(!analyseMatch(placed({})).time && analyseMatch(placed({})).players.every((x) => x.time === null), "analysis: time use claimed without combat_type");
    expect(analyseMatch(combat(made, () => 2, 1500)).players.every((x) => x.time === null), "analysis: a path that stops at 25:00 is read for a 30-minute game");
    expect(timeUseOf({interval_s: 1, paths: []}, [], 800) === null, "analysis: time use read for a game that ended at 13:20");
    // slot 12 farmed troopers and camps a fifth of its time alive, its teammates half: the gap is time
    const poorTimed = combat(poor, (s, i) => (s === 12 ? (i % 10 < 2 ? 3 : 0) : i % 2 ? 2 : 0));
    const ft = analyseMatch(poorTimed, {dists: rich}).players.find((x) => x.slot === 12).mistakes.find((m) => m.key === "farm");
    expect(ft && /much less of your time alive/.test(ft.better) && Math.abs(ft.farmTime - 0.2) < 0.01 && Math.abs(ft.farmTimeMed - 0.5) < 0.01, `analysis: farm time short is not named as the cause ${JSON.stringify(ft && {b: ft.better, t: ft.farmTime, m: ft.farmTimeMed})}`);
    expect(/From 10:00: farming 20% of your time alive \(teammates' median 50%\), out of combat 80%/.test(factsOf(ft, () => ({name: "x"}))), "analysis: farm time is not in the facts");
    // same farm time as the team: the source that fell short (jungle) still leads the advice
    const sameTime = analyseMatch(combat(poor, (s, i) => (i % 2 ? 2 : 0)), {dists: rich}).players.find((x) => x.slot === 12).mistakes.find((m) => m.key === "farm");
    expect(sameTime && /jungle camps/.test(sameTime.better), "analysis: equal farm time hides where the farm fell short");
    // from 20:00, the time alive only: slot 2 hits troopers all of it
    const l2 = T1.players.find((x) => x.slot === 2).time.late;
    expect(l2 && l2.npc === 1 && l2.farm === 1 && l2.dead === 0 && l2.alive >= 600, `analysis: late time use is wrong ${JSON.stringify(l2)}`);
    // unspent souls: slot 8 dies at 15:50 (before the Walker fell). A minute earlier (the 12:00
    // sample) it held more than an 800 item plus the next item it bought, after the souls dropped
    const s8 = made.players[7], nw720 = s8.stats.find((x) => x.time_stamp_s === 720).net_worth;
    const price = {1: 800};
    const cost = (id) => price[id] ?? null;
    const buys = (next) => ({...made, players: made.players.map((p) => p === s8 ? {...p, items: [{item_id: 1, game_time_s: 100}, {item_id: 2, game_time_s: 1100}, {item_id: 3, game_time_s: 940}].slice(0, next)} : p)});
    price[2] = Math.floor(nw720 - 800 - 200) - 10;
    const un = (m) => m.players.find((x) => x.slot === 8).mistakes.find((k) => k.key === "unspent");
    // (the rule judges deaths from 20:00 only; these checks move that start to 0 to test its working)
    expect(!un(analyseMatch(buys(2), {itemCost: cost})), "analysis: unspent souls are judged at a death before 20:00");
    const u1 = un(analyseMatch(buys(2), {itemCost: cost, unspentFrom: 0}));
    expect(u1 && u1.list.length === 1 && u1.list[0].item === 2 && Math.abs(u1.list[0].souls - (nw720 - 1000)) < 1 && u1.cost == null, `analysis: dying with the next item's souls unspent is not found ${JSON.stringify(u1)}`);
    price[2] = Math.floor(nw720 - 800 - 200) + 10;
    expect(!un(analyseMatch(buys(2), {itemCost: cost, unspentFrom: 0})), "analysis: souls short of the next item count as unspent");
    // an item bought after the sample but before the death was spent, not unspent
    price[2] = Math.floor(nw720 - 800 - 200) - 10; price[3] = 1600;
    expect(!un(analyseMatch(buys(3), {itemCost: cost, unspentFrom: 0})), "analysis: an item bought just before the death is not subtracted");
    // no item bought after the death: nothing to point at
    expect(!un(analyseMatch(buys(1), {itemCost: cost, unspentFrom: 0})), "analysis: unspent souls flagged with no later purchase");
    // a death in a won fight never counts, souls or not
    expect(!analyseMatch({...made, players: made.players.map((p) => p.player_slot === 2 ? {...p, items: [{item_id: 2, game_time_s: 1700}]} : p)}, {itemCost: () => 1600, unspentFrom: 0}).players.find((x) => x.slot === 2).mistakes.some((m) => m.key === "unspent"), "analysis: a death in a won fight counts as unspent");
    expect(/15:50: [\d.,k]+ unspent/.test(factsOf(u1, () => ({name: "x"}))), "analysis: unspent souls are not on the match page");
    // what killed them (Valve's damage matrix, lethal damage), and no resist mistake: slot 3 dies at
    // 11:40, 16:40, 21:40 and 26:40 to slot 8, mostly to guns
    {

        const T = Array.from({length: 10}, (_, k) => (k + 1) * 180);
        const DT = [700, 1000, 1300, 1600];
        const cum = (amount, from = 0) => T.map((t) => DT.filter((d) => d <= t && d >= from).length * amount);
        // a series kept right-aligned: only its last `len` samples
        const tail = (arr, len) => arr.slice(arr.length - len);
        const dmOf = ({gun = 1500, ability = 300, groups = true, exact = true, units = 200, mate = 0, shortBy = 0} = {}) => ({
            sample_time_s: T,
            source_details: {stat_type: [4, 4, 4, 4, 4, 0, "k_eType_LethalDamage"], source_name: ["Bullet", "Ability", "citadel_weapon_hero", "ability_fireball", "Bullet", "Ability", "Melee"]},
            damage_dealers: [
                {dealer_player_slot: 8, damage_sources: [
                    ...(groups ? [{source_details_index: 0, damage_to_players: [{target_player_slot: 3, damage: tail(cum(gun), 10 - shortBy)}]},
                        {source_details_index: 1, damage_to_players: [{target_player_slot: 3, damage: cum(ability)}]}] : []),
                    ...(exact ? [{source_details_index: 2, damage_to_players: [{target_player_slot: 3, damage: cum(gun)}]},
                        {source_details_index: 3, damage_to_players: [{target_player_slot: 3, damage: cum(ability)}]}] : []),
                    // plain damage is not lethal damage
                    {source_details_index: 5, damage_to_players: [{target_player_slot: 3, damage: cum(50000)}]},
                ]},
                // slot 0 (no dealer slot written): troopers and structures
                {damage_sources: [{source_details_index: 4, damage_to_players: [{target_player_slot: 3, damage: cum(units)}]}]},
                // a teammate's damage (self-inflicted or friendly) never counts
                ...(mate ? [{dealer_player_slot: 2, damage_sources: [{source_details_index: 6, damage_to_players: [{target_player_slot: 3, damage: cum(mate)}]}]}] : []),
            ],
        });
        const dmMatch = (dm, items = []) => ({...made, damage_matrix: dm, players: made.players.map((p) => p.player_slot === 3
            ? {...p, items, death_details: DT.map((t) => ({game_time_s: t, death_duration_s: 20, killer_player_slot: 8}))} : p)});
        const RCOST = {50: 1600, 51: 3200, 52: 6400, 60: 1600, 61: 800};
        const ropts = {itemCost: (id) => RCOST[id] ?? null};
        const K = analyseMatch(dmMatch(dmOf()), ropts);
        const k3 = K.players.find((x) => x.slot === 3).killed;
        expect(K.killed && k3 && Math.abs(k3.shares.gun - 0.75) < 1e-9 && Math.abs(k3.shares.ability - 0.15) < 1e-9 && Math.abs(k3.shares.units - 0.1) < 1e-9,
            `killed by: groups and exact sources both read, or plain damage counted ${JSON.stringify(k3?.shares)}`);
        expect(k3.top?.hero_id === 8 && Math.abs(k3.top.share - 0.9) < 1e-9 && !k3.guess, "killed by: the top enemy hero or its share is wrong");
        expect(K.players.filter((x) => x.killed).length === 1 && !analyseMatch(made).killed, "killed by: shown for players with no lethal damage, or without a damage matrix");
        // four deaths mostly to guns with no resist item: retired, so no mistake (lift came from the deaths)
        expect(!K.players.find((x) => x.slot === 3).mistakes.some((m) => m.key === "resist" || m.key === "cc"), "resist: a retired resist mistake was made");
        // only exact sources: kinds from the class names, marked as a guess
        const ex = analyseMatch(dmMatch(dmOf({groups: false})), ropts).players.find((x) => x.slot === 3).killed;
        expect(ex.guess && Math.abs(ex.shares.gun - 0.75) < 1e-9, "killed by: exact sources not sorted by class name");
        // a series shorter than sample_time_s is right-aligned: 5 samples cover 18:00 to 30:00
        const sh = analyseMatch(dmMatch(dmOf({shortBy: 5})), ropts).players.find((x) => x.slot === 3).killed;
        expect(sh && Math.abs(sh.shares.gun - 0.75) < 1e-9, `killed by: a shorter series not right-aligned ${JSON.stringify(sh?.shares)}`);
        const mt = analyseMatch(dmMatch(dmOf({mate: 9000})), ropts).players.find((x) => x.slot === 3).killed;
        expect(Math.abs(mt.shares.gun - 0.75) < 1e-9 && mt.shares.melee === 0, "killed by: a teammate's damage counted");
        // crowd control (stat_type 6, milliseconds by effect): slot 3 is stunned and rooted by slot 8
        // around each death; slows and silences don't count as held; teammates and units never count
        const ccDm = ({stun = 9000, root = 3000, others = 0, mate = 0, unit = 0, typeName = false} = {}) => {

            const src = {stat_type: [typeName ? "k_eType_CrowdControl" : 6, 6, 6, 6, 4], source_name: ["Citadel_Graph_CrowdControl_Stun", "Citadel_Graph_CrowdControl_Root", "Citadel_Graph_CrowdControl_Slow", "Citadel_Graph_CrowdControl_Silence", "Bullet"]};
            const every = (amount) => T.map((t) => Math.round((t / 180) * amount));
            return {sample_time_s: T, source_details: src, damage_dealers: [
                {dealer_player_slot: 8, damage_sources: [
                    {source_details_index: 0, damage_to_players: [{target_player_slot: 3, damage: tail(cum(stun), 7)}, ...made.players.filter((x) => x.player_slot !== 3 && x.player_slot <= 6).map((x) => ({target_player_slot: x.player_slot, damage: every(others)}))]},
                    {source_details_index: 1, damage_to_players: [{target_player_slot: 3, damage: cum(root)}]},
                    {source_details_index: 2, damage_to_players: [{target_player_slot: 3, damage: cum(50000)}]},
                    {source_details_index: 3, damage_to_players: [{target_player_slot: 3, damage: cum(50000)}]},
                    {source_details_index: 4, damage_to_players: [{target_player_slot: 3, damage: cum(1500)}]},
                ]},
                {dealer_player_slot: 2, damage_sources: [{source_details_index: 0, damage_to_players: [{target_player_slot: 3, damage: cum(mate)}]}]},
                // the other team's heroes, held by slot 1
                {dealer_player_slot: 1, damage_sources: [{source_details_index: 0, damage_to_players: made.players.filter((x) => x.player_slot > 6).map((x) => ({target_player_slot: x.player_slot, damage: every(others)}))}]},
                {damage_sources: [{source_details_index: 0, damage_to_players: [{target_player_slot: 3, damage: cum(unit)}]}]},
            ]};

        };
        const copts = {itemCost: (id) => ({70: 1600, 71: 3200, 72: 6400})[id] ?? null};
        const C0 = analyseMatch(dmMatch(ccDm()), copts);
        const h3 = C0.players.find((x) => x.slot === 3).held;
        expect(C0.held && Math.abs(h3.held - 48) < 1e-9 && h3.kinds.slow === 200 && h3.kinds.silence === 200 && h3.top?.hero_id === 8 && h3.top.share === 1,
            `held: stuns and roots misread, slows or silences counted, or the top hero wrong ${JSON.stringify(h3)}`);
        const H2 = analyseMatch(dmMatch(ccDm({mate: 9000, unit: 9000})), copts).players.find((x) => x.slot === 3).held;
        expect(Math.abs(H2.held - 48) < 1e-9 && !analyseMatch(made).held && !C0.players.find((x) => x.slot === 4).held.held, "held: a teammate's or a unit's crowd control counted, or shown without data");
        expect(Math.abs(analyseMatch(dmMatch(ccDm({typeName: true})), copts).players.find((x) => x.slot === 3).held.held - 48) < 1e-9, "held: crowd control written as a type name not read");
        // held 48 s with no answer bought, far over the lobby: retired, so no mistake
        expect(!C0.players.find((x) => x.slot === 3).mistakes.some((m) => m.key === "cc"), "cc: a retired crowd control mistake was made");
        const {resistOf} = await load("core.js");
        expect(resistOf({properties: {BulletResist: {value: "35"}, TechResist: {value: 10, usage_flags: "ConditionallyApplied"}}}).join() === "35,0" &&
            resistOf({properties: {X: {value: "-18", provided_property_type: "MODIFIER_VALUE_TECH_RESIST"}}}) === null &&
            resistOf({properties: {Y: {value: "12", provided_property_type: "MODIFIER_VALUE_TECH_RESIST"}, Z: {value: 9, provided_property_type: "MODIFIER_VALUE_BULLET_ARMOR_DAMAGE_RESIST_REDUCTION"}}}).join() === "0,12" &&
            resistOf({}) === null, "resistOf: an item's resist misread");

    }

    // late big items are no mistake on their own (the usual time mixes build orders; 120 real ranked
    // matches: winners marked as often as losers). Slot 3 has no other mistake in this match.
    const clean = A.players.find((x) => x.slot === 3);
    expect(clean && !clean.mistakes.length, "analysis: slot 3 is expected to play a clean game");
    const lateBuys = analyseMatch({...made, players: made.players.map((p) => p.player_slot === 3 ? {...p, items: [{item_id: 10, game_time_s: 1500}, {item_id: 11, game_time_s: 1600}]} : p)},
        {itemCost: (id) => (id >= 10 ? 3200 : 1600), itemTime: (h, id) => (id === 10 ? 1000 : id === 11 ? 1100 : null)}).players.find((x) => x.slot === 3).mistakes;
    expect(!lateBuys.length, `analysis: late big items alone still make a mistake (${lateBuys.map((m) => m.key)})`);
    // a lead not used: 4k+ and 5%+ of the trailing team's souls, held 5 minutes with no objective.
    // Team 0 leads by `gap` souls from `from` to `to` (seconds), nobody dies, nothing falls.
    const leadGame = (gap, from, to) => analyseMatch({duration_s: 2700, winning_team: 0, objectives: [], mid_boss: [],
        players: Array.from({length: 12}, (_, j) => ({player_slot: j + 1, team: j < 6 ? 0 : 1, hero_id: j + 1, death_details: [],
            stats: Array.from({length: 15}, (_, k) => {

                const t = (k + 1) * 180;
                return {time_stamp_s: t, net_worth: t * 14 + (j < 6 && t >= from && t <= to ? gap / 6 : 0)};

            })}))});
    // at 9:00-15:00 each team holds about 45k-76k: 5k is 6%+ of it
    expect(leadGame(5000, 540, 900).idle.length === 1, "analysis: an early 5k lead held 5 minutes is not noted");
    // at 30:00-36:00 each team holds about 150k-180k: 5k is under 5%, 10k is over
    expect(!leadGame(5000, 1800, 2160).idle.length, "analysis: a 5k lead late in the game counts as a lead not used");
    expect(leadGame(10000, 1800, 2160).idle.length === 1, "analysis: a 10k lead late in the game is not noted");
    // the same reading over a player's recent lobbies: slot 7's lone death comes back every game
    const {recurring} = code;
    const lob = made.players.map((p) => ({...p, account_id: 500 + p.player_slot, death_details: JSON.parse(JSON.stringify(p.death_details))}));
    const R = recurring([1, 2, 3, 4, 5].map((i) => ({match_id: i, team: "Team1", won: false, duration_s: 1800, start_time: 1000 + i, hero_id: 7, upgrades: []})),
        Object.fromEntries([1, 2, 3, 4, 5].map((i) => [i, lob])), 507);
    expect(R.games === 5 && !R.list.some((k) => k.key === "picked"), `analysis: repeating mistakes list a retired pick ${JSON.stringify(R.list.map((k) => [k.key, k.games]))}`);
    // slot 1's lost lane comes back every game
    const R1 = recurring([1, 2, 3, 4, 5].map((i) => ({match_id: i, team: "Team0", won: false, duration_s: 1800, start_time: 1000 + i, hero_id: 1, upgrades: []})),
        Object.fromEntries([1, 2, 3, 4, 5].map((i) => [i, lob])), 501);
    const lanes = R1.list.find((k) => k.key === "lane");
    expect(R1.games === 5 && lanes?.games === 5 && lanes.perGame === 1 && lanes.worst?.match_id, `analysis: repeating mistakes are miscounted ${JSON.stringify(R1.list.map((k) => [k.key, k.games]))}`);
    expect(respawnAt(1200) === 38 && respawnAt(4000) === 90 && objectiveName(5) === "Walker" && objectiveName("k_eCitadelTeamObjective_Tier1_Lane3") === "Guardian", "analysis: respawn table or objective names are wrong");

    const {analyse, percentile} = code;
    const dist = {percentile1: 1, percentile5: 5, percentile10: 10, percentile25: 25, percentile50: 50, percentile75: 75, percentile90: 90, percentile95: 95, percentile99: 99};
    expect(Math.abs(percentile(50, dist) - 50) < 0.01 && Math.abs(percentile(62.5, dist) - 62.5) < 0.01 && percentile(0, dist) === 0, "percentile is not read off the spread correctly");
    expect(analyse([], {dists: {}}).score === null, "an empty player has a score");

    // match scores: each player against typical players of the hero, placed by score; aim only
    // when every player's samples carry shots
    const {matchScores, rowOfMeta} = code;
    const flat = (mid) => Object.fromEntries([1, 5, 10, 25, 50, 75, 90, 95, 99].map((l) => ["percentile" + l, mid * (0.3 + l / 70)]));
    const msDists = {1: {player_damage_per_min: flat(600), kills_plus_assists: flat(16), deaths: flat(6), net_worth_per_min: flat(1100), last_hits: flat(190), boss_damage_per_min: flat(110), player_healing_per_min: flat(70), accuracy: flat(0.42), crit_shot_rate: flat(0.16)}};
    const msPlayer = (slot, f, shots = true) => ({player_slot: slot, hero_id: 1, kills: 8 * f, deaths: Math.round(6 / f), assists: 8 * f, net_worth: 1100 * 30 * f, last_hits: 190 * f,
        stats: [{time_stamp_s: 900, net_worth: 1}, {time_stamp_s: 1800, player_damage: 600 * 30 * f, boss_damage: 110 * 30 * f, player_healing: 70 * 30 * f, ...(shots ? {shots_hit: 42 * f, shots_missed: 100 - 42 * f, hero_bullets_hit: 100, hero_bullets_hit_crit: 16 * f} : {})}]});
    const MS = matchScores([msPlayer(1, 1), msPlayer(2, 1.3), msPlayer(3, 0.7)], msDists, 1800);
    expect(MS[2].place === 1 && MS[1].place === 2 && MS[3].place === 3, "match scores: places not by score");
    expect(Math.abs(MS[1].score - 50) < 3 && MS[2].score > 60 && MS[3].score < 40, `match scores: a typical game is not near 50 (${MS[1].score})`);
    expect(MS[1].parts.acc && MS[1].parts.dmg.typical === msDists[1].player_damage_per_min.percentile50, "match scores: aim or typical values missing");
    expect(rowOfMeta(msPlayer(1, 1), 1800).max_player_damage === 18000, "match scores: the last sample is not the one read");
    expect(!matchScores([msPlayer(1, 1), msPlayer(2, 1, false)], msDists, 1800)[1].parts.acc, "match scores: aim used when a player's samples have no shots");
    expect(Object.keys(matchScores([msPlayer(1, 1)], null, 1800)).length === 0 && matchScores([{...msPlayer(1, 1), hero_id: 9}], msDists, 1800)[1].place === null, "match scores: a score or place without typical players");

    // builds: order by usual buy time, share of games, baseline per game's rank, 4.8k spikes, pro items left out
    const {heroBuild} = code;
    const bAssets = {items: {
        1: {slot: "weapon", cost: 3200}, 2: {slot: "weapon", cost: 1600}, 3: {slot: "vitality", cost: 800}, 4: {slot: "spirit", cost: 6400}, 5: {slot: "spirit", cost: 3200},
    }};
    const bGame = (badge, buys, won = true) => ({hero_id: 7, won, average_badge: badge, upgrades: buys.map(([item_id, game_time_s]) => ({item_id, game_time_s}))});
    const bRows = [
        bGame(110, [[2, 300], [1, 900], [99, 100]]), // 99 is not a shop item (an ability point)
        bGame(40, [[2, 330], [1, 1000], [3, 200]]),
        bGame(40, [[2, 360], [1, 1100], [2, 1500]]), // a second buy of 2 is not a second game
        bGame(40, [[2, 290], [3, 1900]], false),
        bGame(40, [[2, 310]], false),
    ];
    const B = heroBuild(bRows, {
        assets: bAssets,
        timeAt: (id, badge) => ({1: badge >= 100 ? 700 : 1000, 2: 300}[id] || null),
        share: (id) => ({1: 0.5, 2: 0.9}[id] ?? null),
        proPath: [{item_id: 4, buy_s: 1500, buy_rate: 0.6}, {item_id: 2, buy_s: 280, buy_rate: 0.9}],
    });
    expect(B.games === 5 && B.wins === 3, "builds: game count or wins wrong");
    expect(B.items.map((i) => i.item_id).join() === "2,1,3", `builds: items not in buy-time order (${B.items.map((i) => i.item_id)})`);
    const b1 = B.items.find((i) => i.item_id === 1), b2 = B.items.find((i) => i.item_id === 2);
    expect(b2.games === 5 && b2.share === 1 && b2.time === 310 && b2.typical === 300 && b2.typicalShare === 0.9, "builds: share, median time or typical of the core item wrong");
    expect(b1.games === 3 && b1.time === 1000 && b1.typical === 1000 && b1.diff === 0, `builds: typical time is not taken at each game's rank (${b1.typical})`);
    expect(!B.items.some((i) => i.item_id === 99), "builds: an ability point counted as an item");
    expect(B.spikes.weapon === 1000 && B.spikes.vitality === null, `builds: 4.8k weapon spike wrong (${B.spikes.weapon})`);
    expect(B.missing.length === 1 && B.missing[0].item_id === 4, "builds: the pro item never bought is not named, or a bought one is");
    expect(heroBuild(bRows.slice(0, 4), {assets: bAssets, proPath: [{item_id: 4}]}).missing.length === 0, "builds: pro items named from under 5 games");

    // the build order for the same-order buy times: core big items only, in median order; the rank group most games were in
    const {buildOrder} = code;
    const {RANK_GROUPS: bGroups} = await load("core.js");
    const bo = buildOrder(B, bRows, {assets: bAssets, groups: bGroups, bigCost: 3200});
    expect(bo.buys.length === 1 && bo.buys[0].id === 1 && bo.buys[0].t === 1000 && bo.group?.key === "low", `builds: build order or its rank group wrong (${JSON.stringify(bo)})`);
    const bo2 = buildOrder({items: [{item_id: 1, share: 0.6, time: 1000}, {item_id: 5, share: 0.4, time: 1200}, {item_id: 4, share: 0.8, time: 1500}]}, [{}], {assets: bAssets, groups: bGroups, bigCost: 3200});
    expect(bo2.buys.map((x) => x.id).join() === "1,4" && bo2.group === null, "builds: a pickup in under half the games entered the build order, or a group was guessed without badges");

    if(!process.exitCode)
        console.log("deadlock smoke: ok");

}
finally {

    mock.kill();
    fs.rmSync(out, {recursive: true, force: true});

}
