// The patch notes, as the typewriter reads them: the official forum feed through deadlock-api.com,
// newest first, fifteen at most, each as its title, date, plain lines and a safe forum link. The
// same lines, titles and rule for links as today's patch notes page. No DOM.

import { NEEDS } from "./names.js";

// how many patches the page shows
export const SHOWN = 15;


// The feed's HTML as plain lines ("- Lash: Grapple cooldown ...") without any markup.
export function patchLines(html) {

    const text = String(html || "")
        .replace(/<\s*(li)[^>]*>/gi, "\n- ")
        .replace(/<\s*(br|\/p|p|\/div|div|\/ul|ul|h\d|\/h\d)[^>]*>/gi, "\n")
        .replace(/<[^>]*>/g, "")
        .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'");
    return text.split("\n").map((l) => l.trim()).filter((l) => l && l !== "-");

}


// Only links to the game's own forum and Steam pages are kept.
export const safeLink = (u) => (/^https:\/\/(forums\.playdeadlock\.com|store\.steampowered\.com|steamcommunity\.com)\//.test(u || "") ? u : null);


// the address's own words: #/patches?p=3 is the fourth newest
export function patchState(query) {

    const p = Number(new URLSearchParams(query || "").get("p"));
    return { p: Number.isInteger(p) && p > 0 && p < SHOWN ? p : 0 };

}


export function patchAddress({ p = 0 } = {}) {

    return "#/patches" + (p ? "?p=" + p : "");

}


// The API's list as the typewriter's pile: newest first, at most `most`. Each: its title, when
// (seconds), its lines (a "- " in front marks a change, none a heading) and the forum link or null.
export function patchPile(list, most = SHOWN) {

    return [...(Array.isArray(list) ? list : [])]
        .sort((a, b) => Date.parse(b.pub_date) - Date.parse(a.pub_date))
        .slice(0, most)
        .map((p) => ({ title: String(p.title || ""), t: Date.parse(p.pub_date) / 1000, lines: patchLines(p.content_encoded), link: safeLink(p.link) }));

}


// The pile, from its small file; asked live while the hourly job has none (a failed call throws).
// `file`: the case file
export async function openPatches(file) {

    const { S } = await file.load(NEEDS.patches);
    return S?.patches?.slice(0, SHOWN) || patchPile(await file.cache.live("patches", () => file.api.get("/v1/patches")));

}


// The names a line can open, longest first so "Lady Geist" wins over "Geist": [name, address].
// `L`: the lookups.
export function patchNames(L) {

    return [
        ...L.heroIds().map((id) => [L.hero(id).name, `#/hero/${encodeURIComponent(L.hero(id).slug)}`]),
        ...L.itemIds().map((id) => [L.item(id).name, `#/item/${encodeURIComponent(L.item(id).slug)}`]),
    ].sort((a, b) => b[0].length - a[0].length);

}


// The hero or item a line starts with (after any dashes and spaces), as today's page links it:
// {name, address, at} or null. `names` from patchNames.
export function lineName(line, names) {

    for(const [n, address] of names) {

        const at = line.indexOf(n);
        if(at === 0 || (at > 0 && /^[-\s]*$/.test(line.slice(0, at))))
            return { name: n, address, at };

    }
    return null;

}
