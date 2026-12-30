// One player's answers over many visits (deadlock/next/data/dossier.js), against a fake API and store:
//   - the first wave asks four questions, and a sheet's parts only once a sheet wants them,
//   - a player seen before shows from the store at once, and one question asks for what is newer,
//   - whatever the visits, tabs, late details and failed calls on the way: the file ends the same as one asked
//     for from scratch, and no match's lobby is asked for twice,
//   - a store that hangs or refuses, a failed part, buy times kept for the day.
//
//   node dev/deadlock/dossier.mjs

import path from "node:path";
import {isDeepStrictEqual} from "node:util";
import {fileURLToPath, pathToFileURL} from "node:url";

const next = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../deadlock/next/data");
const {openDossiers, FRESH_MS} = await import(pathToFileURL(path.join(next, "dossier.js")));
let failed = 0, passed = 0;
const fail = (msg) => failed++ < 10 && console.error("FAIL:", msg);
const expect = (ok, msg) => (ok ? passed++ : fail(msg));
const same = (a, b, msg) => {

    if(isDeepStrictEqual(a, b))
        return passed++;
    const [x, y] = [a, b].map((v) => JSON.stringify(v) || String(v)), i = Math.max(0, [...x].findIndex((c, n) => c !== y[n]) - 60);
    fail(`${msg}: ...${x.slice(i, i + 140)}, not ...${y.slice(i, i + 140)}`);

};
const tick = () => new Promise((r) => setTimeout(r));
const settle = async (d) => {

    for(let n = 0; (n < 3 || d.busy) && n < 5000; n++)
        await tick();

};
const DAY = 86400000, ME = 7, ALL = ["lobbies", "lanes", "more", "buys", "fell", "dropped", "older", "climb", "people"];
let now = Date.UTC(2026, 11, 28, 12);
let seed = 5;
const random = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);


// ------------------------------------------------------------ a fake API that is played in

// `games`: newest last. `detailed`: how many of them the API has read whole so far
function world(count) {

    const games = [];
    // one after another, as a player can only be in one match
    const play = () => games.push({id: 1000 + games.length * 3, t: Math.max((games.at(-1)?.t || 0) + 60, Math.floor(now / 1000) - 5000), hero: 1 + games.length % 5, mode: games.length % 9 === 4 ? "PrivateLobby" : games.length % 4 ? "Ranked" : "Unranked", won: games.length % 3 > 0, late: false});
    for(let i = 0; i < count; i++) {

        play();
        games.at(-1).t = Math.floor(now / 1000) - 5000 - (count - i) * 4000;

    }
    const asked = [], w = {games, play, asked, down: null};
    const counted = (g) => g.mode !== "PrivateLobby";
    const answer = {

        match_history: (where) => games.filter((g) => (!where.match_mode || where.match_mode.in.includes(g.mode)) && (!where.match_id || g.id > where.match_id.gt) && (!where.start_time || g.t < where.start_time.lt))
            .map((g) => ({match_id: g.id, start_time: g.t, last_hits: 9, hero_id: g.hero, game_mode: "Normal", match_mode: g.mode, player_team: "Team0", match_result: g.won ? 0 : 1, player_match_outcome: g.won ? "Win" : "Loss",
                ranked_display_badge: 114, ranked_delta: g.mode === "Ranked" ? 100 : null, player_kills: g.id % 9, player_deaths: 2, player_assists: 3, net_worth: g.id, match_duration_s: 1800})),
        match_players: (where, everyone) => games.filter((g) => !g.late && counted(g) && (!where.match_mode || where.match_mode.in.includes(g.mode)) && (!where.match_id || (where.match_id.in ? where.match_id.in.includes(g.id) : g.id > where.match_id.gt)))
            .flatMap((g) => (everyone ? [1, 2, 3] : [1]).map((slot) => ({match_id: g.id, player_slot: slot, account_id: slot === 1 ? ME : slot, hero_id: g.hero, start_time: g.t, game_mode: "Normal", match_mode: g.mode, won: g.won,
                player_rank_initial_display_rank: 111 + g.id % 5, net_worth: g.id + slot, death_details: "[]", slot_hero_ids: [0, 1], upgrades: [{item_id: g.id, game_time_s: 60}], stats: [{time_stamp_s: 60, net_worth: slot, gold_death_loss: g.id}]}))),
        matches: (where) => games.filter((g) => !g.late && counted(g) && where.match_id.in.includes(g.id))
            .map((g) => ({match_id: g.id, objectives: [{destroyed_time_s: 300, team: "Team1", team_objective: "Tier1Lane1", creep_damage: 1}], mid_boss: []})),

    };
    w.api = {
        async gql(text) {

            await tick();
            const out = {};
            for(const [, name, what, where, limit, fields] of text.matchAll(/(\w+): (match\w+)\(where: (\{.*?\}), (?:order_by: START_TIME, order_direction: DESC, )?limit: (\d+)\) \{ ((?:[^{}]|\{[^{}]*\})*) \}/gs)) {

                const ids = where.match(/in: \[(\d[\d,]*)\]/)?.[1].split(",").map(Number);
                asked.push({name, ids, after: Number(where.match(/gt: (\d+)/)?.[1] ?? NaN)});
                if(w.down?.test(name))
                    throw new Error("down");
                const keys = fields.replace(/\{[^{}]*\}/g, "").trim().split(/\s+/);
                out[name] = answer[what](JSON.parse(where.replace(/([{,]\s*)(\w+)\s*:/g, '$1"$2":')), !/account_id/.test(where))
                    .sort((a, b) => b.start_time - a.start_time).slice(0, Number(limit)).map((r) => Object.fromEntries(keys.map((k) => [k, r[k] ?? null])));

            }
            return out;

        },
        async get(url, q) {

            await tick();
            const name = url.split("/").at(-1);
            asked.push({name, least: q?.min_matches_played});
            if(w.down?.test(name))
                throw new Error("down");
            return name === "rank" ? {badge: 113} : name === "steam" ? String(q.account_ids).split(",").map((id) => ({account_id: Number(id), personaname: `P${id}`}))
                : Array.from({length: 12}, (_, i) => ({mate_id: 50 + i, enemy_id: 70 + i, wins: 1, matches_played: 20 - i, matches: [1]}));

        },
    };
    return w;

}

// a store like the browser's: copies in, copies out
function shelf() {

    const kept = new Map();
    return {kept, get: async (ids) => ids.map((id) => structuredClone(kept.get(id))).filter(Boolean), put: async (list) => void list.forEach((r) => kept.set(r.id, structuredClone(r)))};

}
const visit = (w, store, parts = []) => {

    const d = openDossiers({api: w.api, store, clock: () => now, rest: 5}).open(ME);
    d.want(parts);
    return d;

};
const names = (w) => w.asked.splice(0).map((a) => a.name).sort();
const saved = () => new Promise((r) => setTimeout(r, 25));


// ------------------------------------------------------------ the first visit and the next ones
{

    const w = world(300), store = shelf(), d = visit(w, store);
    let news = 0;
    d.onNews = () => news++;
    expect(d.P.waits.has("history") && d.busy && !d.P.noGames, "before any answer: an account without games");
    await settle(d);
    same(names(w), ["games", "history", "rank", "steam"], "the first wave");
    same([d.P.history.length, d.P.games.length, d.P.waits.size, d.P.missing, news], [200, 100, 0, [], 4], "the first wave's file");
    d.want(["lobbies"]);
    await settle(d);
    same([w.asked.length, w.asked[0].ids], [1, d.P.games.slice(0, 50).map((g) => g.match_id)], "the Overview's lobbies");
    names(w);
    d.want(["lobbies", "lanes", "more", "buys", "fell", "dropped"]);
    await settle(d);
    same(names(w), ["buys", "dropped", "fell", "lanes", "more"], "the Analysis sheet, in one question");
    // what "Mistakes that repeat" reads: without the objectives its commonest mistake can never be found
    const one = d.P.games[0].match_id;
    same([Object.keys(d.P.fell).length, d.P.fell[one].objectives.length, d.P.dropped[one]], [50, 1, [[60, one]]], "what fell in each game, and the souls lost to deaths");
    d.want(["older"]);
    await settle(d);
    same([names(w), d.P.history.length, d.P.whole], [["older"], w.games.filter((g, i) => i >= 100 || g.mode !== "PrivateLobby").length, true], "the older games");
    d.want(["people"]);
    await settle(d);
    same([names(w), d.P.mates.length, d.P.names[50].personaname], [["enemy-stats", "mate-stats", "steam"], 8, "P50"], "the people");
    await saved();

    // at once again: from the store, and nothing is asked
    const again = visit(w, store, ALL);
    await tick();
    same([again.P.games.length, again.P.history.length, Object.keys(again.P.lobbies).length], [100, d.P.history.length, 50], "a second visit shows from the store");
    await settle(again);
    same(names(w), ["climb", "entries"], "a second visit within two minutes asks again (beside the climb, never asked before)");
    await saved();

    // after a while: one question, only for what is newer; then the new game's own parts
    now += FRESH_MS + 1;
    const newest = w.games.at(-1).id;
    const third = visit(w, store, ALL);
    await settle(third);
    same(w.asked.map((a) => [a.name, a.after]), [["history", newest], ["games", newest - (w.games.at(-1).mode === "PrivateLobby" ? 3 : 0)]], "a visit after a while");
    names(w);
    await saved();
    now += 3600000;
    w.play();
    if(w.games.at(-1).mode === "PrivateLobby")
        w.play();
    const fourth = visit(w, store, ALL);
    await settle(fourth);
    const id = w.games.at(-1).id;
    same(w.asked.filter((a) => a.ids).map((a) => [a.name, a.ids]), [["lobbies", [id]], ["lanes", [id]], ["more", [id]], ["buys", [id]], ["fell", [id]], ["dropped", [id]]], "a new game's own parts");
    same([fourth.P.games[0].match_id, fourth.P.games.length, names(w).includes("rank")], [id, 100, true], "a new game");

    // the people are asked for again the next day
    await saved();
    now += DAY;
    const fifth = visit(w, store, ["people"]);
    await settle(fifth);
    expect(names(w).filter((n) => /mate|enemy/.test(n)).length === 2, "the people of yesterday stay");

}


// ------------------------------------------------------------ the Builds sheet opened directly
for(const [deep, count] of [[false, 300], [true, 300], [false, 30]]) {

    const w = world(count), store = shelf(), whole = visit(w, shelf(), ["buys"]), says = `the Builds sheet, ${deep ? "all" : "50"} of ${count} games`;
    await settle(whole);
    names(w);
    // the other first answers are slow today: only its own question comes
    const {gql, get} = w.api;
    let open;
    const gate = new Promise((r) => (open = r));
    Object.assign(w.api, {gql: async (q) => (/bought: /.test(q) || await gate, gql(q)), get: async (...x) => (await gate, get(...x))});
    const d = openDossiers({api: w.api, store, clock: () => now, rest: 5}).open(ME);
    d.want(["bought", "buys"], deep);
    for(let n = 0; n < 20; n++)
        await tick();
    const n = Math.min(deep ? 100 : 50, whole.P.games.length), has = ({match_id, hero_id, won, upgrades}) => ({match_id, hero_id, won, upgrades});
    same(d.P.bought.map(has), whole.P.games.slice(0, n).map(has), `${says}: other games`);
    same([d.P.boughtAll, d.P.waits.has("games"), d.P.noGames], [deep || count < 50, true, false], `${says}: whether they are all`);
    open();
    await settle(d);
    same([d.P.games, d.P.missing, d.P.waits.size], [whole.P.games, [], 0], `${says}: another file in the end`);
    // no game's buys are asked for twice
    const later = w.asked.filter((a) => a.name === "buys").flatMap((a) => a.ids), had = whole.P.games.slice(0, n).map((g) => g.match_id);
    same([w.asked.filter((a) => a.name === "bought").length, later.filter((id) => had.includes(id) || later.indexOf(id) !== later.lastIndexOf(id))], [1, []], `${says}: asked again`);
    await saved();
    names(w);
    const again = visit(w, store, ["bought", "buys"]);
    await settle(again);
    same([again.P.games.every((g) => g.upgrades), names(w)], [true, []], `${says}: the next visit`);

}
{

    // it fails: the sheet waits for the others, as any
    const w = world(300);
    w.down = /bought/;
    const d = visit(w, shelf(), ["bought", "buys"]);
    await settle(d);
    same([d.P.games.length, d.P.games.every((g) => g.upgrades), d.P.missing, d.P.waits.size, w.asked.filter((a) => a.name === "bought").length], [100, true, [], 0, 1], "its own question failed");
    const none = visit(world(0), shelf(), ["bought", "buys"]);
    await settle(none);
    same([none.P.noGames, none.P.waits.size], [true, 0], "an account without games on the Builds sheet");

}


// ------------------------------------------------------------ what fails
{

    const w = world(40), store = shelf();
    w.down = /history/;
    const d = visit(w, store, ["lobbies"]);
    await settle(d);
    same([d.P.missing, d.P.games.length > 0, Object.keys(d.P.lobbies).length > 0, d.P.noGames], [["history"], true, true, false], "a history that didn't come");
    await saved();
    same(store.kept.size, 0, "a file with a part missing is stored");
    w.down = null;
    d.retry();
    await settle(d);
    same([d.P.missing, d.P.history.length], [[], 40], "asked again");
    await saved();
    same(store.kept.size, 1, "a whole file isn't stored");

    // the newest games can't be asked for: the stored file stays, and says from when it is
    const then = now;
    now += DAY;
    w.down = /./;
    const later = visit(w, store, ["lobbies"]);
    await settle(later);
    same([later.P.asOf, later.P.missing, later.P.games.length], [then, [], d.P.games.length], "a stored file without its newer games");
    w.down = /lobbies/;
    w.play();
    w.play();
    later.retry();
    await settle(later);
    same([later.P.asOf, later.P.missing, Object.keys(later.P.lobbies).length > 20], [null, ["lobbies"], true], "a new lobby that didn't come");

    // half the people
    w.down = /enemy/;
    later.want(["people"]);
    await settle(later);
    same([later.P.mates.length, later.P.rivals, later.P.missing.includes("rivals"), later.P.missing.includes("mates")], [8, [], true, false], "half the people");

    const nobody = visit(world(0), shelf(), ALL);
    await settle(nobody);
    same([nobody.P.noGames, nobody.P.missing, nobody.P.waits.size], [true, [], 0], "an account without games");

    // stores that don't work: as on a first visit, and soon
    for(const [what, bad] of [["hangs", {get: () => new Promise(() => {}), put: async () => {}}], ["refuses", {get: async () => Promise.reject(new Error("no")), put: async () => {}}], ["holds another version", {get: async () => [{id: ME, v: 0}], put: async () => {}}]]) {

        const from = Date.now(), x = visit(world(30), bad);
        while(!x.P.games.length && Date.now() - from < 3000)
            await tick();
        expect(x.P.games.length > 0 && Date.now() - from < 900, `a store that ${what}: ${Date.now() - from} ms`);

    }

}


// ------------------------------------------------------------ the day's buy times
{

    const w = world(5), store = shelf(), d = visit(w, store);
    await settle(d);
    let calls = 0;
    const ask = async () => ++calls;
    same([await d.live("a", ask), await d.live("a", ask), d.known("a"), await d.live("b", ask, () => false), d.known("b"), await d.live("b", ask)], [1, 1, 1, 2, undefined, 3], "an answer for the day");
    await saved();
    const again = visit(w, store);
    await settle(again);
    same([await again.live("a", ask), calls], [1, 3], "the same day, another visit");
    now += DAY;
    same([again.known("a"), await again.live("a", ask)], [undefined, 4], "the next day");

}


// ------------------------------------------------------------ any order of visits
{

    let visits = 0;
    for(let round = 0; round < 40; round++) {

        const w = world([3, 60, 180, 260][round % 4]), store = shelf(), seen = {lobbies: new Map(), lanes: new Map(), more: new Map()};
        let tabs = [];
        for(let step = 0; step < 14; step++) {

            now += Math.floor(random() * 4 * 3600000);
            const played = random() < 0.1 ? 230 : Math.floor(random() * 4);
            for(let i = 0; i < played; i++) {

                w.play();
                // some games are read whole only a while after they stand in the history
                w.games.at(-1).late = random() < 0.4;

            }
            for(const g of w.games)
                if(g.late && random() < 0.5)
                    g.late = false;
            w.down = random() < 0.15 ? /history|lobbies|rank/ : null;
            if(random() < 0.6 || !tabs.length)
                tabs = [openDossiers({api: w.api, store, clock: () => now, rest: 5}), ...tabs].slice(0, 2);
            const d = tabs[Math.floor(random() * tabs.length)].open(ME);
            d.want(ALL.filter(() => random() < 0.5));
            await settle(d);
            visits++;
            if(random() < 0.5)
                await saved();

        }
        // in the end every game is read, and the last visit finds the line up
        w.down = null;
        w.games.forEach((g) => (g.late = false));
        now += DAY + 1;
        await saved();
        w.asked.length = 0;
        const d = visit(w, store, ALL);
        await settle(d);
        d.retry();
        await settle(d);
        const had = w.asked.length, fresh = visit(w, shelf(), ALL);
        await settle(fresh);
        const [a, b] = [d.P, fresh.P].map((P) => ({...P, waits: [...P.waits], mates: null, rivals: null, names: null}));
        // (private lobbies are on the short list alone, and that one is longer for someone who came by often)
        const slim = (list) => [...list.slice(0, 200), ...list.slice(200).filter((m) => m.match_mode !== 2)].map((m) => m.net_worth);
        same([slim(a.history), a.climb.map((m) => [m.match_id, m.ranked_display_badge])], [slim(b.history), b.climb.map((m) => [m.match_id, m.ranked_display_badge])], `round ${round}: another history`);
        same([a.games, a.lobbies, a.rank, a.missing, a.waits], [b.games, b.lobbies, b.rank, b.missing, b.waits], `round ${round}: another file`);
        expect(had > 0, `round ${round}: nothing was asked`);

    }
    console.log(`any order: ${visits} visits`);

}
console[failed ? "error" : "log"](failed ? `${failed} failed, ${passed} passed` : `dossier: ${passed} checks, all good`);
process.exit(failed ? 1 : 0);
