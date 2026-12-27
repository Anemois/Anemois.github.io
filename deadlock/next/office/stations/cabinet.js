// The filing cabinet: a steel four-drawer cabinet with label holders and pulls, and a fedora left
// on top. Goal 5 makes its drawers open to the names you search for.

import * as THREE from "../../../../lib/three.js";
import { grey, part } from "../parts.js";

const CW = 0.5, CD = 0.66, CH = 1.34, DRAWERS = 4;
const CARD = new THREE.MeshStandardMaterial({color: 0xd6d4ce, roughness: 0.9});


// one drawer front: a raised panel, a pull and a card holder; kept as a group so goal 5 can slide it
function drawer(y, h, steel, card) {

    const g = new THREE.Group();
    g.add(part(new THREE.BoxGeometry(CW - 0.04, h - 0.02, 0.02), steel, 0, 0, 0, {cast: false}));
    // the recessed pull under the label
    g.add(part(new THREE.BoxGeometry(0.16, 0.03, 0.03), grey(0.55, {metal: 0.9, rough: 0.3}), 0, -0.06, 0.02, {cast: false}));
    g.add(part(new THREE.BoxGeometry(0.12, 0.012, 0.012), grey(0.08), 0, -0.073, 0.03, {cast: false}));
    // the label holder: a thin frame with a white card in it
    g.add(part(new THREE.BoxGeometry(0.13, 0.055, 0.006), grey(0.5, {metal: 0.85, rough: 0.3}), 0, 0.05, 0.013, {cast: false}));
    g.add(part(new THREE.PlaneGeometry(0.11, 0.04), card, 0, 0.05, 0.0175, {cast: false}));
    g.position.set(0, y, CD / 2 + 0.01);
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

        const d = drawer(0.04 + CH - h / 2 - i * h, h, steel, card);
        g.userData.drawers.push(d);
        g.add(d);

    }
    const hat = fedora();
    hat.position.set(-0.02, CH + 0.055, 0.05);
    hat.rotation.set(0, 0.6, 0.04);
    g.add(hat);
    return g;

}
