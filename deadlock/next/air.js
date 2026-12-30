// What makes the room at rest a place, at the board and only there: dust in its light, now and then a car whose lights come through the blinds,
// and the switch for the sounds. It comes last of all (app.js), and nothing waits for it.
//
// The dust is the page's own, a few dots the browser moves by itself (transform and opacity): the engine sleeps on. The car wakes it for 3.4 s, as
// only the room knows its walls (`car`, bridge.gd). Neither lies over anything one reads: the dust keeps beside the board, the light off its linen.
// All of it settles 20 s after the last sign of whoever looks at it, and never begins with reduced motion or in a tab nobody sees.

import { part } from "./parts.js";

const SETTLE = 20000;
// ms: how long after the air began the first car passes, and how long until another may; how long one takes (PASSES in room.gd)
const CAR = [4500, 32000], PASSES = 3400;
// a machine that draws fewer pictures than this in a car's first second has seen its last one
const SMOOTH = 20;
const KEY = "dl-office-sound";

// Where light falls beside the board, metres from the middle of what the window shows (boardplan.js), and how many dots drift there: x, y, width, height, dots
const LIT = {
    wide: [[-3.3, -0.75, 1.3, 1.55, 14], [-1.5, -1.2, 1.1, 0.4, 9], [-1.5, 1.12, 3, 0.26, 9], [1.95, -0.6, 0.35, 1.5, 4]],
    tall: [[-0.8, 1.38, 1.6, 0.42, 12], [-0.8, -1.95, 1.6, 0.5, 8]],
};


// `room()`: the room's ear (`tell` of bridge.js), or null while there is none
export function openAir({ room }) {

    // (the tests that count the room's pictures want none of it)
    if(window.officeAir?.never)
        return;
    const { body, documentElement: page } = document, calm = matchMedia("(prefers-reduced-motion: reduce)");
    const state = window.officeAir = { on: false, cars: 0, slow: false, sound: false };
    const layer = Object.assign(document.createElement("div"), { className: "air" });
    document.getElementById("office").append(layer);
    let until = 0, settle = 0, car = 0, last = -CAR[1], sounds = null, ctx = null;

    const may = () => !calm.matches && !document.hidden && page.classList.contains("at-board") && !body.hasAttribute("data-walk");

    function drift() {

        const some = (from, by) => from + Math.random() * by;
        layer.replaceChildren(...LIT[innerWidth < innerHeight ? "tall" : "wide"].flatMap(([x, y, w, h, n]) => Array.from({ length: n }, () => {

            const dot = document.createElement("i"), size = some(1.5, 2);
            dot.style.cssText = `left:calc(50% + ${some(x, w).toFixed(3)} * var(--m));top:calc(50% - ${some(y, h).toFixed(3)} * var(--m));width:${size.toFixed(1)}px;height:${size.toFixed(1)}px`;
            // up a little with the warmth, sideways as it likes; it is seen where it turns to the light
            const dx = some(-22, 44), dy = some(-34, 26), bright = some(0.35, 0.5), ms = some(6000, 6000);
            dot.animate([{ opacity: 0, transform: "none" }, { opacity: bright, offset: 0.35 }, { opacity: bright * 0.4, offset: 0.55 }, { opacity: bright, offset: 0.7 }, { opacity: 0, transform: `translate(${dx}px, ${dy}px)` }],
                { duration: ms, delay: -Math.random() * ms, iterations: Infinity });
            return dot;

        })));

    }

    function pass() {

        const tell = room();
        if(!state.on || !tell || state.slow)
            return;
        last = performance.now();
        state.cars++;
        tell("car");
        sounds?.car(PASSES / 1000);
        // (counted from the third picture on: the engine wakes with the first)
        let n = -3, from = 0;
        const count = (t) => {

            if(++n === 0)
                from = t;
            if(n < 0 || t - from < 1000)
                return state.on && requestAnimationFrame(count);
            state.slow = n < SMOOTH;

        };
        requestAnimationFrame(count);
        car = setTimeout(pass, CAR[1]);

    }

    function rest() {

        clearTimeout(settle);
        clearTimeout(car);
        state.on = false;
        layer.classList.remove("on");
        // (once they have faded: a dot that is only hidden would be moved for ever)
        settle = setTimeout(() => layer.replaceChildren(), 900);

    }

    // someone is here: another 20 s
    function wake() {

        if(!may())
            return state.on && rest();
        until = performance.now() + SETTLE;
        if(state.on)
            return;
        state.on = true;
        clearTimeout(settle);
        drift();
        layer.classList.add("on");
        car = setTimeout(pass, Math.max(CAR[0], CAR[1] - (performance.now() - last)));
        const look = () => {

            const left = until - performance.now();
            left > 0 ? (settle = setTimeout(look, left)) : rest();

        };
        settle = setTimeout(look, SETTLE);

    }

    for(const what of ["pointermove", "pointerdown", "keydown"])
        window.addEventListener(what, wake, { passive: true });
    document.addEventListener("visibilitychange", () => (wake(), document.hidden ? ctx?.suspend() : state.sound && ctx?.resume()));
    calm.addEventListener("change", wake);
    // the board comes and goes (plain.js, bridge.js)
    new MutationObserver(() => state.on === may() || wake()).observe(page, { attributes: true, attributeFilter: ["class"] });
    new MutationObserver(() => state.on === may() || wake()).observe(body, { attributes: true, attributeFilter: ["data-walk"] });


    // ------------------------------------------------------------ the sounds, a script of their own that comes with the first press

    const button = Object.assign(document.createElement("button"), { type: "button", className: "sound", innerHTML: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7.5v5h3l4 3.5V4L6 7.5z"/><path class="wave" d="M12.8 7.2a4 4 0 0 1 0 5.6M15 5a7 7 0 0 1 0 10"/><path class="mute" d="M13 7.7l4.6 4.6M17.6 7.7L13 12.3"/></svg><span></span>` });
    body.append(button);
    const say = () => {

        button.setAttribute("aria-pressed", state.sound);
        button.setAttribute("aria-label", "Sound");
        button.title = state.sound ? "Turn the room's sounds off" : "Rain, steps, drawers and paper";
        button.lastElementChild.textContent = state.sound ? "Sound on" : "Sound off";

    };
    const kept = (value) => {

        try {

            return value ? localStorage.setItem(KEY, value) : localStorage.getItem(KEY);

        }
        catch { /* a private window: it holds for this visit */ }

    };
    function turn(on) {

        state.sound = on;
        say();
        kept(on ? "on" : "off");
        if(!on)
            return sounds?.quiet();
        // (made in the press itself: some phones allow it nowhere else)
        ctx ||= new (window.AudioContext || window.webkitAudioContext)();
        ctx.resume();
        part(() => import("./sounds.js")).then((m) => {

            sounds ||= m.openSounds(ctx, room);
            state.sound ? sounds.loud() : sounds.quiet();

        }).catch(() => turn(false));

    }
    button.addEventListener("click", () => turn(!state.sound));
    say();
    // chosen on an earlier visit: it is back with the first press, as browsers want one
    if(kept() === "on") {

        const first = (e) => {

            window.removeEventListener("pointerdown", first);
            window.removeEventListener("keydown", first);
            if(!button.contains(e.target) && !state.sound)
                turn(true);

        };
        window.addEventListener("pointerdown", first);
        window.addEventListener("keydown", first);

    }
    wake();

}
