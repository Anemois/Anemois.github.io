// The wanted wall: the back wall left of the board, papered with wanted posters. The first on the
// ladder hangs biggest in the middle, the next two beside it, six more down the sides, and the list
// of the rest is pinned under the first, lit by a picture lamp on an arm. What the papers say is HTML
// lined up with them (wantedroom.js). When the ladder changes, the posters flap on their pins.
//
// The station's own space: x along the wall (right as you face it), y up, z toward the viewer.

import * as THREE from "../../../../lib/three.js";
import { grey, part, bake } from "../parts.js";
import { canvas, rng } from "../textures.js";
import { fit } from "../camera.js";

// how far the papers stand off the wall (clear of the panelling)
const Z = 0.048;
// each paper's middle and size: the nine posters by place on the ladder, then the list
export const PAPERS = [
    { x: 0, y: 2.56, w: 0.6, h: 0.78 },
    { x: -0.78, y: 2.5, w: 0.42, h: 0.56 },
    { x: 0.78, y: 2.5, w: 0.42, h: 0.56 },
    // the side posters stop above the panelling's rail (0.95 m), not across it
    ...[1.95, 1.55, 1.15].map((y) => ({ x: -0.78, y, w: 0.29, h: 0.36 })),
    ...[1.95, 1.55, 1.15].map((y) => ({ x: 0.78, y, w: 0.29, h: 0.36 })),
    { x: 0, y: 1.42, w: 0.86, h: 1.36 },
];
export const LIST = PAPERS.length - 1;
// how long the posters flap when the ladder changes
export const FLAP = 0.7;


// cheap poster paper: yellowed, darker toward the edges, a few stains and creases; a poster's own
// print (a heavy band for its heading, the photo, two lines under it) shows from across the room
function posterTexture({ print = true } = {}) {

    const r = rng(22);
    return canvas(256, 320, (g, w, h) => {

        g.fillStyle = "rgb(206,202,190)";
        g.fillRect(0, 0, w, h);
        const edge = g.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.85);
        edge.addColorStop(0, "rgba(0,0,0,0)");
        edge.addColorStop(1, "rgba(40,36,28,0.45)");
        g.fillStyle = edge;
        g.fillRect(0, 0, w, h);
        for(let i = 0; i < 6; i++) {

            g.fillStyle = `rgba(70,60,40,${0.05 + r() * 0.07})`;
            g.beginPath();
            g.arc(r() * w, r() * h, 8 + r() * 26, 0, Math.PI * 2);
            g.fill();

        }
        if(print) {

            g.fillStyle = "rgb(36,34,30)";
            g.fillRect(w * 0.12, h * 0.06, w * 0.76, h * 0.1);
            g.fillRect(w * 0.11, h * 0.18, w * 0.78, h * 0.006);
            g.fillStyle = "rgb(52,50,46)";
            g.fillRect(w * 0.14, h * 0.23, w * 0.72, h * 0.44);
            g.fillStyle = "rgba(36,34,30,0.85)";
            g.fillRect(w * 0.24, h * 0.73, w * 0.52, h * 0.045);
            g.fillRect(w * 0.18, h * 0.81, w * 0.64, h * 0.02);

        }
        g.strokeStyle = "rgba(0,0,0,0.12)";
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(0, h * 0.48);
        g.lineTo(w, h * 0.52);
        g.moveTo(w * 0.5, 0);
        g.lineTo(w * 0.47, h);
        g.stroke();

    });

}


// the picture lamp over the wall: a bar on the wall, an arm and a long brass hood
function buildLamp() {

    const g = new THREE.Group();
    const metal = grey(0.32, { metal: 0.6, rough: 0.35 });
    g.add(part(new THREE.BoxGeometry(0.16, 0.06, 0.03), metal, 0, 3.0, 0.015, { take: false }));
    const arm = part(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 6), metal, 0, 2.98, 0.17, { take: false });
    arm.rotation.x = Math.PI / 2;
    g.add(arm);
    const hood = part(new THREE.CylinderGeometry(0.045, 0.06, 0.62, 12, 1, true, Math.PI, Math.PI), metal, 0, 2.97, 0.34, { take: false });
    hood.rotation.z = Math.PI / 2;
    g.add(hood);
    g.add(part(new THREE.BoxGeometry(0.56, 0.012, 0.03), grey(1, { emissive: 1 }), 0, 2.935, 0.34, { cast: false, take: false }));
    return g;

}


// The wall: `userData.papers` the posters and the list (one instanced mesh), `userData.lamp` where
// the picture lamp shines from and to (local points), `userData.flap()` / `step(dt)` / `stop()`.
export function buildWanted() {

    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ map: posterTexture(), roughness: 0.95, side: THREE.DoubleSide });
    const papers = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, LIST);
    papers.receiveShadow = true;
    papers.castShadow = false;
    // a pin at each top corner (and two more down the long list)
    const pinAt = PAPERS.flatMap((p, i) => [[p.x - p.w / 2 + 0.03, p.y + p.h / 2 - 0.03], [p.x + p.w / 2 - 0.03, p.y + p.h / 2 - 0.03], ...(i === LIST ? [[p.x - p.w / 2 + 0.03, p.y - p.h / 2 + 0.03], [p.x + p.w / 2 - 0.03, p.y - p.h / 2 + 0.03]] : [])]);
    const pins = new THREE.InstancedMesh(new THREE.SphereGeometry(0.011, 8, 6), new THREE.MeshStandardMaterial({ color: 0x9c1a14, roughness: 0.4 }), pinAt.length);
    const m = new THREE.Matrix4();
    pinAt.forEach(([x, y], i) => pins.setMatrixAt(i, m.makeTranslation(x, y, Z + 0.012)));
    // the list: a long plain sheet, pinned at its four corners
    const L = PAPERS[LIST];
    const sheet = part(new THREE.PlaneGeometry(L.w, L.h), new THREE.MeshStandardMaterial({ map: posterTexture({ print: false }), roughness: 0.95 }), L.x, L.y, Z, { cast: false });
    g.add(papers, pins, sheet, buildLamp());
    bake(g, [papers, pins]);

    // each poster hangs from its top edge; while it flaps it swings out from the wall and back
    const state = { t: FLAP, seeds: PAPERS.map((_, i) => 0.6 + ((i * 37) % 10) / 25) };
    const q = new THREE.Quaternion(), axis = new THREE.Vector3(1, 0, 0), s = new THREE.Vector3(), at = new THREE.Vector3(), off = new THREE.Matrix4();
    const place = () => {

        const k = state.t / FLAP;
        PAPERS.slice(0, LIST).forEach((p, i) => {

            const a = k >= 1 ? 0 : 0.55 * state.seeds[i] * Math.sin(Math.PI * Math.min(1, k * 1.15)) * (1 - k * 0.4);
            q.setFromAxisAngle(axis, -a);
            at.set(p.x, p.y + p.h / 2, Z);
            off.makeTranslation(0, -p.h / 2, 0);
            m.compose(at, q, s.set(1, 1, 1)).multiply(off).multiply(new THREE.Matrix4().makeScale(p.w, p.h, 1));
            papers.setMatrixAt(i, m);

        });
        papers.instanceMatrix.needsUpdate = true;

    };
    place();
    g.userData = {
        papers, lamp: { from: new THREE.Vector3(0, 2.93, 0.4), to: new THREE.Vector3(0, 1.5, 0) },
        flap() {

            state.t = 0;

        },
        // moves the posters on by `dt` seconds: true while they still flap
        step(dt) {

            if(state.t >= FLAP)
                return false;
            state.t = Math.min(FLAP, state.t + dt);
            place();
            return state.t < FLAP;

        },
        stop() {

            state.t = FLAP;
            place();

        },
        get flapping() {

            return state.t < FLAP;

        },
    };
    return g;

}


// paper i's corners at rest (top left, top right, bottom right, bottom left) in the room's space
export function wantedCorners(group, i) {

    const p = PAPERS[i];
    return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => group.localToWorld(new THREE.Vector3(p.x + sx * p.w / 2, p.y + sy * p.h / 2, Z + 0.001)));

}


// the wall from in front: all of it on a wide screen, the first poster and the list on a tall one
export function wantedView(group) {

    const dir = new THREE.Vector3(0, -0.04, -1).applyQuaternion(group.quaternion).normalize();
    const wide = group.localToWorld(new THREE.Vector3(0, 1.8, 0.05)), tall = group.localToWorld(new THREE.Vector3(0, 1.86, 0.05));
    return (aspect) => aspect < 1 ? fit(tall, dir, 1.0, 2.62, 40, aspect) : fit(wide, dir, 2.3, 2.62, 40, aspect);

}
