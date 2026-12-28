// The evidence shelf on the right wall: a steel rack of three bays (weapon, vitality, spirit), each
// with four shelves (tier I at eye level down to tier IV at the bottom), and every item of the game
// standing on it in a sealed, tagged evidence bag. The bags, what lies in them and their printed
// tags are three instanced meshes, the tags read from one shared texture sheet, so a hundred and
// fifty bags cost three draw calls. What you read about a bag is HTML (shelfroom.js).
//
// The station's own space: x along the wall (right as you face it), y up, z toward the viewer.

import * as THREE from "../../../../lib/three.js";
import { grey, part } from "../parts.js";
import { paperTexture } from "../textures.js";
import { fit } from "../camera.js";

// a bay's width, the uprights, the rack's depth, the shelves' heights (tier I first) and the bag
export const RACK = { bay: 0.98, post: 0.035, depth: 0.4, top: 2.08, shelves: [1.52, 1.1, 0.68, 0.26] };
// the bag as built; each is widened to fill its share of the shelf (`sx`)
export const BAG = { w: 0.06, h: 0.39, d: 0.022, tag: 0.07 };
export const HALF = (3 * RACK.bay + 4 * RACK.post) / 2;
// the clipboard on its hook at the rack's left end: its middle and size
export const CLIP = { x: -HALF - 0.2, y: 1.36, w: 0.24, h: 0.33 };
// the texture sheet: tag cells of 128 x 160 px, 16 across, then the signs below them
const CELL = { w: 128, h: 160, cols: 16, rows: 10 };
const SHEET = { w: 2048, h: 2048 };
const SIGNS_Y = CELL.h * CELL.rows;
const MAX = CELL.cols * CELL.rows;


// the middle of bay b (0 to 2), along the wall
export const bayX = (b) => -HALF + RACK.post + b * (RACK.bay + RACK.post) + RACK.bay / 2;


// a tag cell's text: type mark, name on up to three lines, tier and price
function drawTag(g, x, y, bag) {

    g.fillStyle = "rgb(236,234,226)";
    g.fillRect(x + 2, y + 2, CELL.w - 4, CELL.h - 4);
    g.strokeStyle = "rgb(20,20,20)";
    g.lineWidth = 3;
    g.strokeRect(x + 6, y + 6, CELL.w - 12, CELL.h - 12);
    g.fillStyle = "rgb(16,16,16)";
    g.font = "bold 20px 'Courier New', monospace";
    g.textAlign = "left";
    g.textBaseline = "top";
    g.fillText("EVIDENCE", x + 12, y + 12);
    g.font = "bold 26px sans-serif";
    g.textAlign = "right";
    g.fillText(bag.mark, x + CELL.w - 12, y + 9);
    // the name, broken into lines that fit
    g.textAlign = "left";
    g.font = "bold 21px 'Courier New', monospace";
    const words = bag.name.toUpperCase().split(/\s+/), lines = [];
    for(const w of words) {

        const last = lines[lines.length - 1];
        if(last && g.measureText(last + " " + w).width <= CELL.w - 22)
            lines[lines.length - 1] = last + " " + w;
        else
            lines.push(w);

    }
    lines.slice(0, 3).forEach((l, i) => g.fillText(l, x + 11, y + 44 + i * 24, CELL.w - 22));
    g.fillRect(x + 11, y + CELL.h - 40, CELL.w - 22, 2);
    g.font = "bold 18px 'Courier New', monospace";
    g.fillText(`${bag.roman} · ${bag.price}`, x + 11, y + CELL.h - 32);

}


// the signs: a header plate for each bay and a tier strip for each shelf
const HEAD = { w: 680, h: 150 }, STRIP = { w: 512, h: 72 };
const headAt = (b) => ({ x: b * HEAD.w, y: SIGNS_Y });
const stripAt = (t) => ({ x: (t % 4) * STRIP.w, y: SIGNS_Y + HEAD.h + 8 });


function drawSigns(g, types, tiers) {

    types.forEach((t, b) => {

        const { x, y } = headAt(b);
        g.fillStyle = "rgb(18,18,18)";
        g.fillRect(x + 4, y + 4, HEAD.w - 8, HEAD.h - 8);
        g.strokeStyle = "rgb(200,200,196)";
        g.lineWidth = 5;
        g.strokeRect(x + 16, y + 16, HEAD.w - 32, HEAD.h - 32);
        g.fillStyle = "rgb(226,224,218)";
        g.font = "bold 74px 'Courier New', monospace";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(`${t.mark} ${t.label.toUpperCase()}`, x + HEAD.w / 2, y + HEAD.h / 2 + 4);

    });
    tiers.forEach((t, i) => {

        const { x, y } = stripAt(i);
        g.fillStyle = "rgb(222,220,212)";
        g.fillRect(x + 2, y + 2, STRIP.w - 4, STRIP.h - 4);
        g.fillStyle = "rgb(14,14,14)";
        g.font = "bold 36px 'Courier New', monospace";
        g.textAlign = "left";
        g.textBaseline = "middle";
        g.fillText(`TIER ${t.roman}`, x + 18, y + STRIP.h / 2 + 2);
        g.textAlign = "right";
        g.fillText(t.label, x + STRIP.w - 18, y + STRIP.h / 2 + 2);

    });

}


// several geometries as one (positions, normals and uvs), for one instanced mesh
function joined(list) {

    const flat = list.map((g) => (g.index ? g.toNonIndexed() : g));
    const out = new THREE.BufferGeometry();
    for(const [name, size] of [["position", 3], ["normal", 3], ["uv", 2]]) {

        const data = new Float32Array(flat.reduce((n, g) => n + g.attributes[name].array.length, 0));
        let at = 0;
        for(const g of flat) {

            data.set(g.attributes[name].array, at);
            at += g.attributes[name].array.length;

        }
        out.setAttribute(name, new THREE.BufferAttribute(data, size));

    }
    out.computeBoundingSphere();
    return out;

}


// a plane whose uvs cover one rectangle of the sheet
function signPlane(w, h, rect, mat) {

    const geo = new THREE.PlaneGeometry(w, h);
    const uv = geo.attributes.uv;
    for(let i = 0; i < uv.count; i++)
        uv.setXY(i, (rect.x + uv.getX(i) * rect.w) / SHEET.w, 1 - (rect.y + (1 - uv.getY(i)) * rect.h) / SHEET.h);
    return part(geo, mat, 0, 0, 0, { cast: false });

}


// the rack: four perforated steel uprights, the shelves with a lip, a back of wire mesh
export function buildShelf() {

    const g = new THREE.Group();
    const steel = grey(0.36, { metal: 0.7, rough: 0.42 });
    const dark = grey(0.06, { rough: 0.9 });
    const { bay, post, depth, top, shelves } = RACK;
    for(let i = 0; i < 4; i++) {

        const x = -HALF + post / 2 + i * (bay + post);
        for(const z of [0.03, depth - 0.01])
            g.add(part(new THREE.BoxGeometry(post, top, 0.035), steel, x, top / 2, z));
        // the holes down the upright's face, as dark dashes
        for(let y = 0.12; y < top - 0.05; y += 0.09)
            g.add(part(new THREE.BoxGeometry(0.012, 0.03, 0.002), dark, x, y, depth + 0.008, { cast: false }));

    }
    for(let b = 0; b < 3; b++)
        for(const y of [...shelves, 0.04, top - 0.02]) {

            g.add(part(new THREE.BoxGeometry(bay, 0.02, depth), steel, bayX(b), y - 0.01, depth / 2));
            g.add(part(new THREE.BoxGeometry(bay, 0.045, 0.012), steel, bayX(b), y - 0.022, depth + 0.004));

        }
    g.add(part(new THREE.BoxGeometry(2 * HALF, top, 0.01), grey(0.08, { rough: 0.95 }), 0, top / 2, 0.005, { cast: false }));
    // the register on its clipboard, hung on a hook on the wall beside the rack
    g.add(part(new THREE.CylinderGeometry(0.006, 0.006, 0.05, 6), steel, CLIP.x, CLIP.y + CLIP.h / 2 + 0.03, 0.03, { cast: false }));
    g.add(part(new THREE.BoxGeometry(CLIP.w, CLIP.h, 0.01), grey(0.2, { rough: 0.7 }), CLIP.x, CLIP.y, 0.02));
    g.add(part(new THREE.PlaneGeometry(CLIP.w - 0.03, CLIP.h - 0.05), grey(0.8, { map: paperTexture(9, { lines: 16, title: true }) }), CLIP.x, CLIP.y - 0.012, 0.0262, { cast: false }));
    g.add(part(new THREE.BoxGeometry(0.09, 0.03, 0.016), grey(0.45, { metal: 0.8, rough: 0.3 }), CLIP.x, CLIP.y + CLIP.h / 2 - 0.02, 0.03));

    // the signs and every tag share one texture sheet, drawn when the bags come in
    const sheet = document.createElement("canvas");
    sheet.width = SHEET.w;
    sheet.height = SHEET.h;
    const tex = new THREE.CanvasTexture(sheet);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const signMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
    const signs = new THREE.Group();
    for(let b = 0; b < 3; b++) {

        const head = signPlane(0.62, 0.137, { ...headAt(b), ...HEAD }, signMat);
        head.position.set(bayX(b), top + 0.1, depth + 0.02);
        signs.add(head);
        // the head hangs from two short chains
        for(const s of [-1, 1])
            signs.add(part(new THREE.CylinderGeometry(0.003, 0.003, 0.05, 4), steel, bayX(b) + s * 0.27, top + 0.18, depth + 0.02, { cast: false }));
        for(let t = 0; t < 4; t++) {

            const strip = signPlane(0.19, 0.027, { ...stripAt(t), ...STRIP }, signMat);
            strip.position.set(bayX(b), shelves[t] - 0.022, depth + 0.0115);
            signs.add(strip);

        }

    }
    g.add(signs);

    // the bags: the plastic, what lies inside, and the printed tag, one instanced mesh each
    // clear plastic: the shelf and what lies inside show through, the light catches its face
    const plastic = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.86, 0.86, 0.84), roughness: 0.22, metalness: 0.05, transparent: true, opacity: 0.42, depthWrite: false });
    const inside = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.16, 0.16, 0.16), roughness: 0.6 });
    const tagMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
    // each tag reads its own cell of the sheet: the instance colour carries the cell (r, g) and how
    // lit the tag is (b), instead of tinting it
    tagMat.onBeforeCompile = (shader) => {

        shader.vertexShader = shader.vertexShader
            .replace("#include <uv_vertex>", `#include <uv_vertex>\n#ifdef USE_INSTANCING_COLOR\nvMapUv = vec2(uv.x * ${(CELL.w / SHEET.w).toFixed(6)}, uv.y * ${(CELL.h / SHEET.h).toFixed(6)}) + instanceColor.rg;\n#endif`)
            .replace("#include <color_vertex>", `#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor = vec4(vec3(instanceColor.b), 1.0);\n#endif`);

    };
    const bodyGeo = new THREE.BoxGeometry(BAG.w, BAG.h, BAG.d);
    bodyGeo.translate(0, BAG.h / 2, 0);
    // what shows through the plastic: the item's dark shape under the tag, and the crimped seal on top
    const shape = new THREE.BoxGeometry(BAG.w * 0.7, BAG.h * 0.5, BAG.d * 0.5);
    shape.translate(0, BAG.h * 0.3, 0);
    const seal = new THREE.BoxGeometry(BAG.w * 1.04, 0.011, BAG.d * 1.1);
    seal.translate(0, BAG.h - 0.0055, 0);
    const insideGeo = joined([shape, seal]);
    const tagGeo = new THREE.PlaneGeometry(BAG.w * 0.9, BAG.tag);
    tagGeo.translate(0, BAG.h - BAG.tag / 2 - 0.006, BAG.d / 2 + 0.0012);
    const mk = (geo, mat, cast) => {

        const m = new THREE.InstancedMesh(geo, mat, MAX);
        m.count = 0;
        m.castShadow = cast;
        m.receiveShadow = true;
        m.frustumCulled = false;
        g.add(m);
        return m;

    };
    const bags = { body: mk(bodyGeo, plastic, true), inside: mk(insideGeo, inside, false), tags: mk(tagGeo, tagMat, false) };
    g.userData = { sheet, tex, bags, keep: [signs, bags.body, bags.inside, bags.tags] };
    return g;

}


// The bags on the shelf and their motion: set(list) stands them (each {name, mark, roman, price,
// bay, row}), point(i) lifts one forward, light(fn) dims those the filters leave out.
// Returns spots for the HTML (each bag's corners in the station's space).
export function shelfMotion(group, { types, tiers }) {

    const { sheet, tex, bags } = group.userData;
    const g2 = sheet.getContext("2d");
    g2.fillStyle = "rgb(30,30,30)";
    g2.fillRect(0, 0, SHEET.w, SHEET.h);
    drawSigns(g2, types, tiers);
    tex.needsUpdate = true;
    let list = [], lift = new Float32Array(0), lit = new Float32Array(0), want = new Float32Array(0);
    let pointed = -1, moving = false, hidden = -1;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), c = new THREE.Color();

    // where bag i stands, lifted by k (0 to 1): up off the shelf and out over the lip, tipped toward you
    function place(i, k) {

        const b = list[i];
        p.set(b.x, RACK.shelves[b.row] + k * 0.07, b.z + k * 0.14);
        e.set(-0.08 * (1 - k) - k * 0.12, b.turn * (1 - k), b.lean * (1 - k));
        q.setFromEuler(e);
        // the bag carried off to the desk is gone from its place until it comes back
        if(i === hidden)
            s.setScalar(1e-4);
        else
            s.set(b.sx * (1 + k * 0.4), 1 + k * 0.4, 1 + k * 0.4);
        m4.compose(p, q, s);
        for(const m of Object.values(bags))
            m.setMatrixAt(i, m4);

    }

    function paint(i) {

        const k = lit[i];
        c.setRGB(0.25 + 0.75 * k, 0.25 + 0.75 * k, 0.25 + 0.75 * k);
        bags.body.setColorAt(i, c);
        bags.inside.setColorAt(i, c);
        const cell = i % MAX;
        c.setRGB((cell % CELL.cols) * CELL.w / SHEET.w, 1 - (Math.floor(cell / CELL.cols) + 1) * CELL.h / SHEET.h, 0.18 + 0.82 * k);
        bags.tags.setColorAt(i, c);

    }

    const flush = () => {

        for(const m of Object.values(bags)) {

            m.instanceMatrix.needsUpdate = true;
            if(m.instanceColor)
                m.instanceColor.needsUpdate = true;

        }

    };

    return {
        set(next) {

            list = next.slice(0, MAX).map((b, i) => {

                // a little turn and lean each, the same every time, so the row looks handled
                const r = Math.sin((i + 1) * 12.9898) * 43758.5453;
                const f = r - Math.floor(r);
                return { ...b, turn: (f - 0.5) * 0.14, lean: (((f * 7) % 1) - 0.5) * 0.04, z: RACK.depth * 0.55 + (f - 0.5) * 0.03 };

            });
            // in each bay and shelf the bags stand evenly spaced in shelf order
            const groups = new Map();
            list.forEach((b) => groups.set(`${b.bay}:${b.row}`, [...(groups.get(`${b.bay}:${b.row}`) || []), b]));
            for(const row of groups.values()) {

                // each bag as wide as its share of the shelf allows, so a shelf of few bags isn't half empty
                const room = RACK.bay - 0.04, step = Math.min(0.14, room / row.length);
                row.forEach((b, k) => {

                    b.x = bayX(b.bay) - room / 2 + step * (k + 0.5) + (room - step * row.length) / 2;
                    b.sx = step * 0.94 / BAG.w;

                });

            }
            g2.fillStyle = "rgb(30,30,30)";
            g2.fillRect(0, 0, SHEET.w, SIGNS_Y);
            list.forEach((b, i) => drawTag(g2, (i % CELL.cols) * CELL.w, Math.floor(i / CELL.cols) * CELL.h, b));
            tex.needsUpdate = true;
            lift = new Float32Array(list.length);
            want = new Float32Array(list.length);
            lit = new Float32Array(list.length).fill(1);
            for(const m of Object.values(bags))
                m.count = list.length;
            list.forEach((b, i) => {

                place(i, 0);
                paint(i);

            });
            pointed = -1;
            hidden = -1;
            flush();

        },
        // lift bag i (null: none); `instant` puts it there at once
        point(i, instant = false) {

            pointed = i ?? -1;
            want.fill(0);
            if(pointed >= 0 && pointed < list.length)
                want[pointed] = 1;
            if(instant)
                lift.set(want);
            moving = true;

        },
        // bag i is off the shelf (on its way to the desk, or on it); -1 puts it back
        hide(i) {

            if(i === hidden)
                return;
            const was = hidden;
            hidden = i;
            for(const k of [was, i])
                if(k >= 0 && k < list.length)
                    place(k, lift[k] || 0);
            flush();

        },
        // bag i's middle at the front, lifted, in the station's space
        middle(i) {

            const b = list[i];
            return b ? [b.x, RACK.shelves[b.row] + BAG.h * 0.6, b.z + 0.1] : null;

        },
        light(on) {

            list.forEach((b, i) => {

                lit[i] = on(b, i) ? 1 : 0;
                paint(i);

            });
            flush();

        },
        step(dt) {

            if(!moving)
                return false;
            let still = true;
            for(let i = 0; i < list.length; i++) {

                const d = want[i] - lift[i];
                if(Math.abs(d) < 0.002 && lift[i] === want[i])
                    continue;
                lift[i] = Math.abs(d) < 0.01 ? want[i] : lift[i] + d * Math.min(1, dt * 14);
                place(i, lift[i]);
                still = still && lift[i] === want[i];

            }
            flush();
            moving = !still;
            return true;

        },
        finish() {

            lift.set(want);
            list.forEach((b, i) => place(i, lift[i]));
            flush();
            moving = false;

        },
        get moving() {

            return moving;

        },
        get pointed() {

            return pointed;

        },
        // bag i's front, as four points in the station's space (the lifted bag and the gap under it)
        corners(i) {

            const b = list[i], k = lift[i] || 0;
            // from the shelf up to the lifted bag's top, so a still pointer stays on a bag as it lifts
            const y0 = RACK.shelves[b.row], y1 = y0 + k * 0.07 + BAG.h * (1 + k * 0.4), hw = BAG.w * b.sx * (1 + k * 0.4) / 2, z = b.z + k * 0.14 + BAG.d / 2;
            return [[b.x - hw, y1, z], [b.x + hw, y1, z], [b.x + hw, y0, z], [b.x - hw, y0, z]];

        },
        get count() {

            return list.length;

        },
    };

}


// the camera at the shelf: the whole rack on a wide screen, or one bay (`bay`, 0 to 2) close up
export function shelfView(group, focus) {

    const dir = new THREE.Vector3(0, -0.12, -1).applyQuaternion(group.quaternion).normalize();
    return (aspect) => {

        const b = focus();
        if(b == null && aspect >= 1)
            return fit(group.localToWorld(new THREE.Vector3(-0.13, 1.17, RACK.depth)), dir, 2 * HALF + 0.6, 2.34, 40, aspect);
        const at = group.localToWorld(new THREE.Vector3(bayX(b ?? 0), aspect < 1 ? 1.38 : 1.17, RACK.depth));
        return fit(at, dir, RACK.bay + 0.08, aspect < 1 ? 1.9 : 2.34, 40, aspect);

    };

}
