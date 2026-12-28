// The office's data in the browser: the API client, the live-call cache and the snapshot, loaded
// while the room builds so neither waits for the other. `?data=<url>` reads one snapshot file
// instead of the usual ones, `?api=<url>` talks to another API (the tests' fake one).
// `info` is a plain summary for the page and the browser test.

import { makeClient } from "./data/client.js";
import { makeCache } from "./data/cache.js";
import { makeLookups } from "./data/lookups.js";
import { loadSnapshot, HOURLY } from "./data/snapshot.js";

const HOUR = 3600 * 1000, RETRY = 30 * 1000;


// the copy compile.mjs writes beside the page. It is never published, so only a page on this machine
// asks for it; a visitor's would get a 404 on every load
const localCopy = () => (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) ? [new URL("../data/snapshot.json", import.meta.url).href] : []);


export function openCaseFile({ onChange = () => {} } = {}) {

    const params = new URLSearchParams(location.search);
    const api = makeClient({ base: params.get("api") || undefined });
    const cache = makeCache();
    const info = { status: "loading", from: null, generatedAt: null, problems: [] };
    const file = { api, cache, info, snapshot: null, lookups: null };

    // a newer snapshot replaces the one in hand; an older or missing one changes nothing
    const use = (snapshot) => {

        if(!snapshot || (file.snapshot && snapshot.generated_at <= file.snapshot.generated_at))
            return;
        Object.assign(file, { snapshot, lookups: makeLookups(snapshot) });
        Object.assign(info, { status: "ready", from: "file", generatedAt: snapshot.generated_at });
        onChange(file);

    };

    async function load() {

        const urls = params.get("data") ? [params.get("data")] : [HOURLY, ...localCopy()];
        const got = await loadSnapshot({ urls });
        info.problems = got.problems;
        use(got.snapshot);
        if(file.snapshot)
            return;
        info.status = "none";
        onChange(file);
        // not one number to show: ask again soon rather than in an hour
        setTimeout(() => load().catch(() => {}), RETRY);

    }

    // done as soon as the first answer is in, or there is none
    file.ready = load().catch((err) => {

        info.status = file.snapshot ? info.status : "none";
        info.problems.push(String(err.message || err));
        onChange(file);

    });
    // the hourly job writes a new snapshot every hour; look again while the page stays open
    setInterval(() => load().catch(() => {}), HOUR);
    return file;

}
