// The search drawer's papers: the folders a search found, one tab per player with name and rank,
// and the slips for the other answers (nobody, a failed search, a number). Data in, HTML out.

export const RANKS = ["Obscurus", "Initiate", "Seeker", "Acolyte", "Sentinel", "Mystic", "Ritualist", "Emissary", "Oracle", "Phantom", "Ascendant", "Eternus"];

// badge = tier * 10 + subrank, as on today's pages
export const rankName = (badge) => (badge ? `${RANKS[Math.floor(badge / 10)] || "Rank"} ${badge % 10 || ""}`.trim() : "Unranked");

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);


// one folder standing in the drawer: its tab with the name, and the rank on the folder's edge
function folder(p, i) {

    const rank = p.badge ? `Last team's average rank: ${rankName(p.badge)}` : "Last team's rank unknown";
    return `<li><button type="button" class="folder" data-id="${p.id}" style="--i:${i}">` +
        `<b class="tab">${esc(p.name)}</b><span class="no">No. ${p.id}</span><span class="rank">${esc(rank)}</span></button></li>`;

}


// `answer`: what findPlayers returned; `text`: what was typed. The drawer shows this when open.
export function drawerPaper(answer, text) {

    const q = esc(text);
    if(answer.kind === "found")
        return `<p class="slip">${answer.players.length} file${answer.players.length === 1 ? "" : "s"} under &ldquo;${q}&rdquo;</p>` +
            `<ol class="folders" aria-label="Players found">${answer.players.map(folder).join("")}</ol>` +
            `<button type="button" class="below" tabindex="-1" hidden></button>`;
    if(answer.kind === "id")
        return `<p class="slip">Filed by number</p>` +
            `<ol class="folders" aria-label="Player by number"><li><button type="button" class="folder by-number" data-id="${answer.id}" style="--i:0">` +
            `<b class="tab">Account ${answer.id}</b><span class="rank">Steam id: open the file</span><span class="stamp">ID</span></button></li></ol>`;
    return `<div class="empty-drawer" role="status" tabindex="-1"><p class="stamp">No file</p>` +
        `<p>Nobody on Steam goes by &ldquo;${q}&rdquo;.</p><p class="hint">Try part of the name, or paste their Steam profile link.</p></div>`;

}


// The words on the label card while it waits, searches or has failed.
export const CARD = {
    idle: "Type a player's name or Steam id",
    searching: "Searching the files…",
    failed: "The files didn't answer. Try again in a moment.",
};
