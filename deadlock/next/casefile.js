// The office's data in the browser: the API client, the live-call cache and the snapshot, loaded
// while the room builds so neither waits for the other. `?data=<url>` reads one snapshot file
// instead of the usual ones, `?api=<url>` talks to another API (the tests' fake one).
// `info` is a plain summary for the page and the browser test.

import { makeClient } from "./data/client.js";
import { makeCache } from "./data/cache.js";
import { makeLookups } from "./data/lookups.js";
import { loadSnapshot, hourlyUrl } from "./data/snapshot.js";

const HOUR = 3600 * 1000;


// localStorage, or nothing when the browser refuses it (private windows, full storage)
const storage = {
    get: (key) => {

        try {

            return localStorage.getItem(key);

        }
        catch {

            return null;

        }

    },
    set: (key, value) => localStorage.setItem(key, value),
};


// the copy compile.mjs writes beside the page. It is never published, so only a page on this machine
// asks for it; a visitor's would get a 404 on every load
const localCopy = () => (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) ? [new URL("../data/snapshot.json", import.meta.url).href] : []);


export function openCaseFile({ onChange = () => {} } = {}) {

    const params = new URLSearchParams(location.search);
    const api = makeClient({ base: params.get("api") || undefined });
    const cache = makeCache();
    const info = { status: "loading", from: null, generatedAt: null, problems: [] };
    const file = { api, cache, info, snapshot: null, lookups: null };

    // the hourly job's own code builds the smaller live snapshot
    const pullLive = async () => {

        const [{ buildSnapshot }, dlns] = await Promise.all([
            import("../core.js"),
            fetch(new URL("../dlns-players.json", import.meta.url)).then((r) => r.json()),
        ]);
        return buildSnapshot({ api, db: { matches: {}, cursor: {} }, dlns, proDays: 2, generalDays: 7 });

    };

    // a newer snapshot replaces the one in hand; an older or missing one changes nothing
    const use = (snapshot, from) => {

        if(!snapshot || (file.snapshot && snapshot.generated_at <= file.snapshot.generated_at))
            return;
        Object.assign(file, { snapshot, lookups: makeLookups(snapshot) });
        Object.assign(info, { status: "ready", from, generatedAt: snapshot.generated_at });
        onChange(file);

    };

    async function load() {

        const urls = params.get("data") ? [params.get("data")] : [hourlyUrl(), ...localCopy()];
        const got = await loadSnapshot({ urls, store: storage, pullLive });
        info.problems = got.problems;
        use(got.snapshot, got.from);
        if(!file.snapshot) {

            info.status = "none";
            onChange(file);

        }
        const later = await got.fresher;
        if(later?.snapshot)
            use(later.snapshot, "live");
        else if(later?.error)
            info.problems.push("Live pull failed: " + (later.error.message || later.error));

    }

    file.ready = load().catch((err) => {

        info.status = file.snapshot ? info.status : "none";
        info.problems.push(String(err.message || err));
        onChange(file);

    });
    // the hourly job writes a new snapshot every hour; look again while the page stays open
    setInterval(() => load().catch(() => {}), HOUR);
    return file;

}
