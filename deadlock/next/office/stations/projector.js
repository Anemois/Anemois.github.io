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
// how long a film runs once a reel is threaded
export const RUN = 1.1;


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


// the projector: a body with two big reels on arms, a lens toward the screen, on a tripod whose
// legs meet under a column that carries the body, so it reads as one machine standing on the floor.
// The two reels are kept apart from the baked room (`reels`), so they can turn while a film runs.
function buildProjector() {

    const g = new THREE.Group();
    // lit greys, a step lighter than the dark wall behind, so the machine's shape reads
    const metal = grey(0.32, { metal: 0.6, rough: 0.35, emissive: 0.03 });
    const dark = grey(0.17, { metal: 0.3, rough: 0.45, emissive: 0.025 });
    const reelGrey = grey(0.42, { metal: 0.55, rough: 0.4, emissive: 0.04 });
    // the tripod: three legs from the floor in to the head under the body
    const top = 1.08, spread = 0.26;
    for(let i = 0; i < 3; i++) {

        const a = (i / 3) * Math.PI * 2 + 0.4;
        const foot = new THREE.Vector3(Math.cos(a) * spread, 0, Math.sin(a) * spread);
        const head = new THREE.Vector3(Math.cos(a) * 0.035, top, Math.sin(a) * 0.035);
        const len = foot.distanceTo(head);
        const leg = part(new THREE.CylinderGeometry(0.013, 0.017, len, 6), metal, 0, 0, 0);
        leg.position.copy(foot).add(head).multiplyScalar(0.5);
        leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), head.clone().sub(foot).normalize());
        g.add(leg);
        // a rubber foot
        g.add(part(new THREE.CylinderGeometry(0.022, 0.026, 0.02, 8), grey(0.05), foot.x, 0.01, foot.z));

    }
    g.add(part(new THREE.CylinderGeometry(0.065, 0.06, 0.07, 12), dark, 0, top, 0));
    // the column up to the body, and a plate it sits on
    g.add(part(new THREE.CylinderGeometry(0.022, 0.022, LENS_Y - 0.16 - top, 8), metal, 0, (top + LENS_Y - 0.16) / 2, 0));
    // the body, its lens along -z (it is turned to face the screen), the lamp house behind
    const head = new THREE.Group();
    head.position.set(0, LENS_Y - 0.04, 0);
    head.add(part(new THREE.BoxGeometry(0.16, 0.02, 0.3), metal, 0, -0.09, 0));
    head.add(part(new THREE.BoxGeometry(0.2, 0.24, 0.36), dark, 0, 0.04, 0));
    // a line of vents along the lamp house, catching the light
    for(let k = 0; k < 4; k++)
        head.add(part(new THREE.BoxGeometry(0.004, 0.012, 0.07), metal, 0.102, 0.1 - k * 0.03, 0.22, { cast: false }));
    head.add(part(new THREE.BoxGeometry(0.16, 0.16, 0.1), metal, 0, 0.06, 0.22));
    const lens = part(new THREE.CylinderGeometry(0.045, 0.05, 0.16, 14), metal, 0, 0.04, -0.24);
    lens.rotation.x = Math.PI / 2;
    head.add(lens);
    head.add(part(new THREE.CylinderGeometry(0.036, 0.036, 0.004, 14).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf2f1ea }), 0, 0.04, -0.322, { cast: false }));
    // the two reels on their arms, front and back; each turns about its own axle (local x)
    const reels = [];
    for(const [zz, yy, r] of [[-0.12, 0.42, 0.17], [0.16, 0.4, 0.16]]) {

        const arm = part(new THREE.BoxGeometry(0.02, 0.3, 0.03), metal, 0.03, 0.24, zz * 0.55);
        arm.rotation.x = zz < 0 ? 0.3 : -0.3;
        head.add(arm);
        const reel = new THREE.Group();
        reel.position.set(0.05, yy, zz);
        const disc = part(new THREE.CylinderGeometry(r, r, 0.035, 24), reelGrey, 0, 0, 0);
        disc.rotation.z = Math.PI / 2;
        reel.add(disc);
        // three dark windows in the disc, so its turning shows
        for(let k = 0; k < 3; k++) {

            const w = part(new THREE.BoxGeometry(0.038, r * 0.55, r * 0.32), grey(0.04), 0, 0, 0, { cast: false });
            const an = (k / 3) * Math.PI * 2;
            w.position.set(0, Math.cos(an) * r * 0.55, Math.sin(an) * r * 0.55);
            w.rotation.x = -an;
            reel.add(w);

        }
        const hub = part(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 10), dark, 0, 0, 0);
        hub.rotation.z = Math.PI / 2;
        reel.add(hub);
        head.add(reel);
        reels.push(reel);

    }
    // the film between the reels, past the gate in front
    const film = part(new THREE.BoxGeometry(0.008, 0.36, 0.012), grey(0.06), 0.05, 0.24, -0.02, { cast: false });
    film.rotation.x = 0.45;
    head.add(film);
    g.add(head);
    g.userData.head = head;
    g.userData.reels = reels;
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
    bake(still, proj.userData.reels);
    const lensAt = new THREE.Vector3(STAND.x - Math.sin(proj.rotation.y) * 0.32, LENS_Y, STAND.z - Math.cos(proj.rotation.y) * 0.32);
    g.add(buildBeam(lensAt));
    // the light the screen throws back into the room, enough to see the rack and its reels by
    const bounce = new THREE.PointLight(0xffffff, 1.6, 3.2, 1.6);
    bounce.position.set(0, 1.5, 0.9);
    g.add(bounce);
    // a film running: the reels turn and the beam brightens for `RUN` seconds, then all rests again
    const beam = g.children[g.children.length - 2];
    const run = { left: 0 };
    g.userData.run = () => (run.left = RUN);
    g.userData.stop = () => (run.left = 0, step(0));
    const step = (dt) => {

        run.left = Math.max(0, run.left - dt);
        const on = run.left > 0;
        if(on)
            for(const [i, r] of proj.userData.reels.entries())
                r.rotation.x -= dt * (i ? 7 : 9);
        beam.material.opacity = on ? 0.045 + 0.09 * Math.min(1, (RUN - run.left) / 0.25) : 0.045;
        bounce.intensity = on ? 2.4 : 1.6;
        return on;

    };
    g.userData.step = step;
    g.userData.frontReel = () => proj.userData.reels[0].getWorldPosition(new THREE.Vector3());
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
        // the projector's front reel, where a picked reel is threaded
        reel: group.userData.frontReel(),
    };

}


// where the camera stands: square to the wall, the screen and the rack filling the view
export function projectorView(group) {

    const wide = group.localToWorld(new THREE.Vector3(0.42, 1.25, 0.2)), tall = group.localToWorld(new THREE.Vector3(0.42, 1.2, 0.2));
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(group.quaternion);
    // a wide screen sees the projector beside the screen; a phone sees the screen, the rack and,
    // at its right edge, the projector's front reel, where a picked reel is threaded
    return (aspect) => aspect < 1 ? fit(tall, dir, 2.5, 2.5, 40, aspect) : fit(wide, dir, 3.2, 2.5, 40, aspect);

}
