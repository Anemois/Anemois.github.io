// The room's air: dust drifting in the lamp light and the street light, a thread of smoke from the
// cigarette in the desk's ashtray, the blinds' shadow sliding when a car passes, and film grain over
// the picture (not over the papers). It is the one thing drawn without a change: at most 30 frames a
// second, only while the tab is visible and at the board, and it settles after 20 s without input.
// With reduced motion it stands still; on a machine too slow to draw it lightly it stops.

import * as THREE from "../../../lib/three.js";
import { W, BACK } from "./shell.js";

const DUST = 150, PUFFS = 18;
const ADDITIVE = 2;                     // THREE.AdditiveBlending
const FRAME = 1000 / 30;
const SETTLE = 20000;
const SMOKE_LIFE = 5.2;


// a soft round dot, white in the middle
function dotTexture(size, soft) {

    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d");
    const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(soft, "rgba(255,255,255,0.35)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, size, size);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;

}


// a little seeded random, so the air looks the same on every load
function seeded(seed) {

    let s = seed;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;

}


// instanced quads that face the camera, added without depth writes so they glow on the dark
function glowMesh(count, size, map, scene) {

    const mat = new THREE.MeshBasicMaterial({map, transparent: true, depthWrite: false, blending: ADDITIVE, fog: false});
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(size, size), mat, count);
    mesh.frustumCulled = false;
    mesh.renderOrder = 5;
    for(let i = 0; i < count; i++)
        mesh.setColorAt(i, new THREE.Color(0, 0, 0));
    scene.add(mesh);
    return mesh;

}


// the film grain: a tile of noise over the canvas, shifted a few times a second while the air moves
function grainLayer(host) {

    const c = document.createElement("canvas");
    c.width = c.height = 160;
    const g = c.getContext("2d");
    const img = g.createImageData(160, 160);
    const rand = seeded(7);
    for(let i = 0; i < img.data.length; i += 4) {

        const v = 128 + (rand() - 0.5) * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;

    }
    g.putImageData(img, 0, 0);
    const layer = document.createElement("div");
    layer.className = "air-grain";
    layer.setAttribute("aria-hidden", "true");
    layer.style.backgroundImage = `url(${c.toDataURL()})`;
    host.appendChild(layer);
    return layer;

}


export function createAir({scene, camera, desk, street, host, reduced, place}) {

    const rand = seeded(1931);
    const grain = grainLayer(host);

    // dust: half in the desk lamp's cone, half in the street light's shaft across the back of the room
    const bulb = desk.userData.bulb.clone();
    const pool = desk.userData.pool.clone();
    const dust = glowMesh(DUST, 0.007, dotTexture(32, 0.4), scene);
    const motes = [];
    for(let i = 0; i < DUST; i++) {

        const lamp = i % 2 === 0;
        let p;
        if(lamp) {

            // somewhere in the cone between the bulb and its pool, wider at the foot
            const t = 0.15 + rand() * 0.85;
            const r = 0.04 + t * 0.32 * Math.sqrt(rand());
            const a = rand() * Math.PI * 2;
            p = bulb.clone().lerp(pool, t).add(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));

        }
        else
            p = new THREE.Vector3(-W / 2 + 0.6 + rand() * 4.6, 0.9 + rand() * 1.8, BACK + 0.4 + rand() * 2.6);
        motes.push({base: p, lamp, phase: rand() * 100, speed: 0.4 + rand() * 0.8, glow: lamp ? 0.55 + rand() * 0.45 : 0.18 + rand() * 0.3});

    }

    // smoke: puffs rise off the cigarette's tip, widen, curl and fade
    const tip = desk.localToWorld(new THREE.Vector3(-0.535, 0.795, -0.18));
    const smoke = glowMesh(PUFFS, 1, dotTexture(64, 0.25), scene);
    const puffs = Array.from({length: PUFFS}, (_, i) => ({age: i / PUFFS * SMOKE_LIFE, spin: rand() * 6, drift: rand() - 0.5}));

    // the street light's rest; a passing car slides it along the window and brightens it a little
    const rest = {pos: street.position.clone(), power: street.intensity};
    let pass = null, nextPass = 6 + rand() * 6;

    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), col = new THREE.Color();
    const state = {clock: 0, lastInput: performance.now(), at: 0, active: false, slow: false, force: false, cost: 0, draw: 0, samples: 0, passes: 0};

    // place every mote and puff for the air's own clock
    function lay(t) {

        q.copy(camera.quaternion);
        for(let i = 0; i < DUST; i++) {

            const d = motes[i];
            const k = t * d.speed + d.phase;
            // a slow wander, the lamp's motes rising a little in its warmth
            v.set(Math.sin(k * 0.31) * 0.05, Math.sin(k * 0.17) * 0.04 + (d.lamp ? ((k * 0.004) % 0.08) : 0), Math.cos(k * 0.23) * 0.05);
            v.add(d.base);
            // a mote catches the light now and then, as it turns
            const twinkle = 0.65 + 0.35 * Math.sin(k * 1.7);
            m.compose(v, q, s.setScalar(1));
            dust.setMatrixAt(i, m);
            dust.setColorAt(i, col.setScalar(d.glow * twinkle));

        }
        dust.instanceMatrix.needsUpdate = true;
        dust.instanceColor.needsUpdate = true;
        for(let i = 0; i < PUFFS; i++) {

            const p = puffs[i];
            const age = (p.age + t) % SMOKE_LIFE;
            const u = age / SMOKE_LIFE;
            // a thin rising thread that curls and spreads as it climbs
            v.set(Math.sin(u * 5 + p.spin) * 0.03 * u + p.drift * 0.05 * u * u, u * 0.42, Math.cos(u * 4 + p.spin) * 0.02 * u).add(tip);
            const size = 0.018 + u * 0.11;
            m.compose(v, q, s.setScalar(size));
            smoke.setMatrixAt(i, m);
            // fades in off the tip, thins out as it rises
            const a = Math.min(1, u * 6) * (1 - u) * (1 - u) * 0.16;
            smoke.setColorAt(i, col.setScalar(a));

        }
        smoke.instanceMatrix.needsUpdate = true;
        smoke.instanceColor.needsUpdate = true;

    }


    // a car passes: the slats' shadow slides across the back wall and back to rest
    function drive(dt) {

        if(!pass) {

            nextPass -= dt;
            if(nextPass > 0)
                return;
            pass = {t: 0, dir: rand() < 0.5 ? -1 : 1, time: 2.4 + rand() * 1.2};
            state.passes++;

        }
        pass.t += dt;
        const u = Math.min(1, pass.t / pass.time);
        // the light sweeps along the window and swells as the car comes level
        street.position.copy(rest.pos).add(v.set(0, 0, pass.dir * (u - 0.5) * 3.2));
        street.intensity = rest.power * (1 + 0.35 * Math.sin(Math.PI * u));
        if(u >= 1) {

            pass = null;
            nextPass = 9 + rand() * 12;
            settleLight();

        }

    }


    function settleLight() {

        street.position.copy(rest.pos);
        street.intensity = rest.power;

    }


    // whether the air moves now: tab visible, the board or a walk (no paper open), input in the last
    // 20 s, not reduced motion, and not on a machine too slow to draw it
    function live(now) {

        return !reduced() && !document.hidden && (state.force || (!state.slow && place() === "board" && now - state.lastInput < SETTLE));

    }


    lay(0);
    grain.classList.toggle("still", reduced());
    const air = {
        state,
        // moves the air on by `now`; true while it keeps moving and wants another frame
        step(now) {

            const on = live(now);
            const gap = now - state.at;
            const dt = state.active && on ? Math.min(0.1, gap / 1000) : 0;
            // the time between the air's own frames: past 100 ms on average (under 10 a second), the
            // machine is too slow for it and it stops for this visit (the draw call alone can't tell,
            // since the GPU works after it returns)
            if(state.active && on && !state.force) {

                state.cost = state.samples ? state.cost * 0.8 + gap * 0.2 : gap;
                state.samples++;
                if(state.samples > 8 && state.cost > 100)
                    state.slow = true;

            }
            state.at = now;
            if(on) {

                const t0 = performance.now();
                state.clock += dt;
                lay(state.clock);
                drive(dt);
                state.stepMs = performance.now() - t0;

            }
            else if(state.active) {

                // settling: the light back to rest, and the grain stops
                pass = null;
                settleLight();

            }
            state.active = on;
            grain.classList.toggle("moving", on);
            return on;

        },
        // the time one air frame takes to draw, for the browser test
        measure(ms) {

            state.draw = ms;

        },
        // input: another 20 s of air; true when the air would move now
        wake() {

            state.lastInput = performance.now();
            return live(state.lastInput);

        },
        get frame() {

            return FRAME;

        },
    };
    return air;

}
