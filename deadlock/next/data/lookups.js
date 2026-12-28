// Heroes, items and abilities by id, slug or name, from a snapshot's assets. Unknown ids get a
// stand-in ("Hero 12") so a page never shows undefined. The snapshot is left as it is: slugs
// missing from old snapshots (before Dec 20) are worked out here. No DOM.

// "Lady Geist" -> "lady-geist", "Mo & Krill" -> "mo-and-krill": the page's addresses.
export function slug(name) {

    return String(name).toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

}


// id -> the asset with a slug, plus the slug -> id and name -> id lists
function index(list = {}) {

    const byId = new Map(), bySlug = new Map(), byName = new Map();
    for(const [key, asset] of Object.entries(list)) {

        const id = Number(key);
        const withSlug = asset.slug ? asset : { ...asset, slug: slug(asset.name) };
        byId.set(id, withSlug);
        if(!bySlug.has(withSlug.slug))
            bySlug.set(withSlug.slug, id);
        bySlug.set(String(id), bySlug.get(String(id)) ?? id);
        byName.set(String(asset.name).toLowerCase(), id);

    }
    return { byId, bySlug, byName };

}


export function makeLookups(snapshot) {

    const assets = snapshot?.assets || {};
    const heroes = index(assets.heroes), items = index(assets.items);
    const abilities = assets.abilities || {};

    const hero = (id) => heroes.byId.get(Number(id)) || { name: `Hero ${id}`, icon: "", slug: String(id), abilities: [] };
    const item = (id) => items.byId.get(Number(id)) || { name: `Item ${id}`, icon: "", slot: "", slug: String(id) };
    const ability = (id) => abilities[id] || { name: `Ability ${id}`, icon: "" };

    return {
        hero, item, ability,
        heroIds: () => [...heroes.byId.keys()],
        itemIds: () => [...items.byId.keys()],
        // a slug or an id as text -> id, or undefined
        heroBySlug: (s) => heroes.bySlug.get(String(s)),
        itemBySlug: (s) => items.bySlug.get(String(s)),
        // an exact name, any case -> id, or undefined
        heroByName: (name) => heroes.byName.get(String(name).trim().toLowerCase()),
    };

}
