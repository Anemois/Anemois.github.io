// The wanted wall of godot.html (ladder.js): what a name needs to be read, and who a typed name finds. The ladder itself: wanted.js. No DOM.

import { PAGE } from "./wanted.js";


// some names are made of signs that draw nothing at all
export const blank = (name) => !/[\p{L}\p{N}\p{P}\p{S}]/u.test(name.replace(/[\u115f\u1160\u3164\uffa0]/g, ""));

// how much space a name takes, in narrow letters: Chinese, Japanese and Korean signs and emoji are twice as wide, Cyrillic and capitals a half more
export const length = (name) => [...name].reduce((n, c) => n + (/[\u1100-\u11ff\u2e80-\ud7ff\uf900-\ufaff\uff01-\uff60\p{Extended_Pictographic}]/u.test(c) ? 2 : /[\u0400-\u04ff\u{10000}-\u{1ffff}A-ZMWmw]/u.test(c) ? 1.4 : /\p{M}/u.test(c) ? 0 : 1), 0);


// written the same way: "Soÿer" is found by "soyer"
const plain = (text) => text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();

// everyone with `text` in their name, from the top of the ladder down
export function named(rows, text) {

    const t = plain(text.trim());
    return t ? rows.filter((r) => plain(r.name).includes(t)) : rows;

}


// an old address names a page of a hundred: the rank it began with
export const firstOf = (state) => state.page * PAGE + 1;

// the file or the search a row leads to: who shares their name with others is looked up among them
export const hrefOf = (r) => (r.id ? `#/player/${r.id}` : `#/players/${encodeURIComponent(r.name)}`);
