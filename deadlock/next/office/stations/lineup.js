// The line-up on the right wall: a pale board painted with height lines under one hard light, the
// heroes standing in front of it behind a low black partition, and a clipboard hung on the
// partition. The height lines are win rates: how tall someone stands is how often they win.
// The wall has room for about a dozen, so the line itself moves along it (heroline.js scrolls it).
// Faces and placards are HTML over the figures; here everyone is blacked out.
//
// The station's own space: x along the wall (right on the screen), y up, z toward the viewer.

import * as THREE from "../../../../lib/three.js";
import { grey, part, bake } from "../parts.js";
import { canvas, plasterTexture } from "../textures.js";
import { fit } from "../camera.js";
import { buildBody, buildHead, shadowTexture } from "./suspects.js";

// how far from the wall the board's face, the figures and the partition stand
const WALL_Z = 0.05, LINE_Z = 0.36, LEDGE_Z = 0.72;
// the board: half its width, its bottom and its top; the partition's height
const HALF = 2.4, LOW = 0.45, TOP = 2.62, LEDGE_H = 0.62;
const EYE = 1.42, FOV = 38;
// a height line stands behind the figures, so it is painted a little further from eye height than
// it reads; about the same for every screen
const BEHIND = 1.085;
export const LINEUP = { slot: 0.36, gap: 0.2, half: HALF - 0.06 };


// how high the top of the head is for a win rate: 50% stands at 1.68 m, a point is 5.5 cm
export function standing(rate) {

    return 1.68 + (Math.max(0.42, Math.min(0.585, rate)) - 0.5) * 5.5;

}


const painted = (y) => EYE + (y - EYE) * BEHIND;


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
const CLIP = { w: 0.4, h: 0.32, paper: { x: 0.185, top: 0.13, bottom: -0.152 } };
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


const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;


// Runs the line: who stands where, the walk to a new order, the light, and the clipboard.
// `render()` asks for a frame; `camera` is the room's.
export function lineupMotion(group, {camera, render}) {

    const {lamp, clip, marks} = group.userData;
    const body = buildBody(), heads = [0, 1, 2, 3, 4].map(buildHead);
    const shade = new THREE.MeshBasicMaterial({map: shadowTexture(), transparent: true, opacity: 0.62, depthWrite: false});
    const shadeGeo = new THREE.PlaneGeometry(0.42, 0.84);
    // hero id -> figure; `x` and `h` are metres along the line and up, `s` how far they step out
    const figures = new Map();
    const state = {t: 1, scroll: 0, faces: false, light: 0, wanted: 0, up: 0, upTo: 0, marks: []};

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
            f.g.position.set(x, f.h, LINE_Z);
            f.g.scale.setScalar(size(f));
            f.head.visible = !(f.face && state.faces);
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
        // the lamp stutters once as it comes on
        const flick = state.wanted && state.light > 0.25 && state.light < 0.45 ? 0.2 : state.light;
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

            return state.t < 1 || state.up !== state.upTo;

        },
        finish() {

            state.t = 1;
            state.up = state.upTo;
            state.light = state.wanted;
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
    };

}
