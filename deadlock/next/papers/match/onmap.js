// A match on the map without the 3D table (plain.js): everyone where they stood at the address's second, who was
// alive, and steps to the next event.

import { boardAt, jumpFrom } from "../../match/board.js";
import { CASES } from "../../data/matchaddress.js";
import { mapPaper } from "../map.js";
import { esc } from "../folders.js";
import { mmss } from "../file/parts.js";


export function onMapPaper({ F, q, back, lookups, addressOf }) {

    const B = F.board;
    const link = (t, label) => `<a href="${addressOf({ t, m: q.m, c: q.c })}">${label}</a>`;
    const head = `<p class="pl-back"><a href="${back}">&larr; Back to the file</a></p><h2>Match ${esc(F.id)} on the map</h2>`;
    if(!B)
        return head + `<p class="nothing" role="status">This match's data has no positions to lay out.</p>`;
    const s = boardAt(B, q.t);
    const boss = s.boss.length ? ` · Mid Boss: ${s.boss.map((b) => `${["Hidden King", "Archmother"][b.by]} ${mmss(b.t)}`).join(", ")}` : "";
    return head + `<p>${CASES[q.c] ? `<b>${esc(CASES[q.c][0])}</b> · ` : ""}<b>${mmss(s.t)}</b> of ${mmss(B.end)} · kills ${s.kills[0]} to ${s.kills[1]} · alive ${s.alive[0]} and ${s.alive[1]}${boss}</p>` +
        `<nav class="pl-steps" aria-label="Match time">${link(jumpFrom(B, s.t, -1), "&larr; Last event")}${link(Math.max(0, s.t - 10), "&minus;10 s")}${link(Math.min(B.end, s.t + 10), "+10 s")}${link(jumpFrom(B, s.t, 1), "Next event &rarr;")}</nav>` +
        mapPaper({ pieces: s.pieces.map((p) => ({ ...p, marked: q.m.includes(p.slot) })), fallen: s.fallen, H: lookups.hero });

}
