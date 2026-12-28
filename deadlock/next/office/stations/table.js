// The map table: a heavy table under a hanging lamp, with the Deadlock map spread on it and the
// twelve heroes standing on it as playing pieces, white for one team and black for the other.
// The map is a canvas drawn here (the walked ground, the structures, the marks); the pieces are
// pawns with the hero's initials on their crowns, each over a soft shadow from the lamp above.
// tableMotion() moves them: placed by anyone (the plan, or a match's timeline later), lifted
// while held, laid on their side when dead. Nothing here knows about saving or the page.

import * as THREE from "../../../../lib/three.js";
import { grey, part } from "../parts.js";
import { woodTexture } from "../textures.js";
import { MAP } from "../../data/mapdata.js";
import { groundPaths } from "../../data/ground.js";

// the map's size on the table in metres, and the table top's
export const MAP_W = 1.0, MAP_H = MAP_W * MAP.aspect;
export const TOP = {w: 1.5, d: 1.62, y: 0.8};
// where the lamp's bulb hangs: high over the map's far half, so it lights the map without
// standing between the map and you as you lean over it
export const BULB = new THREE.Vector3(0, 2.36, -0.5);
const PX = 1024, PY = Math.round(PX * MAP.aspect);
const RED = "#b3261e";
// what each ink looks like on the paper: silver, stamp red, the light team, the dark team
const INK = {silver: "#c9c9c9", red: RED, t0: "#f4f1ea", t1: "#141414"};


// the ground as rooms and corridors, the structures, the boss: drawn once, under the marks
function drawBase() {

    const c = document.createElement("canvas");
    c.width = PX;
    c.height = PY;
    const g = c.getContext("2d");
    g.fillStyle = "#2b2b2a";
    g.fillRect(0, 0, PX, PY);
    // the walked ground, lighter where heroes walk most: the lanes read brightest
    const svg = groundPaths((r, col) => +MAP.ground[r][col], MAP.cols, MAP.rows, PX, PY);
    const shades = ["#454544", "#626261", "#858583", "#a9a8a4"];
    for(const [, level, d] of svg.matchAll(/class="g(\d)"[^>]*d="([^"]+)"/g)) {

        g.fillStyle = shades[level - 1];
        g.fill(new Path2D(d), "evenodd");

    }
    // a faint survey grid and the line between the halves
    g.strokeStyle = "rgba(255,255,255,0.06)";
    g.lineWidth = 1;
    for(let x = PX / 10; x < PX; x += PX / 10)
        g.strokeRect(x, -1, 0, PY + 2);
    for(let y = PX / 10; y < PY; y += PX / 10)
        g.strokeRect(-1, y, PX + 2, 0);
    g.setLineDash([10, 8]);
    g.strokeStyle = "rgba(255,255,255,0.25)";
    g.lineWidth = 2;
    const mid = (MAP.boss?.y ?? MAP.aspect / 2) * PX;
    g.beginPath();
    g.moveTo(0, mid);
    g.lineTo(PX, mid);
    g.stroke();
    g.setLineDash([]);
    // the mid boss
    if(MAP.boss) {

        g.strokeStyle = "#ddd";
        g.lineWidth = 3;
        g.beginPath();
        g.arc(MAP.boss.x * PX, MAP.boss.y * PX, 20, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = "#ddd";
        g.beginPath();
        g.arc(MAP.boss.x * PX, MAP.boss.y * PX, 7, 0, Math.PI * 2);
        g.fill();

    }
    // the two sides' names, at the edge each team starts from
    g.font = "600 22px Georgia, serif";
    g.fillStyle = "rgba(255,255,255,0.55)";
    g.fillText("ARCHMOTHER", 18, 34);
    g.fillText("HIDDEN KING", 18, PY - 18);
    return c;

}


// a structure: white for the near team, black for the far one, shaped by kind
function structure(g, o) {

    const x = o.x * PX, y = o.y * PX;
    const s = {Guardian: 11, Walker: 15, "Base Guardian": 10, Shrine: 10, Patron: 20}[o.name];
    g.fillStyle = o.team === 0 ? "#f4f1ea" : "#111";
    g.strokeStyle = o.team === 0 ? "#111" : "#f4f1ea";
    g.lineWidth = 3;
    g.beginPath();
    if(o.name === "Shrine")
        g.arc(x, y, s, 0, Math.PI * 2);
    else if(o.name === "Guardian")
        g.rect(x - s, y - s, s * 2, s * 2);
    else {

        // a diamond for Walkers and base Guardians, a hexagon for the Patron
        const n = o.name === "Patron" ? 6 : 4;
        for(let k = 0; k <= n; k++) {

            const a = Math.PI * 2 * k / n - Math.PI / 2;
            g.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s);

        }

    }
    g.fill();
    g.stroke();

}


// the fallen structures are crossed out in stamp red
function crossOut(g, o) {

    const x = o.x * PX, y = o.y * PX, s = 15;
    g.strokeStyle = RED;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(x - s, y - s);
    g.lineTo(x + s, y + s);
    g.moveTo(x + s, y - s);
    g.lineTo(x - s, y + s);
    g.stroke();

}


// one mark: a pen line, an arrow with its head, or a pin with cross hairs
function mark(g, m) {

    const pts = m.p.map(([x, y]) => [x * PX, y * PX]);
    g.strokeStyle = g.fillStyle = INK[m.c] || INK.silver;
    g.lineWidth = 6;
    g.lineCap = g.lineJoin = "round";
    // a dark edge under light ink and a light one under dark ink, so every colour reads on the ground
    g.shadowColor = m.c === "t1" ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.7)";
    g.shadowBlur = 4;
    if(m.k === "pin") {

        const [x, y] = pts[0];
        g.beginPath();
        g.arc(x, y, 18, 0, Math.PI * 2);
        g.moveTo(x - 30, y);
        g.lineTo(x - 10, y);
        g.moveTo(x + 10, y);
        g.lineTo(x + 30, y);
        g.moveTo(x, y - 30);
        g.lineTo(x, y - 10);
        g.moveTo(x, y + 10);
        g.lineTo(x, y + 30);
        g.stroke();
        g.beginPath();
        g.arc(x, y, 4, 0, Math.PI * 2);
        g.fill();

    }
    else if(m.k === "arrow") {

        const [a, b] = [pts[0], pts[pts.length - 1]];
        const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        g.beginPath();
        g.moveTo(a[0], a[1]);
        g.lineTo(b[0] - Math.cos(ang) * 12, b[1] - Math.sin(ang) * 12);
        g.stroke();
        g.beginPath();
        g.moveTo(b[0] + Math.cos(ang) * 6, b[1] + Math.sin(ang) * 6);
        g.lineTo(b[0] - Math.cos(ang - 0.45) * 30, b[1] - Math.sin(ang - 0.45) * 30);
        g.lineTo(b[0] - Math.cos(ang + 0.45) * 30, b[1] - Math.sin(ang + 0.45) * 30);
        g.closePath();
        g.fill();

    }
    else {

        g.beginPath();
        pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        if(pts.length === 1)
            g.lineTo(pts[0][0] + 0.1, pts[0][1]);
        g.stroke();

    }
    g.shadowBlur = 0;
    g.shadowColor = "transparent";

}


// the map on the table: its canvas texture and redraw(ink, fallen)
function buildMap() {

    const base = drawBase();
    const c = document.createElement("canvas");
    c.width = PX;
    c.height = PY;
    const g = c.getContext("2d");
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(MAP_W, MAP_H), new THREE.MeshStandardMaterial({map: tex, roughness: 0.9}));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = TOP.y + 0.006;
    mesh.receiveShadow = true;
    const objs = MAP.objectives.filter((o) => o.name !== "Weakened Patron");
    mesh.userData.redraw = (ink = [], fallen = new Set()) => {

        g.drawImage(base, 0, 0);
        for(const o of objs)
            structure(g, o);
        for(const o of objs)
            if(fallen.has(`${o.team}:${o.id}`))
                crossOut(g, o);
        for(const m of ink)
            mark(g, m);
        tex.needsUpdate = true;

    };
    mesh.userData.redraw();
    return mesh;

}


// the pawn's outline, turned on a lathe: a weighted base, a waist, a flat crown for the initials
const PAWN = [[0, 0], [0.026, 0], [0.026, 0.007], [0.02, 0.011], [0.012, 0.018], [0.0085, 0.034], [0.011, 0.04],
    [0.019, 0.044], [0.019, 0.05], [0, 0.05]].map(([r, y]) => new THREE.Vector2(r, y));
export const PIECE_H = 0.05;
const pawnGeo = new THREE.LatheGeometry(PAWN, 28);
const shadowTex = (() => {

    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(32, 32, 4, 32, 32, 31);
    grad.addColorStop(0, "rgba(0,0,0,0.85)");
    grad.addColorStop(0.55, "rgba(0,0,0,0.5)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);

})();


const pawnLook = (team) => grey(team === 0 ? 0.8 : 0.06, {rough: 0.35});


// a crown label: the hero's initials, dark on the light team's pieces and light on the dark team's
function crownTexture(team, text) {

    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = team === 0 ? "#efece4" : "#121212";
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = team === 0 ? "#222" : "#ddd";
    g.lineWidth = 5;
    g.beginPath();
    g.arc(64, 64, 56, 0, Math.PI * 2);
    g.stroke();
    // the white crowns' letters are inked heavy and traced over, so they read under the lamp
    g.fillStyle = team === 0 ? "#000" : "#f2f2f2";
    g.font = "900 66px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    if(team === 0) {

        g.strokeStyle = "#000";
        g.lineWidth = 4;
        g.strokeText(text, 64, 68);

    }
    g.fillText(text, 64, 68);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;

}


function buildPiece(team) {

    const g = new THREE.Group();
    const body = new THREE.Mesh(pawnGeo, pawnLook(team));
    body.castShadow = true;
    const crown = new THREE.Mesh(new THREE.PlaneGeometry(0.036, 0.036), new THREE.MeshStandardMaterial({roughness: 0.9, transparent: true}));
    crown.rotation.x = -Math.PI / 2;
    crown.position.y = PIECE_H + 0.0006;
    // the crown is a square texture over a round crown: cut it round
    crown.material.alphaMap = roundMask;
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.085), new THREE.MeshBasicMaterial({map: shadowTex, transparent: true, depthWrite: false, opacity: 0.75}));
    shadow.rotation.x = -Math.PI / 2;
    // the picked piece stands in a stamp-red ring
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.075), new THREE.MeshBasicMaterial({map: ringTex, transparent: true, depthWrite: false}));
    ring.rotation.x = -Math.PI / 2;
    ring.visible = false;
    const stand = new THREE.Group();
    stand.add(body, crown);
    g.add(shadow, ring, stand);
    g.userData = {team, stand, body, crown, shadow, ring, label: ""};
    return g;

}


const roundMask = (() => {

    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    g.fillStyle = "#000";
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(32, 32, 31, 0, Math.PI * 2);
    g.fill();
    return new THREE.CanvasTexture(c);

})();


const ringTex = (() => {

    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    g.strokeStyle = RED;
    g.lineWidth = 9;
    g.beginPath();
    g.arc(64, 64, 54, 0, Math.PI * 2);
    g.stroke();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;

})();


// the table: top, apron and legs, a felt-edged board under the map, the lamp over it
export function buildTable() {

    const g = new THREE.Group();
    const wood = grey(0.42, {map: woodTexture(60, 11), rough: 0.6});
    const dark = grey(0.16, {rough: 0.7});
    g.add(part(new THREE.BoxGeometry(TOP.w, 0.05, TOP.d), wood, 0, TOP.y - 0.025, 0));
    g.add(part(new THREE.BoxGeometry(TOP.w - 0.1, 0.1, TOP.d - 0.1), dark, 0, TOP.y - 0.1, 0));
    for(const sx of [-1, 1])
        for(const sz of [-1, 1])
            g.add(part(new THREE.BoxGeometry(0.07, TOP.y - 0.05, 0.07), wood, sx * (TOP.w / 2 - 0.09), (TOP.y - 0.05) / 2, sz * (TOP.d / 2 - 0.09)));
    // a board of grey card under the map, a finger's width bigger all round
    g.add(part(new THREE.BoxGeometry(MAP_W + 0.06, 0.006, MAP_H + 0.06), grey(0.68, {rough: 0.95}), 0, TOP.y + 0.002, 0, {cast: false}));
    // the lamp: a cord from the ceiling, a wide metal shade, the bulb under it
    const cordLen = 3.2 - BULB.y - 0.1;
    g.add(part(new THREE.CylinderGeometry(0.005, 0.005, cordLen, 6), dark, BULB.x, BULB.y + 0.1 + cordLen / 2, BULB.z, {cast: false}));
    const shade = part(new THREE.CylinderGeometry(0.05, 0.27, 0.2, 28, 1, true), grey(0.12, {rough: 0.4, metal: 0.6}), BULB.x, BULB.y + 0.07, BULB.z, {cast: false});
    shade.material.side = THREE.DoubleSide;
    g.add(shade);
    g.add(part(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 16), grey(0.12, {rough: 0.4, metal: 0.6}), BULB.x, BULB.y + 0.19, BULB.z, {cast: false}));
    g.add(part(new THREE.SphereGeometry(0.04, 16, 10), grey(1, {emissive: 1}), BULB.x, BULB.y, BULB.z, {cast: false}));
    const map = buildMap();
    const pieces = new THREE.Group();
    g.add(map, pieces);
    g.userData = {map, pieces, keep: [map, pieces]};
    return g;

}


// map share (x across, y down) -> a point on the map in the table's space, at height `lift`
export function mapPoint(x, y, lift = 0) {

    return new THREE.Vector3((x - 0.5) * MAP_W, TOP.y + 0.008 + lift, y * MAP_W - MAP_H / 2);

}


// the pieces on the table: set(list) places them, hold(i, x, y) lifts one under the pointer,
// pick(i) rings one; step(dt) eases them to where they should be and says whether any still moves
export function tableMotion(table) {

    const host = table.userData.pieces;
    const list = [];
    let held = -1, picked = -1;

    function ensure(n, teams) {

        while(list.length < n) {

            const p = buildPiece(teams[list.length]);
            p.userData.at = new THREE.Vector3();
            p.userData.goal = new THREE.Vector3();
            p.userData.lie = 0;
            host.add(p);
            list.push(p);

        }

    }

    function set(pieces, {instant = false} = {}) {

        ensure(pieces.length, pieces.map((p) => p.team));
        list.forEach((p, i) => {

            const t = pieces[i];
            p.visible = !!t && t.x >= 0;
            if(!t)
                return;
            const u = p.userData;
            // a piece can change sides when someone else lays the table (a match's own pieces)
            if(u.team !== t.team) {

                u.team = t.team;
                u.body.material = pawnLook(t.team);
                u.label = null;

            }
            if(u.label !== t.label) {

                u.crown.material.map?.dispose();
                u.crown.material.map = crownTexture(u.team, t.label || "?");
                u.crown.material.needsUpdate = true;
                u.label = t.label;

            }
            u.goal.copy(mapPoint(t.x, t.y, i === held ? 0.06 : 0));
            u.dead = !!t.dead;
            if(instant || !p.userData.placed) {

                u.at.copy(u.goal);
                u.lie = u.dead ? 1 : 0;
                u.placed = true;

            }

        });
        pose();

    }

    // put every piece where it is now: the stand lifts and tips, the shadow stays on the map and spreads
    function pose() {

        list.forEach((p, i) => {

            const u = p.userData;
            const lift = u.at.y - (TOP.y + 0.008);
            p.position.set(u.at.x, TOP.y + 0.008, u.at.z);
            u.stand.position.y = lift;
            // a dead piece lies on its side, knocked over to the left
            u.stand.rotation.z = u.lie * Math.PI / 2;
            u.stand.position.x = -u.lie * 0.004;
            u.stand.position.y += u.lie * 0.026;
            u.shadow.position.y = 0.002;
            u.shadow.scale.setScalar(1 + lift * 6 + u.lie * 0.3);
            u.shadow.material.opacity = 0.75 / (1 + lift * 14);
            u.ring.position.y = 0.003;
            u.ring.visible = i === picked;

        });

    }

    function step(dt) {

        let moving = false;
        const k = 1 - Math.exp(-dt * 22);
        for(const p of list) {

            const u = p.userData;
            const lieGoal = u.dead ? 1 : 0;
            if(u.at.distanceTo(u.goal) > 0.0005 || Math.abs(u.lie - lieGoal) > 0.01) {

                u.at.lerp(u.goal, dt ? k : 0);
                u.lie += (lieGoal - u.lie) * (dt ? Math.min(1, dt * 9) : 0);
                moving = true;

            }
            else {

                u.at.copy(u.goal);
                u.lie = lieGoal;

            }

        }
        pose();
        return moving;

    }

    function finish() {

        for(const p of list) {

            p.userData.at.copy(p.userData.goal);
            p.userData.lie = p.userData.dead ? 1 : 0;

        }
        pose();

    }

    return {
        set, step, finish,
        hold(i) {

            held = i;

        },
        pick(i) {

            picked = i;
            pose();

        },
        get held() {

            return held;

        },
        get moving() {

            return list.some((p) => p.userData.at.distanceTo(p.userData.goal) > 0.0005);

        },
    };

}


// the camera over the table: nearly straight down from the near side, the whole map in view
export function tableView(table, fit) {

    // the camera stays under the lamp, so it looks a little along the table rather than straight down;
    // the tools take the bottom of the screen, so the eye falls a little nearer than the map's middle
    const look = table.localToWorld(new THREE.Vector3(0, TOP.y, 0.1));
    const dir = new THREE.Vector3(0, -2.4, -1).applyQuaternion(table.quaternion).normalize();
    const lookTall = table.localToWorld(new THREE.Vector3(0, TOP.y, 0.12));
    const dirTall = new THREE.Vector3(0, -3.2, -1).applyQuaternion(table.quaternion).normalize();
    return (aspect) => aspect < 0.9 ? fit(lookTall, dirTall, MAP_W + 0.04, MAP_H + 0.3, 40, aspect) : fit(look, dir, MAP_W + 0.75, MAP_H + 0.36, 40, aspect);

}
