// A few real matches with their whole metadata (/v1/matches/{id}/metadata), kept next to the pro
// database on the data branch. The page never reads them: they let the match analysis (analysis.js)
// be checked against real timelines offline, with dev/deadlock/real.mjs. One gzipped file per
// match, the newest few pro matches, one more added about twice a day.
import { readFile, writeFile, mkdir, rm, rename } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const KEEP = 6; // matches kept
const EVERY = 12 * 3600; // a new one at most this often (seconds)
const SETTLE = 2 * 3600; // only matches that ended this long ago, so the metadata is complete
const MAX_BYTES = 4 << 20; // a gzipped file bigger than this drops match_paths, then is skipped


async function writeAtomic(path, data) {

    await writeFile(path + ".tmp", data);
    await rename(path + ".tmp", path);

}


// Adds one sample when the newest is older than EVERY, drops the oldest past KEEP, and always
// writes samples/index.json (the publish step adds the folder). Never throws: a failed download
// leaves the samples as they were.
export async function updateSamples(api, db, dir, { now = Math.floor(Date.now() / 1000), log = () => {} } = {}) {

    const folder = join(dir, "samples");
    await mkdir(folder, { recursive: true });
    const index = await readFile(join(folder, "index.json"), "utf8").then(JSON.parse).catch(() => ({ matches: [] }));
    let list = index.matches || [];
    const newest = Math.max(0, ...list.map((s) => s.added || 0));
    let added = null;
    if(now - newest >= EVERY) {

        const have = new Set(list.map((s) => s.id));
        // full-length games only: a stomp under 25 minutes or a 50-minute siege shows little
        const candidates = Object.values(db.matches || {})
            .filter((m) => !have.has(m.id) && m.d >= 1500 && m.d <= 3000 && m.t + m.d <= now - SETTLE)
            .sort((a, b) => b.t - a.t)
            .slice(0, 3);
        for(const m of candidates) {

            try {

                const meta = await api.get(`/v1/matches/${m.id}/metadata`);
                const info = meta?.match_info || meta;
                if(!info?.players?.length)
                    continue;
                let data = gzipSync(JSON.stringify(meta), { level: 9 });
                if(data.length > MAX_BYTES && info.match_paths) {

                    delete info.match_paths;
                    data = gzipSync(JSON.stringify(meta), { level: 9 });

                }
                if(data.length > MAX_BYTES)
                    continue;
                const file = `${m.id}.json.gz`;
                await writeAtomic(join(folder, file), data);
                // avg: the database's average badge, which the metadata itself leaves out (real.mjs checks the page's rank against it)
                added = { id: m.id, t: m.t, d: m.d, avg: m.avg || null, file, bytes: data.length, added: now };
                list.push(added);
                break;

            }
            catch(e) {

                log(`  sample ${m.id} skipped: ${e.message}`);

            }

        }

    }
    list.sort((a, b) => b.t - a.t);
    for(const old of list.slice(KEEP))
        await rm(join(folder, old.file), { force: true });
    list = list.slice(0, KEEP);
    await writeAtomic(join(folder, "index.json"), JSON.stringify({ format: "deadlock-samples", version: 1, matches: list }, null, 1));
    return { added: added?.id || null, kept: list.length };

}
