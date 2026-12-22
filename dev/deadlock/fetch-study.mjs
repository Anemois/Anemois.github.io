// Fetches a folder of fresh real ranked matches for study.mjs and real.mjs: the snapshot from the data
// branch, then N matches per rank band from deadlock-api (the match list, then each match's metadata),
// saved the way the hourly job saves its samples (samples/index.json and gzipped JSON per match).
//
//   NODE_USE_ENV_PROXY=1 node dev/deadlock/fetch-study.mjs <folder> [per band = 40] [days = 3] [--skip <other folder>]
//
// A rerun into the same folder keeps the matches it already has and only fetches the missing ones.
// --skip leaves out every match another folder already holds, so a second folder can check the first; give it
// once per folder to skip several.

import {execFileSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {gzipSync} from "node:zlib";
import {fileURLToPath} from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, "../..");
const API = "https://api.deadlock-api.com";
const BANDS = [[10, 66], [71, 96], [101, 116]]; // low, mid, high ranks (the flat badge scale)

const folder = process.argv[2];
if(!folder) {

    console.error("usage: node dev/deadlock/fetch-study.mjs <folder> [per band] [days]");
    process.exit(1);

}
// --skip may be given more than once (a third set skips both earlier ones)
const skipFolders = process.argv.flatMap((a, i, all) => (all[i - 1] === "--skip" ? [a] : []));
const args = process.argv.slice(3).filter((a, i, all) => a !== "--skip" && all[i - 1] !== "--skip");
const perBand = Number(args[0]) || 40;
const days = Number(args[1]) || 3;
fs.mkdirSync(path.join(folder, "samples"), {recursive: true});


// The API refuses some default user agents, so ask as a browser; retry what times out.
async function get(p, tries = 3) {

    for(let i = 0; i < tries; i++) {

        try {

            const r = await fetch(API + p, {headers: {"user-agent": "Mozilla/5.0"}, signal: AbortSignal.timeout(60000)});
            if(r.ok)
                return await r.json();
            if(r.status < 500 && r.status !== 429)
                throw new Error(`${r.status} ${p}`);

        }
        catch(e) {

            if(i === tries - 1)
                throw e;

        }
        await new Promise((ok) => setTimeout(ok, 2000 * (i + 1)));

    }

}


const snap = path.join(folder, "snapshot.json");
if(!fs.existsSync(snap))
    fs.writeFileSync(snap, execFileSync("git", ["show", "origin/deadlock-data:snapshot.json"], {cwd: site, maxBuffer: 1 << 28}));

const indexFile = path.join(folder, "samples/index.json");
const index = fs.existsSync(indexFile) ? JSON.parse(fs.readFileSync(indexFile, "utf8")) : {format: "deadlock-samples", version: 1, matches: []};
const have = new Set(index.matches.map((m) => m.id));
// matches of the other folder count as had, but aren't in this folder's index
for(const skipFolder of skipFolders)
    for(const m of JSON.parse(fs.readFileSync(path.join(skipFolder, "samples/index.json"), "utf8")).matches)
        have.add(m.id);
const now = Math.floor(Date.now() / 1000);

for(const [lo, hi] of BANDS) {

    const q = new URLSearchParams({game_mode: "normal", match_mode: "ranked", min_average_badge: lo, max_average_badge: hi,
        min_duration_s: 1500, max_duration_s: 3000, min_unix_timestamp: now - days * 86400, max_unix_timestamp: now - 3 * 3600,
        include_info: "true", limit: String(perBand * 3), order_by: "start_time", order_direction: "desc"});
    const list = await get(`/v1/matches/metadata?${q}`);
    const ids = (Array.isArray(list) ? list : []).map((m) => m.match_id).filter(Boolean);
    let got = index.matches.filter((m) => m.band === `${lo}-${hi}`).length;
    for(const id of ids) {

        if(got >= perBand)
            break;
        if(have.has(id))
            continue;
        try {

            const meta = await get(`/v1/matches/${id}/metadata`);
            const mi = meta?.match_info;
            if(!mi?.players?.length)
                continue;
            const body = gzipSync(JSON.stringify(meta));
            fs.writeFileSync(path.join(folder, `samples/${id}.json.gz`), body);
            index.matches.push({id, t: mi.start_time, d: mi.duration_s, file: `${id}.json.gz`, bytes: body.length, added: now, band: `${lo}-${hi}`});
            have.add(id);
            got++;
            fs.writeFileSync(indexFile, JSON.stringify(index, null, 1));

        }
        catch(e) {

            console.error(`${id}: ${e.message}`);

        }

    }
    console.log(`badges ${lo}-${hi}: ${got} matches`);

}
