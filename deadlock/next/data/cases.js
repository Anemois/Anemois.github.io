// The open cases: the matches and players this browser opened lately, newest first. The list is the
// one the flat site kept (same key, same form), so nobody loses theirs. No DOM.

import { rankName } from "../papers/folders.js";
import { verdict } from "../papers/matches/screen.js";
import { mmss } from "../papers/file/parts.js";

export const CASES_KEY = "dl-recent-cases";
const KEPT = 4;
const PATH = /^(match|player)\/[\w-]+$/;


// [{path: "match/123", title, t (ms)}]; anything in storage that isn't a case is left out
export function openCases(store = globalThis.localStorage) {

    try {

        const list = JSON.parse(store?.getItem(CASES_KEY) || "[]");
        return Array.isArray(list) ? list.filter((c) => c && PATH.test(c.path) && c.title).map((c) => ({...c, title: String(c.title)})) : [];

    }
    catch {

        return [];

    }

}


// a match or player file has opened: it goes to the top of the list, once
export function noteCase(path, title, store = globalThis.localStorage) {

    if(!PATH.test(path) || !title)
        return;
    const list = [{path, title: String(title).slice(0, 80), t: Date.now()}, ...openCases(store).filter((c) => c.path !== path)].slice(0, KEPT);
    try {

        store?.setItem(CASES_KEY, JSON.stringify(list));

    }
    catch { /* a full or closed storage: the list just isn't kept */ }

}


// what a file is called on the list: "Hidden King won 34 to 29, 31:12" and "Anemois, Phantom 6"
export const matchTitle = (F) => `${verdict(F)}, ${mmss(F.dur)}`;
export const playerTitle = (P, fallbackName = "") => (P.profile?.personaname || fallbackName || `Account ${P.id}`) + (P.rank?.badge ? `, ${rankName(P.rank.badge)}` : "");
