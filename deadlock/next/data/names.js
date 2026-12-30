// The small files by name: which ones a screen reads, and where a file lies in v2/ of the deadlock-data
// branch. What is in them: v2.js. This one is loaded first of all (first.js), so it stays small. No DOM.
//
// A screen may name a file before it knows any id: "hero/haze" is the hero with that address, and
// "item/<name>" the shelf that item lies on (items/weapon, ...). db.js finds out which file that is.
// boot is always read too, so it is never named.

import { proState } from "./pro.js";
import { wantedState } from "./wanted.js";

export const VERSION = 1;

// "hero/13" and its hash -> the file's path in v2/
export const pathOf = (name, hash) => `${name}.${hash}.json`;


// a file's hash in an index, or undefined
export function hashIn(index, name) {

    const [folder, key] = name.split("/");
    return key == null ? index.files[folder] : index.files[folder]?.[key];

}


// what each screen reads
export const NEEDS = {
    boot: [],
    lineup: ["lineup"],
    shelf: ["items/all"],
    reels: ["reels"],
    patches: ["patches"],
    // the long ones by their time: their lines
    patch: (times) => times.map((t) => `patch/${t}`),
    hero: (slug) => [`hero/${slug}`],
    item: (slug) => [`item/${slug}`],
    pros: (group = "pro") => [`pro/${group}`],
    ladder: (region) => [`ladder/${region}`],
    // who the Night Shift are, for a ladder the API is asked for
    people: ["pro/dlns"],
    // several heroes at once: a player's most played, a match's lanes
    heroes: (ids) => ids.map((id) => `hero/${id}`),
    // whose typical players a game is scored against: a rank range (dossier.js), "all" or "brawl"
    typical: (keys) => keys.map((k) => `typical/${k}`),
};


// the files the page at an address (location.hash) reads
export function needsOf(hash) {

    const [path, query = ""] = hash.replace(/^#\/?/, "").split("?"), [page, key] = path.split("/");
    let name = key;
    try {

        name = decodeURIComponent(key ?? "").toLowerCase();

    }
    catch {}
    if(page === "hero" || page === "item")
        return name ? NEEDS[page](name) : NEEDS.boot;
    if(page === "pro")
        return NEEDS.pros(proState(query).c);
    if(page === "leaderboard")
        return wantedState(query).hero ? NEEDS.people : NEEDS.ladder(wantedState(query).region);
    return { heroes: NEEDS.lineup, board: NEEDS.lineup, items: NEEDS.shelf, matches: NEEDS.reels, patches: NEEDS.patches }[page] || NEEDS.boot;

}
