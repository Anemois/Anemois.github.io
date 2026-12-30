// One match's answers over several visits (deadlock/next/data/matches.js), against a fake API and store:
//   - the match and the names are asked side by side, and a match seen before asks nothing,
//   - players the names don't cover are asked for by account; names that failed are asked for the next time,
//   - a match that isn't there, is empty or failed is never kept, and asked for again,
//   - buy times kept for the day, a store that hangs or refuses, only the last few in hand.
// That what is kept says the same as the whole answer: analysis.mjs, on real matches.
//
//   node dev/deadlock/matches.mjs

import path from "node:path";
import {isDeepStrictEqual} from "node:util";
import {fileURLToPath, pathToFileURL} from "node:url";

const next = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../deadlock/next/data");
const {openMatches, trimMatch} = await import(pathToFileURL(path.join(next, "matches.js")));
let failed = 0, passed = 0;
const same = (a, b, msg) => (isDeepStrictEqual(a, b) ? passed++ : (failed++, console.error(`FAIL: ${msg}: ${JSON.stringify(a)}, not ${JSON.stringify(b)}`)));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const HOUR = 3600000;
let now = Date.UTC(2026, 11, 28, 12);


// ------------------------------------------------------------ a fake API and store

const error = (status) => Object.assign(new Error("HTTP " + status), {status});
// `match`: a status in place of the match; `names`: the accounts the names' answer knows (null: it fails);
// `steam`: whether the other way to the names works
function world({match = 200, names = [1, 2, 3], steam = true, slow = 0} = {}) {

    const w = {match, names, steam, asked: [], open: 0, together: 0};
    const answer = async (what, make) => {

        w.asked.push(what);
        w.together = Math.max(w.together, ++w.open);
        await wait(1 + (what === "match" ? slow : 0));
        w.open--;
        return make();

    };
    const player = (id) => ({player_slot: id, account_id: id, team: id % 2, kills: id, pings: ["left out"], stats: [{time_stamp_s: 60, net_worth: 500, heal_lost: 3}]});
    w.api = {
        get: (url, q) => (url.endsWith("/metadata") ? answer("match", () => {

            if(w.match !== 200)
                throw error(w.match);
            return {match_info: {match_id: 77, duration_s: 1800, players: w.empty ? [] : [1, 2, 3].map(player).concat({player_slot: 4, account_id: 0}), watched_death_replays: []}};

        }) : answer("steam " + q.account_ids, () => {

            if(!w.steam)
                throw error(500);
            return q.account_ids.filter((id) => id !== 3).map((id) => ({account_id: id, personaname: "S" + id}));

        })),
        gql: () => answer("names", () => {

            if(!w.names)
                throw error(500);
            if(w.names === "nonsense")
                return undefined;
            return {names: w.names.map((id) => ({account_id: id, steam: id === 3 ? null : {personaname: "N" + id}}))};

        }),
    };
    return w;

}

// copies in, copies out, as the browser's
function shelf() {

    const kept = new Map(), s = {kept, puts: 0, get: async (ids) => ids.map((id) => structuredClone(kept.get(id))).filter(Boolean)};
    s.put = async (list) => void list.forEach((r) => (s.puts++, kept.set(r.id, structuredClone(r))));
    return s;

}

async function visit(w, store, id = 77) {

    const m = openMatches({api: w.api, store, clock: () => now, rest: 2}).open(id);
    await settle(m);
    return m;

}
async function settle(m) {

    for(let n = 0; n < 1000 && (n < 2 || m.busy); n++)
        await wait(1);
    await wait(10);

}
const asked = (w) => w.asked.splice(0).sort();


// ------------------------------------------------------------ the first visit and the next ones
{

    const w = world({slow: 20}), store = shelf(), seen = [];
    const m = openMatches({api: w.api, store, clock: () => now, rest: 2}).open(77, () => seen.push([m.status, Object.keys(m.names).length]));
    same([m.status, m.busy], ["loading", true], "before any answer");
    await settle(m);
    same([asked(w), w.together], [["match", "names"], 2], "the first visit asks both, side by side");
    same([m.status, m.busy, m.names], ["ready", false, {1: "N1", 2: "N2", 3: null}], "the first visit's match");
    same(seen.map(([s]) => s).filter((s, i, all) => s !== all[i - 1]), ["loading", "ready"], "news come with the names and with the match");
    same([m.mi.players[0].pings, m.mi.players[0].stats[0], m.mi.watched_death_replays, m.mi.duration_s], [undefined, {time_stamp_s: 60, net_worth: 500}, undefined, 1800], "only what is read is kept");

    now += 30 * 24 * HOUR;
    const again = await visit(w, store);
    same([asked(w), again.status, again.busy, again.names, again.mi], [[], "ready", false, m.names, m.mi], "a match seen before asks nothing, a month later too");
    same(store.kept.get(77).opened, now, "the store knows when it was opened last");
    const puts = store.puts;
    await visit(w, store);
    same(store.puts, puts, "opened again at once: not written again");

}

// ------------------------------------------------------------ names
{

    const w = world({names: [1]}), store = shelf();
    same([(await visit(w, store)).names, asked(w)], [{1: "N1", 2: "S2", 3: null}, ["match", "names", "steam 2,3"]], "players the names lack are asked for by account");
    await visit(w, store);
    same(asked(w), [], "an account Steam doesn't know isn't asked for again");

    const down = world({names: null, steam: false}), kept = shelf(), m = await visit(down, kept);
    same([m.status, m.names, asked(down)], ["ready", {}, ["match", "names", "steam 1,2,3"]], "no names: the match is still there");
    down.names = [1, 2, 3];
    same([(await visit(down, kept)).names, asked(down)], [{1: "N1", 2: "N2", 3: null}, ["names"]], "names that failed are asked for the next time, the match isn't");
    const odd = await visit(world({names: "nonsense"}), shelf());
    same([odd.status, odd.busy, odd.names], ["ready", false, {1: "S1", 2: "S2", 3: null}], "an answer that is no list of names counts as none");
    m.retry();
    await settle(m);
    same([Object.keys(m.names).length, asked(down)], [3, ["names"]], "or on a retry");

}

// ------------------------------------------------------------ no file
for(const [status, given] of Object.entries({none: {match: 404}, failed: {match: 500}, empty: {}})) {

    const w = world(given), store = shelf(), box = openMatches({api: w.api, store, clock: () => now, rest: 2}), m = box.open(77);
    w.empty = status === "empty";
    await settle(m);
    same([m.status, m.mi, store.kept.size], [status, null, 0], `${status}: not kept`);
    asked(w);
    Object.assign(w, {match: 200, empty: false});
    same(box.open(77) === m, true, `${status}: the same match`);
    same(m.status, "loading", `${status}: opened again it is asked for again`);
    await settle(m);
    same([m.status, asked(w).includes("match"), store.kept.size], ["ready", true, 1], `${status}: and is here now`);

}

// ------------------------------------------------------------ buy times, and stores that don't work
{

    const w = world(), store = shelf(), m = await visit(w, store);
    let calls = 0;
    const ask = () => m.live("order-1", async () => ++calls);
    same([await ask(), await ask()], [1, 1], "a buy time is asked for once a day");
    await m.live("order-2", async () => 5, () => false);
    await wait(10);
    const next = await visit(w, store);
    same([next.known("order-1"), next.known("order-2")], [1, undefined], "kept with the match, unless a call failed on the way");
    now += 24 * HOUR;
    same(next.known("order-1"), undefined, "and only for that day");

    for(const [what, bad] of Object.entries({hangs: {get: () => new Promise(() => {}), put: () => new Promise(() => {})}, refuses: {get: async () => { throw new Error("no"); }, put: async () => {}},
        "holds an older form": {get: async () => [{id: 77, v: 0, mi: "old"}], put: async () => {}}})) {

        const m = openMatches({api: world().api, store: bad, clock: () => now, rest: 2}).open(77);
        await wait(560);
        same([m.status, m.busy, m.mi?.players.length], ["ready", false, 4], `a store that ${what}`);

    }

    const box = openMatches({api: world().api, clock: () => now, rest: 2}), first = box.open(1);
    for(let id = 2; id <= 9; id++)
        box.open(id);
    same([box.open(9) === box.open(9), box.open(1) === first], [true, false], "only the last eight stay in hand");

}

// ------------------------------------------------------------ odd shapes
for(const mi of [{}, {players: null}, {players: [{}]}, {players: [{stats: null, death_details: [{death_pos: null}]}], match_paths: null, damage_matrix: {}, objectives: null}, {match_paths: {paths: null}, damage_matrix: {damage_dealers: [{}]}}])
    same(typeof trimMatch(mi), "object", `a match like ${JSON.stringify(mi)}`);

console.log(failed ? `\n${failed} failed, ${passed} passed` : `all ${passed} checks passed`);
process.exit(failed ? 1 : 0);
