// A match on the map table: the Board sheet of a match's file. Its pieces stand where each hero stood at
// the second on the timeline, the dead lie down with their respawn countdown and fallen structures are
// crossed out (the table lends its pieces through maptable.js lend()). Play, pause, drag the timeline, or
// jump to the next or last kill or structure; the arrow keys step it, Space plays. A time in the review
// opens here with the heroes it is about ringed red and a line back to the sheet it came from. Ink drawn
// over a match is kept with that match. "To strategy board" makes the moment the plan.

import { boardAt, jumpFrom, CASES } from "./match/board.js";

const SPEED = 12; // match seconds a real second
const TEAMS = ["Hidden King", "Archmother"];
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"})[c]);
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const inkKey = (id) => `dl-office-match-ink-${id}`;


// the ink kept with a match, and keeping it (a browser that keeps nothing keeps nothing)
function readInk(id) {

    try {

        const got = JSON.parse(globalThis.localStorage?.getItem(inkKey(id)) || "[]");
        return Array.isArray(got) ? got : [];

    }
    catch {

        return [];

    }

}


function keepInk(id, ink) {

    try {

        if(ink.length)
            globalThis.localStorage?.setItem(inkKey(id), JSON.stringify(ink));
        else
            globalThis.localStorage?.removeItem(inkKey(id));

    }
    catch {}

}


export function createMatchTable({ office, table, host, go, back, plan }) {

    const root = document.createElement("div");
    root.className = "mb";
    root.hidden = true;
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", "The match on the table");
    host.append(root);
    const state = {F: null, q: null, B: null, t: 0, marks: new Set(), here: false, want: false, raf: 0, from: 0, t0: 0, H: null, address: null, back: null};
    const $ = (s) => root.querySelector(s);


    // the timeline, the counts and the line back to the finding, typed once a match
    function build() {

        const {B, F} = state, end = B.end;
        const pc = (t) => ((t / end) * 100).toFixed(2);
        const ticks = B.kills.map((k) => `<i class="k k${k.by}" style="left:${pc(k.t)}%"></i>`).join("") +
            B.fell.map((o) => `<i class="o o${o.by}" style="left:${pc(o.t)}%"></i>`).join("") +
            B.boss.map((b) => `<i class="m m${b.by}" style="left:${pc(b.t)}%"></i>`).join("");
        const minutes = Array.from({length: Math.floor(end / 300)}, (_, i) => (i + 1) * 300).filter((t) => t < end - 60)
            .map((t) => `<span${t % 600 ? ' class="odd"' : ""} style="left:${pc(t)}%">${mmss(t)}</span>`).join("");
        root.innerHTML = `<h2 class="sr-only" tabindex="-1">Match ${esc(F.id)} on the map table</h2>` +
            `<div class="mb-head"><p class="mb-case"></p>` +
            `<button type="button" class="mb-take">To strategy board</button></div>` +
            `<div class="mb-read" aria-live="off"><span class="r0"><b data-r="k0">0</b> ${TEAMS[0]}</span><span class="mb-alive"><b data-r="a0">6</b>–<b data-r="a1">6</b> alive</span>` +
            `<span class="r1">${TEAMS[1]} <b data-r="k1">0</b></span><span class="mb-boss" data-r="boss"></span><span class="mb-lost" data-r="lost"></span></div>` +
            `<div class="mb-time"><div class="mb-steps"><button type="button" class="mb-play" data-jump="-1" aria-label="Last kill or structure" title="Last kill or structure"><i aria-hidden="true">⏮</i></button>` +
            `<button type="button" class="mb-play" data-act="play" aria-label="Play" title="Play (Space)"><i aria-hidden="true">▶</i></button>` +
            `<button type="button" class="mb-play" data-jump="1" aria-label="Next kill or structure" title="Next kill or structure"><i aria-hidden="true">⏭</i></button></div>` +
            `<div class="mb-track"><input type="range" min="0" max="${end}" step="1" value="0" aria-label="Match time">` +
            `<div class="mb-ticks" aria-hidden="true">${ticks}</div><div class="mb-mins" aria-hidden="true">${minutes}</div></div><output class="mb-clock">0:00</output></div>`;

    }


    // the finding this moment came from, with the heroes it is about
    function caseLine() {

        const c = CASES[state.q.c];
        const who = state.B.people.filter((p) => state.marks.has(p.slot))
            .map((p) => `<b class="t${p.team}">${esc(state.H(p.hero)?.name || "Hero")}${nameOf(p.slot) ? ` (${esc(nameOf(p.slot))})` : ""}</b>`).join("");
        $(".mb-case").innerHTML = c ? `<span class="what">${esc(c[0])}</span><span class="at">${mmss(state.q.t)}</span>${who ? `<span class="who">${who}</span>` : ""}` : who ? `<span class="who">${who}</span>` : "";

    }


    const nameOf = (slot) => state.F.teams.flatMap((t) => t.players).find((p) => p.slot === slot)?.name || "";


    // the board at second t on the table and in the counts; `instant`: the pieces stand there at once
    function show(t, {instant = false, write = true} = {}) {

        const B = state.B;
        t = Math.max(0, Math.min(B.end, t));
        state.t = t;
        const s = boardAt(B, t);
        if(state.here)
            table.lend({id: state.F.id, ink: table.lent ? null : readInk(state.F.id), onInk: (ink) => keepInk(state.F.id, ink), fallen: s.fallen,
                pieces: s.pieces.map((p) => ({team: p.team, hero: p.hero, x: p.x ?? -1, y: p.y ?? -1, dead: p.dead, respawn: p.respawn, marked: state.marks.has(p.slot)}))}, {instant});
        const range = $(".mb-track input");
        range.value = s.t;
        range.setAttribute("aria-valuetext", mmss(s.t));
        $(".mb-clock").textContent = mmss(s.t);
        const read = (k, v) => {

            const el = root.querySelector(`[data-r="${k}"]`);
            if(el.textContent !== String(v))
                el.textContent = v;

        };
        read("k0", s.kills[0]);
        read("k1", s.kills[1]);
        read("a0", s.alive[0]);
        read("a1", s.alive[1]);
        read("boss", s.boss.length ? `Mid Boss: ${s.boss.map((b) => `${TEAMS[b.by]} ${mmss(b.t)}`).join(", ")}` : "");
        read("lost", s.lost.length ? `No position: ${s.lost.map((slot) => state.H(B.people.find((p) => p.slot === slot).hero)?.name || "Hero").join(", ")}` : "");
        document.body.dataset.matchAt = String(s.t);
        // the address holds the second (not during play: it is written when play stops)
        if(write && !state.raf)
            history.replaceState(history.state, "", state.address({t: s.t, m: [...state.marks], c: state.q.c}));

    }


    function stop() {

        if(!state.raf)
            return;
        cancelAnimationFrame(state.raf);
        state.raf = 0;
        const b = $('[data-act="play"]');
        b.classList.remove("on");
        b.setAttribute("aria-label", "Play");
        b.querySelector("i").textContent = "▶";
        if(state.here)
            show(Math.round(state.t));

    }


    function play() {

        if(state.raf)
            return stop();
        state.t0 = state.t >= state.B.end ? 0 : state.t;
        state.from = performance.now();
        const b = $('[data-act="play"]');
        b.classList.add("on");
        b.setAttribute("aria-label", "Pause");
        b.querySelector("i").textContent = "❚❚";
        // only while it plays is the room drawn every frame
        const step = (now) => {

            if(!state.here)
                return stop();
            const t = state.t0 + ((now - state.from) / 1000) * SPEED;
            state.raf = requestAnimationFrame(step);
            show(t, {instant: true});
            if(t >= state.B.end)
                stop();

        };
        state.raf = requestAnimationFrame(step);

    }


    const jump = (dir) => {

        stop();
        show(jumpFrom(state.B, Math.round(state.t), dir));

    };


    root.addEventListener("input", (e) => {

        if(e.target.matches(".mb-track input")) {

            stop();
            show(Number(e.target.value));

        }

    });
    root.addEventListener("click", (e) => {

        const b = e.target.closest("button, a");
        if(!b)
            return;
        if(b.dataset.jump)
            return jump(Number(b.dataset.jump));
        if(b.dataset.act === "play")
            return play();
        if(b.classList.contains("mb-take")) {

            // the moment, with its ink, becomes the plan, and the table is the free board again
            stop();
            table.adopt();
            state.here = false;
            return plan();

        }
        if(b.classList.contains("mb-back") && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {

            // only on a match without positions: the room's own back button does it otherwise

            e.preventDefault();
            back();

        }

    });
    // Space plays or pauses, the arrow keys step a second (Shift: ten), unless a field has the keys
    window.addEventListener("keydown", (e) => {

        if(!state.here || root.hidden || e.altKey || e.ctrlKey || e.metaKey)
            return;
        const field = e.target.closest?.("input, select, textarea, .mt-piece");
        if(e.key === " " && !(field && !field.matches(".mb-track input")) && !e.target.closest?.("button, a")) {

            e.preventDefault();
            return play();

        }
        if((e.key === "ArrowLeft" || e.key === "ArrowRight") && !field) {

            e.preventDefault();
            stop();
            show(Math.round(state.t) + (e.key === "ArrowRight" ? 1 : -1) * (e.shiftKey ? 10 : 1));

        }
        // on the track too: there PageDown and PageUp jump rather than step a tenth
        else if((e.key === "PageDown" || e.key === "PageUp") && (!field || field.matches(".mb-track input"))) {

            e.preventDefault();
            jump(e.key === "PageDown" ? 1 : -1);

        }

    });


    // the match lies on the table once the address asks for it and the match has come
    function arrive() {

        const here = state.want && !!state.B;
        root.hidden = !(state.want && state.F);
        if(here === state.here)
            return;
        state.here = here;
        if(here) {

            show(state.t, {instant: true, write: false});
            // the keyboard starts on the timeline
            requestAnimationFrame(() => $(".mb-track input")?.focus({preventScroll: true}));

        }
        else {

            stop();
            if(table.lent)
                table.lend(null);

        }

    }


    return {
        // a match's Board was asked for: `q` the second, the marked heroes and the finding; `back` the sheet
        open(F, q, {back: backTo, lookups, addressOf}) {

            const same = state.F === F && state.B;
            Object.assign(state, {F, q, H: lookups.hero, address: addressOf, back: backTo, marks: new Set(q.m)});
            if(!F.board) {

                root.innerHTML = `<p class="mb-none">This match's data has no positions to lay out. <a class="mb-back" href="${esc(backTo)}">Back to the file</a></p>`;
                state.B = null;
                return;

            }
            stop();
            if(!same || state.B !== F.board) {

                state.B = F.board;
                build();

            }
            caseLine();
            if(state.here)
                show(q.t, {instant: !same, write: false});
            else {

                state.t = q.t;
                arrive();

            }

        },
        // at the table with a match on it, or not: the plan comes back when the match leaves
        show(here) {

            state.want = here;
            arrive();

        },
        get t() {

            return state.t;

        },
    };

}
