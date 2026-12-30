// The first script of the page (index.html loads it beside everything else): asks for the small files the
// address reads, and for the player or match it names, while the rest of the scripts are still on their way.
// casefile.js goes on from `files`, `players`, `matches` and `api`.
// `?data=<url>` names another snapshot.json; the small files are in the folder v2/ beside it. `?api=<url>`
// talks to another API (the tests' fake one).

import { openFiles, browserStores } from "./data/db.js";
import { openDossiers } from "./data/dossier.js";
import { openMatches } from "./data/matches.js";
import { makeClient } from "./data/client.js";
import { needsOf } from "./data/names.js";
import { fileState, readsAll } from "./data/filestate.js";
import { HOURLY } from "./data/snapshot.js";

const asked = new URLSearchParams(location.search), other = asked.get("data");
// what compile.mjs writes beside the page. It is never published, so only a page on this machine asks for
// it; a visitor's would get a 404 on every load
const own = !other && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) ? [new URL("../data/snapshot.json", import.meta.url).href] : [];
// every snapshot.json this page may read
export const SNAPSHOTS = [other ? new URL(other, location.href).href : HOURLY, ...own];

const stores = browserStores();
export const files = openFiles({ roots: SNAPSHOTS.map((url) => new URL("v2/", url).href), first: window.firstIndex, store: stores.files });
files.read(needsOf(location.hash)).catch(() => {});

export const api = makeClient({ base: asked.get("api") || undefined });
export const players = openDossiers({ api, store: stores.players });
export const matches = openMatches({ api, store: stores.matches });
const [, kind, id] = location.hash.match(/^#\/(player|match)\/([1-9]\d{0,9})(?:\?|$)/) || [];
if(id) {

    const file = (kind === "player" ? players : matches).open(Number(id)), state = kind === "player" && fileState(location.hash.split("?")[1]);
    // the Builds sheet's own question goes with the first ones
    if(state.tab === "builds")
        file.want(["bought"], readsAll(state));

}
