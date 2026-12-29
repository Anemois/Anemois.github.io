// What stands round the map while a match plays on it (matchplay.js): both teams with who is up, and the match as one timeline. Data in, HTML out.
// On the timeline the winner is above the even line, as on the first screen of their file; light is the Hidden King, dark the Archmother, as on the map.

import { face, TEAMS } from "./mapsheet.js";
import { esc } from "./folders.js";
import { mmss, short } from "./file/parts.js";

export { mmss };
export const SPEEDS = [4, 12, 30];

// where the even line is, how high the lead and a fight may go over and under it, and the rows of what fell, in hundredths of the graph's height
const EVEN = 61, LEAD = [46, 24], FIGHT = [44, 27], FELL = [6, 95];
const SIZE = { Walker: "mid", Patron: "big", "Weakened Patron": "big", "Mid Boss": "boss" };
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const PLAY = icon("M7 4l13 8-13 8z"), PAUSE = icon("M6 4h4v16H6zM14 4h4v16h-4z");
const pc = (v) => v.toFixed(2);

export const controls = () => `<button type="button" data-jump="-1" aria-label="Last kill or structure" title="Last kill or structure">${icon("M5 4h2.5v16H5zM20 4v16L8.5 12z")}</button>` +
    `<button type="button" class="mp-go" data-act="play" aria-label="Play" title="Play (Space)">${PLAY}${PAUSE}</button>` +
    `<button type="button" data-jump="1" aria-label="Next kill or structure" title="Next kill or structure">${icon("M16.5 4H19v16h-2.5zM4 4v16l11.5-8z")}</button>` +
    `<span role="group" aria-label="Speed">${SPEEDS.map((x) => `<button type="button" data-speed="${x}" aria-pressed="false" aria-label="${x} times as fast">${x}×</button>`).join("")}</span>`;


// a team's people: {slot, hero, name} each. What changes while it plays is written by matchplay.js, by `data-r`
export const side = (team, people) => `<h3><i class="t${team}"></i>${TEAMS[team]}</h3><p><b data-r="k${team}">0</b> kills</p><p><b data-r="a${team}">6</b> alive</p><p class="mp-boss" data-r="boss${team}"></p><div>` +
    people.map((p) => `<button type="button" class="mp-hero" data-slot="${p.slot}" aria-pressed="false">${p.hero ? face(p.hero) : ""}<span>${esc(p.hero?.name || "Hero")}<small>${esc(p.name || "")}</small></span><b></b></button>`).join("") + `</div>`;


// the match from its first to its last second. `T`: as match/play.js gives it
export function graph(T) {

    const { up, end, lead, fights, fell, turn, best } = T, X = (t) => t / end * 100;
    const high = Math.max(1000, ...lead.map((x) => x[1])), low = Math.min(-1000, ...lead.map((x) => x[1]));
    // one scale over and under the line, unless the losers were never far ahead
    const unit = Math.min(LEAD[0] / high, LEAD[1] / -low), Y = (v) => EVEN - v * unit;
    const area = lead.length ? `M0 ${EVEN}` + lead.map(([t, v]) => `L${pc(X(t) * 10)} ${pc(Y(v))}`).join("") + `L${pc(X(lead.at(-1)[0]) * 10)} ${EVEN}Z` : "";
    const red = turn && area ? `<clipPath id="mp-turn"><rect x="${pc(X(turn.from) * 10)}" y="0" width="${pc(X(turn.to - turn.from) * 10)}" height="100"/></clipPath><path class="on" d="${area}" clip-path="url(#mp-turn)"/>` : "";
    // a fight stands on the line: over it whom the winners killed in it, under it whom the losers did
    const most = [Math.max(1, ...fights.map((f) => f.lost[1 - up])), Math.max(1, ...fights.map((f) => f.lost[up]))], one = Math.min(7, FIGHT[0] / most[0], FIGHT[1] / most[1]);
    const bar = (f, n, over) => (n ? `<i class="f t${over ? up : 1 - up}${best && f.t === best.t ? " best" : ""}" style="left:${pc(X(f.t))}%;width:${pc(X(f.end - f.t))}%;height:${pc(n * one)}%;${over ? `bottom:${pc(100 - EVEN)}%` : `top:${EVEN}%`}"></i>` : "");
    const minutes = Array.from({ length: Math.floor(end / 300) }, (_, i) => (i + 1) * 300).filter((t) => t < end - 60).map((t) => `<span style="left:${pc(X(t))}%">${mmss(t)}</span>`).join("");
    return (area ? `<svg viewBox="0 0 1000 100" preserveAspectRatio="none"><path d="${area}"/>${red}</svg>` : "") + `<i class="mp-even" style="top:${EVEN}%"></i>` +
        fights.map((f) => bar(f, f.lost[1 - up], true) + bar(f, f.lost[up], false)).join("") +
        fell.map((o) => `<i class="o t${o.by} ${SIZE[o.name] || ""}" style="left:${pc(X(o.t))}%;top:${FELL[o.by === up ? 0 : 1]}%"></i>`).join("") +
        `<span class="mp-side" style="bottom:${100 - EVEN}%"><i class="t${up}"></i><b>${TEAMS[up]}</b></span><span class="mp-side" style="top:${EVEN}%"><i class="t${1 - up}"></i><b>${TEAMS[1 - up]}</b></span>` +
        `<div class="mp-min">${minutes}</div>`;

}


// what stands over the stretch that decided it, and where
export function turnLabel({ turn, end }) {

    if(!turn)
        return "";
    const mid = (turn.from + turn.to) / 2 / end * 100, at = mid > 65 ? "right:0" : mid < 35 ? "left:0" : `left:${pc(mid)}%;transform:translateX(-50%)`;
    return `<span style="${at}">${turn.sure === "sure" ? "Decided" : "Largest swing"} ${mmss(turn.from)} to ${mmss(turn.to)}, +${short(turn.gain)} souls</span>`;

}


// a moment in words. `now`: from match/play.js; `lead`: team 0's souls ahead, or null; `nameOf`: slot -> hero
export function moment(now, lead, nameOf) {

    if(now?.fell) {

        const { name, by, stolen, boss } = now.fell;
        return boss ? `${TEAMS[by]} ${stolen ? "steals" : "takes"} the Mid Boss` : name === "Weakened Patron" ? `${TEAMS[by]} wins the match` : `${TEAMS[by]} takes ${/^[AEIOU]/.test(name) ? "an" : "a"} ${name}`;

    }
    if(now?.death)
        return `${nameOf(now.death.slot) || "A hero"} falls${nameOf(now.death.killer) ? ` to ${nameOf(now.death.killer)}` : ""}`;
    if(now?.fight)
        return now.lost[0] + now.lost[1] ? `Fight: ${TEAMS[0]} ${now.lost[1]}, ${TEAMS[1]} ${now.lost[0]}` : "A fight begins";
    if(lead == null)
        return "";
    // (between two samples the souls are only about known)
    return Math.abs(lead) < 500 ? "Souls about even" : `${TEAMS[lead > 0 ? 0 : 1]} about ${Math.abs(lead) >= 1e4 ? Math.round(Math.abs(lead) / 1e3) + "k" : short(Math.round(Math.abs(lead) / 100) * 100)} souls ahead`;

}
