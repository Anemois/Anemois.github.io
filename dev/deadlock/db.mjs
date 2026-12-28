// The small files as the page gets them (deadlock/next/data/db.js, names.js), without a browser:
//   - a first visit asks the index, then the named files side by side; a second only the index and what changed,
//   - what is stored shows first, and is right: a view never holds files of two indexes, also when tabs write
//     over each other, checked on thousands of random hours, visits and lost answers,
//   - no index, one of another format, a file that is gone, a lost line, a store that refuses, is full or hangs.
//
//   node dev/deadlock/db.mjs        (3 seconds)

import path from "node:path";
import {isDeepStrictEqual} from "node:util";
import {fileURLToPath, pathToFileURL} from "node:url";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const {openFiles, browserStores, FRESH_MS} = await import(pathToFileURL(path.join(site, "deadlock/next/data/db.js")));
const {needsOf, pathOf} = await import(pathToFileURL(path.join(site, "deadlock/next/data/names.js")));
let failed = 0, passed = 0;
const expect = (ok, msg) => (ok ? passed++ : (failed++, failed < 25 && console.error("FAIL:", msg)));
const same = (a, b, msg) => expect(isDeepStrictEqual(a, b), `${msg}: ${JSON.stringify(a)}, not ${JSON.stringify(b)}`);
const lost = (p) => p.then(() => null, (e) => e);


// ------------------------------------------------------------ a branch, a browser's store and a clock

const ROOT = "https://branch/v2/";
const boot = (n) => ({n, heroes: {id: [1, 13], name: ["Infernus", "Haze"]}, items: {id: [5, 2], name: ["Toxic Bullets", "Spirit Lifesteal"], slot: ["weapon", "spirit"]}});


// a branch's files at hour `t`: `n` numbers each file's content, so {boot: 2} is boot's second version
function branch() {

    const served = new Map(), asked = [];
    let broken = () => null;
    return {
        asked, served,
        set broken(f) {

            broken = f;

        },
        publish(t, versions, extra = {}) {

            const files = {};
            for(const [name, n] of Object.entries(versions)) {

                const content = name === "boot" ? boot(n) : {n, name, hour: extra.hour?.[name] ?? null}, hash = `h${n}`, [folder, key] = name.split("/");
                served.set(ROOT + pathOf(name, hash), content);
                key ? ((files[folder] ||= {})[key] = hash) : (files[folder] = hash);

            }
            const index = {v: 1, t, files, slugs: {infernus: 1, haze: 13}, ...extra.index};
            served.set(ROOT + "index.json", index);
            return index;

        },
        async fetchImpl(url) {

            asked.push(url.replace(ROOT, ""));
            await null;
            const fault = broken(url.replace(ROOT, ""));
            if(fault === "lost")
                throw new TypeError("Failed to fetch");
            const found = fault !== 404 && served.get(url);
            // GitHub can give an older index than the last one
            const body = fault?.body ?? found;
            return body ? {status: 200, ok: true, json: async () => structuredClone(body)} : {status: 404, ok: false, json: async () => null};

        },
    };

}


const shelf = (kept = new Map()) => ({kept, get: async (names) => names.map((n) => kept.get(n)).filter(Boolean).map((r) => structuredClone(r)), put: async (rs) => void rs.forEach((r) => kept.set(r.name, structuredClone(r))),
    drop: async (names) => void names.forEach((n) => kept.delete(n))});
const FIRST = {boot: 1, lineup: 1, "hero/1": 1, "hero/13": 1, "items/all": 1, "items/weapon": 1, "items/spirit": 1, "pro/pro": 1};

let now = 0;
const visit = (B, store, more = {}) => openFiles({roots: [ROOT], store, fetchImpl: B.fetchImpl, clock: () => now, ...more});
const read = async (db, names) => {

    const shown = [];
    const got = await db.read(names, (v) => shown.push(v));
    return {got, shown};

};
const versions = (v) => v && Object.fromEntries(Object.entries(v.files).map(([k, x]) => [k, x.n]));


// ------------------------------------------------------------ first and later visits

{

    const B = branch(), store = shelf();
    B.publish(100, FIRST);
    const one = await read(visit(B, store), ["hero/haze"]);
    same([versions(one.got), one.got.t, one.shown.length], [{boot: 1, "hero/13": 1}, 100, 0], "a first visit");
    same(B.asked.splice(0), ["index.json", "boot.h1.json", "hero/13.h1.json"], "a first visit asks");

    // the same hour: only the index
    const two = await read(visit(B, store), ["hero/haze"]);
    same([versions(two.shown[0]), two.shown[0].key === two.got.key, B.asked.splice(0)], [{boot: 1, "hero/13": 1}, true, ["index.json"]], "a second visit");

    // a new hour changed the hero only
    B.publish(200, {...FIRST, "hero/13": 2});
    const three = await read(visit(B, store), ["hero/haze"]);
    same([three.shown[0].t, versions(three.shown[0])["hero/13"], three.got.t, versions(three.got)["hero/13"], B.asked.splice(0)], [100, 1, 200, 2, ["index.json", "hero/13.h2.json"]], "a visit an hour later");

    // boot changed: a hero read beside the old one is not shown beside the new one, though it may be right
    B.publish(300, {...FIRST, boot: 2, "hero/13": 2});
    await read(visit(B, store), ["lineup"]);
    B.asked.length = 0;
    const four = await read(visit(B, store), ["hero/haze"]);
    same([four.shown.length, versions(four.got), B.asked.splice(0)], [0, {boot: 2, "hero/13": 2}, ["index.json"]], "a stored hero of another boot");

    // several files are shown from the store only when they are of one hour
    await read(visit(B, store), ["hero/1", "hero/13"]);
    B.publish(400, {...FIRST, boot: 2, "hero/13": 3});
    await read(visit(B, store), ["hero/13"]);
    same((await read(visit(B, store), ["hero/1", "hero/13"])).shown.length, 0, "stored files of two hours are shown together");

    // an item's address: its shelf is known from boot; an unknown name leaves boot alone
    B.asked.length = 0;
    same(versions((await read(visit(B, shelf()), ["item/spirit-lifesteal"])).got), {boot: 2, "items/spirit": 1}, "an item's shelf");
    same(B.asked.splice(0), ["index.json", "boot.h2.json", "items/spirit.h1.json"], "an item asks");
    same(versions((await read(visit(B, store), ["item/7"])).got), {boot: 2, "items/spirit": 1}, "an item by its id");
    for(const name of ["hero/nobody", "item/nothing", "ladder/Mars", "patches"])
        same(versions((await read(visit(B, store), [name])).got), {boot: 2}, `${name}: not in the index`);
    same(versions((await read(visit(B, store), ["pro/e6"])).got), {boot: 2, "pro/pro": 1}, "a group nobody is in");

}


// ------------------------------------------------------------ one page left open

{

    const B = branch(), db = visit(B, shelf());
    B.publish(100, FIRST);
    await Promise.all([read(db, ["lineup"]), read(db, ["lineup"]), read(db, ["hero/13", "lineup"])]);
    same([...B.asked].sort(), ["boot.h1.json", "hero/13.h1.json", "index.json", "lineup.h1.json"], "several at once ask for a file once");
    B.asked.length = 0;
    B.publish(200, {...FIRST, lineup: 2});
    now += FRESH_MS - 1;
    same([versions((await read(db, ["lineup"])).got).lineup, B.asked.length], [1, 0], "the index is asked again too soon");
    now += 1;
    same([versions((await read(db, ["lineup"])).got).lineup, B.asked.splice(0)], [2, ["index.json", "lineup.h2.json"]], "five minutes later");
    // an older copy of the index says nothing new
    B.publish(100, FIRST);
    now += FRESH_MS;
    same(versions((await read(db, ["lineup"])).got).lineup, 2, "an older index takes the newer one's place");

    // the index the page's <head> asked for is used, once
    const C = branch(), index = C.publish(100, FIRST);
    const early = visit(C, shelf(), {first: Promise.resolve({status: 200, ok: true, json: async () => index})});
    await read(early, ["lineup"]);
    same(C.asked.splice(0), ["boot.h1.json", "lineup.h1.json"], "the head's index is asked for again");
    now += FRESH_MS;
    await read(early, ["lineup"]);
    same(C.asked.splice(0), ["index.json"], "the head's index is used twice");
    // ... and when the head's was lost, asked for again at once
    same(versions((await read(visit(C, shelf(), {first: Promise.reject(new TypeError("Failed to fetch"))}), ["lineup"])).got), {boot: 1, lineup: 1}, "the head's index was lost");

    // two folders: the newer one's files, and one that fails doesn't matter
    const D = branch(), LOCAL = "http://localhost/v2/";
    D.publish(100, FIRST);
    D.served.set(LOCAL + "index.json", {v: 1, t: 150, files: {boot: "h7", lineup: "h7"}, slugs: {}});
    D.served.set(LOCAL + "boot.h7.json", boot(7));
    D.served.set(LOCAL + "lineup.h7.json", {n: 7});
    same(versions((await read(visit(D, shelf(), {roots: [ROOT, LOCAL]}), ["lineup"])).got), {boot: 7, lineup: 7}, "the newer of two folders");
    same(versions((await read(visit(D, shelf(), {roots: [ROOT, "http://nowhere/v2/"]}), ["lineup"])).got), {boot: 1, lineup: 1}, "a second folder that isn't there");

}


// ------------------------------------------------------------ faults

{

    const B = branch(), store = shelf();
    same((await read(visit(B, store), ["lineup"])).got, null, "a branch without small files");
    B.publish(100, FIRST, {index: {v: 2}});
    same((await read(visit(B, store), ["lineup"])).got, null, "an index of another format");
    B.publish(100, FIRST);
    await read(visit(B, store), ["lineup"]);

    // an old copy of the index names a file that is gone: the newest index is asked, and all files are its own
    const old = B.publish(200, {...FIRST, boot: 2, lineup: 2});
    B.publish(500, {...FIRST, boot: 5, lineup: 5});
    B.served.delete(ROOT + "lineup.h2.json");
    let first = true;
    B.broken = (name) => (name === "index.json" && first ? (first = false, {body: old}) : null);
    const healed = await read(visit(B, store), ["lineup"]);
    same([versions(healed.got), healed.got.t], [{boot: 5, lineup: 5}, 500], "a file that is gone");
    // gone for good: that is said, not a page with half its numbers
    B.broken = (name) => (name.startsWith("hero/13") ? 404 : null);
    expect(/gone/.test((await lost(visit(B, store).read(["hero/13"])))?.message), "a file gone for good isn't told");

    // a lost line: once more, then it is told, and what is stored has been shown
    let left = 1;
    B.broken = (name) => (name.startsWith("lineup") && left-- > 0 ? "lost" : null);
    same(versions((await read(visit(B, shelf()), ["lineup"])).got), {boot: 5, lineup: 5}, "one lost answer");
    B.broken = () => "lost";
    const shown = [], db = visit(B, store);
    expect((await lost(db.read(["lineup"], (v) => shown.push(v)))) instanceof Error, "a dead line isn't told");
    same(shown.map(versions), [{boot: 5, lineup: 5}], "a dead line: the last visit's numbers");
    // the line is back: no five minutes' wait
    B.broken = () => null;
    same(versions((await read(db, ["lineup"])).got), {boot: 5, lineup: 5}, "the line is back");

    // stores that don't work: the page is as on a first visit
    const refuse = () => {

        throw new DOMException("no", "SecurityError");

    };
    const never = {get: () => new Promise(() => {}), put: () => new Promise(() => {}), drop: () => new Promise(() => {})};
    for(const [what, bad] of [["refused at once", browserStores(refuse).files], ["never opens", browserStores(() => ({})).files], ["hangs", never], ["is full", {...shelf(), put: async () => {}}]]) {

        const from = Date.now(), page = visit(B, bad);
        same([versions((await read(page, ["lineup"])).got), versions((await read(page, ["hero/1", "lineup"])).got)], [{boot: 5, lineup: 5}, {boot: 5, "hero/1": 1, lineup: 5}], `a store that ${what}`);
        expect(Date.now() - from < 900, `a store that ${what}: ${Date.now() - from} ms`);

    }

    // a stored record of another format, or without its boot, is as good as none
    const odd = shelf(new Map([["boot", {name: "boot", v: 0, hash: "h5", boot: "h5", t: 500, content: {}}], ["lineup", {name: "lineup", v: 1, hash: "h5", boot: "h5", t: 500, content: {n: 5}}]]));
    const r = await read(visit(B, odd), ["lineup"]);
    same([r.shown.length, versions(r.got)], [0, {boot: 5, lineup: 5}], "a stored file of another format");

}


// ------------------------------------------------------------ random hours, visits and tabs

// Every file's content says which hours it is right for. A view is right when one hour fits all its files.
{

    let seed = 7;
    const dice = (n) => (seed = (seed * 48271) % 2147483647) % n;
    const NAMES = Object.keys(FIRST), WANTS = [["lineup"], ["hero/haze"], ["hero/1", "hero/13"], ["item/toxic-bullets"], ["items/all"], ["pro/pro", "hero/13"], []];
    let views = 0, early = 0, errors = 0;
    for(let round = 0; round < 60; round++) {

        const B = branch(), store = shelf(), hours = [], at = {...FIRST};
        let t = 1000, tabs = [], next = 1;
        const hour = () => {

            for(const n of NAMES)
                if(dice(n === "boot" ? 4 : 2) === 0)
                    at[n] = ++next;
            hours.push({t: (t += 3600), index: B.publish(t, at), at: {...at}});
            // the job keeps the files of its last three indexes
            const stay = new Set(hours.slice(-3).flatMap((h) => Object.entries(h.at).map(([n, v]) => ROOT + pathOf(n, "h" + v))));
            for(const url of B.served.keys())
                if(!stay.has(url) && !url.endsWith("index.json"))
                    B.served.delete(url);

        };
        hour();
        // now and then an old copy of the index, or no answer
        B.broken = (name) => (dice(30) === 0 ? "lost" : name === "index.json" && dice(4) === 0 ? {body: hours[Math.max(0, hours.length - 1 - dice(5))].index} : null);
        const right = (v) => hours.some((h) => Object.entries(v.files).every(([n, x]) => h.at[n] === x.n) && h.t === v.t);
        for(let step = 0; step < 40; step++) {

            const what = dice(6);
            if(what === 0)
                hour();
            else if(what === 1)
                now += FRESH_MS;
            else if(what === 2 || !tabs.length)
                tabs = [visit(B, store), ...tabs].slice(0, 3);
            // up to three tabs read at once, over one store
            await Promise.all(tabs.slice(0, 1 + dice(3)).map((tab) => tab.read(WANTS[dice(WANTS.length)], (v) => {

                early++;
                expect(right(v), `random hours: stored files of two indexes, ${JSON.stringify([v.t, versions(v)])}`);

            }).then((v) => {

                views++;
                expect(v && right(v), `random hours: files of two indexes, ${JSON.stringify(v && [v.t, versions(v)])}`);

            }, () => errors++)));

        }

    }
    expect(views > 2000 && early > 500 && errors < views / 5, `random hours: ${views} views, ${early} from the store, ${errors} lost`);

}


// ------------------------------------------------------------ addresses

for(const [hash, want] of Object.entries({"": [], "#/": [], "#/players/haze": [], "#/player/12?tab=builds": [], "#/heroes?rank=high": ["lineup"], "#/hero/Mo%20x?tab=time": ["hero/mo x"], "#/items?slot=weapon": ["items/all"],
    "#/item/toxic-bullets": ["item/toxic-bullets"], "#/pro": ["pro/pro"], "#/pro?c=e6&range=30": ["pro/e6"], "#/pro?c=nonsense": ["pro/pro"], "#/leaderboard?region=Asia": ["ladder/Asia"], "#/leaderboard?hero=haze": ["pro/dlns"],
    "#/patches?p=2": ["patches"], "#/matches": ["reels"], "#/match/5": ["reels"], "#/board": ["lineup"], "#/hero/%E0%A4%A": ["hero/%E0%A4%A"], "#/hero/": []}))
    same(needsOf(hash), want, `the files of ${hash || "no address"}`);

console[failed ? "error" : "log"](failed ? `${failed} failed` : `db: ${passed} checks, all good`);
process.exit(failed ? 1 : 0);
