// The desk: a heavy wooden desk with drawer pedestals, a banker's lamp, a closed folder, papers, a
// cup and an ashtray, and the detective's chair on the far side. Later goals lay documents open on its top.

import * as THREE from "../../../../lib/three.js";
import { grey, part } from "../parts.js";
import { woodTexture, paperTexture } from "../textures.js";

const DW = 1.7, DD = 0.85, TOP = 0.76;


// a rounded rectangle, extruded and bevelled, for table tops and the shade's base
function slab(w, d, h, r, mat) {

    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -d / 2);
    s.lineTo(w / 2 - r, -d / 2);
    s.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
    s.lineTo(w / 2, d / 2 - r);
    s.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2);
    s.lineTo(-w / 2 + r, d / 2);
    s.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r);
    s.lineTo(-w / 2, -d / 2 + r);
    s.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
    const geo = new THREE.ExtrudeGeometry(s, {depth: h, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 4});
    geo.rotateX(-Math.PI / 2);
    return part(geo, mat);

}


// a pedestal of three drawers with brass pulls
function pedestal(x, wood, dark) {

    const g = new THREE.Group();
    const w = 0.44, h = TOP - 0.05;
    g.add(part(new THREE.BoxGeometry(w, h, DD - 0.06), wood, 0, h / 2, 0));
    const pulls = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.018, 0.02), grey(0.55, {metal: 0.9, rough: 0.35}), 3);
    const m = new THREE.Matrix4();
    for(let i = 0; i < 3; i++) {

        const y = h - 0.13 - i * 0.23;
        g.add(part(new THREE.BoxGeometry(w - 0.05, 0.2, 0.012), dark, 0, y, (DD - 0.06) / 2 + 0.006, {cast: false}));
        m.makeTranslation(0, y + 0.03, (DD - 0.06) / 2 + 0.02);
        pulls.setMatrixAt(i, m);

    }
    g.add(pulls);
    g.position.x = x;
    return g;

}


// the banker's lamp: round base, stem, and a long half-cylinder shade over the bulb
function lamp() {

    const g = new THREE.Group();
    const metal = grey(0.5, {metal: 0.85, rough: 0.3});
    const base = new THREE.LatheGeometry([
        new THREE.Vector2(0, 0), new THREE.Vector2(0.085, 0), new THREE.Vector2(0.09, 0.012),
        new THREE.Vector2(0.06, 0.03), new THREE.Vector2(0.02, 0.05), new THREE.Vector2(0, 0.05),
    ], 24);
    g.add(part(base, metal));
    g.add(part(new THREE.CylinderGeometry(0.009, 0.009, 0.3, 10), metal, 0, 0.2, 0));
    g.add(part(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 8).rotateX(Math.PI / 2), metal, 0, 0.34, 0.05));
    // the shade: dark glass outside, bright inside where the bulb lights it
    const shadeGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.34, 24, 1, true, 0, Math.PI).rotateZ(Math.PI / 2);
    const shade = part(shadeGeo, grey(0.08, {rough: 0.25, metal: 0.2}), 0, 0.37, 0.1);
    g.add(shade);
    const inner = part(shadeGeo.clone(), new THREE.MeshBasicMaterial({color: 0xe8e8e8, side: THREE.BackSide}), 0, 0.37, 0.1, {cast: false});
    g.add(inner);
    for(const s of [-1, 1])
        g.add(part(new THREE.CylinderGeometry(0.077, 0.077, 0.008, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), metal, s * 0.17, 0.37, 0.1));
    // the bulb itself, a bright tube under the shade
    g.add(part(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 10).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({color: 0xffffff}), 0, 0.35, 0.1, {cast: false, take: false}));
    return g;

}


// a cup of coffee on its saucer
function cup() {

    const g = new THREE.Group();
    const china = grey(0.82, {rough: 0.25});
    g.add(part(new THREE.CylinderGeometry(0.07, 0.06, 0.012, 24), china, 0, 0.006, 0));
    g.add(part(new THREE.LatheGeometry([
        new THREE.Vector2(0, 0.012), new THREE.Vector2(0.03, 0.012), new THREE.Vector2(0.042, 0.03),
        new THREE.Vector2(0.046, 0.085), new THREE.Vector2(0.042, 0.085), new THREE.Vector2(0.038, 0.035), new THREE.Vector2(0, 0.03),
    ], 24), china));
    g.add(part(new THREE.CylinderGeometry(0.039, 0.039, 0.002, 20), grey(0.05, {rough: 0.1}), 0, 0.072, 0, {cast: false}));
    g.add(part(new THREE.TorusGeometry(0.018, 0.005, 6, 12, Math.PI * 1.3), china, 0.05, 0.055, 0));
    return g;

}


// the chair behind the desk: a swivel chair with a tall rounded back
function chair() {

    const g = new THREE.Group();
    const leather = grey(0.12, {rough: 0.55});
    const metal = grey(0.35, {metal: 0.8, rough: 0.35});
    g.add(slab(0.5, 0.48, 0.07, 0.08, leather).translateY(0.46));
    const back = slab(0.5, 0.06, 0.62, 0.025, leather);
    back.rotation.x = -0.12;
    back.position.set(0, 0.52, -0.24);
    g.add(back);
    g.add(part(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 10), metal, 0, 0.27, 0));
    for(let i = 0; i < 5; i++) {

        const leg = part(new THREE.BoxGeometry(0.03, 0.025, 0.3), metal, 0, 0.06, 0);
        leg.rotation.y = i * Math.PI * 2 / 5;
        leg.translateZ(0.15);
        g.add(leg);

    }
    return g;

}


export function buildDesk() {

    const g = new THREE.Group();
    const wood = grey(0.38, {map: woodTexture(85, 17), rough: 0.5});
    const dark = grey(0.3, {map: woodTexture(70, 19), rough: 0.55});
    g.add(slab(DW, DD, 0.045, 0.03, wood).translateY(TOP - 0.045));
    // a leather blotter inset in the top
    g.add(part(new THREE.BoxGeometry(0.7, 0.004, 0.45), grey(0.1, {rough: 0.6}), 0.12, TOP + 0.011, 0.08, {cast: false}));
    g.add(pedestal(-DW / 2 + 0.25, dark, wood));
    g.add(pedestal(DW / 2 - 0.25, dark, wood));
    // the modesty panel between the pedestals, set back a little
    g.add(part(new THREE.BoxGeometry(DW - 0.9, TOP - 0.25, 0.03), dark, 0, TOP - 0.18 - (TOP - 0.25) / 2 + 0.1, -0.1));

    const l = lamp();
    l.position.set(0.38, TOP + 0.012, -0.22);
    g.add(l);
    g.userData.bulbLocal = new THREE.Vector3(0.38, TOP + 0.35, -0.12);

    // a closed case folder on the blotter, a stack of papers, the cup and an ashtray
    const folder = part(new THREE.BoxGeometry(0.34, 0.012, 0.25), grey(0.6, {rough: 0.9}), 0.1, TOP + 0.02, 0.1, {cast: false});
    folder.rotation.y = 0.18;
    g.add(folder);
    const tab = part(new THREE.BoxGeometry(0.1, 0.012, 0.03), grey(0.6, {rough: 0.9}), 0.0, TOP + 0.02, -0.04, {cast: false});
    tab.rotation.y = 0.18;
    g.add(tab);
    const sheets = part(new THREE.BoxGeometry(0.22, 0.03, 0.29), [grey(0.78), grey(0.78), new THREE.MeshStandardMaterial({map: paperTexture(31), roughness: 0.9}), grey(0.78), grey(0.78), grey(0.78)], -0.2, TOP + 0.03, 0.18, {cast: false});
    sheets.rotation.y = -0.25;
    g.add(sheets);
    const c = cup();
    c.position.set(-0.62, TOP + 0.012, 0.2);
    g.add(c);
    const tray = part(new THREE.CylinderGeometry(0.06, 0.055, 0.02, 20), grey(0.25, {metal: 0.6, rough: 0.3}), -0.6, TOP + 0.02, -0.18, {cast: false});
    g.add(tray);
    const cig = part(new THREE.CylinderGeometry(0.004, 0.004, 0.07, 6).rotateZ(Math.PI / 2), grey(0.85), -0.57, TOP + 0.035, -0.18, {cast: false});
    cig.rotation.y = 0.4;
    g.add(cig);

    const ch = chair();
    ch.position.set(0.1, 0, 0.72);
    ch.rotation.y = Math.PI - 0.3;
    g.add(ch);
    return g;

}
