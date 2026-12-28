// Old links open what they always did: an address only the flat site knew is changed in place for today's.

import { forward } from "./data/oldlinks.js";


// `show` runs once more if the name the address searched for turns out to be a hero's
export function settleAddress(caseFile, show = () => {}) {

    const {to, name} = forward(location.hash, location.search);
    if(to)
        history.replaceState(history.state, "", to);
    if(!name)
        return;
    const at = location.hash;
    caseFile.ready.then(() => {

        const id = caseFile.lookups?.heroByName(name);
        if(id == null || location.hash !== at)
            return;
        history.replaceState(history.state, "", `#/hero/${encodeURIComponent(caseFile.lookups.hero(id).slug)}`);
        show();

    });

}
