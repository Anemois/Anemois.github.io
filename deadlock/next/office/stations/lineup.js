// The line-up on the right wall: a pale board painted with height lines under one hard light, the
// heroes standing in front of it behind a low black partition, and a clipboard hung on the
// partition. The height lines are win rates: how tall someone stands is how often they win.
// The wall has room for about a dozen, so the line itself moves along it (heroline.js scrolls it).
// Faces and placards are HTML over the figures; here everyone is blacked out. linemotion.js moves them.
//
// The station's own space: x along the wall (right on the screen), y up, z toward the viewer.

import * as THREE from "../../../../lib/three.js";
import { grey, part, bake } from "../parts.js";
import { canvas, plasterTexture } from "../textures.js";
import { fit } from "../camera.js";

// how far from the wall the board's face, the figures and the partition stand
export const WALL_Z = 0.05, LINE_Z = 0.36, LEDGE_Z = 0.72;
// the board: half its width, its bottom and its top; the partition's height
export const HALF = 2.4, LEDGE_H = 0.62;
const LOW = 0.45, TOP = 2.62;
export const EYE = 1.42, FOV = 38;
// a height line stands behind the figures, so it is painted a little further from eye height than
// it reads; about the same for every screen
export const BEHIND = 1.085;
// a hero's width in the line, the gap between tiers, half the wall in view, and the room before the
// first hero for the win-rate scale (metres)
export const LINEUP = { slot: 0.36, gap: 0.2, half: HALF - 0.06, lead: 0.3 };


// how high the top of the head is for a win rate: 50% stands at 1.68 m, a point is 5.5 cm
export function standing(rate) {

    return 1.68 + (Math.max(0.42, Math.min(0.585, rate)) - 0.5) * 5.5;

}


export const painted = (y) => EYE + (y - EYE) * BEHIND;


// the board with its height lines: thin ones every point of win rate, thick ones every two, and a
// double black one at 50%
function boardTexture() {

    const pxm = 400;
    return canvas(Math.round(2 * HALF * pxm), Math.round((TOP - LOW) * pxm), (g, w, h) => {

        const y = (m) => (TOP - m) * pxm;
        g.fillStyle = "rgb(196,196,196)";
        g.fillRect(0, 0, w, h);
        // the lower part is painted darker, as station walls are
        g.fillStyle = "rgb(120,120,120)";
        g.fillRect(0, y(painted(standing(0.43))), w, h);
        for(let p = 43; p <= 57; p++) {

            const at = y(painted(standing(p / 100)));
            const even = p === 50, main = p % 2 === 0;
            g.fillStyle = even ? "rgb(10,10,10)" : main ? "rgba(20,20,20,0.8)" : "rgba(30,30,30,0.32)";
            const t = even ? 11 : main ? 5 : 2;
            g.fillRect(0, at - t / 2, w, t);

        }
        // panels the board is made of, with their screws
        for(let i = 1; i < 4; i++) {

            g.fillStyle = "rgba(0,0,0,0.35)";
            g.fillRect(i * w / 4, 0, 2, h);

        }

    });

}


// the clipboard with the full list: `paper` is its sheet, in its own space
export const CLIP = { w: 0.4, h: 0.32, paper: { x: 0.185, top: 0.13, bottom: -0.152 } };
function buildClipboard() {

    const g = new THREE.Group();
    g.add(part(new THREE.BoxGeometry(CLIP.w, CLIP.h, 0.008), grey(0.16, {rough: 0.6}), 0, 0, -0.005, {cast: false}));
    const {x, top, bottom} = CLIP.paper;
    g.add(part(new THREE.PlaneGeometry(2 * x, top - bottom), new THREE.MeshBasicMaterial({color: 0x9c9a94}), 0, (top + bottom) / 2, 0.001, {cast: false}));
    g.add(part(new THREE.BoxGeometry(0.12, 0.028, 0.02), grey(0.6, {metal: 0.9, rough: 0.3}), 0, 0.147, 0.006, {cast: false}));
    return bake(g);

}


export function buildLineup() {

    const g = new THREE.Group();
    const still = new THREE.Group();
    const board = part(new THREE.PlaneGeometry(2 * HALF, TOP - LOW), grey(0.85, {map: boardTexture(), rough: 0.95}), 0, (TOP + LOW) / 2, WALL_Z, {cast: false});
    still.add(board);
    const wood = grey(0.05, {rough: 0.5});
    // the partition, and a post at each end where the line comes in and goes out
    still.add(part(new THREE.BoxGeometry(2 * HALF + 0.6, LEDGE_H, 0.05), grey(0.02, {map: plasterTexture(), rough: 0.7}), 0, LEDGE_H / 2, LEDGE_Z, {cast: false}));
    still.add(part(new THREE.BoxGeometry(2 * HALF + 0.6, 0.035, 0.12), grey(0.09, {rough: 0.4}), 0, LEDGE_H, LEDGE_Z, {cast: false}));
    for(const s of [-1, 1])
        still.add(part(new THREE.BoxGeometry(0.28, 3.2, 0.7), wood, s * (HALF + 0.14), 1.6, 0.4, {cast: false}));
    still.add(part(new THREE.BoxGeometry(2 * HALF, 0.06, 0.05), wood, 0, TOP + 0.03, 0.03, {cast: false}));
    // the lamp the light comes from: a black shade across the top of the wall
    still.add(part(new THREE.BoxGeometry(1.7, 0.06, 0.22), wood, 0, 3.02, 1.3, {cast: false}));
    still.add(part(new THREE.PlaneGeometry(1.6, 0.14).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({color: 0xf2f2f2, side: THREE.DoubleSide}), 0, 2.985, 1.3, {cast: false}));
    g.add(bake(still));

    // one hard light with an edge you can see; off until someone comes to look
    const lamp = new THREE.SpotLight(0xffffff, 0, 0, 0.8, 0.14, 1.2);
    lamp.position.set(0, 2.7, 2.5);
    lamp.target.position.set(0, 1.52, 0);
    g.add(lamp, lamp.target);

    const clip = buildClipboard();
    g.add(clip);
    // tier marks: a black strip down the board where a new tier begins
    const marks = Array.from({length: 6}, () => {

        const m = part(new THREE.BoxGeometry(0.02, TOP - LOW, 0.006), grey(0.02), 0, (TOP + LOW) / 2, WALL_Z + 0.004, {cast: false});
        m.visible = false;
        g.add(m);
        return m;

    });
    g.userData = {lamp, clip, marks};
    return g;

}


// how much of the wall a screen shows, in metres
const VIEW = { w: 1.6, h: 2.6 };
export const wallWidth = (aspect) => Math.max(VIEW.w, VIEW.h * aspect);


// where the camera stands: square to the wall, so the HTML over the figures lines up along the
// whole line. About eleven heroes on a wide screen, four on a phone.
export function lineupView(group) {

    const look = group.localToWorld(new THREE.Vector3(0, EYE, LINE_Z));
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(group.quaternion);
    return (aspect) => fit(look, dir, VIEW.w, VIEW.h, FOV, aspect);

}
