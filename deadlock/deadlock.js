// The Deadlock pages. One HTML page; the part after # picks the view (#/heroes, #/match/123…).
// It reads the snapshot that GitHub Actions writes every hour to the "deadlock-data" branch
// (deadlock/compile.mjs). If that is missing or more than 2 hours old, it builds a smaller one
// live in the browser from deadlock-api.com (the API allows any site). Player, match,
// leaderboard and patch pages always fetch live.
import { makeClient, buildSnapshot } from "./core.js";
import { HELP } from "./caveats.js";
import { lookups, esc, ago, href } from "./ui.js";
import { homeView } from "./home.js";
import { heroesView, heroView } from "./heroes.js";
import { itemsView, itemView } from "./items.js";
import { proView } from "./pro.js";
import { matchesView, matchView } from "./matches.js";
import { playersView, playerView } from "./player.js";
import { leaderboardView } from "./leaderboard.js";
import { patchesView } from "./patches.js";
import { boardView, mountBoards } from "./board.js";
import { mountCaseWall, mountPage, pageSheet, noteCase } from "./casewall.js";


// [address pattern, sidebar entry, view]
const ROUTES = [
    [/^$/, "", (c) => homeView(c)],
    [/^heroes$/, "heroes", (c, m, q) => heroesView(c, q)],
    [/^hero\/([^/]+)$/, "heroes", (c, m, q) => heroView(c, m[1], q)],
    [/^items$/, "items", (c, m, q) => itemsView(c, q)],
    [/^item\/([^/]+)$/, "items", (c, m) => itemView(c, m[1])],
    [/^pro$/, "pro", (c, m, q) => proView(c, q)],
    [/^matches$/, "matches", (c, m, q) => matchesView(c, q)],
    [/^match\/(\d+)$/, "matches", (c, m, q) => matchView(c, m[1], q)],
    [/^players$/, "players", (c, m, q) => playersView(c, q)],
    [/^player\/([^/]+)$/, "players", (c, m, q) => playerView(c, m[1], q)],
    [/^leaderboard$/, "leaderboard", (c, m, q) => leaderboardView(c, q)],
    [/^patches$/, "patches", (c, m, q) => patchesView(c, q)],
    [/^board$/, "board", (c) => boardView(c)],
];


// What every view gets: the snapshot, lookups, the API client and a cache for live calls.
export function makeContext(S, api) {

    const memo = new Map();
    const live = (key, fn) => {

        if(!memo.has(key))
            memo.set(key, fn().catch((e) => {

                memo.delete(key); // let a later visit try again
                throw e;

            }));
        return memo.get(key);

    };
    return { S, api, live, L: lookups(S) };

}


// "#/hero/lash?rank=high" -> the view's HTML, or {redirect}. Also used by the tests.
export async function route(ctx, hash) {

    const [path, query = ""] = String(hash || "").replace(/^#\/?/, "").split("?");
    const q = Object.fromEntries(new URLSearchParams(query));
    for(const [re, nav, view] of ROUTES) {

        const m = path.replace(/\/$/, "").match(re);
        if(!m)
            continue;
        const out = await view(ctx, m.map(decodeURIComponent), q);
        // the home is the case wall; every other page hangs on it as one big sheet
        return { nav, out: typeof out === "string" && m[0] ? pageSheet(out) : out };

    }
    return { nav: "", out: pageSheet(`<h1>Page not found</h1>`) };

}


// ------------------------------------------------------------ in the browser

const $ = (id) => globalThis.document?.getElementById?.(id);

if($("view"))
    boot();


// A tab row that scrolls sideways (narrow screens) starts with its open tab in view, so a tab past the
// edge (the hero page's Eternus) is not hidden when it is the one open.
export function showOpenTabs(root) {

    for(const nav of root.querySelectorAll("nav.dl-tabs.ptabs")) {

        const on = nav.querySelector("a.on");
        if(!on || nav.scrollWidth <= nav.clientWidth)
            continue;
        const a = on.getBoundingClientRect(), n = nav.getBoundingClientRect();
        nav.scrollLeft += a.left - n.left - (n.width - a.width) / 2;

    }

}


function boot() {

    const params = new URLSearchParams(location.search);
    const log = (s) => { $("log").textContent += s + "\n"; };
    const api = makeClient({ base: params.get("api") || undefined, log });
    const STALE_S = 2 * 3600;
    let ctx = null;
    let seq = 0;
    let lastPath = null;

    // old player links (player.html?id=…, index.html?id=…)
    if(params.get("id") && !location.hash)
        location.replace("#/player/" + encodeURIComponent(params.get("id")));

    async function show() {

        if(!ctx)
            return;
        const mine = ++seq;
        const path = location.hash.replace(/^#\/?/, "").split("?")[0];
        const same = lastPath === path;
        lastPath = path;
        $("view").classList.add("loading");
        let r;
        try {

            r = await route(ctx, location.hash);

        }
        catch(e) {

            log("Page failed: " + (e.stack || e.message));
            r = { nav: "", out: `<h1>Something went wrong</h1><p class="dl-dim">${esc(e.message)}</p>` };

        }
        if(mine !== seq)
            return; // a newer click won
        if(r.out?.redirect)
            return location.replace(r.out.redirect);
        $("view").innerHTML = r.out;
        $("view").classList.toggle("on-wall", !!$("view").querySelector(".cw-page"));
        mountBoards($("view"));
        mountCaseWall($("view"));
        showOpenTabs($("view"));
        $("view").classList.remove("loading");
        for(const a of document.querySelectorAll(".dl-side a[data-nav]"))
            a.classList.toggle("on", a.dataset.nav === r.nav);
        const h1 = $("view").querySelector("h1");
        document.title = (h1 ? h1.textContent.trim() + " - " : "") + "Deadlock - Anemois's Website";
        if(!same)
            window.scrollTo(0, 0);
        if(!same)
            mountPage($("view"), r.nav);
        // a match or player opened: it goes on the wall's "Open cases" sheet
        const kase = $("view").querySelector("[data-case]");
        if(kase)
            noteCase(path, kase.dataset.case);

    }

    // ---------------------------------------------------- clicks that are not links
    document.addEventListener("click", (e) => {

        const pop = e.target.closest("[data-pop]");
        if(pop) {

            e.preventDefault();
            return openPop(pop.dataset.pop);

        }
        if(e.target.closest("#pop .close") || e.target.id === "pop")
            return closePop();
        // a long list cut short: its button shows the rest, and hides it again
        const more = e.target.closest("button[data-more]");
        if(more) {

            const all = more.closest(".dl-card").classList.toggle("all");
            more.setAttribute("aria-expanded", String(all));
            more.textContent = all ? more.dataset.less : more.dataset.more;
            return;

        }
        if(e.target.closest("a, button, input, select"))
            return;
        const row = e.target.closest("tr[data-toggle]");
        if(row)
            return toggle(row);
        const go = e.target.closest("[data-href]");
        if(go)
            location.hash = go.dataset.href;

    });
    document.addEventListener("keydown", (e) => {

        if(e.key === "Escape")
            closePop();
        const row = e.target.closest?.("tr[data-toggle]");
        if(row && (e.key === "Enter" || e.key === " ")) {

            e.preventDefault();
            toggle(row);

        }

    });
    document.addEventListener("change", (e) => {

        if(e.target.matches("select[data-nav]") && e.target.value.startsWith("#/"))
            location.hash = e.target.value;

    });
    document.addEventListener("submit", (e) => {

        const f = e.target.closest("form[data-search]");
        if(!f)
            return;
        e.preventDefault();
        const q = f.querySelector("input").value.trim();
        if(q)
            location.hash = href(f.dataset.search, { q });

    });
    window.addEventListener("hashchange", show);

    // a scoreboard row opens the line under it
    function toggle(row) {

        const detail = document.querySelector(`tr[data-for="${row.dataset.toggle}"]`);
        if(!detail)
            return;
        detail.hidden = !detail.hidden;
        row.classList.toggle("open", !detail.hidden);

    }

    // the small "?" explanations
    function openPop(key) {

        const h = HELP[key];
        if(!h)
            return;
        $("pop").innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-label="${esc(h.title)}"><button class="close" aria-label="Close">×</button><h3>${esc(h.title)}</h3>` +
            (h.text ? `<p>${esc(h.text)}</p>` : "") + (h.list ? `<ul>${h.list.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "") +
            (h.instead ? `<p class="instead">${esc(h.instead)}</p>` : "") + `</div>`;
        $("pop").hidden = false;
        $("pop").querySelector(".close").focus();

    }

    function closePop() {

        if($("pop"))
            $("pop").hidden = true;

    }

    // ---------------------------------------------------- loading the snapshot
    // The hourly snapshot on GitHub first (?h= changes each hour so no cache serves an old one),
    // then a local data/ folder (a copy next to the page, for testing).
    const SOURCES = [
        "https://raw.githubusercontent.com/Anemois/Anemois.github.io/deadlock-data/snapshot.json?h=" + Math.floor(Date.now() / 3.6e6),
        "./data/snapshot.json",
    ];

    async function fromFile() {

        const urls = params.get("data") ? [params.get("data")] : SOURCES;
        // the first source may already be on its way from index.html; it is used once, on the first load
        const early = window.dlEarly;
        window.dlEarly = null;
        // every source at once, so a missing one costs no extra round trip; the newest wins
        const got = await Promise.all(urls.map(async (url, i) => {

            try {

                const r = (!i && early && await early) || await fetch(url, { cache: "no-cache" });
                if(!r.ok)
                    throw new Error("HTTP " + r.status);
                return await r.json();

            }
            catch(e) {

                log(`No snapshot at ${url.split("?")[0]} (${e.message || e}).`);
                return null;

            }

        }));
        return got.filter(Boolean).reduce((best, s) => (!best || s.generated_at > best.generated_at ? s : best), null);

    }

    function cached() {

        try {

            return JSON.parse(localStorage.getItem("dl-live-snapshot") || "null");

        }
        catch {

            return null;

        }

    }

    async function live() {

        $("fresh").textContent = "Pulling fresh data from deadlock-api.com, about a minute…";
        const dlns = await (await fetch("./dlns-players.json")).json();
        // the browser keeps a smaller pro window than the hourly job (2 days, no saved database)
        const snap = await buildSnapshot({ api, db: { matches: {}, cursor: {} }, dlns, proDays: 2, generalDays: 7, log });
        snap.live = true;
        try {

            localStorage.setItem("dl-live-snapshot", JSON.stringify(snap));

        }
        catch {}
        return snap;

    }

    function use(S) {

        ctx = makeContext(S, api);
        $("fresh").textContent = `Updated ${ago(S.generated_at)}`;
        $("fresh").title = new Date(S.generated_at * 1000).toLocaleString() + ". New matches are pulled every hour.";
        show();

    }

    async function load() {

        const now = Date.now() / 1000;
        let s = await fromFile();
        if(!s || now - s.generated_at > STALE_S) {

            const c = cached();
            if(c && (!s || c.generated_at > s.generated_at))
                s = c;

        }
        if(s && (!ctx || s.generated_at > ctx.S.generated_at))
            use(s);
        if(!s || now - s.generated_at > STALE_S) {

            try {

                use(await live());

            }
            catch(e) {

                log("Live pull failed: " + e.message);
                if(!ctx)
                    $("view").innerHTML = `<h1>No data yet</h1><p class="dl-dim">Could not reach deadlock-api.com. Try again in a few minutes.</p>`;

            }

        }

    }

    load();
    setInterval(load, 3600 * 1000); // re-check every hour while the page is open

}
