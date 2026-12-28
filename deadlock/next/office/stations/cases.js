// The rack of open cases on the desk: the files a visitor opened lately, standing one behind the
// other in steps, so the top strip of each shows and carries its label. No rack while there are none.

import * as THREE from "../../../../lib/three.js";
import { grey, part, bake } from "../parts.js";

// the rack's three sizes and where it stands on the desk (x to the viewer's left, z away from the
// viewer): on a tall screen the folders are bigger and fewer, so a finger can hit each, and stand at
// the desk's near edge, clear of the board
const SIZES = {
    wide: {slots: 4, w: 0.82, step: 0.066, lip: 0.05, x: 0, z: 0.31},
    tall: {slots: 3, w: 0.9, step: 0.141, lip: 0.07, x: -0.06, z: -0.3},
    // a phone sees the desk closer, under its standing board
    phone: {slots: 3, w: 0.74, step: 0.1, lip: 0.055, x: 0.14, z: -0.3},
};
const GAP = 0.024;
const LIFT = 0.018;


// one folder on its end: the grey back, its tab, and the papers in it showing over the edge
function caseFolder(w, h, i) {

    const g = new THREE.Group();
    const card = grey(0.4 + 0.05 * (i % 2), {rough: 0.85, emissive: 0.03});
    g.add(part(new THREE.BoxGeometry(w, h, 0.006), card, 0, h / 2, 0, {cast: false}));
    g.add(part(new THREE.BoxGeometry(w * 0.2, 0.014, 0.006), card, w * (-0.34 + 0.22 * i), h + 0.005, 0, {cast: false}));
    g.add(part(new THREE.BoxGeometry(w - 0.05, h, 0.004), grey(0.8, {emissive: 0.05}), 0.008, h / 2 + 0.004, -0.007, {cast: false}));
    return bake(g);

}


// one size of the rack, its front toward +z; userData.folders from the front one to the back one
function rack({slots, w, step, lip}) {

    const g = new THREE.Group(), steel = grey(0.22, {metal: 0.7, rough: 0.4});
    const depth = slots * GAP + 0.02;
    g.add(part(new THREE.BoxGeometry(w + 0.03, 0.008, depth + 0.02), steel, 0, 0.004, -depth / 2 + 0.02, {cast: false}));
    g.add(part(new THREE.BoxGeometry(w + 0.03, lip, 0.006), steel, 0, lip / 2, 0.022, {cast: false}));
    for(const s of [-1, 1])
        g.add(part(new THREE.BoxGeometry(0.006, lip + step * 0.6, depth), steel, s * (w / 2 + 0.012), (lip + step * 0.6) / 2, -depth / 2 + 0.02, {cast: false}));
    const folders = Array.from({length: slots}, (_, i) => {

        const f = caseFolder(w, lip + (i + 1) * step, i);
        f.position.z = -i * GAP;
        f.userData = {lift: 0};
        return f;

    });
    g.add(...folders);
    bake(g, folders);
    g.userData = {folders};
    return g;

}


// the desk's rack: set(n) stands n folders in it, size(name) picks the size, point(i) lifts one,
// hide(i) leaves one's place empty. Folders count from the newest (at the back, on top) to the oldest.
export function buildCases() {

    const root = new THREE.Group();
    const racks = Object.fromEntries(Object.entries(SIZES).map(([k, s]) => [k, rack(s)]));
    for(const [k, s] of Object.entries(SIZES)) {

        racks[k].position.set(-s.x, 0, -s.z);
        root.add(racks[k]);

    }
    const state = {size: "wide", n: 0, pointed: -1, hidden: -1};
    const size = () => SIZES[state.size];
    // the newest stands at the back of the ones there
    const place = (i) => Math.min(state.n, size().slots) - 1 - i;

    function stand() {

        root.visible = state.n > 0;
        for(const [k, r] of Object.entries(racks)) {

            r.visible = k === state.size;
            r.userData.folders.forEach((f, at) => (f.visible = at < state.n && at !== (state.hidden < 0 ? -1 : place(state.hidden))));

        }

    }

    // four corners of a front strip between two heights, clockwise from the top left
    function strip(z, y0, y1, lift = 0) {

        const r = racks[state.size], w = size().w / 2;
        r.updateWorldMatrix(true, false);
        return [[-w, y1], [w, y1], [w, y0], [-w, y0]].map(([x, y]) => r.localToWorld(new THREE.Vector3(x, y + lift, z)));

    }

    stand();
    return {
        root,
        set(n) {

            state.n = Math.min(n, size().slots);
            stand();

        },
        // true when the size changed, so the labels are written again
        size(to) {

            if(to === state.size)
                return false;
            state.size = to;
            stand();
            return true;

        },
        point(i) {

            state.pointed = i;

        },
        hide(i) {

            state.hidden = i;
            stand();

        },
        step(dt) {

            let moving = false;
            racks[state.size].userData.folders.forEach((f, at) => {

                const u = f.userData, to = state.pointed >= 0 && at === place(state.pointed) ? 1 : 0;
                if(u.lift !== to) {

                    u.lift = to > u.lift ? Math.min(to, u.lift + dt / 0.14) : Math.max(to, u.lift - dt / 0.2);
                    moving = true;

                }
                f.position.y = LIFT * u.lift * (2 - u.lift);

            });
            return moving;

        },
        get slots() {

            return size().slots;

        },
        get count() {

            return state.n;

        },
        // folder i's strip and the lip's card, in the world
        corners(i) {

            const {step, lip} = size(), at = place(i), f = racks[state.size].userData.folders[at];
            return strip(-at * GAP + 0.003, lip + at * step, lip + (at + 1) * step, f?.position.y || 0);

        },
        lip: () => strip(0.026, 0, size().lip),
        // where a folder taken from place i is held, for the walk to the desk
        middle(i) {

            const c = strip(-place(i) * GAP, size().lip, size().lip + (place(i) + 1) * size().step);
            return c[0].add(c[1]).add(c[2]).add(c[3]).multiplyScalar(0.25);

        },
    };

}
