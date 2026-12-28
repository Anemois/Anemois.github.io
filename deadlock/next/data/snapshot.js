// The snapshot: every hero, item and pro number, compiled each hour by GitHub Actions onto the
// deadlock-data branch. Where it comes from, in order:
//   1. the hourly file and a copy next to the page, both asked at once; the newest wins,
//   2. the copy this browser saved from its own live pull, if that is newer and the file is old,
//   3. a smaller live pull from deadlock-api.com (about a minute), when nothing is younger than
//      two hours. It is saved for next time.
// The first answer comes back at once; a live pull that follows it arrives as `fresher`.
// No DOM: the browser passes in fetch and its storage, Node passes fakes.

export const STALE_S = 2 * 3600;
export const SAVED_KEY = "dl-live-snapshot";


// The hourly file; ?h= changes every hour so no cache in between serves an old one.
export function hourlyUrl(now = Date.now() / 1000) {

    return "https://raw.githubusercontent.com/Anemois/Anemois.github.io/deadlock-data/snapshot.json?h=" + Math.floor(now / 3600);

}


const newest = (list) => list.filter(Boolean).reduce((best, s) => (!best || s.generated_at > best.generated_at ? s : best), null);


// Every url at once, so a missing one costs no extra wait. -> { snapshot, problems }
async function fromFiles(urls, fetchImpl) {

    const problems = [];
    const got = await Promise.all(urls.map(async (url) => {

        try {

            const res = await fetchImpl(url, { cache: "no-cache" });
            if(!res.ok)
                throw new Error("HTTP " + res.status);
            const s = await res.json();
            if(!s?.generated_at || !s.assets)
                throw new Error("not a snapshot");
            return s;

        }
        catch(err) {

            problems.push(`No snapshot at ${url.split("?")[0]} (${err.message || err}).`);
            return null;

        }

    }));
    return { snapshot: newest(got), problems };

}


function readSaved(store) {

    try {

        const text = store?.get(SAVED_KEY);
        return text ? JSON.parse(text) : null;

    }
    catch {

        return null;

    }

}


// -> { snapshot, from: "file" | "saved" | "live" | null, stale, problems, fresher }
// `fresher` is null, or a promise of { snapshot, error } from the live pull.
export async function loadSnapshot({ urls, fetchImpl = globalThis.fetch, store = null, pullLive = null, now = Date.now() / 1000 }) {

    const { snapshot: file, problems } = await fromFiles(urls, fetchImpl);
    const old = (s) => !s || now - s.generated_at > STALE_S;
    let snapshot = file, from = file ? "file" : null;
    if(old(file)) {

        const saved = readSaved(store);
        if(saved && (!file || saved.generated_at > file.generated_at)) {

            snapshot = saved;
            from = "saved";

        }

    }
    let fresher = null;
    if(old(snapshot) && pullLive) {

        fresher = pullLive().then((live) => {

            live.live = true;
            try {

                store?.set(SAVED_KEY, JSON.stringify(live));

            }
            catch { /* storage full: keep it in memory only */ }
            return { snapshot: live, error: null };

        }, (error) => ({ snapshot: null, error }));

    }
    // with nothing at all, wait for the live pull rather than answer "no data"
    if(!snapshot && fresher) {

        const got = await fresher;
        if(got.snapshot)
            return { snapshot: got.snapshot, from: "live", stale: false, problems, fresher: null };
        problems.push("Live pull failed: " + (got.error?.message || got.error));
        return { snapshot: null, from: null, stale: true, problems, fresher: null };

    }
    return { snapshot, from, stale: old(snapshot), problems, fresher };

}
