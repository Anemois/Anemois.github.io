// The office: renderer, the room's shell, its light, and drawing only when something changes.
// Stations (board, desk, cabinet) build their own objects; this file places them and lights them.

import * as THREE from "../../../lib/three.js";
import { floorTexture, plasterTexture, woodTexture, blindsMask } from "./textures.js";
import { buildBoard } from "./stations/board.js";
import { buildDesk } from "./stations/desk.js";
import { buildCabinet } from "./stations/cabinet.js";
import { grey, part, bake } from "./parts.js";
import { fit, createWalker } from "./camera.js";

// the room's size in metres: x across, y up, z toward the viewer (the back wall is at z = BACK)
const W = 8, H = 3.2, BACK = -3, FRONT = 6;


// floor, walls, ceiling, skirting and the window with its blinds
function buildShell() {

    const g = new THREE.Group();
    const plaster = grey(0.55, {map: plasterTexture()});
    const lower = grey(0.2, {map: woodTexture(60, 9), rough: 0.7});
    const trim = grey(0.12, {rough: 0.6});

    const floor = part(new THREE.PlaneGeometry(W, FRONT - BACK), grey(0.5, {map: floorTexture(), rough: 0.55}), 0, 0, (FRONT + BACK) / 2, {cast: false});
    floor.rotation.x = -Math.PI / 2;
    g.add(floor);
    const ceil = part(new THREE.PlaneGeometry(W, FRONT - BACK), grey(0.25), 0, H, (FRONT + BACK) / 2, {cast: false});
    ceil.rotation.x = Math.PI / 2;
    g.add(ceil);

    // back wall, then the two side walls; the left one has the window cut out of it
    const back = part(new THREE.PlaneGeometry(W, H), plaster, 0, H / 2, BACK, {cast: false});
    g.add(back);
    const right = part(new THREE.PlaneGeometry(FRONT - BACK, H), plaster, W / 2, H / 2, (FRONT + BACK) / 2, {cast: false});
    right.rotation.y = -Math.PI / 2;
    g.add(right);
    const wall = new THREE.Shape();
    wall.moveTo(BACK, 0);
    wall.lineTo(FRONT, 0);
    wall.lineTo(FRONT, H);
    wall.lineTo(BACK, H);
    const hole = new THREE.Shape();
    hole.moveTo(WIN.z0, WIN.y0);
    hole.lineTo(WIN.z1, WIN.y0);
    hole.lineTo(WIN.z1, WIN.y1);
    hole.lineTo(WIN.z0, WIN.y1);
    wall.holes.push(hole);
    const left = part(new THREE.ExtrudeGeometry(wall, {depth: 0.01, bevelEnabled: false}), plaster, -W / 2, 0, 0, {cast: false});
    left.rotation.y = Math.PI / 2;
    left.scale.x = -1;
    g.add(left);
    g.userData.keep = [left];

    // dark wood panelling along the lower walls, with a rail and skirting
    const panelH = 0.95;
    g.add(part(new THREE.BoxGeometry(W, panelH, 0.03), lower, 0, panelH / 2, BACK + 0.015, {cast: false}));
    g.add(part(new THREE.BoxGeometry(W, 0.05, 0.06), trim, 0, panelH, BACK + 0.03, {cast: false}));
    g.add(part(new THREE.BoxGeometry(W, 0.12, 0.04), trim, 0, 0.06, BACK + 0.02, {cast: false}));
    const sideP = part(new THREE.BoxGeometry(FRONT - BACK, panelH, 0.03), lower, W / 2 - 0.015, panelH / 2, (FRONT + BACK) / 2, {cast: false});
    sideP.rotation.y = Math.PI / 2;
    g.add(sideP);
    const sideL = part(new THREE.BoxGeometry(FRONT - BACK, panelH, 0.03), lower, -W / 2 + 0.015, panelH / 2, (FRONT + BACK) / 2, {cast: false});
    sideL.rotation.y = Math.PI / 2;
    g.add(sideL);
    // crown moulding where walls meet the ceiling
    g.add(part(new THREE.BoxGeometry(W, 0.1, 0.08), trim, 0, H - 0.05, BACK + 0.04, {cast: false}));

    g.add(buildWindow(trim));
    return g;

}


// where the window sits in the left wall (z along the wall, y up)
const WIN = {z0: -2.75, z1: -1.05, y0: 1.0, y1: 2.6};


// the window: frame, a pale glow behind the glass, and blinds half tilted
function buildWindow(trim) {

    const g = new THREE.Group();
    const x = -W / 2;
    const zc = (WIN.z0 + WIN.z1) / 2, yc = (WIN.y0 + WIN.y1) / 2;
    const wz = WIN.z1 - WIN.z0, wy = WIN.y1 - WIN.y0;
    // the night outside: a bright grey sheet a little beyond the wall
    const sky = part(new THREE.PlaneGeometry(wz + 0.4, wy + 0.4), new THREE.MeshBasicMaterial({color: 0xb8b8b8}), x - 0.6, yc, zc, {cast: false, take: false});
    sky.rotation.y = Math.PI / 2;
    g.add(sky);
    // frame: sill, head, jambs and one upright bar
    g.add(part(new THREE.BoxGeometry(0.22, 0.05, wz + 0.2), trim, x + 0.06, WIN.y0 - 0.02, zc, {cast: false}));
    g.add(part(new THREE.BoxGeometry(0.12, 0.08, wz + 0.16), trim, x + 0.02, WIN.y1 + 0.04, zc, {cast: false}));
    for(const z of [WIN.z0 - 0.04, WIN.z1 + 0.04])
        g.add(part(new THREE.BoxGeometry(0.12, wy + 0.16, 0.08), trim, x + 0.02, yc, z, {cast: false}));
    g.add(part(new THREE.BoxGeometry(0.05, wy, 0.04), trim, x, yc, zc, {cast: false}));
    // blinds: thin slats tilted so light falls through the gaps
    const n = 22;
    const slats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.006, wz - 0.04), grey(0.75, {rough: 0.5}), n);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.55));
    for(let i = 0; i < n; i++) {

        m.compose(new THREE.Vector3(x + 0.1, WIN.y1 - 0.05 - i * (wy - 0.1) / (n - 1), zc), q, new THREE.Vector3(1, 1, 1));
        slats.setMatrixAt(i, m);

    }
    slats.castShadow = false;
    g.add(slats);
    // the blind's head rail and its cord
    g.add(part(new THREE.BoxGeometry(0.08, 0.05, wz), trim, x + 0.1, WIN.y1 - 0.01, zc, {cast: false}));
    g.add(part(new THREE.CylinderGeometry(0.004, 0.004, wy * 0.8), grey(0.7), x + 0.15, yc + 0.1, WIN.z1 - 0.1, {cast: false}));
    return g;

}


// the lights: the street light through the blinds (the one shadow caster), the desk lamp, and a
// faint fill so the shadows are deep but not empty
function buildLights(scene, desk) {

    const street = new THREE.SpotLight(0xffffff, 170, 0, 0.17, 0.3, 1.5);
    street.position.set(-8.2, 3.9, 0.9);
    street.target.position.set(0, 1.55, BACK);
    street.map = blindsMask();
    street.castShadow = true;
    street.shadow.mapSize.set(2048, 2048);
    street.shadow.bias = -0.0004;
    street.shadow.camera.near = 2;
    street.shadow.camera.far = 14;
    scene.add(street, street.target);

    // the lamp's bulb sits under its shade; its pool is a downward spot without shadows
    const bulb = desk.userData.bulb;
    const lamp = new THREE.SpotLight(0xffffff, 14, 0.95, 0.95, 0.6, 1);
    lamp.position.copy(bulb);
    lamp.target.position.copy(desk.userData.pool);
    scene.add(lamp, lamp.target);
    const glow = new THREE.PointLight(0xffffff, 0.9, 2.2, 2);
    glow.position.copy(bulb).add(new THREE.Vector3(0, -0.05, 0.1));
    scene.add(glow);

    // the picture light over the board, so the board is what you look at first
    const pic = new THREE.SpotLight(0xffffff, 9, 3, 0.95, 0.7, 1.2);
    pic.position.set(0, 2.92, BACK + 0.5);
    pic.target.position.set(0, 1.55, BACK);
    scene.add(pic, pic.target);

    scene.add(new THREE.HemisphereLight(0x9a9a9a, 0x101010, 0.35));
    // a low fill from behind the viewer, so the near floor and desk front read
    const fill = new THREE.PointLight(0xffffff, 9, 12, 2);
    fill.position.set(1.5, 2.6, 4.5);
    scene.add(fill);

}


// how wide a strip of the back wall the board view shows: the whole room when wide, the board when narrow
function boardView(aspect) {

    const pos = new THREE.Vector3(0.3, 1.62, 4.8);
    const dist = pos.z - BACK;
    const span = Math.max(3.0, Math.min(7.2, 4.5 * aspect));
    const halfH = span / 2 / aspect;
    const fov = Math.min(68, THREE.MathUtils.radToDeg(2 * Math.atan(halfH / dist)));
    // on a tall screen, aim a little lower so the desk comes up under the board
    const look = new THREE.Vector3(0, 1.48 - Math.max(0, 1 - aspect) * 0.45, BACK);
    return {pos, look, fov};

}


// the three places: the board, the cabinet's top drawers close up, and the desk top from the chair
function placeViews(cabinet, desk) {

    // the cabinet: its upper drawers and their label plates, seen a little from the room's side
    const cabLook = cabinet.localToWorld(new THREE.Vector3(0, 1.14, 0.34));
    const cabDir = new THREE.Vector3(0.22, -0.2, -1).applyQuaternion(cabinet.quaternion).normalize();
    // the desk: straight down onto the blotter from over the detective's chair
    const deskLook = desk.localToWorld(new THREE.Vector3(0.1, 0.775, 0.18));
    const deskDir = new THREE.Vector3(0, -2.6, -1).applyQuaternion(desk.quaternion).normalize();
    return {
        views: {
            board: boardView,
            cabinet: (aspect) => fit(cabLook, cabDir, 0.86, 1.0, 38, aspect),
            desk: (aspect) => fit(deskLook, deskDir, 0.38, 0.5, 38, aspect),
        },
        // where a person stands before leaning in: in front of the cabinet, beside the chair
        stands: {
            cabinet: cabinet.localToWorld(new THREE.Vector3(-0.35, 1.62, 1.7)),
            desk: desk.localToWorld(new THREE.Vector3(-1.15, 1.62, 0.75)),
        },
    };

}


// Builds the office into `host` and returns its controls. Draws once, then only when something
// changes: a resize, or a camera move while it runs.
export function createOffice(host, {onPick} = {}) {

    const renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: "high-performance"});
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050505);
    scene.fog = new THREE.Fog(0x050505, 7, 16);

    const shell = buildShell();
    bake(shell, shell.userData.keep);
    scene.add(shell);
    const board = bake(buildBoard());
    board.position.set(0, 1.78, BACK + 0.02);
    const desk = bake(buildDesk());
    // the desk stands in the middle of the room, its drawers toward the board, so you face it as a
    // visitor would; it sits low enough in the view to leave the board clear
    desk.position.set(0.2, 0, 1.05);
    desk.rotation.y = Math.PI + 0.06;
    const cabinet = buildCabinet();
    // the top drawer slides out later (goal 5), so it stays its own object
    bake(cabinet, [cabinet.userData.drawers[0]]);
    bake(cabinet.userData.drawers[0]);
    cabinet.position.set(2.45, 0, BACK + 0.36);
    cabinet.rotation.y = -0.08;
    scene.add(board, desk, cabinet);
    scene.updateMatrixWorld(true);
    desk.userData.bulb = desk.localToWorld(desk.userData.bulbLocal.clone());
    desk.userData.pool = desk.localToWorld(desk.userData.poolLocal.clone());
    buildLights(scene, desk);

    const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 40);
    const {views, stands} = placeViews(cabinet, desk);
    const walker = createWalker(camera, views, stands);
    const aspect = () => (host.clientWidth || 1) / (host.clientHeight || 1);
    walker.snap("board", aspect());

    const info = {frames: 0, calls: 0, triangles: 0, place: "board", moving: false, progress: 1};
    let queued = false, last = 0;
    const draw = (now) => {

        queued = false;
        const w = host.clientWidth || 1, h = host.clientHeight || 1;
        const size = renderer.getSize(new THREE.Vector2());
        if(size.x !== w || size.y !== h) {

            renderer.setSize(w, h, false);
            if(!walker.state.move)
                walker.snap(walker.state.place, w / h);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();

        }
        // a move advances by the real time since the last frame, at most a tenth of a second
        // (the browser test can hold a move at a point along it, to take its picture)
        const held = walker.state.move && office.holdAt !== null && walker.state.move.time / walker.state.move.duration >= office.holdAt;
        const moving = held || walker.step(Math.min(0.1, last ? (now - last) / 1000 : 0));
        last = moving ? now : 0;
        renderer.render(scene, camera);
        info.frames++;
        info.calls = renderer.info.render.calls;
        info.triangles = renderer.info.render.triangles;
        info.place = walker.state.place;
        info.moving = moving;
        info.progress = walker.state.move ? walker.state.move.time / walker.state.move.duration : 1;
        if(moving && !held)
            render();

    };
    // one frame on the next paint, however many asks come in before it
    const render = () => {

        if(!queued) {

            queued = true;
            requestAnimationFrame(draw);

        }

    };
    const ro = new ResizeObserver(render);
    ro.observe(host);
    render();

    // what a click on the room points at: the cabinet, the desk (with its chair) or the board
    const ray = new THREE.Raycaster();
    const targets = {cabinet, desk, board};
    function pick(x, y) {

        const r = renderer.domElement.getBoundingClientRect();
        ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1), camera);
        const hit = ray.intersectObjects(Object.values(targets), true)[0];
        if(!hit)
            return null;
        for(let o = hit.object; o; o = o.parent)
            for(const [name, t] of Object.entries(targets))
                if(o === t)
                    return name;
        return null;

    }
    const canvas = renderer.domElement;
    // a press during a move finishes it and does nothing else
    canvas.addEventListener("pointerdown", (e) => {

        if(walker.state.move) {

            walker.finish();
            render();
            e.preventDefault();
            canvas.dataset.swallow = "1";

        }

    });
    canvas.addEventListener("click", (e) => {

        if(canvas.dataset.swallow) {

            delete canvas.dataset.swallow;
            return;

        }
        const name = pick(e.clientX, e.clientY);
        if(name)
            onPick?.(name);

    });
    canvas.addEventListener("pointermove", (e) => {

        if(e.pointerType !== "mouse" || walker.state.move)
            return;
        const name = pick(e.clientX, e.clientY);
        canvas.style.cursor = name && name !== walker.state.place && name !== "board" ? "pointer" : "";

    });

    const office = {

        render, info, scene, camera, holdAt: null,
        get place() {

            return walker.state.place;

        },
        get moving() {

            return !!walker.state.move;

        },
        // go to a place: a walk, or a cut when `instant` (reduced motion, opening an address)
        go(name, {instant = false} = {}) {

            if(!views[name] || (name === walker.state.place && !walker.state.move))
                return;
            if(instant)
                walker.snap(name, aspect());
            else
                walker.walk(name, aspect());
            info.place = name;
            info.moving = !instant;
            info.progress = instant ? 1 : 0;
            render();

        },
        finish() {

            office.holdAt = null;
            walker.finish();
            render();

        },
        dispose() {

            ro.disconnect();
            renderer.dispose();
            canvas.remove();

        },

    };
    return office;

}
