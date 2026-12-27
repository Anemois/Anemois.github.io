// The office: renderer, the room's shell, its light, and drawing only when something changes.
// Stations (board, desk, cabinet) build their own objects; this file places them and lights them.

import * as THREE from "../../../lib/three.js";
import { floorTexture, plasterTexture, woodTexture, blindsMask } from "./textures.js";
import { buildBoard, leadMotion, labelAnchor } from "./stations/board.js";
import { buildDesk } from "./stations/desk.js";
import { buildFolder, folderMotion, FOLDER } from "./stations/folder.js";
import { buildCabinet, drawerMotion, drawerCorners, SEARCH } from "./stations/cabinet.js";
import { grey, part, bake } from "./parts.js";
import { fit, createWalker } from "./camera.js";
import { attachPointer } from "./pointer.js";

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
function buildLights(scene, desk, cabinet) {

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

    // a narrow lamp from the ceiling onto the cabinet's top drawers, so their label cards read and
    // an open drawer shows inside; it casts no shadow (the street light is the only one that does)
    const cab = new THREE.SpotLight(0xffffff, 7, 4.5, 0.32, 0.65, 1.3);
    cab.position.copy(cabinet.localToWorld(new THREE.Vector3(-0.45, 2.75, 1.5)));
    cab.target.position.copy(cabinet.localToWorld(new THREE.Vector3(0, 1.12, 0.45)));
    scene.add(cab, cab.target);

    scene.add(new THREE.HemisphereLight(0x9a9a9a, 0x101010, 0.35));
    // a low fill from behind the viewer, so the near floor and desk front read
    const fill = new THREE.PointLight(0xffffff, 9, 12, 2);
    fill.position.set(1.5, 2.6, 4.5);
    scene.add(fill);

}


// where the open folder's spine lies on the blotter, in the desk's own space
const DESK_SPINE = new THREE.Vector3(0.12, 0.776, 0.03);


// how wide a strip of the back wall the board view shows: the whole room when wide, the board when narrow
function boardView(aspect) {

    const pos = new THREE.Vector3(0.3, 1.62, 4.8);
    const dist = pos.z - BACK;
    const span = Math.max(2.8, Math.min(5.2, 3.3 * aspect));
    const halfH = span / 2 / aspect;
    const fov = Math.min(68, THREE.MathUtils.radToDeg(2 * Math.atan(halfH / dist)));
    // on a tall screen, aim a little lower so the desk comes up under the board
    const look = new THREE.Vector3(0, 1.48 - Math.max(0, 1 - aspect) * 0.45, BACK);
    return {pos, look, fov};

}


// the places: the board, the cabinet's top drawer close up, that drawer pulled out seen from above,
// and the desk top from the chair
function placeViews(cabinet, desk) {

    // the cabinet: the top drawer and its label card, seen a little from the room's side
    const cabLook = cabinet.localToWorld(new THREE.Vector3(0, 1.17, 0.34));
    const cabDir = new THREE.Vector3(0.18, -0.22, -1).applyQuaternion(cabinet.quaternion).normalize();
    // the open drawer: leaning over it, looking down into the part pulled out
    const top = cabinet.userData.drawers[0];
    const drawLook = cabinet.localToWorld(new THREE.Vector3(0, top.position.y + 0.02, top.userData.rest + SEARCH.out - 0.24));
    const drawDir = new THREE.Vector3(0.05, -1.7, -1).applyQuaternion(cabinet.quaternion).normalize();
    const drawDirTall = new THREE.Vector3(0.03, -3.2, -1).applyQuaternion(cabinet.quaternion).normalize();
    // the desk: nearly straight down onto the open folder from over the detective's chair; a wide
    // screen sees both pages, a tall one the typed sheet alone, filling it
    const deskLook = desk.localToWorld(DESK_SPINE.clone());
    const sheetLook = desk.localToWorld(DESK_SPINE.clone().add(new THREE.Vector3(FOLDER.w / 2, 0, 0)));
    const deskDir = new THREE.Vector3(0, -5, -1).applyQuaternion(desk.quaternion).normalize();
    return {
        views: {
            board: boardView,
            cabinet: (aspect) => fit(cabLook, cabDir, 0.6, 0.62, 38, aspect),
            // on a tall screen, look more straight down so the drawer's depth fills the height
            drawer: (aspect) => aspect < 1 ? fit(drawLook, drawDirTall, 0.5, 0.6, 38, aspect) : fit(drawLook, drawDir, 0.58, 0.6, 38, aspect),
            desk: (aspect) => aspect < 0.9 ? fit(sheetLook, deskDir, FOLDER.w + 0.01, FOLDER.d + 0.02, 38, aspect) : fit(deskLook, deskDir, FOLDER.w * 2 + 0.14, FOLDER.d + 0.1, 38, aspect),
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
    // the leads stay their own objects, so each can lift off the cork
    const board = buildBoard();
    bake(board, board.userData.leads);
    const motion = leadMotion(board);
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
    buildLights(scene, desk, cabinet);

    const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 40);
    const {views, stands} = placeViews(cabinet, desk);
    const walker = createWalker(camera, views, stands, {drawer: "cabinet"});
    const slide = drawerMotion(cabinet);
    // the case folder, carried from the drawer to the desk
    const folder = buildFolder();
    scene.add(folder);
    const drawerMiddle = () => {

        const c = drawerCorners(cabinet).inside;
        return c[0].clone().add(c[1]).add(c[2]).add(c[3]).multiplyScalar(0.25);

    };
    const carry = folderMotion(folder, {
        camera,
        rest: () => ({pos: desk.localToWorld(DESK_SPINE.clone()), quat: desk.quaternion.clone()}),
        home: () => ({pos: drawerMiddle().add(new THREE.Vector3(0, -0.12, 0)), quat: cabinet.quaternion.clone().multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))))}),
    });
    const aspect = () => (host.clientWidth || 1) / (host.clientHeight || 1);
    walker.snap("board", aspect());

    const deskEye = desk.localToWorld(DESK_SPINE.clone());
    const info = {frames: 0, calls: 0, triangles: 0, place: "board", moving: false, progress: 1, lead: null};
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
        const dt = Math.min(0.1, last ? (now - last) / 1000 : 0);
        const moving = held || walker.step(dt);
        const lifting = motion.step(dt);
        const sliding = slide.step(dt);
        // the folder is carried in step with the camera while it walks (and held with it)
        const carrying = carry.step(held ? 0 : dt, walker.state.move ? walker.state.move.time / walker.state.move.duration : null);
        if(!carrying && moving)
            carry.follow();
        last = moving || lifting || sliding || carrying ? now : 0;
        // leaning over the lamp-lit desk the eye adjusts, so the folder isn't burnt out white
        const near = Math.max(0, Math.min(1, 1 - (camera.position.distanceTo(deskEye) - 0.5) / 1.1));
        renderer.toneMappingExposure = 1.05 - near * 0.78;
        renderer.render(scene, camera);
        info.frames++;
        info.calls = renderer.info.render.calls;
        info.triangles = renderer.info.render.triangles;
        info.place = walker.state.place;
        info.moving = moving;
        info.progress = walker.state.move ? walker.state.move.time / walker.state.move.duration : 1;
        office.onDraw?.();
        for(const f of office.afterDraw)
            f();
        if((moving && !held) || lifting || sliding || carrying)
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

    attachPointer(renderer.domElement, {camera, walker, render, targets: {cabinet, desk, board},
        pick: (name) => onPick?.(name), hover: (id) => office.hover(id),
        // the folder's own motion counts as a move too, and a press finishes everything at once
        busy: () => carry.moving, finish: () => office.finish()});

    const office = {

        render, info, scene, camera, holdAt: null,
        // more things to line up after every frame (the drawer's label field and folders)
        afterDraw: [],
        // the search drawer: open(true/false), rattle(), and how far out it is (0 to 1)
        drawer: {
            open(on) {

                slide.open(on);
                render();

            },
            rattle() {

                slide.rattle();
                render();

            },
            finish() {

                slide.finish();
                render();

            },
            get amount() {

                return slide.amount;

            },
            get moving() {

                return slide.moving;

            },
        },
        // the case folder: take(from) carries it from the drawer to the desk and opens it,
        // put() shuts it and carries it back; open is 0 to 1
        folder: {
            take(from, {instant = false} = {}) {

                carry.take(from, cabinet.quaternion, {instant});
                render();

            },
            put({instant = false} = {}) {

                carry.put({instant});
                render();

            },
            get out() {

                return carry.out;

            },
            get open() {

                return carry.open;

            },
            get moving() {

                return carry.moving;

            },
            // the typed sheet's four corners on the screen, as drawerSpots gives them; "cover" gives
            // the inside of the open front cover instead
            sheetSpots(which = "sheet") {

                const r = renderer.domElement.getBoundingClientRect();
                return (which === "cover" ? carry.coverCorners() : carry.sheetCorners()).map((v) => {

                    const p = v.clone().project(camera);
                    return {x: (p.x + 1) / 2 * r.width, y: (1 - p.y) / 2 * r.height, behind: p.z > 1};

                });

            },
        },
        // a point in the open drawer's top, from its share across (u) and down the screen (v)
        drawerPoint(u, v) {

            const [a, b, c, d] = drawerCorners(cabinet).inside;
            const top = a.clone().lerp(b, u), bottom = d.clone().lerp(c, u);
            return top.lerp(bottom, v);

        },
        // the search drawer's label card and open top, as four screen points each (CSS pixels,
        // clockwise from top left), and whether the drawer's front faces the camera at all
        drawerSpots() {

            const r = renderer.domElement.getBoundingClientRect();
            const toScreen = (v) => {

                const p = v.clone().project(camera);
                return {x: (p.x + 1) / 2 * r.width, y: (1 - p.y) / 2 * r.height, behind: p.z > 1};

            };
            const c = drawerCorners(cabinet);
            return {card: c.card.map(toScreen), inside: c.inside.map(toScreen)};

        },
        // called after every frame, and with the lead id whenever the lifted lead changes
        onDraw: null, onHover: null,
        // lift one lead (by id), or drop them all with null
        hover(id) {

            if(id === motion.current)
                return;
            motion.set(id);
            info.lead = id;
            office.onHover?.(id);
            render();

        },
        // where each lead's label goes on the screen, in CSS pixels, and how big the board is there
        leadSpots() {

            const r = renderer.domElement.getBoundingClientRect();
            const toScreen = (v) => {

                const p = board.localToWorld(v.clone()).project(camera);
                return {x: (p.x + 1) / 2 * r.width, y: (1 - p.y) / 2 * r.height};

            };
            const metre = toScreen(new THREE.Vector3(1, 0, 0.05)).x - toScreen(new THREE.Vector3(0, 0, 0.05)).x;
            return board.userData.leads.map((p) => ({id: p.userData.lead, ...toScreen(labelAnchor(p)), tilt: p.userData.tilt, metre}));

        },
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
            slide.finish();
            carry.finish();
            render();

        },
        dispose() {

            ro.disconnect();
            renderer.dispose();
            renderer.domElement.remove();

        },

    };
    return office;

}
