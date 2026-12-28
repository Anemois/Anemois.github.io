// Builds deadlock/next/data/mapdata.js, the map behind the strategy board, from real matches' paths: the
// ground living heroes walked (binned into a grid), each team's spawn, and where each structure and
// the Mid Boss stand, estimated from where the heroes hitting it stood when it fell. No map picture
// or hand-placed coordinates: everything comes from the data.
//
//   node dev/deadlock/mapbuild.mjs <folder with samples/> [more folders…]
//
// The study folders in /mnt/project-files/deadlock-auto/ (fetch-study.mjs) hold 120 matches each.

import fs from "node:fs";
import path from "node:path";
import {gunzipSync} from "node:zlib";
import {fileURLToPath, pathToFileURL} from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, "../..");
const {tracksOf, objectiveName} = await import(pathToFileURL(path.join(site, "deadlock/analysis.js")));

const COLS = 96; // cells across the board's ground
const folders = process.argv.slice(2);
if(!folders.length) {

    console.error("usage: node dev/deadlock/mapbuild.mjs <folder with samples/> [...]");
    process.exit(1);

}

const teamOf = (t) => (t === 1 || t === "Team1" || t === "k_ECitadelLobbyTeam_Team1" ? 1 : 0);
const kind = (v) => (typeof v === "number" ? ["out", "heroes", "npc", "neutral"][v] || "out" : /EnemyNPC/i.test(v) ? "npc" : /Neutral/i.test(v) ? "neutral" : /Player/i.test(v) ? "heroes" : "out");
const median = (xs) => {

    const s = xs.slice().sort((a, b) => a - b);
    return s.length ? s[Math.floor(s.length / 2)] : null;

};

const ground = [];
const spawn = [[], []];
const structures = new Map(); // "team:id" -> [{x, y}]
const boss = [];
let matches = 0;
for(const folder of folders) {

    const dir = path.join(folder, "samples");
    for(const f of fs.readdirSync(dir).filter((f) => f.endsWith(".json.gz"))) {

        const d = JSON.parse(gunzipSync(fs.readFileSync(path.join(dir, f))));
        const mi = d.match_info || d, mp = mi.match_paths;
        if(!mp?.paths?.length)
            continue;
        matches++;
        const players = (mi.players || []).map((p) => ({ player_slot: p.player_slot, team: teamOf(p.team), deaths: (p.death_details || []).map((x) => ({ t: x.game_time_s })) }));
        const teamBy = new Map(players.map((p) => [p.player_slot, p.team]));
        const tracks = tracksOf(mp, players);
        const rx = mp.x_resolution, ry = mp.y_resolution;
        const pos = (k, i) => {

            const p = k.path;
            if(i < 0 || i >= p.x_pos.length || !k.alive(i))
                return null;
            return { x: p.x_min + (p.x_pos[i] / rx) * (p.x_max - p.x_min), y: p.y_min + (p.y_pos[i] / ry) * (p.y_max - p.y_min) };

        };
        for(const [slot, k] of tracks) {

            if(!k.ok)
                continue;
            // every 4th sample is plenty for the ground
            for(let i = 0; i < k.path.x_pos.length; i += 4) {

                const q = pos(k, i);
                if(q)
                    ground.push(q);

            }
            const q0 = pos(k, k.index(2));
            if(q0)
                spawn[teamBy.get(slot)].push(q0);

        }
        // Who stood hitting a structure (EnemyNPC combat) in the 4 s before it fell: their middle is
        // about where it stands. Troopers count as EnemyNPC too, so a match only adds a spot when two or
        // more attackers were hitting within 25 m of each other.
        const near = (t, team, want) => {

            const pts = [];
            for(const [slot, k] of tracks) {

                if(!k.ok || teamBy.get(slot) !== team)
                    continue;
                for(let dt = 0; dt <= 4; dt++) {

                    const i = k.index(t - dt), ct = k.path.combat_type;
                    const q = pos(k, i);
                    if(q && Array.isArray(ct) && kind(ct[i]) === want) {

                        pts.push(q);
                        break;

                    }

                }

            }
            if(pts.length < 2)
                return null;
            const mx = median(pts.map((q) => q.x)), my = median(pts.map((q) => q.y));
            const close = pts.filter((q) => Math.hypot(q.x - mx, q.y - my) < 25 * 39.37);
            return close.length >= 2 ? { x: close.reduce((n, q) => n + q.x, 0) / close.length, y: close.reduce((n, q) => n + q.y, 0) / close.length } : null;

        };
        for(const o of mi.objectives || []) {

            if(!o.destroyed_time_s)
                continue;
            const owner = teamOf(o.team);
            const q = near(o.destroyed_time_s, 1 - owner, "npc");
            if(!q)
                continue;
            const key = owner + ":" + o.team_objective_id;
            if(!structures.has(key))
                structures.set(key, []);
            structures.get(key).push(q);

        }
        for(const b of mi.mid_boss || []) {

            const q = b.destroyed_time_s ? near(b.destroyed_time_s, teamOf(b.team_killed), "neutral") : null;
            if(q)
                boss.push(q);

        }

    }

}

// turn the map so team 0 spawns at the bottom (as the match page's death map): "up" points from team
// 0's spawn to team 1's along the nearer axis, "right" is up turned a quarter clockwise (never flipped)
const mid = (pts) => ({ x: median(pts.map((q) => q.x)), y: median(pts.map((q) => q.y)) });
const base = spawn.map(mid);
const dx = base[1].x - base[0].x, dy = base[1].y - base[0].y;
const up = Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
const turn = (q) => ({ x: q.x * up.y - q.y * up.x, y: -(q.x * up.x + q.y * up.y) });

// the frame: the walked ground without its outer 0.05% either way, with a margin
const turned = ground.map(turn);
const cut = (xs, f) => xs.slice().sort((a, b) => a - b)[Math.floor(xs.length * f)];
const lo = { x: cut(turned.map((q) => q.x), 0.0005), y: cut(turned.map((q) => q.y), 0.0005) };
const hi = { x: cut(turned.map((q) => q.x), 0.9995), y: cut(turned.map((q) => q.y), 0.9995) };
const span = { x: hi.x - lo.x, y: hi.y - lo.y };
const size = span.x * 1.06, sizeY = span.y * 1.06;
const ox = lo.x - (size - span.x) / 2, oy = lo.y - (sizeY - span.y) / 2;
const aspect = sizeY / size;
const rows = Math.round(COLS * aspect);
const norm = (q) => ({ x: (q.x - ox) / size, y: ((q.y - oy) / sizeY) * aspect });

const count = new Array(COLS * rows).fill(0);
for(const g of turned) {

    const q = { x: (g.x - ox) / size, y: (g.y - oy) / sizeY };
    const c = Math.floor(q.x * COLS), r = Math.floor(q.y * rows);
    if(c >= 0 && c < COLS && r >= 0 && r < rows)
        count[r * COLS + c]++;

}
// four shades on a log scale; a cell walked only a handful of times across every match is noise
const topN = Math.log1p(Math.max(...count));
const level = count.map((n) => (n < 4 ? 0 : 1 + Math.min(3, Math.floor((Math.log1p(n) / topN) * 4))));
const groundRows = [];
for(let r = 0; r < rows; r++)
    groundRows.push(level.slice(r * COLS, (r + 1) * COLS).join(""));

const round = (v) => Math.round(v * 10000) / 10000;
const place = (q) => {

    const n = norm(turn(q));
    return { x: round(n.x), y: round(n.y) };

};
const objs = [...structures].filter(([, pts]) => pts.length >= 3).map(([key, pts]) => {

    const [team, id] = key.split(":").map(Number);
    return { team, id, name: objectiveName(id), n: pts.length, ...place(mid(pts)) };

}).sort((a, b) => a.team - b.team || a.id - b.id);

const out = `// The map behind the strategy board, built by dev/deadlock/mapbuild.mjs from ${matches} real ranked matches'
// paths (no picture, no hand-placed points). Positions are 0..1 across and 0..aspect down, turned so
// team 0 spawns at the bottom. ground: one string per row, a digit per cell (0 never walked, 1 to 4
// walked rarely to most). objectives: where each structure stands (the middle of the heroes hitting it
// as it fell, over n matches), by owner team and Valve's team_objective_id. Rebuild after a map change.
export const MAP = ${JSON.stringify({
    cols: COLS, rows, aspect: round(aspect),
    frame: { up, ox: round(ox), oy: round(oy), size: round(size), sizeY: round(sizeY) },
    base: base.map(place),
    boss: boss.length >= 3 ? { ...place(mid(boss)), n: boss.length } : null,
    objectives: objs,
    ground: groundRows,
}, null, 1).replace(/\n\s*/g, " ")};


// A position in game units (match_paths) on the board, as 0..1 across and 0..aspect down.
export function toBoard(q) {

    const { up, ox, oy, size, sizeY } = MAP.frame;
    const x = q.x * up.y - q.y * up.x, y = -(q.x * up.x + q.y * up.y);
    return { x: (x - ox) / size, y: ((y - oy) / sizeY) * MAP.aspect };

}
`;
// the office's copy, and the old site's until it goes (goal 27b)
for(const file of ["deadlock/next/data/mapdata.js", "deadlock/mapdata.js"])
    fs.writeFileSync(path.join(site, file), out);
console.log(`${matches} matches, ${ground.length} ground points, ${COLS}x${rows} cells, aspect ${round(aspect)}, up ${JSON.stringify(up)}`);
console.log("spawns", base.map(place), "boss", boss.length);
for(const o of objs)
    console.log(o.team, o.id, o.name, o.n, o.x, o.y);
