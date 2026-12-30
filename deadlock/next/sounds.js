// The room's sounds, all made here in code (lib/sound.js; no files, nobody else's work): rain on the window, steps on the way to another place,
// and what one finds there: a drawer, paper, the projector's motor. Quiet, and only once someone has pressed the switch (air.js).

import { createSound } from "../../lib/sound.js";
import { placeFromHash } from "./address.js";

// how loud the rain is by the window (the board, the wanted wall) and further in
const RAIN = { near: 0.85, far: 0.4 };
const SECONDS = 6, SEAM = 0.5;


// rain: a soft rush, and single drops on the pane, each a short ring of its own pitch. The end runs over into the beginning, so nobody hears it turn round
export function rainOf(ctx) {

    const rate = ctx.sampleRate, n = Math.floor(rate * SECONDS), seam = Math.floor(rate * SEAM), long = n + seam, buffer = ctx.createBuffer(2, n, rate);
    for(let side = 0; side < 2; side++) {

        const all = new Float32Array(long), out = buffer.getChannelData(side);
        for(let i = 0, slow = 0, fast = 0; i < long; i++) {

            const white = Math.random() * 2 - 1;
            slow += (white - slow) * 0.02;
            fast += (white - fast) * 0.25;
            all[i] = (fast - slow) * 0.09 + slow * 0.35;

        }
        for(let k = 0; k < SECONDS * 26; k++) {

            const at = Math.floor(Math.random() * (long - rate * 0.03)), pitch = 1400 + Math.random() * 3200, loud = 0.02 + 0.10 * Math.random() ** 4;
            for(let i = 0; i < rate * 0.02; i++)
                all[at + i] += loud * Math.exp(-i / rate * 320) * Math.sin(2 * Math.PI * pitch * i / rate);

        }
        for(let i = 0; i < n; i++)
            out[i] = i < seam ? all[i] * Math.sqrt(i / seam) + all[n + i] * Math.sqrt(1 - i / seam) : all[i];

    }
    return buffer;

}


const STEP = (v) => v.noise({ type: "lowpass", freq: 240, to: 90, q: 1.2, time: 0.11, gain: 1.8 }).noise({ type: "bandpass", freq: 1500, q: 1, time: 0.02, gain: 0.08 });
// one sheet, taken up or laid down: two short rustles
const PAPER = (v) => v.noise({ type: "highpass", freq: 2400, to: 4600, time: 0.13, attack: 0.03, gain: 0.08 }).noise({ type: "bandpass", freq: 3400, q: 0.7, time: 0.09, attack: 0.01, gain: 0.1, delay: 0.12 });
export const SOUNDS = {
    step: STEP,
    paper: PAPER,
    // a folder on wood
    folder: (v) => PAPER(v).noise({ type: "lowpass", freq: 320, to: 110, time: 0.1, gain: 0.8, delay: 0.2 }),
    // steel on its runners, and the stop at the end
    drawer: (v) => v.noise({ type: "bandpass", freq: 420, to: 760, q: 1.6, time: 0.42, attack: 0.08, gain: 0.16, curve: "line" }).noise({ type: "lowpass", freq: 500, to: 120, time: 0.12, gain: 0.35, delay: 0.46 }).tone({ type: "triangle", freq: 310, to: 290, time: 0.16, gain: 0.03, delay: 0.46 }),
    steel: (v) => v.tone({ type: "triangle", freq: 840, to: 820, time: 0.22, gain: 0.06 }).tone({ freq: 1970, time: 0.12, gain: 0.03 }).noise({ type: "lowpass", freq: 700, time: 0.05, gain: 0.35 }),
    // the lamps over the line-up
    lamp: (v) => v.noise({ type: "bandpass", freq: 1900, q: 2, time: 0.025, gain: 0.35 }).noise({ type: "lowpass", freq: 420, time: 0.06, gain: 0.5, delay: 0.03 }).tone({ type: "sawtooth", freq: 100, time: 0.8, attack: 0.05, gain: 0.04, delay: 0.05, filter: { type: "lowpass", freq: 420 } }),
    // a motor that runs up and the film that ticks through it
    motor(v) {

        v.tone({ type: "sawtooth", freq: 42, to: 78, time: 1.5, attack: 0.25, gain: 0.05, curve: "line", filter: { type: "lowpass", freq: 320 } });
        for(let i = 0; i < 26; i++)
            v.noise({ type: "bandpass", freq: 1700, q: 3, time: 0.018, gain: 0.08 * Math.min(1, i / 5, (26 - i) / 9), delay: 0.12 + i * 0.058 });

    },
    // tyres on a wet street: nearer, then gone
    car: (s) => (v) => v.noise({ type: "bandpass", freq: 520, to: 1100, q: 0.6, time: s * 0.5, attack: s * 0.5, gain: 0.12, curve: "line" }).noise({ type: "lowpass", freq: 130, to: 90, time: s * 0.5, attack: s * 0.45, gain: 0.16, curve: "line" }),
};
// what is heard where one arrives
const THERE = { drawer: "drawer", desk: "folder", lineup: "lamp", projector: "motor", table: "paper", shelf: "steel", wanted: "paper", wire: "paper", typewriter: "paper" };


export function openSounds(ctx, room) {

    const sound = createSound({ groups: ["fx"], context: ctx }), { classList } = document.documentElement;
    const amp = ctx.createGain();
    amp.gain.value = 0;
    amp.connect(ctx.destination);
    let on = false, rain = null, was = placeOf(), later = [], sleep = 0;
    const heard = window.officeSounds = [];
    const play = (name, how) => on && (heard.push(name), sound.play(SOUNDS[name], { key: name, gap: 0.12, ...how }));
    const level = (s) => amp.gain.setTargetAtTime(on ? RAIN[classList.contains("at-board") || was === "wanted" ? "near" : "far"] : 0, ctx.currentTime, s);

    // (a drawer that opens for a name is a place of its own, as in the room)
    function placeOf() {

        const at = placeFromHash();
        return at === "cabinet" && /^#\/players\/./.test(location.hash) ? "drawer" : at;

    }

    window.addEventListener("hashchange", () => {

        const at = placeOf(), from = was;
        if(at === from)
            return;
        was = at;
        later.forEach(clearTimeout);
        level(0.5);
        // someone walks there where there is a room to walk through
        const walks = room() && !matchMedia("(prefers-reduced-motion: reduce)").matches && [at, from].sort().join() !== "cabinet,drawer";
        later = walks ? [90, 430, 760].map((ms, i) => setTimeout(() => play("step", { gain: 0.7 + 0.15 * (i % 2), pan: i % 2 ? 0.12 : -0.12 }), ms)) : [];
        if(THERE[at])
            later.push(setTimeout(() => play(THERE[at]), walks ? 900 : 60));

    });

    return {
        loud() {

            if(on)
                return;
            on = true;
            clearTimeout(sleep);
            ctx.resume();
            if(!rain) {

                rain = Object.assign(ctx.createBufferSource(), { buffer: rainOf(ctx), loop: true });
                rain.connect(amp);
                rain.start();

            }
            level(0.8);

        },
        quiet() {

            on = false;
            later.forEach(clearTimeout);
            level(0.12);
            // (nothing is worked out for a sound nobody hears)
            sleep = setTimeout(() => ctx.suspend(), 800);

        },
        car: (s) => on && (heard.push("car"), sound.play(SOUNDS.car(s), { key: "car", gap: 5 })),
    };

}
