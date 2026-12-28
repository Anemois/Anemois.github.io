// The addresses of a match's file and its Board: what they hold and how they are written. On its own, so a
// screen that only links to matches doesn't bring the analysis with it. No DOM.

// the sheets of a match's file
export const MATCH_SHEETS = [{ k: "match", label: "Scoreboard" }, { k: "decided", label: "What decided it" }, { k: "mistakes", label: "Mistakes" }, { k: "fights", label: "Fights" },
    { k: "souls", label: "Souls" }, { k: "time", label: "Time" }, { k: "deaths", label: "Deaths" }, { k: "board", label: "Board" }];


// where a time in the review came from: its label and the sheet it leads back to (today's CASES)
export const CASES = {
    turn: ["Turning point", "decided"],
    fight: ["Fight lost a hero short", "decided"],
    boss: ["Mid Boss", "decided"],
    rejuv: ["Rejuvenator", "decided"],
    idle: ["Lead not used", "decided"],
    death: ["Death near a fallen objective", "mistakes"],
    unspent: ["Souls unspent", "mistakes"],
    died: ["A death on the map", "deaths"],
    killer: ["First kill by the hero who did the most", "deaths"],
    fights: ["A fight in the list", "fights"],
};


// the sheet the Board goes back to: the one it was opened from, or where its finding is
export const backSheet = (q) => q.f || (q.c ? CASES[q.c][1] : null) || "match";


// `#/match/<id>?tab=&p=` -> the sheet open and the player picked (an account id), and the shelf it came from
export function matchState(query = "") {

    const q = new URLSearchParams(query), tab = q.get("tab"), p = Number(q.get("p"));
    // tu: the Time sheet's stretch ("late", or from 10:00); dm: the stretch of the death map
    return { tab: MATCH_SHEETS.some((s) => s.k === tab) ? tab : "match", p: p > 0 ? p : null, feed: q.get("feed"), hero: q.get("hero"), match: q.get("match"),
        tu: q.get("tu") === "late" ? "late" : null, dm: ["lane", "mid", "late"].includes(q.get("dm")) ? q.get("dm") : null,
        // on the Board: the second, the heroes marked (slots), the finding it came from and the sheet to go back to
        t: Math.max(0, Math.round(Number(q.get("t")) || 0)), m: (q.get("m") || "").split(".").map(Number).filter((n) => Number.isInteger(n) && n > 0),
        c: CASES[q.get("c")] ? q.get("c") : null, f: MATCH_SHEETS.some((s) => s.k === q.get("f") && s.k !== "board") ? q.get("f") : null };

}


// the address of a match's file; `from`: the reel shelf it was picked on, so Back returns there
// `tab`, `p`: the sheet and the player picked
export function matchAddress(id, from = {}, { tab = "match", p = null, tu = null, dm = null, t = null, m = [], c = null, f = null } = {}) {

    const q = new URLSearchParams();
    if(tab !== "match")
        q.set("tab", tab);
    if(p)
        q.set("p", p);
    if(tab === "time" && tu === "late")
        q.set("tu", "late");
    if(tab === "deaths" && dm && dm !== "all")
        q.set("dm", dm);
    if(tab === "board") {

        if(t)
            q.set("t", Math.round(t));
        if(m?.length)
            q.set("m", [...new Set(m)].join("."));
        if(c)
            q.set("c", c);
        if(f && f !== "match")
            q.set("f", f);

    }
    if(from.feed === "top")
        q.set("feed", "top");
    if(from.hero)
        q.set("hero", from.hero);
    if(from.match)
        q.set("match", from.match);
    const text = q.toString();
    return `#/match/${id}` + (text ? "?" + text : "");

}
