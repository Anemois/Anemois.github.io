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
    const brass = grey(0.55, {metal: 0.9, rough: 0.35});
    for(let i = 0; i < 3; i++) {

        const y = h - 0.13 - i * 0.23;
        g.add(part(new THREE.BoxGeometry(w - 0.05, 0.2, 0.012), dark, 0, y, (DD - 0.06) / 2 + 0.006, {cast: false}));
        g.add(part(new THREE.BoxGeometry(0.1, 0.018, 0.02), brass, 0, y + 0.03, (DD - 0.06) / 2 + 0.02, {cast: false}));

    }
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
    const inner = part(new THREE.CylinderGeometry(0.071, 0.071, 0.33, 24, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({color: 0xe8e8e8, side: THREE.BackSide}), 0, 0.37, 0.1, {cast: false});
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


// the chair behind the desk: a wooden banker's swivel chair, with a curved back rail on spindles,
// arms, a saddle seat and four splayed legs on casters
function chair() {

    const g = new THREE.Group();
    const wood = grey(0.2, {map: woodTexture(60, 23), rough: 0.45});
    const metal = grey(0.35, {metal: 0.8, rough: 0.35});
    const SEAT = 0.47;
    // the seat, dished a little: a rounded slab with a thinner rim
    g.add(slab(0.48, 0.46, 0.05, 0.12, wood).translateY(SEAT));
    // the back: a curved rail on seven spindles, wrapping round the sitter
    const R = 0.27, ARC = 2.3;
    // the rail: a bent board, a flattened ring segment that merges with the rest of the wood
    const rail = new THREE.TorusGeometry(R, 0.022, 6, 20, ARC).rotateZ(Math.PI / 2 - ARC / 2).rotateX(-Math.PI / 2).scale(1, 2.2, 1);
    g.add(part(rail, wood, 0, SEAT + 0.42, 0.02));
    for(let i = 0; i < 7; i++) {

        const a = Math.PI - ARC / 2 + 0.15 + i * (ARC - 0.3) / 6;
        g.add(part(new THREE.CylinderGeometry(0.011, 0.013, 0.34, 6), wood, Math.sin(a) * (R - 0.01), SEAT + 0.2, 0.02 + Math.cos(a) * (R - 0.01)));

    }
    // the arms: the rail's ends come forward as flat arm rests on a post each
    for(const s of [-1, 1]) {

        g.add(part(new THREE.BoxGeometry(0.05, 0.025, 0.3), wood, s * 0.245, SEAT + 0.23, 0.12));
        g.add(part(new THREE.CylinderGeometry(0.014, 0.016, 0.22, 6), wood, s * 0.245, SEAT + 0.11, 0.22));

    }
    // the swivel: a column, a spider of four legs splayed out, and a caster under each
    g.add(part(new THREE.CylinderGeometry(0.03, 0.04, 0.3, 10), metal, 0, SEAT - 0.17, 0));
    g.add(part(new THREE.CylinderGeometry(0.11, 0.11, 0.025, 16), metal, 0, SEAT - 0.02, 0));
    for(let i = 0; i < 4; i++) {

        const a = Math.PI / 4 + i * Math.PI / 2;
        const leg = part(new THREE.BoxGeometry(0.04, 0.035, 0.34), wood, Math.sin(a) * 0.15, 0.11, Math.cos(a) * 0.15);
        leg.rotation.set(-0.35, a, 0, "YXZ");
        g.add(leg);
        g.add(part(new THREE.SphereGeometry(0.03, 8, 6), metal, Math.sin(a) * 0.3, 0.03, Math.cos(a) * 0.3));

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
    // in the far corner, so it stays out of the view down onto the blotter
    l.position.set(0.58, TOP + 0.012, -0.26);
    l.rotation.y = 0.25;
    g.add(l);
    l.updateMatrix();
    g.userData.bulbLocal = new THREE.Vector3(0, 0.35, 0.1).applyMatrix4(l.matrix);
    // where the lamp's pool of light falls: the middle of the blotter
    g.userData.poolLocal = new THREE.Vector3(0.12, TOP, 0.1);

    // a closed case folder on the blotter, a stack of papers, the cup and an ashtray
    // the closed folder, with its tab sticking out of the far edge
    const folder = new THREE.Group();
    const manila = grey(0.6, {rough: 0.9});
    folder.add(part(new THREE.BoxGeometry(0.34, 0.012, 0.25), manila, 0, 0, 0, {cast: false}));
    folder.add(part(new THREE.BoxGeometry(0.1, 0.004, 0.03), manila, -0.08, -0.004, -0.14, {cast: false}));
    folder.position.set(0.1, TOP + 0.02, 0.1);
    folder.rotation.y = 0.18;
    g.add(folder);
    // a stack of papers: a pale block with the top sheet's typing on a plane over it
    const sheets = new THREE.Group();
    sheets.add(part(new THREE.BoxGeometry(0.22, 0.03, 0.29), grey(0.78), 0, 0, 0, {cast: false}));
    const top = part(new THREE.PlaneGeometry(0.22, 0.29), grey(0.9, {map: paperTexture(31), rough: 0.9}), 0, 0.0155, 0, {cast: false});
    top.rotation.x = -Math.PI / 2;
    sheets.add(top);
    sheets.position.set(-0.2, TOP + 0.03, 0.18);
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
