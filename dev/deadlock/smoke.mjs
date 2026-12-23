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
    // the first run reaches the whole fake history (60 days), so the second has nothing to add
    const env = {...process.env, DEADLOCK_API: `http://127.0.0.1:${port}`, DEADLOCK_WIKI: `http://127.0.0.1:${port}/api.php`, PRO_DAYS: "60", BACKFILL_DAYS: "60", NO_PROXY: "127.0.0.1", no_proxy: "127.0.0.1"};
    for(const run of ["first", "second"]){

        const r = spawnSync(process.execPath, [path.join(site, "deadlock/compile.mjs"), "--out", out], {env, encoding: "utf8"});
        const last = r.stdout.trim().split("\n").pop();
        console.log(`compile (${run}):`, last);
        if(r.status !== 0)
            fail(r.stderr);
        if(run === "second" && !/Done: 0 new/.test(last))
            fail("the hourly update downloaded matches again");
        // the pro store: the first run writes every week, an hourly run only the weeks that changed
        const store = r.stdout.match(/Pro store: (\d+) weeks, (\d+) rewritten/);
        if(!store || Number(store[1]) < 8 || (run === "second" && Number(store[2]) > 2))
            fail(`pro store: ${store?.[0] || "no summary"} (expected 8+ weeks, at most 2 rewritten on the hourly run)`);
        // sample matches: the first run adds one, the hourly run keeps it and adds none
        const samples = r.stdout.match(/Samples: (\d+) kept(, added (\d+))?/);
        if(!samples || samples[1] !== "1" || (run === "first") !== !!samples[3])
            fail(`samples: ${samples?.[0] || "no summary"} (expected one added on the first run, none on the second)`);

    }
    // the sample file is the whole metadata, and the index lists it
    {

        const {gunzipSync} = await import("node:zlib");
        const index = JSON.parse(fs.readFileSync(path.join(out, "samples", "index.json"), "utf8"));
        const one = index.matches?.[0];
        const meta = one && JSON.parse(gunzipSync(fs.readFileSync(path.join(out, "samples", one.file))).toString("utf8"));
        if(!meta?.match_info?.players?.length || meta.match_info.match_id !== one.id)
            fail("samples: the stored file is not the match's metadata");
        // the fake match's last path starts 30 s late: lined up with that hero's deaths, the rest stay on time
        const {tracksOf} = await import(pathToFileURL(path.join(site, "deadlock/analysis.js")));
        const who = meta.match_info.players.map((p) => ({player_slot: p.player_slot, deaths: (p.death_details || []).map((d) => ({t: d.game_time_s}))}));
        const tr = tracksOf(meta.match_info.match_paths, who);
        const last = tr.get(12), lastDeaths = who.find((p) => p.player_slot === 12).deaths.length;
        if(lastDeaths >= 3 ? last.shift !== -6 || !last.ok || last.matched !== lastDeaths : last.ok && lastDeaths >= 2)
            fail(`paths: the late path is not lined up with its deaths ${JSON.stringify({...last, path: undefined})}, ${lastDeaths} deaths`);
        if([...tr].some(([slot, k]) => slot !== 12 && k.deaths && (!k.nominal || k.matched !== k.deaths)))
            fail("paths: a path on time was moved");

    }

    // times round to the second before splitting: the API's averages have fractions (1259.7 s is 21:00, not 20:60)
    const {mmss} = await import(pathToFileURL(path.join(site, "deadlock/ui.js")));
    for(const [s, want] of [[1259.7, "21:00"], [59.5, "1:00"], [0, "0:00"], [-30, "-0:30"], [null, "–"]])
        if(mmss(s) !== want)
            fail(`mmss(${s}) gave ${mmss(s)}, not ${want}`);

    // the weekly files give back exactly the matches that went in, and an old single-file database moves over
    const {encodeWeek, decodeWeek, loadStore, saveStore} = await import(pathToFileURL(path.join(site, "deadlock/store.js")));
    const kept = await loadStore(out);
    const sample = Object.values(kept.db.matches).sort((x, y) => x.id - y.id).slice(0, 300);
    if(!sample.length || JSON.stringify(decodeWeek(JSON.parse(JSON.stringify(encodeWeek(sample))))) !== JSON.stringify(sample))
        fail("pro store: a week does not decode to the matches that were stored");
    const old = fs.mkdtempSync(path.join(os.tmpdir(), "deadlock-old-"));
    fs.writeFileSync(path.join(old, "pro-db.json"), JSON.stringify(kept.db));
    const moved = await loadStore(old);
    await saveStore(old, moved.db, moved);
    if(Object.keys((await loadStore(old)).db.matches).length !== Object.keys(kept.db.matches).length)
        fail("pro store: the old pro-db.json was not moved into weekly files");
    fs.rmSync(old, {recursive: true, force: true});

    const snap = JSON.parse(fs.readFileSync(path.join(out, "snapshot.json"), "utf8"));
    // the snapshot is the page's first download: rates and averages are cut to 5 decimals
    if(/\d\.\d{6,}/.test(fs.readFileSync(path.join(out, "snapshot.json"), "utf8")))
        fail("snapshot: numbers with more than 5 decimals (the trim in compile.mjs is gone)");
    for(const k of ["e6", "dlns", "pro"]){

        const c = snap.pro.cohorts[k];
        if(!c.matches || !c.heroes.length || (k === "pro" ? !Object.keys(c.builds || {}).length : c.builds))
            fail(`pro cohort ${k} is empty, or keeps build paths no page reads (only "pro" has them)`);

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
    // big item timings by rank: Eternus lobbies (the fake API makes them 3 min sooner) are used for
    // an Eternus match, all ranks when the match has no badge, and only items of 3,000+ souls are kept
    {

        const {itemTimeAt} = await import(pathToFileURL(path.join(site, "deadlock/core.js")));
        const [hero, list] = Object.entries(G.item_times?.eternus || {})[0] || [];
        const item = list?.[0]?.[0];
        const all = item && itemTimeAt(G, hero, item, null), ete = item && itemTimeAt(G, hero, item, 114);
        if(!item || all - ete !== 180)
            fail(`item timings by rank: ${item ? `all ${all}, Eternus ${ete}` : "none in the snapshot"}`);
        if(Object.values(G.item_times).some((t) => Object.values(t).flat().some(([id]) => !((snap.assets.items[id]?.cost || 0) >= 3000))))
            fail("item timings by rank keep items under 3,000 souls");

    }
    // older pro matches: the database reaches back past 30 days, with weekly picks
    if(!snap.pro.ranges?.["30"]?.cohorts?.pro?.heroes?.length || (snap.pro.weeks?.starts?.length || 0) < 5)
        fail("no 30-day pro tables or weekly picks from the older matches");
    const arts = Object.values(snap.assets.items).filter((it) => it.art);
    if(arts.length !== 10 || !arts.every((it) => it.art.startsWith("https://cdn.deadlock.wiki/")))
        fail(`wiki item pictures: ${arts.length} found, expected 10`);
    // the wiki's Items page names some icons "<item> (item).png"; those must win
    if(!arts.some((it) => it.art.endsWith("Test_Item_3_(item).png")))
        fail("wiki item pictures: the Items page's own file was not used");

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
        // every page but the home hangs on the case wall as one sheet, with a pin back to it
        if(html && hash.replace(/^#\/?/, "") && !/^<svg class="cw-page-strings"[^]*<article class="cw-page"><i class="cw-pin"[^>]*><\/i><a class="cw-back" href="#\/">/.test(html))
            fail(`${hash} is not a sheet on the case wall, or has no way back to it`);
        return {html, out: r.out, nav: r.nav};

    };
    const count = (html, re) => (html.match(re) || []).length;
    const expect = (ok, msg) => ok || fail(msg);

    const home = (await page("#/")).html;
    expect(count(home, /class="tile/g) >= 4, "home: fewer than 4 meta tiles");
    expect(/class="tier-row"/.test(home) && /class="mrow"/.test(home), "home: no tier rows or pro matches");
    // the case wall: every tab of the side menu pinned as a sheet, each joined to the case file by string
    expect(/class="cw-wall"/.test(home) && /class="cw-sheet[^"]* cw-case"/.test(home), "home: no case wall or case file");
    for(const tab of ["heroes", "items", "pro", "matches", "board", "players", "leaderboard", "patches"])
        expect(new RegExp(`class="cw-sheet[^"]*" data-id="[\\w-]+" data-href="#/${tab}"`).test(home), `home: no ${tab} sheet pinned to the case wall`);
    expect(count(home, /class="cw-sheet/g) - 1 <= count(home, /<path d="M[\d.]+ [\d.]+ Q/g), "home: a sheet hangs on the wall without a string");
    expect(/<svg class="cw-map"[^>]*><path class="g1"/.test(home), "home: the board sheet has no map sketch");
    expect(!/style="[^"]*NaN/.test(home), "home: a sheet's position is not a number");
    // the strings say what joins two sheets; the Leaderboard note fills in live with that region's top five
    expect(count(home, /<span class="cw-label" style="--x:\d+;--y:\d+;--r:-?[\d.]+deg" data-curve="[\d -]+" data-t="[\d.]+">[a-z ]+<\/span>/g) >= 5, "home: the strings between sheets have no labels");
    {

        const hm = await import(pathToFileURL(path.join(site, "deadlock/home.js")));
        const cw = await import(pathToFileURL(path.join(site, "deadlock/casewall.js")));
        const zones = {"Asia/Taipei": "Asia", "America/Sao_Paulo": "SAmerica", "America/Argentina/Buenos_Aires": "SAmerica", "America/New_York": "NAmerica", "Australia/Sydney": "Oceania", "Pacific/Auckland": "Oceania", "Europe/Berlin": "Europe", "UTC": "Europe"};
        for(const [z, want] of Object.entries(zones))
            expect(hm.homeRegion(z) === want, `home: the time zone ${z} gives the ${hm.homeRegion(z)} ladder, not ${want}`);
        // the line-up: every hero with a mugshot plate, best win rate first
        const mugs = [...home.matchAll(/<span class="plate"><small>(\d+)<\/small><span class="(?:up|down|)">([\d.]+)%<\/span>/g)];
        expect(mugs.length === Object.values(snap.assets.heroes).length || mugs.length >= 20, `home: the line-up has ${mugs.length} heroes`);
        expect(mugs.every((m, i) => +m[1] === i + 1 && (!i || +mugs[i - 1][2] >= +m[2])), "home: the line-up is not in win-rate order");
        // phones show the best and worst four; the button after the line-up names every hero's count
        expect(mugs.length <= 8 || new RegExp(`</ol><button class="cw-allmugs" type="button" aria-expanded="false" data-n="${mugs.length}">All ${mugs.length} heroes</button>`).test(home), "home: the line-up's button for every hero is missing or miscounted");
        // each mugshot keeps its hero's file, pinned over the wall on a click: numbers against a
        // baseline, matchups against what strength predicts, and the way to the full hero page
        const allFiles = [...home.matchAll(/<template data-file>([\s\S]*?)<\/template>/g)].map((m) => m[1]);
        const files = allFiles.filter((f) => /^<header><h3><a href="#\/hero\//.test(f));
        // each pro on the Pro meta sheet keeps a file too: win rate against the busiest pros, games
        // against the median busy pro, the heroes they play most, and the way to their player page
        const proFiles = allFiles.filter((f) => /^<header><h3><a href="#\/player\//.test(f));
        expect(proFiles.length === Math.min(6, snap.pro.players.length) && files.length + proFiles.length === allFiles.length, `home: ${proFiles.length} pro files for ${snap.pro.players.length} pros`);
        expect(proFiles.every((f) => /games won, the busiest pros \d+%/.test(f) && /games this week, the median of the \d+ busiest \d+/.test(f) && /<h4>Plays most<\/h4>/.test(f) && /class="cw-x"/.test(f) && /class="cw-dossier-more" href="#\/player\/\d+"/.test(f)), "home: a pro file misses a baseline, its heroes, the close button or the way to the player page");
        expect(proFiles.every((f) => !/<a [^>]*>(?:(?!<\/a>)[\s\S])*<a /.test(f)), "home: a pro file has a link inside a link");
        expect(proFiles.some((f) => /<h4>Last seen<\/h4><ol><li><a href="#\/match\/\d+">[^]*?, (?:won|lost) \d+\/\d+\/\d+<\/span>/.test(f)), "home: no pro file shows the last pro match they were seen in");
        expect(files.length === mugs.length, `home: ${files.length} hero files for ${mugs.length} mugshots`);
        expect(files.every((f) => /<h3><a href="#\/hero\/[a-z0-9_-]+">/.test(f) && /win rate, against 50%/.test(f) && /the usual hero \d+%/.test(f) && /class="cw-x"/.test(f) && /class="cw-dossier-more" href="#\/hero\//.test(f)), "home: a hero file misses its title link, a baseline, the close button or the way to the hero page");
        expect(files.filter((f) => /<h4>Hard against<\/h4>/.test(f) && /<h4>Easy against<\/h4>/.test(f)).length >= files.length * 0.8, "home: most hero files have no matchups");
        expect(files.every((f) => !/<a [^>]*>(?:(?!<\/a>)[\s\S])*<a /.test(f)), "home: a hero file has a link inside a link");
        expect(/data-late="l\d+"/.test(home), "home: the Leaderboard note does not wait for the live ladder");
        const top = await hm.ladderTop(ctx, "Asia");
        expect(count(top || "", /<li><span class="rk">/g) === 5 && /href="#\/player\/\d+"/.test(top), "home: the live top of the ladder has no five rows or player links");
        // a link inside a sheet counts for its tab ("hero/x" is the heroes tab), so the page grows out of it
        expect(cw.navOf("#/hero/lash") === "heroes" && cw.navOf("#/match/1?t=2") === "matches" && cw.navOf("#/") === "", "case wall: a sub-page link does not count for its tab");
        // the matches and players opened lately hang on the wall as "Open cases", newest first
        const kept = new Map();
        globalThis.localStorage = {getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k)};
        expect(!/cw-recent/.test((await page("#/")).html), "home: an Open cases sheet with nothing opened yet");
        cw.noteCase("player/1049966963", "Some player, Eternus 2");
        cw.noteCase("match/110000002", "Hidden King won 31 to 25, 35:12");
        cw.noteCase("match/110000002", "Hidden King won 31 to 25, 35:12");
        cw.noteCase("heroes", "not a case");
        const withCases = (await page("#/")).html;
        const cases = withCases.match(/<ol class="cw-cases">[^]*?<\/ol>/)?.[0] || "";
        expect(count(cases, /<li>/g) === 2 && cases.indexOf("match/110000002") < cases.indexOf("player/1049966963"), "home: Open cases does not list the opened match and player once each, newest first");
        expect(/class="cw-label"[^>]*>back on</.test(withCases), "home: Open cases is not strung to the Players sheet");
        delete globalThis.localStorage;

    }

    const heroes = (await page("#/heroes")).html;
    expect(count(heroes, /<tr[ >]/g) >= 30 && /<tr data-href="#\/hero\//.test(heroes) && /class="tier tier-/.test(heroes), "heroes: table has no rows or tiers");
    expect(/class="trend (up|down)"/.test(heroes), "heroes: no weekly trend arrows");
    expect(/class="tier-row"/.test((await page("#/heroes?view=grid&rank=eternus")).html), "heroes: grid view is empty");

    const hero = (await page("#/hero/test-hero-3")).html;
    for(const [re, what] of [[/class="phase"/, "build phases"], [/class="skills"/, "skill order"], [/Items on Test Hero 3/, "items per hero"],
        [/Hard against/, "matchups"], [/Win rate by rank/, "rank card"], [/class="spark/, "trend"], [/Recent changes/, "patch changes"], [/class="abil"/, "abilities"]])
        expect(re.test(hero), `hero page: no ${what}`);
    // the items table keeps every row in the page, the first twelve shown, a button for the rest with the right count
    const itemRows = (hero.match(/Items on Test Hero 3[\s\S]*?<\/section>/)?.[0].match(/<tr data-href/g) || []).length;
    expect(itemRows <= 12 || new RegExp(`class="dl-card clip12"[\\s\\S]*?data-more="All ${itemRows} items"`).test(hero), `hero page: ${itemRows} items but no button to show past the first twelve`);
    // the rank tabs are a file folder's tabs, as on the match and player pages: the strip and both columns
    // sit in the one folder under them, read at the open rank
    expect(/<nav class="dl-tabs ptabs htabs">[\s\S]*?All ranks[\s\S]*?<\/nav><div class="dl-folder"><div class="dl-strip">/.test(hero) && (hero.match(/class="dl-folder"/g) || []).length === 1 && /class="dl-folder">[\s\S]*class="dl-cols"/.test(hero), "hero page: the rank tabs are not a folder holding the page's cards");
    // below the folder a long tab row scrolls sideways (five rank names wrapped at 560 px), and starts at
    // the open tab
    const tabCss = fs.readFileSync(path.join(site, "deadlock/deadlock.css"), "utf8");
    expect(/@media \(max-width:860px\) \{\s*\.dl-tabs\.ptabs \{[^}]*flex-wrap:nowrap;[^}]*overflow-x:auto;/.test(tabCss) && /showOpenTabs\(\$\("view"\)\)/.test(fs.readFileSync(path.join(site, "deadlock/deadlock.js"), "utf8")), "pages: a long tab row wraps below 861 px, or does not start at its open tab");
    // the skill order hangs in the side column next to the builds, and its grid shrinks to fit there
    // (12 points in a 340 px column) instead of scrolling
    const side = hero.match(/<aside>([\s\S]*)<\/aside>/)?.[1] || "";
    expect(/class="skills"/.test(side) && side.indexOf('class="skills"') < side.indexOf("Hard against"), "hero page: the skill order is not first in the side column");
    const css = fs.readFileSync(path.join(site, "deadlock/deadlock.css"), "utf8");
    expect(/\.srow \{[^}]*grid-template-columns:minmax\(88px, 150px\) repeat\(var\(--n\), minmax\(15px, 26px\)\)/.test(css), "hero page: the skill grid no longer shrinks to fit a side column");
    // a page's side column hangs as pinned notes on the wall, string behind them
    expect(/\.cw-page \.dl-cols > aside > \.dl-card::before \{/.test(css) && /\.cw-page \.dl-cols > aside::before \{/.test(css), "pages: side-column cards are no longer pinned notes");
    // on the wall a tab row is a folder's tabs: closed tabs tuck behind the folder, the open one sits on it,
    // and only transforms move them (browser.mjs's one-row check reads offsetTop)
    const fold = css.slice(css.indexOf(".cw-page .dl-tabs.ptabs {"), css.indexOf(".cw-page .dl-folder {") + 400);
    expect(/\.cw-page \.dl-folder \{[^}]*z-index:1;/.test(fold) && /\.cw-page \.dl-tabs\.ptabs a\.on \{[^}]*z-index:2;/.test(fold) && !/\.cw-page \.dl-tabs\.ptabs \{[^}]*z-index/.test(fold) && !/\.cw-page \.dl-tabs\.ptabs a[^{]*\{[^}]*(\btop:|margin-bottom)/.test(fold.split(".cw-page .dl-folder {")[0].replace(/::(before|after) \{[^}]*\}/g, "")), "pages: the folder tabs lost their stacking, or move by something other than a transform");
    // the player page's seven tabs on the narrowest desktop sheet (870 px) used to wrap, then overflow
    expect(/@media \(min-width:861px\) and \(max-width:1000px\) \{\s*\.cw-page \.dl-tabs\.ptabs \{[\s\S]{0,200}\.cw-page \.dl-tabs\.ptabs a \{[^}]*font-size:12px/.test(css), "pages: the tab row lost its smaller type between 861 and 1000 px");
    // winning builds: real build ids that won more than they lost, best cautious rate first; no hand-written notes
    expect(/class="wb-id">3001</.test(hero) && /class="wb-id">3011</.test(hero) && !/class="wb-id">300[34]</.test(hero) && hero.indexOf(">3001<") < hero.indexOf(">3002<"),
        "hero page: winning builds missing, out of order, or a build that lost more than it won is listed");
    expect(/wb-group pro/.test(hero) && !/class="plan"|class="why"|Strong and weak/.test(hero) && /<h5>Early game<\/h5>/.test(hero) && !/#Citadel_|<h5><\/h5>/.test(hero),
        "hero page: no pro builds, hand-written guide notes still shown, or a build category's name shown raw");
    // the build's own skill order: four unlocks, then upgrades with their tier; foreign abilities and refunds left out
    const sk = (hero.match(/<div class="wb-skills">[\s\S]*?<\/ol>/) || [""])[0];
    expect(count(sk, /class="wb-sk unlock"/g) === 4 && count(sk, /class="wb-sk"/g) === 5 && /<b>III<\/b>/.test(sk) && !/999999/.test(sk) && /upgrade 2/.test(sk),
        "hero page: a winning build's skill order is missing or misread");
    // each build's author: a pro keeps the site's name for them; anyone else gets their Steam name and rank badge
    expect(/class="wb-author"><a href="[^"]*player\/22">Player 22<\/a><span class="wb-arank"[^>]*>[\s\S]*?Eternus 4<\/span>/.test(hero) && !/Player 1049966963|Account 22/.test(hero),
        "hero page: a build's author isn't named from Steam with their rank, or a pro lost the site's name for them");
    // no popup key may be written twice in caveats.js: the second silently replaces the first
    {
        const src = fs.readFileSync(path.join(site, "deadlock/caveats.js"), "utf8");
        const keys = [...src.matchAll(/^    ([a-z0-9]+): \{$/gm)].map((m) => m[1]);
        const dup = keys.filter((k, i) => keys.indexOf(k) !== i);
        expect(!dup.length, `caveats.js: popup key written twice (${dup.join(", ")})`);
    }
    expect(/data-pop="wbuilds"/.test(hero), "hero page: winning builds don't open their own explanation");

    const items = (await page("#/items")).html;
    expect(/data-pop="timing"/.test(items) && count(items, /<tr[ >]/g) >= 50, "items: no rows or tags");
    expect(/Heroes that buy it most/.test((await page("#/item/test-item-2")).html), "item page: no hero table");
    expect(/class="mrow"/.test((await page("#/pro?c=dlns")).html), "pro: no matches");
    // the pros' winning builds over every hero, best cautious rate first, each with its hero; one hero's with ?hero=
    {
        const pro = (await page("#/pro")).html;
        const ids = [...pro.matchAll(/class="wb-id">(\d+)</g)].map((m) => Number(m[1]));
        expect(ids.length === 6 && ids[0] === 5011 && ids.every((b) => b % 1000 !== 14 && b % 1000 !== 13) && /Pro builds that win/.test(pro) && /class="wb-hero"/.test(pro) && /class="wb-skills"/.test(pro),
            `pro: winning builds missing, out of order or a losing build listed (${ids.join(", ")})`);
        const one = (await page("#/pro?hero=test-hero-2")).html;
        const ids2 = [...one.matchAll(/class="wb-id">(\d+)</g)].map((m) => Number(m[1]));
        expect(ids2.length >= 1 && ids2.every((b) => Math.floor(b / 1000) === 2) && /builds that win on Test Hero 2/.test(one) && !/class="wb-hero"/.test(one) && one.indexOf("wbuilds") < one.indexOf("Pick share"),
            `pro: ?hero= doesn't show that hero's builds first (${ids2.join(", ")})`);
    }

    const feed = (await page("#/matches")).html;
    const matchId = feed.match(/href="#\/match\/(\d+)"/)?.[1];
    expect(matchId, "matches: rows do not open a match");
    expect(count((await page("#/matches?feed=top")).html, /class="mrow"/g) >= 5, "matches: the live Eternus feed is empty");

    // the match page is in tabs: Overview (decided, souls lead, scoreboard, lanes, objectives),
    // Mistakes, Time and Deaths (what killed them, where heroes died); each tab draws only its own cards
    const overview = (await page("#/match/" + matchId)).html;
    // the match names itself for the wall's Open cases: who won, the kills, the length
    expect(/<header class="dl-matchhead" data-case="(Hidden King|Archmother) won \d+ to \d+, \d+:\d\d">/.test(overview), "match: no case name for the wall's Open cases");
    const tabHtml = {};
    for(const k of ["mistakes", "time", "deaths"])
        tabHtml[k] = (await page(`#/match/${matchId}?tab=${k}`)).html;
    expect(/<nav class="dl-tabs ptabs mtabs">/.test(overview) && /href="#\/match\/\d+\?tab=mistakes">Mistakes <small>\d+<\/small>/.test(overview) && /href="#\/match\/\d+\?tab=deaths">Deaths <small>\d+<\/small>/.test(overview) && /href="#\/match\/\d+\?tab=time">Time</.test(overview), "match: no tabs, or a tab without its count");
    // the tab row and what it opens are one file folder: the nav, then the folder holding the open tab
    for(const html of [overview, tabHtml.mistakes, tabHtml.deaths])
        expect(/<\/nav><div class="dl-folder">/.test(html) && (html.match(/class="dl-folder"/g) || []).length === 1, "match: the open tab's cards are not in one folder under the tab row");
    expect(/class="on" aria-current="true">Overview/.test(overview) && /class="on" aria-current="true">Mistakes/.test(tabHtml.mistakes) && /class="on" aria-current="true">Deaths/.test(tabHtml.deaths), "match: the open tab is not marked");
    expect(/What decided it/.test(overview) && /Scoreboard/.test(overview) && !/Costliest mistakes|Time from 10:00|What killed them|Where heroes died/.test(overview), "match: the overview draws other tabs' cards");
    expect(/Costliest mistakes/.test(tabHtml.mistakes) && !/Scoreboard|What decided it/.test(tabHtml.mistakes), "match: the mistakes tab is wrong");
    expect(/Time from 10:00/.test(tabHtml.time) && !/Scoreboard|Costliest mistakes/.test(tabHtml.time), "match: the time tab is wrong");
    expect(/What killed them/.test(tabHtml.deaths) && /Where heroes died/.test(tabHtml.deaths) && !/Scoreboard|Costliest mistakes/.test(tabHtml.deaths), "match: the deaths tab is wrong");
    expect(/class="on" aria-current="true">Overview/.test((await page(`#/match/${matchId}?tab=nonsense`)).html), "match: an unknown tab does not fall back to the overview");
    // the strategy board (#/board) and a match's Board tab: twelve hero tokens on the map built from real
    // paths (mapdata.js), every structure drawn; the match board adds a timeline with kills and structures
    const free = (await page("#/board")).html;
    expect(count(free, /class="sb-tok t[01]"/g) === 12 && count(free, /<select data-tok=/g) === 12 && count(free, /class="sb-obj /g) >= 20 && /data-tool="pen"/.test(free),
        "board: tokens, hero pickers, structures or tools missing");
    expect(/href="#\/match\/\d+\?tab=board">Board</.test(overview), "match: no Board tab");
    expect(/class="to-board" href="#\/match\/\d+\?tab=board&t=\d+&c=turn(&m=\d+(\.\d+)*)?"/.test(overview), "match: the turning point does not open the board at its moment");
    // a finding opened on the board: its heroes marked, its name linking back to the tab it came from;
    // an unknown finding or slot marks nothing
    const opened = (await page(`#/match/${matchId}?tab=board&t=300&c=death&m=1.7.99&p=7`)).html;
    expect(count(opened, /class="sb-tok t[01] marked"/g) === 2 && count(opened, /<circle class="mark"/g) === 2 &&
        /<p class="sb-case"><a href="#\/match\/\d+\?tab=mistakes&p=7">/.test(opened) && /<span>5:00<\/span>/.test(opened),
        "board: a finding opened on it does not mark its heroes or link back");
    const stray = (await page(`#/match/${matchId}?tab=board&t=300&c=nonsense&m=`)).html;
    expect(!/sb-case|marked/.test(stray), "board: an unknown finding or empty mark still draws a case line or marks");
    const mistakesHtml = (await page(`#/match/${matchId}?tab=mistakes`)).html;
    expect(!/class="to-board"/.test(mistakesHtml) || /class="to-board" href="#\/match\/\d+\?tab=board&t=\d+&c=(death|unspent)&m=\d+"/.test(mistakesHtml),
        "mistakes: a timed fact links to the board without its case or player");
    // the Fights tab: every fight of two or more deaths in order, each time opening the board with its heroes marked
    expect(/href="#\/match\/\d+\?tab=fights">Fights <small>\d+<\/small>/.test(overview), "match: no Fights tab with its count");
    const fightsHtml = (await page(`#/match/${matchId}?tab=fights`)).html;
    const fightRows = count(fightsHtml, /<li class="fl-row/g);
    expect(/Every fight/.test(fightsHtml) && fightRows >= 1, "match: the Fights tab lists no fights");
    expect(count(fightsHtml, /<a class="to-board" href="#\/match\/\d+\?tab=board&amp;t=\d+&amp;c=fights&amp;m=\d+(?:\.\d+)*"/g) === fightRows, "match: a fight in the list does not open the board with its heroes marked");
    expect(!/won \d+ for \d+[^<]*<small>undefined/.test(fightsHtml) && !/NaN|undefined/.test(fightsHtml.replace(/<script[\s\S]*?<\/script>/g, "")), "match: the Fights tab prints NaN or undefined");
    expect(fightRows <= 12 || !/fl-row even/.test(fightsHtml) || (/clipeven/.test(fightsHtml) && /data-more="Show the \d+ close fights? too"/.test(fightsHtml)), "match: a long fight list has no button for the close fights");
    expect(/<li class="fl-phase">In lane, to 9:00<\/li>/.test(fightsHtml) || !/>[0-8]:\d\d<\/a>/.test(fightsHtml), "match: the fight list does not open the lane stretch with its line");
    // opened for a player, the Fights tab counts their fights against their teammates' and marks them
    const fightsFor = (await page(`#/match/${matchId}?tab=souls`)).html.match(/tab=souls&(?:amp;)?p=(\d+)/)?.[1];
    if(fightsFor) {

        const mineHtml = (await page(`#/match/${matchId}?tab=fights&p=${fightsFor}`)).html;
        const [, inN, ofN] = mineHtml.match(/<b>(\d+) \/ (\d+)<\/b><span class="sub">\d+ won, \d+ lost; teammates' median [\d.–]+/) || [];
        expect(inN != null && Number(ofN) === fightRows && count(mineHtml, /<li class="fl-row[^"]* me"/g) === Number(inN), "match: the Fights tab does not count and mark the chosen player's fights");

    }
    // the souls graph's fight dots open the board too
    expect(/<a class="sg-fight[^"]*"[^>]*href="#\/match\/\d+\?tab=board&amp;t=\d+&amp;c=fights/.test(overview), "match: the souls graph's fight dots do not open the board");
    const boardTab = (await page(`#/match/${matchId}?tab=board&t=600`)).html;
    expect(count(boardTab, /class="sb-tok t[01]"/g) === 12 && /type="range" min="0" max="\d+"[^>]*value="600"/.test(boardTab) && /class="k k[01]"/.test(boardTab) && /class="o o[01]"/.test(boardTab) && !/Scoreboard/.test(boardTab),
        "match: the Board tab lacks tokens, the timeline at ?t=, or its kill and structure marks");
    const {MAP, toBoard} = await import(pathToFileURL(path.join(site, "deadlock/mapdata.js")));
    expect(MAP.ground.length === MAP.rows && MAP.ground.every((r) => r.length === MAP.cols && /^[0-4]+$/.test(r)) && MAP.base[0].y > MAP.base[1].y,
        "map data: ground rows are malformed, or team 0 does not spawn at the bottom");
    const back = toBoard({x: MAP.frame.ox, y: 0});
    expect(isFinite(back.x) && isFinite(back.y), "map data: toBoard gives no number");
    // the ground is drawn as smooth closed outlines: a lone cell is dropped as a speck, a one-cell trail
    // stays, the board's four shades are all there, and no outline carries a NaN
    const {groundPaths} = await import(pathToFileURL(path.join(site, "deadlock/ground.js")));
    const grid = (rows) => (r, c) => +(rows[r]?.[c] || 0);
    expect(groundPaths(grid(["000", "010", "000"]), 3, 3, 30, 30) === "", "ground: a lone walked cell is drawn");
    expect(/<path class="g1" fill-rule="evenodd" d="M[^"]+Z"/.test(groundPaths(grid(["00000", "11111", "00000"]), 5, 3, 50, 30)), "ground: a one-cell trail is lost");
    const boardGround = free.match(/<g class="sb-ground">(.*?)<\/g>/s)?.[1] || "";
    expect([1, 2, 3, 4].every((g) => boardGround.includes(`<path class="g${g}"`)) && !/NaN|undefined/.test(boardGround) && !/<rect/.test(boardGround),
        "board: the ground is not four smooth layers");
    expect(!/<rect class="g[1-4]"/.test((await page(`#/match/${matchId}?tab=deaths`)).html), "match: the death map still draws its ground as squares");
    // each death on the map, and each of the focused player's death times, opens the board just before it
    {

        const someone = (await page(`#/match/${matchId}?tab=souls`)).html.match(/tab=souls&(?:amp;)?p=(\d+)/)?.[1];
        const dm = (await page(`#/match/${matchId}?tab=deaths&p=${someone}`)).html;
        const dots = count(dm, /<circle class="dd /g);
        const linked = count(dm, /<a href="#\/match\/\d+\?tab=board&amp;p=\d+&amp;t=\d+&amp;c=died&amp;m=\d+(?:\.\d+)?"><circle class="dd /g);
        expect(dots > 0 && linked === dots, `match: ${linked} of ${dots} deaths on the map open the board`);
        const me = dm.match(/<p class="dm-me">[^]*?<\/p>/)?.[0] || "";
        expect(me && (/no deaths<\/p>$/.test(me) || count(me, /\d+:\d\d/g) === count(me, /c=died[^"]*">\d+:\d\d<\/a>/g)), `match: the focused player's death times do not open the board (${me.slice(0, 120)})`);
        expect(/A death on the map/.test((await page(`#/match/${matchId}?tab=board&t=300&c=died&m=1`)).html), "match: the board opened from a death does not name it");
        // "What killed them": the enemy who did the most opens the board just before their first kill on that hero
        const tops = count(dm, /<a class="kb-top" href="#\/match\/\d+\?tab=board&amp;p=\d+&amp;t=\d+&amp;c=killer&amp;m=\d+\.\d+" title="[^"]+: their first kill on [^"]+, \d+:\d\d, on the board">/g);
        expect(tops >= 3 && tops <= count(dm, /class="kb-top"/g), `match: only ${tops} of the "what killed them" top killers open the board`);
        expect(/First kill by the hero who did the most/.test((await page(`#/match/${matchId}?tab=board&t=300&c=killer&m=1`)).html), "match: the board opened from what killed them does not name it");

    }
    // the death map's stretch tabs stay on the Deaths tab and keep the player
    expect(/href="#\/match\/\d+\?tab=deaths&p=7&dm=late"/.test((await page(`#/match/${matchId}?tab=deaths&p=7`)).html), "match: the death map's stretches leave the Deaths tab");
    // the Souls tab: every hero's line, souls a minute by stretch with lobby places, a picker; with a
    // player chosen, their line drawn over the rest and their buy times against the usual ones
    const soulsTab = (await page(`#/match/${matchId}?tab=souls`)).html;
    const soulsMe = (await page(`#/match/${matchId}?tab=souls&p=1049966963`)).html;
    expect(/href="#\/match\/\d+\?tab=souls">Souls</.test(overview) && /class="on" aria-current="true">Souls/.test(soulsTab), "match: no Souls tab");
    expect(count(soulsTab, /<path class="el t[01]"/g) === 12 && /Souls a minute/.test(soulsTab) && count(soulsTab, /<td class="pl">/g) === 14 && !/Scoreboard|Buy times/.test(soulsTab), "match: the Souls tab is wrong");
    expect(count(soulsTab, /href="#\/match\/\d+\?tab=souls&p=\d+"/g) >= 24, "match: the Souls tab's players can't be chosen");
    // the fake metadata has abandon_match_time_s 0 for everyone, as real metadata does: nobody left
    expect(count(soulsTab, /<td class="n none">/g) === 0 && count(soulsTab, /<td class="n[^"]*">\d[\d,]*<small>/g) >= 12 * 3, "match: the Souls tab reads abandon time 0 as having left (rates missing)");
    // real metadata has no average_badge: the rank comes from the players' own ranks
    expect(/<div class="mid"><b>[\d:]+<\/b><img[^>]*>[^]*?<small>[A-Z][a-z]+ \d average<\/small>/.test(overview), "match: no rank in the header when the metadata has no average_badge");
    expect(count(soulsMe, /<path class="el t[01] me"/g) === 1 && count(soulsMe, /el t[01] dim/g) >= 8 && /Buy times, /.test(soulsMe) && /class="ec-death" style="left:[\d.]+%;top:[\d.]+%" title="Died \d+:\d\d"/.test(soulsMe) && !/ec-death" style/.test(soulsTab) && /<tr class="me">/.test(soulsMe) && /data-pop="buytimes"/.test(soulsMe), "match: a chosen player is not drawn over the rest, or has no buy times");
    const match = overview + Object.values(tabHtml).join("");
    expect(count(match, /class="prow"/g) === 12, "match: scoreboard does not have 12 players");
    for(const [re, what] of [[/<svg class="souls"/, "souls graph"], [/class="iico/, "items"], [/td class="n best"/, "best marks"], [/class="buys"/, "build order"], [/Lanes at 9:00/, "lanes"], [/Objectives/, "objectives"], [/<rect class="rejuv r0" [^>]*><title>Rejuvenator, Hidden King, 25:07 to 28:07/, "Rejuvenator band"]])
        expect(re.test(match), `match: no ${what}`);
    // the lanes card: three lanes, four heroes each, last hits out of Valve's possible count, help popup
    const lanesHtml = (overview.match(/<table class="dl-tbl ec-tab ln-tab">[\s\S]*?<\/table>/) || [""])[0];
    expect(count(lanesHtml, /<tbody class="ln">/g) === 3 && count(lanesHtml, /<tr class="t[01][^"]*"><td class="pl">/g) === 12 && count(lanesHtml, /\d<small>of \d+<\/small>/g) === 12 && /data-pop="lanes"/.test(overview) && /(Hidden King|Archmother) \+[\d.,]+k?<\/b>/.test(lanesHtml), "match: the lanes card is missing heroes, last hits out of possible, a lead or its explanation");
    // the souls lead graph stretches its lines but keeps its text HTML, so labels stay 11 px on a phone
    const sg = (overview.match(/<div class="sg-graph">[\s\S]*?<\/svg>([\s\S]*?)<\/div>/) || [])[0] || "";
    expect(/preserveAspectRatio="none"/.test(sg) && !/<text/.test(sg) && count(sg, /class="sg-x"/g) >= 3 && count(sg, /class="sg-y sg-t[01]"/g) === 2 && /class="sg-peakl sg-t[01][^"]*" style="left:[\d.]+%;top:[\d.]+%">\+[\d.,k]+ · \d+:\d\d</.test(sg) && count(sg, /class="sg-side sg-t[01]"/g) === 2, "match: the souls lead graph's labels are not HTML over a stretched chart");
    // kill share in every opened row, the team's kill count shared by its six players
    const kp = [...overview.matchAll(/In <b class="kp">(\d+)%<\/b> of the team's (\d+) kills \(teammates' median (\d+)%\)/g)];
    const kpTeams = kp.reduce((m, x) => m.set(x[2], (m.get(x[2]) || 0) + 1), new Map());
    expect(kp.length === 12 && [...kpTeams.values()].every((n) => n % 6 === 0) && kp.every((x) => +x[1] <= 100 && +x[3] <= 100), "match: kill share is missing or not per team");
    // and it is (kills + assists) / team kills, read back from each row's K / D / A
    const kdas = [...overview.matchAll(/<td class="n kda"[^>]*><span[^>]*>(\d+)<\/span> \/ <span[^>]*>\d+<\/span> \/ <span[^>]*>(\d+)<\/span>/g)].map((x) => [+x[1], +x[2]]);
    const teamKills = [0, 1].map((t) => kdas.slice(t * 6, t * 6 + 6).reduce((n, x) => n + x[0], 0));
    expect(kdas.length === 12 && kp.every((x, i) => +x[2] === teamKills[i < 6 ? 0 : 1] && Math.abs(+x[1] - Math.min(100, (100 * (kdas[i][0] + kdas[i][1])) / +x[2])) < 0.51), "match: kill share does not match the scoreboard");
    expect(count(match, /<td class="n msc"[^>]*><b class/g) === 12 && count(match, /★ 1st/g) === 1 && /class="mstats"/.test(match) && /typical /.test(match), "match: no score, lobby place or stat bars per player");
    // on a phone the header row is hidden and each stat carries its own label: every cell of every row needs one
    const sbRows = [...match.matchAll(/<tr class="prow[^"]*"[^>]*>([\s\S]*?)<\/tr>/g)].map((x) => x[1]);
    const unlabelled = sbRows.filter((r) => (r.match(/<td class="(?!who)[^"]*"/g) || []).length !== (r.match(/<td class="(?!who)[^"]*" data-l="/g) || []).length);
    expect(sbRows.length === 12 && !unlabelled.length, `match: ${unlabelled.length} scoreboard rows have a stat cell without a phone label`);
    expect(/data-pop="mscore"/.test(match), "match: the score has no explanation");
    // Valve's MVP picks by the names (the fake match gives three), and each opened row's accolades:
    // best tier first, nothing unearned or unknown, first blood without a number, an explanation
    expect(count(overview, /<b class="mvp m1"[^>]*>MVP<\/b>/g) === 1 && count(overview, /<b class="mvp m2"[^>]*>2nd<\/b>/g) === 1 && count(overview, /<b class="mvp m3"[^>]*>3rd<\/b>/g) === 1 && /<th>Player<button class="help"[^>]*data-pop="mvp"/.test(overview), "match: Valve's MVP picks are not by the names, or have no explanation");
    const aws = [...overview.matchAll(/<ul class="awards">([\s\S]*?)<\/ul>/g)].map((x) => [...x[1].matchAll(/<li class="tier(\d)">/g)].map((y) => +y[1]));
    expect(aws.length === 12 && aws.every((t) => t.length && t.every((v, i) => i === 0 || v <= t[i - 1])) && aws.filter((t) => t[0] === 3).length === 4, "match: accolades missing from a row, or not best tier first");
    expect(!/Breakables smashed/.test(overview) && count(overview, /<li class="tier1"><span class="pips"[^>]*><i><\/i><\/span>First blood<\/li>/g) === 1 && /<li class="tier3"><span class="pips"[^>]*>(<i><\/i>){3}<\/span>Ability damage<b>23(\.0)?k<\/b>/.test(overview) && /data-pop="awards"/.test(overview), "match: an unearned accolade shown, first blood with a number, or values and pips wrong");
    // the mock's damage matrix: every player who died gets a "what killed them" bar, and the mock's
    // resist items (two of each kind, one under a condition and one too small left out) reach the page
    expect(/What killed them/.test(match) && count(match, /class="kb-row cc"/g) === 12 && /class="kb-(gun|ability)" style/.test(match) && /data-pop="killedby"/.test(match), "match: no what-killed-them card");
    // its crowd control column; missing resist or stun answers are never a mistake (retired Dec 22)
    expect(count(match, /class="kb-cc"/g) >= 6 && /Stunned, asleep, tethered or rooted by enemy heroes/.test(match), "match: no crowd control column");
    expect(!/Stunned or rooted \d+ s|resist only at|No (bullet|spirit) resist against/.test(match), "match: a retired resist or crowd control mistake is on the page");
    expect(/not available/.test((await page("#/match/1")).html), "match: a missing match shows no message");
    expect(/<ol class="objlog">/.test(match) && /class="nv/.test(match), "match: no objectives in order with heroes up");
    for(const [re, what] of [[/What decided it/, "turning point card"], [/Costliest mistakes/, "mistakes card"], [/class="mist/, "player mistakes"], [/class="turn"/, "turning point band on the souls graph"], [/<(?:i|a) class="sg-fight sg-t[01][^"]*" style="left:[\d.]+%;top:[\d.]+%;width:[\d.]+px;height:[\d.]+px" title="Fight at \d+:\d\d: /, "won fights on the souls graph"], [/Fights won/, "fights won"]])
        expect(re.test(match), `match: no ${what}`);

    // the player's own link opens their mistakes, or marks them among the players with none
    expect(/class="mist[^"]* me" open>|class="mcl-chip me"/.test((await page(`#/match/${matchId}?tab=mistakes&p=1049966963`)).html), "match: a player's own link does not open their mistakes");
    const mine = (await page(`#/match/${matchId}?p=1049966963`)).html;
    expect(count(mine, /class="prow open me"/g) === 1 && count(mine, /class="pdetail" data-for="[^"]+">/g) === 1 && count(mine, /class="pdetail" data-for="[^"]+" hidden>/g) === 11, "match: a player's own link does not open their scoreboard row");
    expect(/href="#\/match\/\d+\?tab=mistakes&p=1049966963"/.test(mine), "match: the tabs drop the player");

    // the match analysis on a hand-made match whose story is known:
    // even until 15:00, then Hidden King wins a 4-for-1 fight at 15:50 and takes a Walker at 16:40
    const {analyseMatch, respawnAt, objectiveName} = await import(pathToFileURL(path.join(site, "deadlock/analysis.js")));

    // the Souls tab's numbers (econOf): a 30-minute match, six players a side, net worth growing at a
    // known pace; player 0 of team 0 earns 600 a minute to 9:00 then 300, the others 500 throughout
    {

        const {econOf} = await import(pathToFileURL(path.join(site, "deadlock/analysis.js")));
        const pace = (j, t) => (j === 0 ? (t <= 540 ? t * 10 : 5400 + (t - 540) * 5) : t * (500 + j) / 60);
        const ps = Array.from({length: 12}, (_, j) => ({
            player_slot: j + 1, account_id: 100 + j, hero_id: j + 1, team: j < 6 ? 0 : 1, assigned_lane: [1, 4, 6][j % 3],
            stats: [180, 360, 540, 720, 900, 1200, 1500, 1800].map((t) => ({time_stamp_s: t, net_worth: Math.round(pace(j, t))})),
            items: [{item_id: 1, game_time_s: 300}, {item_id: 2, game_time_s: 900}, {item_id: 3, game_time_s: 1000}, {item_id: 4, game_time_s: 1300}],
        }));
        for(const p of ps)
            p.abandon_match_time_s = 0; // as real metadata: 0 for everyone who stayed
        ps[11].abandon_match_time_s = 1000;
        const usual = {1: 280, 2: 1000, 3: 600, 4: null};
        const E = econOf({duration_s: 1800, winning_team: 1, players: ps}, {itemTime: (h, i) => usual[i], itemCost: (i) => i * 1000});
        const P0 = E.players[0];
        expect(E.stretches.length === 3 && Math.abs(P0.rates[0] - 600) < 1 && Math.abs(P0.rates[1] - 300) < 1 && Math.abs(P0.rates[2] - 300) < 1, "souls tab: souls a minute by stretch are wrong");
        expect(Math.abs(P0.whole - (5400 + 1260 * 5) / 30) < 1, "souls tab: the whole game does not read the same samples as the stretches");
        expect(P0.place[0] === 1 && P0.mark[0] === "up" && P0.place[1] === 11 && P0.mark[1] === "down", "souls tab: lobby places or their marks are wrong");
        // the player who left at 16:40 has no number for the stretches after, and isn't placed in them
        const gone = E.players[11];
        expect(gone.rates[0] != null && gone.rates[1] == null && gone.rates[2] == null && gone.whole == null && E.counted[1] === 11, "souls tab: a player who left is judged after leaving");
        expect(E.players.find((P) => P.slot === 12).place[1] == null && E.won === 1, "souls tab: leaver placed, or the winner is wrong");
        // buy times: 20 s off is on time, 400 s early and 100 s early (over a tenth of 1000) are marked, no usual time no mark
        const [a, b, c, d] = P0.items;
        expect(!a.early && !a.late && a.off === 20 && b.early && b.off === -100 && c.late && c.off === 400 && d.off == null && !d.late, "souls tab: buy times against the usual ones are wrong");
        expect(E.players.every((P) => P.line[0][0] === 0 && P.line.length === 9), "souls tab: lines don't start at 0:00 or miss samples");
        // a game that ended at 21:30 has no 20:00-on stretch (too short to read)
        const short20 = econOf({duration_s: 1290, players: ps.map((p) => ({...p, abandon_match_time_s: undefined, stats: p.stats.filter((x) => x.time_stamp_s <= 1290)}))});
        expect(short20.stretches.length === 2 && short20.players[0].rates.length === 2, "souls tab: a stretch too short to read is kept");
        expect(econOf({players: [ps[0]]}) === null, "souls tab: one player is not a match");
        expect(E.players.filter((P) => P.left == null).length === 11 && E.players.every((P) => P.slot === 12 || P.rates.every((r) => r != null)), "souls tab: abandon time 0 is read as having left");
        // buy times against the same build order (orderQuery / orderTimes): earlier big items must come
        // first, the hero's other usual items after, never more pairs than the API takes, and a thin or
        // failed lookup gives no usual time (never the mixed average)
        const {orderQuery, orderTimes, ORDER_PAIRS, ORDER_MIN} = await import(pathToFileURL(path.join(site, "deadlock/core.js")));
        const grp = {key: "mid", min: 71, max: 96};
        const oq = orderQuery(7, [11, 12], 13, [13, 11, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30], grp, 1000);
        expect(oq.include_item_ids.join() === "11,12,13" && oq.item_order.each.length === ORDER_PAIRS && oq.item_order.each[0] === "11,13" && oq.item_order.each[1] === "12,13" &&
            oq.item_order.each[2] === "13,21" && !oq.item_order.each.includes("13,13") && !oq.item_order.each.includes("13,11") && oq.hero_ids === 7 && oq.min_average_badge === 71, "buy order: the same-order query is wrong");
        const fake = {get: async (_, q) => (q.include_item_ids.at(-1) === 2 ? [{item_id: 2, matches: ORDER_MIN - 1, avg_buy_time_s: 700}] : q.include_item_ids.at(-1) === 3 ? Promise.reject(new Error("504")) : [{item_id: 9, matches: 999, avg_buy_time_s: 1}, {item_id: q.include_item_ids.at(-1), matches: 500, avg_buy_time_s: 610.4}])};
        const ot = await orderTimes(fake, {hero: 7, buys: [{id: 1}, {id: 2}, {id: 3}, {id: 4}], rivals: [], group: grp, since: 0});
        expect(ot[0]?.usual === 610 && ot[0].n === 500 && ot[1] === null && ot[2] === null && ot[3]?.usual === 610, "buy order: thin or failed lookups are not left empty");
        // with shares: a second lookup with max_bought_at_s at the buy's own time gives the fraction who
        // had it by then, and the mark comes from that fraction, not from the (late-sitting) average
        const fake2 = {get: async (_, q) => [{item_id: q.include_item_ids.at(-1), matches: q.max_bought_at_s ? (q.max_bought_at_s < 600 ? 100 : 450) : 500, avg_buy_time_s: 700}]};
        const os = await orderTimes(fake2, {hero: 7, buys: [{id: 1, t: 500.4}, {id: 2, t: 650}], rivals: [], group: grp, since: 0, shares: true});
        const {timing} = await import(pathToFileURL(path.join(site, "deadlock/analysis.js")));
        const t1 = timing(500, os[0]?.usual, os[0]?.share), t2 = timing(650, os[1]?.usual, os[1]?.share), t3 = timing(650, 700, 0.5);
        expect(os[0]?.share === 0.2 && os[1]?.share === 0.9 && t1.early && !t1.late && t2.late && !t2.early && !t3.early && !t3.late && ot[0]?.share === null, "buy order: shares or the marks from them are wrong");
        // a rare pickup (99) leaves the items after it thin, since each asks for buyers of it too: orderTimesKept
        // asks for them again without it, keeps 99 empty and keeps what the first round found
        const {orderTimesKept} = await import(pathToFileURL(path.join(site, "deadlock/core.js")));
        let asked = 0;
        const fake3 = {get: async (_, q) => (asked++, [{item_id: q.include_item_ids.at(-1), matches: q.include_item_ids.includes(99) ? 5 : 500, avg_buy_time_s: 100 * q.include_item_ids.length}])};
        const ok3 = await orderTimesKept(fake3, {hero: 7, buys: [{id: 11}, {id: 99}, {id: 12}, {id: 13}], rivals: [], group: grp, since: 0});
        expect(ok3[0]?.usual === 100 && ok3[1] === null && ok3[2]?.usual === 200 && ok3[3]?.usual === 300 && asked === 6, `buy order: a rare pickup still blanks the items after it (${JSON.stringify(ok3)}, ${asked} lookups)`);
        asked = 0;
        const fake4 = {get: async (_, q) => (asked++, [{item_id: q.include_item_ids.at(-1), matches: 500, avg_buy_time_s: 600}])};
        expect((await orderTimesKept(fake4, {hero: 7, buys: [{id: 11}, {id: 12}], rivals: [], group: grp, since: 0})).every(Boolean) && asked === 2, "buy order: lookups repeated when nothing was thin");
        const noAvg = econOf({duration_s: 1800, players: ps}, {itemCost: (i) => i * 1000});
        expect(noAvg.players.every((P) => P.items.every((x) => x.usual == null && !x.early && !x.late)), "souls tab: buy times have a usual time without a same-order lookup");
        // the match's rank (matchBadge): Valve's average when there; else the team averages, else the
        // players' ranks, averaged on the flat rank scale (badges skip 7 to 9)
        const {matchBadge} = await import(pathToFileURL(path.join(site, "deadlock/analysis.js")));
        const ranked = (badges) => ({players: badges.map((b) => ({player_rank_data: {initial_display_rank: b}}))});
        expect(matchBadge({...ranked([105]), average_badge: 92}) === 92, "match rank: Valve's average_badge not used");
        expect(matchBadge({...ranked([105]), average_badge_team0: 0, average_badge_team1: 0}) === 105, "match rank: team averages of 0 not skipped");
        expect(matchBadge({average_badge_team0: 106, average_badge_team1: 112}) === 111, "match rank: team averages not on the flat scale");
        // the first real sample: Valve's own average is 113, a plain mean of the badges gives 112
        expect(matchBadge(ranked([116, 113, 115, 106, 114, 114, 116, 114, 105, 105, 115, 113])) === 113, "match rank: the real sample's rank is not 113");
        expect(matchBadge(ranked([106, 111])) === 111 && matchBadge(ranked([106, 106, 111])) === 106, "match rank: a mean across tiers lands on no rank");
        expect(matchBadge(ranked([0, 0, 110, 0])) === 0 && matchBadge({}) === 0 && matchBadge(ranked([0, 0, 96])) === 96, "match rank: unranked players or no rank counted");
        // samples that stop at 25:00 of a 30:00 game: the final net worth closes the line at 30:00, but
        // not for a player who left
        const early = econOf({duration_s: 1800, players: ps.map((p, j) => ({...p, net_worth: 20000 + j, stats: p.stats.filter((x) => x.time_stamp_s <= 1500)}))});
        const e0 = early.players[0];
        expect(e0.line[e0.line.length - 1][0] === 1800 && e0.line[e0.line.length - 1][1] === 20000 && Math.abs(e0.whole - 20000 / 30) < 1 && early.players[11].line[early.players[11].line.length - 1][0] === 1500, "souls tab: the final net worth does not close the line, or closes a leaver's");
        // the lanes card (lanesOf): two heroes a side in two lanes, samples at 6:00 and 12:00 (9:00 read
        // between them), tier 3 is 3,200 souls
        const {lanesOf, LANE_BIG} = await import(pathToFileURL(path.join(site, "deadlock/analysis.js")));
        const cost = {1: 800, 2: 1600, 3: 3200, 4: 6400};
        const laner = (slot, team, lane, nw, buys, deaths = []) => ({player_slot: slot, account_id: slot, hero_id: slot, team, assigned_lane: lane,
            stats: [{time_stamp_s: 360, net_worth: nw - 1000, creep_kills: 20, possible_creeps: 30, denies: 2}, {time_stamp_s: 720, net_worth: nw + 1000, creep_kills: 40, possible_creeps: 50, denies: 6}],
            items: buys.map(([id, t]) => ({item_id: id, game_time_s: t})), death_details: deaths.map((t) => ({game_time_s: t}))});
        const lanes = lanesOf({players: [
            laner(1, 0, 1, 6000, [[1, 100], [3, 600]], [300, 500, 700]), laner(2, 0, 1, 5000, [[3, 700]]),
            laner(3, 1, 1, 5500, [[2, 200], [3, 650]]), laner(4, 1, 1, 5000, [[4, 900]]),
            laner(5, 0, 4, 5000, [[3, 800]]), laner(6, 1, 4, 5000, [[3, 820]]),
            laner(7, 0, 6, 5000, []), laner(8, 1, 6, 5000, [[3, 500]]),
            laner(9, 0, 9, 5000, [[3, 500]]),
            {...laner(10, 1, 4, 9000, [[3, 100]]), stats: [{time_stamp_s: 360, net_worth: 3000}]},
        ]}, {itemCost: (i) => cost[i] ?? null, itemTime: (h, i) => (i === 3 ? 640 : null)});
        const yellow = lanes.find((x) => x.lane === 1), blue = lanes.find((x) => x.lane === 4), green = lanes.find((x) => x.lane === 6);
        const h1 = yellow.heroes.find((H) => H.slot === 1);
        expect(LANE_BIG === 3200 && lanes.length === 3 && !lanes.some((x) => x.lane === 9), "lanes: a lane with one side, or samples short of 9:00, not left out");
        expect(yellow.souls[0] === 11000 && yellow.souls[1] === 10500 && yellow.lead === 500 && h1.lh === 30 && h1.possible === 40 && h1.denies === 4, "lanes: souls, last hits or denies not read at 9:00 between samples");
        expect(h1.deaths === 2 && h1.big.id === 3 && h1.big.t === 600 && h1.big.off === -40 && h1.big.usual === 640, "lanes: deaths to 9:00 or the first tier 3 item against its usual time wrong");
        expect(yellow.race.team === 0 && yellow.race.by === 50 && h1.first && !yellow.heroes.find((H) => H.slot === 2).first && !yellow.heroes.find((H) => H.slot === 3).first, "lanes: the side first to tier 3, or its hero, not found");
        expect(blue.heroes.length === 2 && blue.race.team === null && blue.race.by === 20 && !blue.heroes.some((H) => H.first), "lanes: tier 3 items 20 s apart not a tie, or a hero who had no 9:00 sample counted");
        expect(green.race === null && green.heroes.find((H) => H.slot === 7).big === null, "lanes: a side with no tier 3 item still raced");
        expect(lanesOf({players: [{...laner(1, 0, 1, 5000, []), stats: [{time_stamp_s: 600, net_worth: 6000, creep_kills: 10}]}, laner(2, 1, 1, 5000, [])]})[0].heroes[0].possible === null, "lanes: last hits share shown without possible_creeps");
        // Valve's accolades (awardsOf): tiers 1 to 3 from -1..2, best first, Valve's order kept in a tie,
        // unknown ids and -1 left out, capped; MVP picks 1 to 3 only
        const {awardsOf, mvpOf} = await import(pathToFileURL(path.join(site, "deadlock/analysis.js")));
        const acc = (id, v, t) => ({accolade_id: id, accolade_stat_value: v, accolade_threshold_achieved: t});
        const aw = awardsOf({accolades: [acc(1, 5, 0), acc(24, 9000, 2), acc(99, 1, 2), acc(28, 40, 1), acc(11, 119, -1), acc(2, 9, 0), acc(3, 100, 1), acc(4, 2, 0), acc(6, 1, 0)]});
        expect(aw.map((a) => a.id + ":" + a.tier).join() === "24:3,28:2,3:2,1:1,2:1" && aw[0].name === "Ability damage" && aw[0].value === 9000, "accolades: tiers, order, unknown or unearned ids, or the cap wrong");
        expect(awardsOf({}).length === 0 && awardsOf({accolades: [acc(15, 1, 0)]})[0].tier === 1 && awardsOf({accolades: [acc(15, 1, 3)]}).length === 0, "accolades: no list, first blood, or a tier past 3 wrong");
        expect(mvpOf({mvp_rank: 1}) === 1 && mvpOf({mvp_rank: 3}) === 3 && mvpOf({mvp_rank: 0}) === null && mvpOf({mvp_rank: 4}) === null && mvpOf({}) === null, "mvp: Valve's picks not read as 1 to 3 only");

    }
    const rate = (j, t) => {

        if(j === 0 && t < 540)
            return 7; // the yellow lane hero falls behind in lane
        if(j < 6 && t >= 900 && t < 1080)
            return 10 + 6000 / 6 / 180;
        return 10;

    };
    const nwAt = (j, t) => {

        let n = 0;
        for(let s = 0; s < t; s += 10)
            n += rate(j, s) * Math.min(10, t - s);
        return n;

    };
    const DEATHS = {6: [[700, 20]], 7: [[950, 40]], 8: [[955, 40]], 9: [[960, 40]], 10: [[962, 40], [1500, 60]], 11: [[1505, 60]], 1: [[958, 40]]};
    const made = {
        duration_s: 1800, winning_team: 0,
        objectives: [{team: 1, team_objective_id: 5, destroyed_time_s: 1000}],
        // a Mid Boss nobody fought over, with Archmother all up: let go for free
        mid_boss: [{team_claimed: 0, destroyed_time_s: 1400}],
        players: Array.from({length: 12}, (_, j) => {

            const ds = DEATHS[j] || [];
            const stats = Array.from({length: 10}, (_, k) => {

                const t = (k + 1) * 180;
                const dead = ds.filter(([d]) => d <= t).length;
                return {time_stamp_s: t, net_worth: nwAt(j, t), deaths: dead, gold_death_loss: dead * 200, creep_kills: t / 10, gold_neutral_creep: t * 3, gold_lane_creep: t * 4};

            });
            return {player_slot: j + 1, team: j < 6 ? 0 : 1, hero_id: j + 1, assigned_lane: [1, 1, 4, 4, 6, 6][j % 6], net_worth: nwAt(j, 1800), stats,
                death_details: ds.map(([t, dur]) => ({game_time_s: t, death_duration_s: dur, killer_player_slot: 1}))};

        }),
    };
    const A = analyseMatch(made);
    const P = (slot) => A.players.find((x) => x.slot === slot);
    const has = (slot, key) => P(slot).mistakes.some((m) => m.key === key);
    expect(A.turn && A.turn.from === 900 && A.turn.to === 1080 && A.turn.kind === "fight-objective", `analysis: wrong turning point ${JSON.stringify(A.turn && {from: A.turn.from, to: A.turn.to, kind: A.turn.kind})}`);
    expect(A.turn.fights[0]?.lost.join() === "1,4" && A.turn.sure === "sure", "analysis: the deciding fight is not 4 for 1");
    expect(A.fightsWon[0].won === 2 && A.fightsWon[0].converted === 1 && A.fightsWon[1].won === 0, `analysis: fights won or turned into objectives are miscounted ${JSON.stringify(A.fightsWon)}`);
    expect(P(7).picks?.n === 1 && !has(7, "picked") && !has(7, "lost-fights"), "analysis: a lone death is not a pick, or is still marked as a mistake (retired Dec 22)");
    // heroes up when objectives fell: at 16:40 slot 11 (index 10) is still dead, slot 2 back up
    expect(A.objectives[0].alive?.join() === "6,5", `analysis: heroes up at the Walker are wrong ${A.objectives[0].alive}`);
    expect(A.freeBoss.length === 1 && A.freeBoss[0].by === 0 && A.freeBoss[0].alive.join() === "6,6", `analysis: the uncontested Mid Boss is not found ${JSON.stringify(A.freeBoss)}`);
    // objective damage (retired as a mistake Dec 22: a team's objective damage is close to the result): the
    // case is still found for the study (slot 3 barely hit structures while its teammates did; slot 9's team
    // did nothing; a hero whose typical player hits little isn't found), and never shown as a mistake
    const withObj = (dmgOf, dists) => analyseMatch({...made, players: made.players.map((p, j) => ({...p, stats: p.stats.map((x) => ({...x, boss_damage: Math.round(dmgOf(j) * x.time_stamp_s / 1800)}))}))}, {dists});
    const objDmg = (j) => (j === 2 ? 900 : j < 6 ? 9000 : j === 8 ? 100 : 300);
    const objSpread = (mid) => Object.fromEntries([1, 5, 10, 25, 50, 75, 90, 95, 99].map((l) => ["percentile" + l, mid * (0.3 + l / 70)]));
    const oA = withObj(objDmg), oP = (slot) => oA.players.find((x) => x.slot === slot).objLow;
    expect(!oP(3), "analysis: little objective damage judged against teammates alone (anti-predictive on real matches)");
    const tA = withObj(objDmg, Object.fromEntries(Array.from({length: 12}, (_, j) => [j + 1, {boss_damage_per_min: objSpread(300)}]))), tP = (slot) => tA.players.find((x) => x.slot === slot).objLow;
    expect(tP(3) && !tP(1) && !tP(9), "analysis: little objective damage not found for the study, or found where the team didn't push");
    expect(tP(3).soulsShare > 0.9 && tP(3).matesVsEnemy > 1 && tP(3).pct <= 10, `analysis: objective damage study fields are wrong ${JSON.stringify(tP(3))}`);
    expect(!withObj(objDmg, {3: {boss_damage_per_min: objSpread(25)}}).players.find((x) => x.slot === 3).objLow, "analysis: a hero that rarely hits objectives is found");
    expect(!tA.players.some((x) => x.mistakes.some((m) => m.key === "objdmg")) && !A.players.some((x) => x.objLow), "analysis: little objective damage is still marked as a mistake (retired Dec 22), or found without the field");
    const {decidedCard, mistakesCard} = await import(pathToFileURL(path.join(site, "deadlock/matchreport.js")));
    expect(!/Little damage on objectives/.test(mistakesCard(tA, {H: () => ({name: "X", icon: ""}), itemIcon: () => "", heroIcon: () => ""}, () => null)), "analysis: objective damage still on the match page as a mistake");
    expect(/Archmother<\/span> let <span class="t0">Hidden King<\/span> take the Mid Boss at 23:20/.test(decidedCard(A)), "analysis: the uncontested Mid Boss is not on the match page");

    // positions: paths decode between each path's own bounds; slot 7's pick at 11:40 is alone or not
    // depending on where its living teammates stand (game units, 39.37 to the metre)
    const {pathsOf} = await import(pathToFileURL(path.join(site, "deadlock/analysis.js")));
    const decode = pathsOf({interval_s: 2, x_resolution: 100, y_resolution: 100, paths: [{player_slot: 1, x_min: -1000, x_max: 1000, y_min: 0, y_max: 500, x_pos: [0, 50, 100], y_pos: [0, 50, 100]}]});
    expect(decode && decode(1, 2).x === 0 && decode(1, 2).y === 250 && decode(1, 4).x === 1000 && decode(1, 9) === null && decode(2, 0) === null, "analysis: match_paths positions decode wrongly");
    expect(pathsOf({interval_s: 1, paths: []}) === null && pathsOf(null) === null, "analysis: empty paths are read as positions");
    // path timing (deadlock-api's notes): samples are lined up with the player's deaths, each of which
    // shows as health dropping to 0 about a sample later. x_pos holds the sample's own index here, so a
    // position tells which sample was read.
    const {tracksOf, timeUseOf: timeUse} = await import(pathToFileURL(path.join(site, "deadlock/analysis.js")));
    const who = [{player_slot: 1, deaths: [{t: 100, dur: 20}, {t: 250, dur: 20}, {t: 400, dur: 20}]}];
    const timed = (index, extra = {}) => {

        const health = Array(700).fill(100);
        for(const d of who[0].deaths)
            for(let i = index(d.t) + 1; i < index(d.t) + 21; i++)
                health[i] = 0;
        return {interval_s: 1, x_resolution: 1000, y_resolution: 1, paths: [{player_slot: 1, x_min: 0, x_max: 1000, y_min: 0, y_max: 0,
            x_pos: Array.from({length: 700}, (_, i) => i), y_pos: Array(700).fill(0), health, ...extra}]};

    };
    const nominal = tracksOf(timed((t) => t), who).get(1);
    expect(nominal.nominal && nominal.ok && nominal.matched === 3 && pathsOf(timed((t) => t), who)(1, 200).x === 200, `analysis: a path on time is moved ${JSON.stringify(nominal)}`);
    // at a death the nearest sample may be the first at 0 health: the one before it is where the hero fell
    expect(pathsOf(timed((t) => t), who)(1, 100.6)?.x === 100 && pathsOf(timed((t) => t), who)(1, 110) === null, "analysis: a death's spot is lost when the nearest sample is the first at 0 health");
    const lateP = timed((t) => t - 30), lateT = tracksOf(lateP, who).get(1);
    expect(lateT.shift === -30 && lateT.pace === 1 && lateT.ok && pathsOf(lateP, who)(1, 200).x === 170 && pathsOf(lateP, who)(1, 10) === null, `analysis: a path that starts 30 s late is read from 0:00 ${JSON.stringify(lateT)}`);
    const slowP = timed((t) => Math.round(0.95 * t)), slow = tracksOf(slowP, who).get(1);
    expect(Math.abs(slow.pace - 0.95) < 0.003 && slow.matched === 3 && Math.abs(pathsOf(slowP, who)(1, 500).x - 475) <= 1, `analysis: a path at 95% pace is read at 100% ${JSON.stringify(slow)}`);
    // 0 health without a death (a Rejuvenator revive) gives no position and doesn't move the timing
    const revive = timed((t) => t - 30);
    revive.paths[0].health = revive.paths[0].health.map((v, i) => (i >= 300 && i < 303 ? 0 : v));
    expect(tracksOf(revive, who).get(1).shift === -30 && pathsOf(revive, who)(1, 331) === null && pathsOf(revive, who)(1, 340).x === 310, "analysis: a revive's 0 health is read as a position, or moves the timing");
    // deaths that line up with no drops: the path's timing can't be trusted, so it gives no positions
    const lost = timed((t) => t);
    lost.paths[0].health = Array(700).fill(100).map((v, i) => (i % 97 === 50 ? 0 : v));
    expect(!tracksOf(lost, who).get(1).ok && pathsOf(lost, who)(1, 200) === null, "analysis: a path whose deaths match no health drop still gives positions");
    // without health or without deaths: sample i is second i (as before)
    expect(pathsOf(timed((t) => t - 30, {health: undefined}), who)(1, 200).x === 200 && pathsOf(lateP)(1, 200).x === 200, "analysis: a path without health or deaths is not read from 0:00");
    // time use: a revive's seconds at 0 health count as down, not as farming
    const rv = {interval_s: 1, paths: [{player_slot: 1, health: Array(1201).fill(100).map((v, i) => (i >= 700 && i < 703 ? 0 : v)), combat_type: Array(1201).fill(2)}]};
    const rvT = timeUse(rv, [{player_slot: 1, deaths: []}], 1200).get(1);
    expect(Math.abs(rvT.dead - 3 / 601) < 1e-9 && Math.abs(rvT.npc - 598 / 601) < 1e-9, `analysis: a revive's 0 health counts as time on troopers ${JSON.stringify(rvT)}`);
    const placed = (where, extra = {}) => ({...made, ...extra, match_paths: {interval_s: 1, x_resolution: 20000, y_resolution: 1, paths: made.players.map((p) => ({
        player_slot: p.player_slot, x_min: -10000, x_max: 10000, y_min: 0, y_max: 0, x_pos: Array(1800).fill(10000 + (where[p.player_slot] ?? (p.team ? 0 : -8000))), y_pos: Array(1800).fill(0)}))}});
    // picks are no longer a mistake (Dec 22), but the analysis still sorts them for the study script
    const pick = (G) => G.players.find((x) => x.slot === 7).picks;
    const card = (G) => mistakesCard(G, {H: () => ({name: "x", icon: ""}), itemIcon: () => ""}, () => "");
    // team 1 stands at 0; slot 7 at 5,000 units (127 m from them)
    const far = analyseMatch(placed({7: 5000}));
    expect(far.paths && pick(far)?.far === 1 && Math.round(pick(far).deaths[0].ally) === 127, `analysis: a pick 127 m from every teammate is not alone ${JSON.stringify(pick(far) && {a: pick(far).deaths[0].ally})}`);
    expect(!/Picked off|11:40/.test(card(far)), "analysis: a pick still shows as a mistake on the match page");
    // the Mistakes card: each team's costed total, the larger in red, and a gauge only under rows with a cost
    {

        const html = card(A);
        const totals = [0, 1].map((t) => A.players.filter((x) => x.team === t).reduce((n, x) => n + x.total, 0));
        const costed = A.players.filter((x) => x.total > 0).length;
        expect((html.match(/class="mi-team/g) || []).length === 2 && (html.match(/class="mi-team more"/g) || []).length === (totals[0] === totals[1] ? 0 : 1) &&
            (html.match(/class="mi-gauge"/g) || []).length === costed && costed > 0 && /class="mi-gauge"><i style="width:100\.0%"/.test(html),
            `mistakes card: team totals or cost gauges wrong ${JSON.stringify({totals, costed})}`);

    }
    const close = analyseMatch(placed({7: 1000}));
    expect(pick(close)?.near === 1 && pick(close).far === 0, "analysis: a pick 25 m from a teammate is called alone");
    // with combat_type: the close teammate fighting heroes before the death makes it a small fight;
    // one hitting troopers stood by (slot 7 dies at 950; its closest teammate is slot 8)
    const withCt = (kind) => ({...placed({7: 1000}), match_paths: {...placed({7: 1000}).match_paths, paths: placed({7: 1000}).match_paths.paths.map((p) => ({...p, combat_type: Array(1800).fill(p.player_slot === 8 ? kind : 0)}))}});
    const pFought = pick(analyseMatch(withCt(1))), pIdle = pick(analyseMatch(withCt(2)));
    expect(pFought?.deaths[0].allyFought === true, "analysis: a close teammate fighting heroes is read as standing by");
    expect(pIdle?.deaths[0].allyFought === false, "analysis: a close teammate hitting troopers is read as fighting");
    expect(pick(close).deaths[0].allyFought == null, "analysis: without combat_type a close teammate is said to have fought or not");
    // death_pos wins over the path; a teammate who is dead at the time doesn't count as near
    const byPos = analyseMatch({...placed({7: 0}), players: placed({}).players.map((p) => p.player_slot === 7 ? {...p, death_details: [{game_time_s: 700, death_duration_s: 20, death_pos: {x: 5000, y: 0, z: 0}}]} : p)});
    expect(pick(byPos)?.far === 1, "analysis: death_pos is not used for where a hero died");
    const deadMate = placed({7: 5000, 8: 5000}, {});
    deadMate.players = deadMate.players.map((p) => p.player_slot === 8 ? {...p, death_details: [{game_time_s: 660, death_duration_s: 60}, ...p.death_details]} : p);
    expect(pick(analyseMatch(deadMate))?.far === 1, "analysis: a dead teammate counts as close by");

    // deaths map: the bases at their own ends (team 0 at the bottom, whichever world axis they lie on),
    // deaths on each half, alone, the killer's spot, nothing drawn from time spent dead, no map without paths
    {

        const {mapCard} = await import(pathToFileURL(path.join(site, "deadlock/matchreport.js")));
        const mapG = placed({});
        mapG.players = mapG.players.map((p) => p.player_slot === 7 ? {...p, account_id: 777, death_details: [{game_time_s: 700, death_duration_s: 20, killer_player_slot: 1,
            death_pos: {x: -7000, y: 0, z: 0}, killer_pos: {x: -7500, y: 0, z: 0}}]} : p);
        // slot 2 stands far past Archmother's base only while dead (958 to 998)
        mapG.match_paths.paths = mapG.match_paths.paths.map((x) => x.player_slot === 2 ? {...x, x_pos: x.x_pos.map((v, i) => (i >= 962 && i < 995 ? 19000 : v))} : x);
        const MA = analyseMatch(mapG), M = MA.map;
        const total = mapG.players.reduce((n, p) => n + p.death_details.length, 0);
        expect(M && M.base && M.base[0].y > M.base[1].y && M.deaths.length === total && M.unplaced === 0, `map: bases or deaths wrong ${JSON.stringify(M && {base: M.base, n: M.deaths.length, total})}`);
        const d7 = M.deaths.find((d) => d.slot === 7);
        expect(d7.enemyHalf === true && d7.alone && d7.kx != null && d7.ky > d7.y, `map: a lone death near the enemy base is not on their half, or the killer's spot is wrong ${JSON.stringify(d7)}`);
        expect(M.deaths.filter((d) => d.slot !== 7).every((d) => d.enemyHalf === false), "map: deaths at a team's own base read as on the enemy's half");
        expect(d7.depth > 0.5 && M.deaths.filter((d) => d.slot !== 7).every((d) => d.depth < 0.5), `map: how deep a death was (own base 0, enemy base 1) is wrong ${d7.depth}`);
        expect(M.base[1].y < 0.2 && M.cells.length && M.cells.every(([, , g]) => g >= 1 && g <= 4), `map: ground walked while dead was drawn, or shades out of range ${M.base[1].y}`);
        const Lm = {H: (id) => ({name: "Hero " + id, icon: ""})};
        const dots = (html) => (html.match(/<circle class="dd /g) || []).length;
        const all = mapCard(MA, Lm, () => "", null, null, (k) => "#/m?dm=" + k);
        expect(dots(all) === total && /Where heroes died/.test(all) && /To 9:00 <small>0<\/small>/.test(all), "map: card does not draw every death or count them per phase");
        const late = mapCard(MA, Lm, () => "", null, "late", (k) => "#/m?dm=" + k);
        expect(dots(late) === M.deaths.filter((d) => d.t >= 1200).length && /aria-current/.test(late), "map: a phase shows deaths outside it");
        const mine = mapCard(MA, Lm, () => "Seven", 777, "all", (k) => "#/m?dm=" + k);
        expect(/class="dd d1 alone me"/.test(mine) && /class="kl"/.test(mine) && /<text class="dt"[^>]*>11:40/.test(mine) && /Seven: 11:40/.test(mine) && /Hero 7 \(Seven\) died at 11:40 to Hero 1, alone/.test(mine), "map: the picked player's death, time, killer line or title is missing");
        const tug = (label) => (all.match(new RegExp(`${label}</span><span class="dm-arm a0"><i[^>]*></i><b>(\\d+)</b></span><span class="dm-arm a1"><i[^>]*></i><b>(\\d+)</b>`)) || []).slice(1).join();
        expect(tug("On the enemy's half") === "0,1", `map: enemy-half counts are wrong ${tug("On the enemy's half")}`);
        // deaths while the enemy took one of the team's objectives, counted per team (deathMapOf's fell)
        const fellN = (t) => M.deaths.filter((d) => d.team === t && d.fell).length;
        expect(M.deaths.every((d) => typeof d.fell === "boolean") && tug("As an objective fell") === `${fellN(0)},${fellN(1)}`, `map: objective-fell counts are wrong ${tug("As an objective fell")}`);
        expect(analyseMatch(made).map === null && mapCard(analyseMatch(made), Lm, () => "", null, null, () => "") === "", "map: drawn without positions");
        // a pick on the enemy's half is marked only while the team was clearly behind in souls
        const pick7 = (G) => G.players.find((x) => x.slot === 7).picks;
        const gapAt = (G, t) => { const r = G.lead.filter((x) => x[0] <= t).pop(); return r[1]; };
        // team 1's souls moved by `by` a player from 9:00 on, so the gap at 11:40 (Archmother's lead) is set by the test
        const shifted = (by) => ({...mapG, players: mapG.players.map((p) => p.team ? {...p, stats: p.stats.map((s) => ({...s, net_worth: s.net_worth + (s.time_stamp_s >= 540 ? by : 0)}))} : p)});
        const base = gapAt(MA, 700);
        const behind = analyseMatch(shifted(Math.round((base - 12000) / 6)));
        expect(pick7(behind)?.deep === 1 && pick7(behind).deaths[0].deep >= 11000 && pick7(behind).deaths[0].behind >= 11000 && pick7(behind).deaths[0].theirHalf === true,
            `analysis: a pick on the enemy's half while behind is not marked ${JSON.stringify(pick7(behind) && {deep: pick7(behind).deep, gap: gapAt(behind, 700)})}`);
        expect(!/on their half|Picked off/.test(mistakesCard(behind, {H: () => ({name: "x", icon: ""}), itemIcon: () => ""}, () => "")), "analysis: a pick on the enemy's half while behind still shows as a mistake");
        const ahead = analyseMatch(shifted(Math.round((base + 12000) / 6)));
        expect(pick7(ahead)?.deep === 0 && !pick7(ahead).deaths[0].deep, "analysis: a pick on the enemy's half while ahead is marked as behind");
        // 3,000 behind is under the 4,000 line
        const little = analyseMatch(shifted(Math.round((base - 3000) / 6)));
        expect(pick7(little)?.deep === 0, `analysis: a small souls gap marks a pick as behind ${gapAt(little, 700)}`);
        // behind, but at its own base: not marked
        const homeG = shifted(Math.round((base - 12000) / 6));
        homeG.players = homeG.players.map((p) => p.player_slot === 7 ? {...p, death_details: [{...p.death_details[0], death_pos: {x: 7000, y: 0, z: 0}}]} : p);
        expect(pick7(analyseMatch(homeG))?.deep === 0, "analysis: a pick on the team's own half is marked as on the enemy's");

    }
    expect(pick(analyseMatch(placed({7: 5000, 8: 5000})))?.near === 1, "analysis: a living teammate next to the pick is not seen");
    expect(pick(A) && pick(A).far === 0 && pick(A).near === 0 && !A.paths, "analysis: a match without positions claims where heroes were");
    // away from a lost fight: Archmother loses 4 for 1 at 15:50-16:02 while slot 12 stands 6,000 units
    // (152 m) from it; Hidden King had 6 there, Archmother 5. Still found (for the study and the count of
    // heroes away in "What decided it"), no longer marked as a mistake (retired Dec 22: it counted the
    // team's lost fights, not where the hero stood)
    const pathOf = (G, slot, fn) => ({...G, match_paths: {...G.match_paths, paths: G.match_paths.paths.map((x) => x.player_slot === slot ? {...x, ...fn(x)} : x)}});
    const awayM = (G, slot = 12) => G.players.find((x) => x.slot === slot).awayFrom;
    const aw = analyseMatch(placed({12: 6000}));
    const aw12 = awayM(aw);
    expect(aw12 && aw12.n === 1 && aw12.list[0].own === 5 && aw12.list[0].foe === 6 && Math.round(aw12.list[0].far) === 152 && aw12.list[0].defending === true && typeof aw12.list[0].behind === "number" && aw.away === 1,
        `analysis: a hero away from a lost fight is not found ${JSON.stringify(aw12)}`);
    // players with nothing to show sit on one line per team (portraits), not a row each
    const awCard = mistakesCard(aw, {H: () => ({name: "x", icon: ""}), itemIcon: () => ""}, () => "");
    const cleanN = (t) => aw.players.filter((x) => x.team === t && !x.mistakes.length && x.gone == null).length;
    expect((awCard.match(/class="mcl-chip/g) || []).length === cleanN(0) + cleanN(1) && !/No costly mistake found/.test(awCard) && (awCard.match(/<details class="mist/g) || []).length === 12 - cleanN(0) - cleanN(1),
        "analysis: clean players are not gathered on one line under their team");
    expect(aw.players.every((x) => !x.mistakes.some((m) => m.key === "away")) && !/Away from|Late to a fight|m or more away/.test(mistakesCard(aw, {H: () => ({name: "x", icon: ""}), itemIcon: () => ""}, () => "")), "analysis: being away from a lost fight is still marked as a mistake");
    // Archmother's Walker fell at 16:40, 38 s after the fight: the fight came to the team (defending); without it, out on the map
    expect(awayM(analyseMatch({...placed({12: 6000}), objectives: []}))?.list[0].defending === false, "analysis: a fight out on the map is marked as defending");
    expect(!analyseMatch(placed({})).players.some((x) => awayM(analyseMatch(placed({})), x.slot)) && !A.away, "analysis: heroes next to the fight, or a match without positions, count as away");
    expect(!awayM(analyseMatch({...placed({12: 6000}), objectives: [...made.objectives, {team: 0, team_objective_id: 1, destroyed_time_s: 990}]})), "analysis: a hero who was away while the team took a Guardian is flagged");
    // the trade question (study only): Archmother's Walker falls at 16:40 and her team takes the other side's
    // Guardian at 17:00; one of her heroes stands at that Guardian, the rest at the Walker
    {

        const {MAP: M} = await import(pathToFileURL(path.join(site, "deadlock/mapdata.js")));
        const spot = (team, id) => {

            const o = M.objectives.find((x) => x.team === team && x.id === id);
            return {x: o.x * M.frame.size + M.frame.ox, y: -((o.y / M.aspect) * M.frame.sizeY + M.frame.oy)};

        };
        const walker = spot(1, 5), guardian = spot(0, 1);
        const mine = made.players.filter((p) => p.team).map((p) => p.player_slot), trader = mine[0];
        const G = analyseMatch({...made, objectives: [...made.objectives, {team: 0, team_objective_id: 1, destroyed_time_s: 1020}],
            match_paths: {interval_s: 1, x_resolution: 1, y_resolution: 1, paths: made.players.map((p) => {

                const q = p.player_slot === trader ? guardian : p.team ? walker : {x: 0, y: 0};
                return {player_slot: p.player_slot, x_min: q.x, x_max: q.x, y_min: q.y, y_max: q.y, x_pos: Array(1800).fill(0), y_pos: Array(1800).fill(0)};

            })}});
        const fall = (slot) => G.players.find((x) => x.slot === slot).falls?.list.find((e) => e.t === 1000);
        const t = fall(trader), d = fall(mine[1]);
        expect(t?.away && t.atTrade && t.teamTraded && d && !d.away && !d.atTrade && d.teamTraded && d.far < 5,
            `analysis: a structure fall is not read as away, at a trade or defended ${JSON.stringify({t, d})}`);

    }
    const busy = (kind) => analyseMatch(pathOf(placed({12: 6000}), 12, (x) => ({combat_type: x.x_pos.map((_, i) => kind(i))})));
    expect(!awayM(busy((i) => (i >= 935 && i <= 962 ? 1 : 0))), "analysis: a hero fighting heroes elsewhere counts as away");
    const wave = awayM(busy(() => 2)), camps = awayM(busy(() => 3));
    expect(wave?.list[0].doing === "npc" && camps?.list[0].doing === "neutral", "analysis: what an away hero was doing is misread");
    // a hero who landed one of the fight's kills from afar took part in it
    const sniped = placed({12: 6000});
    sniped.players = sniped.players.map((p) => p.player_slot === 2 ? {...p, death_details: p.death_details.map((d) => ({...d, killer_player_slot: 12}))} : p);
    expect(!awayM(analyseMatch(sniped)), "analysis: a hero who landed a kill in the fight counts as away");
    // walking in from 152 m to 76 m during the fight: late, not away
    const late = awayM(analyseMatch(pathOf(placed({12: 6000}), 12, (x) => ({x_pos: x.x_pos.map((v, i) => (i <= 950 ? v : i >= 962 ? 13000 : 16000 - (i - 950) * 250))}))));
    expect(late?.list[0].came === true && Math.round(late.list[0].far) === 76, `analysis: a hero on the way to a fight is not late ${JSON.stringify(late)}`);
    // back from a death 10 s before the fight: not away
    const respawned = placed({12: 6000});
    respawned.players = respawned.players.map((p) => p.player_slot === 12 ? {...p, death_details: [{game_time_s: 900, death_duration_s: 40}, ...p.death_details]} : p);
    expect(!awayM(analyseMatch(respawned)), "analysis: a hero who just respawned counts as away");
    // late to a fight the team opened (study only): slot 12, 152 m off at 15:50, is late only when its side
    // landed that fight's first kill; at 25 m (in the fight) or 203 m (too far to have been there) never
    {

        const f = aw.fights.find((x) => x.start === 950);
        const opened = 1 - f.list[0].team;
        const lt = aw.players.find((P) => P.slot === 12);
        const l950 = lt.late?.list.find((x) => x.t === 950);
        expect(opened === lt.team ? l950 && Math.round(l950.start) === 152 && l950.came === false : !l950, `analysis: late to a fight the team opened is misread ${JSON.stringify(l950)} opened by ${opened}`);
        // the side that opened it: one of its heroes with no part in the deaths, moved 152 m off the first death
        const idle = aw.players.find((P) => P.team === opened && !f.list.some((d) => d.slot === P.slot || d.killer === P.slot) && !P.gone);
        const spot = f.spots[0].at.x; // the first death (placed() offsets are map units)
        const lt2 = idle && analyseMatch(placed({12: 6000, [idle.slot]: spot + 6000})).players.find((P) => P.slot === idle.slot).late?.list.find((x) => x.t === 950);
        expect(idle && lt2 && Math.round(lt2.start) === 152 && lt2.came === false && lt2.won === (f.winner === opened), `analysis: a hero 152 m off a fight their side opened is not late to it ${idle?.slot} ${JSON.stringify(lt2)}`);
        expect(!analyseMatch(placed({12: 1000})).players.find((P) => P.slot === 12).late?.list.some((x) => x.t === 950) &&
            !analyseMatch(placed({12: 8000})).players.find((P) => P.slot === 12).late?.list.some((x) => x.t === 950), "analysis: a hero in the fight, or too far off, counts as late to it");

    }
    // heroes in each fight: Hidden King had 6 at the 15:50 fight, Archmother 5 (slot 12 away)
    const f950 = aw.fights.find((f) => f.start === 950);
    expect(f950?.size?.join() === "6,5" && analyseMatch(placed({})).fights.find((f) => f.start === 950).size.join() === "6,6" && !A.fights.some((f) => f.size), `analysis: heroes in a fight are miscounted ${f950?.size}`);
    expect(/won a 4-for-1 fight at 15:50, 6 heroes against 5/.test(decidedCard(aw)) && !/heroes against/.test(decidedCard(A)), "analysis: the turning fight's numbers are not on the match page, or are made up without positions");
    // fights lost a hero short: at 25:00 both Archmother deaths happen where Hidden King stands while
    // the rest of Archmother is 203 m off: 2 against 6, and 15:50 was 5 against 6
    const shortG = placed({12: 6000});
    shortG.players = shortG.players.map((p) => p.player_slot >= 11 ? {...p, death_details: p.death_details.map((d) => d.game_time_s >= 1500 ? {...d, death_pos: {x: -8000, y: 0, z: 0}} : d)} : p);
    const sh = analyseMatch(shortG);
    expect(sh.short?.[1].lost === 2 && sh.short[1].short.map((f) => `${f.own}v${f.foe}/${f.away}`).join() === "5v6/1,2v6/4" && sh.short[0].short.length === 0, `analysis: fights lost a hero short are miscounted ${JSON.stringify(sh.short)}`);
    expect(/Archmother<\/span> lost both fights after the lanes with fewer heroes there than the enemy: 5 against 6 at 15:50 with 1 away and 2 against 6 at 25:00 with 4 away/.test(decidedCard(sh)), "analysis: fights lost a hero short are not on the match page");
    // each of those times opens the board with the short side's heroes that were there marked
    const shSlots = sh.short?.[1].short.map((f) => f.slots.length).join();
    const shCard = decidedCard(sh, (t, c, slots = []) => `#b?t=${t}&c=${c}&m=${slots.join(".")}`);
    const m2500 = shCard.match(/href="#b\?t=1495&c=fight&m=([\d.]*)">25:00</)?.[1].split(".").map(Number) || [];
    expect(shSlots === "5,2" && m2500.length === 2 && m2500.every((x) => sh.players.find((P) => P.slot === x)?.team === 1), `analysis: a fight lost short does not mark the short side's heroes on the board ${shSlots} ${m2500}`);
    expect(!/fewer heroes/.test(decidedCard(aw)) && !/fewer heroes/.test(decidedCard(analyseMatch(placed({})))) && A.short === null && analyseMatch(placed({})).short[1].short.length === 0, "analysis: one fight lost short, even fights, or no positions make the fewer-heroes note");
    // a death in a lost fight is sorted (for the study) only when the side fought it with fewer heroes;
    // without positions every lost fight is. It is no longer marked as a mistake (retired Dec 22: on two sets
    // of 120 real ranked matches its signal was all fights lost at the team's own structures while behind)
    const lf = (X) => X.players.find((x) => x.slot === 11).fightsLost;
    expect(lf(sh)?.deaths.at(-1).own === 2 && lf(sh).deaths.at(-1).foe === 6 && !lf(analyseMatch(placed({}))) && lf(A),
        `analysis: a lost fight with even numbers is sorted as fought short, or one fought short isn't ${JSON.stringify(lf(sh)?.deaths)}`);
    expect(lf(sh).deaths.every((d) => typeof d.defending === "boolean" && (d.depth == null || isFinite(d.depth))) && [sh, A].every((X) => X.players.every((x) => !x.mistakes.some((m) => m.key === "lost-fights"))),
        "analysis: a lost fight is still marked as a mistake, or its deaths lack where they came");
    expect(!/lost fight/.test(mistakesCard(sh, {H: () => ({name: "x", icon: ""}), itemIcon: () => ""}, () => "")), "analysis: a lost fight is still on the Mistakes tab");
    const tradedShort = analyseMatch({...shortG, objectives: [...made.objectives, {team: 0, team_objective_id: 1, destroyed_time_s: 1520}]});
    expect(tradedShort.short[1].short.length === 1, "analysis: a fight traded for a Guardian counts as taken short");
    // a player who left (abandon_match_time_s, set ~300 s after they dropped): slot 12 gone from 15:00, so
    // Archmother's later fights were lost a hero short for that reason, not grouping; slot 12 isn't away
    // or judged on farm; the free Mid Boss at 23:20 was 6 up against 5, not let go
    const leftG = {...shortG, players: shortG.players.map((p) => (p.player_slot === 12 ? {...p, abandon_match_time_s: 1200} : p))};
    const lg = analyseMatch(leftG);
    const lgP = lg.players.find((x) => x.slot === 12);
    expect(lg.left.length === 1 && lg.left[0].t === 900 && lg.left[0].team === 1 && lgP.gone === 900, `analysis: a player who left is not found, or at the wrong time ${JSON.stringify(lg.left)}`);
    expect(lg.short[1].short.length === 0 && !lgP.awayFrom && !lgP.mistakes.some((m) => ["farm", "items"].includes(m.key)) && lg.freeBoss.length === 0, `analysis: a player who left is read as away, short of farm, or the Mid Boss as let go ${JSON.stringify({short: lg.short, m: lgP.mistakes.map((m) => m.key), fb: lg.freeBoss})}`);
    expect(/Archmother<\/span> played a hero short from 15:00, after one of its players left the match/.test(decidedCard(lg)) && !/fewer heroes/.test(decidedCard(lg)), "analysis: a player who left is not on the match page");
    expect(/Left the match at 15:00/.test(mistakesCard({...lg, players: lg.players.map((x) => (x.slot === 12 ? {...x, mistakes: [], total: 0} : x))}, {H: () => ({name: "x", icon: ""}), itemIcon: () => ""}, () => "")), "analysis: the row of a player who left doesn't say so");
    // the path stops when they disconnect: its end, when before the abandon time, is when they left
    const cut = {...leftG, match_paths: {...leftG.match_paths, paths: leftG.match_paths.paths.map((x) => (x.player_slot === 12 ? {...x, x_pos: x.x_pos.slice(0, 1000), y_pos: x.y_pos.slice(0, 1000)} : x))}};
    expect(analyseMatch(cut).left[0].t === 999, `analysis: a leaver's path end is not used ${JSON.stringify(analyseMatch(cut).left)}`);
    // a Mid Boss killed by one team and claimed by the other
    const stole = analyseMatch({...made, mid_boss: [{team_killed: 1, team_claimed: 0, destroyed_time_s: 1400}]});
    expect(stole.stolen.length === 1 && stole.stolen[0].by === 0 && analyseMatch(made).stolen.length === 0, "analysis: a stolen Mid Boss is not found");
    expect(stole.freeBoss.length === 0 && !/let <span/.test(decidedCard(stole)), "analysis: a Mid Boss the enemy killed and lost is called let go");
    expect(/Archmother<\/span> killed the Mid Boss at 23:20 and <span class="t0">Hidden King<\/span> took the Rejuvenator/.test(decidedCard(stole)), "analysis: the stolen Mid Boss is not on the match page");
    const fought = analyseMatch({...made, mid_boss: [{team_claimed: 0, destroyed_time_s: 1490}]});
    expect(!fought.freeBoss.length, "analysis: a Mid Boss with a fight around it counts as let go");
    const traded = analyseMatch({...made, mid_boss: [{team_claimed: 0, destroyed_time_s: 1400}], objectives: [...made.objectives, {team: 0, team_objective_id: 6, destroyed_time_s: 1430}]});
    expect(!traded.freeBoss.length, "analysis: a Mid Boss traded for a Walker counts as let go");
    // a Rejuvenator (23:20, Hidden King, ahead) with no structure taken while it lasted (3 min + walk)
    expect(A.rejuv.length === 1 && A.rejuv[0].by === 0 && A.rejuv[0].deaths.join() === "0,2" && A.rejuv[0].sure === "likely" && !A.rejuv[0].against.length, `analysis: an unused Rejuvenator is not found ${JSON.stringify(A.rejuv)}`);
    expect(/Hidden King<\/span> took the Rejuvenator at 23:20 and no structure fell to them in the 3 minutes it lasted, while none of them died and <span class="t1">Archmother<\/span> died 2 times\./.test(decidedCard(A)), "analysis: the unused Rejuvenator is not on the match page");
    expect(traded.rejuv.length === 1 && traded.rejuv[0].against.join() === "Walker" && /Archmother<\/span> died 2 times and took the Walker\./.test(decidedCard(traded)), "analysis: a structure lost while holding the Rejuvenator is not named");
    expect(/in the 3 minutes it lasted, while nobody died\./.test(decidedCard({...A, rejuv: [{...A.rejuv[0], deaths: [0, 0]}]})), "analysis: a quiet Rejuvenator window reads wrongly");
    const pushed = (t) => analyseMatch({...made, objectives: [...made.objectives, {team: 1, team_objective_id: 6, destroyed_time_s: t}]});
    expect(!pushed(1600).rejuv.length && pushed(1640).rejuv.length === 1, "analysis: a Walker taken under the Rejuvenator still counts it unused, or one taken long after counts as used");
    expect(!analyseMatch({...made, duration_s: 1550}).rejuv.length, "analysis: a Rejuvenator in the game's last minutes is judged");
    expect(analyseMatch({...made, mid_boss: [{team_claimed: 1, destroyed_time_s: 1400}]}).rejuv[0]?.sure === "maybe", "analysis: an unused Rejuvenator of the team behind is more than Possible");
    const rough = analyseMatch({...made, players: made.players.map((p) => ({...p, death_details: []}))});
    expect(!rough.freeBoss.length && rough.objectives.every((o) => !o.alive), "analysis: heroes up are guessed without death times");
    const twice = analyseMatch({...made, players: made.players.map((p) => p.player_slot === 7 ? {...p, death_details: [{game_time_s: 700, death_duration_s: 20, killer_player_slot: 3}, {game_time_s: 1300, death_duration_s: 30, killer_player_slot: 3}]} : p)});
    expect(twice.players.find((x) => x.slot === 7).picks?.hunter?.hero_id === 3, "analysis: the hero who keeps picking a player off is not found");
    // dying while a Walker or a Guardian fell is not a mistake of its own (two sets of 120 real ranked
    // matches: no signal beyond the death count); the made match's Walker at 16:40 then counts the death
    // as the lost fight it was. The same fall as a Shrine (the base) still counts.
    expect(!has(8, "dead-objective") && !has(11, "dead-objective") && P(11).fightsLost && P(8).mistakes.length === P(8).mistakes.filter((m) => m.key !== "dead-objective").length,
        "analysis: dying while a Walker fell still counts as a mistake");
    const madeB = {...made, objectives: [{team: 1, team_objective_id: 10, destroyed_time_s: 1000}]};
    const AB = analyseMatch(madeB);
    const PB = (slot) => AB.players.find((x) => x.slot === slot);
    const hasB = (slot, key) => PB(slot).mistakes.some((m) => m.key === key);
    expect(hasB(8, "dead-objective") && /Shrine/.test(PB(8).mistakes.find((m) => m.key === "dead-objective").title), "analysis: dying before a Shrine fell is not found");
    expect(PB(11).fightsLost && hasB(11, "dead-objective"), "analysis: a death in a lost fight is not found");
    expect(PB(8).mistakes.find((m) => m.key === "dead-objective").deaths[0].fellAll.length === 1, "analysis: the fall is not kept for the study");
    // a fall counts against a death only when it left the team exactly one hero short (36 real
    // matches: counting every fall flagged 100% of losers and 69% of winners). The Shrine at 16:40, 5 up
    // against 6; one more death on either side changes it.
    const extra = (j, t) => analyseMatch({...madeB, players: madeB.players.map((p, k) => (k === j ? {...p, death_details: [...p.death_details, {game_time_s: t, death_duration_s: 40, killer_player_slot: 1}]} : p))});
    const deadObj = (X, slot) => X.players.find((x) => x.slot === slot).mistakes.some((m) => m.key === "dead-objective");
    expect(AB.objectives[0].alive.join() === "6,5" && deadObj(AB, 8), `analysis: the made Shrine fall is not 6 against 5 ${JSON.stringify(AB.objectives[0].alive)}`);
    expect(!deadObj(extra(11, 990), 8), "analysis: a fall two heroes short is counted against one death (one more hero would not have held it)");
    expect(!deadObj(extra(2, 990), 8), "analysis: a fall with as many heroes up on both sides is counted against a death");
    expect(!deadObj(analyseMatch({...madeB, objectives: [...madeB.objectives, {team: 0, team_objective_id: 1, destroyed_time_s: 1005}]}), 8), "analysis: a structure trade is counted as dying while an objective fell");
    // the title counts objectives, not deaths: the real sample had "Dead while 5 objectives fell" for
    // 5 deaths that saw 9 objectives fall, and "Dead when the Walker fell" for one death and two Walkers
    const d8 = PB(8).mistakes.find((m) => m.key === "dead-objective").deaths[0];
    const titleOf = (extra, deaths) => analyseMatch({...madeB, objectives: [...madeB.objectives, ...extra], players: madeB.players.map((p) => p.player_slot === 8 && deaths ? {...p, death_details: deaths} : p)})
        .players.find((x) => x.slot === 8).mistakes.find((m) => m.key === "dead-objective")?.title;
    const foe = d8.fell[0].by === 0 ? 0 : 1;
    expect(titleOf([{team: 1 - foe, team_objective_id: 12, destroyed_time_s: d8.t + 2}]) === "Dead while 2 objectives fell", `analysis: one death and two objectives titled ${titleOf([{team: 1 - foe, team_objective_id: 12, destroyed_time_s: d8.t + 2}])}`);
    expect(titleOf([{team: 1 - foe, team_objective_id: 6, destroyed_time_s: d8.t + 2}]) === "Dead when the Shrine fell", "analysis: a Walker falling with the Shrine is counted in the title");
    const both = titleOf([], [{game_time_s: d8.t - 2, death_duration_s: d8.dur + 5, killer_player_slot: 2}, {game_time_s: d8.t, death_duration_s: d8.dur, killer_player_slot: 2}]);
    expect(/^Dead when the \w+ fell \(2 deaths\)$/.test(both), `analysis: two deaths and one objective titled ${both}`);
    const many = titleOf([{team: 1 - foe, team_objective_id: 12, destroyed_time_s: d8.t + 2}], [{game_time_s: d8.t - 2, death_duration_s: d8.dur + 5, killer_player_slot: 2}, {game_time_s: d8.t, death_duration_s: d8.dur, killer_player_slot: 2}]);
    expect(many === "2 deaths while 2 objectives fell", `analysis: two deaths and two objectives titled ${many}`);
    expect(!P(2).fightsLost && !P(2).picks, "analysis: a death in a won fight counts as a mistake");
    expect(!analyseMatch({...made, players: made.players.map((p) => p.player_slot === 7 ? {...p, death_details: [{game_time_s: 300, death_duration_s: 15}]} : p)}).players.find((x) => x.slot === 7).picks, "analysis: a lane death is counted twice, as a pick and in the lane");
    expect(has(1, "lane") && Math.abs(P(1).mistakes.find((m) => m.key === "lane").cost - 3 * 540) < 1, "analysis: the lost lane is missing or costed wrong");
    // the same lane lost with a death in it is not marked: the death says it already (study, Dec 22)
    expect(!analyseMatch({...made, players: made.players.map((p) => p.player_slot === 1 ? {...p, death_details: [{game_time_s: 300, death_duration_s: 15}, ...p.death_details]} : p)}).players.find((x) => x.slot === 1).mistakes.some((m) => m.key === "lane"),
        "analysis: a lane lost with a lane death is still marked");
    // the same 1,620 souls behind, but under 15% of the lane opponent's souls (everyone 10k richer)
    const richer = {...made, players: made.players.map((p) => ({...p, net_worth: p.net_worth + 10000, stats: p.stats.map((s) => ({...s, net_worth: s.net_worth + 10000}))}))};
    expect(!analyseMatch(richer).players.find((x) => x.slot === 1).mistakes.some((m) => m.key === "lane"), "analysis: a lane 1.6k behind at 15k a side (11%) counts as lost");
    expect(A.players.every((x) => x.mistakes.every((m) => m.cost == null || (isFinite(m.cost) && m.cost >= 0))), "analysis: a mistake has a negative or broken cost");
    // farm: typical players far richer than this whole lobby must not flag everyone; one player
    // well below their team, with no jungle after the lane, is flagged and pointed at the jungle
    const rich = Object.fromEntries(Array.from({length: 12}, (_, j) => [j + 1, {net_worth_per_min: {percentile50: 900}}]));
    expect(!analyseMatch(made, {dists: rich}).players.some((x) => x.mistakes.some((m) => m.key === "farm")), "analysis: farm is judged against typical players alone, not the team");
    const poor = {...made, players: made.players.map((p) => p.player_slot !== 12 ? p : {...p, net_worth: p.net_worth * 0.6,
        stats: p.stats.map((s) => ({...s, net_worth: s.net_worth * (s.time_stamp_s > 540 ? 0.6 : 1), gold_neutral_creep: Math.min(s.gold_neutral_creep, 540 * 3)}))})};
    const farm = analyseMatch(poor, {dists: rich}).players.find((x) => x.slot === 12).mistakes.find((m) => m.key === "farm");
    expect(farm && /jungle camps/.test(farm.better) && farm.cost > 0, "analysis: a player who stopped farming the jungle is not flagged");
    // farm: time dead the whole team shared doesn't excuse a farm gap. Every hero on team 1 is dead
    // 5 minutes; slot 12 ends at 85% of the team's souls: 2.7k short, while its own time dead is worth
    // about 3k (taking all of it off, as before, hid the gap)
    const allDead = {...made, players: made.players.map((p) => {

        if(p.team !== 1)
            return p;
        const f = p.player_slot === 12 ? 0.85 : 1;
        return {...p, net_worth: p.net_worth * f, stats: p.stats.map((s) => ({...s, net_worth: s.net_worth * (s.time_stamp_s > 540 ? f : 1)})),
            death_details: [1100, 1250, 1400, 1550, 1700].map((t) => ({game_time_s: t + p.player_slot, death_duration_s: 60, killer_player_slot: 1}))};

    })};
    const shared = analyseMatch(allDead, {dists: rich}).players.find((x) => x.slot === 12).mistakes.find((m) => m.key === "farm");
    expect(shared && shared.cost > 2000 && shared.cost < 3000, `analysis: a farm gap hidden by time dead that teammates shared too ${shared && Math.round(shared.cost)}`);
    // time use from combat_type (one entry a second here): slot 2 hits troopers the whole game and is
    // dead 9:58 to 10:38 (40 s of the 1,201 samples from 10:00); names work like numbers; no
    // combat_type, or a path that stops early, gives nothing
    const {timeUseOf} = await import(pathToFileURL(path.join(site, "deadlock/analysis.js")));
    const {timeCard} = await import(pathToFileURL(path.join(site, "deadlock/matchreport.js")));
    const combat = (G, kind, len = 1801) => ({...G, match_paths: {...placed({}).match_paths, paths: placed({}).match_paths.paths.map((p) => ({...p, combat_type: Array.from({length: len}, (_, i) => kind(p.player_slot, i))}))}});
    const T1 = analyseMatch(combat(made, () => 2));
    const t1 = T1.players.find((x) => x.slot === 2).time;
    expect(T1.time && Math.abs(t1.dead - 40 / 1201) < 1e-9 && Math.abs(t1.npc - 1161 / 1201) < 1e-9 && t1.farmAlive === 1 && t1.out === 0, `analysis: time use from combat_type is wrong ${JSON.stringify(t1)}`);
    const named = analyseMatch(combat(made, (s, i) => ["k_eCombatType_Out", "k_eCombatType_Player", "k_eCombatType_EnemyNPC", "k_eCombatType_Neutral"][i % 4])).players.find((x) => x.slot === 3).time;
    expect(named && Math.abs(named.neutral - 0.25) < 0.01 && Math.abs(named.heroes - 0.25) < 0.01, "analysis: combat_type given as enum names is misread");
    expect(!analyseMatch(placed({})).time && analyseMatch(placed({})).players.every((x) => x.time === null) && timeCard(analyseMatch(placed({})), {}, () => "") === "", "analysis: time use claimed without combat_type");
    expect(analyseMatch(combat(made, () => 2, 1500)).players.every((x) => x.time === null), "analysis: a path that stops at 25:00 is read for a 30-minute game");
    expect(timeUseOf({interval_s: 1, paths: []}, [], 800) === null, "analysis: time use read for a game that ended at 13:20");
    // slot 12 farmed troopers and camps a fifth of its time alive, its teammates half: the gap is time
    const poorTimed = combat(poor, (s, i) => (s === 12 ? (i % 10 < 2 ? 3 : 0) : i % 2 ? 2 : 0));
    const ft = analyseMatch(poorTimed, {dists: rich}).players.find((x) => x.slot === 12).mistakes.find((m) => m.key === "farm");
    expect(ft && /much less of your time alive/.test(ft.better) && Math.abs(ft.farmTime - 0.2) < 0.01 && Math.abs(ft.farmTimeMed - 0.5) < 0.01, `analysis: farm time short is not named as the cause ${JSON.stringify(ft && {b: ft.better, t: ft.farmTime, m: ft.farmTimeMed})}`);
    const LT = {H: () => ({name: "X", icon: ""}), itemIcon: () => ""};
    expect(/From 10:00: farming 20% of your time alive \(teammates' median 50%\), out of combat 80%/.test(mistakesCard(analyseMatch(poorTimed, {dists: rich}), LT, () => null)), "analysis: farm time is not in the facts");
    // same farm time as the team: the source that fell short (jungle) still leads the advice
    const sameTime = analyseMatch(combat(poor, (s, i) => (i % 2 ? 2 : 0)), {dists: rich}).players.find((x) => x.slot === 12).mistakes.find((m) => m.key === "farm");
    expect(sameTime && /jungle camps/.test(sameTime.better), "analysis: equal farm time hides where the farm fell short");
    const tc = timeCard(analyseMatch(poorTimed, {dists: rich}), LT, () => null);
    expect((tc.match(/class="tu-row"/g) || []).length === 12 && (tc.match(/tu-mid" style/g) || []).length === 12 && /Lobby median farming 4[89]%/.test(tc) && /Time from 10:00/.test(tc), "analysis: the time card is not drawn");
    // from 20:00, the time alive only: slot 2 hits troopers all of it; the card switches by its stretch tabs
    // and draws no dead part there; with no link it has no tabs
    const l2 = T1.players.find((x) => x.slot === 2).time.late;
    expect(l2 && l2.npc === 1 && l2.farm === 1 && l2.dead === 0 && l2.alive >= 600, `analysis: late time use is wrong ${JSON.stringify(l2)}`);
    const tl = timeCard(analyseMatch(poorTimed, {dists: rich}), LT, () => null, "late", (k) => `#t-${k}`);
    expect(/Time alive from 20:00/.test(tl) && /class="dl-tabs small tu-stretch"/.test(tl) && /href="#t-all"/.test(tl) && !/class="tu-dead"/.test(tl.split("tu-teams")[1]) && (tl.match(/class="tu-row"/g) || []).length === 12, "analysis: the time card's 20:00 stretch is wrong");
    expect(!/tu-stretch/.test(tc), "analysis: the time card has stretch tabs without a link");
    // unspent souls: slot 8 dies at 15:50 (before the Walker fell). A minute earlier (the 12:00
    // sample) it held more than an 800 item plus the next item it bought, after the souls dropped
    const s8 = made.players[7], nw720 = s8.stats.find((x) => x.time_stamp_s === 720).net_worth;
    const price = {1: 800};
    const cost = (id) => price[id] ?? null;
    const buys = (next) => ({...made, players: made.players.map((p) => p === s8 ? {...p, items: [{item_id: 1, game_time_s: 100}, {item_id: 2, game_time_s: 1100}, {item_id: 3, game_time_s: 940}].slice(0, next)} : p)});
    price[2] = Math.floor(nw720 - 800 - 200) - 10;
    const un = (m) => m.players.find((x) => x.slot === 8).mistakes.find((k) => k.key === "unspent");
    // (the rule judges deaths from 20:00 only; these checks move that start to 0 to test its working)
    expect(!un(analyseMatch(buys(2), {itemCost: cost})), "analysis: unspent souls are judged at a death before 20:00");
    const u1 = un(analyseMatch(buys(2), {itemCost: cost, unspentFrom: 0}));
    expect(u1 && u1.list.length === 1 && u1.list[0].item === 2 && Math.abs(u1.list[0].souls - (nw720 - 1000)) < 1 && u1.cost == null, `analysis: dying with the next item's souls unspent is not found ${JSON.stringify(u1)}`);
    price[2] = Math.floor(nw720 - 800 - 200) + 10;
    expect(!un(analyseMatch(buys(2), {itemCost: cost, unspentFrom: 0})), "analysis: souls short of the next item count as unspent");
    // an item bought after the sample but before the death was spent, not unspent
    price[2] = Math.floor(nw720 - 800 - 200) - 10; price[3] = 1600;
    expect(!un(analyseMatch(buys(3), {itemCost: cost, unspentFrom: 0})), "analysis: an item bought just before the death is not subtracted");
    // no item bought after the death: nothing to point at
    expect(!un(analyseMatch(buys(1), {itemCost: cost, unspentFrom: 0})), "analysis: unspent souls flagged with no later purchase");
    // a death in a won fight never counts, souls or not
    expect(!analyseMatch({...made, players: made.players.map((p) => p.player_slot === 2 ? {...p, items: [{item_id: 2, game_time_s: 1700}]} : p)}, {itemCost: () => 1600, unspentFrom: 0}).players.find((x) => x.slot === 2).mistakes.some((m) => m.key === "unspent"), "analysis: a death in a won fight counts as unspent");
    expect(/15:50: [\d.,k]+ unspent/.test(mistakesCard(analyseMatch(buys(2), {itemCost: cost, unspentFrom: 0}), {H: () => ({name: "x", icon: ""}), itemIcon: () => ""}, () => "")), "analysis: unspent souls are not on the match page");
    // what killed them (Valve's damage matrix, lethal damage), and no resist mistake: slot 3 dies at
    // 11:40, 16:40, 21:40 and 26:40 to slot 8, mostly to guns
    {

        const T = Array.from({length: 10}, (_, k) => (k + 1) * 180);
        const DT = [700, 1000, 1300, 1600];
        const cum = (amount, from = 0) => T.map((t) => DT.filter((d) => d <= t && d >= from).length * amount);
        // a series kept right-aligned: only its last `len` samples
        const tail = (arr, len) => arr.slice(arr.length - len);
        const dmOf = ({gun = 1500, ability = 300, groups = true, exact = true, units = 200, mate = 0, shortBy = 0} = {}) => ({
            sample_time_s: T,
            source_details: {stat_type: [4, 4, 4, 4, 4, 0, "k_eType_LethalDamage"], source_name: ["Bullet", "Ability", "citadel_weapon_hero", "ability_fireball", "Bullet", "Ability", "Melee"]},
            damage_dealers: [
                {dealer_player_slot: 8, damage_sources: [
                    ...(groups ? [{source_details_index: 0, damage_to_players: [{target_player_slot: 3, damage: tail(cum(gun), 10 - shortBy)}]},
                        {source_details_index: 1, damage_to_players: [{target_player_slot: 3, damage: cum(ability)}]}] : []),
                    ...(exact ? [{source_details_index: 2, damage_to_players: [{target_player_slot: 3, damage: cum(gun)}]},
                        {source_details_index: 3, damage_to_players: [{target_player_slot: 3, damage: cum(ability)}]}] : []),
                    // plain damage is not lethal damage
                    {source_details_index: 5, damage_to_players: [{target_player_slot: 3, damage: cum(50000)}]},
                ]},
                // slot 0 (no dealer slot written): troopers and structures
                {damage_sources: [{source_details_index: 4, damage_to_players: [{target_player_slot: 3, damage: cum(units)}]}]},
                // a teammate's damage (self-inflicted or friendly) never counts
                ...(mate ? [{dealer_player_slot: 2, damage_sources: [{source_details_index: 6, damage_to_players: [{target_player_slot: 3, damage: cum(mate)}]}]}] : []),
            ],
        });
        const dmMatch = (dm, items = []) => ({...made, damage_matrix: dm, players: made.players.map((p) => p.player_slot === 3
            ? {...p, items, death_details: DT.map((t) => ({game_time_s: t, death_duration_s: 20, killer_player_slot: 8}))} : p)});
        const RCOST = {50: 1600, 51: 3200, 52: 6400, 60: 1600, 61: 800};
        const ropts = {itemCost: (id) => RCOST[id] ?? null};
        const K = analyseMatch(dmMatch(dmOf()), ropts);
        const k3 = K.players.find((x) => x.slot === 3).killed;
        expect(K.killed && k3 && Math.abs(k3.shares.gun - 0.75) < 1e-9 && Math.abs(k3.shares.ability - 0.15) < 1e-9 && Math.abs(k3.shares.units - 0.1) < 1e-9,
            `killed by: groups and exact sources both read, or plain damage counted ${JSON.stringify(k3?.shares)}`);
        expect(k3.top?.hero_id === 8 && Math.abs(k3.top.share - 0.9) < 1e-9 && !k3.guess, "killed by: the top enemy hero or its share is wrong");
        expect(K.players.filter((x) => x.killed).length === 1 && !analyseMatch(made).killed, "killed by: shown for players with no lethal damage, or without a damage matrix");
        // four deaths mostly to guns with no resist item: retired, so no mistake (lift came from the deaths)
        expect(!K.players.find((x) => x.slot === 3).mistakes.some((m) => m.key === "resist" || m.key === "cc"), "resist: a retired resist mistake was made");
        // only exact sources: kinds from the class names, marked as a guess
        const ex = analyseMatch(dmMatch(dmOf({groups: false})), ropts).players.find((x) => x.slot === 3).killed;
        expect(ex.guess && Math.abs(ex.shares.gun - 0.75) < 1e-9, "killed by: exact sources not sorted by class name");
        // a series shorter than sample_time_s is right-aligned: 5 samples cover 18:00 to 30:00
        const sh = analyseMatch(dmMatch(dmOf({shortBy: 5})), ropts).players.find((x) => x.slot === 3).killed;
        expect(sh && Math.abs(sh.shares.gun - 0.75) < 1e-9, `killed by: a shorter series not right-aligned ${JSON.stringify(sh?.shares)}`);
        const mt = analyseMatch(dmMatch(dmOf({mate: 9000})), ropts).players.find((x) => x.slot === 3).killed;
        expect(Math.abs(mt.shares.gun - 0.75) < 1e-9 && mt.shares.melee === 0, "killed by: a teammate's damage counted");
        const {killedCard} = await import(pathToFileURL(path.join(site, "deadlock/matchreport.js")));
        const LK = {H: (id) => ({name: "Hero " + id, icon: ""}), itemIcon: (id) => `[item ${id}]`};
        const kc = killedCard(K, LK, () => null);
        expect(/What killed them/.test(kc) && /class="kb-gun" style="width:75.0%"/.test(kc) && /<b>90%<\/b>/.test(kc) && killedCard(analyseMatch(made), LK, () => null) === "", "killed by: the card is wrong or drawn without data");
        // crowd control (stat_type 6, milliseconds by effect): slot 3 is stunned and rooted by slot 8
        // around each death; slows and silences don't count as held; teammates and units never count
        const ccDm = ({stun = 9000, root = 3000, others = 0, mate = 0, unit = 0, typeName = false} = {}) => {

            const src = {stat_type: [typeName ? "k_eType_CrowdControl" : 6, 6, 6, 6, 4], source_name: ["Citadel_Graph_CrowdControl_Stun", "Citadel_Graph_CrowdControl_Root", "Citadel_Graph_CrowdControl_Slow", "Citadel_Graph_CrowdControl_Silence", "Bullet"]};
            const every = (amount) => T.map((t) => Math.round((t / 180) * amount));
            return {sample_time_s: T, source_details: src, damage_dealers: [
                {dealer_player_slot: 8, damage_sources: [
                    {source_details_index: 0, damage_to_players: [{target_player_slot: 3, damage: tail(cum(stun), 7)}, ...made.players.filter((x) => x.player_slot !== 3 && x.player_slot <= 6).map((x) => ({target_player_slot: x.player_slot, damage: every(others)}))]},
                    {source_details_index: 1, damage_to_players: [{target_player_slot: 3, damage: cum(root)}]},
                    {source_details_index: 2, damage_to_players: [{target_player_slot: 3, damage: cum(50000)}]},
                    {source_details_index: 3, damage_to_players: [{target_player_slot: 3, damage: cum(50000)}]},
                    {source_details_index: 4, damage_to_players: [{target_player_slot: 3, damage: cum(1500)}]},
                ]},
                {dealer_player_slot: 2, damage_sources: [{source_details_index: 0, damage_to_players: [{target_player_slot: 3, damage: cum(mate)}]}]},
                // the other team's heroes, held by slot 1
                {dealer_player_slot: 1, damage_sources: [{source_details_index: 0, damage_to_players: made.players.filter((x) => x.player_slot > 6).map((x) => ({target_player_slot: x.player_slot, damage: every(others)}))}]},
                {damage_sources: [{source_details_index: 0, damage_to_players: [{target_player_slot: 3, damage: cum(unit)}]}]},
            ]};

        };
        const copts = {itemCost: (id) => ({70: 1600, 71: 3200, 72: 6400})[id] ?? null};
        const C0 = analyseMatch(dmMatch(ccDm()), copts);
        const h3 = C0.players.find((x) => x.slot === 3).held;
        expect(C0.held && Math.abs(h3.held - 48) < 1e-9 && h3.kinds.slow === 200 && h3.kinds.silence === 200 && h3.top?.hero_id === 8 && h3.top.share === 1,
            `held: stuns and roots misread, slows or silences counted, or the top hero wrong ${JSON.stringify(h3)}`);
        const H2 = analyseMatch(dmMatch(ccDm({mate: 9000, unit: 9000})), copts).players.find((x) => x.slot === 3).held;
        expect(Math.abs(H2.held - 48) < 1e-9 && !analyseMatch(made).held && !C0.players.find((x) => x.slot === 4).held.held, "held: a teammate's or a unit's crowd control counted, or shown without data");
        expect(Math.abs(analyseMatch(dmMatch(ccDm({typeName: true})), copts).players.find((x) => x.slot === 3).held.held - 48) < 1e-9, "held: crowd control written as a type name not read");
        // held 48 s with no answer bought, far over the lobby: retired, so no mistake
        expect(!C0.players.find((x) => x.slot === 3).mistakes.some((m) => m.key === "cc"), "cc: a retired crowd control mistake was made");
        const kcC = killedCard(C0, LK, () => null);
        expect(/class="kb-row cc"/.test(kcC) && /title="stunned 36 s, rooted 12 s"><b>48 s<\/b><i class="kb-gauge"><i style="width:100.0%"><\/i><i class="kb-mid" style="left:0.0%"><\/i>/.test(kcC) && /<small><span class="kb-died">4 deaths<\/span><\/small>/.test(kcC) && /Lobby's median/.test(kcC) && /kb-cc none/.test(kcC) && !/kb-cc/.test(kc), "held: the card's column (seconds over a gauge with the lobby's median), the deaths count, or its absence without data is wrong");
        const {resistOf} = await import(pathToFileURL(path.join(site, "deadlock/core.js")));
        expect(resistOf({properties: {BulletResist: {value: "35"}, TechResist: {value: 10, usage_flags: "ConditionallyApplied"}}}).join() === "35,0" &&
            resistOf({properties: {X: {value: "-18", provided_property_type: "MODIFIER_VALUE_TECH_RESIST"}}}) === null &&
            resistOf({properties: {Y: {value: "12", provided_property_type: "MODIFIER_VALUE_TECH_RESIST"}, Z: {value: 9, provided_property_type: "MODIFIER_VALUE_BULLET_ARMOR_DAMAGE_RESIST_REDUCTION"}}}).join() === "0,12" &&
            resistOf({}) === null, "resistOf: an item's resist misread");

    }

    // late big items are no mistake on their own (the usual time mixes build orders; 120 real ranked
    // matches: winners marked as often as losers). Slot 3 has no other mistake in this match.
    const clean = A.players.find((x) => x.slot === 3);
    expect(clean && !clean.mistakes.length, "analysis: slot 3 is expected to play a clean game");
    const lateBuys = analyseMatch({...made, players: made.players.map((p) => p.player_slot === 3 ? {...p, items: [{item_id: 10, game_time_s: 1500}, {item_id: 11, game_time_s: 1600}]} : p)},
        {itemCost: (id) => (id >= 10 ? 3200 : 1600), itemTime: (h, id) => (id === 10 ? 1000 : id === 11 ? 1100 : null)}).players.find((x) => x.slot === 3).mistakes;
    expect(!lateBuys.length, `analysis: late big items alone still make a mistake (${lateBuys.map((m) => m.key)})`);
    // a lead not used: 4k+ and 5%+ of the trailing team's souls, held 5 minutes with no objective.
    // Team 0 leads by `gap` souls from `from` to `to` (seconds), nobody dies, nothing falls.
    const leadGame = (gap, from, to) => analyseMatch({duration_s: 2700, winning_team: 0, objectives: [], mid_boss: [],
        players: Array.from({length: 12}, (_, j) => ({player_slot: j + 1, team: j < 6 ? 0 : 1, hero_id: j + 1, death_details: [],
            stats: Array.from({length: 15}, (_, k) => {

                const t = (k + 1) * 180;
                return {time_stamp_s: t, net_worth: t * 14 + (j < 6 && t >= from && t <= to ? gap / 6 : 0)};

            })}))});
    // at 9:00-15:00 each team holds about 45k-76k: 5k is 6%+ of it
    expect(leadGame(5000, 540, 900).idle.length === 1, "analysis: an early 5k lead held 5 minutes is not noted");
    // at 30:00-36:00 each team holds about 150k-180k: 5k is under 5%, 10k is over
    expect(!leadGame(5000, 1800, 2160).idle.length, "analysis: a 5k lead late in the game counts as a lead not used");
    expect(leadGame(10000, 1800, 2160).idle.length === 1, "analysis: a 10k lead late in the game is not noted");
    // the same reading over a player's recent lobbies: slot 7's lone death comes back every game
    const {recurring} = await import(pathToFileURL(path.join(site, "deadlock/analysis.js")));
    const lob = made.players.map((p) => ({...p, account_id: 500 + p.player_slot, death_details: JSON.parse(JSON.stringify(p.death_details))}));
    const R = recurring([1, 2, 3, 4, 5].map((i) => ({match_id: i, team: "Team1", won: false, duration_s: 1800, start_time: 1000 + i, hero_id: 7, upgrades: []})),
        Object.fromEntries([1, 2, 3, 4, 5].map((i) => [i, lob])), 507);
    expect(R.games === 5 && !R.list.some((k) => k.key === "picked"), `analysis: repeating mistakes list a retired pick ${JSON.stringify(R.list.map((k) => [k.key, k.games]))}`);
    // slot 1's lost lane comes back every game
    const R1 = recurring([1, 2, 3, 4, 5].map((i) => ({match_id: i, team: "Team0", won: false, duration_s: 1800, start_time: 1000 + i, hero_id: 1, upgrades: []})),
        Object.fromEntries([1, 2, 3, 4, 5].map((i) => [i, lob])), 501);
    const lanes = R1.list.find((k) => k.key === "lane");
    expect(R1.games === 5 && lanes?.games === 5 && lanes.perGame === 1 && lanes.worst?.match_id, `analysis: repeating mistakes are miscounted ${JSON.stringify(R1.list.map((k) => [k.key, k.games]))}`);
    expect(respawnAt(1200) === 38 && respawnAt(4000) === 90 && objectiveName(5) === "Walker" && objectiveName("k_eCitadelTeamObjective_Tier1_Lane3") === "Guardian", "analysis: respawn table or objective names are wrong");

    expect((await page("#/players?q=76561199010232691")).out?.redirect === "#/player/1049966963", "players: a SteamID64 does not open the player");
    expect((await page("#/players?q=Test Hero 2")).out?.redirect === "#/hero/test-hero-2", "players: a hero name does not open the hero");
    expect(/href="#\/player\/1049966963"/.test((await page("#/players?q=Test Pro")).html), "players: search shows no result");
    // the player page: every tab scores games against typical players of the same hero
    const tabsWant = {
        overview: [[/class="pdial"><span class="ptag">Score<\/span><svg class="dial"/, "score dial"], [/class="ptrend"/, "score trend"], [/Hero form/, "hero form"], [/href="#\/match\/\d+\?p=1049966963"/, "match links"], [/Played with/, "mates"], [/class="places"/, "lobby places"]],
        heroes: [[/class="phcard"/, "hero rows"], [/vs your average/, "hero vs your average"], [/Hero pool/, "hero pool"]],
        performance: [[/(Top|Bottom) \d+%/, "percentiles"], [/Patch by patch/, "patch by patch"], [/When it works/, "game length"]],
        laning: [[/Lane score/, "lane score"], [/class="lanecard l1"/, "lanes"], [/lane opponents/, "lane opponents"]],
        analysis: [[/Your biggest lever/, "biggest lever"], [/Your nightmare/, "nightmare"], [/Thrown \/ turned/, "thrown and turned"], [/Mistakes that repeat/, "repeating mistakes"], [/class="w" href="#\/match\/\d+\?tab=mistakes&p=1049966963"/, "repeating mistakes linking their worst game's mistakes"], [/Core items sooner than \d+% of players with the same build/, "item timing against the same build"]],
        economy: [[/Where your souls come from/, "soul sources"], [/Lane troopers/, "lane troopers"], [/Souls by hero/, "souls by hero"]],
        builds: [[/class="dl-tbl pbuild-tbl"/, "build table"], [/Pro build ›/, "link to the pro build"], [/data-pop="builds"/, "item times explanation"], [/\d+% bought later/, "same-build buy shares"], [/Winning builds on /, "the winning builds of the player's main hero"]],
    };
    for(const [tab, checks] of Object.entries(tabsWant)) {

        const html = (await page(`#/player/1049966963${tab === "overview" ? "" : "?tab=" + tab}`)).html;
        for(const [re, what] of checks)
            expect(re.test(html), `player ${tab}: no ${what}`);
        expect(/<nav class="dl-tabs ptabs">[\s\S]*?<\/nav><div class="dl-folder">/.test(html), `player ${tab}: the tab's cards are not in the folder under the tab row`);

    }
    const one = (await page("#/player/1049966963?hero=1&result=win&range=20")).html;
    expect(/<header class="dl-playerhead" data-case="[^"]+">/.test(one), "player: no case name for the wall's Open cases");
    expect(/of \d+ games scored/.test(one) && !/No games match/.test(one) || /No games match/.test(one), "player: filters break the page");
    // the mode dropdown: the three modes split all games between them, and brawl games are scored
    // against street brawl players (that call sends no badge range, which the API refuses)
    const counts = {};
    for(const mode of ["all", "ranked", "standard", "streetbrawl"]) {

        const html = (await page(`#/player/1049966963${mode === "all" ? "" : "?mode=" + mode}`)).html;
        const m = html.match(/<b>(\d+)<\/b> of (\d+) games scored/);
        expect(m && Number(m[1]) > 0 && new RegExp(`mode=${mode}"[^>]* selected|value="[^"]*"[^>]* selected>All modes`).test(html), `player: mode ${mode} shows no scored games or is not selected`);
        counts[mode] = m ? Number(m[2]) : 0;

    }
    expect(counts.ranked && counts.standard && counts.streetbrawl && counts.ranked + counts.standard + counts.streetbrawl === counts.all, `player: modes do not add up (${JSON.stringify(counts)})`);
    expect(/Standard<\/option>/.test((await page("#/player/1049966963?mode=unranked")).html.match(/<option[^>]* selected>[^<]*<\/option>/)?.[0] || ""), "player: the old unranked link does not open standard");
    const {analyse, percentile} = await import(pathToFileURL(path.join(site, "deadlock/playerstats.js")));
    const dist = {percentile1: 1, percentile5: 5, percentile10: 10, percentile25: 25, percentile50: 50, percentile75: 75, percentile90: 90, percentile95: 95, percentile99: 99};
    expect(Math.abs(percentile(50, dist) - 50) < 0.01 && Math.abs(percentile(62.5, dist) - 62.5) < 0.01 && percentile(0, dist) === 0, "percentile is not read off the spread correctly");
    expect(analyse([], {dists: {}}).score === null, "an empty player has a score");

    // match scores: each player against typical players of the hero, placed by score; aim only
    // when every player's samples carry shots
    const {matchScores, rowOfMeta} = await import(pathToFileURL(path.join(site, "deadlock/playerstats.js")));
    const flat = (mid) => Object.fromEntries([1, 5, 10, 25, 50, 75, 90, 95, 99].map((l) => ["percentile" + l, mid * (0.3 + l / 70)]));
    const msDists = {1: {player_damage_per_min: flat(600), kills_plus_assists: flat(16), deaths: flat(6), net_worth_per_min: flat(1100), last_hits: flat(190), boss_damage_per_min: flat(110), player_healing_per_min: flat(70), accuracy: flat(0.42), crit_shot_rate: flat(0.16)}};
    const msPlayer = (slot, f, shots = true) => ({player_slot: slot, hero_id: 1, kills: 8 * f, deaths: Math.round(6 / f), assists: 8 * f, net_worth: 1100 * 30 * f, last_hits: 190 * f,
        stats: [{time_stamp_s: 900, net_worth: 1}, {time_stamp_s: 1800, player_damage: 600 * 30 * f, boss_damage: 110 * 30 * f, player_healing: 70 * 30 * f, ...(shots ? {shots_hit: 42 * f, shots_missed: 100 - 42 * f, hero_bullets_hit: 100, hero_bullets_hit_crit: 16 * f} : {})}]});
    const MS = matchScores([msPlayer(1, 1), msPlayer(2, 1.3), msPlayer(3, 0.7)], msDists, 1800);
    expect(MS[2].place === 1 && MS[1].place === 2 && MS[3].place === 3, "match scores: places not by score");
    expect(Math.abs(MS[1].score - 50) < 3 && MS[2].score > 60 && MS[3].score < 40, `match scores: a typical game is not near 50 (${MS[1].score})`);
    expect(MS[1].parts.acc && MS[1].parts.dmg.typical === msDists[1].player_damage_per_min.percentile50, "match scores: aim or typical values missing");
    expect(rowOfMeta(msPlayer(1, 1), 1800).max_player_damage === 18000, "match scores: the last sample is not the one read");
    expect(!matchScores([msPlayer(1, 1), msPlayer(2, 1, false)], msDists, 1800)[1].parts.acc, "match scores: aim used when a player's samples have no shots");
    expect(Object.keys(matchScores([msPlayer(1, 1)], null, 1800)).length === 0 && matchScores([{...msPlayer(1, 1), hero_id: 9}], msDists, 1800)[1].place === null, "match scores: a score or place without typical players");

    // builds: order by usual buy time, share of games, baseline per game's rank, 4.8k spikes, pro items left out
    const {heroBuild} = await import(pathToFileURL(path.join(site, "deadlock/playerstats.js")));
    const bAssets = {items: {
        1: {slot: "weapon", cost: 3200}, 2: {slot: "weapon", cost: 1600}, 3: {slot: "vitality", cost: 800}, 4: {slot: "spirit", cost: 6400}, 5: {slot: "spirit", cost: 3200},
    }};
    const bGame = (badge, buys, won = true) => ({hero_id: 7, won, average_badge: badge, upgrades: buys.map(([item_id, game_time_s]) => ({item_id, game_time_s}))});
    const bRows = [
        bGame(110, [[2, 300], [1, 900], [99, 100]]), // 99 is not a shop item (an ability point)
        bGame(40, [[2, 330], [1, 1000], [3, 200]]),
        bGame(40, [[2, 360], [1, 1100], [2, 1500]]), // a second buy of 2 is not a second game
        bGame(40, [[2, 290], [3, 1900]], false),
        bGame(40, [[2, 310]], false),
    ];
    const B = heroBuild(bRows, {
        assets: bAssets,
        timeAt: (id, badge) => ({1: badge >= 100 ? 700 : 1000, 2: 300}[id] || null),
        share: (id) => ({1: 0.5, 2: 0.9}[id] ?? null),
        proPath: [{item_id: 4, buy_s: 1500, buy_rate: 0.6}, {item_id: 2, buy_s: 280, buy_rate: 0.9}],
    });
    expect(B.games === 5 && B.wins === 3, "builds: game count or wins wrong");
    expect(B.items.map((i) => i.item_id).join() === "2,1,3", `builds: items not in buy-time order (${B.items.map((i) => i.item_id)})`);
    const b1 = B.items.find((i) => i.item_id === 1), b2 = B.items.find((i) => i.item_id === 2);
    expect(b2.games === 5 && b2.share === 1 && b2.time === 310 && b2.typical === 300 && b2.typicalShare === 0.9, "builds: share, median time or typical of the core item wrong");
    expect(b1.games === 3 && b1.time === 1000 && b1.typical === 1000 && b1.diff === 0, `builds: typical time is not taken at each game's rank (${b1.typical})`);
    expect(!B.items.some((i) => i.item_id === 99), "builds: an ability point counted as an item");
    expect(B.spikes.weapon === 1000 && B.spikes.vitality === null, `builds: 4.8k weapon spike wrong (${B.spikes.weapon})`);
    expect(B.missing.length === 1 && B.missing[0].item_id === 4, "builds: the pro item never bought is not named, or a bought one is");
    expect(heroBuild(bRows.slice(0, 4), {assets: bAssets, proPath: [{item_id: 4}]}).missing.length === 0, "builds: pro items named from under 5 games");

    // the build order for the same-order buy times: core big items only, in median order; the rank group most games were in
    const {buildOrder} = await import(pathToFileURL(path.join(site, "deadlock/playerstats.js")));
    const {RANK_GROUPS: bGroups} = await import(pathToFileURL(path.join(site, "deadlock/core.js")));
    const bo = buildOrder(B, bRows, {assets: bAssets, groups: bGroups, bigCost: 3200});
    expect(bo.buys.length === 1 && bo.buys[0].id === 1 && bo.buys[0].t === 1000 && bo.group?.key === "low", `builds: build order or its rank group wrong (${JSON.stringify(bo)})`);
    const bo2 = buildOrder({items: [{item_id: 1, share: 0.6, time: 1000}, {item_id: 5, share: 0.4, time: 1200}, {item_id: 4, share: 0.8, time: 1500}]}, [{}], {assets: bAssets, groups: bGroups, bigCost: 3200});
    expect(bo2.buys.map((x) => x.id).join() === "1,4" && bo2.group === null, "builds: a pickup in under half the games entered the build order, or a group was guessed without badges");

    const pro30 = (await page("#/pro?range=30")).html;
    expect(/30 days/.test(pro30) && /class="spark mini"/.test(pro30), "pro: no 30-day range or weekly pick lines");
    expect(/cdn\.deadlock\.wiki/.test((await page("#/items")).html), "items: no wiki pictures");
    const lb = (await page("#/leaderboard?region=Asia")).html;
    expect(count(lb, /<td class="n pos">/g) === 100 && /href="#\/player\/1049966963"/.test(lb), "leaderboard: no rows or player links");
    expect(/href="#\/hero\/test-hero-3"/.test((await page("#/patches")).html), "patches: hero names are not links");
    expect(/Page not found/.test((await page("#/nope")).html), "an unknown page shows nothing");

    for(const k of pops)
        expect(HELP[k], `no explanation for the "${k}" popup`);
    const index = fs.readFileSync(path.join(site, "deadlock/index.html"), "utf8");
    expect(/id="view"/.test(index) && /id="pop"/.test(index) && !/id="caveats"/.test(index), "index.html: missing view or popup, or the old caveats list is back");
    // the first load: every module deadlock.js reaches is preloaded (no waterfall, no stale entry), and the
    // snapshot fetched early from index.html is the same address deadlock.js would fetch first
    const reach = new Set();
    const walk = (f) => {

        if(reach.has(f))
            return;
        reach.add(f);
        for(const m of fs.readFileSync(path.join(site, "deadlock", f), "utf8").matchAll(/^import[^;]*?from\s+"\.\/([^"]+)"/gms))
            walk(m[1]);

    };
    walk("deadlock.js");
    reach.delete("deadlock.js");
    const preloaded = [...index.matchAll(/rel="modulepreload" href="\.\/([^"]+)"/g)].map((m) => m[1]);
    expect(preloaded.length === reach.size && preloaded.every((f) => reach.has(f)), `index.html: modulepreload list is out of date (missing ${[...reach].filter((f) => !preloaded.includes(f)).join(", ") || "none"}; extra ${preloaded.filter((f) => !reach.has(f)).join(", ") || "none"})`);
    const early = index.match(/window\.dlEarly[\s\S]*?fetch\("([^"]+)"/)?.[1];
    expect(early && fs.readFileSync(path.join(site, "deadlock/deadlock.js"), "utf8").includes(`"${early}"`), "index.html: the early snapshot fetch is missing or no longer matches SOURCES[0] in deadlock.js");

    if(!process.exitCode)
        console.log("deadlock smoke: ok");

}
finally {

    mock.kill();
    fs.rmSync(out, {recursive: true, force: true});

}
