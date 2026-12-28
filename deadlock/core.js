// Deadlock stats compiler core. Runs in the browser and in Node 18+ (plain ES module, no deps).
// Data source: the open deadlock-api.com API (https://api.deadlock-api.com/docs).
//
// Two kinds of data:
//  1. PRO match database: every recent match that had an Eternus 6 player in it (by the rank
//     badge each player ENTERED the match with, `player_rank_initial_display_rank >= 116`) or a
//     Deadlock Night Shift player (by Steam account id, see dlns-players.json). Full matches
//     (all 12 players, their items) are stored, and every pro stat is computed from them here.
//  2. GENERAL stats for all ranks, from the API's own aggregated analytics endpoints.

export const API = "https://api.deadlock-api.com";
export const ETERNUS_6 = 116; // badge = tier * 10 + subrank; Eternus is tier 11
export const DAY = 86400;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- HTTP
export function makeClient({ base = API, fetchImpl = globalThis.fetch, log = () => {}, apiKey } = {}) {
    let calls = 0;
    async function request(path, init = {}, tries = 5) {
        const headers = { accept: "application/json", ...(init.headers || {}) };
        if(apiKey) headers["X-API-Key"] = apiKey;
        for(let i = 0; ; i++) {
            calls++;
            let res;
            try {
                res = await fetchImpl(base + path, { ...init, headers });
            } catch(e) {
                if(i >= tries) throw e;
                await sleep(1000 * 2 ** i);
                continue;
            }
            if(res.ok) return res.json();
            // 429 = too many at once, 503 = queue full: wait and retry. 504 = query too heavy.
            if((res.status === 429 || res.status === 503 || res.status >= 520) && i < tries) {
                const ra = Number(res.headers.get("retry-after")) || 2 ** i;
                log(`  ${res.status} on ${path.slice(0, 60)}… retrying in ${ra}s`);
                await sleep(ra * 1000);
                continue;
            }
            const body = await res.text().catch(() => "");
            throw new Error(`HTTP ${res.status} for ${path}: ${body.slice(0, 300)}`);
        }
    }
    const get = (path, params = {}) => {
        const q = new URLSearchParams();
        for(const [k, v] of Object.entries(params)) {
            if(v === undefined || v === null || v === "") continue;
            // { each: [...] } repeats the parameter once per value (item_order); a plain list is one comma list
            if(v.each) v.each.forEach((x) => q.append(k, String(x)));
            else q.set(k, Array.isArray(v) ? v.join(",") : String(v));
        }
        const s = q.toString();
        return request(path + (s ? "?" + s : ""));
    };
    const gql = async (query, variables = {}) => {
        const r = await request("/v1/graphql", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ query, variables }),
        });
        if(r.errors?.length) throw new Error("GraphQL: " + r.errors.map((e) => e.message).join("; "));
        return r.data;
    };
    return { get, gql, calls: () => calls };
}

// At most `n` jobs at a time: gate(work) runs it when there is room. Those marked `last` wait until
// nothing else does.
export function makeGate(n) {

    let free = n;
    const first = [], later = [];
    return async (work, last = false) => {

        if(free)
            free--;
        else
            await new Promise((r) => (last ? later : first).push(r));
        try {

            return await work();

        }
        finally {

            // whoever waits takes this place
            const next = first.shift() || later.shift();
            next ? next() : free++;

        }

    };

}


// ---------------------------------------------------------------- Assets
// Item descriptions come as HTML with game markup: keep the words, cut to one short paragraph.
function plainText(html) {
    const t = String(html).replace(/<[^>]*>/g, " ").replace(/\{[^}]*\}/g, "").replace(/\s+/g, " ").replace(/\s+([.,;:!?])/g, "$1").trim();
    return t.length > 220 ? t.slice(0, 217).replace(/\s\S*$/, "") + "…" : t;
}

// "Lady Geist" -> "lady-geist", "Mo & Krill" -> "mo-and-krill": the page's addresses.
export function slug(name) {

    return String(name).toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

}


// Short plain words only: the asset list also holds localisation keys and long prose.
const word = (t) => typeof t === "string" && /^[A-Za-z][A-Za-z '-]{1,22}$/.test(t);


// Bullet and spirit resist (in %) an item gives on its own, from its stat lines: [bullet, spirit], or
// null for none. Lines that apply only under a condition (a shield up, an active used) don't count.
// The real list (scripts/abilities.vdata) names them BulletResist and TechResist, with provided
// property types MODIFIER_VALUE_BULLET_ARMOR_DAMAGE_RESIST and MODIFIER_VALUE_TECH_RESIST.
export function resistOf(it) {

    let bullet = 0, spirit = 0;
    for(const [key, prop] of Object.entries(it?.properties || {})) {

        const v = parseFloat(prop?.value);
        if(!(v > 0) || [].concat(prop?.usage_flags || []).some((f) => /conditional/i.test(String(f))))
            continue;
        const type = String(prop?.provided_property_type || "");
        if(key === "BulletResist" || /BULLET_ARMOR_DAMAGE_RESIST$/.test(type))
            bullet = Math.max(bullet, v);
        else if(key === "TechResist" || /TECH_RESIST$|TECH_ARMOR_DAMAGE_RESIST$/.test(type))
            spirit = Math.max(spirit, v);

    }
    return bullet || spirit ? [bullet, spirit] : null;

}


export async function fetchAssets(api) {
    const [heroes, items] = await Promise.all([
        api.get("/v1/assets/heroes"),
        api.get("/v1/assets/items"),
    ]);
    // abilities by class name, for the hero pages' ability strip and skill order
    const byClass = {};
    for(const it of items) if(it.type === "ability" && it.class_name) byClass[it.class_name] = it;
    const H = {};
    const AB = {};
    for(const h of heroes) {
        // Keep every hero, not only the "active" list: new heroes show up in ranked games
        // before the asset list marks them active. `active` decides who is in the hero picker.
        const abilities = ["signature1", "signature2", "signature3", "signature4"].map((k) => byClass[h.items?.[k]]).filter(Boolean);
        for(const a of abilities) AB[a.id] = { name: a.name, icon: a.image_webp || a.image || "", hero: h.id };
        H[h.id] = {
            name: h.name,
            slug: slug(h.name),
            active: !!h.player_selectable && !h.disabled,
            icon: h.images?.icon_image_small_webp || h.images?.icon_image_small || h.images?.icon_hero_card_webp || "",
            card: h.images?.icon_hero_card_webp || h.images?.icon_hero_card || "",
            type: String(h.hero_type || "").replace(/^.*_/, "").toLowerCase(),
            complexity: h.complexity ?? null,
            tags: (h.tags || []).filter(word).slice(0, 4),
            role: plainText(h.description?.role || ""),
            abilities: abilities.map((a) => a.id),
        };
    }
    const I = {};
    for(const it of items) {
        // Shop items only: the list also holds unreleased ones (named "upgrade_...") and the
        // tier 5 Legendaries, which exist only in Street Brawl.
        if(it.type !== "upgrade" || !it.shopable || it.disabled || it.item_tier > 4 || /^upgrade_/.test(it.name)) continue;
        I[it.id] = {
            name: it.name,
            slug: slug(it.name),
            slot: it.item_slot_type, // weapon | vitality | spirit
            tier: it.item_tier,
            cost: it.cost ?? null,
            active: !!it.is_active_item,
            desc: plainText(it.description?.passive || it.description?.desc || it.description?.active || ""),
            icon: it.shop_image_small_webp || it.shop_image_small || it.image_webp || it.image || "",
        };
        const res = resistOf(it);
        if(res)
            I[it.id].res = res;
    }
    return { heroes: H, items: I, abilities: AB };
}


// The item icons of the Deadlock wiki's Items page (https://deadlock.wiki/Items), the coloured
// squares players know. The page's own image list says which file each item uses: usually
// "<Name>.png", but "<Name> (item).png" where a stat has the plain name (Bullet Lifesteal).
// Their addresses come from the wiki's MediaWiki API, 50 titles a request. Items the wiki has
// no picture for keep the API icon. Any failure leaves every item as it was.
export const WIKI = "https://deadlock.wiki/api.php";

async function itemsPageFiles(base, fetchImpl) {

    const q = new URLSearchParams({ action: "parse", page: "Items", prop: "images", format: "json", origin: "*" });
    const res = await fetchImpl(`${base}?${q}`, { headers: { accept: "application/json" } });
    if(!res.ok)
        throw new Error("HTTP " + res.status);
    return new Set(((await res.json()).parse?.images || []).map((f) => String(f).replace(/_/g, " ")));

}


export async function addWikiArt(items, { base = WIKI, fetchImpl = globalThis.fetch, log = () => {} } = {}) {

    const list = Object.values(items);
    const onPage = await itemsPageFiles(base, fetchImpl).catch((e) => (log("  wiki Items page skipped: " + e.message), new Set()));
    const fileOf = (name) => (onPage.has(`${name} (item).png`) ? `${name} (item).png` : `${name}.png`);
    const byFile = new Map(list.map((it) => [`File:${fileOf(it.name)}`, it]));
    const titles = [...byFile.keys()];
    let found = 0;
    for(let i = 0; i < titles.length; i += 50) {

        const q = new URLSearchParams({ action: "query", prop: "imageinfo", iiprop: "url", format: "json", origin: "*", titles: titles.slice(i, i + 50).join("|") });
        try {

            const res = await fetchImpl(`${base}?${q}`, { headers: { accept: "application/json" } });
            if(!res.ok)
                throw new Error("HTTP " + res.status);
            const d = (await res.json()).query || {};
            // the wiki answers with normalised titles ("_" becomes " ")
            const back = Object.fromEntries((d.normalized || []).map((n) => [n.to, n.from]));
            for(const page of Object.values(d.pages || {})) {

                const it = byFile.get(back[page.title] || page.title);
                const url = page.imageinfo?.[0]?.url;
                if(it && url && /^https:\/\/[a-z0-9.-]*deadlock\.wiki\//.test(url)) {

                    it.art = url;
                    found++;

                }

            }

        }
        catch(e) {

            log("  wiki art skipped: " + e.message);
            return found;

        }

    }
    log(`  wiki art for ${found}/${list.length} items`);
    return found;

}

// ---------------------------------------------------------------- PRO match database
// db = { matches: { [match_id]: Match }, cursor: {e6, dlns} }
// Match = { id, t (start unix), d (duration s), avg (average badge), win ("Team0"/"Team1"),
//           p: [{a account, h hero, tm team, w won, k, de, as, nw, r entry badge, u [[item_id, buy_s, sold_s]]}] }

// Queries are written out in full (no GraphQL variables), so they never depend on the
// schema's internal type names. `literal` turns {a: {gte: 1}, b: ["x"]} into GraphQL text.
export function literal(v) {
    if(Array.isArray(v)) return "[" + v.map(literal).join(",") + "]";
    if(v && typeof v === "object") return "{" + Object.entries(v).map(([k, x]) => k + ":" + literal(x)).join(",") + "}";
    return JSON.stringify(v);
}

const discoverQuery = (where, n) => `{
    match_players(where: ${literal(where)}, order_by: MATCH_ID, order_direction: ASC, limit: ${n}) {
        match_id account_id start_time
    }
}`;

const fullQuery = (ids) => `{
    matches(where: {match_id: {in: ${literal(ids)}}}, limit: ${ids.length}) {
        match_id start_time duration_s average_badge winning_team match_mode
        players {
            account_id team hero_id won kills deaths assists net_worth player_rank_initial_display_rank
            upgrades { item_id game_time_s sold_time_s }
        }
    }
}`;

async function discover(api, where, sinceMatchId, log, label) {
    const ids = new Set();
    let cursor = sinceMatchId || 0;
    const PAGE = 2000;
    for(let page = 0; page < 60; page++) {
        const w = { ...where, match_id: { gt: cursor } };
        const d = await api.gql(discoverQuery(w, PAGE));
        const rows = d.match_players || [];
        for(const r of rows) {
            ids.add(r.match_id);
            if(r.match_id > cursor) cursor = r.match_id;
        }
        log(`  ${label}: page ${page + 1}, ${rows.length} player rows, ${ids.size} matches so far`);
        if(rows.length < PAGE) break;
    }
    return { ids: [...ids], cursor };
}

export async function updateProDb(api, db, { dlnsIds, days = 7, backfillDays = 14, now = Math.floor(Date.now() / 1000), log = () => {} }) {
    db.matches ||= {};
    db.cursor ||= {};
    const since = now - days * DAY;
    // New matches are read forward from the cursors, but only from the last week: older ones
    // come in through the backfill below, a slice per run, so one run never takes too long.
    const base = { match_mode: { eq: "Ranked" }, start_time: { gte: Math.max(since, now - 7 * DAY) } };

    const e6 = await discover(api, { ...base, player_rank_initial_display_rank: { gte: ETERNUS_6 } }, db.cursor.e6, log, "Eternus 6");
    // account_id IN is cheap on the API side (player_match_stats is keyed by account); chunk it anyway.
    let dl = { ids: [], cursor: db.cursor.dlns || 0 };
    for(let i = 0; i < dlnsIds.length; i += 200) {
        const part = await discover(api, { ...base, account_id: { in: dlnsIds.slice(i, i + 200) } }, db.cursor.dlns, log, "DLNS");
        dl.ids.push(...part.ids);
        dl.cursor = Math.max(dl.cursor, part.cursor);
    }
    const dlSet = new Set(dlnsIds);
    const isPro = (p) => (p.player_rank_initial_display_rank ?? 0) >= ETERNUS_6 || dlSet.has(p.account_id);

    // Backfill: walk back from the oldest day already covered, backfillDays per run, until the
    // database reaches `days` back. db.oldest is the start of the covered range.
    db.oldest ||= now - 7 * DAY;
    const old = [];
    let reached = db.oldest;
    if(db.oldest > since && backfillDays > 0) {
        const to = db.oldest;
        const from = Math.max(since, to - backfillDays * DAY);
        const win = { match_mode: { eq: "Ranked" }, start_time: { gte: from, lt: to } };
        const be6 = await discover(api, { ...win, player_rank_initial_display_rank: { gte: ETERNUS_6 } }, 0, log, "Eternus 6, older");
        old.push(...be6.ids);
        for(let i = 0; i < dlnsIds.length; i += 200)
            old.push(...(await discover(api, { ...win, account_id: { in: dlnsIds.slice(i, i + 200) } }, 0, log, "DLNS, older")).ids);
        reached = from;
    }

    const want = [...new Set([...e6.ids, ...dl.ids, ...old])].filter((id) => !db.matches[id]);
    log(`  ${want.length} pro matches to download (${old.length} from the backfill)`);

    for(let i = 0; i < want.length; i += 50) {
        const chunk = want.slice(i, i + 50);
        const d = await api.gql(fullQuery(chunk));
        for(const m of d.matches || []) db.matches[m.match_id] = packMatch(m, isPro);
        if(i % 500 === 0 || i + 50 >= want.length) log(`  downloaded ${Math.min(i + 50, want.length)}/${want.length}`);
    }
    // Only move cursors once the downloads are stored, so a crash re-reads the same window.
    db.cursor.e6 = Math.max(db.cursor.e6 || 0, e6.cursor);
    db.cursor.dlns = Math.max(db.cursor.dlns || 0, dl.cursor);
    db.oldest = reached;
    // Drop matches older than the window.
    for(const [id, m] of Object.entries(db.matches)) if(m.t < since) delete db.matches[id];
    db.updated = now;
    return { added: want.length, total: Object.keys(db.matches).length, from: db.oldest, days };
}

// Item purchases are kept only for pro players (the only rows the build stats read), which keeps
// the database small; the other players keep hero, team, result and K/D/A.
export function packMatch(m, keepItems = () => true) {
    return {
        id: m.match_id,
        t: m.start_time,
        d: m.duration_s,
        avg: m.average_badge ?? null,
        win: m.winning_team,
        p: (m.players || []).map((p) => ({
            a: p.account_id,
            h: p.hero_id,
            tm: p.team,
            w: !!p.won,
            k: p.kills ?? 0,
            de: p.deaths ?? 0,
            as: p.assists ?? 0,
            nw: p.net_worth ?? 0,
            r: p.player_rank_initial_display_rank ?? 0,
            u: keepItems(p) ? (p.upgrades || []).map((u) => [u.item_id, u.game_time_s ?? 0, u.sold_time_s ?? 0]) : [],
        })),
    };
}

// ---------------------------------------------------------------- PRO stats (computed here)
export const COHORTS = {
    e6: { label: "Eternus 6", test: (p) => p.r >= ETERNUS_6 },
    dlns: { label: "DLNS players", test: (p, dl) => dl.has(p.a) },
    pro: { label: "All pro (Eternus 6 or DLNS)", test: (p, dl) => p.r >= ETERNUS_6 || dl.has(p.a) },
};

// Longer views of the same pro tables (no builds, which stay on the current week's meta).
export const PRO_RANGES = [{ k: "30", label: "30 days", days: 30 }, { k: "90", label: "90 days", days: 90 }];

export function computePro(db, assets, dlnsPlayers, { minHeroGames = 5, now = Math.floor(Date.now() / 1000) } = {}) {
    const dl = new Set(dlnsPlayers.map((p) => p.account_id));
    const names = Object.fromEntries(dlnsPlayers.map((p) => [p.account_id, p.name]));
    const all = Object.values(db.matches || {}).sort((a, b) => b.t - a.t);
    // the headline numbers, builds and players are this week's meta
    const matches = all.filter((m) => m.t >= now - 7 * DAY);
    const out = { cohorts: {}, ranges: {} };

    for(const [key, c] of Object.entries(COHORTS)) {
        const rows = [];
        const ms = new Set();
        const accounts = new Set();
        for(const m of matches)
            for(const p of m.p)
                if(c.test(p, dl)) {
                    rows.push([m, p]);
                    ms.add(m.id);
                    accounts.add(p.a);
                }
        out.cohorts[key] = {
            label: c.label,
            matches: ms.size,
            player_games: rows.length,
            players: accounts.size,
            heroes: heroTable(rows, assets),
            // build paths only for all pros: the hero and player pages read no other cohort's, and two more
            // copies were about 40% of the snapshot the page downloads first
            ...(key === "pro" ? { builds: buildTables(rows, assets, minHeroGames) } : {}),
            items: itemTable(rows, assets),
            duos: duoTable(matches, (p) => c.test(p, dl), assets),
        };
    }

    // Leaderboard of pro accounts seen in the window.
    const acc = new Map();
    for(const m of matches)
        for(const p of m.p) {
            const isE6 = p.r >= ETERNUS_6;
            const isDl = dl.has(p.a);
            if(!isE6 && !isDl) continue;
            let a = acc.get(p.a);
            if(!a) acc.set(p.a, (a = { account_id: p.a, name: names[p.a] || null, dlns: isDl, e6: false, games: 0, wins: 0, heroes: {} }));
            a.e6 ||= isE6;
            a.games++;
            a.wins += p.w ? 1 : 0;
            a.heroes[p.h] = (a.heroes[p.h] || 0) + 1;
        }
    out.players = [...acc.values()]
        .map((a) => ({ ...a, heroes: Object.entries(a.heroes).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([h, n]) => [+h, n]) }))
        .sort((x, y) => y.games - x.games)
        .slice(0, 60);

    // Recent pro matches feed.
    out.recent = matches.slice(0, 60).map((m) => ({
        id: m.id,
        t: m.t,
        d: m.d,
        avg: m.avg,
        win: m.win,
        teams: ["Team0", "Team1"].map((tm) =>
            m.p.filter((p) => p.tm === tm).map((p) => ({ h: p.h, a: p.a, e6: p.r >= ETERNUS_6, dl: dl.has(p.a), name: names[p.a] || null, k: p.k, de: p.de, as: p.as, nw: p.nw })),
        ),
    }));

    const ts = matches.map((m) => m.t);
    out.window = { from: ts.length ? Math.min(...ts) : null, to: ts.length ? Math.max(...ts) : null, matches: matches.length };

    // The same tables over longer ranges, only once the database reaches that far back.
    const oldest = all.length ? all[all.length - 1].t : now;
    for(const r of PRO_RANGES) {
        if(oldest > now - (r.days - 3) * DAY) continue;
        const ms = all.filter((m) => m.t >= now - r.days * DAY);
        out.ranges[r.k] = { from: Math.max(oldest, now - r.days * DAY), matches: ms.length, cohorts: {} };
        for(const [key, c] of Object.entries(COHORTS)) {
            const rows = [];
            const accounts = new Set();
            const seen = new Set();
            for(const m of ms)
                for(const p of m.p)
                    if(c.test(p, dl)) {
                        rows.push([m, p]);
                        accounts.add(p.a);
                        seen.add(m.id);
                    }
            out.ranges[r.k].cohorts[key] = {
                label: c.label,
                matches: seen.size,
                player_games: rows.length,
                players: accounts.size,
                heroes: heroTable(rows, assets),
                items: itemTable(rows, assets).slice(0, 30),
                duos: duoTable(ms, (p) => c.test(p, dl), assets),
            };
        }
    }
    out.weeks = weeklyPicks(all, (p) => COHORTS.pro.test(p, dl), now);
    return out;
}


// Pro picks per hero per week, newest week last: { starts: [unix], picks: [total per week],
// heroes: { id: [[games, wins] per week] } }. Drives the trend line on the pro page.
function weeklyPicks(matches, isPro, now) {
    const weeks = Math.min(13, Math.ceil((now - (matches.length ? matches[matches.length - 1].t : now)) / (7 * DAY)));
    const starts = Array.from({ length: weeks }, (_, i) => now - (weeks - i) * 7 * DAY);
    const picks = starts.map(() => 0);
    const heroes = {};
    for(const m of matches) {
        const w = weeks - 1 - Math.floor((now - m.t) / (7 * DAY));
        if(w < 0 || w >= weeks) continue;
        for(const p of m.p) {
            if(!isPro(p)) continue;
            picks[w]++;
            const h = (heroes[p.h] ||= starts.map(() => [0, 0]));
            h[w][0]++;
            h[w][1] += p.w ? 1 : 0;
        }
    }
    return { starts, picks, heroes };
}

function heroTable(rows, assets) {
    const by = {};
    let games = 0;
    for(const [, p] of rows) {
        const s = (by[p.h] ||= { hero_id: p.h, games: 0, wins: 0, k: 0, de: 0, as: 0, nw: 0 });
        s.games++;
        s.wins += p.w ? 1 : 0;
        s.k += p.k;
        s.de += p.de;
        s.as += p.as;
        s.nw += p.nw;
        games++;
    }
    return Object.values(by)
        .filter((s) => assets.heroes[s.hero_id])
        .map((s) => ({
            hero_id: s.hero_id,
            games: s.games,
            wins: s.wins,
            win_rate: s.wins / s.games,
            pick_share: s.games / games, // share of all cohort picks
            kda: (s.k + s.as) / Math.max(1, s.de),
            avg_nw: Math.round(s.nw / s.games),
        }))
        .sort((a, b) => b.games - a.games);
}

function itemTable(rows, assets) {
    const by = {};
    for(const [, p] of rows) {
        const seen = new Set();
        for(const [id] of p.u) {
            if(seen.has(id) || !assets.items[id]) continue;
            seen.add(id);
            const s = (by[id] ||= { item_id: id, games: 0, wins: 0 });
            s.games++;
            s.wins += p.w ? 1 : 0;
        }
    }
    const n = rows.length || 1;
    return Object.values(by)
        .map((s) => ({ ...s, win_rate: s.wins / s.games, buy_rate: s.games / n }))
        .sort((a, b) => b.games - a.games)
        .slice(0, 60);
}

// Per hero, from the cohort's games:
//   path         items most of them buy, in the order they finish them (median buy time)
//   situational  items a minority buys, usually as an answer to the enemy team
//   spikes       when they usually reach 4.8k souls in one shop category (the big stat
//                step), and finish their first 6.4k item
//   openings / cores  the most common first three buys and final six
// Shares and win rates stay in the data for the caveats; the page shows the order and timing.
function buildTables(rows, assets, minHeroGames) {
    const per = {};
    for(const [, p] of rows) (per[p.h] ||= []).push(p);
    const out = {};
    for(const [h, ps] of Object.entries(per)) {
        if(ps.length < minHeroGames || !assets.heroes[h]) continue;
        const items = {};
        const openings = {};
        const cores = {};
        const reach = { weapon: [], vitality: [], spirit: [], t4: [] };
        for(const p of ps) {
            const buys = p.u.filter(([id]) => assets.items[id]).sort((a, b) => a[1] - b[1]);
            const seen = new Set();
            for(const [id, t] of buys) {
                if(seen.has(id)) continue;
                seen.add(id);
                const s = (items[id] ||= { item_id: id, games: 0, wins: 0, times: [], won: [] });
                s.games++;
                s.wins += p.w ? 1 : 0;
                s.times.push(t);
                s.won.push(p.w);
            }
            for(const [k, t] of Object.entries(spikeTimes(buys, assets))) if(t != null) reach[k].push(t);
            const open = [...new Set(buys.map(([id]) => id))].slice(0, 3);
            if(open.length === 3) bump(openings, open.join("-"), p.w);
            const held = buys.filter(([, , sold]) => !sold).map(([id]) => id);
            const core = [...new Set(held)]
                .sort((a, b) => (assets.items[b].cost || 0) - (assets.items[a].cost || 0))
                .slice(0, 6)
                .sort((a, b) => a - b);
            if(core.length >= 4) bump(cores, core.join("-"), p.w);
        }
        const list = Object.values(items).map((s) => ({
            item_id: s.item_id,
            games: s.games,
            buy_rate: s.games / ps.length,
            win_rate: s.wins / s.games,
            buy_s: median(s.times),
            ...splitByTime(s.times, s.won),
        }));
        const byTime = (a, b) => a.buy_s - b.buy_s;
        out[h] = {
            games: ps.length,
            items: list.sort((a, b) => b.games - a.games).slice(0, 24),
            path: list.filter((i) => i.buy_rate >= 0.4).sort(byTime),
            situational: list.filter((i) => i.buy_rate >= 0.1 && i.buy_rate < 0.4).sort((a, b) => b.games - a.games).slice(0, 10),
            spikes: Object.fromEntries(Object.entries(reach).map(([k, ts]) => [k, ts.length >= ps.length * 0.3 ? median(ts) : null])),
            openings: topCombos(openings, 3),
            cores: topCombos(cores, 3),
        };
    }
    return out;
}

// When one game's buys reach 4.8k souls held in a category, and the first 6.4k item.
// Approximate: an upgrade's component may still be listed, which counts it twice. buys are
// [item_id, s, sold_s]; the player page has no sell times, which moves the median about 15 s
// sooner on real pro games (up to about a minute for some heroes).
export function spikeTimes(buys, assets) {
    const events = [];
    for(const [id, t, sold] of buys) {
        const it = assets.items[id];
        if(!it)
            continue;
        events.push([t, it.slot, it.cost || 0]);
        if(sold) events.push([sold, it.slot, -(it.cost || 0)]);
    }
    events.sort((a, b) => a[0] - b[0]);
    const held = { weapon: 0, vitality: 0, spirit: 0 };
    const out = { weapon: null, vitality: null, spirit: null, t4: null };
    for(const [t, slot, c] of events) {
        if(!(slot in held)) continue;
        held[slot] += c;
        if(out[slot] == null && held[slot] >= 4800) out[slot] = t;
        if(out.t4 == null && c >= 6400) out.t4 = t;
    }
    return out;
}

// Win rate of the players who bought an item earlier than usual vs later than usual.
// A big gap means the win rate mostly reflects who was ahead, not the item.
function splitByTime(times, won) {
    if(times.length < 10) return { wr_early: null, wr_late: null };
    const mid = median(times);
    let e = 0, ew = 0, l = 0, lw = 0;
    times.forEach((t, i) => {
        if(t <= mid) { e++; ew += won[i] ? 1 : 0; }
        else { l++; lw += won[i] ? 1 : 0; }
    });
    return { wr_early: e ? ew / e : null, wr_late: l ? lw / l : null };
}

function bump(map, key, won) {
    const s = (map[key] ||= { games: 0, wins: 0 });
    s.games++;
    s.wins += won ? 1 : 0;
}
function topCombos(map, n) {
    return Object.entries(map)
        .map(([k, s]) => ({ items: k.split("-").map(Number), games: s.games, win_rate: s.wins / s.games }))
        .sort((a, b) => b.games - a.games)
        .slice(0, n);
}
function median(a) {
    if(!a.length) return null;
    const s = [...a].sort((x, y) => x - y);
    return s[Math.floor(s.length / 2)];
}

// Hero pairs that cohort players picked on the same team.
function duoTable(matches, isCohort, assets) {
    const by = {};
    for(const m of matches)
        for(const tm of ["Team0", "Team1"]) {
            const team = m.p.filter((p) => p.tm === tm);
            if(!team.some(isCohort)) continue;
            const hs = [...new Set(team.map((p) => p.h))].filter((h) => assets.heroes[h]).sort((a, b) => a - b);
            const won = team[0]?.w;
            for(let i = 0; i < hs.length; i++) for(let j = i + 1; j < hs.length; j++) bump(by, hs[i] + "-" + hs[j], won);
        }
    return Object.entries(by)
        .filter(([, s]) => s.games >= 4)
        .map(([k, s]) => ({ heroes: k.split("-").map(Number), games: s.games, win_rate: s.wins / s.games }))
        .sort((a, b) => b.games - a.games)
        .slice(0, 20);
}

// ---------------------------------------------------------------- GENERAL (all ranks)
// Rank groups for the general section: badge ranges (tier*10+subrank).
export const RANK_GROUPS = [
    { key: "all", label: "All ranks", min: 0, max: 116 },
    { key: "low", label: "Initiate to Ritualist", min: 11, max: 66 },
    { key: "mid", label: "Emissary to Phantom", min: 71, max: 96 },
    { key: "high", label: "Ascendant", min: 101, max: 106 },
    { key: "eternus", label: "Eternus", min: 111, max: 116 },
];

export async function fetchGeneral(api, { days = 7, now = Math.floor(Date.now() / 1000), assets = null, log = () => {} } = {}) {
    const since = now - days * DAY;
    const common = { min_unix_timestamp: since, game_mode: "normal", match_mode: "ranked" };

    // a few at a time: one after the other they took 90 s when the API was slow. An optional one that fails
    // leaves its part empty
    const gate = makeGate(4);
    const ask = (path, params) => gate(() => api.get(path, params));
    const maybe = (what, path, params) => ask(path, params).catch((e) => (log(`  ${what} skipped: ` + e.message), []));
    const hiCommon = { ...common, min_average_badge: 101 };
    // the match analysis judges big item timings against players of the match's own rank: an
    // Eternus player buys them minutes before the all-rank average
    const ranked = RANK_GROUPS.filter((x) => x.key !== "all");
    log("  heroes, items, matchups, lengths, days and patch notes");
    const [heroRows, bans, items, byMinute, counters, synergies, heroItems, byRank, lengths, daily, patches] = await Promise.all([
        ask("/v1/analytics/hero-stats", { ...common, bucket: "avg_badge" }),
        maybe("bans", "/v1/analytics/hero-ban-stats", common),
        ask("/v1/analytics/item-stats", common),
        maybe("buy minutes", "/v1/analytics/item-stats", { ...common, bucket: "game_time_min" }),
        // counters and synergies: Ascendant+ lobbies
        ask("/v1/analytics/hero-counter-stats", { ...hiCommon, min_matches: 50 }),
        ask("/v1/analytics/hero-synergy-stats", { ...hiCommon, min_matches: 50 }),
        maybe("items per hero", "/v1/analytics/item-stats", { ...common, bucket: "hero" }),
        Promise.all(ranked.map((g) => maybe(`${g.key} item timings`, "/v1/analytics/item-stats", { ...common, bucket: "hero", min_average_badge: g.min, max_average_badge: g.max }))),
        Promise.all(LENGTHS.map(([lo, hi]) => maybe("length", "/v1/analytics/hero-stats", { ...common, min_duration_s: lo || undefined, max_duration_s: hi ?? undefined }))),
        maybe("daily", "/v1/analytics/hero-stats", { ...common, min_unix_timestamp: now - 28 * DAY, bucket: "start_time_day" }),
        maybe("patches", "/v1/patches"),
    ]);
    const timing = itemTiming(byMinute), rankItems = Object.fromEntries(ranked.map((g, i) => [g.key, byRank[i]]));

    // Fold avg-badge buckets into the rank groups.
    const groups = {};
    for(const g of RANK_GROUPS) groups[g.key] = { ...g, heroes: {}, matches: 0 };
    const bucketMatches = {};
    for(const r of heroRows) {
        bucketMatches[r.bucket] = Math.max(bucketMatches[r.bucket] || 0, r.matches_per_bucket || 0);
        for(const g of RANK_GROUPS) {
            if(g.key !== "all" && (r.bucket < g.min || r.bucket > g.max)) continue;
            const s = (groups[g.key].heroes[r.hero_id] ||= { hero_id: r.hero_id, wins: 0, matches: 0, k: 0, d: 0, a: 0, nw: 0, lh: 0, dn: 0, dmg: 0, taken: 0, obj: 0 });
            s.wins += r.wins;
            s.matches += r.matches;
            s.k += r.total_kills;
            s.d += r.total_deaths;
            s.a += r.total_assists;
            s.nw += r.total_net_worth || 0;
            s.lh += r.total_last_hits || 0;
            s.dn += r.total_denies || 0;
            s.dmg += r.total_player_damage || 0;
            s.taken += r.total_player_damage_taken || 0;
            s.obj += r.total_boss_damage || 0;
        }
    }
    for(const g of RANK_GROUPS) {
        // matches_per_bucket = player-hero rows in that bucket (12 per match).
        let rows = 0;
        for(const [b, n] of Object.entries(bucketMatches)) if(g.key === "all" || (b >= g.min && b <= g.max)) rows += n;
        groups[g.key].player_rows = rows;
        groups[g.key].heroes = Object.values(groups[g.key].heroes)
            .map((s) => ({
                hero_id: s.hero_id, matches: s.matches, wins: s.wins, win_rate: s.wins / s.matches,
                pick_rate: rows ? (s.matches * 12) / rows : null, kda: (s.k + s.a) / Math.max(1, s.d),
                // averages per match, for the player viewer's "vs average" columns
                avg: { k: s.k / s.matches, d: s.d / s.matches, a: s.a / s.matches, nw: s.nw / s.matches, lh: s.lh / s.matches, dn: s.dn / s.matches, dmg: s.dmg / s.matches, taken: s.taken / s.matches, obj: s.obj / s.matches },
            }))
            .sort((a, b) => b.win_rate - a.win_rate);
    }

    const totalItemGames = Math.max(1, ...items.map((i) => i.matches || 0));
    return {
        window: { from: since, to: now, days },
        groups,
        bans: bans.map((b) => ({ hero_id: b.hero_id, bans: b.bans, matches: b.matches, ban_rate: b.matches ? b.bans / b.matches : null })),
        items: items.map((i) => ({ item_id: i.item_id, matches: i.matches, wins: i.wins, win_rate: i.matches ? i.wins / i.matches : null, avg_buy_s: i.avg_buy_time_s, ...(timing[i.item_id] || {}) })),
        item_scale: totalItemGames,
        counters: counters.map((c) => ({ hero_id: c.hero_id, enemy_hero_id: c.enemy_hero_id, matches: c.matches_played, win_rate: c.wins / c.matches_played })),
        synergies: synergies.map((s) => ({ hero_id1: s.hero_id1, hero_id2: s.hero_id2, matches: s.matches_played, win_rate: s.wins / s.matches_played })),
        hero_items: perHeroItems(heroItems, groups.all.heroes),
        item_times: bigItemTimes(rankItems, groups, assets),
        lengths: { bounds: LENGTHS, heroes: byLength(lengths) },
        trend: dailyTrend(daily),
        patch: latestPatch(patches),
    };
}


// Match length groups for "win rate by match length", in seconds: under 25, 25-35, 35-45, 45+ min.
const LENGTHS = [[0, 1499], [1500, 2099], [2100, 2699], [2700, null]];


// What each hero buys: [item_id, games, wins, avg buy s] for items at least 3% of its games buy.
function perHeroItems(rows, heroes) {

    const games = Object.fromEntries(heroes.map((h) => [h.hero_id, h.matches]));
    const out = {};
    for(const r of rows) {

        const n = games[r.bucket];
        if(!n || r.matches < n * 0.03)
            continue;
        (out[r.bucket] ||= []).push([r.item_id, r.matches, r.wins, Math.round(r.avg_buy_time_s || 0)]);

    }
    for(const list of Object.values(out))
        list.sort((a, b) => b[1] - a[1]);
    return out;

}


// Per rank group and hero: [item_id, avg buy s] for big items (BIG_ITEM souls and up) that at
// least 3% of the hero's games in that group buy, and 20 games at least. Kept small on purpose:
// only the match analysis reads it (itemTimeAt).
export const BIG_ITEM = 3000;
function bigItemTimes(byGroup, groups, assets) {

    const out = {};
    for(const [key, rows] of Object.entries(byGroup)) {

        const games = Object.fromEntries(groups[key].heroes.map((h) => [h.hero_id, h.matches]));
        const t = (out[key] = {});
        for(const r of rows) {

            const n = games[r.bucket];
            if(!n || r.matches < Math.max(20, n * 0.03) || !r.avg_buy_time_s || (assets && !((assets.items[r.item_id]?.cost || 0) >= BIG_ITEM)))
                continue;
            (t[r.bucket] ||= []).push([r.item_id, Math.round(r.avg_buy_time_s)]);

        }

    }
    return out;

}


// The usual buy time of an item on a hero, for the match analysis: from players of the match's
// rank group when the snapshot has it, else from all ranks. null when neither knows the item.
export function itemTimeAt(general, hero, item, badge) {

    const g = badge ? RANK_GROUPS.find((x) => x.key !== "all" && badge >= x.min && badge <= x.max) : null;
    const ranked = g && general?.item_times?.[g.key]?.[hero];
    if(ranked)
        return ranked.find((x) => x[0] === item)?.[1] || null;
    return general?.hero_items?.[hero]?.find((x) => x[0] === item)?.[3] || null;

}


// ---- buy times against players who bought in the same order. The API's usual buy time of an item
// averages everyone who buys it, rushes and sixth-item pickups alike, so in 120 real ranked matches a
// first big item came about 3 minutes before it (knowledge/match-data.md). Here each big item is held
// against players of the hero at the same rank who bought it after the same big items and before the
// hero's other usual big items (item-stats `item_order`): the baseline for a rushed item is a rush.
export const ORDER_PAIRS = 10; // the API refuses many more item_order pairs (10 answered, 20 did not)
export const ORDER_MIN = 40; // with fewer matches like it, an item gets no usual time
export const ORDER_ITEMS = 6; // big items looked up per player, in buy order
export const ORDER_DAYS = 30;

// The query for item `id` bought after the big items `before` (ids, in order) by a player of `hero`
// in rank group `group`. rivals: the hero's usual big items at that rank, soonest first; as many as
// the pairs allow must come after the item. since: unix seconds.
export function orderQuery(hero, before, id, rivals, group, since) {

    const prior = [...new Set(before)].filter((x) => x !== id).slice(-(ORDER_PAIRS - 1));
    const after = rivals.filter((x) => x !== id && !prior.includes(x)).slice(0, ORDER_PAIRS - prior.length);
    return {
        hero_ids: hero, game_mode: "normal", match_mode: "ranked", min_unix_timestamp: since,
        min_average_badge: group.min, max_average_badge: group.max,
        include_item_ids: [...prior, id],
        item_order: { each: [...prior.map((x) => `${x},${id}`), ...after.map((x) => `${id},${x}`)] },
    };

}


// The same-order usual time ({ usual, n, share } or null) of each of buys ([{ id, t }] big items in buy
// order). A failed or thin lookup gives null: no usual time rather than the mixed average.
// usual is those players' average buy time. Buy times run long to the right (a few very late buys pull
// the average up), so in 60 real ranked matches winners' items came about a minute before it. With
// `shares`, a second lookup counts those players who had the item by the buy's own time t
// (max_bought_at_s filters each player's buy of it): share 0.3 means 30% had it by then, so the buy
// was sooner than 70% of them. That fraction is fair where the average is not.
// want(i) limits the lookups to some of the buys (the others give null).
export async function orderTimes(api, { hero, buys, rivals, group, since, limit = 4, shares = false, want = () => true }) {

    const out = buys.map(() => null);
    let next = 0;
    const work = async () => {

        while(next < Math.min(buys.length, ORDER_ITEMS)) {

            const i = next++;
            if(!want(i))
                continue;
            const rows = await api.get("/v1/analytics/item-stats", orderQuery(hero, buys.slice(0, i).map((x) => x.id), buys[i].id, rivals, group, since)).catch(() => null);
            const r = Array.isArray(rows) ? rows.find((x) => x.item_id === buys[i].id) : null;
            if(!(r && r.matches >= ORDER_MIN && r.avg_buy_time_s))
                continue;
            out[i] = { usual: Math.round(r.avg_buy_time_s), n: r.matches, share: null };
            if(shares && buys[i].t != null) {

                const q = { ...orderQuery(hero, buys.slice(0, i).map((x) => x.id), buys[i].id, rivals, group, since), max_bought_at_s: Math.round(buys[i].t) };
                const by = await api.get("/v1/analytics/item-stats", q).catch(() => null);
                if(Array.isArray(by))
                    out[i].share = Math.min(1, (by.find((x) => x.item_id === buys[i].id)?.matches || 0) / r.matches);

            }

        }

    };
    await Promise.all(Array.from({ length: limit }, work));
    return out;

}


// orderTimes, then again for the items after any that came back thin, with the thin ones left out of
// the order. Each lookup asks for players who also bought every big item before it, so one pickup few
// players make (Berserker in an otherwise usual Warden build, on a real Eternus player) left every item
// after it without a baseline. A thin item keeps no time; an item found in an earlier round keeps the
// time it got. Each extra round leaves out one item, at most ORDER_RETRIES of them.
export const ORDER_RETRIES = 2;

export async function orderTimesKept(api, opts) {

    const out = opts.buys.map(() => null);
    const dropped = new Set();
    let ask = opts.buys.map((_, i) => i);
    for(let round = 0; round <= ORDER_RETRIES && ask.length; round++) {

        const keep = opts.buys.map((_, i) => i).filter((i) => !dropped.has(i));
        const pos = keep.filter((i) => ask.includes(i)).map((i) => keep.indexOf(i));
        const got = await orderTimes(api, { ...opts, buys: keep.map((i) => opts.buys[i]), want: (k) => pos.includes(k) });
        const thin = [];
        for(const k of pos)
            if(k < ORDER_ITEMS)
                got[k] ? (out[keep[k]] = got[k]) : thin.push(keep[k]);
        // the first thin item, when an item after it is missing too: the later ones may be thin only
        // because the order asked for it, so leave it out and ask for them again
        const drop = thin.sort((a, b) => a - b).find((i) => keep.some((j) => j > i && !out[j]));
        if(drop == null)
            break;
        dropped.add(drop);
        ask = keep.filter((j) => j > drop && !out[j]);

    }
    return out;

}


// The hero's usual big items at a rank group, soonest first (the rivals for orderQuery).
export function rivalsOf(general, hero, group) {

    return (general?.item_times?.[group.key]?.[hero] || []).slice().sort((a, b) => a[1] - b[1]).map((x) => x[0]);

}


// Per hero: [wins, matches] in each match length group.
function byLength(tables) {

    const out = {};
    tables.forEach((rows, i) => {

        for(const r of rows) {

            const a = (out[r.hero_id] ||= tables.map(() => [0, 0]));
            a[i] = [r.wins, r.matches];

        }

    });
    return out;

}


// Per hero, the last 28 days: { days: [day start unix...], heroes: {id: [[wins, matches] per day]} }.
function dailyTrend(rows) {

    // the bucket is the day's start, as unix seconds or as a date string
    const day = (b) => (typeof b === "number" ? b : Math.floor(Date.parse(b) / 1000));
    const days = [...new Set(rows.map((r) => day(r.bucket)))].filter(isFinite).sort((a, b) => a - b);
    const at = Object.fromEntries(days.map((d, i) => [d, i]));
    const heroes = {};
    for(const r of rows)
        if(at[day(r.bucket)] != null)
            (heroes[r.hero_id] ||= days.map(() => [0, 0]))[at[day(r.bucket)]] = [r.wins, r.matches];
    return { days, heroes };

}


// The newest patch post: title, date and its forum link.
function latestPatch(list) {

    const p = [...(list || [])].sort((a, b) => Date.parse(b.pub_date) - Date.parse(a.pub_date))[0];
    return p ? { title: p.title, t: Math.floor(Date.parse(p.pub_date) / 1000), link: p.link } : null;

}

// From item-stats bucketed by buy minute: the win rate of buyers before and after the item's
// median buy minute. The gap shows how much an item's win rate depends on when it was bought.
function itemTiming(rows) {
    const by = {};
    for(const r of rows) (by[r.item_id] ||= []).push(r);
    const out = {};
    for(const [id, rs] of Object.entries(by)) {
        rs.sort((a, b) => a.bucket - b.bucket);
        const total = rs.reduce((n, r) => n + r.matches, 0);
        if(total < 200) continue;
        let seen = 0, e = 0, ew = 0, l = 0, lw = 0;
        for(const r of rs) {
            if(seen < total / 2) { e += r.matches; ew += r.wins; }
            else { l += r.matches; lw += r.wins; }
            seen += r.matches;
        }
        if(e && l) out[id] = { wr_early: ew / e, wr_late: lw / l };
    }
    return out;
}

// ---------------------------------------------------------------- One full run
export async function buildSnapshot({ api, db, dlns, proDays = 7, backfillDays = 14, generalDays = 7, wiki, log = () => {} }) {
    const t0 = Date.now();
    log("Assets");
    const assets = await fetchAssets(api);
    log("Pro match database");
    if(wiki !== false)
        await addWikiArt(assets.items, { base: wiki || WIKI, log });
    const upd = await updateProDb(api, db, { dlnsIds: dlns.players.map((p) => p.account_id), days: proDays, backfillDays, log });
    log("Pro stats");
    const pro = computePro(db, assets, dlns.players);
    log("General stats");
    const general = await fetchGeneral(api, { days: generalDays, assets, log });
    return {
        version: 1,
        generated_at: Math.floor(Date.now() / 1000),
        took_s: Math.round((Date.now() - t0) / 1000),
        api_calls: api.calls(),
        source: "deadlock-api.com",
        pro_days: proDays,
        db: upd,
        assets,
        pro,
        general,
    };
}
