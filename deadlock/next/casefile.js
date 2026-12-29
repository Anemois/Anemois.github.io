// The office's data in the browser. A screen names the small files it reads (data/names.js) and gets them
// as one view, {S, L, t, status}, numbers in the snapshot's shape with its lookups. `see` gives what is
// there now and `onChange` says when there is more; `load` waits. The files come from the last visit
// first and then from this hour (data/db.js).
//
// While the branch has no small files, or one can't be had, the view holds the whole snapshot.json
// instead: `S.heroes`, `S.ladders`, `S.patches` and `S.pro.wins` are then undefined, as they are in a
// small file whose answer never came, and the screens ask the API themselves.
// `?data=<url>` reads another snapshot.json and the v2/ beside it, `?api=<url>` talks to another API
// (first.js).

import { files, players, matches, api, SNAPSHOTS } from "./first.js";
import { makeCache } from "./data/cache.js";
import { makeLookups } from "./data/lookups.js";
import { loadSnapshot } from "./data/snapshot.js";
import { NEEDS, needsOf } from "./data/names.js";
import { unpack } from "./data/v2.js";
import { boardNews } from "./data/boardnews.js";
import { askTypical } from "./data/scores.js";

const MINUTE = 60 * 1000, HOUR = 60 * MINUTE, RETRY = 30 * 1000;


export function openCaseFile({ onChange = () => {} } = {}) {

    const cache = makeCache(), views = new Map(), problems = [];
    // the lookups of the newest view: names and pictures, for whoever has no view of their own yet
    let names = null;
    const file = { api, cache, players, matches, see, load, withPros, soon, typical };
    Object.defineProperty(file, "lookups", { get: () => names?.L ?? null });


    // a screen that fails to type itself is that screen's error, not a file that can't be read
    function tell() {

        try {

            onChange(file);

        }
        catch(e) {

            globalThis.reportError ? reportError(e) : console.error(e);

        }

    }


    // ------------------------------------------------------------ a view and its files

    // `x`: {t, key, S}. The same content under a new time only changes the age
    function put(v, x) {

        if(v.S && x.t < v.t)
            return;
        const same = v.key === x.key, S = same ? v.S : x.S();
        Object.assign(v, { t: x.t, key: x.key, status: "ready" });
        if(same) {

            Object.assign(S, { generated_at: x.t, news: x.news || S.news });
            return tell();

        }
        const look = makeLookups(S);
        Object.assign(v, { S, look });
        if(!names || names.t <= v.t)
            names = { t: v.t, L: look };
        v.arrived();
        tell();

    }


    const small = (x) => ({ ...x, S: () => unpack(x.files, x.t, x.news) });

    async function pull(v) {

        try {

            const got = await files.read(v.names, (x) => {

                try {

                    put(v, small(x));

                }
                catch(e) {

                    problems.push(`A stored file can't be read (${e.message}).`);
                    files.forget(Object.keys(x.files));

                }

            });
            if(got)
                return put(v, small(got));

        }
        catch(e) {

            problems.push(String(e.message || e));
            // what an earlier visit left is better than 166 KB over a line that just failed
            if(v.S)
                return again(v);

        }
        const S = await whole();
        if(S)
            return put(v, { t: S.generated_at, key: `snapshot ${S.generated_at}`, S: () => Object.assign(S, { news: boardNews(S) }) });
        if(!v.S) {

            v.status = "none";
            v.arrived();
            tell();

        }
        // not one number to show: ask again soon rather than in an hour
        again(v);

    }

    function again(v) {

        clearTimeout(v.retry);
        v.retry = setTimeout(() => refresh(v), RETRY);

    }


    // snapshot.json, asked once however many views want it, and again after five minutes
    let asked = null, askedAt = 0;
    function whole() {

        if(!asked || Date.now() - askedAt > 5 * MINUTE) {

            askedAt = Date.now();
            asked = loadSnapshot({ urls: SNAPSHOTS }).then((got) => {

                problems.push(...got.problems);
                if(!got.snapshot)
                    asked = null;
                return got.snapshot;

            });

        }
        return asked;

    }


    // one pull at a time for each view
    function refresh(v) {

        v.at = Date.now();
        v.waits = false;
        return (v.pulling ||= pull(v).catch((e) => problems.push(String(e.message || e))).finally(() => (v.pulling = null)));

    }


    // ------------------------------------------------------------ for the screens

    // The view of these files as it is now: {S, L, t, status}. S is null while they are on their way
    // (status "loading") or when nothing came ("none"). `later`: not before the address's own files
    function see(list, { later = false } = {}) {

        const key = list.join(" ");
        let v = views.get(key);
        if(!v) {

            v = { names: list, S: null, look: null, t: 0, key: "", status: "loading", at: Date.now(), pulling: null, get L() {

                return this.look || file.lookups;

            } };
            v.first = new Promise((r) => (v.arrived = r));
            views.set(key, v);
            const here = later && views.get(needsOf(location.hash).join(" "));
            v.waits = !!here;
            here ? here.first.then(() => v.waits && refresh(v)) : refresh(v);

        }
        // someone came for it before its turn
        else if(v.waits && !later)
            refresh(v);
        // an hour's page, or one come back to: the index is asked again, and usually nothing else
        else if(Date.now() - v.at > 5 * MINUTE)
            refresh(v);
        return v;

    }


    // the same view once it holds something, or it is known that nothing comes
    async function load(list) {

        const v = see(list);
        await v.first;
        return v;

    }


    // the same with hero `id`'s winning builds in it, or the pros' accounts to ask the API for them
    async function withPros(list, id) {

        const v = await load(list);
        return v.S?.heroes?.[id]?.builds === undefined ? load([...list, ...NEEDS.pros()]) : v;

    }


    // ------------------------------------------------------------ answers the small files don't have

    // An answer of the API as far as it is here: undefined while it is on its way (`onChange` says when it came),
    // null when it failed, and then it is asked for again after a while
    const answers = new Map();
    function soon(key, ask) {

        const had = answers.get(key);
        if(had && (had.got !== null || Date.now() - had.at < RETRY))
            return had.got;
        const x = { got: undefined, at: 0 };
        answers.set(key, x);
        cache.live(key, ask).catch(() => null).then((got) => {

            Object.assign(x, { got, at: Date.now() });
            tell();

        });

    }


    // The typical players a game is scored against, {hero: percentiles}: a rank group's, "all" or
    // "brawl". From the hourly job, or the API where it has none; undefined and null as above
    function typical(key) {

        const { S, status } = see(NEEDS.typical([key]));
        return S?.typical?.[key] ?? (S || status === "none" ? soon(`typical-${key}`, () => askTypical(api, key)) : undefined);

    }


    // done when heroes and items have their names, or never will
    file.ready = load(NEEDS.boot);
    // the view of the page's address, for its age and the tests
    const here = () => see(needsOf(location.hash));
    file.here = here;
    here();
    file.info = {
        problems,
        get status() {

            return here().status;

        },
        get generatedAt() {

            return here().t || null;

        },
        // "v2": small files, "file": the whole snapshot
        get from() {

            return here().S && (here().key.startsWith("snapshot") ? "file" : "v2");

        },
    };
    // the job writes new files every hour; look again while the page stays open
    setInterval(() => refresh(here()), HOUR);
    return file;

}
