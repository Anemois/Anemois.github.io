// The line-up's motion: who stands where, the walk to a new order, the hero who steps forward with
// their file, the light, and the clipboard. The wall itself is built in lineup.js.

import * as THREE from "../../../../lib/three.js";
import { HALF, LEDGE_H, WALL_Z, LINE_Z, LEDGE_Z, EYE, FOV, BEHIND, CLIP, painted } from "./lineup.js";
import { FOLDER } from "./folder.js";
import { buildBody, buildHead, shadowTexture } from "./suspects.js";

// how far out of the line the picked hero steps, and how long it takes them with their file
const FORWARD = 0.26, PICK = 0.6;

const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;


// `render()` asks for a frame; `camera` is the room's.
export function lineupMotion(group, {camera, render}) {

    const {lamp, clip, marks} = group.userData;
    const body = buildBody(), heads = [0, 1, 2, 3, 4].map(buildHead);
    const shade = new THREE.MeshBasicMaterial({map: shadowTexture(), transparent: true, opacity: 0.62, depthWrite: false});
    const shadeGeo = new THREE.PlaneGeometry(0.42, 0.84);
    // hero id -> figure; `x` and `h` are metres along the line and up, `s` how far they step out
    const figures = new Map();
    const state = {t: 1, scroll: 0, faces: false, light: 0, wanted: 0, up: 0, upTo: 0, marks: []};
    // the hero stepping forward: `t` runs to 1 as they do and hold up their file, and back to 0
    const picked = {id: null, t: 0, to: 0};

    function figure(id) {

        if(figures.has(id))
            return figures.get(id);
        const g = new THREE.Group();
        const head = heads[id % heads.length].clone();
        const shadow = new THREE.Mesh(shadeGeo, shade);
        g.add(body.clone(), head);
        group.add(g, shadow);
        const f = {id, g, head, shadow, face: false, x: 0, h: 1.68, x0: 0, h0: 1.68, x1: 0, h1: 1.68, out: 0, outTo: 0};
        figures.set(id, f);
        return f;

    }

    // put every figure where the line and the scroll have it
    function place() {

        for(const f of figures.values()) {

            const x = f.x - state.scroll;
            const seen = f.on && Math.abs(x) < HALF + 0.1;
            f.g.visible = f.shadow.visible = seen;
            if(!seen)
                continue;
            f.g.position.set(x, f.h, LINE_Z + forward(f));
            f.g.scale.setScalar(size(f));
            // while one stands forward, the others' pictures go dark, so their black heads show again
            f.head.visible = !(f.face && state.faces && (!picked.to || f.id === picked.id));
            // the light hangs over the middle, so shadows lean outward and down
            f.shadow.position.set(x * BEHIND * 1.05 + 0.05, painted(f.h) - 0.42 - 0.07, WALL_Z + 0.01);

        }
        marks.forEach((m, i) => {

            const x = state.marks[i] == null ? null : (state.marks[i].x - state.scroll) * BEHIND;
            m.visible = x != null && Math.abs(x) < HALF;
            if(m.visible)
                m.position.x = x;

        });

    }

    // the first two thirds of the pick are the step, the last two thirds the hands coming up
    const forward = (f) => (f.id === picked.id ? FORWARD * smooth(Math.min(1, picked.t * 1.5)) : 0);
    const raised = () => smooth(Math.max(0, picked.t * 1.5 - 0.5));

    const size = (f) => 1 + 0.07 * smooth(f.out) + (f.x0 !== f.x1 ? 0.05 * Math.sin(Math.PI * state.t) : 0);

    // the clipboard: hung on the partition, or held up in front of the eyes
    function holdClip() {

        const half = Math.tan(THREE.MathUtils.degToRad(FOV) / 2) * camera.position.distanceTo(group.localToWorld(new THREE.Vector3(0, EYE, LEDGE_Z)));
        const wide = half * camera.aspect;
        const rest = new THREE.Vector3(Math.min(HALF - 0.3, wide - 0.26), camera.aspect < 0.6 ? 0.2 : 0.43, LEDGE_Z + 0.04);
        const eye = group.worldToLocal(camera.position.clone());
        const dist = CLIP.h / 2 / Math.tan(THREE.MathUtils.degToRad(FOV) / 2) * 1.12;
        const held = new THREE.Vector3(0, EYE - 0.004, eye.z - dist);
        const k = smooth(state.up);
        clip.position.lerpVectors(rest, held, k);
        clip.position.y += Math.sin(Math.PI * k) * 0.06;
        clip.rotation.set(-0.5 * Math.sin(Math.PI * k), 0, lerp(-0.035, 0, k));

    }

    const toward = (v, to, step) => v < to ? Math.min(to, v + step) : Math.max(to, v - step);

    function step(dt) {

        let moving = false;
        if(state.t < 1) {

            state.t = Math.min(1, state.t + dt / 0.8);
            moving = true;

        }
        const k = smooth(state.t);
        for(const f of figures.values()) {

            f.x = lerp(f.x0, f.x1, k);
            f.h = lerp(f.h0, f.h1, k);
            if(f.out !== f.outTo) {

                f.out = toward(f.out, f.outTo, dt / 0.18);
                moving = true;

            }

        }
        for(const m of state.marks)
            m.x = lerp(m.x0, m.x1, k);
        if(state.light !== state.wanted) {

            state.light = toward(state.light, state.wanted, dt / 0.4);
            moving = true;

        }
        if(state.up !== state.upTo) {

            state.up = toward(state.up, state.upTo, dt / 0.55);
            moving = true;

        }
        if(picked.t !== picked.to) {

            picked.t = toward(picked.t, picked.to, dt / PICK);
            moving = true;

        }
        // the lamp stutters once as it comes on
        const flick = state.wanted && state.light > 0.25 && state.light < 0.45 ? 0.2 : state.light;
        // it closes in on whoever steps forward, and the rest of the line sinks into the dark
        const one = smooth(picked.t), f = figures.get(picked.id);
        lamp.angle = lerp(0.8, 0.27, one);
        lamp.penumbra = lerp(0.14, 0.45, one);
        lamp.target.position.set(f ? lerp(0, f.x - state.scroll, one) : 0, lerp(1.52, f ? f.h - 0.3 : 1.52, one), 0);
        lamp.intensity = 17 * flick * (1 - 0.72 * smooth(state.up));
        place();
        holdClip();
        return moving;

    }

    const corners = (list) => {

        clip.updateWorldMatrix(true, false);
        return list.map(([x, y]) => clip.localToWorld(new THREE.Vector3(x, y, 0.002)));

    };

    return {
        step, figures, state,
        // the line in its order: [{id, x, h}] and where each tier begins [{key, x}]; `walk`: from
        // where they stand now to there
        set(list, tiers, {walk = false} = {}) {

            for(const f of figures.values())
                f.on = false;
            for(const {id, x, h} of list) {

                const known = figures.has(id);
                const f = figure(id);
                Object.assign(f, {on: true, x0: walk && known ? f.x : x, h0: walk && known ? f.h : h, x1: x, h1: h});

            }
            const was = new Map(state.marks.map((m) => [m.key, m.x]));
            state.marks = tiers.map(({key, x}) => ({key, x0: walk ? was.get(key) ?? x : x, x1: x, x}));
            state.t = walk ? 0 : 1;
            render();

        },
        scroll(x) {

            state.scroll = x;
            render();

        },
        // `on`: the faces are showing in HTML, so the blacked-out heads of those with a picture go
        faces(on) {

            state.faces = on;

        },
        face(id) {

            figure(id).face = true;
            render();

        },
        // who steps out of the line: ids, or none
        out(ids = []) {

            for(const f of figures.values())
                f.outTo = ids.includes(f.id) ? 1 : 0;
            render();

        },
        sizeOf: size,
        // the hero `id` steps forward and holds up their file, or whoever did steps back (null)
        pick(id, {instant = false} = {}) {

            if(id != null) {

                if(id !== picked.id)
                    picked.t = 0;
                picked.id = id;

            }
            picked.to = id != null ? 1 : 0;
            if(instant)
                picked.t = picked.to;
            render();

        },
        // who stands forward, or is on the way there or back; and who is meant to stay there
        get picked() {

            return picked.to || picked.t ? picked.id : null;

        },
        get holding() {

            return picked.to ? picked.id : null;

        },
        // a file is up in somebody's hands, or on its way there
        get offering() {

            return picked.t > 0;

        },
        get stepping() {

            return picked.t !== picked.to;

        },
        // where the file is: flat on the partition's ledge, then up against the chest, facing you
        handing() {

            const f = figures.get(picked.id), k = raised();
            const x = f?.on ? f.x - state.scroll : 0, h = f?.on ? f.h : 1.68;
            const quat = group.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), (Math.PI / 2 - 0.12) * k));
            const middle = new THREE.Vector3(x, lerp(LEDGE_H + 0.03, h - 0.57, k), lerp(LEDGE_Z + 0.03, LEDGE_Z + 0.1, k));
            const pos = group.localToWorld(middle).addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(quat), -FOLDER.w / 2);
            return {pos, quat};

        },
        light(on) {

            const to = on ? 1 : 0;
            if(state.wanted !== to) {

                state.wanted = to;
                render();

            }

        },
        clipboard(on, {instant = false} = {}) {

            state.upTo = on ? 1 : 0;
            if(instant)
                state.up = state.upTo;
            render();

        },
        get moving() {

            return state.t < 1 || state.up !== state.upTo || picked.t !== picked.to;

        },
        finish() {

            state.t = 1;
            state.up = state.upTo;
            state.light = state.wanted;
            picked.t = picked.to;
            for(const f of figures.values())
                f.out = f.outTo;

        },
        // the clipboard's sheet: its four corners in the room, clockwise from top left
        paper() {

            const {x, top, bottom} = CLIP.paper;
            return corners([[-x, top], [x, top], [x, bottom], [-x, bottom]]);

        },
        // points in the station's space, for measuring: at the figures or at the painted board
        at: (x, y) => group.localToWorld(new THREE.Vector3(x, y, LINE_Z)),
        // the top of a hero's head, and a point a metre below it
        headOf: (f) => [0, -1].map((y) => group.localToWorld(new THREE.Vector3(f.x - state.scroll, f.h + y, LINE_Z + forward(f)))),
    };

}
