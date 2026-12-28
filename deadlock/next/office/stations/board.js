// The board on the back wall, which is the menu: a cork board with the eight leads pinned on it
// and red string between them. Each lead is its own object (never baked), so it can lift off the
// cork and catch the light when pointed at or reached with Tab.

import * as THREE from "../../../../lib/three.js";
import { grey, part, bake } from "../parts.js";
import { corkTexture, woodTexture } from "../textures.js";
import { suspectArt, mugshotsArt, crimeSceneArt } from "../leadart.js";
import { mapArt, tagArt, clippingArt, wantedArt, memoArt } from "../leadpapers.js";

const RED = 0x9e1b1b;
// shared so bake() merges every pin head and every string into one mesh each
const PIN_RED = new THREE.MeshStandardMaterial({color: RED, roughness: 0.4});
const STRING = new THREE.MeshStandardMaterial({color: RED, roughness: 0.6, emissive: 0x2a0303});

// each lead's picture, its size in metres, and where it hangs on the wide board: its pin (x, top of the
// paper) and its tilt. Two rows of four, the suspect a little bigger, as LEADS in leads.js lists them.
const LAYOUT = {
    heroes: {art: mugshotsArt, x: -0.98, top: 0.62, w: 0.56, h: 0.3, tilt: -0.03},
    players: {art: suspectArt, x: -0.32, top: 0.7, w: 0.4, h: 0.48, tilt: 0.02},
    matches: {art: crimeSceneArt, x: 0.34, top: 0.64, w: 0.46, h: 0.36, tilt: 0.04},
    board: {art: mapArt, x: 0.98, top: 0.66, w: 0.5, h: 0.4, tilt: -0.05, cutout: true},
    items: {art: tagArt, x: -1.0, top: -0.04, w: 0.24, h: 0.38, tilt: 0.07, cutout: true},
    pro: {art: clippingArt, x: -0.34, top: -0.07, w: 0.44, h: 0.36, tilt: -0.04, cutout: true},
    leaderboard: {art: wantedArt, x: 0.34, top: -0.04, w: 0.3, h: 0.4, tilt: 0.03},
    patches: {art: memoArt, x: 0.98, top: -0.06, w: 0.34, h: 0.4, tilt: -0.06},
};
// the same leads on a phone's standing board, four rows of two in the same order; `size` scales the paper
const STANDING = {
    heroes: {x: -0.38, top: 1.09, size: 1.08, tilt: -0.03},
    players: {x: 0.38, top: 1.13, size: 0.76, tilt: 0.02},
    matches: {x: -0.38, top: 0.54, size: 0.93, tilt: 0.03},
    board: {x: 0.38, top: 0.55, size: 0.86, tilt: -0.04},
    items: {x: -0.38, top: -0.05, size: 0.9, tilt: 0.06},
    pro: {x: 0.38, top: -0.05, size: 0.94, tilt: -0.04},
    leaderboard: {x: -0.38, top: -0.64, size: 0.86, tilt: 0.03},
    patches: {x: 0.38, top: -0.64, size: 0.86, tilt: -0.05},
};
// the board's two shapes: its width and height, how high its middle hangs, its leads, how far under a
// paper its label hangs, and the rows of string
const SHAPES = {
    wide: {w: 2.7, h: 1.6, y: 1.78, spots: LAYOUT, gap: 0.035, ties: [["heroes", "players"], ["players", "matches"], ["matches", "board"],
        ["items", "pro"], ["pro", "leaderboard"], ["leaderboard", "patches"]]},
    tall: {w: 1.62, h: 2.42, y: 1.58, spots: STANDING, gap: 0.014, ties: [["heroes", "players"], ["matches", "board"], ["items", "pro"], ["leaderboard", "patches"]]},
};
// a screen narrower than this for its height gets the standing board
export const STANDING_BELOW = 0.66;
export const boardShape = (aspect) => (aspect < STANDING_BELOW ? "tall" : "wide");


// a pin's round head; red heads mark where string is tied
function pin(x, y, red = true) {

    const head = part(new THREE.SphereGeometry(0.018, 12, 8), red ? PIN_RED : grey(0.15, {rough: 0.3, metal: 0.4}), x, y, 0.05);
    head.castShadow = false;
    return head;

}


// one lead: a paper hanging from a pivot at its pin, so it can swing out from the cork
function lead(id, {art, w, h, cutout}) {

    const pivot = new THREE.Group();
    // a slightly bent sheet, curling off the cork toward the bottom
    const geo = new THREE.PlaneGeometry(w, h, 1, 6);
    const pos = geo.attributes.position;
    for(let i = 0; i < pos.count; i++) {

        const t = (h / 2 - pos.getY(i)) / h;
        pos.setZ(i, t * t * 0.02);

    }
    geo.computeVertexNormals();
    const map = art();
    const mat = new THREE.MeshStandardMaterial({map, roughness: 0.88, emissiveMap: map, emissive: 0x000000});
    if(cutout)
        mat.alphaTest = 0.5;
    const sheet = part(geo, mat, 0, -h / 2 + 0.03, 0);
    pivot.add(sheet);
    pivot.userData = {lead: id, mat, tilt: 0, size: 1, gap: 0, lift: 0, target: 0, w, h};
    return pivot;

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


// one shape's cork, frame, picture light, pins and strings, merged; the leads hang on it apart
function backing({w: BW, h: BH, spots, ties}) {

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
    g.add(part(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 16, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-0.6), brass, 0, BH / 2 + 0.3, 0.42, {cast: false}));
    g.add(part(new THREE.CylinderGeometry(0.03, 0.03, 0.86, 12).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({color: 0xf2f2f2}), 0, BH / 2 + 0.28, 0.42, {cast: false, take: false}));
    for(const s of [-0.3, 0.3])
        g.add(part(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 8).rotateX(Math.PI / 2 - 0.5), brass, s, BH / 2 + 0.18, 0.21, {cast: false}));

    // the pins and strings stay in the cork when a lead swings out
    const pins = {};
    for(const [id, {x, top, size = 1}] of Object.entries(spots)) {

        pins[id] = new THREE.Vector3(x, top - 0.03 * size, 0.05);
        g.add(pin(x, pins[id].y));

    }
    // string along each row from pin to pin, so none of it crosses a picture
    for(const [a, b] of ties)
        g.add(string(pins[a], pins[b]));
    return bake(g);

}


// The board with its leads: userData.leads lists the lead objects (never baked), userData.shape(name)
// hangs them on the wide or the tall board. The leads are the same objects on both, and a shape's
// backing is built the first time it is asked for.
export function buildBoard(first = "wide") {

    const g = new THREE.Group();
    const leads = Object.entries(LAYOUT).map(([id, spec]) => lead(id, spec));
    g.add(...leads);

    // the light a lead catches when it lifts: a narrow spot from the picture light, off until then
    const glint = new THREE.SpotLight(0xffffff, 0, 3.2, 0.2, 0.7, 1);
    glint.target.position.set(0, 0, 0);
    g.add(glint, glint.target);
    g.userData.leads = leads;
    g.userData.glint = glint;
    const backings = {};
    let shown = null;
    g.userData.shape = (name) => {

        if(name === shown)
            return false;
        if(shown)
            g.remove(backings[shown]);
        shown = name;
        const spec = SHAPES[name];
        g.add(backings[name] ||= backing(spec));
        g.position.y = spec.y;
        glint.position.set(0, spec.h / 2 + 0.25, 0.9);
        for(const p of leads) {

            const {x, top, tilt, size = 1} = spec.spots[p.userData.lead];
            p.position.set(x, top - 0.03 * size, 0.035);
            p.rotation.z = tilt;
            p.scale.setScalar(size);
            Object.assign(p.userData, {tilt, size, gap: spec.gap});

        }
        return true;

    };
    g.userData.shape(first);
    return g;

}


// Moves the leads: `set(id)` lifts one (null drops them all), `step(dt)` advances the lift and
// says whether anything still moves. A lifted lead swings out from its pin, straightens, grows a
// little, brightens, and the glint spot turns onto it.
export function leadMotion(board) {

    const leads = board.userData.leads;
    const glint = board.userData.glint;
    let current = null;

    function set(id) {

        current = id;
        for(const p of leads)
            p.userData.target = p.userData.lead === id ? 1 : 0;
        const on = leads.find((p) => p.userData.lead === id);
        if(on)
            glint.target.position.set(on.position.x, on.position.y - on.userData.h * on.userData.size / 2, 0.05);

    }


    function step(dt) {

        let moving = false, most = 0;
        for(const p of leads) {

            const u = p.userData;
            if(u.lift !== u.target) {

                // 0.16 s up, a little slower down
                const rate = u.target > u.lift ? 1 / 0.16 : 1 / 0.22;
                u.lift = u.target > u.lift ? Math.min(u.target, u.lift + dt * rate) : Math.max(u.target, u.lift - dt * rate);
                moving = true;

            }
            const k = u.lift * (2 - u.lift);
            p.rotation.x = -0.5 * k;
            p.rotation.z = u.tilt * (1 - k);
            p.position.z = 0.035 + 0.04 * k;
            p.scale.setScalar(u.size * (1 + 0.12 * k));
            u.mat.emissive.setScalar(0.3 * k);
            if(p.userData.lead === current)
                most = Math.max(most, k);

        }
        glint.intensity = 12 * most;
        return moving;

    }

    return {set, step, get current() {

        return current;

    }};

}


// the point under each lead where its label hangs, in board coordinates
export function labelAnchor(p) {

    const {h, size, gap} = p.userData;
    return new THREE.Vector3(p.position.x, p.position.y - (h - 0.03) * size - gap, 0.05);

}
