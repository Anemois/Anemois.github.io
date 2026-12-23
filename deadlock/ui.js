// Small shared pieces for the Deadlock pages: formatting, links, pictures, tables and tags.
// Every view builds HTML strings with these, so the pages can also be drawn in Node for tests.
import { itemTags } from "./caveats.js";
import { slug } from "./core.js";


export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const pct = (x, d = 1) => (x == null || !isFinite(x) ? "–" : (x * 100).toFixed(d) + "%");
export const num = (x, d = 0) => (x == null || !isFinite(x) ? "–" : Number(x).toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d }));
export const signed = (x, d = 1) => (x == null || !isFinite(x) ? "–" : (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(d));
// rounded to the second first, so 1259.7 s reads 21:00 and never 20:60
export const mmss = (s) => {

    if(s == null || !isFinite(s))
        return "–";
    const t = Math.round(s);
    return `${t < 0 ? "-" : ""}${Math.floor(Math.abs(t) / 60)}:${String(Math.abs(t) % 60).padStart(2, "0")}`;

};
export const day = (t) => new Date(t * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric" });
export const when = (t) => new Date(t * 1000).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });


// 43300 -> "43.3k", 1250000 -> "1.3M"
export function short(x) {

    if(x == null || !isFinite(x))
        return "–";
    const a = Math.abs(x);
    return a >= 1e6 ? (x / 1e6).toFixed(1) + "M" : a >= 1e4 ? (x / 1e3).toFixed(1) + "k" : a >= 1e3 ? (x / 1e3).toFixed(1) + "k" : String(Math.round(x));

}


export function ago(t) {

    const m = Math.round((Date.now() / 1000 - t) / 60);
    return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`;

}


// ------------------------------------------------------------ ranks and teams

export const RANKS = ["Obscurus", "Initiate", "Seeker", "Acolyte", "Sentinel", "Mystic", "Ritualist", "Emissary", "Oracle", "Phantom", "Ascendant", "Eternus"];
export const TEAMS = ["Hidden King", "Archmother"];
export const LANES = { 1: "Yellow", 4: "Blue", 6: "Green" };

// badge = tier * 10 + subrank
export const rankName = (badge) => (badge ? `${RANKS[Math.floor(badge / 10)] || "Rank"} ${badge % 10 || ""}`.trim() : "Unranked");


// The rank badge picture; no alt text, because the rank's name always stands next to it, and gone
// if it fails to load (a broken-picture box would sit over the score).
export function rankImg(badge, cls = "rank") {

    if(!(badge >= 11))
        return "";
    return img(`https://api.deadlock-api.com/v1/assets/ranks/${Math.floor(badge / 10)}/${badge % 10 || 1}/image?format=webp`, "", cls).replace("<img ", `<img onerror="this.remove()" `);

}


// ------------------------------------------------------------ links and pictures

export const img = (src, alt = "", cls = "") => (src && /^https:\/\//.test(src) ? `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" class="${cls}">` : "");

// An item's picture: the wiki's shop card art when the data job found one, else the API icon.
// If the wiki picture fails to load, the browser swaps in the API icon.
export function itemImg(it, alt = "", cls = "") {

    const ok = (u) => u && /^https:\/\//.test(u);
    if(!ok(it.art))
        return img(it.icon, alt, cls);
    const back = ok(it.icon) ? ` onerror="this.onerror=null;this.src='${esc(it.icon).replace(/'/g, "%27")}'"` : "";
    return `<img src="${esc(it.art)}" alt="${esc(alt)}" loading="lazy" class="art ${cls}"${back}>`;

}


// "#/heroes?rank=high&sort=wr" from a path and the query values that are set.
export function href(path, query = {}) {

    const q = new URLSearchParams();
    for(const [k, v] of Object.entries(query))
        if(v != null && v !== "")
            q.set(k, v);
    const s = q.toString();
    return "#/" + path + (s ? "?" + s : "");

}


// The hero and item helpers need the snapshot, so they are made per page load.
export function lookups(S) {

    // snapshots from before 2026-12-20 have no slugs
    for(const x of [...Object.values(S.assets.heroes), ...Object.values(S.assets.items)])
        x.slug ||= slug(x.name);
    const H = (id) => S.assets.heroes[id] || { name: `Hero ${id}`, icon: "", slug: String(id), abilities: [] };
    const I = (id) => S.assets.items[id] || { name: `Item ${id}`, icon: "", slot: "", slug: String(id) };
    const AB = (id) => S.assets.abilities?.[id] || { name: `Ability ${id}`, icon: "" };
    const heroBySlug = (s) => Object.keys(S.assets.heroes).map(Number).find((id) => H(id).slug === s || String(id) === s);
    const itemBySlug = (s) => Object.keys(S.assets.items).map(Number).find((id) => I(id).slug === s || String(id) === s);
    const heroLink = (id, extra = "") => `<a class="hero" href="${href("hero/" + H(id).slug)}">${img(H(id).icon, "")}<span>${esc(H(id).name)}</span>${extra}</a>`;
    const heroIcon = (id, cls = "") => `<a class="hico ${cls}" href="${href("hero/" + H(id).slug)}" title="${esc(H(id).name)}">${img(H(id).icon, H(id).name)}</a>`;
    const itemIcon = (id, note = "") => {

        const it = I(id);
        return `<a class="iico slot-${esc(it.slot)}" href="${href("item/" + it.slug)}" title="${esc(it.name + (note ? " · " + note : ""))}">${itemImg(it, it.name)}</a>`;

    };
    const itemLink = (id) => `<a class="item slot-${esc(I(id).slot)}" href="${href("item/" + I(id).slug)}">${itemImg(I(id))}<span>${esc(I(id).name)}</span></a>`;
    return { H, I, AB, heroBySlug, itemBySlug, heroLink, heroIcon, itemIcon, itemLink };

}


// ------------------------------------------------------------ numbers that judge

// Tiers from the win rate, pulled toward 50% for heroes with few games (see HELP.tiers).
export const TIERS = [["S+", 0.55], ["S", 0.53], ["A", 0.51], ["B", 0.49], ["C", 0.47], ["D", 0]];


export function tierOf(wins, matches) {

    const score = (wins + 250) / (matches + 500);
    return TIERS.find(([, min]) => score >= min)[0];

}


export const tierCls = (t) => "tier-" + t.replace("+", "p").toLowerCase();
export const tierBadge = (t) => `<span class="tier ${tierCls(t)}">${esc(t)}</span>`;

// up / down colouring around a baseline
export const tone = (x, base = 0.5, gap = 0.015) => (x == null ? "" : x >= base + gap ? "up" : x <= base - gap ? "down" : "");


// A bar that fills to frac of max.
export const bar = (frac, max = 1, cls = "") => `<span class="bar ${cls}"><i style="width:${Math.max(2, Math.min(100, (frac / (max || 1)) * 100)).toFixed(1)}%"></i></span>`;


// The "?" that opens a HELP popup.
export const help = (key, label = "?") => `<button class="help" type="button" data-pop="${esc(key)}" aria-label="What does this mean?">${esc(label)}</button>`;


// An item's warning tags; each opens its explanation.
export function tagHtml(name, stats = {}) {

    return itemTags(name, stats).map((t) => `<button type="button" class="tag tag-${t.k}" data-pop="${t.k}" title="${esc(t.why)}">${esc(t.t)}</button>`).join("");

}


// A page's tab row and what it opens, held together as one file folder (the row its tabs, the open
// one joined to the folder below; drawn as a folder only on the case wall, plain elsewhere).
export function folder(nav, inner) {

    return nav ? `${nav}<div class="dl-folder">${inner}</div>` : inner;

}


// Tabs that are plain links: [{k, label}], the current key, and a function key -> href.
export function tabs(list, current, link, cls = "") {

    return `<nav class="dl-tabs ${cls}">${list.map((t) => `<a href="${link(t.k)}"${String(t.k) === String(current) ? ' class="on" aria-current="true"' : ""}>${esc(t.label)}${t.n != null ? ` <small>${esc(t.n)}</small>` : ""}</a>`).join("")}</nav>`;

}


// A table that sorts by links in its header. cols: [{k, label, get, fmt, n (numeric), cls, title}].
// sort and dir come from the address; link(k, dir) gives the header's address.
export function sortTable({ cols, rows, sort, dir, link, rowAttr, cls = "" }) {

    const col = cols.find((c) => c.k === sort) || cols.find((c) => c.k === "default") || cols[0];
    const d = dir === "asc" ? 1 : -1;
    const sorted = [...rows].sort((a, b) => {

        const x = col.get(a), y = col.get(b);
        const v = typeof x === "string" ? String(x).localeCompare(y) : (x ?? -Infinity) - (y ?? -Infinity);
        return d * v;

    });
    const head = cols.map((c) => {

        if(!c.get || !link)
            return `<th class="${c.n ? "n" : ""}">${c.label}</th>`;
        const on = c.k === col.k;
        const next = on && d < 0 ? "asc" : "desc";
        return `<th class="${c.n ? "n " : ""}sort${on ? (d > 0 ? " asc" : " desc") : ""}"${c.title ? ` title="${esc(c.title)}"` : ""}><a href="${link(c.k, next)}">${c.label}</a></th>`;

    }).join("");
    const body = sorted.map((r) => `<tr${rowAttr ? " " + rowAttr(r) : ""}>${cols.map((c) => `<td class="${c.n ? "n " : ""}${c.cls ? c.cls(r) : ""}">${c.fmt ? c.fmt(r) : esc(c.get(r))}</td>`).join("")}</tr>`).join("");
    return `<div class="dl-scroll"><table class="dl-tbl ${cls}"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;

}


// A titled panel.
export const card = (title, body, extra = "", cls = "") => `<section class="dl-card ${cls}">${title ? `<header><h3>${title}</h3>${extra}</header>` : ""}${body}</section>`;
export const empty = (text) => `<p class="empty">${esc(text)}</p>`;
export const stat = (value, label, sub = "", cls = "") => `<div class="stat ${cls}"><span class="lbl">${label}</span><b>${value}</b>${sub ? `<span class="sub">${sub}</span>` : ""}</div>`;


// A small line chart in SVG: points [[x, y]], with an optional zero line and fill.
export function spark(points, { w = 240, h = 56, min, max, zero = null, cls = "" } = {}) {

    if(points.length < 2)
        return "";
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs);
    const y0 = min ?? Math.min(...ys, zero ?? Infinity), y1 = max ?? Math.max(...ys, zero ?? -Infinity);
    const X = (x) => ((x - x0) / (x1 - x0 || 1)) * w;
    const Y = (y) => h - ((y - y0) / (y1 - y0 || 1)) * h;
    const line = points.map((p, i) => `${i ? "L" : "M"}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join("");
    const z = zero != null ? `<line x1="0" x2="${w}" y1="${Y(zero).toFixed(1)}" y2="${Y(zero).toFixed(1)}" class="zero"/>` : "";
    return `<svg class="spark ${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${z}<path d="${line}"/></svg>`;

}
