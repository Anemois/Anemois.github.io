// The office: renderer, the room's shell, its light, and drawing only when something changes.
// Stations (board, desk, cabinet) build their own objects; this file places them and lights them.

import * as THREE from "../../../lib/three.js";
import { buildShell, BACK, W, FRONT } from "./shell.js";
import { buildLights } from "./lights.js";
import { buildBoard, boardShape, leadMotion, labelAnchor } from "./stations/board.js";
import { buildDesk } from "./stations/desk.js";
import { buildFolder, folderMotion, standing, FOLDER } from "./stations/folder.js";
import { buildCabinet, drawerMotion, drawerCorners, SEARCH } from "./stations/cabinet.js";
import { buildLineup, lineupView } from "./stations/lineup.js";
import { lineupMotion } from "./stations/linemotion.js";
import { buildProjectorWall, projectorView, projectorCorners } from "./stations/projector.js";
import { buildTable, tableMotion, tableView, mapPoint, MAP_W, MAP_H, TOP, BULB } from "./stations/table.js";
import { buildShelf, shelfMotion, shelfView, CLIP } from "./stations/shelf.js";
import { buildBag, printBag } from "./stations/bag.js";
import { buildWire, wireView, wireCorners, STRIP } from "./stations/wire.js";
import { buildWanted, wantedView, wantedCorners, PAPERS } from "./stations/wanted.js";
import { buildCases } from "./stations/cases.js";
import { buildTypewriter, typewriterView, typewriterCorners } from "./stations/typewriter.js";
import { TYPES, TIERS } from "../data/items.js";
import { bake } from "./parts.js";
import { fit, createWalker } from "./camera.js";
import { attachPointer } from "./pointer.js";
import { createAir } from "./air.js";


// where the open folder's spine lies on the blotter, in the desk's own space
const DESK_SPINE = new THREE.Vector3(0.12, 0.776, 0.03);


// how wide a strip of the back wall the board view shows: the whole room when wide, the board when narrow
function boardView(aspect) {

    // a phone: the standing board fills the width, seen from a little higher, so the rack of open cases on
    // the desk stands under it (4 m of wall from top to bottom holds both)
    if(boardShape(aspect) === "tall") {

        const eye = new THREE.Vector3(0.12, 1.95, 4.8), tall = Math.max(4, 1.86 / aspect);
        return {pos: eye, look: new THREE.Vector3(0, 1.2, BACK), fov: THREE.MathUtils.radToDeg(2 * Math.atan(tall / 2 / (eye.z - BACK)))};

    }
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
// the desk top from the chair, and the line-up on the right wall
function placeViews(cabinet, desk, lineup, projector, table, shelf, shelfFocus, wire, wanted, typewriter) {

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
            lineup: lineupView(lineup),
            projector: projectorView(projector),
            table: tableView(table, fit),
            shelf: shelfView(shelf, shelfFocus),
            wire: wireView(wire),
            wanted: wantedView(wanted),
            typewriter: typewriterView(typewriter),
        },
        // where a person stands before leaning in: in front of the cabinet, beside the chair
        stands: {
            cabinet: cabinet.localToWorld(new THREE.Vector3(-0.35, 1.62, 1.7)),
            desk: desk.localToWorld(new THREE.Vector3(-1.15, 1.62, 0.75)),
            lineup: lineup.localToWorld(new THREE.Vector3(0.3, 1.6, 3.6)),
            projector: projector.localToWorld(new THREE.Vector3(0.4, 1.6, 3.4)),
            table: table.localToWorld(new THREE.Vector3(0.2, 1.6, 1.5)),
            shelf: shelf.localToWorld(new THREE.Vector3(0, 1.6, 3.4)),
            wire: wire.localToWorld(new THREE.Vector3(0.1, 1.6, 2.2)),
            wanted: wanted.localToWorld(new THREE.Vector3(0.3, 1.6, 4.3)),
            typewriter: typewriter.localToWorld(new THREE.Vector3(0, 1.6, 1.6)),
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
    const board = buildBoard(boardShape((host.clientWidth || 1) / (host.clientHeight || 1)));
    const motion = leadMotion(board);
    board.position.z = BACK + 0.02;
    const desk = bake(buildDesk());
    // the desk stands in the middle of the room, its drawers toward the board, so you face it as a
    // visitor would; it sits low enough in the view to leave the board clear
    desk.position.set(0.2, 0, 1.05);
    desk.rotation.y = Math.PI + 0.06;
    // the rack of open cases on the desk, its front to the room
    const cases = buildCases();
    cases.root.position.y = 0.772;
    cases.root.rotation.y = Math.PI;
    desk.add(cases.root);
    const cabinet = buildCabinet();
    // the top drawer slides out later (goal 5), so it stays its own object
    bake(cabinet, [cabinet.userData.drawers[0]]);
    bake(cabinet.userData.drawers[0]);
    cabinet.position.set(2.45, 0, BACK + 0.36);
    cabinet.rotation.y = -0.08;
    // the line-up stands along the right wall, clear of the desk, facing into the room
    const lineup = buildLineup();
    lineup.position.set(W / 2, 0, 3.55);
    lineup.rotation.y = -Math.PI / 2;
    // the projector's screen hangs on the left wall, past the window, its rack under it
    const projector = buildProjectorWall();
    projector.position.set(-W / 2, 0, 2.2);
    projector.rotation.y = Math.PI / 2;
    // the map table stands in the near left corner, behind you as you face the board, under its own lamp
    const table = buildTable();
    bake(table, table.userData.keep);
    table.position.set(-1.75, 0, 4.45);
    const pieces = tableMotion(table);
    // the evidence shelf stands against the right wall between the cabinet and the line-up
    const shelf = buildShelf();
    bake(shelf, shelf.userData.keep);
    // (far enough from the line-up's end post, which would hide the last bags)
    shelf.position.set(W / 2 - 0.02, 0, -0.72);
    shelf.rotation.y = -Math.PI / 2;
    const evidence = shelfMotion(shelf, {types: TYPES, tiers: TIERS.map((t) => ({...t, label: t.label + " souls"}))});
    // which bay the camera frames at the shelf: null for the whole rack (a phone always frames one)
    let shelfBay = null;
    // the wire's side table stands against the left wall, between the window and the projector
    const wire = buildWire();
    wire.position.set(-W / 2 + 0.01, 0, -0.3);
    wire.rotation.y = Math.PI / 2;
    // the wanted posters paper the back wall left of the board
    const wanted = buildWanted();
    wanted.position.set(-2.62, 0, BACK + 0.01);
    // the typing stand against the front wall, right of the door side, facing the board
    const typewriter = buildTypewriter();
    typewriter.position.set(1.95, 0, FRONT - 0.02);
    typewriter.rotation.y = Math.PI;
    scene.add(board, desk, cabinet, lineup, projector, table, shelf, wire, wanted, typewriter);
    scene.updateMatrixWorld(true);
    desk.userData.bulb = desk.localToWorld(desk.userData.bulbLocal.clone());
    desk.userData.pool = desk.localToWorld(desk.userData.poolLocal.clone());
    const lights = buildLights(scene, desk, cabinet);
    const fillLight = lights.fill.intensity;
    // the table's hanging lamp: a wide pool straight down onto the map, without shadows (the pieces
    // carry their own soft shadow under them)
    const hanging = new THREE.SpotLight(0xffffff, 8, 3.4, 0.75, 0.55, 1);
    hanging.position.copy(table.localToWorld(BULB.clone()));
    hanging.target.position.copy(table.localToWorld(new THREE.Vector3(0, TOP.y, 0)));
    scene.add(hanging, hanging.target);
    // the evidence store's own hard lamp over the rack, without shadows
    // a narrower, harder pool than before, so the rack's edges fall into shadow
    const store = new THREE.SpotLight(0xffffff, 12, 5.5, 0.66, 0.7, 1.1);
    store.position.copy(shelf.localToWorld(new THREE.Vector3(0, 3.0, 1.7)));
    store.target.position.copy(shelf.localToWorld(new THREE.Vector3(0, 1.0, 0.2)));
    scene.add(store, store.target);
    // the picture lamp over the wanted wall, without shadows
    const poster = new THREE.SpotLight(0xffffff, 4, 3.6, 1.0, 0.75, 1);
    poster.position.copy(wanted.localToWorld(wanted.userData.lamp.from.clone()));
    poster.target.position.copy(wanted.localToWorld(wanted.userData.lamp.to.clone()));
    scene.add(poster, poster.target);

    const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 40);
    const {views, stands} = placeViews(cabinet, desk, lineup, projector, table, shelf, () => shelfBay, wire, wanted, typewriter);
    const walker = createWalker(camera, views, stands, {drawer: "cabinet"});
    const slide = drawerMotion(cabinet);
    const line = lineupMotion(lineup, {camera, render: () => render()});
    // the case folder, carried from the drawer or the line-up to the desk
    const folder = buildFolder();
    scene.add(folder);
    // an item's evidence bag rides beside the folder (on its open cover on the desk), long side up
    // while it leaves the shelf; `bagged`: the shelf's bag that is out, or -1
    const carried = buildBag();
    carried.rotation.y = -Math.PI / 2;
    carried.position.set(-FOLDER.w / 2, 0.006, 0);
    folder.add(carried);
    let bagged = -1;
    // the open case whose folder is out of the rack, or -1
    let caseOut = -1;
    const drawerMiddle = () => {

        const c = drawerCorners(cabinet).inside;
        return c[0].clone().add(c[1]).add(c[2]).add(c[3]).multiplyScalar(0.25);

    };
    const carry = folderMotion(folder, {camera, rest: () => ({pos: desk.localToWorld(DESK_SPINE.clone()), quat: desk.quaternion.clone()})});
    // where a file is kept: in the hands of the hero at the line-up, or standing in the drawer (at
    // world point `from`, or in its middle)
    const kept = (home, from) => home === "line" ? [line.handing, {lift: 0}]
        : home === "shelf" ? [() => standing(from || shelf.localToWorld(new THREE.Vector3(0, 1.4, 0.4)), shelf.quaternion), {lift: 0.05}]
        : home === "cases" ? [() => standing(cases.middle(Math.max(0, caseOut)), cases.root.getWorldQuaternion(new THREE.Quaternion())), {lift: 0.16}]
        : home === "projector" ? [() => standing(projectorCorners(projector).reel.clone().add(new THREE.Vector3(0, -0.25, 0)), projector.quaternion), {lift: 0.1}]
        : [() => standing(from || drawerMiddle().add(new THREE.Vector3(0, -0.12, 0)), cabinet.quaternion), {lift: 0.32}];
    const aspect = () => (host.clientWidth || 1) / (host.clientHeight || 1);
    walker.snap("board", aspect());

    const deskEye = desk.localToWorld(DESK_SPINE.clone());
    const info = {frames: 0, airFrames: 0, calls: 0, triangles: 0, place: "board", moving: false, progress: 1, lead: null};
    const stillAir = matchMedia("(prefers-reduced-motion: reduce)");
    // the air moves on its own clock; its frames are counted apart, so "at rest" still means nothing else moves
    const air = createAir({scene, camera, desk, street: lights.street, host, reduced: () => stillAir.matches,
        place: () => walker.state.place});
    let queued = false, asked = false, airTimer = 0, last = 0;
    const draw = (now) => {

        queued = false;
        const real = asked;
        asked = false;
        const w = host.clientWidth || 1, h = host.clientHeight || 1;
        const size = renderer.getSize(new THREE.Vector2());
        if(size.x !== w || size.y !== h) {

            renderer.setSize(w, h, false);
            cases.size(boardShape(w / h) === "tall" ? "phone" : w / h < 0.9 ? "tall" : "wide");
            board.userData.shape(boardShape(w / h));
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
        // the bag rises off the cover while it swings open, and the folder shows only once it is in hand
        if(carried.visible) {

            carried.position.y = 0.006 + 0.09 * Math.sin(Math.PI * Math.min(1, carry.openness));
            for(const c of folder.children)
                if(c !== carried)
                    c.visible = carry.travel > 0.22;

        }
        if(bagged >= 0 && !carry.out) {

            evidence.hide(-1);
            bagged = -1;
            for(const c of folder.children)
                c.visible = c !== carried;

        }
        // the case's folder stands in the rack again once it is carried back
        if(caseOut >= 0 && !carry.out) {

            caseOut = -1;
            cases.hide(-1);

        }
        const casing = cases.step(dt);
        const shuffling = line.step(dt);
        const running = projector.userData.step(dt);
        const placing = pieces.step(dt);
        const bagging = evidence.step(dt);
        const feeding = wire.userData.step(dt);
        const flapping = wanted.userData.step(dt);
        const typing = typewriter.userData.step(dt);
        office.onTick?.({typing, running, feeding});
        // whoever stepped forward holds their file until it is taken, and again once it is back
        if(line.offering)
            carry.hold(line.handing);
        else
            carry.drop();
        // the line-up is lit by its own hard lamp alone
        lights.fill.intensity = fillLight * (1 - 0.9 * line.state.light);
        last = moving || lifting || sliding || carrying || shuffling || running || placing || bagging || feeding || flapping || typing || casing ? now : 0;
        // leaning over the lamp-lit desk the eye adjusts, so the folder isn't burnt out white
        const near = Math.max(0, Math.min(1, 1 - (camera.position.distanceTo(deskEye) - 0.5) / 1.1));
        renderer.toneMappingExposure = 1.05 - near * 0.78;
        const airing = air.step(now);
        const busy = !!last;
        const t0 = performance.now();
        renderer.render(scene, camera);
        if(real || busy)
            info.frames++;
        else {

            info.airFrames++;
            air.measure(performance.now() - t0);

        }
        info.air = airing;
        info.calls = renderer.info.render.calls;
        info.triangles = renderer.info.render.triangles;
        info.place = walker.state.place;
        info.moving = moving;
        info.progress = walker.state.move ? walker.state.move.time / walker.state.move.duration : 1;
        office.onDraw?.();
        for(const f of office.afterDraw)
            f();
        if((moving && !held) || lifting || sliding || (carrying && !held) || shuffling || running || placing || bagging || feeding || flapping || typing || casing)
            render();
        else if(airing && !airTimer)
            airTimer = setTimeout(breathe, Math.max(0, air.frame - (performance.now() - now)));

    };
    // one frame on the next paint, however many asks come in before it
    const render = () => {

        asked = true;
        if(!queued) {

            queued = true;
            requestAnimationFrame(draw);

        }

    };
    // the air's own frame, at most 30 a second
    const breathe = () => {

        airTimer = 0;
        if(!queued) {

            queued = true;
            requestAnimationFrame(draw);

        }

    };
    // input or the tab coming back wakes the air for another 20 s
    const wake = () => {

        if(air.wake() && !airTimer && !queued)
            breathe();

    };
    for(const type of ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"])
        window.addEventListener(type, wake, {passive: true});
    document.addEventListener("visibilitychange", wake);
    const ro = new ResizeObserver(render);
    ro.observe(host);
    render();

    attachPointer(renderer.domElement, {camera, walker, render, targets: {cabinet, desk, board, lineup, projector, table, shelf, wire, wanted, typewriter},
        pick: (name) => onPick?.(name), hover: (id) => office.hover(id),
        // the folder's own motion counts as a move too, and a press finishes everything at once
        busy: () => carry.moving || line.moving, finish: () => office.finish()});

    // an item's bag goes with the folder (its place on the shelf left empty); any other file has none
    function carryBag(home, bag) {

        for(const c of folder.children)
            c.visible = c !== carried;
        carried.visible = home === "shelf";
        if(!carried.visible)
            return;
        printBag(carried, bag || {name: ""});
        if(bag?.i != null && bag.i !== bagged) {

            evidence.hide(bag.i);
            bagged = bag.i;

        }

    }

    // a folder carried from the rack leaves its place there empty; one from elsewhere doesn't
    function fromRack(home, i) {

        caseOut = home === "cases" ? i ?? caseOut : -1;
        cases.hide(caseOut);

    }

    // a point in the room on the screen, in CSS pixels
    const toScreen = (v) => {

        const r = renderer.domElement.getBoundingClientRect();
        const p = v.clone().project(camera);
        return {x: (p.x + 1) / 2 * r.width, y: (1 - p.y) / 2 * r.height, behind: p.z > 1};

    };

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
        // the line-up: who stands where, the light, the clipboard (stations/lineup.js), and points
        // of it on the screen
        line,
        // the projector's screen, its rack's front and the two shelves, on the screen
        projectorSpots() {

            const c = projectorCorners(projector);
            return {screen: c.screen.map(toScreen), rack: c.rack.map(toScreen), shelves: c.shelves.map(toScreen), reel: toScreen(c.reel)};

        },
        // the evidence shelf: set(bags) stands them, point(i) lifts one, light(fn) dims the ones left
        // out, frame(bay) turns the camera to one bay (null: the whole rack), spots() puts each bag's
        // front and the rack's signs on the screen
        shelf: {
            set(list) {

                evidence.set(list);
                render();

            },
            point(i, instant) {

                evidence.point(i, instant);
                render();

            },
            light(on) {

                evidence.light(on);
                render();

            },
            frame(bay, {instant = false} = {}) {

                if(bay === shelfBay)
                    return;
                shelfBay = bay;
                if(walker.state.place !== "shelf")
                    return;
                if(instant)
                    walker.snap("shelf", aspect());
                else {

                    walker.walk("shelf", aspect());
                    info.moving = true;

                }
                render();

            },
            get bay() {

                return shelfBay;

            },
            // bag i's place for the folder that carries it away (a world point), or null
            from(i) {

                const m = evidence.middle(i);
                return m ? shelf.localToWorld(new THREE.Vector3(m[0], m[1] + 0.12, m[2])) : null;

            },
            get out() {

                return bagged;

            },
            get pointed() {

                return evidence.pointed;

            },
            get moving() {

                return evidence.moving;

            },
            spots() {

                const at = (v) => toScreen(shelf.localToWorld(new THREE.Vector3(...v)));
                return {
                    bags: Array.from({length: evidence.count}, (_, i) => evidence.corners(i).map(at)),
                    rack: [[-1.6, 2.3, 0.42], [1.6, 2.3, 0.42], [1.6, 0, 0.42], [-1.6, 0, 0.42]].map(at),
                    clip: [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => at([CLIP.x + sx * CLIP.w / 2, CLIP.y + sy * CLIP.h / 2, 0.03])),
                };

            },
        },
        // the open cases on the desk: set(n, out) stands n folders (`out`: the one being read), point(i)
        // lifts one, spots() puts each folder's strip and the rack's front on the screen
        cases: {
            set(n, out = -1) {

                if(caseOut >= 0)
                    caseOut = out;
                cases.set(n);
                cases.hide(caseOut);
                render();

            },
            point(i) {

                cases.point(i);
                render();

            },
            get slots() {

                return cases.slots;

            },
            spots() {

                return {folders: Array.from({length: cases.count}, (_, i) => cases.corners(i).map(toScreen)), lip: cases.lip().map(toScreen)};

            },
        },
        // the wire: feed() brings the paper in (the strip grows out of the slot, the roll turns);
        // spots(share) puts the strip from its slot up to `share` of its height, the keys and the telephone on the screen
        wire: {
            feed() {

                wire.userData.feed();
                render();

            },
            spots(share = 1) {

                const c = wireCorners(wire, STRIP.y0 + share * (STRIP.y1 - STRIP.y0));
                return {strip: c.strip.map(toScreen), keys: c.keys.map(toScreen), phone: toScreen(c.phone)};

            },
        },
        // the typewriter: feed() returns the carriage, rolls the sheet in and types along; spots(share)
        // puts the sheet (its lower `share`) and the copy holder's top slip on the screen
        typewriter: {
            feed() {

                typewriter.userData.feed();
                render();

            },
            stop() {

                typewriter.userData.stop();
                render();

            },
            get feeding() {

                return typewriter.userData.feeding();

            },
            spots(share = 1) {

                const c = typewriterCorners(typewriter, share);
                return {sheet: c.sheet.map(toScreen), pile: c.pile.map(toScreen)};

            },
        },
        // the wanted wall: flap() swings the posters on their pins (the ladder changed); spots() puts
        // each paper's corners on the screen, the nine posters then the list
        wanted: {
            flap() {

                wanted.userData.flap();
                render();

            },
            get flapping() {

                return wanted.userData.flapping;

            },
            spots() {

                return PAPERS.map((_, i) => wantedCorners(wanted, i).map(toScreen));

            },
            // the middle of paper i, a little off the wall (a world point), for the folder taken from it
            point(i) {

                const p = PAPERS[i];
                return wanted.localToWorld(new THREE.Vector3(p.x, p.y, 0.12));

            },
        },
        // a film runs: the projector's reels turn and its beam brightens for a moment (stop: at once)
        projector: {
            run() {

                projector.userData.run();
                render();

            },
            stop() {

                projector.userData.stop();
                render();

            },
        },
        // the map table: pieces.set(list) places the pieces ({team, label, x, y, dead}), pieces.hold(i)
        // lifts one, pieces.pick(i) rings one; ink(marks, fallen) redraws the map; at(x, y) is the map
        // point under a screen point (null off the map); spot(x, y) a map point on the screen
        table: {
            pieces: {
                set(list, how) {

                    pieces.set(list, how);
                    render();

                },
                hold(i) {

                    pieces.hold(i);

                },
                pick(i) {

                    pieces.pick(i);
                    render();

                },
            },
            ink(marks, fallen) {

                table.userData.map.userData.redraw(marks, fallen);
                render();

            },
            at(x, y) {

                const r = renderer.domElement.getBoundingClientRect();
                const ray = new THREE.Vector3((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1, 0.5).unproject(camera).sub(camera.position).normalize();
                const h = table.localToWorld(new THREE.Vector3(0, TOP.y + 0.008, 0)).y;
                if(Math.abs(ray.y) < 1e-6)
                    return null;
                const k = (h - camera.position.y) / ray.y;
                if(k <= 0)
                    return null;
                const p = table.worldToLocal(camera.position.clone().addScaledVector(ray, k));
                const mx = p.x / MAP_W + 0.5, my = (p.z + MAP_H / 2) / MAP_W;
                return {x: mx, y: my, inside: mx >= 0 && mx <= 1 && my >= 0 && my <= MAP_H / MAP_W};

            },
            spot(x, y, lift = 0) {

                return toScreen(table.localToWorld(mapPoint(x, y, lift)));

            },
            // the map's four corners on the screen, clockwise from the far left
            corners() {

                return [[0, 0], [1, 0], [1, MAP_H / MAP_W], [0, MAP_H / MAP_W]].map(([x, y]) => toScreen(table.localToWorld(mapPoint(x, y))));

            },
        },
        screen(points) {

            return points.map(toScreen);

        },
        // the case folder: take(from) carries it from its home (the "cabinet" or the "line") to the
        // desk and opens it, swap() opens another in its place, put() shuts it and carries it back;
        // open is 0 to 1
        folder: {
            // `place`: which open case it is, when its home is the rack ("cases")
            take(from, {instant = false, home = "cabinet", bag = null, place} = {}) {

                carryBag(home, bag);
                fromRack(home, place);
                const [start, how] = kept(home, from);
                carry.take(start, {instant, ...how});
                render();

            },
            swap({instant = false, home = "cabinet", bag = null} = {}) {

                carryBag(home, bag);
                fromRack(home);
                const [start, how] = kept(home, bag?.from);
                carry.swap(start, {instant, ...how});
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

                return (which === "cover" ? carry.coverCorners() : carry.sheetCorners()).map(toScreen);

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

            const spot = (v) => {

                const {x, y} = toScreen(board.localToWorld(v.clone()));
                return {x, y};

            };
            const metre = spot(new THREE.Vector3(1, 0, 0.05)).x - spot(new THREE.Vector3(0, 0, 0.05)).x;
            return board.userData.leads.map((p) => ({id: p.userData.lead, ...spot(labelAnchor(p)), tilt: p.userData.tilt, metre}));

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
            office.onGo?.(name);
            render();

        },
        finish() {

            office.holdAt = null;
            walker.finish();
            slide.finish();
            carry.finish();
            line.finish();
            projector.userData.stop();
            wire.userData.stop();
            wanted.userData.stop();
            typewriter.userData.stop();
            pieces.finish();
            evidence.finish();
            render();

        },
        // the room's air (air.js): the test can force it on and read its state
        air: air.state,
        wakeAir: wake,
        dispose() {

            ro.disconnect();
            clearTimeout(airTimer);
            renderer.dispose();
            renderer.domElement.remove();

        },

    };
    return office;

}
