// AneTower mixes sampled combat foley and synthesized cues for the dark
// library: paper and pages, low thumps, iron, and church bells in a minor
// key. The notes come from D Phrygian (D minor with a flat second), which
// is what makes them sound old and a little ominous.

import {combatAudio} from "./combat-audio.js";
import {createSound} from "../../lib/sound.js";

// D Phrygian, two octaves from D4: D Eb F G A Bb C D Eb F G A Bb C
const SCALE = [294, 311, 349, 392, 440, 466, 523, 587, 622, 698, 784, 880, 932, 1047];


// a church bell: the strike, a hum an octave below, and the partials above
// it, among them the minor third that makes bells sound sad
function toll(v, freq, {time = 1.2, gain = 0.06, delay = 0} = {}){

    for(const [k, g, t] of [[0.5, 0.5, 1.4], [1, 1, 1], [1.2, 0.45, 0.7], [1.5, 0.3, 0.5], [2, 0.3, 0.35], [2.6, 0.12, 0.2]])
        v.tone({type: "sine", freq: freq * k, time: time * t, gain: gain * g, delay, attack: 0.004});

}


export function createSounds(){

    const sound = createSound({groups: ["fx", "ui"]});

    sound.setVolume("master", 0.5);

    const fx = (make, options = {}) => sound.play(make, {group: "fx", ...options});
    const ui = (make, options = {}) => sound.play(make, {group: "ui", ...options});

    const play = {

        // a soft wooden tock
        click: () => ui(v => {

            v.tone({type: "triangle", freq: 330, to: 240, time: 0.05, gain: 0.12});
            v.noise({type: "bandpass", freq: 1200, time: 0.025, gain: 0.06, q: 3});

        }, {key: "click", gap: 0.03}),

        // a dull, shut-door thud
        nope: () => ui(v => {

            v.tone({type: "sine", freq: 110, to: 70, time: 0.14, gain: 0.2});
            v.noise({type: "lowpass", freq: 500, to: 150, time: 0.1, gain: 0.12});

        }, {key: "nope", gap: 0.1}),

        // a page slid off the pile
        draw: () => ui(v => v.noise({type: "bandpass", freq: 1600, to: 2400, time: 0.05, gain: 0.05, q: 1.2, attack: 0.01}), {key: "draw", gap: 0.04}),

        // a low thump; big hits boom
        hit: (big = false) => fx(v => {

            v.tone({type: "sine", freq: big ? 110 : 150, to: 40, time: big ? 0.32 : 0.16, gain: big ? 0.42 : 0.3});
            v.noise({type: "lowpass", freq: big ? 1400 : 1100, to: 120, time: big ? 0.25 : 0.12, gain: 0.22});

            if(big)
                v.tone({type: "sawtooth", freq: 73, to: 49, time: 0.4, gain: 0.08, filter: {freq: 300}});

        }, {key: "hit", gap: 0.04}),

        // the heroine is hurt: a grinding, dissonant pair
        hurt: () => fx(v => {

            v.tone({type: "sawtooth", freq: 196, to: 98, time: 0.2, gain: 0.1, filter: {freq: 900}});
            v.tone({type: "sawtooth", freq: 208, to: 104, time: 0.2, gain: 0.08, filter: {freq: 900}});
            v.noise({type: "lowpass", freq: 800, to: 160, time: 0.16, gain: 0.22});

        }, {key: "hurt", gap: 0.05}),

        // iron on iron: two tones a tritone apart, quickly gone
        block: () => fx(v => {

            v.tone({type: "triangle", freq: 523, time: 0.22, gain: 0.07});
            v.tone({type: "sine", freq: 740, time: 0.16, gain: 0.05});
            v.noise({type: "bandpass", freq: 2800, time: 0.03, gain: 0.08, q: 2});

        }, {key: "block", gap: 0.06}),

        // something thick, bubbling
        poison: () => fx(v => {

            for(let i = 0; i < 3; i++)
                v.tone({type: "sine", freq: 160 + i * 40, to: 260 + i * 50, time: 0.06, gain: 0.12, delay: i * 0.07});

        }, {key: "poison", gap: 0.08}),

        // a breath of power: a low swell rising a fifth
        buff: () => fx(v => {

            v.tone({type: "triangle", freq: 220, to: 330, time: 0.24, gain: 0.08, attack: 0.04, vibrato: {rate: 6, depth: 4}});
            v.tone({type: "sine", freq: 440, time: 0.26, gain: 0.04, delay: 0.08, attack: 0.04});

        }, {key: "buff", gap: 0.08}),

        // the Skill: a dark chord over a boom, a rush of air and a bell
        skill: () => fx(v => {

            for(const freq of [73, 110, 147, 156, 220])
                v.tone({type: "sawtooth", freq, time: 0.9, gain: 0.035, attack: 0.05, filter: {freq: 900}});

            v.tone({type: "sine", freq: 98, to: 36, time: 0.5, gain: 0.3});
            v.noise({type: "lowpass", freq: 300, to: 3200, time: 0.5, gain: 0.09, attack: 0.15});
            toll(v, 587, {time: 1, gain: 0.04, delay: 0.05});

        }, {key: "skill", gap: 0.3}),

        // An audible tell under each boss portrait, ending before release.
        bossCut: (id, duration) => fx(v => {

            if(id === "kitsune"){
                v.noise({type: "bandpass", freq: 460, to: 2100, time: duration * .78, attack: duration * .28, gain: .08});
                v.tone({type: "sine", freq: 523, to: 784, time: duration * .42, gain: .035, delay: duration * .34});
            }
            else if(id === "archivist"){
                for(const delay of [0, duration * .31, duration * .53])
                    toll(v, 196, {time: duration * .22, gain: .045, delay});
            }
            else{
                toll(v, 392, {time: duration * .54, gain: .04});
                toll(v, 587, {time: duration * .38, gain: .033, delay: duration * .37});
            }

        }, {key: "boss-cut", gap: .1}),

        // a story torn out: a rip, then a falling sigh
        death: () => fx(v => {

            v.noise({type: "highpass", freq: 2200, to: 900, time: 0.12, gain: 0.12});
            v.tone({type: "sine", freq: 330, to: 110, time: 0.45, gain: 0.07, delay: 0.05, vibrato: {rate: 5, depth: 8}});

        }, {key: "death", gap: 0.1}),

        // two old coins
        coin: () => ui(v => {

            v.tone({type: "sine", freq: 1760, time: 0.07, gain: 0.05});
            v.tone({type: "sine", freq: 2349, time: 0.2, gain: 0.045, delay: 0.07});
            v.tone({type: "sine", freq: 3520, time: 0.12, gain: 0.015, delay: 0.07});

        }, {key: "coin", gap: 0.06}),

        // warmth: a slow minor arpeggio
        heal: () => fx(v => {

            [0, 2, 4, 7].forEach((step, i) =>
                v.tone({type: "sine", freq: SCALE[step], time: 0.4, gain: 0.05, attack: 0.03, delay: i * 0.08}));

        }, {key: "heal", gap: 0.2}),

        // a new turn: one bell
        turn: () => ui(v => toll(v, 392, {time: 0.7, gain: 0.05}), {key: "turn", gap: 0.2}),

        // victory: up the minor scale, then the last chord turns major
        win: () => ui(v => {

            [0, 2, 4, 7].forEach((step, i) =>
                v.tone({type: "triangle", freq: SCALE[step], time: 0.2, gain: 0.07, delay: i * 0.11}));

            for(const freq of [294, 370, 440, 587])
                v.tone({type: "triangle", freq, time: 0.9, gain: 0.05, attack: 0.02, delay: 0.46});

            toll(v, 587, {time: 1.2, gain: 0.04, delay: 0.46});

        }, {key: "win", gap: 1}),

        // defeat: bells falling, slowly, over a low drone
        lose: () => ui(v => {

            [392, 349, 311, 294].forEach((freq, i) => toll(v, freq, {time: 1, gain: 0.05, delay: i * 0.38}));
            v.tone({type: "sawtooth", freq: 73, time: 1.8, gain: 0.05, attack: 0.2, filter: {freq: 260}});

        }, {key: "lose", gap: 1}),

        // the fortune machine: a music box in a minor key; five stars toll
        gacha: (stars = 3) => ui(v => {

            for(let i = 0; i < stars + 2; i++)
                v.tone({type: "triangle", freq: SCALE[7 + [0, 2, 4, 2, 6, 7][i % 6]], time: 0.18, gain: 0.06, delay: i * 0.1});

            if(stars >= 5){

                toll(v, 294, {time: 1.4, gain: 0.07, delay: 0.5});
                v.noise({type: "highpass", freq: 3000, to: 7000, time: 0.9, gain: 0.05, delay: 0.5, attack: 0.1});

            }

        }, {key: "gacha", gap: 0.5})

    };

    return {...play, combat: combatAudio(sound), unlock: sound.unlock, setVolume: sound.setVolume, suspend: sound.suspend, resume: sound.resume};

}
