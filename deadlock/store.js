// The pro match database on disk (Node only; the hourly job uses it, the page never does).
//
// Matches are kept in one file per week, pro/<monday>.json.gz, plus pro/index.json with the
// cursors and the list of weeks. Each week file is columnar: one list per field (hero ids,
// kills, souls, ...), with match ids, start times and buy times stored as differences, and
// account and item ids as indexes into a sorted list. That zips to about half the size of the
// same matches as objects, and it is exact: decodeWeek(encodeWeek(x)) gives back x.
//
// Store and keep:
//   - a run only rewrites the weeks whose matches changed (usually just this week), so the rest
//     of the files stay byte for byte the same and the publish step only uploads the new ones;
//   - a week whose matches all fell out of the window (PRO_DAYS) is deleted as a whole file;
//   - a week file that can't be read is skipped, and the backfill walks back over it again.
import { readFile, writeFile, mkdir, rename, rm } from "node:fs/promises";
import { gzipSync, gunzipSync } from "node:zlib";
import { join } from "node:path";

const DAY = 86400;
const WEEK = 7 * DAY;
const MONDAY = 4 * DAY; // 1970-01-01 was a Thursday
const FORMAT = "deadlock-pro-week";


// The Monday 00:00 UTC that starts the week holding time t.
export function weekStart(t) {

    return Math.floor((t - MONDAY) / WEEK) * WEEK + MONDAY;

}


const weekName = (start) => new Date(start * 1000).toISOString().slice(0, 10);
const diffs = (list) => list.map((v, i) => (i ? v - list[i - 1] : v));
const sums = (list) => {

    let run = 0;
    return list.map((v) => (run += v));

};


// Matches (core.js packMatch shape) -> one week's columnar object.
export function encodeWeek(matches) {

    const ms = matches.slice().sort((a, b) => a.id - b.id);
    const ps = ms.flatMap((m) => m.p);
    const accounts = [...new Set(ps.map((p) => p.a))].sort((a, b) => a - b);
    const items = [...new Set(ps.flatMap((p) => p.u.map((u) => u[0])))].sort((a, b) => a - b);
    const teams = [...new Set([...ms.map((m) => m.win), ...ps.map((p) => p.tm)])];
    const at = new Map(accounts.map((a, i) => [a, i]));
    const it = new Map(items.map((x, i) => [x, i]));
    const col = (f) => ps.map(f);
    return {
        format: FORMAT, version: 1, n: ms.length, teams, accounts: diffs(accounts), items,
        id: diffs(ms.map((m) => m.id)), t: diffs(ms.map((m) => m.t)), d: ms.map((m) => m.d),
        avg: ms.map((m) => m.avg ?? -1), win: ms.map((m) => teams.indexOf(m.win)), np: ms.map((m) => m.p.length),
        // per player, in match order
        a: col((p) => at.get(p.a)), h: col((p) => p.h), tw: col((p) => teams.indexOf(p.tm) * 2 + (p.w ? 1 : 0)),
        k: col((p) => p.k), de: col((p) => p.de), as: col((p) => p.as), nw: col((p) => p.nw), r: col((p) => p.r),
        // purchases: count per player, then item, buy time (difference from the last buy) and
        // sell time (0 = kept, else seconds after the buy + 1)
        nu: col((p) => p.u.length),
        ui: ps.flatMap((p) => p.u.map((u) => it.get(u[0]))),
        ut: ps.flatMap((p) => diffs(p.u.map((u) => u[1]))),
        us: ps.flatMap((p) => p.u.map((u) => (u[2] ? u[2] - u[1] + 1 : 0))),
    };

}


// One week's columnar object -> matches, exactly as they went in.
export function decodeWeek(w) {

    if(w?.format !== FORMAT || w.version !== 1 || w.np.length !== w.n)
        throw new Error("not a pro week file");
    const accounts = sums(w.accounts), ids = sums(w.id), times = sums(w.t);
    const out = [];
    let pi = 0, ui = 0;
    for(let i = 0; i < w.n; i++) {

        const p = [];
        for(let j = 0; j < w.np[i]; j++, pi++) {

            const u = [];
            let buy = 0;
            for(let k = 0; k < w.nu[pi]; k++, ui++) {

                buy += w.ut[ui];
                u.push([w.items[w.ui[ui]], buy, w.us[ui] ? buy + w.us[ui] - 1 : 0]);

            }
            p.push({ a: accounts[w.a[pi]], h: w.h[pi], tm: w.teams[w.tw[pi] >> 1], w: (w.tw[pi] & 1) === 1,
                k: w.k[pi], de: w.de[pi], as: w.as[pi], nw: w.nw[pi], r: w.r[pi], u });

        }
        out.push({ id: ids[i], t: times[i], d: w.d[i], avg: w.avg[i] === -1 ? null : w.avg[i], win: w.teams[w.win[i]], p });

    }
    return out;

}


// A week's fingerprint: changes whenever a match is added or dropped.
const signOf = (list) => `${list.length}:${list.reduce((s, m) => s + m.id, 0)}`;


function byWeek(matches) {

    const weeks = new Map();
    for(const m of matches) {

        const w = weekName(weekStart(m.t));
        if(!weeks.has(w))
            weeks.set(w, []);
        weeks.get(w).push(m);

    }
    return weeks;

}


async function writeAtomic(path, data) {

    await writeFile(path + ".tmp", data);
    await rename(path + ".tmp", path);

}


// The database as core.js wants it ({matches, cursor, oldest, updated}), plus what saveStore
// needs to tell changed weeks from unchanged ones. Reads pro/ in `dir`, or the older single
// pro-db.json.gz / pro-db.json once, which then gets split into weeks on save.
export async function loadStore(dir, { log = () => {} } = {}) {

    const index = await readFile(join(dir, "pro", "index.json"), "utf8").then(JSON.parse).catch(() => null);
    if(!index)
        return { db: await readLegacy(dir, log), signs: {}, files: [] };

    const db = { matches: {}, cursor: index.cursor || {}, oldest: index.oldest, updated: index.updated };
    const signs = {};
    for(const w of index.weeks || []) {

        try {

            const list = decodeWeek(JSON.parse(gunzipSync(await readFile(join(dir, "pro", w.file))).toString("utf8")));
            for(const m of list)
                db.matches[m.id] = m;
            signs[w.week] = signOf(list);

        }
        catch(e) {

            // walk the backfill back over this week again
            log(`  pro week ${w.week} unreadable (${e.message}); it will be downloaded again`);
            const end = Date.parse(w.week + "T00:00:00Z") / 1000 + WEEK;
            db.oldest = Math.max(db.oldest || 0, Math.min(end, index.updated || end));

        }

    }
    return { db, signs, files: (index.weeks || []).map((w) => w.file) };

}


async function readLegacy(dir, log) {

    for(const [file, unzip] of [["pro-db.json.gz", true], ["pro-db.json", false]]) {

        try {

            const raw = await readFile(join(dir, file));
            const db = JSON.parse(unzip ? gunzipSync(raw).toString("utf8") : raw.toString("utf8"));
            log(`  moving ${file} (${Object.keys(db.matches || {}).length} matches) into weekly files`);
            return db;

        }
        catch {

            // try the next one

        }

    }
    return { matches: {}, cursor: {} };

}


// Writes the weeks that changed, deletes the weeks that are gone, then the index.
export async function saveStore(dir, db, { signs = {}, files = [] } = {}) {

    const folder = join(dir, "pro");
    await mkdir(folder, { recursive: true });
    const weeks = [...byWeek(Object.values(db.matches || {}))].sort(([a], [b]) => (a < b ? -1 : 1));
    const listed = [];
    let written = 0, bytes = 0;
    for(const [week, list] of weeks) {

        const file = week + ".json.gz";
        let size;
        if(signs[week] !== signOf(list) || !files.includes(file)) {

            const data = gzipSync(JSON.stringify(encodeWeek(list)), { level: 9 });
            await writeAtomic(join(folder, file), data);
            size = data.length;
            written++;

        }
        else
            size = (await readFile(join(folder, file))).length;
        bytes += size;
        listed.push({ week, file, count: list.length, bytes: size });

    }
    const keep = new Set(listed.map((w) => w.file));
    const removed = files.filter((f) => !keep.has(f));
    for(const f of removed)
        await rm(join(folder, f), { force: true });
    await writeAtomic(join(folder, "index.json"), JSON.stringify({
        format: "deadlock-pro-index", version: 1, updated: db.updated, oldest: db.oldest, cursor: db.cursor, weeks: listed,
    }, null, 1));
    return { weeks: listed.length, written, removed: removed.length, bytes };

}
