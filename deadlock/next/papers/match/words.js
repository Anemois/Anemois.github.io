// The words of a match's review that both looks of its file say: what else the match shows, the facts behind a mistake, the objectives by
// name, and the way from a time to the map table. Used by review.js (today's page) and sheets/ (godot.html). Data in, HTML out.

import { esc, num, mmss, short } from "../file/parts.js";
import { TEAMS } from "../matches/screen.js";
import { LEAD_HELD, LEAD_SHARE } from "../../match/numbers.js";
import { OBJ_SOULS } from "../../match/structures.js";
import { REJUV_FOR } from "../../match/decided.js";
import { ALONE_M } from "../../match/fights.js";

export const pct = (x) => `${Math.round(x * 100)}%`;
export const souls = (x) => `≈${short(Math.round(x / 50) * 50)}`;
const times = (n) => (n === 1 ? "once" : `${n} times`);
const list = (names) => names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : names[0] || "";


// a time that leads to that second on the map table, a few seconds before it, with the heroes in it marked
// and a line back to the finding; `F.A.paths` false: plain text. The desk gives `F.boardAddress`, which keeps
// the player picked and the shelf the reel came from.
export function boardLink(F) {

    if(!F.A?.paths || !F.board)
        return null;
    return (t, c, slots = []) => {

        const at = Math.max(0, Math.round(t)), m = [...new Set(slots)];
        if(F.boardAddress)
            return F.boardAddress(at, c, m);
        const q = new URLSearchParams({ tab: "board", t: at, c });
        if(m.length)
            q.set("m", m.join("."));
        return `#/match/${F.id}?${q}`;

    };

}


// the objectives in a stretch, named once each with a count: "2 Guardians and the Mid Boss"
export function objNames(objs) {

    const n = {};
    for(const o of objs)
        n[o.name] = (n[o.name] || 0) + 1;
    return list(Object.entries(n).map(([k, c]) => (c > 1 ? `${c} ${k}${k.endsWith("s") ? "es" : "s"}` : `the ${k}`)));

}

// What else the match shows, someone who left first: [{title, body, why (a better way), sure}]. `at(t, case, slots, seconds before)`: a time as a
// link to the map table; `team(t)`: a team's name
export function notesOf(A, { at, team }) {

    const note = (title, body, why, sure) => ({ title, body, why, sure });
    const idle = A.idle.map((x) => note("A lead not used", `${team(x.team)} led by ${LEAD_HELD / 1000}k+ (${LEAD_SHARE * 100}%+ of the other team's souls) from ${at(x.from, "idle")} to ${mmss(x.to)}, up to ${short(x.peak)}, and took no objective.`,
        "Push side waves into their Guardians or Walkers while ahead: a lead you don't use shrinks, because kills on your team are worth more to the side that is behind.", "likely"));
    const unconverted = [0, 1].filter((t) => A.fightsWon[t].won >= 3 && A.fightsWon[t].converted <= A.fightsWon[t].won / 3).map((t) =>
        note("Fights won for nothing", `${team(t)} won ${A.fightsWon[t].won} fights and took an objective after ${A.fightsWon[t].converted ? "only " + A.fightsWon[t].converted : "none"} of them.`,
            "After a won fight the enemy is a hero or more short until they respawn (38 s at 20:00, up to 90 s late): push the nearest Guardian or Walker with the wave, or take the Mid Boss.", "likely"));
    const freeBoss = (A.freeBoss || []).map((b) => note("Mid Boss let go", `${team(1 - b.by)} let ${team(b.by)} take the Mid Boss at ${at(b.t, "boss", [], 20)} with nobody dying around it, ${b.alive[1 - b.by]} heroes up against ${b.alive[b.by]}.`,
        "Contest it unless outnumbered: heroes in the pit take damage, and the Rejuvenator gives extra lives for the next fights. If it can't be reached, take a Walker at the same time.", "maybe"));
    const stolen = (A.stolen || []).map((b) => note("Mid Boss stolen", `${team(1 - b.by)} killed the Mid Boss at ${at(b.t, "boss", [], 20)} and ${team(b.by)} took the Rejuvenator.`,
        "Kill it only with the pit held, and grab the Rejuvenator straight away: whoever picks it up gets the extra lives, not whoever landed the kill.", "sure"));
    const rejuv = (A.rejuv || []).map((r) => note("Rejuvenator not used", `${team(r.by)} took the Rejuvenator at ${at(r.t, "rejuv")} and no structure fell to them in the ${REJUV_FOR / 60} minutes it lasted` +
        `${!r.deaths[0] && !r.deaths[1] ? ", while nobody died" : `, while ${r.deaths[0] ? `they died ${times(r.deaths[0])}` : "none of them died"} and ${team(1 - r.by)} ${r.deaths[1] ? `died ${times(r.deaths[1])}` : "lost nobody"}`}` +
        `${r.against.length ? ` and took ${objNames(r.against.map((name) => ({ name })))}` : ""}.`,
    "Push with it up: each revive brings a hero back where they fell after 3 s, so a fight at an enemy Walker or Base Guardian costs far less than usual. Go for the nearest Walker, or the base once the Walkers are down.", r.sure));
    const outnumbered = (A.short || []).map((x, t) => ({ ...x, t })).filter((x) => x.short.length >= 2 && x.short.length * 2 >= x.lost).map((x) =>
        note("Fights with fewer heroes", `${team(x.t)} lost ${x.short.length === x.lost ? (x.lost === 2 ? "both" : "all " + x.lost) : `${x.short.length} of ${x.lost}`} fights after the lanes with fewer heroes there than the enemy: ` +
            `${list(x.short.map((f) => `${f.own} against ${f.foe} at ${at(f.t, "fight", f.slots)}${f.away ? ` with ${f.away} away` : ""}`))}.`,
        "Move to objectives and into enemy jungle as a group, and back off when heroes are missing until they are there: a hero short, a fight is much harder to win, and each death gives the enemy a respawn's time to push.", "likely"));
    const left = [0, 1].map((t) => (A.left || []).filter((x) => x.team === t)).filter((l) => l.length).map((l) =>
        note("Someone left", `${team(l[0].team)} played ${l.length > 1 ? `${l.length} heroes` : "a hero"} short from ${list(l.map((x) => mmss(x.t)))}, after ${l.length > 1 ? `${l.length} of its players` : "one of its players"} left the match.`,
            "From then on the game was uneven: fights it lost a hero short aren't read as grouping mistakes, and nobody who left is judged on farm or items.", "sure"));
    return [...left, ...idle, ...unconverted, ...outnumbered, ...freeBoss, ...stolen, ...rejuv];

}


// facts behind one mistake, as short numbers; at(t, case) turns a time into a link to the board
export function factsOf(m, I, at = (t) => mmss(t)) {

    const fell = (o) => `${esc(o.name)} fell ${mmss(o.t)}${o.alive ? ` with your team ${o.alive[m.team]} up against ${o.alive[1 - m.team]}` : ""}${OBJ_SOULS[o.name] ? `, ${num(OBJ_SOULS[o.name])} souls to them` : ""}`;
    const ally = (d) => d.ally == null ? "" : `closest teammate ${Math.round(d.ally)} m${d.ally <= ALONE_M && d.allyFought ? ", fighting too" : ""}`;
    const deathList = (ds) => ds.map((d) => {

        const notes = [d.own != null ? `${d.own} against ${d.foe}` : "", ...(d.fell || []).map(fell), ally(d)].filter(Boolean);
        return `${at(d.t, "death")}${notes.length ? ` (${notes.join("; ")})` : ""}`;

    }).join(", ");
    const dropped = (ds) => ds.reduce((n, d) => n + d.drop, 0), missed = (ds) => ds.reduce((n, d) => n + d.missed, 0);
    switch(m.key) {

        case "dead-objective":
            return `Died ${deathList(m.deaths)}. Dropped ${short(dropped(m.deaths))} souls, missed about ${short(Math.round(missed(m.deaths) / 50) * 50)} while dead.`;
        case "lane":
            return `${short(m.mine)} souls against ${short(m.theirs)}; last hits ${Math.round(m.lh)} against ${Math.round(m.foeLh)}${m.laneDeaths ? `; ${m.laneDeaths} death${m.laneDeaths > 1 ? "s" : ""}` : ""}.`;
        case "farm":
            return `${Math.round(m.perMin)} souls a minute; ${m.vsTypical ? "typical player" : "lobby median"} ${Math.round(m.base)}, your team's median ${Math.round(m.teamMed)}. After 9:00: jungle ${Math.round(m.jungle)} a minute (lobby ${Math.round(m.jungleMed || 0)}), troopers ${Math.round(m.lane)} (lobby ${Math.round(m.laneMed || 0)}).` +
                (m.farmTime != null && m.farmTimeMed != null ? ` From 10:00: farming ${pct(m.farmTime)} of your time alive (teammates' median ${pct(m.farmTimeMed)}), out of combat ${pct(m.outTime)}.` : "");
        case "unspent":
            return m.list.map((x) => `${at(x.t, "unspent")}: ${short(x.souls)} unspent; next buy <span class="rv-item" title="${esc(I(x.item).name)}">${esc(I(x.item).name)}</span> at ${mmss(x.bought)}`).join("<br>");

    }
    return "";

}


// the player picker: everyone in the match with an account, each option the address of the same sheet
// with them picked; `addressOf(account | null)`
export function picker(F, pick, addressOf, H) {

    if(!F.teams.some((t) => t.players.some((p) => p.account)))
        return "";
    const opt = (p) => `<option value="${esc(addressOf(p.account))}"${p.account === pick ? " selected" : ""}>${esc(p.name || "Account " + p.account)} · ${esc(H(p.hero).name)}</option>`;
    return `<label class="rv-pick"><span>Player</span><select data-filter aria-label="Player"><option value="${esc(addressOf(null))}"${pick ? "" : " selected"}>Everyone</option>` +
        [0, 1].map((t) => `<optgroup label="${TEAMS[t]}">${F.teams[t].players.filter((p) => p.account).map(opt).join("")}</optgroup>`).join("") + `</select></label>`;

}
