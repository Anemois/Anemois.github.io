// The room's shell: floor, walls, ceiling, panelling, and the window with its blinds.

import * as THREE from "../../../lib/three.js";
import { floorTexture, plasterTexture, woodTexture, nightTexture } from "./textures.js";
import { grey, part } from "./parts.js";

// the room's size in metres: x across, y up, z toward the viewer (the back wall is at z = BACK)
export const W = 8, H = 3.2, BACK = -3, FRONT = 6;


// floor, walls, ceiling, skirting and the window with its blinds
export function buildShell() {

    const g = new THREE.Group();
    const plaster = grey(0.55, {map: plasterTexture()});
    const lower = grey(0.2, {map: woodTexture(60, 9), rough: 0.7});
    const trim = grey(0.12, {rough: 0.6});

    const floor = part(new THREE.PlaneGeometry(W, FRONT - BACK), grey(0.5, {map: floorTexture(), rough: 0.55}), 0, 0, (FRONT + BACK) / 2, {cast: false});
    floor.rotation.x = -Math.PI / 2;
    g.add(floor);
    const ceil = part(new THREE.PlaneGeometry(W, FRONT - BACK), grey(0.25), 0, H, (FRONT + BACK) / 2, {cast: false});
    ceil.rotation.x = Math.PI / 2;
    g.add(ceil);

    // back wall, then the two side walls; the left one has the window cut out of it
    const back = part(new THREE.PlaneGeometry(W, H), plaster, 0, H / 2, BACK, {cast: false});
    g.add(back);
    const right = part(new THREE.PlaneGeometry(FRONT - BACK, H), plaster, W / 2, H / 2, (FRONT + BACK) / 2, {cast: false});
    right.rotation.y = -Math.PI / 2;
    g.add(right);
    const wall = new THREE.Shape();
    wall.moveTo(BACK, 0);
    wall.lineTo(FRONT, 0);
    wall.lineTo(FRONT, H);
    wall.lineTo(BACK, H);
    const hole = new THREE.Shape();
    hole.moveTo(WIN.z0, WIN.y0);
    hole.lineTo(WIN.z1, WIN.y0);
    hole.lineTo(WIN.z1, WIN.y1);
    hole.lineTo(WIN.z0, WIN.y1);
    wall.holes.push(hole);
    const left = part(new THREE.ExtrudeGeometry(wall, {depth: 0.01, bevelEnabled: false}), plaster, -W / 2, 0, 0, {cast: false});
    left.rotation.y = Math.PI / 2;
    left.scale.x = -1;
    g.add(left);
    g.userData.keep = [left];
    // the front wall behind the typewriter, and its panelling: planes facing into the room, so a
    // camera standing past them (the map table's, on a wide screen) still sees through
    const front = part(new THREE.PlaneGeometry(W, H), plaster, 0, H / 2, FRONT, {cast: false});
    front.rotation.y = Math.PI;
    const frontP = part(new THREE.PlaneGeometry(W, 0.95), lower, 0, 0.95 / 2, FRONT - 0.016, {cast: false});
    frontP.rotation.y = Math.PI;
    const frontT = part(new THREE.PlaneGeometry(W, 0.12), trim, 0, 0.06, FRONT - 0.03, {cast: false});
    frontT.rotation.y = Math.PI;
    g.add(front, frontP, frontT);

    // dark wood panelling along the lower walls, with a rail and skirting
    const panelH = 0.95;
    g.add(part(new THREE.BoxGeometry(W, panelH, 0.03), lower, 0, panelH / 2, BACK + 0.015, {cast: false}));
    g.add(part(new THREE.BoxGeometry(W, 0.05, 0.06), trim, 0, panelH, BACK + 0.03, {cast: false}));
    g.add(part(new THREE.BoxGeometry(W, 0.12, 0.04), trim, 0, 0.06, BACK + 0.02, {cast: false}));
    const sideP = part(new THREE.BoxGeometry(FRONT - BACK, panelH, 0.03), lower, W / 2 - 0.015, panelH / 2, (FRONT + BACK) / 2, {cast: false});
    sideP.rotation.y = Math.PI / 2;
    g.add(sideP);
    const sideL = part(new THREE.BoxGeometry(FRONT - BACK, panelH, 0.03), lower, -W / 2 + 0.015, panelH / 2, (FRONT + BACK) / 2, {cast: false});
    sideL.rotation.y = Math.PI / 2;
    g.add(sideL);
    // crown moulding where walls meet the ceiling
    g.add(part(new THREE.BoxGeometry(W, 0.1, 0.08), trim, 0, H - 0.05, BACK + 0.04, {cast: false}));

    g.add(buildWindow(trim));
    return g;

}


// where the window sits in the left wall (z along the wall, y up)
const WIN = {z0: -2.75, z1: -1.05, y0: 1.0, y1: 2.6};


// the window: frame, a pale glow behind the glass, and blinds half tilted
function buildWindow(trim) {

    const g = new THREE.Group();
    const x = -W / 2;
    const zc = (WIN.z0 + WIN.z1) / 2, yc = (WIN.y0 + WIN.y1) / 2;
    const wz = WIN.z1 - WIN.z0, wy = WIN.y1 - WIN.y0;
    // the night outside: a dim sky with the street lamp's glow and rain, a little beyond the wall
    const sky = part(new THREE.PlaneGeometry(wz + 0.4, wy + 0.4), new THREE.MeshBasicMaterial({map: nightTexture(), fog: false}), x - 0.6, yc, zc, {cast: false, take: false});
    sky.rotation.y = Math.PI / 2;
    g.add(sky);
    // frame: sill, head, jambs and one upright bar
    g.add(part(new THREE.BoxGeometry(0.22, 0.05, wz + 0.2), trim, x + 0.06, WIN.y0 - 0.02, zc, {cast: false}));
    g.add(part(new THREE.BoxGeometry(0.12, 0.08, wz + 0.16), trim, x + 0.02, WIN.y1 + 0.04, zc, {cast: false}));
    for(const z of [WIN.z0 - 0.04, WIN.z1 + 0.04])
        g.add(part(new THREE.BoxGeometry(0.12, wy + 0.16, 0.08), trim, x + 0.02, yc, z, {cast: false}));
    g.add(part(new THREE.BoxGeometry(0.05, wy, 0.04), trim, x, yc, zc, {cast: false}));
    // blinds: thin slats tilted so light falls through the gaps
    const n = 22;
    const slats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.006, wz - 0.04), grey(0.6, {rough: 0.6}), n);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.55));
    for(let i = 0; i < n; i++) {

        m.compose(new THREE.Vector3(x + 0.1, WIN.y1 - 0.05 - i * (wy - 0.1) / (n - 1), zc), q, new THREE.Vector3(1, 1, 1));
        slats.setMatrixAt(i, m);

    }
    slats.castShadow = false;
    g.add(slats);
    // the blind's head rail and its cord
    g.add(part(new THREE.BoxGeometry(0.08, 0.05, wz), trim, x + 0.1, WIN.y1 - 0.01, zc, {cast: false}));
    g.add(part(new THREE.CylinderGeometry(0.004, 0.004, wy * 0.8), grey(0.7), x + 0.15, yc + 0.1, WIN.z1 - 0.1, {cast: false}));
    return g;

}
