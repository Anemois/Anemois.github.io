// The filing cabinet: a steel four-drawer cabinet with label holders and pulls, and a fedora left
// on top. The top drawer is the search: its big label card takes a name (an HTML field lined up
// with it), and it slides out on a runner to show the folders found (HTML too, lined up with its
// open top). drawerMotion() runs that slide, and the rattle of a drawer that won't open.

import * as THREE from "../../../../lib/three.js";
import { grey, part } from "../parts.js";

const CW = 0.5, CD = 0.66, CH = 1.34, DRAWERS = 4;
const CARD = new THREE.MeshStandardMaterial({color: 0xd6d4ce, roughness: 0.9});


// the search drawer: its label card (width, height, centre y on the front), how deep it runs and
// how far it slides out, in metres
export const SEARCH = {cardW: 0.3, cardH: 0.08, cardY: 0.05, depth: 0.58, out: 0.44, wall: 0.05};


// one drawer front: a raised panel, a pull and a card holder; kept as a group so the top one can
// slide. The top drawer also gets the box behind its front, and a label card big enough to type on.
function drawer(y, h, steel, card, search) {

    const g = new THREE.Group();
    const brass = grey(0.5, {metal: 0.85, rough: 0.3});
    const cw = search ? SEARCH.cardW : 0.11, ch = search ? SEARCH.cardH : 0.04, cy = search ? SEARCH.cardY : 0.05;
    g.add(part(new THREE.BoxGeometry(CW - 0.04, h - 0.02, 0.02), steel, 0, 0, 0, {cast: false}));
    // the recessed pull under the label
    const py = search ? -0.085 : -0.06;
    g.add(part(new THREE.BoxGeometry(0.16, 0.03, 0.03), grey(0.55, {metal: 0.9, rough: 0.3}), 0, py, 0.02, {cast: false}));
    g.add(part(new THREE.BoxGeometry(0.12, 0.012, 0.012), grey(0.08), 0, py - 0.013, 0.03, {cast: false}));
    // the label holder: a thin frame with a white card in it
    g.add(part(new THREE.BoxGeometry(cw + 0.02, ch + 0.015, 0.006), brass, 0, cy, 0.013, {cast: false}));
    g.add(part(new THREE.PlaneGeometry(cw, ch), card, 0, cy, 0.0175, {cast: false}));
    if(search) {

        // the drawer's box: bottom, sides and back in darker steel, open at the top
        const inner = grey(0.2, {metal: 0.4, rough: 0.6});
        const d = SEARCH.depth, iw = CW - 0.08, top = h / 2 - SEARCH.wall, bottom = -h / 2 + 0.03;
        g.add(part(new THREE.BoxGeometry(iw, 0.01, d), inner, 0, bottom, -d / 2 - 0.01, {cast: false}));
        for(const x of [-iw / 2, iw / 2])
            g.add(part(new THREE.BoxGeometry(0.01, top - bottom, d), inner, x, (top + bottom) / 2, -d / 2 - 0.01, {cast: false}));
        g.add(part(new THREE.BoxGeometry(iw, top - bottom, 0.01), inner, 0, (top + bottom) / 2, -d - 0.01, {cast: false}));
        // a row of empty hanging-file rails, so an open drawer is never just a hole
        g.add(part(new THREE.BoxGeometry(0.006, 0.006, d), brass, -iw / 2 + 0.012, top - 0.008, -d / 2 - 0.01, {cast: false}));
        g.add(part(new THREE.BoxGeometry(0.006, 0.006, d), brass, iw / 2 - 0.012, top - 0.008, -d / 2 - 0.01, {cast: false}));
        g.userData.inside = {x: iw / 2 - 0.015, y: top, z0: -0.03, depth: d};

    }
    g.userData.card = {w: cw, h: ch, y: cy, z: 0.018};
    g.position.set(0, y, CD / 2 + 0.01);
    g.userData.rest = g.position.z;
    return g;

}


// a fedora: crown and brim turned on a lathe, with a dark band
function fedora() {

    const g = new THREE.Group();
    const felt = grey(0.1, {rough: 0.9});
    const hat = new THREE.LatheGeometry([
        new THREE.Vector2(0, 0.13), new THREE.Vector2(0.03, 0.125), new THREE.Vector2(0.075, 0.13),
        new THREE.Vector2(0.09, 0.11), new THREE.Vector2(0.095, 0.03), new THREE.Vector2(0.1, 0.012),
        new THREE.Vector2(0.17, 0.008), new THREE.Vector2(0.19, 0.02), new THREE.Vector2(0.185, 0.026),
        new THREE.Vector2(0.15, 0.016), new THREE.Vector2(0.095, 0.02), new THREE.Vector2(0, 0.02),
    ], 32);
    hat.scale(1, 1, 0.86);
    g.add(part(hat, felt));
    g.add(part(new THREE.CylinderGeometry(0.097, 0.099, 0.028, 32, 1, true).scale(1, 1, 0.86), grey(0.03, {rough: 0.5}), 0, 0.045, 0));
    return g;

}


export function buildCabinet() {

    const g = new THREE.Group();
    const steel = grey(0.42, {metal: 0.55, rough: 0.45});
    const card = CARD;
    // the body, its top lip and a recessed plinth
    g.add(part(new THREE.BoxGeometry(CW, CH, CD), steel, 0, CH / 2 + 0.04, 0));
    g.add(part(new THREE.BoxGeometry(CW + 0.012, 0.015, CD + 0.012), steel, 0, CH + 0.047, 0));
    g.add(part(new THREE.BoxGeometry(CW - 0.04, 0.04, CD - 0.04), grey(0.1), 0, 0.02, 0));
    const h = CH / DRAWERS;
    g.userData.drawers = [];
    for(let i = 0; i < DRAWERS; i++) {

        const d = drawer(0.04 + CH - h / 2 - i * h, h, steel, card, i === 0);
        g.userData.drawers.push(d);
        g.add(d);

    }
    const hat = fedora();
    hat.position.set(-0.02, CH + 0.055, 0.05);
    hat.rotation.set(0, 0.6, 0.04);
    g.add(hat);
    return g;

}


const easeOut = (t) => 1 - (1 - t) ** 3;


// The top drawer's slide: open(true) pulls it out in 0.55 s, open(false) pushes it back, rattle()
// shakes it on its runner without opening (a search that failed). step(dt) moves it; true while
// it still moves. `amount` is how far out it is, from 0 to 1.
export function drawerMotion(cabinet) {

    const d = cabinet.userData.drawers[0];
    const m = {amount: 0, from: 0, to: 0, time: 0, duration: 0.55, shake: 0};
    return {
        get amount() {

            return m.amount;

        },
        get moving() {

            return m.time < m.duration || m.shake > 0;

        },
        open(on) {

            const to = on ? 1 : 0;
            if(to === m.to && m.time >= m.duration)
                return;
            Object.assign(m, {from: m.amount, to, time: 0, duration: 0.55 * Math.max(0.3, Math.abs(to - m.amount))});

        },
        rattle() {

            m.shake = 0.45;

        },
        finish() {

            m.time = m.duration;
            m.shake = 0;
            this.step(0);

        },
        step(dt) {

            const was = this.moving;
            m.time = Math.min(m.duration, m.time + dt);
            m.amount = m.from + (m.to - m.from) * easeOut(m.duration ? m.time / m.duration : 1);
            m.shake = Math.max(0, m.shake - dt);
            // a rattle: two short tugs that catch on the lock
            const tug = m.shake > 0 ? Math.abs(Math.sin(m.shake * 28)) * 0.012 * (m.shake / 0.45) : 0;
            d.position.z = d.userData.rest + m.amount * SEARCH.out + tug;
            return was;

        },
    };

}


// The search drawer's two flat areas, as corners in world space: the label card on its front, and
// the open top of the part pulled out (back left, back right, front right, front left).
export function drawerCorners(cabinet) {

    const d = cabinet.userData.drawers[0];
    const c = d.userData.card, i = d.userData.inside;
    const at = (x, y, z) => d.localToWorld(new THREE.Vector3(x, y, z));
    // only the part out of the cabinet shows: from its front back to the cabinet's face
    const back = Math.min(i.z0 - 0.01, -(d.position.z - d.userData.rest) - 0.01);
    return {
        card: [at(-c.w / 2, c.y + c.h / 2, c.z), at(c.w / 2, c.y + c.h / 2, c.z), at(c.w / 2, c.y - c.h / 2, c.z), at(-c.w / 2, c.y - c.h / 2, c.z)],
        inside: [at(-i.x, i.y, back), at(i.x, i.y, back), at(i.x, i.y, i.z0), at(-i.x, i.y, i.z0)],
    };

}
