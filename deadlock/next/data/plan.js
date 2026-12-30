// The plan on the map table: twelve pieces and the marks drawn over the map. It is saved in the
// browser under the same key and in the same form as today's strategy board (board.js), so a plan
// made there is still here: {toks: [{h, x, y}] x12, ink: [{k: "pen"|"arrow"|"pin", c, p: [[x, y]...]}]}.
// In godot.html a hero can also stand beside the map: `off: 1` on their entry, still at the place in their row they start
// from. The boards that don't know it show them there; once moved by one of those, they are on the map again.
// Positions are shares of the map's width, across (x) and down (y, up to MAP.aspect). No DOM here.

import { MAP } from "./mapdata.js";

export const SAVE = "dl-board-v1";
export const INKS = ["silver", "red", "t0", "t1"];
// how close (share of the map's width) the eraser must pass to a mark
const ERASE_NEAR = 0.025;


// six pieces of a team in a row in front of its own spawn
function row(team) {

    const b = MAP.base[team], dir = team === 0 ? -1 : 1;
    return Array.from({length: 6}, (_, i) => ({x: Math.min(0.95, Math.max(0.05, b.x + (i - 2.5) * 0.075)), y: b.y + dir * 0.07}));

}


// the heroes the pieces can be: the most played first (from the snapshot), else every active hero
export function heroPool(snapshot, lookups) {

    if(!lookups)
        return [];
    const known = new Set(lookups.heroIds());
    const played = (snapshot?.general?.groups?.all?.heroes || []).filter((h) => known.has(h.hero_id)).sort((a, b) => b.matches - a.matches).map((h) => h.hero_id);
    const rest = lookups.heroIds().filter((id) => lookups.hero(id).active !== false && !played.includes(id));
    return [...played, ...rest];

}


// today's starting board: both teams in their rows, the pool's heroes in turn
export function freshPieces(pool) {

    const spots = [row(0), row(1)];
    return [0, 1].flatMap((team) => spots[team].map((p, i) => ({team, hero: pool[team * 6 + i] ?? pool[i] ?? null, ...p, dead: false})));

}


export const cleanInk = (list) => (Array.isArray(list) ? list.filter((m) => m && Array.isArray(m.p) && m.p.length && INKS.includes(m.c) &&
    m.p.every((q) => Array.isArray(q) && isFinite(q[0]) && isFinite(q[1]))) : []);


// the same with everyone beside the map
export const benched = (pool) => freshPieces(pool).map((p) => ({...p, off: true}));

const at4 = (v) => +(+v).toFixed(4);


// the saved plan laid over a fresh board: saved places, saved heroes (when still known), saved ink. Without one everyone is `off` the map
export function readPlan(storage, pool) {

    const pieces = freshPieces(pool);
    let s = null;
    try {

        s = JSON.parse(storage?.getItem(SAVE) || "null");

    }
    catch {}
    const saved = s && Array.isArray(s.toks) && s.toks.length === pieces.length;
    if(!saved)
        pieces.forEach((p) => (p.off = true));
    else
        s.toks.forEach((t, i) => {

            if(t?.off && at4(t.x) === at4(pieces[i].x) && at4(t.y) === at4(pieces[i].y))
                pieces[i].off = true;
            if(isFinite(t?.x) && isFinite(t?.y))
                Object.assign(pieces[i], {x: +t.x, y: +t.y});
            if(t?.h != null && pool.includes(Number(t.h)))
                pieces[i].hero = Number(t.h);

        });
    return {pieces, ink: cleanInk(s?.ink)};

}


export function writePlan(storage, {pieces, ink}) {

    try {

        storage?.setItem(SAVE, JSON.stringify({toks: pieces.map((t) => ({h: t.hero, x: +t.x.toFixed(4), y: +t.y.toFixed(4), ...(t.off ? {off: 1} : {})})), ink}));

    }
    catch {}

}


// Ink drawn over a match is kept with that match. The flat site kept every match's under one key,
// {id: {ink, at}}: it is read from there until the match has ink of its own here, and never changed there.
const inkKey = (id) => `dl-office-match-ink-${id}`;
const OLD_MATCH_INK = "dl-board-matches-v1";


function oldMatchInk(storage, id) {

    try {

        return cleanInk(JSON.parse(storage?.getItem(OLD_MATCH_INK) || "{}")?.[id]?.ink);

    }
    catch {

        return [];

    }

}


export function readMatchInk(storage, id) {

    try {

        const own = storage?.getItem(inkKey(id));
        return own != null ? cleanInk(JSON.parse(own)) : oldMatchInk(storage, id);

    }
    catch {

        return [];

    }

}


export function keepMatchInk(storage, id, ink) {

    try {

        // a match wiped clean stays clean: with old ink underneath, the empty board is written down
        if(ink.length || oldMatchInk(storage, id).length)
            storage?.setItem(inkKey(id), JSON.stringify(ink));
        else
            storage?.removeItem(inkKey(id));

    }
    catch {}

}


// keep a point on the map
export const onMap = (x, y) => [Math.min(1, Math.max(0, x)), Math.min(MAP.aspect, Math.max(0, y))];


// the mark nearest the point, if one passes within `reach` of it (by its points and segments); -1 for none
export function markNear(ink, x, y, reach = ERASE_NEAR) {

    const seg = ([ax, ay], [bx, by]) => {

        const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
        const k = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
        return Math.hypot(x - ax - k * dx, y - ay - k * dy);

    };
    let best = -1, near = reach;
    ink.forEach((m, i) => {

        const pts = m.k === "arrow" ? [m.p[0], m.p[m.p.length - 1]] : m.p;
        const d = pts.length === 1 ? Math.hypot(x - pts[0][0], y - pts[0][1]) : Math.min(...pts.slice(1).map((q, j) => seg(pts[j], q)));
        if(d < near) {

            near = d;
            best = i;

        }

    });
    return best;

}


// the piece nearest the point within `reach`, or -1
export function pieceNear(pieces, x, y, reach = 0.045) {

    let best = -1, near = reach;
    pieces.forEach((p, i) => {

        const d = Math.hypot(p.x - x, p.y - y);
        if(p.x >= 0 && d < near) {

            near = d;
            best = i;

        }

    });
    return best;

}
