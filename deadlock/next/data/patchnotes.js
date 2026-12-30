// A patch's lines sorted by whom they change, for the typewriter of index.html (typed.js): every hero and item once, with all that changes on them,
// and the rest of the game by what it is about. The words stay as they were written. No DOM.

import { isChange } from "./patches.js";

// what stands before the colon of a line: "Baba: Threadsap - Duration reduced ..."
const NAMED = /^([^:]{2,40}?):\s+(.+)$/;
// an ability, or what else a dash sets apart: short, and no number in it
const PART = /^([^\d:]{3,34}?) - (.+)$/;
const bare = (name) => name.toLowerCase().replace(/^the /, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
// a topic with fewer lines than this isn't one
const TOPIC = 2;


// who a line can be about. `L`: the lookups
export function patchCast(L) {

    const cast = new Map();
    for(const [kind, ids, of] of [["item", L.itemIds(), L.item], ["hero", L.heroIds(), L.hero]])
        for(const id of ids)
            cast.set(bare(of(id).name), { kind, id, name: of(id).name, slug: of(id).slug });
    return cast;

}


// `lines` from patchPile, `cast` from patchCast -> {heroes, items, rest, story}: heroes and items as [{id, name, slug, n, parts}], those with the most changes
// first; rest: [{name, n, parts}] in the order they come; story: the lines that change nothing (news). A part: {name ("" for none), lines: [{text, more: [text]}]}
export function sortPatch(lines, cast) {

    const found = new Map(), story = [];
    let last = null;
    // a hero by one word of their name ("Nurse"), if nobody else has it
    const called = (word) => {

        const all = [...cast].filter(([name, who]) => who.kind === "hero" && name.split(" ").includes(word));
        return all.length === 1 ? all[0][1] : null;

    };
    const put = (key, who, name, text) => {

        const group = found.get(key) || found.set(key, { ...who, n: 0, parts: [] }).get(key);
        const part = group.parts.find((p) => p.name === name) || (group.parts.push({ name, lines: [] }), group.parts.at(-1));
        part.lines.push(last = { text, more: [] });
        group.n++;

    };
    for(const line of lines) {

        if(!isChange(line)) {

            // (what the headings in brackets say, the sorting says)
            if(!/^\[.*\]$|^-*$/.test(line))
                story.push(line);
            last = null;
            continue;

        }
        const text = line.replace(/^-+\s*(-\s*)?/, "");
        // a note under the line before it
        if(/^-\s*-/.test(line) && last) {

            last.more.push(text);
            continue;

        }
        const [, name, words] = NAMED.exec(text) || [], who = name && (cast.get(bare(name)) || called(bare(name)));
        if(who) {

            const [, part, what] = PART.exec(words) || [];
            put(`${who.kind}/${who.id}`, who, part || "", what || words);

        }
        else
            put(`rest/${name ? bare(name) : ""}`, { kind: "rest", name: name || "" }, "", name ? words : text);

    }
    const all = [...found.values()], of = (kind) => all.filter((g) => g.kind === kind).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
    // the rest: what is said of a topic only once goes with all else, its name before it again
    const loose = { kind: "rest", name: "", n: 0, parts: [{ name: "", lines: [] }] }, topics = [];
    for(const g of all.filter((x) => x.kind === "rest")) {

        if(g.name && g.n >= TOPIC) {

            topics.push(g);
            continue;

        }
        loose.parts[0].lines.push(...g.parts[0].lines.map((l) => (g.name ? { ...l, text: `${g.name}: ${l.text}` } : l)));
        loose.n += g.n;

    }
    return { heroes: of("hero"), items: of("item"), rest: [...(loose.n ? [loose] : []), ...topics.sort((a, b) => b.n - a.n)], story };

}
