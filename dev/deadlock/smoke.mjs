// Deadlock pages without network or browser (a few seconds):
//   1. starts the fake API (mock-api.mjs, made-up numbers),
//   2. runs deadlock/compile.mjs against it twice (fresh, then an hourly update),
//   3. draws every page (#/, #/heroes, #/hero/…, #/match/…, …) from that snapshot, with the
//      live parts fetched from the fake API, and checks each one filled in.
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
    if(Object.keys(snap.assets.items).some((id) => Number(id) >= 1900))
        fail("unreleased, tier 5 or ability entries were kept as items");
    const h1 = snap.assets.heroes[1];
    if(!h1.slug || h1.abilities?.length !== 4 || !snap.assets.abilities[h1.abilities[0]] || h1.tags.join() !== "Initiator")
        fail("hero assets have no slug, abilities or clean tags");
    const b = Object.values(snap.pro.cohorts.pro.builds)[0];
    if(!Array.isArray(b.path) || !b.spikes || !b.situational?.length)
        fail("pro builds have no path or spikes");
    const G = snap.general;
    if(!G.items.some((i) => i.wr_early != null))
        fail("items have no early vs late split");
    if(!G.groups.all.heroes[0].avg?.nw)
        fail("heroes have no per-match averages");
    if(!G.hero_items?.[1]?.length || !G.lengths?.heroes?.[1] || G.trend?.days?.length !== 28 || !G.patch?.title)
        fail("per-hero items, match length, trend or latest patch missing");
    if(!snap.pro.recent[0].teams[0][0].nw)
        fail("the pro match feed has no souls");

    // 3. every page, drawn the way the browser draws it
    const {makeContext, route} = await import(pathToFileURL(path.join(site, "deadlock/deadlock.js")));
    const {makeClient} = await import(pathToFileURL(path.join(site, "deadlock/core.js")));
    const {HELP} = await import(pathToFileURL(path.join(site, "deadlock/caveats.js")));
    const ctx = makeContext(snap, makeClient({base: `http://127.0.0.1:${port}`}));
    const pops = new Set();
    const page = async (hash) => {

        const r = await route(ctx, hash);
        const html = typeof r.out === "string" ? r.out : "";
        for(const m of html.matchAll(/data-pop="([^"]+)"/g))
            pops.add(m[1]);
        if(/undefined|NaN|\[object Object\]/.test(html.replace(/<[^>]*>/g, " ")))
            fail(`${hash} shows undefined, NaN or an object`);
        // the pages explain themselves through their layout, not through instructions
        if(/class="lede"/.test(html) && !/not available/.test(html) || /\b(click|hover|tap)\b/i.test(html.replace(/<[^>]*>/g, " ")))
            fail(`${hash} has an instruction line`);
        if(/class="help"[^>]*>[^?<]/.test(html))
            fail(`${hash} has a help button with words instead of "?"`);
        return {html, out: r.out, nav: r.nav};

    };
    const count = (html, re) => (html.match(re) || []).length;
    const expect = (ok, msg) => ok || fail(msg);

    const home = (await page("#/")).html;
    expect(count(home, /class="tile/g) >= 4, "home: fewer than 4 meta tiles");
    expect(/class="tier-row"/.test(home) && /class="mrow"/.test(home), "home: no tier rows or pro matches");

    const heroes = (await page("#/heroes")).html;
    expect(count(heroes, /<tr[ >]/g) >= 30 && /<tr data-href="#\/hero\//.test(heroes) && /class="tier tier-/.test(heroes), "heroes: table has no rows or tiers");
    expect(/class="trend (up|down)"/.test(heroes), "heroes: no weekly trend arrows");
    expect(/class="tier-row"/.test((await page("#/heroes?view=grid&rank=eternus")).html), "heroes: grid view is empty");

    const hero = (await page("#/hero/test-hero-3")).html;
    for(const [re, what] of [[/class="phase"/, "build phases"], [/class="skills"/, "skill order"], [/Items on Test Hero 3/, "items per hero"],
        [/Hard against/, "matchups"], [/Win rate by rank/, "rank card"], [/class="spark/, "trend"], [/Recent changes/, "patch changes"], [/class="abil"/, "abilities"]])
        expect(re.test(hero), `hero page: no ${what}`);

    const items = (await page("#/items")).html;
    expect(/data-pop="timing"/.test(items) && count(items, /<tr[ >]/g) >= 50, "items: no rows or tags");
    expect(/Heroes that buy it most/.test((await page("#/item/test-item-2")).html), "item page: no hero table");
    expect(/class="mrow"/.test((await page("#/pro?c=dlns")).html), "pro: no matches");

    const feed = (await page("#/matches")).html;
    const matchId = feed.match(/href="#\/match\/(\d+)"/)?.[1];
    expect(matchId, "matches: rows do not open a match");
    expect(count((await page("#/matches?feed=top")).html, /class="mrow"/g) >= 5, "matches: the live Eternus feed is empty");

    const match = (await page("#/match/" + matchId)).html;
    expect(count(match, /class="prow"/g) === 12, "match: scoreboard does not have 12 players");
    for(const [re, what] of [[/<svg class="souls"/, "souls graph"], [/class="iico/, "items"], [/td class="n best"/, "best marks"], [/class="buys"/, "build order"], [/Lanes at 9:00/, "lanes"], [/Objectives/, "objectives"]])
        expect(re.test(match), `match: no ${what}`);
    expect(/not available/.test((await page("#/match/1")).html), "match: a missing match shows no message");

    expect((await page("#/players?q=76561199010232691")).out?.redirect === "#/player/1049966963", "players: a SteamID64 does not open the player");
    expect((await page("#/players?q=Test Hero 2")).out?.redirect === "#/hero/test-hero-2", "players: a hero name does not open the hero");
    expect(/href="#\/player\/1049966963"/.test((await page("#/players?q=Test Pro")).html), "players: search shows no result");
    const player = (await page("#/player/1049966963")).html;
    for(const [re, what] of [[/vs avg/, "comparison with the average"], [/Laning/, "lanes"], [/href="#\/match\/\d+"/, "match links"], [/Played with/, "mates"]])
        expect(re.test(player), `player: no ${what}`);
    expect(/Matches on/.test((await page("#/player/1049966963?hero=1&ms=kda&md=asc")).html), "player: hero filter does nothing");

    const lb = (await page("#/leaderboard?region=Asia")).html;
    expect(count(lb, /<td class="n pos">/g) === 100 && /href="#\/player\/1049966963"/.test(lb), "leaderboard: no rows or player links");
    expect(/href="#\/hero\/test-hero-3"/.test((await page("#/patches")).html), "patches: hero names are not links");
    expect(/Page not found/.test((await page("#/nope")).html), "an unknown page shows nothing");

    for(const k of pops)
        expect(HELP[k], `no explanation for the "${k}" popup`);
    const index = fs.readFileSync(path.join(site, "deadlock/index.html"), "utf8");
    expect(/id="view"/.test(index) && /id="pop"/.test(index) && !/id="caveats"/.test(index), "index.html: missing view or popup, or the old caveats list is back");

    if(!process.exitCode)
        console.log("deadlock smoke: ok");

}
finally {

    mock.kill();
    fs.rmSync(out, {recursive: true, force: true});

}
