// Where every death happened, over the ground the living heroes walked in this match, so the map draws
// itself from the data.
import { downAt } from "./numbers.js";
import { pathsOf, placer, tracksOf } from "./paths.js";
import { defendingIn } from "./structures.js";

const COLS = 64; // cells across the walked-ground grid
const MARGIN = 1.06;


const middle = (list) => (list.length ? { x: list.reduce((n, q) => n + q.x, 0) / list.length, y: list.reduce((n, q) => n + q.y, 0) / list.length } : null);


// The turn that puts team 0's base at the bottom and team 1's at the top: steps of 90 degrees along the
// map's nearer axis, never mirrored.
function turnFor([a, b]) {

    let up = { x: 0, y: 1 };
    if(a && b) {

        const dx = b.x - a.x, dy = b.y - a.y;
        if(Math.abs(dx) > Math.abs(dy))
            up = { x: Math.sign(dx) || 1, y: 0 };
        else if(dy)
            up = { x: 0, y: Math.sign(dy) };

    }
    return (q) => ({ x: q.x * up.y - q.y * up.x, y: -(q.x * up.x + q.y * up.y) });

}


// The frame around every point (their x and their y, two lists), centred with a small margin and at most twice as tall as wide or as wide
// as tall: {aspect, norm: point -> 0..1 across, 0..aspect down}.
function frameFor(xs, ys) {

    // a loop, not Math.min(...list): a long match has tens of thousands of points
    const ends = (list) => {

        let lo = Infinity, hi = -Infinity;
        for(const v of list) {

            if(v < lo)
                lo = v;
            if(v > hi)
                hi = v;

        }
        return [lo, hi];

    };
    const [x0, x1] = ends(xs), [y0, y1] = ends(ys), span = { x: x1 - x0, y: y1 - y0 };
    const width = Math.max(span.x, span.y / 2, 1) * MARGIN, height = Math.max(span.y, width / 2, 1) * MARGIN;
    const left = x0 - (width - span.x) / 2, top = y0 - (height - span.y) / 2, aspect = Math.min(2, height / width);
    return { aspect, norm: (q) => ({ x: (q.x - left) / width, y: ((q.y - top) / height) * aspect }) };

}


// The ground as a grid of [col, row, shade 1..4], on a log scale so a lane walked all game doesn't wash
// out a jungle path.
function shade(xs, ys, { aspect, norm }, rows) {

    const cell = (share, n) => Math.min(n - 1, Math.max(0, Math.floor(share * n)));
    const count = new Map();
    for(let i = 0; i < xs.length; i++) {

        const q = norm({ x: xs[i], y: ys[i] }), k = cell(q.y / aspect, rows) * COLS + cell(q.x, COLS);
        count.set(k, (count.get(k) || 0) + 1);

    }
    const top = Math.log1p([...count.values()].reduce((a, b) => Math.max(a, b), 1));
    return [...count].map(([k, n]) => [k % COLS, Math.floor(k / COLS), 1 + Math.min(3, Math.floor((Math.log1p(n) / top) * 4))]);

}


// {aspect, cols, rows, cells, base: [team 0's, team 1's] or null, mid (the line halfway between them),
// deaths: [{x, y, t, team, slot, killer, kx, ky, alone, fight: [deaths per team], enemyHalf, fell (the
// enemy took an objective around that fight), depth (0 at the dead hero's own base, 1 at the enemy's)}],
// unplaced, unplacedAt}, or null without positions.
export function deathMapOf(mp, players, fights, objectives = [], tracks = tracksOf(mp, players)) {

    const place = placer(mp, tracks), at = pathsOf(mp, players, tracks);
    if(!place)
        return null;
    const walkers = [...tracks].map(([slot, k]) => ({ k, p: players.find((p) => p.player_slot === slot) }))
        .filter(({ p, k }) => p && k.ok && Array.isArray(k.path.x_pos) && Array.isArray(k.path.y_pos));
    if(!walkers.length)
        return null;
    // a team's base: the middle of where its heroes stood at 0:00
    const bases = [0, 1].map((team) => middle(walkers.filter(({ p }) => p.team === team).map(({ p }) => at(p.player_slot, 0)).filter(Boolean)));
    const turn = turnFor(bases);

    // tens of thousands of points, so two lists of numbers
    const xs = [], ys = [];
    for(const { p, k } of walkers)
        for(let i = 0; i < Math.min(k.path.x_pos.length, k.path.y_pos.length); i++) {

            const q = downAt(p, k.time(i)) ? null : place(k.path, i);
            if(!q || !isFinite(q.x) || !isFinite(q.y))
                continue;
            const { x, y } = turn(q);
            xs.push(x);
            ys.push(y);

        }
    const placed = [], unplacedAt = [];
    for(const f of fights)
        for(const d of f.list) {

            const q = d.pos || at(d.slot, d.t);
            if(q)
                placed.push({ d, f, q: turn(q), k: d.kpos ? turn(d.kpos) : null });
            else
                unplacedAt.push(d.t);

        }
    if(!xs.length && !placed.length)
        return null;

    const frame = frameFor([...xs, ...placed.map((x) => x.q.x)], [...ys, ...placed.map((x) => x.q.y)]), { aspect, norm } = frame;
    const rows = Math.max(1, Math.round(COLS * aspect));
    const base = bases[0] && bases[1] ? bases.map((b) => norm(turn(b))) : null;
    const mid = base ? (base[0].y + base[1].y) / 2 : null, gap = base ? base[0].y - base[1].y : 0;
    const deaths = placed.map(({ d, f, q, k }) => {

        const { x, y } = norm(q), killer = k ? norm(k) : null;
        return {
            x, y, t: d.t, team: d.team, slot: d.slot, killer: d.killer, kx: killer?.x ?? null, ky: killer?.y ?? null,
            alone: f.list.length === 1, fight: f.lost, fell: defendingIn(objectives, d.team, f.start, f.end),
            enemyHalf: mid == null ? null : d.team === 0 ? y < mid : y > mid,
            depth: !gap ? null : d.team === 0 ? (base[0].y - y) / gap : (y - base[1].y) / gap,
        };

    }).sort((a, b) => a.t - b.t);
    return { aspect, cols: COLS, rows, cells: shade(xs, ys, frame, rows), base, mid, deaths, unplaced: unplacedAt.length, unplacedAt };

}
