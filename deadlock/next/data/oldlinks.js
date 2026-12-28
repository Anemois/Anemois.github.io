// Links written before the Deadlock tab was the office: the same place in today's address. Most old
// addresses are read as they are; this covers the forms only the flat site knew. No DOM.

import { parseId } from "./players.js";


function decode(text) {

    try {

        return decodeURIComponent(text);

    }
    catch {

        return text;

    }

}


// `hash` and `search` of the page's address -> {to, name}: the address to open instead (null when it
// is fine as it is), and a searched name that may be a hero's, whose file the flat site opened
export function forward(hash, search = "") {

    const id = new URLSearchParams(search).get("id");
    // player.html?id= and index.html?id=
    const at = !hash && id ? "#/player/" + encodeURIComponent(id) : hash;
    const [raw, query = ""] = at.replace(/^#\/?/, "").split("?");
    let path = raw.replace(/\/+$/, ""), rest = query, name = null;
    const typed = new URLSearchParams(query).get("q")?.trim();
    if(path === "players" && typed) {

        // the flat site's search: a number opened the player, a name was looked up
        const who = parseId(typed);
        path = who != null ? `player/${who}` : `players/${encodeURIComponent(typed)}`;
        rest = "";
        name = who != null ? null : typed;

    }
    else if(path.startsWith("player/")) {

        const text = decode(path.slice(7)), who = parseId(text);
        path = who != null ? `player/${who}` : `players/${encodeURIComponent(text)}`;
        if(who == null)
            rest = "";

    }
    const to = "#/" + path + (rest ? "?" + rest : "");
    return { to: at && to !== hash ? to : null, name };

}
