// What is written on the wanted wall of index.html (ladder.js). Data in, HTML out.

import { esc, num } from "./file/parts.js";
import { REGIONS, wantedAddress } from "../data/wanted.js";
import { blank, length, hrefOf } from "../data/ladder.js";

const labelOf = (k) => REGIONS.find((r) => r.k === k).label;
const nameOf = (r) => (blank(r.name) ? "No visible name" : r.name);
// a name in any script, on its own: one written from right to left leaves the rest of its line alone
const name = (r) => `<bdi${blank(r.name) ? ` class="none"` : ""}>${esc(nameOf(r))}</bdi>`;
const accounts = (r) => `${num(r.shared)} accounts`;
// small, beside a name: a tournament player, or that this name leads to more than one
const note = (r) => (r.dlns ? "Night Shift" : r.id || !r.shared ? "" : `${num(r.shared)} by this name`);
const names = (r, H) => r.heroes.map((id) => H(id).name);
const said = (r, H) => esc(`${num(r.rank)}, ${nameOf(r)}${note(r) ? `, ${note(r)}` : ""}${r.heroes.length ? `, plays ${names(r, H).join(", ")}` : ""}`);
// (a picture is asked for when it comes into view: `data-src`; a hero newer than our pictures has the game's own)
const picture = (id, H, folder = "") => `<img alt="" width="${folder ? 280 : 136}" height="${folder ? 380 : 185}" decoding="async" draggable="false" data-src="./web/heroes/${folder}${esc(H(id).slug)}.${folder ? "webp" : "avif"}" data-else="${esc(H(id).card || H(id).icon)}">`;


export const ladderTitle = (state, hero) => `Who leads <em>${labelOf(state.region)}${hero ? ` on ${esc(hero.name)}` : ""}</em>`;
export const regionTabs = (state) => REGIONS.map((r) => `<a href="${esc(wantedAddress({ region: r.k, hero: state.hero }))}" data-region="${r.k}"${r.k === state.region ? ` aria-current="true"` : ""}${/ /.test(r.label) ? ` aria-label="${r.label}"` : ""}>${r.label.replace(/^(\w)(\w+)(?= )/, "$1<span>$2</span>")}</a>`).join("");
export const heroChoice = (slug, heroes) => `<option value="">All heroes</option>` + heroes.map((h) => `<option value="${esc(h.slug)}"${h.slug === slug ? " selected" : ""}>${esc(h.name)}</option>`).join("");


// one of the first three: the hero they are known for on a stone as high as they stand, on its front who it is and their other heroes
export function stone(r, H) {

    const [first, ...others] = r.heroes, wide = length(nameOf(r));
    return `<li data-n="${r.n}"><a href="${esc(hrefOf(r))}" draggable="false" aria-label="${said(r, H)}">${first == null ? "" : picture(first, H, "large/")}` +
        `<span class="ld-stone"><strong>${num(r.rank)}</strong><b class="${wide > 24 ? "longer" : wide > 12 ? "long" : ""}">${name(r)}</b>` +
        `<small>${[note(r), names(r, H).map(esc).join(", ") || "The ladder names no heroes"].filter(Boolean).map((x) => `<span>${x}</span>`).join("")}</small>` +
        `${others.length ? `<i>${others.map((id) => picture(id, H)).join("")}</i>` : ""}</span></a></li>`;

}


export function row(r, H) {

    const wide = length(nameOf(r)) > 23 || length(nameOf(r) + note(r)) > 42;
    return `<li data-n="${r.n}"><a href="${esc(hrefOf(r))}" draggable="false" tabindex="-1" aria-label="${said(r, H)}"><em>${num(r.rank)}</em><span${wide ? ` class="long"` : ""}><b>${name(r)}</b>${note(r) ? ` <small>${note(r)}</small>` : ""}</span>` +
        `<i>${r.heroes.map((id) => picture(id, H)).join("")}</i></a></li>`;

}


// under the wall: what this is, or a few words on the one who is pointed at
export const ladderLine = (n, asOf) => `${num(n)} players on the game's own ladder${asOf ? `, ${asOf}` : ""}`;
export function playerLine(r, H) {

    const heroes = names(r, H).map(esc).join(", ");
    return `<b>${name(r)}</b> ${r.dlns ? "Has played in the Night Shift tournament. " : ""}${r.id ? (r.shared ? `${accounts(r)} have this name; this one is a pro's${heroes ? `. Plays ${heroes}` : ""}` : heroes ? `Plays ${heroes}` : "The ladder names no heroes") : `${r.shared ? `${accounts(r)} have this name` : "No account was found under this name"}, so it opens the search for it`}`;

}


// what the search says under its field
export const foundLine = (got, all, text) => (!text ? "" : got ? `${num(got)} of ${num(all)} have “${esc(text)}” in their name` : `Nobody here has “${esc(text)}” in their name. <a href="#/players/${esc(encodeURIComponent(text))}">Search every player</a>`);
