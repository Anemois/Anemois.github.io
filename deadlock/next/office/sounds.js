// The room's quiet sounds, made in code (lib/sound.js, no files): rain on the window, a drawer, a
// reel running, typewriter keys, the wire's chatter, paper. Off until the visitor presses the switch
// in the corner; the choice is remembered. No audio context exists before that press.

import { createSound } from "../../../lib/sound.js";

const KEY = "dl-office-sound";


// the rain: filtered noise on a loop, low and soft, with a slow swell
function rain(ctx, into) {

    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b = 0;
    for(let i = 0; i < len; i++) {

        // brown-ish noise with sparse brighter drops on the glass
        b = (b + (Math.random() * 2 - 1) * 0.08) * 0.985;
        d[i] = b + (Math.random() < 0.0009 ? (Math.random() - 0.5) * 0.5 : 0);

    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1800;
    const amp = ctx.createGain();
    amp.gain.value = 0;
    amp.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 2.5);
    src.connect(lp);
    lp.connect(amp);
    amp.connect(into);
    src.start();
    return {stop: () => {

        amp.gain.cancelScheduledValues(ctx.currentTime);
        amp.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
        src.stop(ctx.currentTime + 0.5);

    }};

}


// the short sounds by name
const SHOTS = {
    drawer: (v) => {

        v.noise({type: "lowpass", freq: 500, to: 220, q: 2, time: 0.32, gain: 0.18});
        v.tone({type: "triangle", freq: 70, to: 50, time: 0.1, gain: 0.12, delay: 0.3});

    },
    paper: (v) => {

        v.noise({type: "highpass", freq: 2600, to: 4200, time: 0.12, gain: 0.07});
        v.noise({type: "bandpass", freq: 3200, q: 0.8, time: 0.08, gain: 0.05, delay: 0.09});

    },
    key: (v) => {

        v.noise({type: "bandpass", freq: 1800 + Math.random() * 900, q: 3, time: 0.025, gain: 0.12});
        v.tone({type: "square", freq: 120, to: 60, time: 0.02, gain: 0.03});

    },
    reel: (v) => {

        v.noise({type: "bandpass", freq: 900, q: 6, time: 0.05, gain: 0.06});
        v.tone({type: "sawtooth", freq: 48, time: 0.09, gain: 0.025, filter: {type: "lowpass", freq: 300}});

    },
    wire: (v) => {

        v.noise({type: "bandpass", freq: 2400, q: 4, time: 0.03, gain: 0.06});

    },
    step: (v) => {

        v.noise({type: "lowpass", freq: 260, to: 120, time: 0.09, gain: 0.08});

    },
};

// which sound a walk to each place makes on arrival
const ARRIVE = {cabinet: "drawer", drawer: "drawer", desk: "paper", wire: "paper", wanted: "paper", shelf: "paper", table: "paper", typewriter: "paper", projector: "reel"};


export function createSounds(button) {

    let on = false, sound = null, ctx = null, loop = null;
    const state = {on: false, started: false, played: 0};
    const stored = (() => {

        try {

            return localStorage.getItem(KEY) === "on";

        }
        catch {

            return false;

        }

    })();

    function label() {

        button.setAttribute("aria-pressed", String(on));
        button.textContent = on ? "Sound: on" : "Sound: off";
        button.title = on ? "Turn the room's sounds off" : "Turn on the room's sounds: rain, drawers, the projector, the typewriter";

    }


    // the audio starts only from a press (this one, or a later press when the visitor chose it before)
    function start() {

        if(!ctx) {

            ctx = new (window.AudioContext || window.webkitAudioContext)();
            sound = createSound({groups: ["fx"], context: ctx});
            sound.setVolume("master", 0.6);
            state.started = true;

        }
        ctx.resume?.();
        if(!loop)
            loop = rain(ctx, ctx.destination);

    }


    function set(value) {

        on = value;
        state.on = on;
        try {

            localStorage.setItem(KEY, on ? "on" : "off");

        }
        catch {

            // a private window: the choice lasts this visit

        }
        if(on)
            start();
        else {

            loop?.stop();
            loop = null;
            ctx?.suspend?.();

        }
        label();

    }


    button.addEventListener("click", () => set(!on));
    // chosen on an earlier visit: it comes back with the first press anywhere, as browsers require
    if(stored) {

        const first = () => {

            window.removeEventListener("pointerdown", first);
            window.removeEventListener("keydown", first);
            if(!on)
                set(true);

        };
        window.addEventListener("pointerdown", first);
        window.addEventListener("keydown", first);

    }
    label();
    const sounds = {
        state,
        play(name, opts = {}) {

            if(!on || !sound || !SHOTS[name])
                return;
            sound.play(SHOTS[name], {gain: 1, key: name, gap: opts.gap ?? 0.05, pan: opts.pan ?? 0});
            state.played++;

        },
        arrive(place) {

            sounds.play(ARRIVE[place] || "step", {gap: 0.3});

        },
        // while something runs: keys while the typewriter types, a reel's tick while it runs, the wire's chatter
        tick({typing, running, feeding}) {

            if(!on)
                return;
            if(typing && Math.random() < 0.45)
                sounds.play("key", {gap: 0.06});
            if(running)
                sounds.play("reel", {gap: 0.11});
            if(feeding && Math.random() < 0.5)
                sounds.play("wire", {gap: 0.05});

        },
    };
    return sounds;

}
