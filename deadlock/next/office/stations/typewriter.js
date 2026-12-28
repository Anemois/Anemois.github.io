// The typewriter: a small typing stand against the front wall, a portable typewriter on it with its
// type bars open in a fan under the platen, the carriage on top with a sheet rolled in, and a copy
// holder beside it where the older patches lean. The sheet in the machine holds the patch notes, as
// HTML lined up with it (typeroom.js). Feeding a patch in returns the carriage with a slam, rolls the
// sheet up and types along: the carriage steps left while a type bar strikes.
//
// The station's own space: x along the wall (right as you face it), y up, z toward the viewer.

import * as THREE from "../../../../lib/three.js";
import { grey, part, bake } from "../parts.js";
import { fit } from "../camera.js";

// the stand's top, the machine, the sheet over the platen and the copy holder
export const TOP = { w: 1.0, d: 0.56, y: 0.7 };
const BODY = { x: -0.14, z: 0.26, w: 0.42, d: 0.34, h: 0.1 };
const PLATEN = { y: TOP.y + 0.17, z: BODY.z - 0.08, r: 0.032, w: 0.46 };
// the sheet: from the platen up, leaning back by `lean` radians
export const SHEET = { w: 0.3, h: 0.4, lean: 0.24 };
// the copy holder: its board leans back on the stand to the machine's right
export const HOLDER = { x: 0.33, z: 0.24, w: 0.26, h: 0.34, lean: 0.42, y: TOP.y + 0.035 };
// how far the carriage travels while it types, and how long a patch takes to go in
const TRAVEL = 0.07;
export const FEED = 0.8;


// the stand: a top with a lip, splayed steel legs, a cross bar, and a wastepaper basket under it
function buildStand() {

    const g = new THREE.Group();
    const wood = grey(0.24, { rough: 0.55 });
    const steel = grey(0.32, { metal: 0.6, rough: 0.35 });
    const { w, d, y } = TOP;
    g.add(part(new THREE.BoxGeometry(w, 0.035, d), wood, 0, y - 0.018, d / 2));
    g.add(part(new THREE.BoxGeometry(w - 0.04, 0.06, 0.02), grey(0.16, { rough: 0.6 }), 0, y - 0.065, d - 0.02));
    for(const sx of [-1, 1])
        for(const sz of [0, 1]) {

            const leg = part(new THREE.CylinderGeometry(0.014, 0.012, y - 0.03, 8), steel, sx * (w / 2 - 0.08), (y - 0.03) / 2, 0.06 + sz * (d - 0.12));
            leg.rotation.z = sx * 0.05;
            g.add(leg);

        }
    g.add(part(new THREE.CylinderGeometry(0.01, 0.01, w - 0.16, 6), steel, 0, 0.18, d - 0.06).rotateZ(Math.PI / 2));
    // the basket, a few crumpled sheets in it
    const basket = part(new THREE.CylinderGeometry(0.13, 0.1, 0.3, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.7, metalness: 0.3, side: THREE.DoubleSide }), 0.24, 0.15, d / 2 + 0.05);
    g.add(basket);
    for(const [x, z, r] of [[0.2, 0.3, 0.045], [0.28, 0.33, 0.04], [0.24, 0.25, 0.038]])
        g.add(part(new THREE.SphereGeometry(r, 5, 4), grey(0.78, { rough: 0.95 }), x, 0.27, z));
    return g;

}


// the machine's body: a low case with the keyboard stepped up toward the back, four rows of round
// keys on stems, the space bar, and the fan of type bars in the open well under the platen.
// `striker`: the one bar that flies up to the platen while it types.
function buildBody() {

    const g = new THREE.Group();
    const enamel = grey(0.08, { rough: 0.3, metal: 0.2, emissive: 0.015 });
    const chrome = grey(0.72, { metal: 0.85, rough: 0.22 });
    const { w, d, h } = BODY;
    // the case: a front step under the keys and the back block that holds the basket of bars
    const side = new THREE.Shape();
    side.moveTo(0, 0);
    side.lineTo(d, 0);
    side.lineTo(d, 0.03);
    side.lineTo(d * 0.45, h);
    side.lineTo(0, h + 0.02);
    side.closePath();
    const shell = part(new THREE.ExtrudeGeometry(side, { depth: w, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }), enamel, 0, 0, 0);
    shell.geometry.rotateY(-Math.PI / 2);
    shell.geometry.translate(w / 2, 0, -d / 2);
    g.add(shell);
    // the open well where the bars rest: a dark half-moon cut into the back block
    g.add(part(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 24, 1, false, -Math.PI / 2, Math.PI), grey(0.03, { rough: 0.5 }), 0, h + 0.016, -d / 2 + 0.04, { cast: false }));
    // the fan of type bars, open, each a thin steel arm from the rim toward the middle
    const bar = grey(0.55, { metal: 0.8, rough: 0.3 });
    for(let i = 0; i < 25; i++) {

        const a = -Math.PI / 2 + (i / 24) * Math.PI;
        const arm = part(new THREE.BoxGeometry(0.004, 0.003, 0.11), bar, Math.sin(a) * 0.085, h + 0.026, -d / 2 + 0.04 + Math.cos(a) * 0.085, { cast: false });
        arm.rotation.y = a;
        g.add(arm);

    }
    // four rows of round keys on stems, each row a little higher and further back
    const cap = grey(0.06, { rough: 0.35 });
    const ring = chrome;
    for(let row = 0; row < 4; row++) {

        const kz = d / 2 - 0.035 - row * 0.03, ky = 0.045 + row * 0.016;
        for(let k = 0; k < 11 - (row === 3 ? 1 : 0); k++) {

            const kx = -0.17 + (row % 2) * 0.012 + k * 0.032;
            g.add(part(new THREE.CylinderGeometry(0.011, 0.011, 0.007, 12), cap, kx, ky, kz));
            g.add(part(new THREE.TorusGeometry(0.011, 0.0018, 4, 12), ring, kx, ky + 0.004, kz, { cast: false }).rotateX(Math.PI / 2));
            g.add(part(new THREE.CylinderGeometry(0.0018, 0.0018, ky - 0.02, 4), bar, kx, (ky + 0.02) / 2, kz - 0.004, { cast: false }));

        }

    }
    g.add(part(new THREE.BoxGeometry(0.22, 0.008, 0.014), chrome, 0, 0.03, d / 2 - 0.004));
    // the maker's name plate on the front step
    g.add(part(new THREE.BoxGeometry(0.1, 0.012, 0.003), chrome, 0, 0.016, d / 2 + 0.004, { cast: false }));
    // the striker: pivots at the well's front rim and swings up to the platen
    const striker = new THREE.Group();
    striker.position.set(0, h + 0.026, -d / 2 + 0.125);
    const arm = part(new THREE.BoxGeometry(0.005, 0.004, 0.1), chrome, 0, 0, -0.05, { cast: false });
    striker.add(arm);
    g.add(striker);
    g.userData.striker = striker;
    return g;

}


// the carriage: the platen with its knobs, the paper table behind it, the bail bar, the return lever
// and the sheet rolled in. It slides along x as it types.
function buildCarriage() {

    const g = new THREE.Group();
    const black = grey(0.05, { rough: 0.4, metal: 0.15 });
    const chrome = grey(0.72, { metal: 0.85, rough: 0.22 });
    const { r, w } = PLATEN;
    g.add(part(new THREE.CylinderGeometry(r, r, w, 18), black, 0, 0, 0).rotateZ(Math.PI / 2));
    for(const s of [-1, 1]) {

        g.add(part(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 14), black, s * (w / 2 + 0.02), 0, 0).rotateZ(Math.PI / 2));
        g.add(part(new THREE.BoxGeometry(0.012, 0.05, 0.1), chrome, s * (w / 2 - 0.01), -0.02, -0.02));

    }
    // the paper table leaning back behind the platen
    const table = part(new THREE.BoxGeometry(w - 0.04, 0.004, 0.14), chrome, 0, 0.03, -0.08, { cast: false });
    table.rotation.x = -0.9;
    g.add(table);
    // the bail bar across the front of the sheet, with its two rollers
    g.add(part(new THREE.CylinderGeometry(0.003, 0.003, w - 0.06, 6), chrome, 0, r + 0.012, r * 0.6, { cast: false }).rotateZ(Math.PI / 2));
    for(const s of [-1, 1])
        g.add(part(new THREE.CylinderGeometry(0.007, 0.007, 0.014, 10), black, s * 0.07, r + 0.012, r * 0.6, { cast: false }).rotateZ(Math.PI / 2));
    // the return lever, out on the left, bent toward the typist
    const lever = new THREE.Group();
    lever.position.set(-w / 2 - 0.02, 0.025, 0.01);
    lever.add(part(new THREE.CylinderGeometry(0.004, 0.004, 0.1, 6), chrome, -0.03, 0.01, 0.03, { cast: false }).rotateZ(1.1).rotateX(-0.6));
    lever.add(part(new THREE.SphereGeometry(0.008, 8, 6), chrome, -0.075, 0.03, 0.06, { cast: false }));
    g.add(lever);
    bake(g);
    // the sheet, rolled in over the platen; scale.y grows it out as it feeds (its foot stays at the platen)
    const sheet = new THREE.Group();
    sheet.position.set(0, r * 0.8, r * 0.4);
    sheet.rotation.x = -SHEET.lean;
    const paper = part(new THREE.PlaneGeometry(SHEET.w, SHEET.h), grey(0.9, { rough: 0.95, emissive: 0.05 }), 0, SHEET.h / 2, 0, { cast: false });
    sheet.add(paper);
    g.add(sheet);
    g.userData.sheet = sheet;
    return g;

}


// the copy holder: a board leaning back on a foot, a clip on top and the older patches on it
function buildHolder() {

    const g = new THREE.Group();
    const wood = grey(0.16, { rough: 0.55 });
    const { w, h, lean } = HOLDER;
    const board = new THREE.Group();
    board.rotation.x = -lean;
    board.add(part(new THREE.BoxGeometry(w + 0.03, h + 0.03, 0.012), wood, 0, h / 2, -0.008));
    // the slips, a few edges showing under the top one
    for(let i = 0; i < 4; i++)
        board.add(part(new THREE.PlaneGeometry(w - 0.01 * i, h - 0.02), grey(0.8 - i * 0.05, { rough: 0.95 }), 0.004 * i - 0.006, h / 2 - 0.01 - 0.004 * i, 0.001 + 0.0004 * (4 - i), { cast: false }));
    board.add(part(new THREE.BoxGeometry(0.09, 0.022, 0.016), grey(0.7, { metal: 0.85, rough: 0.25 }), 0, h + 0.004, 0.006));
    board.add(part(new THREE.BoxGeometry(w + 0.03, 0.02, 0.03), wood, 0, -0.005, 0.01));
    g.add(board);
    // the foot behind it
    const foot = part(new THREE.BoxGeometry(0.03, 0.012, h * 0.75), wood, 0, 0.12, -0.16);
    foot.rotation.x = 0.55;
    g.add(foot);
    return g;

}


// a small gooseneck lamp on the stand's left, and the light it throws onto the sheet
function buildLamp() {

    const g = new THREE.Group();
    const black = grey(0.07, { metal: 0.4, rough: 0.4 });
    g.add(part(new THREE.CylinderGeometry(0.05, 0.06, 0.02, 16), black, 0, 0.01, 0));
    g.add(part(new THREE.CylinderGeometry(0.006, 0.006, 0.32, 6), black, 0, 0.17, 0));
    g.add(part(new THREE.CylinderGeometry(0.006, 0.006, 0.18, 6), black, 0.05, 0.37, 0.04).rotateZ(-0.9).rotateX(0.3));
    const shade = part(new THREE.CylinderGeometry(0.012, 0.055, 0.09, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide }), 0.13, 0.42, 0.08);
    shade.rotation.z = 2.2;
    g.add(shade);
    g.add(part(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0.15, 0.4, 0.09, { cast: false }));
    return g;

}


export function buildTypewriter() {

    const g = new THREE.Group();
    const still = new THREE.Group();
    const body = buildBody();
    body.position.set(BODY.x, TOP.y, BODY.z);
    const carriage = buildCarriage();
    const home = new THREE.Vector3(BODY.x, PLATEN.y, PLATEN.z);
    carriage.position.copy(home);
    const holder = buildHolder();
    holder.position.set(HOLDER.x, HOLDER.y, HOLDER.z);
    const lamp = buildLamp();
    lamp.position.set(-0.46, TOP.y, 0.16);
    // its head turned back over the stand's corner, so it lights the sheet without hiding it
    lamp.rotation.y = 0.95;
    // a cup of pencils and a ribbon tin by the holder
    const cup = part(new THREE.CylinderGeometry(0.03, 0.026, 0.09, 12), grey(0.2, { metal: 0.3, rough: 0.5 }), 0.43, TOP.y + 0.045, 0.1);
    const tin = part(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 14), grey(0.5, { metal: 0.6, rough: 0.35 }), 0.42, TOP.y + 0.006, 0.44);
    still.add(buildStand(), body, holder, lamp, cup, tin);
    for(let i = 0; i < 4; i++)
        still.add(part(new THREE.CylinderGeometry(0.003, 0.003, 0.13, 5), grey(0.4 + i * 0.1), 0.43 + (i - 1.5) * 0.008, TOP.y + 0.12, 0.1 + (i % 2) * 0.006, { cast: false }).rotateZ((i - 1.5) * 0.12));
    g.add(still, carriage);
    bake(still, [body.userData.striker]);
    // the lamp's light down on the machine and the sheet, without shadows
    const light = new THREE.SpotLight(0xffffff, 5, 2.2, 0.9, 0.6, 1.2);
    light.position.set(-0.28, TOP.y + 0.42, 0.2);
    light.target.position.set(BODY.x, TOP.y + 0.3, PLATEN.z);
    g.add(light, light.target);

    // feeding: the carriage slams back to the right, the sheet rolls up out of the platen, then the
    // carriage steps left one letter at a time while the striker flies up to the platen
    const sheet = carriage.userData.sheet, striker = body.userData.striker;
    const feed = { left: 0 };
    const step = (dt) => {

        feed.left = Math.max(0, feed.left - dt);
        const t = 1 - feed.left / FEED;
        const going = feed.left > 0;
        // the first quarter returns the carriage and rolls the sheet in, the rest types
        const roll = going ? Math.min(1, t / 0.3) : 1;
        sheet.scale.y = Math.max(0.02, 1 - Math.pow(1 - roll, 2));
        const typed = going ? Math.max(0, (t - 0.3) / 0.7) : 0;
        const letters = 14;
        const hop = Math.floor(typed * letters) / letters;
        // the carriage rests where the last line ended (left); the return throws it right, typing steps it left
        const ret = Math.min(1, t / 0.12);
        carriage.position.x = home.x + TRAVEL * (!going ? -0.5 : t < 0.3 ? -0.5 + ret : 0.5 - hop);
        const strike = going && t >= 0.3 ? Math.sin(((typed * letters) % 1) * Math.PI) : 0;
        striker.rotation.x = strike * 1.25;
        return going;

    };
    g.userData.feed = () => (feed.left = FEED);
    g.userData.stop = () => (feed.left = 0, step(0));
    g.userData.step = step;
    g.userData.feeding = () => feed.left > 0;
    g.userData.carriage = carriage;
    step(0);
    return g;

}


// the sheet's corners above the platen, its part shown out of `share` (0 to 1) from its foot, and the
// top slip on the copy holder (top left, top right, bottom right, bottom left), in the room
export function typewriterCorners(group, share = 1) {

    const carriage = group.userData.carriage, sheet = carriage.userData.sheet;
    const h = SHEET.h * Math.max(0.05, Math.min(1, share));
    const s = (x, y) => sheet.localToWorld(new THREE.Vector3(x, y, 0.001));
    const hold = (x, y) => {

        const p = new THREE.Vector3(x, y, 0.003).applyAxisAngle(new THREE.Vector3(1, 0, 0), -HOLDER.lean);
        return group.localToWorld(p.add(new THREE.Vector3(HOLDER.x, HOLDER.y, HOLDER.z)));

    };
    const hw = HOLDER.w / 2 - 0.005;
    return {
        sheet: [s(-SHEET.w / 2, h), s(SHEET.w / 2, h), s(SHEET.w / 2, 0), s(-SHEET.w / 2, 0)],
        pile: [hold(-hw, HOLDER.h - 0.03), hold(hw, HOLDER.h - 0.03), hold(hw, 0.005), hold(-hw, 0.005)],
    };

}


// where the camera stands: in front of the stand, a little above the sheet's foot; a wide screen
// sees the machine, the sheet and the copy holder, a tall one the sheet alone, filling it
export function typewriterView(group) {

    const wide = group.localToWorld(new THREE.Vector3(0.06, TOP.y + 0.32, 0.18));
    const tall = group.localToWorld(new THREE.Vector3(BODY.x - TRAVEL / 2, PLATEN.y + 0.2, PLATEN.z));
    const dir = new THREE.Vector3(0, -0.32, -1).applyQuaternion(group.quaternion).normalize();
    const dirTall = new THREE.Vector3(0, -0.22, -1).applyQuaternion(group.quaternion).normalize();
    return (aspect) => aspect < 1 ? fit(tall, dirTall, SHEET.w + 0.05, SHEET.h + 0.08, 40, aspect) : fit(wide, dir, 1.25, 0.8, 40, aspect);

}
