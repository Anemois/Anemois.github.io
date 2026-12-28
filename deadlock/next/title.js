// The page's title names what is open, as the browser's tab and history show it.

import { LEADS } from "./leads.js";

const SITE = "Deadlock - Anemois's Website";


// `sheet`: the element a file's page is typed on; its heading names the file
export function nameTab(sheet) {

    const [page, ...rest] = location.hash.replace(/^#\/?/, "").split("?")[0].split("/");
    let key = rest.join("/");
    try {

        key = decodeURIComponent(key).trim();

    }
    catch { /* a broken %: as it stands */ }
    const heading = sheet?.querySelector("h2")?.textContent.trim() || "";
    let name = LEADS.find((l) => l.id === page)?.label || "";
    if(page === "match" && key)
        name = `Match ${key}` + (heading && !heading.includes(key) ? `: ${heading}` : "");
    else if(["player", "hero", "item"].includes(page))
        name = heading;
    else if(page === "players" && key)
        name = `“${key}” in Players`;
    document.title = (name ? name + " - " : "") + SITE;

}
