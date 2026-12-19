// The Deadlock page. It reads the snapshot that GitHub Actions writes every hour to the
// "deadlock-data" branch (deadlock/compile.mjs). If that is missing or more than 2 hours old,
// it builds a smaller one live in the browser from deadlock-api.com (the API allows any site).
import { makeClient, buildSnapshot, RANK_GROUPS } from "./core.js";
import { guideFor } from "./guides.js";
import { FALLACIES, itemTags } from "./caveats.js";

{
    const $ = (id) => document.getElementById(id);
    const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    const pct = (x, d = 1) => (x == null || !isFinite(x) ? "–" : (x * 100).toFixed(d) + "%");
    const num = (x) => (x == null ? "–" : Number(x).toLocaleString("en-US"));
    const mmss = (s) => (s == null ? "–" : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`);
    const ago = (t) => {
        const m = Math.round((Date.now() / 1000 - t) / 60);
        return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`;
    };
    const when = (t) => new Date(t * 1000).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
    const logEl = $("log");
    const log = (s) => { logEl.textContent += s + "\n"; };
    const params = new URLSearchParams(location.search);
    const STALE_S = 2 * 3600;

    let S = null; // snapshot
    const ui = { cohort: "pro", hero: null, rank: "all", slot: "all", mu: null };

    // ------------------------------------------------------------ helpers
    const H = (id) => S.assets.heroes[id] || { name: `Hero ${id}`, icon: "" };
    const I = (id) => S.assets.items[id] || { name: `Item ${id}`, icon: "", slot: "" };
    const img = (src, alt, cls = "") => (src && /^https:\/\//.test(src) ? `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" class="${cls}">` : "");
    const heroCell = (id) => `<span class="hero">${img(H(id).icon, "")}<span>${esc(H(id).name)}</span></span>`;
    // Win rates are coloured against a baseline: 50% for all ranks, but the cohort's own
    // average in the pro section, because pros win most of their ranked games.
    let base = 0.5;
    const wrCls = (x) => (x >= base + 0.02 ? "up" : x <= base - 0.02 ? "down" : "");
    const bar = (frac, max) => `<span class="bar"><i style="width:${Math.max(2, Math.min(100, (frac / (max || 1)) * 100)).toFixed(1)}%"></i></span>`;
    function seg(el, key, cb) {
        el.addEventListener("click", (e) => {
            const b = e.target.closest("button");
            if(!b) return;
            for(const x of el.querySelectorAll("button")) x.setAttribute("aria-selected", x === b);
            ui[key] = b.dataset.k;
            cb();
        });
    }

    // ------------------------------------------------------------ PRO
    // The share of games the cohort's players won.
    function proBase(c) {

        const wins = c.heroes.reduce((n, h) => n + h.wins, 0);
        return c.player_games ? wins / c.player_games : 0.5;

    }


    function renderPro() {
        const c = S.pro.cohorts[ui.cohort];
        const w = S.pro.window;
        base = proBase(c);
        $("pro-note").textContent = c.matches
            ? `${c.label}: ranked matches from ${when(w.from)} to ${when(w.to)}. These players win ${pct(base)} of their games, so green and red here mean above or below that, not 50%. Small samples move a lot, so check the games column.`
            : `No ${c.label} matches in the database yet.`;
        $("pro-kpis").innerHTML = [
            [num(c.matches), "pro matches"],
            [num(c.players), "pro accounts seen"],
            [num(c.player_games), "pro hero picks"],
            [c.heroes[0] ? esc(H(c.heroes[0].hero_id).name) : "–", "most picked hero"],
        ].map(([b, s]) => `<div class="kpi"><b>${b}</b><span>${s}</span></div>`).join("");

        const max = Math.max(...c.heroes.map((h) => h.pick_share), 0.0001);
        $("pro-heroes").innerHTML =
            `<thead><tr><th>Hero</th><th>Pick share</th><th class="n">Win</th><th class="n">KDA</th><th class="n">Games</th></tr></thead><tbody>` +
            c.heroes.map((h) => `<tr class="click${h.hero_id == ui.hero ? " on" : ""}" data-h="${h.hero_id}" tabindex="0"><td>${heroCell(h.hero_id)}</td><td>${bar(h.pick_share, max)}${pct(h.pick_share)}</td><td class="n wr ${wrCls(h.win_rate)}">${pct(h.win_rate)}</td><td class="n">${h.kda.toFixed(2)}</td><td class="n">${num(h.games)}</td></tr>`).join("") +
            `</tbody>`;
        if(!ui.hero || !c.builds[ui.hero]) ui.hero = c.heroes.find((h) => c.builds[h.hero_id])?.hero_id ?? null;
        renderBuild();

        const imax = Math.max(...c.items.map((i) => i.buy_rate), 0.0001);
        $("pro-items").innerHTML = c.items.length
            ? `<div class="rows">${c.items.slice(0, 12).map((i) => `<div class="row"><span class="lab" title="${esc(I(i.item_id).desc || "")}">${img(I(i.item_id).icon, "")}<span>${esc(I(i.item_id).name)}</span>${tagHtml(I(i.item_id).name, {})}</span><span class="val">${pct(i.buy_rate, 0)} bought · <span class="${wrCls(i.win_rate)}">${pct(i.win_rate)}</span> win</span><span class="track"><i style="width:${((i.buy_rate / imax) * 100).toFixed(1)}%"></i></span></div>`).join("")}</div>`
            : `<p class="empty">No item data yet.</p>`;

        $("pro-duos").innerHTML = c.duos.length
            ? `<div class="rows">${c.duos.slice(0, 12).map((d) => `<div class="row"><span class="lab">${img(H(d.heroes[0]).icon, "")}${img(H(d.heroes[1]).icon, "")}<span>${esc(H(d.heroes[0]).name)} + ${esc(H(d.heroes[1]).name)}</span></span><span class="val">${num(d.games)} games · <span class="${wrCls(d.win_rate)}">${pct(d.win_rate)}</span></span></div>`).join("")}</div>`
            : `<p class="empty">Not enough games yet.</p>`;

        const ps = S.pro.players.filter((p) => (ui.cohort === "e6" ? p.e6 : ui.cohort === "dlns" ? p.dlns : true)).slice(0, 15);
        $("pro-players").innerHTML =
            `<thead><tr><th>Player</th><th>Top heroes</th><th class="n">Games</th><th class="n">Win</th></tr></thead><tbody>` +
            ps.map((p) => `<tr><td>${esc(p.name || "Account " + p.account_id)}${p.dlns ? '<span class="tag">DLNS</span>' : ""}${p.e6 ? '<span class="tag">E6</span>' : ""}</td><td><span class="hero">${p.heroes.map(([h]) => img(H(h).icon, H(h).name)).join("")}</span></td><td class="n">${num(p.games)}</td><td class="n">${pct(p.wins / p.games, 0)}</td></tr>`).join("") +
            `</tbody>`;

        const dl = ui.cohort === "dlns", e6 = ui.cohort === "e6";
        $("pro-recent").innerHTML = S.pro.recent.slice(0, 12).map((m) => {
            const team = (t, i) => `<div class="team ${m.win === (i ? "Team1" : "Team0") ? "win" : ""}">${t.map((p) => img(H(p.h).icon, `${H(p.h).name}${p.name ? " (" + p.name + ")" : ""} ${p.k}/${p.de}/${p.as}`, (dl ? p.dl : e6 ? p.e6 : p.dl || p.e6) ? "pro" : "")).join("")}</div>`;
            const pros = m.teams.flat().filter((p) => p.name).map((p) => p.name);
            return `<div class="match"><div><div>${when(m.t)}</div><div class="t">${mmss(m.d)}${pros.length ? " · " + esc(pros.slice(0, 3).join(", ")) : ""}</div></div>${team(m.teams[0], 0)}${team(m.teams[1], 1)}</div>`;
        }).join("") || `<p class="empty">No pro matches yet.</p>`;
    }

    // The build as pros play it: the order they finish items in, when they hit their power
    // spikes, and hand-written notes on why the items fit the hero. No phase percentages:
    // those mostly measure how long games lasted.
    function renderBuild() {

        const c = S.pro.cohorts[ui.cohort];
        base = proBase(c);
        for(const tr of $("pro-heroes").querySelectorAll("tr[data-h]")) tr.classList.toggle("on", tr.dataset.h == ui.hero);
        const b = c.builds[ui.hero];
        if(!b) {

            $("build-title").textContent = "Pro build";
            $("build").innerHTML = `<p class="empty">Pick a hero with at least 5 pro games.</p>`;
            return;

        }

        const name = H(ui.hero).name;
        const guide = guideFor(name);
        const why = (id) => guide?.items?.[I(id).name] || "";
        $("build-title").textContent = `${name}: pro build`;

        // one item in the path: name, usual finish time, and why it is there
        const step = (i) => {

            const it = I(i.item_id);
            const note = why(i.item_id);
            return `<li class="step slot-${esc(it.slot)}" title="${esc(it.desc || "")}">${img(it.icon, "")}<span class="step-main"><b>${esc(it.name)}</b> <span class="dl-dim">~${mmss(i.buy_s)}</span>${note ? `<span class="step-why">${esc(note)}</span>` : ""}</span></li>`;

        };
        const phase = (title, from, to) => {

            const list = (b.path || []).filter((i) => i.buy_s >= from && i.buy_s < to);
            return list.length ? `<h4 class="hint">${title}</h4><ol class="path">${list.map(step).join("")}</ol>` : "";

        };
        const sp = b.spikes || {};
        const spikeLine = [
            sp.weapon != null && `weapon investment reaches 4.8k souls (the big weapon damage step) around ${mmss(sp.weapon)}`,
            sp.spirit != null && `spirit investment reaches 4.8k (the big spirit power step) around ${mmss(sp.spirit)}`,
            sp.vitality != null && `vitality investment reaches 4.8k (the big health step) around ${mmss(sp.vitality)}`,
            sp.t4 != null && `the first 6.4k item lands around ${mmss(sp.t4)}`,
        ].filter(Boolean);

        $("build").innerHTML =
            `<p class="hint">From ${num(b.games)} pro games on ${esc(name)}. Times are when pros usually finish each item; hover an item for what it does.</p>` +
            (guide ? `<p class="plan">${esc(guide.plan)}</p>` : "") +
            phase("Laning (first 10 minutes)", 0, 600) +
            phase("Core (10 to 22 minutes)", 600, 1320) +
            phase("Late", 1320, 1e9) +
            (b.situational?.length ? `<h4 class="hint">Situational: bought against the right enemy</h4><div class="chips">${b.situational.map((i) => `<span class="chip slot-${esc(I(i.item_id).slot)}" title="${esc(why(i.item_id) || I(i.item_id).desc || "")}">${img(I(i.item_id).icon, "")}${esc(I(i.item_id).name)}</span>`).join("")}</div>` : "") +
            `<h4 class="hint">Power spikes</h4><ul class="spikes">` +
            (spikeLine.length ? `<li>In pro games, ${esc(spikeLine.join("; "))} (approximate).</li>` : "") +
            (guide ? guide.spikes.map((x) => `<li>${esc(x)}</li>`).join("") : "") +
            `</ul>` +
            (guide
                ? `<div class="dl-grid2 sw"><div><h4 class="hint">Strong at</h4><ul>${guide.strong.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div><div><h4 class="hint">Weak to</h4><ul>${guide.weak.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div></div>` +
                  `<p class="hint">Hardest opponents: ${esc(guide.against)}</p>` +
                  `<p class="hint">Notes from <a href="${esc(guide.source)}">${esc(new URL(guide.source).hostname)}</a>, written for the ${esc(guide.patch)} patch${guide.outdated ? ", which is older than the current balance patch, so some of it may no longer hold" : ""}.</p>`
                : `<p class="hint">No hand-written notes for ${esc(name)} yet, so this shows only the pro data.</p>`);

    }


    // ------------------------------------------------------------ GENERAL
    function renderGeneral() {

        base = 0.5;
        const G = S.general;
        const g = G.groups[ui.rank];
        $("gen-note").textContent = `Ranked matches from ${when(G.window.from)} to ${when(G.window.to)}, ${num(Math.round(g.player_rows / 12))} matches in this rank range.`;
        const bans = Object.fromEntries(G.bans.map((b) => [b.hero_id, b.ban_rate]));
        const heroes = g.heroes.filter((h) => S.assets.heroes[h.hero_id]);
        const max = Math.max(...heroes.map((h) => h.pick_rate || 0), 0.0001);
        $("gen-heroes").innerHTML =
            `<thead><tr><th>Hero</th><th class="n">Win</th><th>Pick rate</th><th class="n">Ban</th><th class="n">KDA</th></tr></thead><tbody>` +
            heroes.map((h) => `<tr class="click" data-h="${h.hero_id}" tabindex="0"><td>${heroCell(h.hero_id)}</td><td class="n wr ${wrCls(h.win_rate)}">${pct(h.win_rate)}</td><td>${bar(h.pick_rate, max)}${pct(h.pick_rate)}</td><td class="n">${pct(bans[h.hero_id])}</td><td class="n">${h.kda.toFixed(2)}</td></tr>`).join("") +
            `</tbody>`;
        renderItems();
        renderMatchups();
    }

    function renderItems() {
        base = 0.5;
        const G = S.general;
        const floor = G.item_scale * 0.01;
        const list = G.items.filter((i) => S.assets.items[i.item_id] && i.matches >= floor && (ui.slot === "all" || I(i.item_id).slot === ui.slot)).sort((a, b) => b.win_rate - a.win_rate).slice(0, 25);
        $("gen-items").innerHTML =
            `<thead><tr><th>Item</th><th class="n">Tier</th><th class="n">Win</th><th class="n">Early vs late buyers</th><th class="n">Games</th><th class="n">Usual buy</th></tr></thead><tbody>` +
            list.map((i) => `<tr><td class="slot-${esc(I(i.item_id).slot)}" title="${esc(I(i.item_id).desc || "")}"><span class="hero">${img(I(i.item_id).icon, "")}<span>${esc(I(i.item_id).name)}</span></span>${tagHtml(I(i.item_id).name, i)}</td><td class="n">${esc(I(i.item_id).tier)}</td><td class="n ${wrCls(i.win_rate)}">${pct(i.win_rate)}</td><td class="n">${i.wr_early != null ? `${pct(i.wr_early, 0)} → ${pct(i.wr_late, 0)}` : "–"}</td><td class="n">${num(i.matches)}</td><td class="n">${mmss(i.avg_buy_s)}</td></tr>`).join("") +
            `</tbody>`;
    }

    function renderMatchups() {
        base = 0.5;
        const G = S.general;
        const hid = Number(ui.mu);
        $("mu-title").textContent = `${H(hid).name}: matchups in Ascendant and Eternus lobbies`;
        // Matchups are judged against what both heroes' overall win rates predict, so heroes
        // that simply win a lot don't show up as everyone's counter.
        const wr = highWinRates();
        const own = wr[hid] ?? 0.5;
        const vs = G.counters.filter((c) => c.hero_id === hid && c.enemy_hero_id !== hid && S.assets.heroes[c.enemy_hero_id])
            .map((c) => ({ ...c, edge: c.win_rate - (own - (wr[c.enemy_hero_id] ?? 0.5) + 0.5) }))
            .sort((a, b) => b.edge - a.edge);
        const syn = G.synergies.filter((s) => (s.hero_id1 === hid || s.hero_id2 === hid)).map((s) => ({ other: s.hero_id1 === hid ? s.hero_id2 : s.hero_id1, ...s }))
            .filter((s) => S.assets.heroes[s.other])
            .map((s) => ({ ...s, edge: s.win_rate - (own + (wr[s.other] ?? 0.5) - 0.5) }))
            .sort((a, b) => b.edge - a.edge);
        const signed = (x) => (x >= 0 ? "+" : "") + (x * 100).toFixed(1);
        const list = (rows, key) => `<div class="rows">${rows.map((r) => `<div class="row"><span class="lab">${img(H(r[key]).icon, "")}<span>${esc(H(r[key]).name)}</span></span><span class="val">${pct(r.win_rate)} · <span class="${r.edge > 0.01 ? "up" : r.edge < -0.01 ? "down" : ""}">${signed(r.edge)} vs expected</span> · ${num(r.matches)} games</span></div>`).join("")}</div>`;
        $("matchups").innerHTML = vs.length || syn.length
            ? `<h4 class="hint">Easiest opponents</h4>${list(vs.slice(0, 4), "enemy_hero_id")}<h4 class="hint">Hardest opponents</h4>${list(vs.slice(-4).reverse(), "enemy_hero_id")}<h4 class="hint">Best teammates</h4>${list(syn.slice(0, 4), "other")}`
            : `<p class="empty">Not enough games for this hero.</p>`;
    }

    // Win rate per hero in Ascendant and Eternus lobbies, where the matchup data comes from.
    function highWinRates() {

        const out = {};
        const acc = {};
        for(const k of ["high", "eternus"])
            for(const h of S.general.groups[k].heroes) {

                const a = (acc[h.hero_id] ||= [0, 0]);
                a[0] += h.wins;
                a[1] += h.matches;

            }
        for(const [id, [w, m]] of Object.entries(acc)) out[id] = m ? w / m : 0.5;
        return out;

    }


    // Small labels that warn when an item's win rate is likely misleading (see caveats.js).
    function tagHtml(name, stats) {

        return itemTags(name, stats).map((t) => `<span class="tag tag-${t.k}" title="${esc(t.why)}">${esc(t.t)}</span>`).join("");

    }


    function renderCaveats() {

        $("caveats").innerHTML = FALLACIES.map((f) => `<li><b>${esc(f.title)}.</b> ${esc(f.text)} <span class="dl-dim">${esc(f.instead)}</span></li>`).join("");

    }


    // ------------------------------------------------------------ wiring
    function renderAll() {
        $("fresh").textContent = `Updated ${ago(S.generated_at)} (${new Date(S.generated_at * 1000).toLocaleString()}). New matches are pulled every hour.`;
        if(!ui.mu) ui.mu = S.general.groups.all.heroes[0]?.hero_id;
        // The picker lists heroes that have all-rank games (plus active ones, for an empty week).
        const played = new Set(S.general.groups.all.heroes.map((h) => h.hero_id));
        const heroIds = Object.keys(S.assets.heroes).map(Number).filter((id) => played.has(id) || S.assets.heroes[id].active).sort((a, b) => H(a).name.localeCompare(H(b).name));
        $("mu-hero").innerHTML = heroIds.map((id) => `<option value="${id}"${id == ui.mu ? " selected" : ""}>${esc(H(id).name)}</option>`).join("");
        renderPro();
        renderGeneral();
        renderCaveats();
    }

    $("rank").innerHTML = RANK_GROUPS.map((g) => `<option value="${g.key}">${esc(g.label)}</option>`).join("");
    $("rank").addEventListener("change", (e) => { ui.rank = e.target.value; renderGeneral(); });
    $("mu-hero").addEventListener("change", (e) => { ui.mu = e.target.value; renderMatchups(); });
    seg($("cohort"), "cohort", renderPro);
    seg($("slot"), "slot", renderItems);
    const pickHero = (e) => {
        const tr = e.target.closest("tr[data-h]");
        if(!tr || (e.type === "keydown" && e.key !== "Enter" && e.key !== " ")) return;
        if(e.type === "keydown") e.preventDefault();
        if(e.currentTarget.id === "pro-heroes") { ui.hero = tr.dataset.h; renderBuild(); }
        else { ui.mu = tr.dataset.h; $("mu-hero").value = ui.mu; renderMatchups(); $("matchups").scrollIntoView({ block: "nearest" }); }
    };
    for(const id of ["pro-heroes", "gen-heroes"]) { $(id).addEventListener("click", pickHero); $(id).addEventListener("keydown", pickHero); }

    // ------------------------------------------------------------ loading
    // The hourly snapshot on GitHub first (?h= changes each hour so no cache serves an old one),
    // then a local data/ folder (dev/deadlock/smoke.mjs, or a copy next to the page).
    const SOURCES = [
        "https://raw.githubusercontent.com/Anemois/Anemois.github.io/deadlock-data/snapshot.json?h=" + Math.floor(Date.now() / 3.6e6),
        "./data/snapshot.json",
    ];

    async function fromFile() {
        let best = null;
        for(const url of params.get("data") ? [params.get("data")] : SOURCES) {
            try {
                const r = await fetch(url, { cache: "no-cache" });
                if(!r.ok) throw new Error("HTTP " + r.status);
                const s = await r.json();
                if(!best || s.generated_at > best.generated_at) best = s;
            } catch(e) {
                log(`No snapshot at ${url.split("?")[0]} (${e.message || e}).`);
            }
        }
        return best;
    }
    function cached() {
        try { return JSON.parse(localStorage.getItem("dl-live-snapshot") || "null"); } catch { return null; }
    }
    async function live() {
        $("fresh").textContent = "Pulling fresh matches from deadlock-api.com. This takes about a minute the first time…";
        $("log-box").open = true;
        const api = makeClient({ base: params.get("api") || undefined, log });
        const dlns = await (await fetch("./dlns-players.json")).json();
        // The browser keeps a smaller pro window than the hourly compiler (2 days, no saved database).
        const snap = await buildSnapshot({ api, db: { matches: {}, cursor: {} }, dlns, proDays: 2, generalDays: 7, log });
        snap.live = true;
        try { localStorage.setItem("dl-live-snapshot", JSON.stringify(snap)); } catch {}
        return snap;
    }

    async function load() {
        const now = Date.now() / 1000;
        let s = await fromFile();
        if(!s || now - s.generated_at > STALE_S) {
            const c = cached();
            if(c && (!s || c.generated_at > s.generated_at)) s = c;
        }
        if(s) { S = s; renderAll(); }
        if(!s || now - s.generated_at > STALE_S) {
            try { S = await live(); renderAll(); $("log-box").open = false; }
            catch(e) { log("Live pull failed: " + e.message); if(!S) $("fresh").textContent = "Could not reach deadlock-api.com. Try again in a few minutes."; }
        }
    }
    load();
    setInterval(load, 3600 * 1000); // re-check every hour while the page is open
}
