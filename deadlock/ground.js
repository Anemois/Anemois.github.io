// Walked ground as smooth outlines, for the strategy board and the death map: one layer per shade
// (1 walked rarely .. 4 most), so a map reads as rooms and corridors and not as squares. Each layer is
// the cells at that shade or more, softened with a small blur (a lone cell disappears), traced along
// the blur (marching squares), straightened where it barely bends and drawn as rounded curves.


// The height the outline is traced at, after the blur: under the 0.5 of a one-cell-wide trail, so trails
// stay, and over the 0.25 of a lone cell, so specks go.
const ISO = 0.3;


// shade(row, col) -> 0..4 over a cols x rows grid drawn W x H; returns <path class="g1".."g4"> elements
export function groundPaths(shade, cols, rows, W, H) {

    let out = "";
    for(let level = 1; level <= 4; level++) {

        const d = contours(shade, level, cols, rows, W, H).map(smoothPath).join("");
        if(d)
            out += `<path class="g${level}" fill-rule="evenodd" d="${d}"/>`;

    }
    return out;

}


// The closed outlines of the cells at `level` or more, as lists of points in board units.
function contours(shade, level, cols, rows, W, H) {

    const R = rows + 2, C = cols + 2;
    const on = (r, c) => r >= 1 && c >= 1 && r <= rows && c <= cols && shade(r - 1, c - 1) >= level ? 1 : 0;
    // a 3x3 blur (weights 1 2 1) over the cells, with an empty border all round
    const v = [];
    for(let r = 0; r < R; r++) {

        v.push([]);
        for(let c = 0; c < C; c++) {

            let s = 0;
            for(let dr = -1; dr <= 1; dr++)
                for(let dc = -1; dc <= 1; dc++)
                    s += on(r + dr, c + dc) * (dr ? 1 : 2) * (dc ? 1 : 2);
            v[r].push(s / 16);

        }

    }
    const cw = W / cols, ch = H / rows;
    // a point on the edge between two lattice points, where the blur crosses ISO
    const cross = (r1, c1, r2, c2) => {

        const a = v[r1][c1], b = v[r2][c2], t = (ISO - a) / (b - a);
        return [(c1 + (c2 - c1) * t - 0.5) * cw, (r1 + (r2 - r1) * t - 0.5) * ch];

    };
    // each segment joins two edges, named by key; a square's edges: top, right, bottom, left
    const next = new Map(), pts = new Map();
    for(let r = 0; r < R - 1; r++) {

        for(let c = 0; c < C - 1; c++) {

            const tl = v[r][c] > ISO, tr = v[r][c + 1] > ISO, br = v[r + 1][c + 1] > ISO, bl = v[r + 1][c] > ISO;
            const code = (tl ? 8 : 0) | (tr ? 4 : 0) | (br ? 2 : 0) | (bl ? 1 : 0);
            if(code === 0 || code === 15)
                continue;
            const E = {
                t: [`h${r},${c}`, () => cross(r, c, r, c + 1)],
                r: [`v${r},${c + 1}`, () => cross(r, c + 1, r + 1, c + 1)],
                b: [`h${r + 1},${c}`, () => cross(r + 1, c, r + 1, c + 1)],
                l: [`v${r},${c}`, () => cross(r, c, r + 1, c)],
            };
            const mid = (v[r][c] + v[r][c + 1] + v[r + 1][c + 1] + v[r + 1][c]) / 4 > ISO;
            // segments run with the ground on their left, so every outline turns the same way
            const SEGS = {
                1: [["l", "b"]], 2: [["b", "r"]], 3: [["l", "r"]], 4: [["r", "t"]],
                5: mid ? [["l", "t"], ["r", "b"]] : [["l", "b"], ["r", "t"]], 6: [["b", "t"]], 7: [["l", "t"]],
                8: [["t", "l"]], 9: [["t", "b"]], 10: mid ? [["t", "r"], ["b", "l"]] : [["t", "l"], ["b", "r"]],
                11: [["t", "r"]], 12: [["r", "l"]], 13: [["r", "b"]], 14: [["b", "l"]],
            };
            for(const [a, b] of SEGS[code]) {

                next.set(E[a][0], E[b][0]);
                for(const k of [a, b])
                    if(!pts.has(E[k][0]))
                        pts.set(E[k][0], E[k][1]());

            }

        }

    }
    const loops = [];
    for(const start of next.keys()) {

        if(!next.has(start))
            continue;
        const loop = [];
        let k = start;
        while(next.has(k)) {

            loop.push(pts.get(k));
            const n = next.get(k);
            next.delete(k);
            k = n;

        }
        if(loop.length >= 3)
            loops.push(loop);

    }
    return loops;

}


// A closed outline as SVG path data: straightened where it barely bends (so it stays small), then
// drawn as curves through the middles of its sides, which rounds every corner.
function smoothPath(loop) {

    const p = simplify(loop, 1.6);
    if(p.length < 3)
        return "";
    const mid = (a, b) => `${Math.round((a[0] + b[0]) / 2)} ${Math.round((a[1] + b[1]) / 2)}`;
    let d = `M${mid(p[p.length - 1], p[0])}`;
    p.forEach((a, i) => {

        d += `Q${Math.round(a[0])} ${Math.round(a[1])} ${mid(a, p[(i + 1) % p.length])}`;

    });
    return d + "Z";

}


// Drops points that lie within `tol` of the line through their neighbours (Ramer-Douglas-Peucker),
// on a closed loop split at its first point and the point farthest from it.
function simplify(loop, tol) {

    const far = loop.reduce((best, q, i) => (dist2(q, loop[0]) > dist2(loop[best], loop[0]) ? i : best), 0);
    const run = (pts) => {

        let worst = 0, at = -1;
        const [a, b] = [pts[0], pts[pts.length - 1]];
        for(let i = 1; i < pts.length - 1; i++) {

            const d = offLine(pts[i], a, b);
            if(d > worst)
                [worst, at] = [d, i];

        }
        if(worst <= tol)
            return [a];
        return [...run(pts.slice(0, at + 1)), ...run(pts.slice(at))];

    };
    return [...run(loop.slice(0, far + 1)), ...run([...loop.slice(far), loop[0]])];

}


const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;


// how far p is from the line through a and b
function offLine(p, a, b) {

    const L = Math.sqrt(dist2(a, b));
    if(L < 1e-9)
        return Math.sqrt(dist2(p, a));
    return Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / L;

}
