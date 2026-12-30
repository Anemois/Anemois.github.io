// What is written in the patch notes of index.html (notes.js): every patch by its day, and the one that is open on a sheet, sorted by whom it changes.
// Data in (data/patches.js, data/patchnotes.js), HTML out.

import { esc, num } from "./file/parts.js";
import { patchAddress, dayOf, nameOf } from "../data/patches.js";

// a patch that changes more than so many heroes and items has all of them in a row at its top, to go to
const MANY = 12;

const day = (t, more = {}) => new Date(t * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", ...more });
const changes = (n) => `${num(n)} change${n === 1 ? "" : "s"}`;
const count = (n, what) => (n ? `${num(n)} ${what}${n === 1 ? "" : what.endsWith("o") ? "es" : "s"}` : "");
const listed = (all) => (all.length < 2 ? all.join("") : `${all.slice(0, -1).join(", ")} and ${all.at(-1)}`);
const slot = (g) => `${g.kind}-${g.id ?? (g.name || "all").toLowerCase().replace(/\W+/g, "-")}`;
// (a hero newer than our pictures has the game's own, an item newer than the shop's its small white mark)
const picture = (g, look) => (g.kind === "hero" ? `<img class="hero" src="./web/heroes/${esc(g.slug)}.avif" data-else="${esc(look.hero(g.id).card || look.hero(g.id).icon)}" alt="" width="136" height="185" loading="lazy" decoding="async">`
    : g.kind === "item" ? `<img src="./web/items/${esc(g.slug)}.webp" data-else="${esc(look.item(g.id).icon || "")}" alt="" width="128" height="128" loading="lazy" decoding="async">` : "");


export const notesTitle = (p) => `What changed${p ? ` <em>on ${day(dayOf(p))}${new Date(dayOf(p) * 1000).getFullYear() === new Date().getFullYear() ? "" : `, ${new Date(dayOf(p) * 1000).getFullYear()}`}</em>` : ""}`;

// every patch, the newest first: its day, its name, how much it changes
export const patchList = (list, open) => list.map((p, i) => {

    const at = dayOf(p), year = new Date(at * 1000).getFullYear();
    return `<li><a href="${patchAddress({ p: i })}" data-p="${i}"${i === open ? ` aria-current="page"` : ""}${p.n ? "" : ` class="news"`}><b>${day(at)}${year === new Date().getFullYear() ? "" : ` <small>${year}</small>`}</b><span>${esc(nameOf(p))}</span><small>${p.n ? (p.cut ? `${changes(p.n)} or more` : changes(p.n)) : "News"}</small></a></li>`;

}).join("");


// the new value stands out: "from 6.5m to 6.4m"
const words = (text) => esc(text).replace(/\b(from .+? to )((?:&quot;.*?&quot;|[^\s,;()]+(?: \([^)]*\))?))/, "$1<b>$2</b>");

// `rest`: what the changes that belong to nobody are called
function group(g, look, i, rest) {

    const name = g.kind === "rest" ? esc(g.name || rest) : `<a href="#/${g.kind}/${encodeURIComponent(g.slug)}">${esc(g.name)}</a>`;
    return `<section class="nt-group" id="nt-${slot(g)}" style="order:${i}" tabindex="-1">${picture(g, look)}<div><h4>${name}</h4>${g.parts.map((p) => `${p.name ? `<h5>${esc(p.name)}</h5>` : ""}<ul>${p.lines.map((l) => `<li>${words(l.text)}${l.more.length ? `<ul>${l.more.map((x) => `<li>${words(x)}</li>`).join("")}</ul>` : ""}</li>`).join("")}</ul>`).join("")}</div></section>`;

}


// Groups in two columns, each into the one that is shorter so far, so they are read across, the first ones at the top. On one column (css/notes.css) they
// stand in their own order
function columns(groups, look, rest) {

    const high = [0, 0], cols = [[], []];
    groups.forEach((g, i) => {

        const to = high[1] < high[0] ? 1 : 0;
        high[to] += 3 + g.parts.reduce((n, p) => n + (p.name ? 1 : 0) + p.lines.reduce((m, l) => m + [l.text, ...l.more].reduce((k, x) => k + Math.ceil(x.length / 62), 0), 0), 0);
        cols[to].push(group(g, look, i, rest));

    });
    return `<div class="nt-cols">${cols.map((c) => `<div>${c.join("")}</div>`).join("")}</div>`;

}


// The sheet: `p` from the list, `sorted` from sortPatch, null while its lines are on their way; `look`: the lookups
export function patchSheet(p, sorted, look) {

    const source = p.link ? `<a href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">${/steam/.test(p.link) ? "Steam" : "the game's forum"}</a>` : "";
    const top = (what) => `<header class="nt-top">${p.n && !p.cut ? `<strong>${num(p.n)}</strong>` : ""}<div><h3><span>${esc(nameOf(p))}</span></h3><p>${what}</p></div></header>`;
    if(!sorted)
        return top("Bringing its lines…");
    const { heroes, items, rest } = sorted, general = rest.reduce((n, g) => n + g.n, 0), who = [...heroes, ...items], others = who.length ? "The rest of the game" : "The game";
    // (some posts say their own name again)
    const story = sorted.story.filter((l) => l.replace(/:$/, "") !== nameOf(p));
    const all = listed([count(heroes.length, "hero"), count(items.length, "item"), general ? (who.length ? "the rest of the game" : "the game") : ""].filter(Boolean));
    // (what is only news has its story, and a patch the beginning that the list has)
    const said = p.n ? `${p.cut ? "The first changes only," : `change${p.n === 1 ? "" : "s"}`} to ${all}. ${p.cut ? "All of them are on" : "Word for word on"} ${source}` : `News, not a list of changes. ${source ? `On ${source}` : ""}`;
    const index = who.length > MANY ? `<nav class="nt-index" aria-label="Whom it changes">${who.map((g) => `<button type="button" data-to="${slot(g)}" title="${esc(g.name)}" aria-label="${esc(`${g.name}, ${changes(g.n)}`)}">${picture(g, look)}<b>${g.n}</b></button>`).join("")}` +
        rest.map((g) => `<button type="button" class="word" data-to="${slot(g)}">${esc(g.name || others)} <b>${g.n}</b></button>`).join("") + `</nav>` : "";
    // what changes for everybody comes first where it is most of the patch
    const groups = general > p.n / 2 ? [...rest, ...who] : [...who, ...rest];
    return top(said) + index + (story.length && !p.cut ? `<div class="nt-story">${story.map((l) => `<p${l.length < 50 ? ` class="title"` : ""}>${esc(l)}</p>`).join("")}</div>` : "") + (groups.length ? columns(groups, look, others) : "");

}
