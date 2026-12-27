// The projector on the left wall: a pull-down screen lit by the beam, a low rack of film reels
// under it (two shelves, one per feed), and an old two-reel projector on a stand throwing the
// light across. What the screen shows and the reels' labels are HTML over it (reelroom.js).
//
// The station's own space: x along the wall (right on the screen), y up, z toward the viewer.

import * as THREE from "../../../../lib/three.js";
import { grey, part, bake } from "../parts.js";
import { fit } from "../camera.js";

// the lit square of the screen, the rack's two shelves (their tops), and the rack's ends
export const SCREEN = { w: 1.64, h: 1.02, y: 1.92, z: 0.07 };
export const RACK = { half: 0.98, low: 0.34, high: 0.8, depth: 0.32, top: 1.2 };
// where the projector stands and the lens it throws the light from
const STAND = new THREE.Vector3(1.45, 0, 1.0);
const LENS_Y = 1.32;


// the screen: a black-bordered white sheet hanging from its roller, with the pull bar
function buildScreen() {

    const g = new THREE.Group();
    const { w, h, y, z } = SCREEN;
    const pad = 0.06;
    g.add(part(new THREE.BoxGeometry(w + 0.34, 0.09, 0.09), grey(0.06, { metal: 0.5, rough: 0.4 }), 0, y + h / 2 + pad + 0.16, z + 0.02, { cast: false }));
    g.add(part(new THREE.BoxGeometry(w + 2 * pad, h + 2 * pad + 0.14, 0.006), grey(0.03, { rough: 0.9 }), 0, y + 0.07, z - 0.008, { cast: false }));
    // the white is lit by the beam, so it glows the same however dark the room is
    g.add(part(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0xd9d8d2 }), 0, y, z, { cast: false }));
    g.add(part(new THREE.BoxGeometry(w + 0.18, 0.025, 0.025), grey(0.08, { metal: 0.6, rough: 0.35 }), 0, y - h / 2 - pad - 0.01, z + 0.01, { cast: false }));
    g.add(part(new THREE.CylinderGeometry(0.004, 0.004, 0.22, 6), grey(0.1), 0.3, y - h / 2 - pad - 0.12, z + 0.01, { cast: false }));
    return g;

}


// the rack: a low black cabinet, open at the front, with two shelves for the two feeds
function buildRack() {

    const g = new THREE.Group();
    const { half, depth, top } = RACK;
    const wood = grey(0.16, { rough: 0.55 });
    const zc = depth / 2 + 0.02;
    for(const s of [-1, 1])
        g.add(part(new THREE.BoxGeometry(0.04, top, depth), wood, s * (half + 0.02), top / 2, zc));
    g.add(part(new THREE.BoxGeometry(2 * half + 0.08, 0.04, depth + 0.02), wood, 0, top, zc));
    g.add(part(new THREE.BoxGeometry(2 * half, top, 0.02), grey(0.04), 0, top / 2, 0.03, { cast: false }));
    for(const y of [0.06, RACK.low, RACK.high])
        g.add(part(new THREE.BoxGeometry(2 * half, 0.03, depth), wood, 0, y - 0.015, zc));
    return g;

}


// the projector: a body with two big reels on arms, a lens toward the screen, on a tripod
function buildProjector() {

    const g = new THREE.Group();
    const metal = grey(0.1, { metal: 0.7, rough: 0.35 });
    const dark = grey(0.03, { rough: 0.5 });
    // the tripod and its head
    for(let i = 0; i < 3; i++) {

        const a = (i / 3) * Math.PI * 2 + 0.4;
        const leg = part(new THREE.CylinderGeometry(0.012, 0.016, 1.12, 6), metal, Math.cos(a) * 0.2, 0.55, Math.sin(a) * 0.2);
        leg.rotation.set(Math.sin(a) * 0.34, 0, -Math.cos(a) * 0.34);
        g.add(leg);

    }
    g.add(part(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 10), dark, 0, 1.1, 0));
    // the body, its lens along -z (it is turned to face the screen), the lamp house behind
    const head = new THREE.Group();
    head.position.set(0, LENS_Y - 0.04, 0);
    head.add(part(new THREE.BoxGeometry(0.2, 0.24, 0.36), dark, 0, 0.04, 0));
    head.add(part(new THREE.BoxGeometry(0.16, 0.16, 0.1), metal, 0, 0.06, 0.22));
    const lens = part(new THREE.CylinderGeometry(0.045, 0.05, 0.16, 14), metal, 0, 0.04, -0.24);
    lens.rotation.x = Math.PI / 2;
    head.add(lens);
    head.add(part(new THREE.CylinderGeometry(0.036, 0.036, 0.004, 14).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf2f1ea }), 0, 0.04, -0.322, { cast: false }));
    // the two reels on their arms, front and back
    for(const [zz, yy, r] of [[-0.12, 0.42, 0.17], [0.16, 0.4, 0.16]]) {

        const arm = part(new THREE.BoxGeometry(0.02, 0.26, 0.03), metal, 0.03, 0.27, zz * 0.6);
        arm.rotation.x = zz < 0 ? 0.35 : -0.35;
        head.add(arm);
        const reel = part(new THREE.CylinderGeometry(r, r, 0.04, 24), grey(0.12, { metal: 0.6, rough: 0.4 }), 0.05, yy, zz);
        reel.rotation.z = Math.PI / 2;
        head.add(reel);
        const hub = part(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 10), dark, 0.05, yy, zz);
        hub.rotation.z = Math.PI / 2;
        head.add(hub);

    }
    g.add(head);
    g.userData.head = head;
    return g;

}


// the light from the lens onto the screen: a pale four-sided cone, seen in the room's dust
function buildBeam(from) {

    const { w, h, y, z } = SCREEN;
    const corners = [[-w / 2, y + h / 2], [w / 2, y + h / 2], [w / 2, y - h / 2], [-w / 2, y - h / 2]].map(([x, yy]) => new THREE.Vector3(x, yy, z + 0.002));
    const pos = [];
    for(let i = 0; i < 4; i++) {

        const a = corners[i], b = corners[(i + 1) % 4];
        pos.push(from.x, from.y, from.z, a.x, a.y, a.z, b.x, b.y, b.z);

    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.045, blending: 2 /* additive */, depthWrite: false, side: THREE.DoubleSide });
    const beam = new THREE.Mesh(geo, mat);
    beam.renderOrder = 2;
    return beam;

}


export function buildProjectorWall() {

    const g = new THREE.Group();
    const still = new THREE.Group();
    still.add(buildScreen(), buildRack());
    const proj = buildProjector();
    proj.position.copy(STAND);
    // turn the projector so its lens looks at the middle of the screen
    proj.rotation.y = Math.atan2(STAND.x, STAND.z - SCREEN.z);
    proj.userData.head.rotation.x = Math.atan2(SCREEN.y - LENS_Y, Math.hypot(STAND.x, STAND.z - SCREEN.z)) * 0.9;
    still.add(proj);
    g.add(still);
    bake(still);
    const lensAt = new THREE.Vector3(STAND.x - Math.sin(proj.rotation.y) * 0.32, LENS_Y, STAND.z - Math.cos(proj.rotation.y) * 0.32);
    g.add(buildBeam(lensAt));
    // the light the screen throws back into the room, enough to see the rack and its reels by
    const bounce = new THREE.PointLight(0xffffff, 1.6, 3.2, 1.6);
    bounce.position.set(0, 1.5, 0.9);
    g.add(bounce);
    return g;

}


// the screen's four corners and the rack's front (top left, top right, bottom right, bottom left), in the room
export function projectorCorners(group) {

    const { w, h, y, z } = SCREEN;
    const at = (x, yy, zz) => group.localToWorld(new THREE.Vector3(x, yy, zz));
    const rz = RACK.depth + 0.03;
    return {
        screen: [at(-w / 2, y + h / 2, z), at(w / 2, y + h / 2, z), at(w / 2, y - h / 2, z), at(-w / 2, y - h / 2, z)],
        rack: [at(-RACK.half, RACK.top, rz), at(RACK.half, RACK.top, rz), at(RACK.half, 0.04, rz), at(-RACK.half, 0.04, rz)],
        shelves: [RACK.high, RACK.low].map((yy) => at(0, yy, rz)),
    };

}


// where the camera stands: square to the wall, the screen and the rack filling the view
export function projectorView(group) {

    const wide = group.localToWorld(new THREE.Vector3(0.42, 1.25, 0.2)), tall = group.localToWorld(new THREE.Vector3(0, 1.2, 0.2));
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(group.quaternion);
    // a wide screen sees the projector beside the screen; a phone sees the screen and the rack
    return (aspect) => aspect < 1 ? fit(tall, dir, 2.05, 2.5, 40, aspect) : fit(wide, dir, 3.2, 2.5, 40, aspect);

}
