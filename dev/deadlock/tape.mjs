// Real answers, recorded once and played back: each answer of deadlock-api.com (and of the data branch)
// is asked for the first time only and then read from TAPE=<folder> (default /tmp/deadlock-speed), so tests
// can be run and compared without asking the API again. Delete the folder for fresh answers.
// Used by speed.mjs and answers.mjs. Behind a proxy: NODE_USE_ENV_PROXY=1.

import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";

export const tape = process.env.TAPE || path.join(os.tmpdir(), "deadlock-speed");
export const API = "https://api.deadlock-api.com";
export const count = {recorded: 0};
fs.mkdirSync(tape, {recursive: true});


// times in an address move with the clock; the recording is found without them
const steady = (text) => text.replace(/(timestamp=|start_time:\{[^}]*?)(\d{9,10})/g, "$1T").replace(/([?&]h=)\d+/, "$1H");


// one answer: {status, ms (how long the real one took), data, cache, url}
export async function recording(url, method = "GET", body = "") {

    const key = crypto.createHash("sha1").update(method + steady(url) + steady(body)).digest("hex").slice(0, 16);
    const file = path.join(tape, key);
    if(!fs.existsSync(file + ".json")) {

        const from = performance.now();
        const res = await fetch(url, {method, body: method === "POST" ? body : undefined,
            headers: {accept: "application/json", "user-agent": "Mozilla/5.0", ...(method === "POST" ? {"content-type": "application/json"} : {})}});
        const data = Buffer.from(await res.arrayBuffer()), ms = performance.now() - from;
        // a busy answer isn't kept
        if(res.status === 429 || res.status >= 500)
            return {status: res.status, ms, data, cache: ""};
        fs.writeFileSync(file + ".body", zlib.gzipSync(data));
        fs.writeFileSync(file + ".json", JSON.stringify({url, status: res.status, ms: Math.round(ms), cache: res.headers.get("cache-control") || "", bytes: data.length}));
        count.recorded++;

    }
    const about = JSON.parse(fs.readFileSync(file + ".json", "utf8"));
    return {...about, data: zlib.gunzipSync(fs.readFileSync(file + ".body"))};

}
