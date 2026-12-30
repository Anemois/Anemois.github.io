// Whose mistakes cost the most souls, and which? The largest loss, both teams' sums, then everyone who lost any on one scale; under each what
// happened and what would have been better.

import { esc, mmss, short } from "../../file/parts.js";
import * as sheet from "../../case.js";
import { words } from "../../sheets/pieces.js";
import { SURE } from "../../../match/mistakes.js";
import { both } from "../case.js";
import { factsOf, pct } from "../words.js";
import { TEAMS, beside, clock, inks, people } from "./pieces.js";

// an estimate, so to the nearest 50
export const about = (x) => short(Math.round(x / 50) * 50);
const share = (P) => (P.total && P.total < P.net_worth + P.dropped ? `about ${pct(P.total / (P.net_worth + P.dropped))} of what they earned` : "");
// (a title speaks to whoever made it)
const told = (title) => title.replace("your team", "their team");

export const costliest = (A) => A.players.reduce((a, P) => ((P.total || 0) > (a?.total || 0) ? P : a), null);


const story = (P, I, at) => P.mistakes.map((m) => `<section class="ms-mistake"><h4>${esc(told(m.title))} <small>${[m.cost != null && `about ${about(m.cost)} souls`, SURE[m.sure].toLowerCase()].filter(Boolean).join(", ")}</small></h4>` +
    `<p>${factsOf(m, I, (t, c) => at(t, c, [P.slot]))}</p><p class="better">${esc(m.better)}</p></section>`).join("");


export function mistakes(F, { H, I, pick, to }) {

    const { A } = F, who = people(F, H), at = clock(F), name = (P) => who.of(P.slot)?.name || H(P.hero_id).name, w = A.won ?? 0;
    const sums = [w, 1 - w].map((t) => A.players.filter((P) => P.team === t).reduce((n, P) => n + (P.total || 0), 0)), teams = sums[0] + sums[1] ? both(A.won, [["Souls lost", ...sums]], (x) => (x ? about(x) : "–")) : "";
    const me = pick ? A.players.find((P) => Number(P.account_id) === pick) : null;
    const art = (P) => H(P.hero_id).card || "", gone = (P) => (P.gone != null ? `Left the match at ${mmss(P.gone)}` : "");
    if(me) {

        const n = me.mistakes.length, top = me.mistakes[0];
        return (me.total ? sheet.lead({ value: about(me.total), word: n > 1 ? `Souls lost to ${n} mistakes` : "Souls lost to one mistake", note: [name(me), share(me)].filter(Boolean).join(", "), art: art(me) })
            : words(top ? told(top.title) : "No costly mistake", [name(me), gone(me)].filter(Boolean).join(". "))) + (n ? story(me, I, at) : "") + (teams ? `<section class="block"><h3>Both teams</h3>${teams}</section>` : "");

    }
    const made = A.players.filter((P) => P.mistakes.length || P.gone != null).sort((a, b) => (b.total || 0) - (a.total || 0)), clean = A.players.filter((P) => !made.includes(P)), worst = costliest(A);
    const row = (P) => {

        const p = who.of(P.slot), rest = P.mistakes.length - 1, sub = P.mistakes.length ? told(P.mistakes[0].title) + (rest ? `, +${rest}` : "") : gone(P);
        return { name: p.name, sub, face: p.h.icon || "", v: worst ? P.total / worst.total * 100 : 0, says: P.total ? about(P.total) : "–", pale: p.lost, key: `lost-${P.slot}`,
            more: P.mistakes.length ? `<p class="by">${[beside(p), gone(P), share(P)].filter(Boolean).map(esc).join(", ")}</p>${story(P, I, at)}${P.account_id ? `<p class="case-links"><a href="${esc(to("fights", Number(P.account_id)))}">Their fights</a><a href="#/player/${Number(P.account_id)}">Open ${esc(p.name)}'s file</a></p>` : ""}` : "" };

    };
    return (worst ? sheet.lead({ value: about(worst.total), word: `Souls lost by ${name(worst)}`, note: [told(worst.mistakes[0].title), share(worst)].filter(Boolean).join(", "), art: art(worst) }) : words("No costly mistake", "Nobody lost a lane, farmed far too little, or was dead as an objective fell")) + teams +
        (made.length ? `<section class="block"><h3>Who lost them <small>about how many souls</small></h3>${inks(F)}${sheet.scale(made.map(row), "", { cls: "long" })}</section>` : "") +
        (clean.length && worst ? `<section class="block"><h3>No costly mistake <small>${clean.length} players</small></h3><ul class="case-who">${clean.map((P) => who.of(P.slot)).map((p) => `<li title="${esc(p.h.name)}">${sheet.face(p.h.icon, 36)}<span>${esc(p.name)}</span></li>`).join("")}</ul></section>` : "");

}
