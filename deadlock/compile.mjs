#!/usr/bin/env node
// Hourly compiler: pulls fresh matches from deadlock-api.com, updates the pro match database and
// writes the snapshot the page reads.
//
//   node deadlock/compile.mjs            # writes deadlock/data/snapshot.json and pro-db.json
//   node deadlock/compile.mjs --out DIR  # writes them somewhere else
//
// GitHub Actions runs this every hour (.github/workflows/deadlock-data.yml) and keeps the two
// files on the "deadlock-data" branch, which the page reads.
//
// Options (env): PRO_DAYS (default 7), GENERAL_DAYS (default 7), DEADLOCK_API_KEY (optional),
// DEADLOCK_API (override the base URL, used by the offline test).
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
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
    await writeFile(tmp, JSON.stringify(data));
    await rename(tmp, path); // the page never sees a half-written file
}

await mkdir(outDir, { recursive: true });
const dlns = JSON.parse(await readFile(join(root, "dlns-players.json"), "utf8"));
const dbPath = join(outDir, "pro-db.json");
const db = await readJson(dbPath, { matches: {}, cursor: {} });

const api = makeClient({ base: process.env.DEADLOCK_API || undefined, apiKey: process.env.DEADLOCK_API_KEY, log });
const snap = await buildSnapshot({
    api,
    db,
    dlns,
    proDays: Number(process.env.PRO_DAYS) || 7,
    generalDays: Number(process.env.GENERAL_DAYS) || 7,
    log,
});

await writeJsonAtomic(dbPath, db);
await writeJsonAtomic(join(outDir, "snapshot.json"), snap);
log(`Done: ${snap.db.added} new pro matches, ${snap.db.total} in the database, ${snap.api_calls} API calls, ${snap.took_s}s`);
