// The board on the back wall: a cork board in a dark frame with pinned papers and red string.
// For now the papers are decoration; goal 3 turns them into the leads that open each part.

import * as THREE from "../../../../lib/three.js";
import { grey, part } from "../parts.js";
import { corkTexture, woodTexture, paperTexture, silhouetteTexture, mapTexture } from "../textures.js";

const BW = 2.7, BH = 1.6;
const RED = 0x9e1b1b;
// shared so bake() merges every pin head and every string into one mesh each
const PIN_RED = new THREE.MeshStandardMaterial({color: RED, roughness: 0.4});
const STRING = new THREE.MeshStandardMaterial({color: RED, roughness: 0.6, emissive: 0x2a0303});


// a pin's round head; red heads mark where string is tied
function pin(red) {

    const g = new THREE.Group();
    const head = part(new THREE.SphereGeometry(0.016, 12, 8), red ? PIN_RED : grey(0.15, {rough: 0.3, metal: 0.4}), 0, 0, 0.022);
    head.castShadow = false;
    g.add(head);
    return g;

}


// a paper pinned at its top, tilted a little and curling off the cork
function paper(tex, w, h, x, y, tilt, red = false) {

    const g = new THREE.Group();
    // a slightly bent plane, so the paper catches the light unevenly
    const geo = new THREE.PlaneGeometry(w, h, 1, 6);
    const pos = geo.attributes.position;
    for(let i = 0; i < pos.count; i++) {

        const t = (h / 2 - pos.getY(i)) / h;
        pos.setZ(i, 0.004 + t * t * 0.025);

    }
    geo.computeVertexNormals();
    // the sheets lie close on the cork, so they cast no shadow of their own (8 fewer draw calls)
    const sheet = part(geo, new THREE.MeshStandardMaterial({map: tex, roughness: 0.9}), 0, 0, 0.012, {cast: false});
    g.add(sheet);
    const p = pin(red);
    p.position.set(0, h / 2 - 0.035, 0.012);
    g.add(p);
    g.position.set(x, y, 0.03);
    g.rotation.z = tilt;
    g.userData.pin = new THREE.Vector3(x, y, 0).add(new THREE.Vector3(0, h / 2 - 0.035, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), tilt)).setZ(0.066);
    return g;

}


// red string between two pins, sagging a little under its own weight
function string(a, b) {

    const mid = a.clone().lerp(b, 0.5);
    mid.y -= a.distanceTo(b) * 0.06;
    mid.z += 0.01;
    const curve = new THREE.CatmullRomCurve3([a, mid, b]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.0035, 5), STRING);
    tube.castShadow = true;
    return tube;

}


export function buildBoard() {

    const g = new THREE.Group();
    // cork, set into a deep frame
    g.add(part(new THREE.BoxGeometry(BW, BH, 0.03), grey(0.62, {map: corkTexture(), rough: 1}), 0, 0, 0.015));
    const wood = grey(0.28, {map: woodTexture(80, 13), rough: 0.55});
    const t = 0.07, d = 0.07;
    g.add(part(new THREE.BoxGeometry(BW + 2 * t, t, d), wood, 0, BH / 2 + t / 2, d / 2));
    g.add(part(new THREE.BoxGeometry(BW + 2 * t, t, d), wood, 0, -BH / 2 - t / 2, d / 2));
    g.add(part(new THREE.BoxGeometry(t, BH, d), wood, -BW / 2 - t / 2, 0, d / 2));
    g.add(part(new THREE.BoxGeometry(t, BH, d), wood, BW / 2 + t / 2, 0, d / 2));
    // a chalk ledge under the board
    g.add(part(new THREE.BoxGeometry(BW * 0.8, 0.025, 0.09), wood, 0, -BH / 2 - t - 0.012, 0.06));

    // the picture light's brass hood on two arms above the frame
    const brass = grey(0.45, {metal: 0.9, rough: 0.3});
    const hood = part(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 16, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-0.6), brass, 0, BH / 2 + 0.3, 0.42, {cast: false});
    g.add(hood);
    g.add(part(new THREE.CylinderGeometry(0.03, 0.03, 0.86, 12).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({color: 0xf2f2f2}), 0, BH / 2 + 0.28, 0.42, {cast: false, take: false}));
    for(const s of [-0.3, 0.3]) {

        const arm = part(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 8).rotateX(Math.PI / 2 - 0.5), brass, s, BH / 2 + 0.18, 0.21, {cast: false});
        g.add(arm);

    }

    // the papers: a suspect's photo in the middle, the rest around it
    const items = [
        paper(silhouetteTexture(), 0.34, 0.42, -0.05, 0.12, 0.03, true),
        paper(paperTexture(2, {photo: true}), 0.3, 0.39, -0.82, 0.38, -0.06, true),
        paper(mapTexture(), 0.46, 0.37, 0.78, 0.36, 0.05, true),
        paper(paperTexture(4), 0.28, 0.36, -0.98, -0.36, 0.04),
        paper(paperTexture(5, {photo: true, lines: 6}), 0.27, 0.35, -0.42, -0.42, -0.05, true),
        paper(paperTexture(6), 0.3, 0.38, 0.4, -0.38, 0.07, true),
        paper(paperTexture(8, {lines: 9}), 0.24, 0.3, 1.08, -0.3, -0.04),
        paper(paperTexture(9, {title: false, lines: 7}), 0.2, 0.16, 0.5, 0.62, -0.09),
    ];
    for(const p of items)
        g.add(p);
    // string from the suspect out to the clues around it
    const centre = items[0].userData.pin;
    for(const i of [1, 2, 4, 5])
        g.add(string(centre, items[i].userData.pin));
    g.add(string(items[1].userData.pin, items[4].userData.pin));
    return g;

}
