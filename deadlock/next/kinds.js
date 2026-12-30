// The kinds of file the desk holds. Each one's script comes with the first file of that kind, or a little
// after the page's own papers, and stands in here until then.

import { part } from "./parts.js";

const spoken = (slug) => slug.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());

// `home`: where its folder is kept in the room; `label`: whose file it is
const KINDS = {
    player: { home: "cabinet", label: "The player", load: () => import("./playerdesk.js").then((m) => m.playerKind) },
    hero: { home: "line", label: "The hero", load: () => import("./herodesk.js").then((m) => m.heroKind) },
    match: { home: "projector", label: "The match", load: (art) => (art ? import("./matchcase.js") : import("./matchtyped.js")).then((m) => m.matchKind) },
    item: { home: "shelf", label: "The item", load: () => import("./itemdesk.js").then((m) => m.itemKind) },
};
const LOST = `<p class="stamp big">File missing</p><p class="nothing" role="status">Part of the page didn't come. <button type="button" class="retry">Try again</button></p>`;


// One kind on a desk: {home, label, show(key, query), leave(), retry(), refresh(), ahead(id)}. `given` is what its
// script is made with; `bagOf(slug)` (items) is the item's bag on the shelf, {i, name, mark, from}, or null
export const fileKind = (name, given) => (desk) => {

    const { home, label, load } = KINDS[name];
    // `wanted`: the file asked for while the script is on its way
    let file = null, coming = null, wanted = null;

    const come = (again) => (coming ||= part(() => load(given.art), { again }).then((make) => (file = make(given)(desk))).finally(() => (coming = null)));

    function open(again = false) {

        desk.say("loading");
        come(again).then(() => wanted && file.show(...wanted), () => {

            if(!wanted)
                return;
            desk.type(LOST);
            desk.say("failed");

        });

    }

    return {
        home, label,
        ...(given.bagOf ? { bag: (slug) => given.bagOf(slug) || { name: spoken(slug) } } : {}),
        show(...args) {

            wanted = args;
            if(file)
                return file.show(...args);
            desk.sheet.innerHTML = desk.cover.innerHTML = "";
            open();

        },
        leave() {

            wanted = null;
            file?.leave();

        },
        retry: () => (file ? file.retry() : open(true)),
        refresh: () => file?.refresh?.(),
        // asks for a file before it is opened
        ahead: (id) => (file ? file.ahead?.(id) : come().then(() => file.ahead?.(id), () => {})),
    };

};


// the scripts of every kind, once the page itself has come to rest: a file opened from here on waits only for
// its numbers. Not where the visitor saves data
export function allKinds({ art = false } = {}) {

    if(!navigator.connection?.saveData)
        for(const { load } of Object.values(KINDS))
            load(art).catch(() => {});

}
