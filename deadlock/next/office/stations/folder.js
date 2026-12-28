// The case folder that carries a player's file from the cabinet to the desk. It opens like a book:
// the spine on the left, the front cover swinging over to lie flat beside the back cover, where a
// typed sheet is clipped in. Its motion: lifted out of the drawer, or taken from the hands of a hero
// in the line-up, carried in front of you while you cross the room, laid on the blotter and opened;
// and the same backwards to put it away.

import * as THREE from "../../../../lib/three.js";
import { grey, part } from "../parts.js";
import { paperTexture } from "../textures.js";

// one page of the folder: w across from the spine, d from the far edge to the near one
export const FOLDER = {w: 0.24, d: 0.31};
const TRAVEL = 1.1, OPEN = 0.45;

const smooth = (t) => {

    const x = Math.max(0, Math.min(1, t));
    return x * x * (3 - 2 * x);

};


// The folder, lying flat with its spine along local z at x = 0 and the pages toward +x.
export function buildFolder() {

    const {w, d} = FOLDER;
    const g = new THREE.Group();
    // light enough to stand out against the dark wall it is carried past
    const card = grey(0.42, {rough: 0.85, emissive: 0.1});
    const inside = grey(0.3, {rough: 0.95});
    g.add(part(new THREE.BoxGeometry(w, 0.003, d), card, w / 2, 0.0015, 0, {cast: false}));
    // the tab sticks out of the edge across from the spine, so it is on top in the drawer
    g.add(part(new THREE.BoxGeometry(0.022, 0.003, 0.09), card, w + 0.011, 0.0015, -d / 2 + 0.07, {cast: false}));
    // the typed sheet clipped to the back cover, and the clip
    const sheet = part(new THREE.PlaneGeometry(w - 0.025, d - 0.025), grey(0.86, {map: paperTexture(47), rough: 0.95}), w / 2, 0.0034, 0, {cast: false});
    sheet.rotation.x = -Math.PI / 2;
    g.add(sheet);
    g.add(part(new THREE.BoxGeometry(0.05, 0.004, 0.012), grey(0.55, {metal: 0.8, rough: 0.35}), w / 2, 0.005, -d / 2 + 0.012, {cast: false}));

    // the front cover hinges on the spine; closed it lies over the sheet, open it lies to the left
    const hinge = new THREE.Group();
    hinge.position.y = 0.0065;
    hinge.add(part(new THREE.BoxGeometry(w, 0.003, d), card, w / 2, 0, 0, {cast: false}));
    // on the outside of the cover: a typed label and a red "case" stamp, so the carried folder reads as a file
    hinge.add(part(new THREE.BoxGeometry(0.15, 0.0008, 0.06), grey(0.85, {map: paperTexture(31), rough: 0.95, emissive: 0.08}), w / 2, 0.0019, -0.07, {cast: false}));
    hinge.add(part(new THREE.BoxGeometry(0.07, 0.0008, 0.025), new THREE.MeshStandardMaterial({color: 0x8f1d1a, roughness: 0.9}), w / 2 + 0.03, 0.0019, 0.07, {cast: false}));
    // on the inside of the cover: a blacked-out photo under a paper corner, the suspect's picture
    hinge.add(part(new THREE.BoxGeometry(0.1, 0.0008, 0.12), grey(0.04, {rough: 0.6}), w / 2, -0.002, -0.05, {cast: false}));
    hinge.add(part(new THREE.BoxGeometry(0.15, 0.0008, 0.05), inside, w / 2, -0.002, 0.08, {cast: false}));
    g.add(hinge);
    g.userData.hinge = hinge;
    g.userData.sheet = sheet;
    return g;

}


// standing in the drawer at `p`: spine down, the cover toward the drawer's front
export function standing(p, cabinetQuat) {

    const up = new THREE.Vector3(0, 1, 0);
    const front = new THREE.Vector3(0, 0, 1).applyQuaternion(cabinetQuat);
    const side = new THREE.Vector3().crossVectors(up, front);
    const m = new THREE.Matrix4().makeBasis(up, front, side);
    const quat = new THREE.Quaternion().setFromRotationMatrix(m);
    // the point is the folder's middle; its origin is the spine, a page width below
    return {pos: p.clone().addScaledVector(up, -FOLDER.w / 2 + 0.06), quat};

}


// The folder's motion. `camera` is the one the room draws with; `rest()` gives the pose on the
// desk ({pos, quat}).
export function folderMotion(folder, {camera, rest}) {

    // where: away (put back, hidden), held (in a suspect's hands at the line-up), out (travelling or on the desk)
    // travel: 0 where it is kept, 1 on the desk; open: 0 shut, 1 flat open; go...: where each is heading
    // start(): the pose where it is kept; lift: how far it is pulled up out of there first
    const s = {where: "away", travel: 0, open: 0, goTravel: 0, goOpen: 0, start: rest, lift: 0};
    folder.visible = false;

    // held in front of you, a little low, tilted toward you as you'd carry it
    const hand = () => {

        const q = camera.quaternion.clone();
        const basis = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(
            new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0)));
        q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.75)).multiply(basis);
        const centre = new THREE.Vector3(0.04, -0.16, -0.6).applyQuaternion(camera.quaternion).add(camera.position);
        return {pos: centre.addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(q), -FOLDER.w / 2), quat: q};

    };

    const blend = (a, b, t) => ({pos: a.pos.clone().lerp(b.pos, t), quat: a.quat.clone().slerp(b.quat, t)});

    function place() {

        const start = s.start();
        const lifted = {pos: start.pos.clone().add(new THREE.Vector3(0, s.lift, 0)), quat: start.quat};
        const k = s.travel;
        // out of where it is kept, into your hands, carried, then down onto the blotter
        let pose = blend(start, lifted, smooth(k / 0.1));
        pose = blend(pose, hand(), smooth((k - 0.05) / 0.25));
        pose = blend(pose, rest(), smooth((k - 0.66) / 0.34));
        folder.position.copy(pose.pos);
        folder.quaternion.copy(pose.quat);
        folder.userData.hinge.rotation.z = Math.PI * smooth(s.open) * 0.995;
        folder.visible = s.where !== "away";

    }

    const api = {

        // take the folder from where it is kept (`start()`, asked every frame) and lay it open on the desk
        take(start, {instant = false, lift = 0} = {}) {

            Object.assign(s, {start, lift, where: "out"});
            s.goTravel = 1;
            s.goOpen = 1;
            if(instant || s.travel >= 1)
                s.travel = 1;
            if(instant)
                s.open = 1;
            place();

        },
        // another file in its place on the desk: shut, then opened again; it is kept somewhere else
        swap(start, {instant = false, lift = 0} = {}) {

            Object.assign(s, {start, lift, open: instant ? 1 : 0});
            place();

        },
        // held out by the suspect, not yet taken (or handed back); `start()` as in take
        hold(start) {

            if(s.where === "out")
                return;
            Object.assign(s, {start, where: "held", travel: 0, open: 0, goTravel: 0, goOpen: 0});
            place();

        },
        drop() {

            if(s.where !== "held")
                return;
            s.where = "away";
            place();

        },
        // close it and carry it back to where it is kept
        put({instant = false} = {}) {

            if(s.where !== "out")
                return;
            s.goTravel = 0;
            s.goOpen = 0;
            if(instant) {

                s.travel = 0;
                s.open = 0;
                s.where = "away";

            }
            place();

        },
        // advance by dt seconds; true while anything still moves. `walked`: how far the camera's
        // own move has come (0 to 1), when one runs: the folder is carried in step with it
        step(dt, walked = null) {

            if(s.where !== "out")
                return false;
            let moving = false;
            if(walked != null)
                s.travel = s.goTravel ? Math.max(s.travel, walked) : Math.min(s.travel, 1 - walked);
            if(s.goTravel === 1) {

                // carried to the desk, then opened
                if(s.travel < 1) {

                    if(walked == null)
                        s.travel = Math.min(1, s.travel + dt / TRAVEL);
                    moving = true;

                }
                else if(s.open < 1) {

                    s.open = Math.min(1, s.open + dt / OPEN);
                    moving = true;

                }

            }
            else {

                // shut first, then carried back
                if(s.open > 0) {

                    s.open = Math.max(0, s.open - dt / (OPEN * 0.6));
                    moving = true;

                }
                if(s.travel > 0) {

                    if(walked == null)
                        s.travel = Math.max(0, s.travel - dt / TRAVEL);
                    moving = true;

                }
                if(s.travel <= 0 && s.open <= 0)
                    s.where = "away";

            }
            place();
            return moving;

        },
        finish() {

            if(s.where !== "out")
                return;
            s.travel = s.goTravel;
            s.open = s.goOpen;
            if(!s.goTravel)
                s.where = "away";
            place();

        },
        // keeps the carried folder in front of the camera when only the camera moved
        follow: () => s.where === "out" && place(),
        // how far it has come from where it is kept (0 to 1), and how far open, wherever it is
        get travel() {

            return s.travel;

        },
        get openness() {

            return s.open;

        },
        get out() {

            return s.where === "out";

        },
        get open() {

            return s.where === "out" && s.travel >= 1 ? s.open : 0;

        },
        get moving() {

            return s.where === "out" && (s.travel !== s.goTravel || s.open !== s.goOpen);

        },
        // the sheet's four corners in the world, top left first, as you read it from the chair
        sheetCorners() {

            const {w, d} = FOLDER;
            const m = 0.0125, y = 0.0036;
            folder.updateMatrixWorld(true);
            return [[m, y, -d / 2 + m], [w - m, y, -d / 2 + m], [w - m, y, d / 2 - m], [m, y, d / 2 - m]]
                .map(([x, yy, z]) => folder.localToWorld(new THREE.Vector3(x, yy, z)));

        },
        // the inside of the front cover, open beside the sheet: it lies flipped over the spine, so
        // its far edge away from the spine is the top left on the screen
        coverCorners() {

            const {w, d} = FOLDER;
            const m = 0.012, y = -0.0032, hinge = folder.userData.hinge;
            folder.updateMatrixWorld(true);
            return [[w - m, -d / 2 + m], [m, -d / 2 + m], [m, d / 2 - m], [w - m, d / 2 - m]]
                .map(([x, z]) => hinge.localToWorld(new THREE.Vector3(x, y, z)));

        },
    };
    return api;

}
