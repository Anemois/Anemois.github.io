// The patch notes, newest first, each as its title, date, plain lines and a safe link. They come from deadlock-api.com's list of
// two feeds: Steam's news, whole, and the older posts of the game's forum, of which it has only the first few lines (`cut`). No DOM.

import { NEEDS } from "./names.js";

// the API's list, and how many patches the page shows
export const FEED = "/v2/patches";
export const SHOWN = 20;
// a patch with more lines has them in a small file of its own (v2.js)
export const LONG = 60;


// The feed's HTML as plain lines ("- Lash: Grapple cooldown ...") without any markup.
export function patchLines(html) {

    const text = String(html || "")
        .replace(/<\s*(li)[^>]*>/gi, "\n- ")
        .replace(/<\s*(br|\/p|p|\/div|div|\/ul|ul|h\d|\/h\d)[^>]*>/gi, "\n")
        .replace(/<[^>]*>/g, "")
        .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, "&");
    // (some lists have stars, and some brackets a stroke before them)
    return text.split("\n").map((l) => l.trim().replace(/^\* /, "- ").replace(/^\\\[(.*?)\\?\]$/, "[$1]")).filter((l) => l && l !== "-");

}


// a post of the forum is a card for the one on Steam, or its own first lines: all on one line, and cut off somewhere
const cutLines = (lines) => lines.filter((l) => !/^Read more$|^Deadlock\s+-.*Steam News$|^store\.steampowered\.com$/.test(l))
    .flatMap((l) => l.replace(/^(\[[^\]]*\]) - /, "$1\n- ").split(/\n| (?=- [A-Z[])/)).map((l) => l.trim())
    // (the last line is mostly cut in its middle)
    .filter((l, i, all) => i < all.length - 1 || !/(\.\.\.|…)$/.test(l));


// Only links to the game's own forum and Steam pages are kept.
export const safeLink = (u) => (/^https:\/\/(forums\.playdeadlock\.com|store\.steampowered\.com|steamcommunity\.com)\//.test(u || "") ? u : null);


// the address's own words: #/patches?p=3 is the fourth newest; null: none is named, so the newest that changes the game (firstOf)
export function patchState(query) {

    const word = new URLSearchParams(query || "").get("p"), p = Number(word);
    return { p: word && Number.isInteger(p) && p >= 0 && p < SHOWN ? p : null };

}


export function patchAddress({ p = null } = {}) {

    return "#/patches" + (p == null ? "" : "?p=" + p);

}


// a line that changes something, not a heading or a story
export const isChange = (line) => /^-[\s-]*[^\s-]/.test(line);
// The day a patch is known by (seconds): the one in its title ("Minor Update - 11-26-2026"), else when it was posted; and its title without that
const DATED = /\s*-?\s*\b(\d\d)-(\d\d)-(\d{4})\b\s*/;
export const dayOf = ({ title, t }) => {

    const [, m, d, y] = DATED.exec(title) || [], at = y ? new Date(y, m - 1, d, 12).getTime() / 1000 : NaN;
    return isFinite(at) ? at : t;

};
export const nameOf = ({ title }) => title.replace(DATED, " ").replace(/\.{3}$/, "").trim() || "Update";
// the newest patch with changes in it: some posts are only news
export const firstOf = (list) => Math.max(0, list.findIndex((p) => p.n > 0));


// The API's list, newest first, at most `most`. Each: its title, when (seconds), its lines (a "- " in front marks a change, none a
// heading), how many of them are changes (`n`), whether that is only its beginning, and its link or null. `before`: an earlier
// answer: Steam's list is short, so what fell off it stays as it was.
export function patchPile(list, most = SHOWN, before = []) {

    const posts = (Array.isArray(list) ? list : []).filter((p) => isFinite(Date.parse(p.pub_date))), steam = new Set([...posts.filter((p) => p.source !== "forum"), ...before].map((p) => p.link));
    // the forum's card for a post that is here itself
    const twice = (p) => p.source === "forum" && [...String(p.content || "").matchAll(/data-url="([^"]*)"/g)].some(([, url]) => steam.has(url));
    const now = posts.filter((p) => !twice(p)).map((p) => {

        const cut = p.source === "forum", all = patchLines(p.content ?? p.content_encoded), lines = cut ? cutLines(all) : all;
        return { title: String(p.title || "").trim(), t: Date.parse(p.pub_date) / 1000, lines, n: lines.filter(isChange).length, cut, link: safeLink(p.link) };

    });
    const have = new Set(now.map((p) => p.link));
    return [...now, ...before.filter((p) => !p.cut && p.link && p.n && !have.has(p.link))].sort((a, b) => b.t - a.t).slice(0, most);

}


// The list, from its small file; asked live while the hourly job has none (a failed call throws). `p`: the one whose lines are read
// (null: the newest with changes), as long ones have a file of their own; "all": every one's. `file`: the case file
export async function openPatches(file, p = "all") {

    const { S } = await file.load(NEEDS.patches), list = S?.patches?.slice(0, SHOWN) || patchPile(await file.cache.live("patches", () => file.api.get(FEED)));
    const apart = (p === "all" ? list : [list[p ?? firstOf(list)]]).filter((x) => x && !x.lines);
    if(!apart.length)
        return list;
    const own = (await file.load([...NEEDS.patches, ...NEEDS.patch(apart.map((x) => x.t))])).S?.patches || [];
    return list.map((x) => (x.lines ? x : { ...x, lines: own.find((y) => y.t === x.t)?.lines }));

}


// The names a line can open, longest first so "Lady Geist" wins over "Geist": [name, address].
// `L`: the lookups.
export function patchNames(L) {

    return [
        ...L.heroIds().map((id) => [L.hero(id).name, `#/hero/${encodeURIComponent(L.hero(id).slug)}`]),
        ...L.itemIds().map((id) => [L.item(id).name, `#/item/${encodeURIComponent(L.item(id).slug)}`]),
    ].sort((a, b) => b[0].length - a[0].length);

}


// The hero or item a line starts with (after any dashes and spaces), as the flat site links it:
// {name, address, at} or null. `names` from patchNames.
export function lineName(line, names) {

    for(const [n, address] of names) {

        const at = line.indexOf(n);
        if(at === 0 || (at > 0 && /^[-\s]*$/.test(line.slice(0, at))))
            return { name: n, address, at };

    }
    return null;

}
