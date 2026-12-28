// The page comes in parts: the start, then a script for the kind of paper the address opens, and one for the
// room or the plain page (packed by dev/deadlock/pack.mjs, each named by its content).


// `load` imports one. After an update the parts an open or stored page names are gone:
// `renew` in index.html then fetches the page as it is now. `again`: the reader asked once more
export async function part(load, { again = false } = {}) {

    try {

        return await load();

    }
    catch(e) {

        await window.renew?.(again);
        throw e;

    }

}
