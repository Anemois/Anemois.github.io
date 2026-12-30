// A match in motion, for the map table of index.html (matchplay.js): where everyone is at any moment between two seconds, and the match told
// as one timeline: the lead in souls, the fights, what fell, and the stretch that decided it. No DOM; runs in Node.

import { objectiveName } from "./structures.js";
import { bestFight } from "./decided.js";

// a place this many seconds old is still shown, but as one last seen; an older one isn't shown at all
export const STALE = 10;
// seconds without a sample that are crossed in a straight line: longer ones say nothing
const GAP = 3;
// further than this in a second (share of the map's width, about 60 m) nobody runs or rides: they were put there
const HOP = 0.12;
// a fight is told of from a little before its first death to a little after the last, what fell for so long
const BEFORE = 5, AFTER = 4, FELL = 7;


// The board of a match (board.js) -> (t, out) => out: for each hero {x, y, dead, respawn, age}, x null where nobody knows. `age`: seconds since
// they were seen there, 0 for known. `out` is filled anew every time, as this runs with every picture
export function motionOf(B) {

    const tracks = B.people.map((_, i) => {

        const a = B.pos[i], n = B.end + 1, x = new Float32Array(n).fill(NaN), y = new Float32Array(n).fill(NaN), age = new Uint16Array(n), hop = new Uint8Array(n);
        const down = new Array(n).fill(null), dead = B.dead[i];
        for(const d of dead)
            for(let s = Math.max(0, Math.ceil(d[0])); s < d[1] && s < n; s++)
                down[s] ||= d;
        for(let s = 0, seen = -1; s < n; s++) {

            const known = !isNaN(a[s * 2]);
            // back in their base, where nobody has seen them yet
            if(s && !down[s] && down[s - 1])
                seen = known ? s : -1;
            if(!known || (down[s] && s > down[s][0])) {

                // (where they fell is where they lie, however long)
                if(seen >= 0 && (down[s] ? down[s][0] : s) - seen <= STALE)
                    [x[s], y[s], age[s]] = [x[seen], y[seen], down[s] ? 0 : s - seen];
                continue;

            }
            [x[s], y[s]] = [a[s * 2], a[s * 2 + 1]];
            if(seen >= 0 && s - seen > 1 && s - seen <= GAP)
                for(let k = seen + 1; k < s; k++) {

                    const f = (k - seen) / (s - seen);
                    [x[k], y[k], age[k]] = [x[seen] + (x[s] - x[seen]) * f, y[seen] + (y[s] - y[seen]) * f, 0];

                }
            seen = s;

        }
        for(let s = 0; s < n - 1; s++)
            hop[s] = !!down[s] !== !!down[s + 1] || !(Math.hypot(x[s + 1] - x[s], y[s + 1] - y[s]) <= HOP) ? 1 : 0;
        return { x, y, age, hop, down };

    });
    return (t, out = B.people.map(() => ({}))) => {

        const s = Math.max(0, Math.min(B.end, Math.floor(t))), f = s < B.end ? Math.max(0, t - s) : 0;
        tracks.forEach((k, i) => {

            const p = out[i], g = k.hop[s] || k.down[s] ? 0 : f, x = k.x[s], y = k.y[s];
            p.dead = !!k.down[s];
            p.respawn = p.dead ? Math.ceil(k.down[s][1] - s) : 0;
            p.age = k.age[s];
            p.x = isNaN(x) ? null : x + (g ? (k.x[s + 1] - x) * g : 0);
            p.y = isNaN(x) ? null : y + (g ? (k.y[s + 1] - y) * g : 0);

        });
        return out;

    };

}


// The match as one timeline: `up`, the team drawn above the even line (the winner, as on the first screen of their file); the lead in souls
// from their side; the fights and single deaths in order; what fell; the stretch that decided it, and its best fight
export function timelineOf(F) {

    const { A, board: B, graph: G } = F, up = F.won ?? 0, end = B.end;
    const lead = G ? [[0, 0], ...G.lead].filter(([t], i, all) => !i || t > all[i - 1][0]).map(([t, v]) => [Math.min(t, end), up ? -v : v]) : [];
    // (without the analysis every death stands alone)
    const fights = A ? A.fights.map((f) => ({ t: f.start, end: f.end, lost: f.lost, list: f.list.map((d) => ({ t: d.t, team: d.team, slot: d.slot, killer: d.killer ?? null })) })) :
        B.kills.map((k) => ({ t: k.t, end: k.t, lost: [k.by, 1 - k.by], list: [{ t: k.t, team: 1 - k.by, slot: null, killer: null }] })).sort((a, b) => a.t - b.t);
    const fell = A ? A.objectives.map(({ t, by, name, boss, stolen }) => ({ t, by, name, boss: !!boss, stolen: !!stolen })) :
        [...B.fell.map((o) => ({ t: o.t, by: o.by, name: objectiveName(Number(o.k.split(":")[1])), boss: false, stolen: false })), ...B.boss.map((b) => ({ ...b, name: "Mid Boss", boss: true, stolen: false }))].sort((a, b) => a.t - b.t);
    const best = A ? bestFight(A) : null, T = A?.turn;
    return { up, end, lead, fights, fell, turn: T ? { from: T.from, to: Math.min(T.to, end), gain: T.gain, sure: T.sure } : null, best: best ? { t: best.start, slots: [...new Set(best.list.flatMap((d) => [d.slot, d.killer]).filter((x) => x != null))] } : null };

}


// Team 0's lead in souls at a moment, in a straight line between two samples (they are minutes apart, so it is "about"); null without any
export function leadAt({ lead, up }, t) {

    if(!lead.length)
        return null;
    const i = lead.findIndex((x) => x[0] >= t), b = lead[i < 0 ? lead.length - 1 : i], a = i > 0 ? lead[i - 1] : b;
    const v = b[0] > a[0] ? a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]) : b[1];
    return up ? -v : v;

}


// What happens at a moment: {fell} (what fell last, a few seconds ago), {fight, lost} (how many each side has lost in it so far) or
// {death} (one alone), whichever is newest; null when nothing does
export function nowAt({ fights, fell }, t) {

    const o = fell.findLast((x) => x.t <= t && t < x.t + FELL);
    const f = fights.findLast((x) => x.t - (x.list.length > 1 ? BEFORE : 0) <= t && t <= x.end + (x.list.length > 1 ? AFTER : FELL));
    const last = f?.list.findLast((d) => d.t <= t);
    if(o && (!last || o.t >= last.t || t > f.end))
        return { fell: o };
    if(!f)
        return null;
    return f.list.length > 1 ? { fight: f, lost: [0, 1].map((team) => f.list.filter((d) => d.team === team && d.t <= t).length) } : { death: f.list[0] };

}
