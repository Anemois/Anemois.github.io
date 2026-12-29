// Heroes who stand on one another, moved apart until each can be seen (matchplay.js draws a line from each to where they really stand). A hero
// keeps the side they came from, so that who is where can still be read. Pure numbers, in pixels; runs with every picture while a match plays.

// room each one needs, as shares of a piece's size: they are higher than wide, as heads rise out of the plate
const WIDE = 0.94, HIGH = 1.16;
// in a crowd they shrink, down to this
const SMALL = 0.82, REACH = 2.2;
// where both teams meet each draws back to its own side, as far as this (their bases are at the lower and the upper end of the map)
const APART = 0.8;
const ROUNDS = 28;


// `list`: {x, y, team, k (their own size, 1: whole), dx, dy (how far they were moved before)} of everyone who is seen; `size` of a piece; `wide`, `high`: the
// map; `ease`: what is left of the last picture's `dx`, `dy` (0: from anew, so the same moment always looks the same). Writes `dx`, `dy` and `size`
export function spread(list, { size, wide, high, ease = 0 }) {

    list.forEach((p, i) => {

        let near = 0, foes = 0;
        for(const q of list) {

            const close = q === p ? 0 : Math.max(0, 1 - Math.hypot(q.x - p.x, q.y - p.y) / (REACH * size));
            near += close;
            foes += q.team === p.team ? 0 : close;

        }
        p.size = p.k * Math.max(SMALL, 1 - 0.045 * near);
        const side = Math.min(1, foes) * APART * p.k * size * (p.team ? -1 : 1);
        // (two on one spot need a side to go to)
        p.dx = p.dx * ease || Math.cos(i * 2.4) * 0.5;
        p.dy = side + (p.dy - side) * ease || Math.sin(i * 2.4) * 0.5;

    });
    for(let round = 0; round < ROUNDS; round++) {

        let moved = false;
        for(let i = 1; i < list.length; i++)
            for(let j = 0; j < i; j++) {

                const p = list[i], q = list[j], half = (p.size + q.size) / 2 * size;
                let x = (p.x + p.dx - q.x - q.dx) / (half * WIDE), y = (p.y + p.dy - q.y - q.dy) / (half * HIGH), far = Math.hypot(x, y);
                if(far >= 1)
                    continue;
                // (pressed into one corner of the map they are on one spot again)
                if(far < 0.01)
                    [x, y, far] = [Math.cos(i + j) * 0.01, Math.sin(i + j) * 0.01, 0.01];
                const push = (1 - far) / 2 / far, px = x * push * half * WIDE, py = y * push * half * HIGH;
                p.dx += px;
                p.dy += py;
                q.dx -= px;
                q.dy -= py;
                moved = true;

            }
        for(const p of list) {

            const edge = p.size * size / 2;
            p.dx = Math.min(wide - edge, Math.max(edge, p.x + p.dx)) - p.x;
            // (heads rise out of the plate by another half)
            p.dy = Math.min(high - edge, Math.max(edge * 2, p.y + p.dy)) - p.y;

        }
        if(!moved)
            break;

    }

}
