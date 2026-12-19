// Deadlock page without network or browser (a few seconds):
//   1. starts the fake API (mock-api.mjs, made-up numbers),
//   2. runs deadlock/compile.mjs against it twice (fresh, then an hourly update),
//   3. draws the page from the snapshot on a stub DOM and checks every panel filled in.
//
//   node dev/deadlock/smoke.mjs

import {spawn, spawnSync} from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, "../..");
const out = fs.mkdtempSync(path.join(os.tmpdir(), "deadlock-"));
const port = 8790 + Math.floor(Math.random() * 100);
const fail = (msg) => {

    console.error("FAIL:", msg);
    process.exitCode = 1;

};

const mock = spawn(process.execPath, [path.join(here, "mock-api.mjs"), String(port)], {stdio: "ignore"});
await new Promise((r) => setTimeout(r, 500));

try {

    // 1-2. compile twice: the second run must find nothing new and keep the database
    const env = {...process.env, DEADLOCK_API: `http://127.0.0.1:${port}`, NO_PROXY: "127.0.0.1", no_proxy: "127.0.0.1"};
    for(const run of ["first", "second"]){

        const r = spawnSync(process.execPath, [path.join(site, "deadlock/compile.mjs"), "--out", out], {env, encoding: "utf8"});
        const last = r.stdout.trim().split("\n").pop();
        console.log(`compile (${run}):`, last);
        if(r.status !== 0)
            fail(r.stderr);
        if(run === "second" && !/Done: 0 new/.test(last))
            fail("the hourly update downloaded matches again");

    }

    const snap = JSON.parse(fs.readFileSync(path.join(out, "snapshot.json"), "utf8"));
    for(const k of ["e6", "dlns", "pro"]){

        const c = snap.pro.cohorts[k];
        if(!c.matches || !c.heroes.length || !Object.keys(c.builds).length)
            fail(`pro cohort ${k} is empty`);

    }

    // 3. draw the page on a stub DOM
    const els = {};
    const element = (id) => ({id, innerHTML: "", textContent: "", open: false, value: "", dataset: {},
        classList: {toggle(){}}, addEventListener(){}, querySelectorAll: () => [], scrollIntoView(){}, setAttribute(){}});
    globalThis.document = {getElementById: (id) => (els[id] ||= element(id))};
    globalThis.location = {search: ""};
    globalThis.localStorage = {getItem: () => null, setItem(){}};
    globalThis.setInterval = () => 0;
    snap.generated_at = Math.floor(Date.now() / 1000) - 60;
    globalThis.fetch = async () => ({ok: true, json: async () => snap});
    await import(pathToFileURL(path.join(site, "deadlock/deadlock.js")));
    await new Promise((r) => setTimeout(r, 200));

    for(const id of ["pro-kpis", "pro-heroes", "build", "pro-items", "pro-duos", "pro-players", "pro-recent", "gen-heroes", "gen-items", "matchups"]){

        if((els[id]?.innerHTML || "").length < 100)
            fail(`panel ${id} stayed empty`);

    }

    if(!process.exitCode)
        console.log("deadlock smoke: ok");

}
finally {

    mock.kill();
    fs.rmSync(out, {recursive: true, force: true});

}
