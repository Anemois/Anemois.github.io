// Who farmed, and who stood around? Where everyone's time went from 10:00 on, in four columns on one scale, the ones who farmed longest first.

import { esc, mmss } from "../../file/parts.js";
import * as sheet from "../../case.js";
import { TIME_FROM, LATE_FROM } from "../../../match/timeuse.js";
import { pct } from "../words.js";
import { beside, inks, median, people, stretches } from "./pieces.js";

const readOf = (A, late) => (P) => (late ? P.time?.late : P.time) || null;
const isLate = (A, tu) => tu === "late" && A.players.some((P) => P.time?.late);

export const farmer = (A, tu) => A.players.reduce((a, P) => ((readOf(A, isLate(A, tu))(P)?.farm ?? -1) > (a ? readOf(A, isLate(A, tu))(a).farm : -1) ? P : a), null);


export function time(F, { H, pick, tu, to }) {

    const { A } = F, who = people(F, H), late = isLate(A, tu), of = readOf(A, late), mid = median(A.players.map((P) => of(P)?.farm));
    const me = pick ? A.players.find((P) => Number(P.account_id) === pick) : null, top = me && of(me) ? me : farmer(A, tu), p = top && who.of(top.slot), T = top && of(top);
    const from = `${late ? "of their time alive " : "of their time "}from ${mmss(late ? LATE_FROM : TIME_FROM)} on`;
    const parts = [["farm", "Farming"], ["heroes", "Fighting"], ["out", "Out of combat"], ...(late ? [] : [["dead", "Dead"]])];
    const most = Math.max(...A.players.flatMap((P) => (of(P) ? parts.map(([k]) => of(P)[k]) : [])), 0.01);
    const row = (P) => {

        const x = who.of(P.slot), t = of(P), cells = t ? parts.map(([k]) => `<span style="--v:${(t[k] / most * 100).toFixed(1)}%"${k === "farm" ? ` title="Troopers and structures ${pct(t.npc)}, camps, Sinners and Mid Boss ${pct(t.neutral)}"` : ""}>${k === "farm" ? `<b>${pct(t[k])}</b><small>${pct(t.npc)} + ${pct(t.neutral)}</small>` : `<b>${pct(t[k])}</b>`}</span>`).join("") : `<em>Not seen for long enough</em>`;
        const name = `${sheet.face(x.h.icon, 40)}<span><b>${esc(x.name)}</b><small>${esc(beside(x))}</small></span>`;
        return `<li class="${x.lost ? "lost" : ""}${P === me ? " on" : ""}">${P.account_id ? `<a class="who" href="${esc(to("time", Number(P.account_id), { tu: late ? "late" : null }))}">${name}</a>` : `<span class="who">${name}</span>`}${cells}</li>`;

    };
    const list = A.players.slice().sort((a, b) => (of(b)?.farm ?? -1) - (of(a)?.farm ?? -1));
    return (top ? sheet.lead({ value: `${Math.round(T.farm * 100)}<small>%</small>`, word: top === me ? `${p.name} farmed` : `${p.name} farmed longest`, note: `${from}. The middle player: ${pct(mid)}`, art: p.h.card || "" }) : "") +
        (A.players.some((P) => P.time?.late) ? stretches([{ k: "all", label: `From ${mmss(TIME_FROM)}` }, { k: "late", label: `From ${mmss(LATE_FROM)}, alive` }], late ? "late" : "all", (k) => to("time", pick, { tu: k })) : "") + inks(F) +
        `<div class="ms-times" style="--n:${parts.length};--mid:${((mid ?? 0) / most * 100).toFixed(1)}%"><p><span></span>${parts.map(([k, label]) => `<span>${label}${k === "farm" ? `<small>lanes + jungle</small>` : ""}</span>`).join("")}</p><ol>${list.map(row).join("")}</ol></div>`;

}
