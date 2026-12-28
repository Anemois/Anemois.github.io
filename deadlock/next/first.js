// The first script of the page (index.html loads it beside everything else): asks for the small files the
// address reads while the rest of the scripts are still on their way. casefile.js goes on from `files`.
// `?data=<url>` names another snapshot.json; the small files are in the folder v2/ beside it.

import { openFiles, browserStore } from "./data/db.js";
import { needsOf } from "./data/names.js";
import { HOURLY } from "./data/snapshot.js";

const other = new URLSearchParams(location.search).get("data");
// what compile.mjs writes beside the page. It is never published, so only a page on this machine asks for
// it; a visitor's would get a 404 on every load
const own = !other && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) ? [new URL("../data/snapshot.json", import.meta.url).href] : [];
// every snapshot.json this page may read
export const SNAPSHOTS = [other ? new URL(other, location.href).href : HOURLY, ...own];

export const files = openFiles({ roots: SNAPSHOTS.map((url) => new URL("v2/", url).href), first: window.firstIndex, store: browserStore() });
files.read(needsOf(location.hash)).catch(() => {});
