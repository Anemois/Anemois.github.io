// The people in the line-up, blacked out: one coat for all, a few heads told apart by silhouette,
// and the shadow each throws on the wall. Their pictures and placards are HTML (heroline.js).

import * as THREE from "../../../../lib/three.js";
import { grey, part, bake } from "../parts.js";
import { canvas } from "../textures.js";


// a figure from the head down, all in black, hanging from the top of the head at y = 0
export function buildBody() {

    const g = new THREE.Group();
    const coat = grey(0.022, {rough: 0.7}), skin = grey(0.02, {rough: 0.8});
    // the coat: a round-shouldered bell, flattened front to back
    const line = [[0.001, -0.225], [0.05, -0.23], [0.1, -0.255], [0.142, -0.285], [0.16, -0.33], [0.158, -0.45], [0.142, -0.62], [0.15, -0.8], [0.168, -1.0]];
    const bell = part(new THREE.LatheGeometry(line.map(([x, y]) => new THREE.Vector2(x, y)), 20), coat);
    bell.scale.z = 0.62;
    g.add(bell);
    g.add(part(new THREE.CylinderGeometry(0.04, 0.05, 0.08, 10), skin, 0, -0.21, 0));
    // trouser legs, down behind the partition
    for(const s of [-1, 1])
        g.add(part(new THREE.CylinderGeometry(0.062, 0.05, 0.75, 10), skin, s * 0.072, -1.3, 0));
    // arms bent up to hold the placard
    for(const s of [-1, 1]) {

        const upper = part(new THREE.CylinderGeometry(0.042, 0.036, 0.29, 8), coat, s * 0.15, -0.44, 0.02);
        upper.rotation.z = s * 0.1;
        g.add(upper);
        const fore = part(new THREE.CylinderGeometry(0.034, 0.028, 0.2, 8), coat, s * 0.145, -0.575, 0.09);
        fore.rotation.x = Math.PI / 2;
        g.add(fore);

    }
    // a lighter collar, so the coat reads as a coat
    for(const s of [-1, 1]) {

        const flap = part(new THREE.BoxGeometry(0.03, 0.17, 0.008), grey(0.06), s * 0.03, -0.32, 0.098);
        flap.rotation.z = s * 0.3;
        g.add(flap);

    }
    return bake(g);

}


// heads, by silhouette: a hat, bare, spiked hair, horns, long hair
export function buildHead(kind) {

    const g = new THREE.Group();
    const black = grey(0.02, {rough: 0.7});
    const head = part(new THREE.SphereGeometry(0.072, 16, 12), black, 0, -0.098, 0);
    head.scale.set(0.92, 1.3, 1);
    g.add(head);
    if(kind === 0) {

        g.add(part(new THREE.CylinderGeometry(0.13, 0.13, 0.01, 20), black, 0, -0.052, 0));
        g.add(part(new THREE.CylinderGeometry(0.066, 0.078, 0.085, 16), black, 0, -0.012, 0));

    }
    else if(kind === 2)
        for(let i = -2; i <= 2; i++) {

            const spike = part(new THREE.CylinderGeometry(0.001, 0.024, 0.08, 6), black, i * 0.026, -0.01 - Math.abs(i) * 0.012, 0);
            spike.rotation.z = -i * 0.3;
            g.add(spike);

        }
    else if(kind === 3)
        for(const s of [-1, 1]) {

            const horn = part(new THREE.CylinderGeometry(0.001, 0.018, 0.1, 6), black, s * 0.062, -0.01, 0);
            horn.rotation.z = -s * 0.45;
            g.add(horn);

        }
    else if(kind === 4) {

        const hair = part(new THREE.SphereGeometry(0.09, 14, 10), black, 0, -0.13, -0.02);
        hair.scale.set(1, 1.55, 0.8);
        g.add(hair);

    }
    return bake(g);

}


// the shadow a figure throws on the board: head and shoulders, hard at the edge
export function shadowTexture() {

    return canvas(128, 256, (g, w, h) => {

        g.clearRect(0, 0, w, h);
        g.fillStyle = "black";
        g.filter = "blur(2px)";
        g.beginPath();
        g.ellipse(64, 34, 22, 29, 0, 0, Math.PI * 2);
        g.fill();
        g.beginPath();
        g.moveTo(8, h);
        g.lineTo(12, 104);
        g.quadraticCurveTo(18, 74, 64, 68);
        g.quadraticCurveTo(110, 74, 116, 104);
        g.lineTo(120, h);
        g.fill();

    });

}
