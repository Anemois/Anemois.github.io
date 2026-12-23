// The analysis on one match's page: what decided the match, and each player's costliest macro
// mistakes. analysis.js does the reading; this file only draws it.
import { SURE, LEAD_HELD, LEAD_SHARE, OBJ_SOULS, TIME_FROM, LATE_FROM, REJUV_FOR, KILL_KINDS, HELD, ITEM_OFF, ALONE_M } from "./analysis.js";
import { esc, short, num, mmss, img, TEAMS, LANES, card, stat, help, tabs } from "./ui.js";
import { groundPaths } from "./ground.js";


const sureTag = (k) => `<span class="sure s-${k}">${SURE[k]}</span>`;
const pct = (x) => `${Math.round(x * 100)}%`;
const souls = (x) => `≈${short(Math.round(x / 50) * 50)}`;
const times = (n) => (n === 1 ? "once" : `${n} times`);
const secs = (x) => `${Math.round(x)} s`;
const HELD_WORD = { stun: "stunned", sleep: "asleep", tether: "tethered", root: "rooted" };
const median = (a) => {

    const s = [...a].sort((x, y) => x - y), m = s.length >> 1;
    return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0;

};
const list = (names) => names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : names[0] || "";


// The objectives in a stretch, named once each with a count: "2 Guardians and the Mid Boss".
function objNames(objs) {

    const n = {};
    for(const o of objs)
        n[o.name] = (n[o.name] || 0) + 1;
    return list(Object.entries(n).map(([k, c]) => (c > 1 ? `${c} ${k}${k.endsWith("s") ? "es" : "s"}` : `the ${k}`)));

}


// What decided it: the winner's best stretch, what happened in it, and leads nobody used.
// boardAt(t, case, slots), when given, links the turning point and each timed note to the Board tab at
// that moment, with the heroes involved marked (matches.js CASES).
export function decidedCard(A, boardAt = null) {

    const T = A.turn, won = A.won;
    // a time in a note, as a link to the board a few seconds before it
    // (lead: seconds before it; a Mid Boss opens earlier, to show who stood around the pit)
    const at = (t, c, slots = [], lead = 5) => boardAt ? `<a class="to-board" href="${boardAt(t - lead, c, slots)}">${mmss(t)}</a>` : mmss(t);
    let head;
    if(T) {

        const fight = T.fights.filter((f) => f.winner === won).sort((a, b) => b.list.length - a.list.length)[0];
        const took = T.objectives.filter((o) => o.by === won);
        const fightText = fight ? `won a ${fight.lost[1 - won]}-for-${fight.lost[won]} fight at ${mmss(fight.start)}${fight.size ? `, ${fight.size[won]} heroes against ${fight.size[1 - won]}` : ""}` : "";
        const what = {
            "fight-objective": `${fightText}, then took ${objNames(took)}`,
            fight: fightText,
            objective: `took ${objNames(took)}`,
            picks: `picked off ${T.kills[won]} heroes for ${T.kills[1 - won]}`,
            farm: "pulled ahead on farm, without winning a fight",
        }[T.kind];
        head = `<div class="turn-head"><span class="ptag">Turning point ${sureTag(T.sure)}</span>` +
            `<h3><span class="t${won}">${esc(TEAMS[won])}</span> ${esc(what)}</h3>` +
            `<p class="dl-dim">${boardAt ? `<a class="to-board" href="${boardAt(fight ? fight.start - 5 : T.from, "turn", fight ? fight.list.flatMap((d) => [d.slot, d.killer]).filter((x) => x != null) : [])}" title="This stretch on the board"><i aria-hidden="true">⌖</i>${mmss(T.from)} to ${mmss(T.to)}</a>` : `${mmss(T.from)} to ${mmss(T.to)}`}: ${T.before >= 0 ? "+" : "−"}${short(Math.abs(T.before))} became ${T.after >= 0 ? "+" : "−"}${short(Math.abs(T.after))}</p></div>`;

    }
    else
        head = `<div class="turn-head"><span class="ptag">Turning point</span><h3><span class="t${won}">${esc(TEAMS[won])}</span> pulled ahead steadily</h3></div>`;

    const facts = `<div class="dl-strip small">` +
        (T ? stat(`+${short(T.gain)}`, "Souls won in it", `${Math.round(T.share * 100)}% of the winner's gain`) : "") +
        stat(A.forGood && A.forGood > A.lead[1]?.[0] ? mmss(A.forGood) : "Start", "Ahead for good from") +
        (A.comeback ? stat(`−${short(A.comeback.down)}`, "Came back from", mmss(A.comeback.at)) : "") +
        stat(`${A.fightsWon[won].won} / ${A.fightsWon[1 - won].won}`, "Fights won", `${A.fightsWon[won].converted} / ${A.fightsWon[1 - won].converted} turned into objectives`) +
        stat(A.objectives.filter((o) => o.by === won && !o.boss).length + " / " + A.objectives.filter((o) => o.by !== won && !o.boss).length, "Objectives taken", `${esc(TEAMS[won])} / ${esc(TEAMS[1 - won])}`) +
        `</div>`;
    const idle = A.idle.map((x) => `<li><span class="t${x.team}">${esc(TEAMS[x.team])}</span> led by ${LEAD_HELD / 1000}k+ (${LEAD_SHARE * 100}%+ of the other team's souls) from ${at(x.from, "idle")} to ${mmss(x.to)}, up to ${short(x.peak)}, and took no objective. ` +
        `<span class="dl-dim">Push side waves into their Guardians or Walkers while ahead: a lead you don't use shrinks, because kills on your team are worth more to the side that is behind.</span> ${sureTag("likely")}</li>`).join("");
    // a team that kept winning fights without taking anything after them
    const unconverted = [0, 1].filter((t) => A.fightsWon[t].won >= 3 && A.fightsWon[t].converted <= A.fightsWon[t].won / 3).map((t) =>
        `<li><span class="t${t}">${esc(TEAMS[t])}</span> won ${A.fightsWon[t].won} fights and took an objective after ${A.fightsWon[t].converted ? "only " + A.fightsWon[t].converted : "none"} of them. ` +
        `<span class="dl-dim">After a won fight the enemy is a hero or more short until they respawn (38 s at 20:00, up to 90 s late): push the nearest Guardian or Walker with the wave, or take the Mid Boss.</span> ${sureTag("likely")}</li>`).join("");
    // a Mid Boss the other team let go without a fight while not outnumbered
    const freeBoss = (A.freeBoss || []).map((b) => `<li><span class="t${1 - b.by}">${esc(TEAMS[1 - b.by])}</span> let <span class="t${b.by}">${esc(TEAMS[b.by])}</span> take the Mid Boss at ${at(b.t, "boss", [], 20)} ` +
        `with nobody dying around it, ${b.alive[1 - b.by]} heroes up against ${b.alive[b.by]}. ` +
        `<span class="dl-dim">Contest it unless outnumbered: heroes in the pit take damage, and the Rejuvenator gives extra lives for the next fights. If it can't be reached, take a Walker at the same time.</span> ${sureTag("maybe")}</li>`).join("");
    // a Mid Boss one team killed and the other took the Rejuvenator from
    const stolen = (A.stolen || []).map((b) => `<li><span class="t${1 - b.by}">${esc(TEAMS[1 - b.by])}</span> killed the Mid Boss at ${at(b.t, "boss", [], 20)} ` +
        `and <span class="t${b.by}">${esc(TEAMS[b.by])}</span> took the Rejuvenator. ` +
        `<span class="dl-dim">Kill it only with the pit held, and grab the Rejuvenator straight away: whoever picks it up gets the extra lives, not whoever landed the kill.</span> ${sureTag("sure")}</li>`).join("");
    // a Rejuvenator taken and not pushed with
    const rejuv = (A.rejuv || []).map((r) => `<li><span class="t${r.by}">${esc(TEAMS[r.by])}</span> took the Rejuvenator at ${at(r.t, "rejuv")} ` +
        `and no structure fell to them in the ${REJUV_FOR / 60} minutes it lasted${!r.deaths[0] && !r.deaths[1] ? ", while nobody died" : `, while ${r.deaths[0] ? `they died ${times(r.deaths[0])}` : "none of them died"} and <span class="t${1 - r.by}">${esc(TEAMS[1 - r.by])}</span> ${r.deaths[1] ? `died ${times(r.deaths[1])}` : "lost nobody"}`}` +
        `${r.against.length ? ` and took ${objNames(r.against.map((name) => ({ name })))}` : ""}. ` +
        `<span class="dl-dim">Push with it up: each revive brings a hero back where they fell after 3 s, so a fight at an enemy Walker or Base Guardian costs far less than usual. Go for the nearest Walker, or the base once the Walkers are down.</span> ${sureTag(r.sure)}</li>`).join("");
    // fights a team kept losing with fewer heroes there than the enemy
    const outnumbered = (A.short || []).map((x, t) => ({ ...x, t })).filter((x) => x.short.length >= 2 && x.short.length * 2 >= x.lost).map((x) =>
        `<li><span class="t${x.t}">${esc(TEAMS[x.t])}</span> lost ${x.short.length === x.lost ? (x.lost === 2 ? "both" : "all " + x.lost) : `${x.short.length} of ${x.lost}`} fights after the lanes with fewer heroes there than the enemy: ` +
        `${list(x.short.map((f) => `${f.own} against ${f.foe} at ${at(f.t, "fight", f.slots)}${f.away ? ` with ${f.away} away` : ""}`))}. ` +
        `<span class="dl-dim">Move to objectives and into enemy jungle as a group, and back off when heroes are missing until they are there: a hero short, a fight is much harder to win, and each death gives the enemy a respawn's time to push.</span> ${sureTag("likely")}</li>`).join("");
    // players who left: the rest of the reading comes from an uneven game
    const left = [0, 1].map((t) => (A.left || []).filter((x) => x.team === t)).filter((l) => l.length).map((l) =>
        `<li><span class="t${l[0].team}">${esc(TEAMS[l[0].team])}</span> played ${l.length > 1 ? `${l.length} heroes` : "a hero"} short from ${list(l.map((x) => mmss(x.t)))}, after ${l.length > 1 ? `${l.length} of its players` : "one of its players"} left the match. ` +
        `<span class="dl-dim">From then on the game was uneven: fights it lost a hero short aren't read as grouping mistakes, and nobody who left is judged on farm or items.</span> ${sureTag("sure")}</li>`).join("");
    const notes = left + idle + unconverted + outnumbered + freeBoss + stolen + rejuv;
    return card("What decided it", head + facts + (notes ? `<ul class="idle">${notes}</ul>` : ""), help("turn"), "decided");

}


// Facts behind one mistake, as short numbers.
// at(t, case) turns a time into a link to the board, or leaves it as text.
function factsOf(m, L, at = (t) => mmss(t)) {

    // heroes up on each side as it fell (your side first): the death left the team one short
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
            return m.list.map((x) => `${at(x.t, "unspent")}: ${short(x.souls)} unspent; next buy ${L.itemIcon(x.item)} at ${mmss(x.bought)}`).join("<br>");

    }
    return "";

}


// Everyone's mistakes, team by team. A player's row shows their total and costliest mistake; it
// opens to all of them with the facts and a better option. `focus` (an account id, from a player's
// page) opens that player's row. boardAt(t, case, slots) links each timed fact to the Board tab.
export function mistakesCard(A, L, nameOf, focus = null, boardAt = null) {

    // the lobby's largest total sets the length of every cost gauge, so the twelve rows compare at a glance
    const most = Math.max(0, ...A.players.map((P) => P.total || 0));
    const row = (P) => {

        const top = P.mistakes[0];
        const income = P.net_worth + P.dropped;
        const gauge = P.total ? `<i class="mi-gauge"><i style="width:${((P.total || 0) / most * 100).toFixed(1)}%"></i></i>` : "";
        const sum = `<summary><span class="who">${img(L.H(P.hero_id).icon, L.H(P.hero_id).name)}<span class="nm">${nameOf(P) ? `${esc(nameOf(P))}<small>${esc(L.H(P.hero_id).name)}</small>` : esc(L.H(P.hero_id).name)}</span></span>` +
            `<span class="top">${top ? esc(top.title) : P.gone != null ? `Left the match at ${mmss(P.gone)}` : "No costly mistake found"}</span>` +
            `<b class="cost${P.total ? "" : " none"}">${P.total ? souls(P.total) : "–"}${P.total && income && P.total < income ? `<small>${Math.round((P.total / income) * 100)}% of income</small>` : ""}${gauge}</b></summary>`;
        const body = P.mistakes.map((m) => `<li><div class="mt"><b>${esc(m.title)}</b>${m.cost != null ? `<span class="cost">${souls(m.cost)}</span>` : ""}${sureTag(m.sure)}</div>` +
            `<p class="facts">${factsOf(m, L, boardAt ? (t, c) => `<a class="to-board" href="${boardAt(t - 5, c, [P.slot])}">${mmss(t)}</a>` : undefined)}</p><p class="better">${esc(m.better)}</p></li>`).join("");
        const mine = focus && P.account_id === focus;
        return `<details class="mist${top ? "" : " clean"}${mine ? " me" : ""}"${mine ? " open" : ""}>${sum}${body ? `<ul>${body}</ul>` : ""}</details>`;

    };
    // each team's costed total, the other team's beside it as the baseline
    const teamTotal = (t) => A.players.filter((P) => P.team === t).reduce((n, P) => n + (P.total || 0), 0);
    // players with nothing to show gather on one line under their team, as portraits on a brass rail,
    // instead of a row each saying the same thing
    const clean = (P) => !P.mistakes.length && P.gone == null;
    const chip = (P) => {

        const H = L.H(P.hero_id), name = nameOf(P);
        const mine = focus && P.account_id === focus;
        return `<span class="mcl-chip${mine ? " me" : ""}" title="${esc(name ? `${name}, ${H.name}` : H.name)}"><i class="mcl-face">${img(H.icon, H.name)}</i>` +
            `<small>${esc(name || H.name)}</small></span>`;

    };
    const roll = (ps) => !ps.length ? "" : `<div class="mcl"><span class="mcl-k">No costly mistake<b>${ps.length}</b></span>` +
        `<span class="mcl-list">${ps.map(chip).join("")}</span></div>`;
    const side = (t) => {

        const ps = A.players.filter((P) => P.team === t);
        return `<div class="team t${t}${A.won === t ? " won" : ""}"><h4><span>${esc(TEAMS[t])}${A.won === t ? " <em>Victory</em>" : ""}</span>` +
            `<span class="mi-team${teamTotal(t) > teamTotal(1 - t) ? " more" : ""}">${teamTotal(t) ? souls(teamTotal(t)) : "–"}</span></h4>` +
            ps.filter((P) => !clean(P)).sort((a, b) => b.total - a.total).map(row).join("") + roll(ps.filter(clean)) + `</div>`;

    };
    return card("Costliest mistakes", `<div class="mists">${side(0)}${side(1)}</div>`, help("mistakes"), "mistakes");

}


// Where each player's time went from 10:00 on, as one bar each: troopers and structures, camps,
// fights with heroes, out of combat, dead. The tick on every bar is the lobby's median farm share,
// so a short farm segment reads at a glance. Only for matches whose paths carry combat_type.
const TIME_PARTS = [["npc", "Troopers, structures"], ["neutral", "Camps, Sinners, Mid Boss"], ["heroes", "Fighting heroes"], ["out", "Out of combat"], ["dead", "Dead"]];
export function timeCard(A, L, nameOf, stretch = null, link = null) {

    if(!A.time)
        return "";
    // from 10:00 (dead included), or from 20:00 (the time each hero was alive, so a long respawn
    // late doesn't hide what the living time went to)
    const late = stretch === "late" && A.players.some((P) => P.time?.late);
    const T0 = (P) => (late ? P.time?.late : P.time) || null;
    const shares = A.players.map((P) => T0(P)?.farm).filter((v) => v != null).sort((a, b) => a - b);
    const mid = shares.length ? shares[Math.floor((shares.length - 1) / 2)] / 2 + shares[Math.ceil((shares.length - 1) / 2)] / 2 : null;
    const parts = late ? TIME_PARTS.filter(([k]) => k !== "dead") : TIME_PARTS;
    const row = (P) => {

        const T = T0(P), H = L.H(P.hero_id);
        const name = nameOf(P);
        const bar = T ? parts.map(([k, label]) => `<i class="tu-${k}" style="width:${(T[k] * 100).toFixed(1)}%" title="${esc(label)}: ${pct(T[k])}"></i>`).join("") : "";
        return `<div class="tu-row"><span class="who">${img(H.icon, H.name)}<span class="nm">${name ? `${esc(name)}<small>${esc(H.name)}</small>` : esc(H.name)}</span></span>` +
            (T ? `<span class="tu-bar">${bar}${mid != null ? `<b class="tu-mid" style="--at:${mid.toFixed(3)}"></b>` : ""}</span><b class="tu-farm">${pct(T.farm)}</b>`
                : `<span class="tu-bar none"></span><b class="tu-farm none">–</b>`) + `</div>`;

    };
    const side = (t) => `<div class="team t${t}${A.won === t ? " won" : ""}"><h4>${esc(TEAMS[t])}</h4>` +
        A.players.filter((P) => P.team === t).sort((a, b) => (T0(b)?.farm ?? -1) - (T0(a)?.farm ?? -1)).map(row).join("") + `</div>`;
    const legend = `<ul class="tu-legend">${parts.map(([k, label]) => `<li><i class="tu-${k}"></i>${esc(label)}</li>`).join("")}` +
        (mid != null ? `<li><b class="tu-mid"></b>Lobby median farming ${pct(mid)}</li>` : "") + `</ul>`;
    // the two stretches as small tabs, only when the game ran long enough past 20:00 for anyone
    const stretches = link && A.players.some((P) => P.time?.late) ?
        tabs([{ k: "all", label: `From ${mmss(TIME_FROM)}` }, { k: "late", label: `From ${mmss(LATE_FROM)}, alive` }], late ? "late" : "all", link, "small tu-stretch") : "";
    return card(late ? `Time alive from ${mmss(LATE_FROM)}` : `Time from ${mmss(TIME_FROM)}`, stretches + legend + `<div class="tu-teams">${side(0)}${side(1)}</div>`, help("timeuse"), "timeuse");

}


// What killed each hero over the game, from the damage matrix's lethal damage: one bar per player
// split by kind (guns, abilities, melee, items and other, troopers and structures), and the enemy
// hero who did the most of it.
const KILL_PARTS = { gun: "Guns", ability: "Abilities", melee: "Melee", other: "Items, other", units: "Troopers, structures" };
export function killedCard(A, L, nameOf, toBoard = null) {

    if(!A.killed && !A.held)
        return "";
    // seconds held, against the lobby: each gauge runs to the most-held hero, the tick is the median
    const helds = A.players.map((P) => P.held?.held || 0);
    const most = Math.max(...helds, 1), mid = median(helds);
    // the hero who did the most opens the board just before the first death they finished, both marked
    const topHtml = (P, K, top) => {

        const by = A.players.find((x) => x.team !== P.team && x.hero_id === K.top.hero_id)?.slot;
        const d = toBoard && by != null ? A.map?.deaths?.find((x) => x.slot === P.slot && x.killer === by) : null;
        const inner = `${img(top.icon, top.name)}<b>${pct(K.top.share)}</b>`;
        return d ? `<a class="kb-top" href="${esc(toBoard(d.t - 8, "killer", [P.slot, by]))}" title="${esc(top.name)}: their first kill on ${esc(L.H(P.hero_id).name)}, ${mmss(d.t)}, on the board">${inner}</a>`
            : `<span class="kb-top" title="${esc(top.name)}">${inner}</span>`;

    };
    const row = (P) => {

        const K = P.killed, H = L.H(P.hero_id);
        const name = nameOf(P);
        const bar = K ? KILL_KINDS.filter((k) => K.shares[k] > 0).map((k) => `<i class="kb-${k}" style="width:${(K.shares[k] * 100).toFixed(1)}%" title="${esc(KILL_PARTS[k])}: ${pct(K.shares[k])}"></i>`).join("") : "";
        const top = K?.top ? L.H(K.top.hero_id) : null;
        const C = P.held;
        const gauge = `<i class="kb-gauge"><i style="width:${((C?.held || 0) / most * 100).toFixed(1)}%"></i><i class="kb-mid" style="left:${(mid / most * 100).toFixed(1)}%"></i></i>`;
        const cc = !A.held ? "" : C?.held >= 0.5
            ? `<span class="kb-cc" title="${esc(HELD.filter((k) => C.kinds[k] >= 0.5).map((k) => `${HELD_WORD[k]} ${secs(C.kinds[k])}`).join(", "))}"><b>${secs(C.held)}</b>${gauge}</span>`
            : `<span class="kb-cc none"><b>–</b>${gauge}</span>`;
        // the deaths count never gives way to a long hero name
        const died = `<span class="kb-died">${P.deaths} ${P.deaths === 1 ? "death" : "deaths"}</span>`;
        return `<div class="kb-row${A.held ? " cc" : ""}"><span class="who">${img(H.icon, H.name)}<span class="nm">${name ? `${esc(name)}<small><span class="kb-hn">${esc(H.name)}</span>&nbsp;·&nbsp;${died}</small>` : `${esc(H.name)}<small>${died}</small>`}</span></span>` +
            `<span class="kb-bar${K ? "" : " none"}">${bar}</span>` +
            (top ? topHtml(P, K, top) : `<span class="kb-top none">–</span>`) + cc + `</div>`;

    };
    const side = (t) => `<div class="team t${t}${A.won === t ? " won" : ""}"><h4>${esc(TEAMS[t])}</h4>` +
        A.players.filter((P) => P.team === t).sort((a, b) => b.deaths - a.deaths).map(row).join("") + `</div>`;
    const legend = `<ul class="tu-legend">${KILL_KINDS.map((k) => `<li><i class="kb-${k}"></i>${esc(KILL_PARTS[k])}</li>`).join("")}<li><b class="kb-key">%</b>Enemy hero who did the most</li>${A.held ? `<li><b class="kb-key">s</b>Stunned, asleep, tethered or rooted by enemy heroes</li><li><i class="kb-midkey"></i>Lobby's median</li>` : ""}</ul>`;
    return card("What killed them", legend + `<div class="tu-teams">${side(0)}${side(1)}</div>`, help("killedby"), "killedby");

}


// Stretches of the game the deaths map can show, by the time of each death.
const PHASES = [
    { k: "all", label: "All", from: 0, to: Infinity },
    { k: "lane", label: "To 9:00", from: 0, to: 540 },
    { k: "mid", label: "9:00 to 20:00", from: 540, to: 1200 },
    { k: "late", label: "20:00 on", from: 1200, to: Infinity },
];


// Where each death happened, over the ground heroes walked in this match (analysis.js deathMapOf),
// each team's base at its own end. A filled dot died in a fight, a ring died alone; the focused
// player's deaths are drawn on top with their time and a line from where the killer stood.
// phase: a PHASES key from the address; link(k) gives that phase's address.
export function mapCard(A, L, nameOf, focus, phase, link, toBoard = null) {

    const M = A?.map;
    if(!M)
        return "";
    const P = PHASES.find((x) => x.k === phase) || PHASES[0];
    const inPhase = (d, x = P) => d.t >= x.from && d.t < x.to;
    const W = 1000, H = Math.round(W * M.aspect);
    const X = (v) => Math.max(0, Math.min(W, v * W)).toFixed(1), Y = (v) => Math.max(0, Math.min(H, v * W)).toFixed(1);
    const who = new Map(A.players.map((x) => [x.slot, x]));
    const heroOf = (slot) => (who.has(slot) ? L.H(who.get(slot).hero_id).name : "a hero");
    const mine = (d) => focus != null && Number(who.get(d.slot)?.account_id) === focus;

    // the walked ground as smooth outlines, as on the strategy board
    const shades = new Map(M.cells.map(([c, r, g]) => [r * M.cols + c, g]));
    const ground = groundPaths((r, c) => shades.get(r * M.cols + c) || 0, M.cols, M.rows, W, H);
    const shown = M.deaths.filter((d) => inPhase(d));
    const dot = (d) => {

        const name = nameOf(who.get(d.slot) || {});
        const how = d.alone ? "alone" : `in a fight, ${TEAMS[0]} lost ${d.fight[0]} and ${TEAMS[1]} ${d.fight[1]}`;
        const c = `<circle class="dd d${d.team}${d.alone ? " alone" : ""}${mine(d) ? " me" : ""}" cx="${X(d.x)}" cy="${Y(d.y)}" r="${mine(d) ? 15 : 10}">` +
            `<title>${esc(heroOf(d.slot))}${name ? ` (${esc(name)})` : ""} died at ${mmss(d.t)}${d.killer != null && who.has(d.killer) ? ` to ${esc(heroOf(d.killer))}` : ""}, ${how}</title></circle>`;
        // each death opens the board a few seconds before it, the dead hero and the killer marked
        return toBoard ? `<a href="${esc(toBoard(d.t - 8, "died", [d.slot, ...(d.killer != null && who.has(d.killer) ? [d.killer] : [])]))}">${c}</a>` : c;

    };
    const focused = shown.filter(mine);
    const marks =
        focused.filter((d) => d.kx != null).map((d) => `<line class="kl" x1="${X(d.kx)}" y1="${Y(d.ky)}" x2="${X(d.x)}" y2="${Y(d.y)}"/>`).join("") +
        shown.filter((d) => !mine(d)).map(dot).join("") + focused.map(dot).join("") +
        // the time beside each of their deaths, on the left of the dot in the right part of the map
        focused.map((d) => `<text class="dt" x="${(d.x > 0.7 ? d.x * W - 24 : d.x * W + 24).toFixed(1)}" y="${(Math.max(30, Math.min(H - 20, d.y * W)) + 10).toFixed(1)}"${d.x > 0.7 ? ' text-anchor="end"' : ""}>${mmss(d.t)}</text>`).join("");
    const bases = M.base ? M.base.map((b, t) => `<rect class="base b${t}" x="${(b.x * W - 14).toFixed(1)}" y="${(b.y * W - 14).toFixed(1)}" width="28" height="28" ` +
        `transform="rotate(45 ${(b.x * W).toFixed(1)} ${(b.y * W).toFixed(1)})"><title>${esc(TEAMS[t])} base</title></rect>`).join("") : "";
    const svg = `<svg class="dmap" viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of where heroes died">` +
        `<rect class="bg" width="${W}" height="${H}"/>${ground}` +
        (M.mid != null ? `<line class="half" x1="0" x2="${W}" y1="${Y(M.mid)}" y2="${Y(M.mid)}"/>` : "") +
        bases + marks +
        (M.base ? `<text class="side s1" x="16" y="38">${esc(TEAMS[1])}</text><text class="side s0" x="16" y="${H - 18}">${esc(TEAMS[0])}</text>` : "") +
        `</svg>`;

    // per team in the shown stretch, as a tug ledger: each row's two counts grow out from a brass spine,
    // team 0 to the left and team 1 to the right, on one scale (the larger death count) so rows compare
    const count = (t, f) => shown.filter((d) => d.team === t && f(d)).length;
    const rows = [
        ["Deaths", () => true],
        ["Died alone", (d) => d.alone],
        ...(M.mid != null ? [["On the enemy's half", (d) => d.enemyHalf]] : []),
        ["As an objective fell", (d) => d.fell],
    ];
    const most = Math.max(1, count(0, () => true), count(1, () => true));
    const side = (t, n) => `<span class="dm-arm a${t}"><i style="width:${n ? `max(3px, calc((100% - 40px) * ${(n / most).toFixed(3)}))` : 0}"></i><b>${n}</b></span>`;
    const table = `<div class="dm-tug" role="table" aria-label="Deaths per team"><div class="dm-tug-head" role="row"><span class="t0" role="columnheader">${esc(TEAMS[0])}</span>` +
        `<span class="t1" role="columnheader">${esc(TEAMS[1])}</span></div>` +
        rows.map(([label, f]) => `<div class="dm-row" role="row"><span class="dm-lab" role="rowheader">${label}</span>${side(0, count(0, f))}${side(1, count(1, f))}</div>`).join("") + `</div>`;
    const me = focus != null ? A.players.find((x) => Number(x.account_id) === focus) : null;
    const at = (d) => (toBoard ? `<a href="${esc(toBoard(d.t - 8, "died", [d.slot, ...(d.killer != null && who.has(d.killer) ? [d.killer] : [])]))}">${mmss(d.t)}</a>` : mmss(d.t));
    const mineNote = me ? `<p class="dm-me">${esc(nameOf(me) || L.H(me.hero_id).name)}: ${focused.length ? focused.map(at).join(", ") : "no deaths"}</p>` : "";
    const legend = `<ul class="tu-legend dm-legend"><li><i class="dm-key"></i>Died in a fight</li><li><i class="dm-key alone"></i>Died alone</li>` +
        (focused.some((d) => d.kx != null) ? `<li><i class="dm-key kl"></i>From the killer</li>` : "") + `</ul>`;
    const lost = (M.unplacedAt || []).filter((t) => inPhase({ t })).length;
    const missing = lost ? `<p class="dl-dim dm-miss">${lost} death${lost > 1 ? "s" : ""} without a position</p>` : "";
    const phaseTabs = tabs(PHASES.map((x) => ({ k: x.k, label: x.label, n: M.deaths.filter((d) => inPhase(d, x)).length })), P.k, link, "small dm-phases");
    return card("Where heroes died", phaseTabs + `<div class="dm-wrap"><div class="dm-map" style="flex-basis:${Math.round(Math.min(640, 640 / M.aspect))}px">${svg}</div><div class="dm-side">${legend}${table}${mineNote}${missing}</div></div>`, help("deathmap"), "deathmap");

}


// ---- Souls tab

const ITEM_DOT = 3200; // items this dear (tier 3 and up) are marked on the chosen player's line
const placeText = (n) => n + (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th");
const nameCell = (P, L, nameOf) => {

    const H = L.H(P.hero_id), name = nameOf(P);
    return `<span class="who">${img(H.icon, H.name)}<span class="nm">${name ? `${esc(name)}<small>${esc(H.name)}</small>` : esc(H.name)}</span></span>`;

};


// The twelve heroes as a picker: each opens the tab with that player chosen (pick(P) gives the address,
// or null for a player who can't be linked).
function econPicker(E, L, nameOf, me, pick) {

    const side = (t) => `<div class="ec-side t${t}">${E.players.filter((P) => P.team === t).map((P) => {

        const H = L.H(P.hero_id), to = pick(P);
        const title = esc((nameOf(P) ? nameOf(P) + ", " : "") + H.name);
        // the hero's first letters where the picture is missing, so the picker never shows empty boxes
        const pic = img(H.icon, H.name) || `<b class="ab">${esc(H.name.slice(0, 2))}</b>`;
        return to ? `<a href="${to}" class="${P === me ? "on" : ""}" title="${title}"${P === me ? ' aria-current="true"' : ""}>${pic}</a>` : `<span title="${title}">${pic}</span>`;

    }).join("")}</div>`;
    return `<nav class="ec-pick" aria-label="Players">${side(0)}${side(1)}</nav>`;

}


// Every hero's souls over the game, one line each in the team's colour. With a player chosen, their
// line is drawn bold over the rest, their lane opponents dashed, and their dearer items as dots.
function econGraph(E, L, me) {

    const W = 1000, H = 300;
    const top = Math.max(1000, ...E.players.flatMap((P) => P.line.map((x) => x[1])));
    const step = [2000, 5000, 10000, 20000, 25000, 50000].find((s) => top / s <= 5) || 100000;
    const X = (t) => (t / E.dur) * W, Y = (v) => H - (v / top) * H;
    const pctX = (t) => ((t / E.dur) * 100).toFixed(2), pctY = (v) => ((1 - v / top) * 100).toFixed(2);
    const opp = me ? E.players.filter((P) => P.team !== me.team && me.lane != null && P.lane === me.lane) : [];
    const cls = (P) => `el t${P.team}${!me ? "" : P === me ? " me" : opp.includes(P) ? " opp" : " dim"}`;
    const line = (P) => `<path class="${cls(P)}" d="${P.line.map(([t, v], i) => `${i ? "L" : "M"}${X(t).toFixed(1)},${Y(v).toFixed(1)}`).join("")}"><title>${esc(L.H(P.hero_id).name)}: ${short(P.line[P.line.length - 1][1])}</title></path>`;
    const grid = [], yl = [], xl = [];
    for(let v = step; v < top; v += step) {

        grid.push(`<line class="grid" x1="0" x2="${W}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/>`);
        yl.push(`<span class="ec-y" style="top:${pctY(v)}%">${short(v)}</span>`);

    }
    const every = E.dur > 2700 ? 600 : 300;
    for(let t = every; t < E.dur - 60; t += every) {

        grid.push(`<line class="grid" x1="${X(t).toFixed(1)}" x2="${X(t).toFixed(1)}" y1="0" y2="${H}"/>`);
        xl.push(`<span class="ec-x" style="left:${pctX(t)}%">${mmss(t)}</span>`);

    }
    const order = [...E.players.filter((P) => P !== me && !opp.includes(P)), ...opp, ...(me ? [me] : [])];
    const dots = me ? me.items.filter((x) => (x.cost || 0) >= ITEM_DOT && x.t <= E.dur).map((x) => {

        const v = me.line.length > 1 ? lineAt(me.line, x.t) : 0;
        return `<i class="ec-dot t${me.team}" style="left:${pctX(x.t)}%;top:${pctY(v)}%" title="${esc(L.I(x.id).name)} · ${mmss(x.t)}"></i>`;

    }).join("") : "";
    // the chosen player's deaths on their line, so a flat stretch reads at a glance
    const died = me ? me.deaths.map((t) => `<i class="ec-death" style="left:${pctX(t)}%;top:${pctY(lineAt(me.line, t))}%" title="Died ${mmss(t)}"></i>`).join("") : "";
    return `<div class="ec-graph"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Each hero's souls over the game">` +
        grid.join("") + order.map(line).join("") + `</svg>${yl.join("")}${xl.join("")}${died}${dots}</div>`;

}


// A value on a [time, value] line, straight between its points.
function lineAt(line, t) {

    for(let i = 1; i < line.length; i++)
        if(line[i][0] >= t) {

            const [a, va] = line[i - 1], [b, vb] = line[i];
            return b > a ? va + (vb - va) * ((t - a) / (b - a)) : vb;

        }
    return line[line.length - 1][1];

}


// Souls a minute in each stretch and over the game, every player with their place in the lobby
// (the top and bottom three marked) and each team's median.
function econTable(E, L, nameOf, me, pick) {

    const heads = [...E.stretches.map((x) => x.label), "Game"];
    const val = (P, i) => (i < E.stretches.length ? P.rates[i] : P.whole);
    const cell = (P, i) => {

        const v = val(P, i);
        return v == null ? `<td class="n none">–</td>` : `<td class="n ${P.mark[i]}">${num(v)}<small>${placeText(P.place[i])}</small></td>`;

    };
    const row = (P) => {

        const to = pick(P);
        const who = nameCell(P, L, nameOf);
        return `<tr class="${P === me ? "me" : ""}"><td class="pl">${to ? `<a href="${to}">${who}</a>` : who}</td>${heads.map((_, i) => cell(P, i)).join("")}</tr>`;

    };
    const side = (t) => `<tbody class="t${t}"><tr class="tm"><th colspan="${heads.length + 1}">${esc(TEAMS[t])}${E.won === t ? " <em>Victory</em>" : ""}</th></tr>` +
        E.players.filter((P) => P.team === t).sort((a, b) => (b.whole ?? -1) - (a.whole ?? -1)).map(row).join("") +
        `<tr class="med"><td class="pl">Median</td>${heads.map((_, i) => `<td class="n">${num(E.teamMedian[i][t])}</td>`).join("")}</tr></tbody>`;
    return `<div class="dl-scroll"><table class="dl-tbl ec-tab"><thead><tr><th>Player</th>${heads.map((h) => `<th class="n">${esc(h)}</th>`).join("")}</tr></thead>${side(0)}${side(1)}</table></div>`;

}


// The chosen player's buys in order on one time scale (0:00 to the match's end): each item a gem at its
// buy time and, for big items with a same-order usual time, a brass mark there and a bar between the two,
// green or red when off by enough to count. dur: the match's length in seconds.
function econItems(me, L, nameOf, dur) {

    if(!me.items.length)
        return "";
    const end = Math.max(dur, ...me.items.map((x) => Math.max(x.t, x.usual || 0))) || 1;
    const at = (t) => ((Math.min(t, end) / end) * 100).toFixed(2);
    const diff = (x) => (x.off == null ? "–" : `${x.off < 0 ? "−" : "+"}${mmss(Math.abs(x.off))}`);
    const ticks = [];
    for(let t = 600; t < end - 150; t += 600)
        ticks.push(`<span${(t / 600) % 2 ? ' class="odd"' : ""} style="left:${at(t)}%">${mmss(t)}</span>`);
    const row = (x) => {

        const big = (x.cost || 0) >= ITEM_DOT;
        const mark = x.early ? "up" : x.late ? "down" : "";
        const span = x.usual ? `<i class="bt-span" style="left:${at(Math.min(x.t, x.usual))}%;width:${(at(Math.max(x.t, x.usual)) - at(Math.min(x.t, x.usual))).toFixed(2)}%"></i><i class="bt-usual" style="left:${at(x.usual)}%" title="Average ${mmss(x.usual)}"></i>` : "";
        // with the fraction known: how many of the same-order players bought it later (the average
        // sits late, so a gap to it can read +1:00 for a buy sooner than most); else the gap to the average
        const fig = x.share != null ? `<b title="Average ${mmss(x.usual)} (${diff(x)})">${Math.round((1 - x.share) * 100)}%</b><small>bought it later</small>` :
            `<b>${diff(x)}</b><small>${x.usual ? `avg ${mmss(x.usual)}` : "no usual"}</small>`;
        return `<li class="bt-row${big ? " big" : ""}${mark ? " " + mark : ""}"><div class="it">${L.itemIcon(x.id)}<span class="inm">${esc(L.I(x.id).name)}<small>${mmss(x.t)}${x.sold ? ` · sold ${mmss(x.sold)}` : ""}</small></span></div>` +
            `<div class="bt-track">${span}<i class="bt-gem" style="left:${at(x.t)}%"></i></div>` +
            `<span class="bt-off">${big ? fig : ""}</span></li>`;

    };
    const big = me.items.filter((x) => (x.cost || 0) >= ITEM_DOT && x.off != null);
    const strip = big.length ? `<div class="dl-strip small">${stat(big.filter((x) => x.early).length, "Sooner than most", `of ${big.length} items at 3,200+`)}${stat(big.filter((x) => x.late).length, "Later than most", `of ${big.length} items at 3,200+`)}</div>` : "";
    const who = nameOf(me) || L.H(me.hero_id).name;
    return card(`Buy times, ${esc(who)}`, strip + `<div class="bt"><div class="bt-scale">${ticks.join("")}</div>` +
        `<ol class="bt-list" style="--bt-step:${((600 / end) * 100).toFixed(3)}%">${me.items.map(row).join("")}</ol></div>`, help("buytimes"), "ecitems");

}


// The Souls tab. E: analysis.js econOf. focus: an account id from the address; pick(P) the address
// that chooses a player.
export function econCards(E, L, nameOf, focus, pick) {

    if(!E)
        return "";
    const me = focus != null ? E.players.find((P) => Number(P.account_id) === focus) || null : null;
    const legend = `<ul class="tu-legend"><li><i class="ec-key t0"></i>${esc(TEAMS[0])}</li><li><i class="ec-key t1"></i>${esc(TEAMS[1])}</li>` +
        (me ? `${E.players.some((P) => P.team !== me.team && me.lane != null && P.lane === me.lane) ? `<li><i class="ec-key opp t${1 - me.team}"></i>Lane opponents</li>` : ""}` +
            `${me.items.some((x) => (x.cost || 0) >= ITEM_DOT) ? `<li><i class="ec-dot key t${me.team}"></i>Items at 3,200+</li>` : ""}` +
            `${me.deaths.length ? `<li><i class="ec-death key"></i>Deaths</li>` : ""}` : "") + `</ul>`;
    return card("Souls over the game", econPicker(E, L, nameOf, me, pick) + legend + econGraph(E, L, me), help("econ"), "econ") +
        card("Souls a minute", econTable(E, L, nameOf, me, pick), help("econrate"), "econrate") +
        (me ? econItems(me, L, nameOf, E.dur) : "");

}


// The lanes at 9:00 (analysis.js lanesOf): per lane, which side was ahead in souls and which side
// bought its first tier 3 item sooner, then each hero's souls, last hits (out of Valve's possible count),
// denies, deaths and first tier 3 item against its usual time at this rank. focus: an
// account id, whose row is marked.
export function lanesCard(lanes, L, nameOf, focus) {

    if(!lanes?.length)
        return "";
    const off = (b) => {

        if(b.off == null)
            return "";
        const big = Math.abs(b.off) >= Math.max(ITEM_OFF[0], ITEM_OFF[1] * b.usual);
        return `<small class="${big ? (b.off < 0 ? "up" : "down") : ""}">${b.off < 0 ? "−" : "+"}${mmss(Math.abs(b.off))}</small>`;

    };
    const row = (H) => {

        const lh = H.possible ? `${num(H.lh)}<small>of ${num(H.possible)}</small>` : num(H.lh);
        const big = H.big ? `<span class="ln-big${H.first ? " first" : ""}">${L.itemIcon(H.big.id, mmss(H.big.t))}<span><b>${H.first ? '<i class="ln-dia"></i>' : ""}${mmss(H.big.t)}</b>${off(H.big)}</span></span>` : '<span class="dl-dim">–</span>';
        return `<tr class="t${H.team}${focus && H.account_id === focus ? " me" : ""}"><td class="pl">${nameCell(H, L, nameOf)}</td><td class="n">${num(H.souls)}</td><td class="n">${lh}</td>` +
            `<td class="n">${num(H.denies)}</td><td class="n${H.deaths ? " down" : ""}">${H.deaths}</td><td class="n">${big}</td></tr>`;

    };
    const lane = (x) => {

        const ahead = x.lead > 0 ? 0 : 1;
        const race = !x.race ? "" : x.race.team == null
            ? `<span class="ln-race">${x.race.by < 1 ? "First tier 3 items at the same time" : `First tier 3 items ${secs(x.race.by)} apart`}</span>`
            : `<span class="ln-race">Tier 3 first: <b class="t${x.race.team}">${esc(TEAMS[x.race.team])}</b>, ${mmss(x.race.by)} sooner</span>`;
        return `<tbody class="ln"><tr class="ln-h"><th colspan="6"><span class="ln-top"><i class="lane l${x.lane}">${esc(LANES[x.lane] || "Lane " + x.lane)}</i>` +
            `<span class="ln-lead">${x.lead ? `<b class="t${ahead}">${esc(TEAMS[ahead])} +${short(Math.abs(x.lead))}</b>` : "Even"}</span></span>${race}</th></tr>` +
            x.heroes.map(row).join("") + `</tbody>`;

    };
    return card("Lanes at 9:00", `<div class="dl-scroll"><table class="dl-tbl ec-tab ln-tab"><thead><tr><th>Player</th><th class="n">Souls</th><th class="n">Last hits</th><th class="n">Denies</th><th class="n">Deaths</th><th class="n"><span class="wide">First </span>tier 3</th></tr></thead>${lanes.map(lane).join("")}</table></div>`, help("lanes"), "lanes");

}


// Every fight of the game in order (deaths no more than 20 s apart, two or more of them): who won it
// and by how much, the heroes each side had there, who fell, and what the winners took off the back of
// it, or the losers took elsewhere meanwhile. Each time opens the Board tab a few seconds before the
// fight with everyone who died or got a kill in it marked. Single kills are counted, not listed.
const FIGHT_TRADE = 90; // an objective the losers took this soon after a fight's start was taken while it went on
// focus (an account id, from a player's page) marks the fights that player was in and counts them
// against their teammates'.
export function fightsCard(A, L, toBoard = null, focus = null) {

    const fights = (A.fights || []).filter((f) => f.list.length >= 2);
    if(!fights.length)
        return "";
    const singles = (A.fights || []).length - fights.length;
    // a slot with no player in the analysis (a killer who left before the stats began) has no hero
    const heroOf = (slot) => {

        const P = A.players.find((x) => x.slot === slot);
        return P ? L.H(P.hero_id) : null;

    };
    const won = A.won;
    // each side's fights won, against the other side's, and how many of them led to an objective
    const side = (t) => fights.filter((f) => f.winner === t);
    const even = fights.filter((f) => f.winner == null).length;
    // the focused player: the fights they were in (died, killed or stood near), against their teammates' median
    const me = focus ? A.players.find((P) => Number(P.account_id) === focus) : null;
    const inIt = (P, f) => f.who ? f.who[P.team].includes(P.slot) : f.list.some((d) => d.slot === P.slot || d.killer === P.slot);
    const mine = me ? fights.filter((f) => inIt(me, f)) : [];
    const mates = me ? A.players.filter((P) => P.team === me.team && P.slot !== me.slot).map((P) => fights.filter((f) => inIt(P, f)).length).sort((a, b) => a - b) : [];
    const mateMid = mates.length ? (mates.length % 2 ? mates[(mates.length - 1) / 2] : (mates[mates.length / 2 - 1] + mates[mates.length / 2]) / 2) : null;
    const meStat = me ? stat(`${mine.length} / ${fights.length}`, `Fights ${esc(heroOf(me.slot)?.name || "the player")} was in`,
        `${mine.filter((f) => f.winner === me.team).length} won, ${mine.filter((f) => f.winner === 1 - me.team).length} lost; teammates' median ${mateMid ?? "–"}`) : "";
    const strip = `<div class="dl-strip small">` + meStat +
        [won, 1 - won].map((t) => stat(`${side(t).length} / ${side(1 - t).length}`, `Fights won, <span class="t${t}">${esc(TEAMS[t])}</span>`, `${side(t).filter((f) => f.took.length).length} of them led to an objective`)).join("") +
        stat(String(even), "No clear winner", `of ${fights.length}; ${singles} single ${singles === 1 ? "kill" : "kills"} not listed`) +
        `</div>`;
    const icons = (ds) => ds.map((d) => {

        const H = heroOf(d.slot), K = d.killer != null ? heroOf(d.killer) : null;
        const name = H?.name || "A hero";
        return `<span class="fl-dead${me && d.slot === me.slot ? " me" : ""}" title="${esc(name)} died ${mmss(d.t)}${K ? `, killed by ${esc(K.name)}` : ""}">${img(H?.icon, name) || esc(name.slice(0, 2))}</span>`;

    }).join("");
    // whose half of the map a fight was on: where most of its placed deaths were (the death map's
    // line between the bases); a fight split down the middle, or with nothing placed, names none
    const halfOf = new Map((A.map?.deaths || []).filter((d) => d.enemyHalf != null).map((d) => [`${d.slot}:${d.t}`, d.enemyHalf ? 1 - d.team : d.team]));
    const sideOf = (f) => {

        const on = f.list.map((d) => halfOf.get(`${d.slot}:${d.t}`)).filter((x) => x != null);
        const n1 = on.filter((x) => x === 1).length, n0 = on.length - n1;
        return on.length && n0 !== n1 ? (n1 > n0 ? 1 : 0) : null;

    };
    // the game's stretches, each opened by a line in the list
    const PH = [[0, "In lane, to 9:00"], [540, "9:00 to 20:00"], [1200, "20:00 on"]];
    const phaseOf = (t) => PH.filter((p) => t >= p[0]).length - 1;
    const rows = fights.map((f, i) => {

        const w = f.winner;
        const slots = f.list.flatMap((d) => [d.slot, d.killer]).filter((x) => x != null);
        const time = toBoard ? `<a class="to-board" href="${esc(toBoard(f.start - 5, "fights", slots))}" title="This fight on the board"><i aria-hidden="true">⌖</i>${mmss(f.start)}</a>` : mmss(f.start);
        const result = w == null ? `No clear winner: <span class="t0">${esc(TEAMS[0])}</span> lost ${f.lost[0]}, <span class="t1">${esc(TEAMS[1])}</span> ${f.lost[1]}` : `<span class="t${w}">${esc(TEAMS[w])}</span> won ${f.lost[1 - w]} for ${f.lost[w]}`;
        // heroes there only when both sides were placed (a side of 0 means its killers had no position)
        const where = sideOf(f);
        const there = [
            f.size?.[0] && f.size?.[1] ? `${f.size[w ?? 0]} heroes against ${f.size[1 - (w ?? 0)]}` : "",
            where == null ? "" : `on <span class="t${where}">${esc(TEAMS[where])}</span>'s half`,
        ].filter(Boolean).join(", ");
        const traded = w == null ? [] : (A.objectives || []).filter((o) => o.by === 1 - w && o.t >= f.start && o.t <= f.start + FIGHT_TRADE);
        const after = [
            f.took.length ? `then took ${objNames(f.took)}` : "",
            traded.length ? `<span class="t${1 - w}">${esc(TEAMS[1 - w])}</span> took ${objNames(traded)} meanwhile` : "",
        ].filter(Boolean).join("; ");
        const fallen = [0, 1].map((t) => `<span class="fl-side t${t}">${icons(f.list.filter((d) => d.team === t)) || "<i>–</i>"}</span>`).join("");
        const ph = phaseOf(f.start), head = i === 0 || phaseOf(fights[i - 1].start) !== ph ? `<li class="fl-phase">${PH[ph][1]}</li>` : "";
        return head + `<li class="fl-row${w == null ? " even" : ` w${w}`}${f.took.length ? " took" : ""}${me && inIt(me, f) ? " me" : ""}"><span class="fl-t">${time}</span>` +
            `<span class="fl-what"><b>${result}</b>${there ? `<small>${there}</small>` : ""}${after ? `<small class="fl-after">${after}</small>` : ""}</span>` +
            `<span class="fl-fallen">${fallen}</span></li>`;

    }).join("");
    // a long list opens on the fights someone won; the close ones are a button away
    const more = fights.length > 12 && even ? `<button class="dl-more" type="button" aria-expanded="false" data-more="Show the ${even} close ${even === 1 ? "fight" : "fights"} too" data-less="Only fights someone won">Show the ${even} close ${even === 1 ? "fight" : "fights"} too</button>` : "";
    return card("Every fight", strip + `<ol class="fl-list">${rows}</ol>` + more, help("fights"), "fights" + (more ? " clipeven" : ""));

}
