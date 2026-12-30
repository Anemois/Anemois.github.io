// Who died most, where, and to what? Everyone's deaths on the game's own map, both teams' counts beside it, then everyone on one scale with
// what killed them folded under it.

import { esc, mmss } from "../../file/parts.js";
import * as sheet from "../../case.js";
import { HELD, KILL_KINDS } from "../../../match/killers.js";
import { MAP, toBoard } from "../../../data/mapdata.js";
import { pct } from "../words.js";
import { TEAMS, beside, clock, inks, median, people, stretches } from "./pieces.js";

const KINDS = { gun: "Guns", ability: "Abilities", melee: "Melee", other: "Items, other", units: "Troopers, structures" };
const HELD_WORD = { stun: "stunned", sleep: "asleep", tether: "tethered", root: "rooted" };
const PHASES = [{ k: "all", label: "All", from: 0, to: Infinity }, { k: "lane", label: "To 9:00", from: 0, to: 540 }, { k: "mid", label: "9:00 to 20:00", from: 540, to: 1200 }, { k: "late", label: "20:00 on", from: 1200, to: Infinity }];
const secs = (x) => `${Math.round(x)} s`;
const died = (n) => `${n} death${n === 1 ? "" : "s"}`;

export const unluckiest = (A) => A.players.reduce((a, P) => (P.deaths > (a?.deaths || 0) ? P : a), null);


// The map with everyone who died in the stretch chosen: light the Hidden King, dark the Archmother, as on the map table; hollow who died alone;
// red the one the sheet speaks of, with a line from where their killer stood
function map(F, me, who, { dm, pick, to }, at) {

    const { A, board: B } = F, M = A.map;
    if(!M)
        return "";
    const phase = PHASES.find((x) => x.k === dm) || PHASES[0], inPhase = (t, x = phase) => t >= x.from && t < x.to, shown = M.deaths.filter((d) => inPhase(d.t));
    // where it happened: as recorded with the death, else where they were last seen
    const raw = new Map(A.fights.flatMap((f) => f.list).map((d) => [`${d.slot}:${d.t}`, d])), seen = (slot, t) => {

        const i = B ? B.people.findIndex((p) => p.slot === slot) : -1;
        for(let s = Math.min(B?.end ?? 0, Math.round(t)); i >= 0 && s >= Math.max(0, t - 5); s--)
            if(!isNaN(B.pos[i][s * 2]))
                return { x: B.pos[i][s * 2], y: B.pos[i][s * 2 + 1] };
        return null;

    };
    const spot = (q) => `left:${(q.x * 100).toFixed(2)}%;top:${(q.y / MAP.aspect * 100).toFixed(2)}%`;
    // (a time isn't written over another one, they all stand beside the map too)
    const written = [], free = (q) => { const x = q.x > 0.8 ? q.x - 0.2 : q.x; return !written.some((o) => Math.abs(o[0] - x) < 0.18 && Math.abs(o[1] - q.y) < 0.07) && written.push([x, q.y]); };
    const dots = shown.map((d) => {

        const r = raw.get(`${d.slot}:${d.t}`), q = r?.pos ? toBoard(r.pos) : seen(d.slot, d.t), k = r?.kpos ? toBoard(r.kpos) : null, mine = d.slot === me?.slot, p = who.of(d.slot), by = who.of(d.killer);
        if(!q)
            return "";
        const says = `${p?.h.name || "A hero"}${p?.named ? ` (${p.name})` : ""} died at ${mmss(d.t)}${by ? ` to ${by.h.name}` : ""}, ${d.alone ? "alone" : `in a fight, ${TEAMS[0]} lost ${d.fight[0]} and ${TEAMS[1]} ${d.fight[1]}`}`;
        const how = `class="t${d.team}${d.alone ? " alone" : ""}${mine ? " on" : ""}" style="${spot(q)}" title="${esc(says)}"`, href = at.to?.(d.t - 8, "died", [d.slot, by && d.killer]);
        const line = mine && k ? `<svg viewBox="0 0 1000 ${Math.round(MAP.aspect * 1000)}" aria-hidden="true"><path d="M${(k.x * 1000).toFixed(0)} ${(k.y * 1000).toFixed(0)}L${(q.x * 1000).toFixed(0)} ${(q.y * 1000).toFixed(0)}"/></svg>` : "";
        return line + (href ? `<a ${how} href="${esc(href)}" aria-label="${esc(says)}"></a>` : `<i ${how}></i>`) + (mine && free(q) ? `<b style="${spot(q)}"${q.x > 0.8 ? ` class="left"` : ""}>${mmss(d.t)}</b>` : "");

    }).join("");
    const w = F.won ?? 0, count = (t, f) => shown.filter((d) => d.team === t && f(d)).length;
    const rows = [["Deaths", () => true], ["Died alone", (d) => d.alone, "alone"], ...(M.mid != null ? [["On the enemy's half", (d) => d.enemyHalf]] : []), ["As an objective fell", (d) => d.fell]];
    const lost = M.unplacedAt.filter((t) => inPhase(t)).length, name = me && who.of(me.slot).name, mine = shown.filter((d) => d.slot === me?.slot);
    return `<section class="block"><h3>Where they died</h3>${stretches(PHASES.map((x) => ({ k: x.k, label: x.label, n: M.deaths.filter((d) => inPhase(d.t, x)).length })), phase.k, (k) => to("deaths", pick, { dm: k }))}<div class="ms-where">` +
        `<div class="ms-map" data-near="xy" style="aspect-ratio:1/${MAP.aspect}"><img src="./web/map.svg" alt="" width="1000" height="1113">${dots}</div><div>` +
        `<table class="ms-counts"><thead><tr><td></td><th scope="col"><i class="t${w}"></i>${TEAMS[w]}</th><th scope="col"><i class="t${1 - w}"></i>${TEAMS[1 - w]}</th></tr></thead><tbody>${rows.map(([label, f, hollow]) => `<tr><th scope="row">${label}${hollow ? ` <i class="t0 alone"></i>` : ""}</th><td>${count(w, f)}</td><td>${count(1 - w, f)}</td></tr>`).join("")}</tbody></table>` +
        (me ? `<p class="ms-mine"><b><i class="on"></i>${esc(name)}</b>${mine.length ? mine.map((d) => at(d.t, "died", [d.slot, d.killer], 8)).join(", ") : "no deaths"}${phase.k !== "all" ? ` (${phase.label})` : ""}</p>` : "") +
        (lost ? `<p class="by">${died(lost)} without a position</p>` : "") + `</div></div></section>`;

}


export function deaths(F, env) {

    const { H, pick, to } = env, { A } = F, who = people(F, H), at = clock(F), picked = pick ? A.players.find((P) => Number(P.account_id) === pick) : null, me = picked || unluckiest(A);
    const by = (P) => (P.killed?.top ? A.players.find((x) => x.team !== P.team && x.hero_id === P.killed.top.hero_id) : null), usual = median(A.players.map((P) => P.held?.held || 0));
    const mainly = (P) => (P.killed ? KILL_KINDS.reduce((a, k) => (P.killed.shares[k] > P.killed.shares[a] ? k : a)) : null);
    const says = (P) => [P.killed && `mostly ${KINDS[mainly(P)].toLowerCase()}`, P.killed?.top && `${H(P.killed.top.hero_id).name} did ${pct(P.killed.top.share)}`].filter(Boolean).join(", ");
    const under = (P) => {

        const K = P.killed, C = P.held, killer = by(P), first = killer && A.map?.deaths.find((d) => d.slot === P.slot && d.killer === killer.slot);
        const kinds = K ? sheet.scale(KILL_KINDS.filter((k) => K.shares[k] > 0).sort((a, b) => K.shares[b] - K.shares[a]).map((k) => ({ name: KINDS[k], sub: "", v: K.shares[k] * 100, says: pct(K.shares[k]) })), "", { cls: "close" }) : "";
        const held = A.held ? `<p>${C?.held >= 0.5 ? `Held for ${secs(C.held)} by enemy heroes (${HELD.filter((k) => C.kinds[k] >= 0.5).map((k) => `${HELD_WORD[k]} ${secs(C.kinds[k])}`).join(", ")}), the middle player ${secs(usual)}` : `Never held for long; the middle player ${secs(usual)}`}.</p>` : "";
        return kinds + held + (first ? `<p>${esc(H(killer.hero_id).name)} first killed them at ${at(first.t, "killer", [P.slot, killer.slot], 8)}.</p>` : "") + (P.account_id ? `<p class="case-links"><a href="${esc(to("deaths", Number(P.account_id)))}">Their deaths on the map</a></p>` : "");

    };
    const list = A.players.slice().sort((a, b) => b.deaths - a.deaths), most = Math.max(1, list[0].deaths), told = A.killed || A.held;
    return (me ? sheet.lead({ value: me.deaths, word: picked ? `${me.deaths === 1 ? "Death" : "Deaths"} of ${who.of(me.slot).name}` : `${who.of(me.slot).name} died most`, note: [says(me), `the middle player died ${median(A.players.map((P) => P.deaths))} times`].filter(Boolean).map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join(". "), art: H(me.hero_id).card || "" }) : "") + map(F, me, who, env, at) +
        (told ? `<section class="block"><h3>What killed them <small>deaths</small></h3>${inks(F)}${sheet.scale(list.map((P) => { const p = who.of(P.slot); return { name: p.name, sub: says(P) || beside(p), face: p.h.icon || "", v: P.deaths / most * 100, says: P.deaths, pale: p.lost, on: P === picked, key: `died-${P.slot}`, more: under(P) }; }), "", { cls: "long" })}</section>` : "");

}
