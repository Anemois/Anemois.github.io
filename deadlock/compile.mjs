#!/usr/bin/env node
// Hourly compiler: pulls fresh matches from deadlock-api.com, updates the pro match database and
// writes the snapshot the page reads.
//
//   node deadlock/compile.mjs            # writes deadlock/data/snapshot.json and pro-db.json.gz
//   node deadlock/compile.mjs --out DIR  # writes them somewhere else
//
// GitHub Actions runs this every hour (.github/workflows/deadlock-data.yml) and keeps the two
// files on the "deadlock-data" branch, which the page reads.
//
// Options (env): PRO_DAYS (how far back the pro database reaches, default 90), BACKFILL_DAYS
// (older days added per run until it gets there, default 14), GENERAL_DAYS (default 7),
// DEADLOCK_API_KEY (optional), DEADLOCK_API / DEADLOCK_WIKI (other base URLs, for the offline
// test; DEADLOCK_WIKI=off skips the wiki's item pictures).
// The pro database is stored gzipped: 90 days of matches is about 40 MB as JSON, 9 MB zipped.
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { gzipSync, gunzipSync } from "node:zlib";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { makeClient, buildSnapshot } from "./core.js";

const root = dirname(fileURLToPath(import.meta.url));
const argOut = process.argv.indexOf("--out");
const outDir = argOut > 0 ? resolve(process.argv[argOut + 1]) : join(root, "data");
const log = (s) => console.log(new Date().toISOString().slice(11, 19), s);

async function readJson(path, fallback) {
    try {
        return JSON.parse(await readFile(path, "utf8"));
    } catch {
        return fallback;
    }
}
async function writeJsonAtomic(path, data) {
    const tmp = path + ".tmp";
    await writeFile(tmp, path.endsWith(".gz") ? gzipSync(JSON.stringify(data)) : JSON.stringify(data));
    await rename(tmp, path); // the page never sees a half-written file
}
// The zipped database, or an older plain one from before it was zipped.
async function readDb(dir) {
    try {
        return JSON.parse(gunzipSync(await readFile(join(dir, "pro-db.json.gz"))).toString("utf8"));
    } catch {
        return readJson(join(dir, "pro-db.json"), { matches: {}, cursor: {} });
    }
}

await mkdir(outDir, { recursive: true });
const dlns = JSON.parse(await readFile(join(root, "dlns-players.json"), "utf8"));
const dbPath = join(outDir, "pro-db.json.gz");
const db = await readDb(outDir);

const api = makeClient({ base: process.env.DEADLOCK_API || undefined, apiKey: process.env.DEADLOCK_API_KEY, log });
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

await writeJsonAtomic(dbPath, db);
await writeJsonAtomic(join(outDir, "snapshot.json"), snap);
log(`Done: ${snap.db.added} new pro matches, ${snap.db.total} in the database, ${snap.api_calls} API calls, ${snap.took_s}s`);
