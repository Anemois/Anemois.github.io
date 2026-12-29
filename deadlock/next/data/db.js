// The small files in the browser: the index, the files a screen names (names.js), and what earlier visits
// left in IndexedDB. No DOM: Node passes fakes.
//
// A screen's files come twice at most: at once from the last visit, whatever their age, then from the
// index of this hour, which is asked for at most every five minutes and names each file by its content.
// Only a file with another hash is fetched.
//
// Files of two indexes are never read together, because items are written as places in boot's list:
//   - a fresh answer takes every file from one index,
//   - a stored file remembers the boot it was read with and its index's time, and is only shown beside
//     that boot, and beside other files of that same time.

import { slug } from "./lookups.js";
import { VERSION, pathOf, hashIn } from "./names.js";

// GitHub's cache keeps an index this long, so asking sooner only gives the same one
export const FRESH_MS = 5 * 60 * 1000;
// how long the browser's own database may take before the page goes on without it
const PATIENCE_MS = 500;
const ANSWER_MS = 20000;


// ---------------------------------------------------------------- what stays in the browser

// The stores of IndexedDB "deadlock": what a record is found by, and how many stay (the ones opened last).
//   files     {name, v, hash, boot, t, content}
//   players   what dossier.js holds of one player, with the time they were last opened
//   matches   the same of a match (matches.js)
const STORES = { files: { key: "name" }, players: { key: "id", most: 30 }, matches: { key: "id", most: 60 } };
// one more with every change to STORES. Whatever a browser already has stays
const BASE = 3;

// -> {files, players, matches}, each {get(keys), put(records), drop(keys)}. Where the browser refuses the database
// (private windows, a full disk) every call simply finds or keeps nothing.
export function browserStores(open = () => globalThis.indexedDB.open("deadlock", BASE)) {

    const base = new Promise((done, lost) => {

        const ask = open();
        ask.onupgradeneeded = () => {

            for(const [name, { key, most }] of Object.entries(STORES))
                if(!ask.result.objectStoreNames.contains(name)) {

                    const s = ask.result.createObjectStore(name, { keyPath: key });
                    if(most)
                        s.createIndex("opened", "opened");

                }

        };
        ask.onsuccess = () => {

            // a newer page in another tab wants another version: let it
            ask.result.onversionchange = () => ask.result.close();
            done(ask.result);

        };
        ask.onerror = ask.onblocked = () => lost(ask.error || new Error("blocked"));

    });
    base.catch(() => {});

    // one transaction: `work` gets the store and may give back a function that reads the outcome
    const run = (name, mode, work) => base.then((db) => new Promise((done, lost) => {

        const t = db.transaction(name, mode), read = work(t.objectStore(name));
        t.oncomplete = () => done(read?.());
        t.onerror = t.onabort = () => lost(t.error);

    }));

    return Object.fromEntries(Object.entries(STORES).map(([name, { most }]) => [name, {
        get: (keys) => run(name, "readonly", (s) => {

            const asks = keys.map((k) => s.get(k));
            return () => asks.map((a) => a.result).filter(Boolean);

        }).catch(() => []),
        put: (records) => run(name, "readwrite", (s) => {

            records.forEach((r) => s.put(r));
            if(!most)
                return;
            // the keys, longest ago first
            const all = s.index("opened").getAllKeys();
            all.onsuccess = () => all.result.slice(0, -most).forEach((k) => s.delete(k));

        }).catch(() => {}),
        drop: (keys) => run(name, "readwrite", (s) => void keys.forEach((k) => s.delete(k))).catch(() => {}),
    }]));

}


const NOTHING = { get: async () => [], put: async () => {}, drop: async () => {} };


// ---------------------------------------------------------------- reading

// `roots`: the v2/ folders to read, the one with the newest index wins (a page on this machine also has
// what compile.mjs wrote beside it); `first`: the first root's index, already asked for by the page's
// <head>; `store`: browserStores().files
export function openFiles({ roots, first = null, store = NOTHING, fetchImpl = (...x) => globalThis.fetch(...x), clock = Date.now }) {

    // the newest record of every file read in this page, the answers on their way, and the files the last
    // index named that aren't there
    const held = new Map(), coming = new Map(), gone = new Set();
    let index = null, asked = null, askedAt = -Infinity, head = first, renewed = "", stuck = false;


    // -> the parsed answer, or null when there is no such file; a lost connection is tried once more
    async function get(url, init, ready = null) {

        for(let left = 1; ; left--) {

            try {

                const res = await (ready || fetchImpl(url, { signal: AbortSignal.timeout?.(ANSWER_MS), ...init }));
                if(res.status === 404)
                    return null;
                if(!res.ok)
                    throw new Error("HTTP " + res.status);
                return await res.json();

            }
            catch(e) {

                if(!left)
                    throw new Error(`${url.replace(/^.*\/v2\//, "v2/")}: ${e.message || e}`);
                ready = null;

            }

        }

    }


    // The newest index, asked for again after five minutes, or now because a file is gone (`again`: its
    // path). Null when there are no small files, or only some of a format this page can't read
    function ask(again = "") {

        // several screens may miss the same file at once: one new index is enough for them
        if(asked && (again ? again === renewed : clock() - askedAt < FRESH_MS))
            return asked;
        if(again)
            renewed = again;
        else
            gone.clear();
        askedAt = clock();
        const ready = head;
        head = null;
        const mine = asked = Promise.all(roots.map((root, i) => get(root + "index.json", again ? { cache: "no-cache" } : {}, i ? null : ready).then(
            (x) => (x?.v === VERSION && x.files?.boot ? { ...x, root } : null),
            (e) => (i ? null : Promise.reject(e))))).then((all) => {

            const best = all.filter(Boolean).reduce((a, b) => (!a || b.t > a.t ? b : a), null);
            // GitHub's servers don't change over at the same moment: an older index than the last says nothing new
            return best && index && best.t < index.t ? index : (index = best);

        });
        // a lost answer is asked for again the next time
        mine.catch(() => asked === mine && (asked = null));
        return mine;

    }


    // what is written to the store, so nothing is written twice
    const saved = new Map();
    // keeps a record in hand unless a newer one is; gives it back
    const hold = (r) => {

        if(!(held.get(r.name)?.t > r.t))
            held.set(r.name, r);
        return r;

    };


    const lost = (path) => Object.assign(new Error(`v2/${path} is gone`), { gone: path });

    // one file of an index: in hand, stored, or fetched once however many ask
    function file(from, name) {

        const hash = hashIn(from, name), boot = hashIn(from, "boot"), mine = held.get(name);
        if(mine?.hash === hash)
            return mine;
        const path = pathOf(name, hash);
        if(gone.has(path))
            throw lost(path);
        if(!coming.has(path))
            // named by its content, so whatever the browser still has of it is right
            coming.set(path, get(from.root + path, { cache: "force-cache" }).then((content) => {

                if(!content) {

                    gone.add(path);
                    throw lost(path);

                }
                return hold({ name, v: VERSION, hash, boot, t: from.t, content });

            }).finally(() => coming.delete(path)));
        return coming.get(path);

    }


    // ---- a screen's names -> files

    const heroIn = (from, key) => (hashIn(from, `hero/${key}`) ? key : from.slugs?.[key]);
    // the names in an index; one it doesn't have is left out
    async function named(from, names, boot) {

        const found = await Promise.all(names.map(async (name) => {

            const [folder, key] = name.split("/");
            if(folder === "hero")
                return `hero/${heroIn(from, key)}`;
            if(folder === "item")
                return shelfOf((await boot).content, key);
            // a group nobody is in reads as all pros, as the wire does
            return folder === "pro" && !hashIn(from, name) ? "pro/pro" : name;

        }));
        return [...new Set(found)].filter((name) => name && hashIn(from, name));

    }


    // what the names stand for in a stored boot; null for one it doesn't know
    const stored = (boot, name) => {

        const [folder, key] = name.split("/");
        if(folder === "item")
            return shelfOf(boot, key);
        if(folder !== "hero")
            return name;
        const at = boot.heroes.id.findIndex((id, i) => String(id) === key || slug(boot.heroes.name[i]) === key);
        return at < 0 ? null : `hero/${boot.heroes.id[at]}`;

    };


    // what an earlier visit left of these files, if they belong together
    async function left(names) {

        await recall(["boot"]);
        const boot = held.get("boot");
        if(!boot)
            return null;
        const real = [...new Set(names.map((n) => stored(boot.content, n)))];
        await recall(real.filter(Boolean));
        const files = real.map((n) => held.get(n));
        if(files.some((f) => !f || f.boot !== boot.hash || f.t !== files[0].t))
            return null;
        return viewOf([boot, ...files], files[0]?.t ?? boot.t);

    }


    async function recall(names) {

        const missing = names.filter((n) => !held.has(n));
        if(!missing.length || stuck)
            return;
        const late = new Promise((r) => setTimeout(() => r(null), PATIENCE_MS)), got = await Promise.race([store.get(missing), late]);
        // no answer at all: don't wait for it again
        stuck = !got;
        for(const r of got || [])
            if(r.v === VERSION && !held.has(r.name))
                held.set(r.name, r);

    }


    const viewOf = (records, t) => ({ t, key: records.map((r) => pathOf(r.name, r.hash)).join(" "), files: Object.fromEntries(records.map((r) => [r.name, r.content])) });


    async function take(from, names) {

        const one = async (name) => file(from, name), boot = one("boot");
        boot.catch(() => {});
        const real = await named(from, names, boot);
        const got = await Promise.all([boot, ...real.map(one)]);
        // all of them stand in this index, so they may be shown together the next time
        const now = got.map((r) => hold({ ...r, boot: hashIn(from, "boot"), t: from.t }));
        const news = now.filter((r) => held.get(r.name) === r && saved.get(r.name) !== `${r.hash} ${r.t}`);
        for(const r of news)
            saved.set(r.name, `${r.hash} ${r.t}`);
        if(news.length)
            store.put(news);
        return { ...viewOf(now, from.t), news: from.news };

    }


    return {
        // The files `names` stand for, boot always among them: {t: when their numbers were made, key: the
        // same for the same content, files: {name: content}, news: the board's numbers in the index}. `show` gets what an earlier visit left, if
        // anything, while this hour's are looked up; the answer is this hour's. Null when the branch has no small files.
        // Throws when they can't be had.
        async read(names, show = () => {}) {

            const index = ask();
            index.catch(() => {});
            const old = await left(names);
            if(old)
                show(old);
            let from = await index;
            if(!from)
                return null;
            try {

                return await take(from, names);

            }
            catch(e) {

                // a file this index names is gone, so the index was an old copy: once more with a new one
                const next = e.gone && await ask(e.gone);
                if(!next || next.t === from.t)
                    throw e;
                return take(next, names);

            }

        },
        // stored files that can't be read: fetched again the next time
        forget(names) {

            names.forEach((n) => held.delete(n));
            return store.drop(names);

        },
        fresh: () => clock() - askedAt < FRESH_MS,
    };

}


// "toxic-bullets" -> "items/weapon", from boot's columns; null for no such item
function shelfOf(boot, key) {

    let id = 0;
    const at = boot.items.id.findIndex((step, i) => String(id += step) === key || slug(boot.items.name[i]) === key);
    return at < 0 ? null : `items/${boot.items.slot[at]}`;

}
