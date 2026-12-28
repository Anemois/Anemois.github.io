// The inside of the folder's front cover: the suspect's card. A photo (the Steam picture, or a
// blacked-out head when there is none), the name, the rank stamped across, and the bare facts.

import { esc, rankName } from "../folders.js";
import { wonHist } from "../../data/playerfile.js";

const day = (t) => (t ? new Date(t * 1000).toLocaleDateString("en-GB", {day: "numeric", month: "short", year: "numeric"}) : "–");


export function coverCard(P, { fallbackName = "" } = {}) {

    const p = P?.profile;
    const name = p?.personaname || fallbackName || `Account ${P?.id ?? ""}`;
    const pic = p?.avatarfull || p?.avatarmedium || "";
    const games = (P?.history || []).slice(0, 50);
    const wins = games.filter(wonHist).length;
    const steam = p?.profileurl && /^https:\/\//.test(p.profileurl) ? `<a href="${esc(p.profileurl)}" rel="noopener">Steam profile</a>` : "";
    const facts = [
        ["No.", P?.id ?? "–"],
        // the players their numbers are held against (RANK_RANGES)
        ["Compared with", esc(P?.range || "–")],
        ["Last seen", esc(day(P?.history?.[0]?.start_time))],
        ["Last " + (games.length || 50), games.length ? `${wins} W · ${games.length - wins} L` : "–"],
    ];
    return `<figure class="mugshot"><span class="photo">${pic ? `<img src="${esc(pic)}" alt="" onerror="this.remove()">` : ""}<i class="head" aria-hidden="true"></i></span>` +
        `<figcaption><b>${esc(name)}</b><span class="stamp">${esc(rankName(P?.rank?.badge || 0))}</span></figcaption></figure>` +
        `<dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>${steam ? `<p class="steam">${steam}</p>` : ""}`;

}
