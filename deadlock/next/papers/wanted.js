// The wanted wall's papers: a poster for each of the first nine on the ladder (rank, name, the heroes
// they are seen on), the list of the rest pinned beside them, and the switches for the region and the
// hero. Data in (data/wanted.js), HTML out; no 3D.

import { esc, num } from "./file/parts.js";
import { print } from "./hero/card.js";
import { REGIONS, PAGE, wantedAddress } from "../data/wanted.js";


// a name links to the player's file only when the API found exactly one account
const who = (r) => (r.id ? `<a href="#/player/${r.id}">${esc(r.name)}</a>` : esc(r.name));
const shared = (r) => (r.shared ? `<small class="wt-shared">${r.shared} accounts share this name</small>` : "");
const initials = (name) => esc(String(name).split(/[\s&-]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase());


// a hero's face: their picture, with their initials under it for when it doesn't load
function face(H, id) {

    const h = H(id);
    return `<i class="wt-face" title="${esc(h.name)}">${print(h.icon)}<b aria-hidden="true">${initials(h.name)}</b></i>`;

}


// The poster for row `r`, the `n`th on the wall (0 the biggest). `where`: the region's name, and the hero's.
export function posterHtml(r, n, { H, where }) {

    const top = r.heroes[0];
    const seen = r.heroes.map((id) => esc(H(id).name)).join(", ");
    const tag = r.id ? "a" : "div";
    const href = r.id ? ` href="#/player/${r.id}"` : "";
    return `<${tag} class="wt-poster${n === 0 ? " first" : n < 3 ? " second" : ""}"${href} aria-label="Number ${num(r.rank)} on the ${esc(where)} ladder: ${esc(r.name)}${r.shared ? `, ${r.shared} accounts share this name` : ""}">` +
        `<span class="wt-head" aria-hidden="true">Wanted</span>` +
        `<span class="wt-photo">${top != null ? face(H, top) : `<i class="wt-face"><b aria-hidden="true">${initials(r.name)}</b></i>`}<span class="wt-no">No. ${num(r.rank)}</span></span>` +
        `<b class="wt-name">${esc(r.name)}${r.dlns ? ' <span class="tag">DLNS</span>' : ""}</b>` +
        (seen ? `<span class="wt-seen">Seen as ${seen}</span>` : "") + shared(r) +
        `<span class="wt-faces" aria-hidden="true">${r.heroes.slice(1).map((id) => face(H, id)).join("")}</span></${tag}>`;

}


// the list of the page's ranks, pinned beside the posters, and its pager
export function wantedList(W, state, { H, where }) {

    const at = (extra) => wantedAddress({ ...state, ...extra });
    if(W.error)
        return `<p class="nothing" role="status">The ladder couldn't be read (${esc(W.error)}). <button class="retry" type="button">Ask again</button></p>`;
    if(!W.total)
        return `<p class="nothing" role="status">Nobody is on the ${esc(where)} ladder${W.hero != null ? ` for ${esc(H(W.hero).name)}` : ""} right now.</p>`;
    const rows = W.rows.map((r) => `<tr${r.rank <= 9 ? ' class="hung"' : ""}><td class="n">${num(r.rank)}</td>` +
        `<th scope="row">${who(r)}${r.dlns ? ' <span class="tag">DLNS</span>' : ""}${shared(r)}</th>` +
        `<td class="hs">${r.heroes.map((id) => face(H, id)).join("")}<span class="sr-only">${r.heroes.map((id) => esc(H(id).name)).join(", ")}</span></td></tr>`).join("");
    // one row: the page before, every page in a list, the page after
    const span = (i) => `${i * PAGE + 1}–${Math.min(W.total, (i + 1) * PAGE)}`;
    const step = (i, text) => (i >= 0 && i < W.pages ? `<a href="${at({ page: i })}">${text(span(i))}</a>` : "<span></span>");
    const pager = W.pages > 1 ? `<nav class="wt-pages" aria-label="Pages of the ladder">${step(W.page - 1, (s) => `‹ ${s}`)}` +
        `<select aria-label="Ranks shown">${Array.from({ length: W.pages }, (_, i) => `<option value="${at({ page: i })}"${i === W.page ? " selected" : ""}>${span(i)}</option>`).join("")}</select>` +
        `${step(W.page + 1, (s) => `${s} ›`)}</nav>` : "";
    const key = W.rows.some((r) => r.dlns) ? `<p class="wt-key"><span class="tag">DLNS</span> has played in the Night Shift tournament</p>` : "";
    return `<header class="wt-title"><h3>Most wanted · ${esc(where)}</h3><small>top ${num(W.total)}</small></header>${key}${pager}` +
        `<table class="wt-table"><thead><tr><th class="n" scope="col">#</th><th scope="col">Player</th><th scope="col">Top heroes</th></tr></thead><tbody>${rows}</tbody></table>${W.pages > 1 ? pager.replace('aria-label="Pages of the ladder"', 'aria-label="Pages of the ladder, again"') : ""}`;

}


// the region switches and the hero picker
export function wantedKeys(state, { L, hero }) {

    const at = (extra) => wantedAddress({ ...state, page: 0, ...extra });
    const regions = REGIONS.map((r) => `<a href="${at({ region: r.k })}"${r.k === state.region ? ' aria-current="page"' : ""}>${esc(r.label)}</a>`).join("");
    const ids = L.heroIds().filter((id) => L.hero(id).active !== false).sort((a, b) => L.hero(a).name.localeCompare(L.hero(b).name));
    const options = `<option value="${at({ hero: null })}">All heroes</option>` +
        ids.map((id) => `<option value="${at({ hero: L.hero(id).slug })}"${id === hero ? " selected" : ""}>${esc(L.hero(id).name)}</option>`).join("");
    return `<nav class="wt-regions" aria-label="Region">${regions}</nav>` +
        `<label class="wt-hero"><span class="sr-only">Ladder for a hero</span><select>${options}</select></label>`;

}


// what the wall's sign says: the region, and the hero when one is picked
export const wantedWhere = (state, W, H) => (REGIONS.find((r) => r.k === state.region)?.label || state.region) + (W?.hero != null ? ` · ${H(W.hero).name}` : "");
