// Deadlock page without network or browser (a few seconds):
//   1. starts the fake API (mock-api.mjs, made-up numbers),
//   2. runs deadlock/compile.mjs against it twice (fresh, then an hourly update),
//   3. draws the page from the snapshot on a stub DOM and checks every panel filled in,
//   4. looks a player up on the player page against the fake API and checks its panels.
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
        classList: {toggle(){}}, hidden: false, addEventListener(){}, querySelectorAll: () => [], scrollIntoView(){}, setAttribute(){}});
    globalThis.document = {getElementById: (id) => (els[id] ||= element(id))};
    globalThis.location = {search: ""};
    globalThis.localStorage = {getItem: () => null, setItem(){}};
    globalThis.setInterval = () => 0;
    snap.generated_at = Math.floor(Date.now() / 1000) - 60;
    globalThis.__realFetch = globalThis.fetch;
    globalThis.fetch = async () => ({ok: true, json: async () => snap});
    await import(pathToFileURL(path.join(site, "deadlock/deadlock.js")));
    await new Promise((r) => setTimeout(r, 200));

    if(Object.keys(snap.assets.items).some((id) => Number(id) >= 1900))
        fail("unreleased or tier 5 items were kept");
    const b = Object.values(snap.pro.cohorts.pro.builds)[0];
    if(!Array.isArray(b.path) || !b.spikes || !b.situational?.length)
        fail("pro builds have no path or spikes");
    if(!snap.general.items.some((i) => i.wr_early != null))
        fail("items have no early vs late split");
    if(!snap.general.groups.all.heroes[0].avg?.nw)
        fail("heroes have no per-match averages");

    for(const id of ["pro-kpis", "pro-heroes", "build", "pro-items", "pro-duos", "pro-players", "pro-recent", "gen-heroes", "gen-items", "matchups", "caveats"]){

        if((els[id]?.innerHTML || "").length < 100)
            fail(`panel ${id} stayed empty`);

    }

    if(!/Timing-driven/.test(els["gen-items"].innerHTML))
        fail("the item table shows no timing tag");

    // 4. the player page, against the fake API (names and averages from the snapshot above)
    for(const k of Object.keys(els))
        delete els[k];
    const realFetch = globalThis.__realFetch;
    globalThis.fetch = (url, init) => (/snapshot/.test(url) ? Promise.resolve({ok: true, json: async () => snap}) : realFetch(url, init));
    globalThis.location = {search: `?api=http://127.0.0.1:${port}&data=snapshot.json`};
    await import(pathToFileURL(path.join(site, "deadlock/player.js")));
    const pl = globalThis.__deadlockPlayer;
    const ids = {"76561199010232691": 1049966963, "https://steamcommunity.com/profiles/76561199010232691/": 1049966963, "[U:1:1049966963]": 1049966963, "1049966963": 1049966963, "Hydration": null};
    for(const [q, want] of Object.entries(ids))
        if(pl.parseId(q) !== want)
            fail(`parseId(${q}) gave ${pl.parseId(q)}`);
    await new Promise((r) => setTimeout(r, 300));
    await pl.search("Test Pro");
    if(!/data-id="1049966963"/.test(els.results.innerHTML))
        fail("search shows no result");
    await pl.show(1049966963);
    await new Promise((r) => setTimeout(r, 300));
    for(const id of ["p-head", "p-kpis", "p-heroes", "p-lane", "p-perf", "p-matches", "p-mates", "p-enemies"]){

        if((els[id]?.innerHTML || "").length < 60 || /class="empty"/.test(els[id].innerHTML))
            fail(`player panel ${id} stayed empty`);

    }
    if(!/vs avg/.test(els["p-heroes"].innerHTML))
        fail("hero table has no comparison with the average");

    if(!process.exitCode)
        console.log("deadlock smoke: ok");

}
finally {

    mock.kill();
    fs.rmSync(out, {recursive: true, force: true});

}
