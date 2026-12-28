// The wire: a small side table against the left wall with a desk telephone and a wire machine
// (a teleprinter). The pros' report comes out of the machine's top as a long strip of paper that
// rises up the wall to a clip on a nail. What the strip says is HTML lined up with it (wireroom.js).
//
// The station's own space: x along the wall (right as you face it), y up, z toward the viewer.

import * as THREE from "../../../../lib/three.js";
import { grey, part, bake } from "../parts.js";
import { fit } from "../camera.js";

// the table top, the machine's body and the slot the paper comes out of, and the strip itself
export const TOP = { w: 1.3, d: 0.5, y: 0.74 };
const MACHINE = { x: -0.17, w: 0.82, h: 0.26, d: 0.4 };
export const STRIP = { x: MACHINE.x, w: 0.7, y0: TOP.y + MACHINE.h + 0.07, y1: 2.42, z: 0.12 };
// how long the paper takes to come in
export const FEED = 0.8;


// the table: a top, four turned legs and a low shelf with a directory on it
function buildTable() {

    const g = new THREE.Group();
    const wood = grey(0.2, { rough: 0.5 });
    const { w, d, y } = TOP;
    g.add(part(new THREE.BoxGeometry(w, 0.04, d), wood, 0, y - 0.02, d / 2 + 0.02));
    g.add(part(new THREE.BoxGeometry(w - 0.06, 0.08, d - 0.06), grey(0.14, { rough: 0.6 }), 0, y - 0.08, d / 2 + 0.02));
    for(const sx of [-1, 1])
        for(const sz of [0, 1]) {

            const lx = sx * (w / 2 - 0.05), lz = 0.07 + sz * (d - 0.1);
            g.add(part(new THREE.CylinderGeometry(0.022, 0.016, y - 0.04, 8), wood, lx, (y - 0.04) / 2, lz));

        }
    g.add(part(new THREE.BoxGeometry(w - 0.1, 0.025, d - 0.12), wood, 0, 0.22, d / 2 + 0.02));
    // the directory and a ledger on the shelf
    g.add(part(new THREE.BoxGeometry(0.26, 0.06, 0.2), grey(0.36), -0.24, 0.265, 0.27));
    g.add(part(new THREE.BoxGeometry(0.22, 0.035, 0.17), grey(0.1), -0.22, 0.31, 0.27));
    return g;

}


// the wire machine: a heavy body with a sloped keyboard, a hood with a window over the printing,
// the platen roll the paper goes over, and the paper roll in its cradle behind. `roll` turns.
function buildMachine() {

    const g = new THREE.Group();
    const body = grey(0.3, { metal: 0.45, rough: 0.4, emissive: 0.03 });
    const dark = grey(0.1, { metal: 0.3, rough: 0.5 });
    const { w, h, d } = MACHINE;
    // the body, with a sloped front where the keys are
    const side = new THREE.Shape();
    side.moveTo(0, 0);
    side.lineTo(d, 0);
    side.lineTo(d, 0.07);
    side.lineTo(d - 0.16, h);
    side.lineTo(0, h);
    side.closePath();
    const shell = part(new THREE.ExtrudeGeometry(side, { depth: w, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }), body, 0, 0, 0);
    shell.geometry.rotateY(-Math.PI / 2);
    shell.geometry.translate(w / 2, 0, 0);
    g.add(shell);
    // three rows of round keys on the slope, and the space bar
    const keyTop = grey(0.82, { rough: 0.5 });
    const slope = Math.atan2(h - 0.07, 0.16);
    for(let row = 0; row < 3; row++) {

        const t = 0.25 + row * 0.27;
        const kz = d - t * 0.16, ky = 0.07 + t * (h - 0.07) + 0.012;
        for(let k = 0; k < 12 - row; k++) {

            const key = part(new THREE.CylinderGeometry(0.016, 0.016, 0.014, 10), keyTop, -0.25 + row * 0.022 + k * 0.044, ky, kz);
            key.rotation.x = Math.PI / 2 - slope;
            g.add(key);

        }

    }
    g.add(part(new THREE.BoxGeometry(0.26, 0.016, 0.03), keyTop, 0, 0.075, d - 0.015));
    // the hood over the printing, its dark window, and the platen roll
    g.add(part(new THREE.BoxGeometry(w * 0.86, 0.06, d - 0.18), body, 0, h + 0.03, (d - 0.16) / 2));
    g.add(part(new THREE.PlaneGeometry(w * 0.6, 0.04), grey(0.04, { rough: 0.2, metal: 0.4 }), 0, h + 0.03, d - 0.16 + 0.0005, { cast: false }));
    const platen = part(new THREE.CylinderGeometry(0.035, 0.035, STRIP.w + 0.08, 16), dark, 0, h + 0.07, 0.045);
    platen.rotation.z = Math.PI / 2;
    g.add(platen);
    for(const s of [-1, 1])
        g.add(part(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 16), grey(0.7, { metal: 0.6, rough: 0.3 }), s * (STRIP.w / 2 + 0.06), h + 0.07, 0.045).rotateZ(Math.PI / 2));
    // the paper roll behind, in its cradle
    const roll = new THREE.Group();
    roll.position.set(0, h + 0.03, -0.04);
    const paper = part(new THREE.CylinderGeometry(0.045, 0.045, STRIP.w, 20), grey(0.86, { rough: 0.9 }), 0, 0, 0);
    paper.rotation.z = Math.PI / 2;
    const core = part(new THREE.CylinderGeometry(0.018, 0.018, STRIP.w + 0.04, 10), dark, 0, 0, 0);
    core.rotation.z = Math.PI / 2;
    roll.add(paper, core);
    g.add(roll);
    g.userData.roll = roll;
    // the maker's plate
    g.add(part(new THREE.BoxGeometry(0.14, 0.03, 0.004), grey(0.75, { metal: 0.8, rough: 0.25 }), 0, 0.035, d + 0.002, { cast: false }));
    return g;

}


// a desk telephone: a sloped base, the dial with its finger holes, the cradle and the handset on it,
// and the cord curling from handset to base
function buildPhone() {

    const g = new THREE.Group();
    const black = grey(0.06, { rough: 0.25, metal: 0.1, emissive: 0.02 });
    const side = new THREE.Shape();
    side.moveTo(-0.11, 0);
    side.lineTo(0.11, 0);
    side.lineTo(0.075, 0.09);
    side.lineTo(-0.085, 0.1);
    side.closePath();
    const base = part(new THREE.ExtrudeGeometry(side, { depth: 0.2, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }), black, 0, 0, 0);
    base.geometry.rotateY(Math.PI / 2);
    base.geometry.translate(-0.1, 0, 0);
    g.add(base);
    // the dial: a pale disc on the sloped front, ten holes in a ring, the stop
    const front = new THREE.Group();
    front.position.set(0, 0.06, 0.1);
    front.rotation.x = -Math.atan2(0.09, 0.035) + Math.PI / 2;
    front.add(part(new THREE.CylinderGeometry(0.052, 0.052, 0.008, 28), grey(0.8, { metal: 0.5, rough: 0.3 }), 0, 0.006, 0).rotateX(0));
    for(let i = 0; i < 10; i++) {

        const a = -Math.PI * 0.15 + (i / 10) * Math.PI * 1.6;
        front.add(part(new THREE.CylinderGeometry(0.008, 0.008, 0.004, 10), black, Math.cos(a) * 0.036, 0.011, Math.sin(a) * 0.036));

    }
    front.add(part(new THREE.CylinderGeometry(0.016, 0.016, 0.004, 14), grey(0.92), 0, 0.012, 0));
    g.add(front);
    // the cradle's two forks and the handset across them
    for(const s of [-1, 1])
        g.add(part(new THREE.BoxGeometry(0.016, 0.05, 0.03), black, s * 0.085, 0.12, -0.02));
    const handset = new THREE.Group();
    handset.position.set(0, 0.15, -0.02);
    handset.add(part(new THREE.CylinderGeometry(0.016, 0.016, 0.2, 10), black, 0, 0, 0).rotateZ(Math.PI / 2));
    for(const s of [-1, 1]) {

        const cup = part(new THREE.CylinderGeometry(0.03, 0.022, 0.045, 14), black, s * 0.11, -0.012, 0);
        handset.add(cup);

    }
    g.add(handset);
    // the cord, curling down off the table's back edge and up into the base
    const pts = [new THREE.Vector3(-0.13, 0.13, -0.02), new THREE.Vector3(-0.18, 0.04, 0.0), new THREE.Vector3(-0.2, 0.005, 0.09), new THREE.Vector3(-0.15, 0.004, 0.16), new THREE.Vector3(-0.09, 0.03, 0.12)];
    g.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.006, 6), black, 0, 0, 0));
    return g;

}


// the strip of paper from the slot up to the clip on the nail, a line of print showing through at its
// top, and the clip; the strip is its own mesh so it can feed
function buildStrip() {

    const g = new THREE.Group();
    const { w, y0, y1, z } = STRIP;
    const geo = new THREE.PlaneGeometry(w, 1, 1, 1);
    geo.translate(0, 0.5, 0);
    const sheet = part(geo, new THREE.MeshStandardMaterial({ color: 0xe6e4dc, roughness: 0.95, side: THREE.DoubleSide }), 0, y0, z, { cast: true });
    sheet.scale.y = y1 - y0;
    g.add(sheet);
    // the clip and the nail it hangs from
    g.add(part(new THREE.BoxGeometry(0.12, 0.05, 0.02), grey(0.55, { metal: 0.7, rough: 0.3 }), 0, y1 + 0.005, z + 0.008));
    g.add(part(new THREE.TorusGeometry(0.025, 0.004, 6, 16, Math.PI), grey(0.55, { metal: 0.7, rough: 0.3 }), 0, y1 + 0.03, z + 0.008));
    g.add(part(new THREE.CylinderGeometry(0.005, 0.005, z + 0.02, 6), grey(0.3, { metal: 0.7 }), 0, y1 + 0.06, (z + 0.02) / 2).rotateX(Math.PI / 2));
    g.userData.sheet = sheet;
    return g;

}


// a small wall lamp over the telephone: a shade on an arm, throwing light down on the table
function buildSconce() {

    const g = new THREE.Group();
    const metal = grey(0.18, { metal: 0.6, rough: 0.35 });
    g.add(part(new THREE.BoxGeometry(0.08, 0.12, 0.02), metal, 0, 0, 0.01));
    g.add(part(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6), metal, 0, -0.02, 0.1).rotateX(Math.PI / 2 - 0.3));
    const shade = part(new THREE.CylinderGeometry(0.025, 0.09, 0.11, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide }), 0, -0.06, 0.2);
    g.add(shade);
    g.add(part(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, -0.1, 0.2, { cast: false }));
    return g;

}


export function buildWire() {

    const g = new THREE.Group();
    const still = new THREE.Group();
    const machine = buildMachine();
    machine.position.set(MACHINE.x, TOP.y, 0.09);
    const phone = buildPhone();
    phone.position.set(0.47, TOP.y, 0.3);
    phone.rotation.y = -0.35;
    // a pad and a pencil beside the phone
    const pad = part(new THREE.BoxGeometry(0.1, 0.008, 0.14), grey(0.85, { rough: 0.95 }), 0.5, TOP.y + 0.004, 0.08);
    pad.rotation.y = 0.15;
    const pencil = part(new THREE.CylinderGeometry(0.004, 0.004, 0.15, 6), grey(0.4), 0.42, TOP.y + 0.006, 0.12).rotateZ(Math.PI / 2);
    const sconce = buildSconce();
    sconce.position.set(0.5, 1.78, 0);
    const strip = buildStrip();
    still.add(buildTable(), machine, phone, pad, pencil, sconce);
    g.add(still, strip);
    bake(still, [machine.userData.roll]);
    // the sconce's light, down on the table and the strip's foot, without shadows
    const lamp = new THREE.SpotLight(0xffffff, 6, 3.2, 0.95, 0.6, 1.2);
    lamp.position.set(0.5, 1.66, 0.2);
    lamp.target.position.set(0.05, TOP.y, 0.2);
    g.add(lamp, lamp.target);
    // the paper coming in: the strip grows up out of the slot and the roll turns, for FEED seconds
    const sheet = strip.userData.sheet, full = STRIP.y1 - STRIP.y0;
    const feed = { left: 0 };
    g.userData.feed = () => (feed.left = FEED);
    g.userData.stop = () => (feed.left = 0, step(0));
    const step = (dt) => {

        feed.left = Math.max(0, feed.left - dt);
        const t = 1 - feed.left / FEED;
        sheet.scale.y = Math.max(0.001, full * (feed.left > 0 ? 1 - Math.pow(1 - t, 2) : 1));
        if(feed.left > 0)
            machine.userData.roll.rotation.x -= dt * 9;
        return feed.left > 0;

    };
    g.userData.step = step;
    return g;

}


// the strip's corners from its foot (the slot) to `top` (a height on the wall), and the machine's front
// (top left, top right, bottom right, bottom left), in the room
export function wireCorners(group, top = STRIP.y1) {

    const { x, w, y0, z } = STRIP;
    const at = (xx, yy, zz) => group.localToWorld(new THREE.Vector3(xx, yy, zz));
    const y = Math.max(y0 + 0.05, Math.min(STRIP.y1, top));
    return {
        strip: [at(x - w / 2, y, z), at(x + w / 2, y, z), at(x + w / 2, y0, z), at(x - w / 2, y0, z)],
        keys: [at(MACHINE.x - MACHINE.w / 2, TOP.y + MACHINE.h, 0.33), at(MACHINE.x + MACHINE.w / 2, TOP.y + MACHINE.h, 0.33), at(MACHINE.x + MACHINE.w / 2, TOP.y + 0.07, 0.49), at(MACHINE.x - MACHINE.w / 2, TOP.y + 0.07, 0.49)],
        phone: at(0.47, TOP.y + 0.15, 0.3),
    };

}


// where the camera stands: square to the wall, a little above; a wide screen sees the table with the
// telephone and the strip rising beside it, a phone the strip over the machine
export function wireView(group) {

    const wide = group.localToWorld(new THREE.Vector3(0.08, 1.2, 0.2)), tall = group.localToWorld(new THREE.Vector3(STRIP.x + 0.06, 1.36, 0.2));
    const dir = new THREE.Vector3(0, -0.12, -1).applyQuaternion(group.quaternion).normalize();
    // a phone sees the strip near full width, wide enough that its table reads to the last column
    return (aspect) => aspect < 1 ? fit(tall, dir, 0.9, 1.6, 40, aspect) : fit(wide, dir, 2.0, 1.3, 40, aspect);

}
