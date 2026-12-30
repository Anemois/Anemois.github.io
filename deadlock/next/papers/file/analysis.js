// The Analysis sheet: the biggest lever, deaths, thrown and turned games, souls lost to death, the
// nightmare hero, item timing, the mistakes that repeat, when the player dies and who kills them.
// As today's Analysis tab. `extra` (data/playerextra.js) carries the repeats and the item timing: {repeats, timing}.
// The timing is "ask" until the reader wants it (it takes up to 36 slow lookups), "asked" while it is on its
// way, "failed", null when too few items are known, or {later}.

import { deathsAndSwings } from "../../data/playerform.js";
import { fileAddress } from "../../data/playerfile.js";
import { esc, pct, num, short, dec, day, fmt, fig, figs, block, scoreBlock, callList } from "./parts.js";

const ITEM_LEAN = 0.6; // item timing reads as a strength (or weak spot) past 60% (or under 40%) of the same build
const SPANS = ["0–10 min", "10–20 min", "20–30 min", "30+ min"];
const REPEAT = {
    "unspent": ["Died with an item's souls unspent", "Stop at a shop before a fight; unspent souls add no power."],
    "lane": ["Behind in lane at 9:00", "Last-hit and deny first; trade only when it costs the enemy a wave."],
    "farm": ["Farmed less than your team", "Push the wave, then clear the nearest camp before the next one arrives."],
    "dead-objective": ["Dead when an objective fell", "Back off before the enemy's push reaches the objective."],
};
const meter = (p, cls = "") => `<span class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, p)).toFixed(0)}%"></i></span>`;


// the lever: the stat that differs most between wins and losses, in wins against losses
function lever(D, A) {

    const L = D.lever;
    if(!L)
        return scoreBlock(A.score, null);
    return `<div class="score lever"><span class="lbl">Your biggest lever</span><small>${esc(L.group)}</small><b class="big">${esc(L.low ? "Die less" : "More " + L.label.toLowerCase())}</b>` +
        `<div class="wl"><span>Wins</span>${meter(L.pWin ?? 0)}<em>${fmt(L, L.vWin)}</em><span class="down">Losses</span>${meter(L.pLoss ?? 0, "bad")}<em>${fmt(L, L.vLoss)}</em></div></div>`;

}


// the item timing among the findings, in each of its states
function timingCall(T, P, state) {

    if(!T)
        return null;
    if(T.later != null)
        return {tag: "Item timing", text: `Core items sooner than ${pct(T.later, 0)} of players with the same build`, p: T.later * 100, bad: T.later <= 1 - ITEM_LEAN};
    return {tag: "Item timing", p: null, text: T === "ask" ? `<a href="${fileAddress(P.id, {...state, timing: true})}" data-turn="timing">Compare with players of the same build</a>`
        : T === "asked" ? `<span class="pending">Asking how players with the same build time their items…</span>` : "The buy times of the same build didn't come."};

}


export function analysisSheet({ A, H, P, state, extra }) {

    const D = deathsAndSwings(A);
    const nm = D.nightmare;
    const i = D.minutes.indexOf(Math.max(...D.minutes));
    const top = `<div class="lead">${lever(D, A)}` + figs([
        fig("Deaths per game", `<span class="${D.typicalDeaths != null && D.deaths > D.typicalDeaths ? "down" : "up"}">${dec(D.deaths)}</span>`, D.typicalDeaths != null ? `typical ${dec(D.typicalDeaths)} on your heroes` : ""),
        fig("Wins vs losses", `${dec(D.deathsWin)}<small>/ ${dec(D.deathsLoss)}</small>`, "deaths in your wins / losses"),
        fig("Thrown / turned", `<span class="down">${D.thrown}</span><small>/</small> <span class="up">${D.turned}</span>`, `lost with a 10k lead / won from 10k down, of ${D.swingGames}`),
        fig("Souls lost to death", num(D.soulsLost), D.soulsLostShare != null ? `per game · ${pct(D.soulsLostShare, 0)} of your souls` : "per game"),
    ], "four") + `</div>` + callList([
        nm && {tag: "Your nightmare", text: `${esc(H(nm.hero_id).name)}: ${nm.kills} kills on you in ${nm.games} games`, p: Math.min(100, (nm.kills / Math.max(1, D.deathCount)) * 300), bad: true},
        timingCall(extra.timing, P, state),
        {tag: "Deadliest stretch", text: D.deathCount ? `${SPANS[i]}: ${D.minutes[i]} of ${D.deathCount} deaths` : "No deaths recorded", p: null},
    ]);
    return top + repeats(extra.repeats, H, P) + `<div class="company">${deathTimes(D)}${killers(A, H)}</div>`;

}


// the mistakes that come back across the newest games, each with its cost and its worst game
function repeats(R, H, P) {

    const list = R.list.filter((k) => REPEAT[k.key] && k.games >= 2);
    if(R.games < 5 || !list.length)
        return "";
    const rows = list.slice(0, 5).map((k) => `<li><p class="rt"><b>${esc(REPEAT[k.key][0])}</b>` +
        `<span class="v">${k.games}<small> of ${R.games} games</small></span>` +
        (k.costPerGame >= 50 ? `<span class="c">≈${short(Math.round(k.costPerGame / 50) * 50)}<small> souls a game</small></span>` : "") +
        (k.worst ? `<a href="#/match/${k.worst.match_id}?tab=mistakes&amp;p=${P.id}" title="The worst one, in its match file">${esc(H(k.worst.hero_id).name)} · ${esc(day(k.worst.start_time))}</a>` : "") + `</p>` +
        `${meter(k.share * 100)}<p class="tip">${esc(REPEAT[k.key][1])}</p></li>`).join("");
    return block(`Mistakes that repeat <small>last ${R.games} games</small>`, `<ol class="repeat">${rows}</ol>`);

}


function deathTimes(D) {

    if(!D.deathCount)
        return "";
    const max = Math.max(...D.minutes);
    return block(`When you die <small>${D.deathCount} deaths</small>`, `<ol class="hbars">${D.minutes.map((n, i) => `<li><span class="l">${SPANS[i]}</span>${meter((n / max) * 100)}<b>${n}</b><small>${pct(n / D.deathCount, 0)}</small></li>`).join("")}</ol>`);

}


function killers(A, H) {

    const by = {};
    for(const g of A.games)
        for(const d of g.deaths)
            if(d.killer)
                by[d.killer] = (by[d.killer] || 0) + 1;
    const list = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 6);
    if(!list.length)
        return "";
    const max = list[0][1];
    return block("Who kills you", `<ol class="hbars">${list.map(([h, n]) => `<li><span class="l">${esc(H(Number(h)).name)}</span>${meter((n / max) * 100, "bad")}<b>${n}</b></li>`).join("")}</ol>`);

}

