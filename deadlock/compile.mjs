#!/usr/bin/env node
// Hourly compiler: pulls fresh matches from deadlock-api.com, updates the pro match database and
// writes the snapshot the page reads.
//
//   node deadlock/compile.mjs            # writes deadlock/data/snapshot.json, pro/, samples/ and v2/
//   node deadlock/compile.mjs --out DIR  # writes them somewhere else
//
// GitHub Actions runs this every hour (.github/workflows/deadlock-data.yml) and keeps both on
// the "deadlock-data" branch, which the page reads.
//
// Options (env): PRO_DAYS (how far back the pro database reaches, default 90), BACKFILL_DAYS
// (older days added per run until it gets there, default 14), GENERAL_DAYS (default 7),
// DEADLOCK_API_KEY (optional), DEADLOCK_API / DEADLOCK_WIKI (other base URLs, for the offline
// test; DEADLOCK_WIKI=off skips the wiki's item pictures).
// v2/ holds the same numbers as one small file per screen (files.js, next/data/v2.js), with the answers
// the pages would otherwise ask the API for (answers.js).
// The pro database is one compact file per week (store.js): 90 days of matches is about 40 MB as
// plain JSON and under 5 MB this way, and a run rewrites only the weeks that changed.
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { makeClient, buildSnapshot } from "./core.js";
import { loadStore, saveStore } from "./store.js";
import { updateSamples } from "./samples.js";

const root = dirname(fileURLToPath(import.meta.url));
const argOut = process.argv.indexOf("--out");
const outDir = argOut > 0 ? resolve(process.argv[argOut + 1]) : join(root, "data");
const log = (s) => console.log(new Date().toISOString().slice(11, 19), s);

async function writeJsonAtomic(path, data, replacer) {
    const tmp = path + ".tmp";
    await writeFile(tmp, JSON.stringify(data, replacer));
    await rename(tmp, path); // the page never sees a half-written file
}

// shows on the run's page on GitHub
const warn = (s) => process.env.GITHUB_ACTIONS && console.log("::warning::" + s.split("\n")[0]);


// The small files come last and may fail: the live page reads snapshot.json, which must be published
// whatever happens here. Then v2/ stays as the last run left it.
async function smallFiles() {

    try {

        const [{ saveFiles }, { loadAnswers, askAnswers, saveAnswers, answersOf }] = await Promise.all([import("./files.js"), import("./answers.js")]);
        const kept = await loadAnswers(outDir);
        const done = await askAnswers(kept, { S: snap, patches: await patches?.catch(() => null), base: process.env.DEADLOCK_API || undefined, apiKey: process.env.DEADLOCK_API_KEY, log });
        log(`Answers: ${done.calls} API calls; ${Object.entries(done.took).map(([name, s]) => `${name} ${s.toFixed(1)}s`).join(", ")}`);
        for(const s of done.stale)
            log(`  kept the last run's ${s}`);
        if(done.old.length)
            warn("The API hasn't answered for over a day: " + done.old.join(", "));

        const v2 = await saveFiles(outDir, snap, answersOf(kept, snap, dlns.players));
        await saveAnswers(outDir, kept);
        log(`Small files: ${v2.files} files, ${v2.changed} new, ${v2.removed} old ones dropped, ${Math.round(v2.bytes / 1024)} KB zipped`);

    }
    catch(e) {

        log("Small files not written: " + (e.stack || e));
        warn("The small files (v2/) were not written: " + (e.message || e));

    }

}

await mkdir(outDir, { recursive: true });
const dlns = JSON.parse(await readFile(join(root, "dlns-players.json"), "utf8"));
const store = await loadStore(outDir, { log });
const db = store.db;

const client = makeClient({ base: process.env.DEADLOCK_API || undefined, apiKey: process.env.DEADLOCK_API_KEY, log });
// the snapshot reads the patch notes for one line: the whole answer is kept for the small files
let patches = null;
const api = { ...client, get: (path, params) => (path === "/v2/patches" ? (patches = client.get(path, params)) : client.get(path, params)) };
const snap = await buildSnapshot({
    api,
    db,
    dlns,
    proDays: Number(process.env.PRO_DAYS) || 90,
    backfillDays: Number(process.env.BACKFILL_DAYS ?? 14),
    generalDays: Number(process.env.GENERAL_DAYS) || 7,
    wiki: process.env.DEADLOCK_WIKI === "off" ? false : process.env.DEADLOCK_WIKI || undefined,
    log,
});

const saved = await saveStore(outDir, db, store);
// rates and averages to 5 decimals (a thousandth of a percent point): every page shows at most 2, and
// the 16-digit floats were a sixth of the file the page downloads first
const trim = (k, v) => (typeof v === "number" && !Number.isInteger(v) ? Math.round(v * 1e5) / 1e5 : v);
await writeJsonAtomic(join(outDir, "snapshot.json"), snap, trim);
// a few whole matches for checking the match analysis offline (dev/deadlock/real.mjs)
const samples = await updateSamples(api, db, outDir, { log });
await smallFiles();
log(`Samples: ${samples.kept} kept${samples.added ? `, added ${samples.added}` : ""}`);
log(`Pro store: ${saved.weeks} weeks, ${saved.written} rewritten, ${saved.removed} dropped, ${Math.round(saved.bytes / 1024)} KB`);
log(`Done: ${snap.db.added} new pro matches, ${snap.db.total} in the database, ${snap.api_calls} API calls, ${snap.took_s}s`);
