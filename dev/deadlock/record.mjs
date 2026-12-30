// The hourly job on recorded answers: fills <folder> with snapshot.json, pro/ and a whole v2/, as the
// deadlock-data branch holds them, for tests that need real files (FILES=<folder> node dev/deadlock/speed.mjs).
//
//   node dev/deadlock/record.mjs <folder> [runs]
//
// The folder may hold the last run's files (git archive origin/deadlock-data | tar -x -C <folder>), which
// saves recording 90 days of matches. The job runs `runs` times (default 8), because its slow answers take
// turns; every answer of the API is asked once and kept (tape.mjs, TAPE=). Behind a proxy: NODE_USE_ENV_PROXY=1.

import {spawn} from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {API, count, recording} from "./tape.mjs";

const job = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../deadlock/compile.mjs");
const out = path.resolve(process.argv[2] || "deadlock-files"), runs = Number(process.argv[3]) || 8;
const server = http.createServer(async (req, res) => {

    let body = "";
    for await(const part of req)
        body += part;
    const got = await recording(API + req.url, req.method, body).catch((e) => ({status: 502, data: Buffer.from(String(e))}));
    res.writeHead(got.status).end(got.data);

});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;
const env = {...process.env, DEADLOCK_API: base, DEADLOCK_WIKI: "off", NODE_USE_ENV_PROXY: "", NO_PROXY: "127.0.0.1", no_proxy: "127.0.0.1"};
let code = 0;
for(let n = 1; n <= runs && !code; n++) {

    const said = [];
    code = await new Promise((done) => {

        const run = spawn(process.execPath, [job, "--out", out], {env});
        run.stdout.on("data", (x) => said.push(x));
        run.stderr.on("data", (x) => said.push(x));
        run.on("exit", done);

    });
    console.log(`run ${n}: ${code ? "failed" : "done"}, ${count.recorded} answers recorded so far`);
    if(code || n === runs)
        console.log(said.join(""));

}
server.close();
const index = !code && JSON.parse(fs.readFileSync(path.join(out, "v2/index.json"), "utf8"));
if(index)
    console.log(Object.entries(index.files).map(([name, x]) => (typeof x === "string" ? name : `${name}: ${Object.keys(x).length}`)).join(", "));
process.exit(code ? 1 : 0);
