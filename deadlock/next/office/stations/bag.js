// The evidence bag carried from the shelf to the desk with an item's record: clear plastic with
// the item's dark shape inside, a red seal and a printed tag. It lies flat beside the folder and
// travels with it (a child of the folder); what you read about it is HTML on the open cover.
//
// Its own space: x across, y up (its thickness), z its length.

import * as THREE from "../../../../lib/three.js";
import { grey, part } from "../parts.js";

export const CARRIED = { w: 0.15, d: 0.24, t: 0.02 };


export function buildBag() {

    const { w, d, t } = CARRIED;
    const g = new THREE.Group();
    const plastic = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.9, 0.9, 0.88), roughness: 0.2, metalness: 0.05, transparent: true, opacity: 0.38, depthWrite: false });
    g.add(part(new THREE.BoxGeometry(w, t, d), plastic, 0, t / 2, 0, { cast: false }));
    // the item's shape inside, and the red seal strip across the top
    g.add(part(new THREE.BoxGeometry(w * 0.62, t * 0.5, d * 0.46), grey(0.1, { rough: 0.6 }), 0, t * 0.4, d * 0.08, { cast: false }));
    g.add(part(new THREE.BoxGeometry(w * 1.02, t * 1.1, 0.014), new THREE.MeshStandardMaterial({ color: 0x8f1d1a, roughness: 0.8 }), 0, t / 2, -d / 2 + 0.01, { cast: false }));
    // the tag, printed with the item's name when the bag is picked
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 128;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const tag = part(new THREE.PlaneGeometry(w * 0.86, w * 0.43), grey(0.9, { map: tex, rough: 0.9 }), 0, t + 0.001, -d / 2 + 0.06, { cast: false });
    tag.rotation.x = -Math.PI / 2;
    g.add(tag);
    g.userData = { canvas, tex };
    g.visible = false;
    return g;

}


// prints the tag: "EVIDENCE", the type mark and the name
export function printBag(bag, { name, mark = "" }) {

    const { canvas, tex } = bag.userData;
    const c = canvas.getContext("2d");
    c.fillStyle = "rgb(236,234,226)";
    c.fillRect(0, 0, 256, 128);
    c.strokeStyle = "rgb(20,20,20)";
    c.lineWidth = 4;
    c.strokeRect(6, 6, 244, 116);
    c.fillStyle = "rgb(16,16,16)";
    c.font = "bold 22px 'Courier New', monospace";
    c.textBaseline = "top";
    c.fillText("EVIDENCE", 16, 14);
    c.textAlign = "right";
    c.fillText(mark, 240, 14);
    c.textAlign = "left";
    c.font = "bold 28px 'Courier New', monospace";
    c.fillText(String(name).toUpperCase(), 16, 58, 224);
    tex.needsUpdate = true;

}
