// A match on the map table of index.html: the Board of its file. Everyone stands where they stood at a second of the match, and under the map lies
// the whole match as one timeline, which goes to any moment with one press. Like the plan (table.js) it is a page of its own accord, with a room or
// without; the room has only the table under it, and no picture of the match wakes the engine.
//
// Every picture is worked out from the second alone (match/play.js), so any second is as near as the next. Heroes on one another move apart
// (crowd.js), with a line to where they stand; while it plays they do so little by little.

import { motionOf, timelineOf, leadAt, nowAt } from "./match/play.js";
import { boardAt, jumpFrom } from "./match/board.js";
import { CASES } from "./data/matchaddress.js";
import { boardFromHash, fileFromHash } from "./address.js";
import { readMatchInk } from "./data/plan.js";
import { HIGH, TEAMS } from "./papers/mapsheet.js";
import { controls, side, graph, turnLabel, moment, mmss, SPEEDS } from "./papers/matchplay.js";
import { esc } from "./papers/folders.js";
import { openSheet } from "./mapsheet.js";
import { onTable } from "./ontable.js";
import { spread } from "./crowd.js";

// the dead are smaller than the living
const DEAD = 0.66;
// how fast a crowd comes apart and together again, in seconds
const LOOSEN = 0.16;
// a tab nobody looked at goes on where it was
const LONGEST = 0.1;
// the address holds the second once the hand rests this long (browsers count how often it is written)
const REST = 250;


// `plan(moment)`: a moment becomes the plan (table.js); `up(address)`: back to the file
export function openMatchPlay({ plan, up }) {

    const root = document.createElement("section");
    root.className = "tb mp away";
    root.setAttribute("aria-label", "The match on the map");
    root.innerHTML = `<header class="tb-head"><a class="ls-back" aria-label="Back to the file">←</a><h2 tabindex="-1"></h2></header><div class="mp-story"></div>` +
        `<section class="mp-team t0" aria-label="${TEAMS[0]}"></section><div class="tb-map"></div><section class="mp-team t1" aria-label="${TEAMS[1]}"></section>` +
        `<button type="button" class="mp-plan" title="This moment becomes your plan on the map table">Plan from here</button>` +
        `<div class="mp-time"><p class="mp-now"><b>0:00</b><span></span></p><div class="mp-keys">${controls()}</div><p class="mp-turn"></p>` +
        `<div class="mp-graph" role="slider" tabindex="0" aria-label="Time of the match" aria-valuemin="0"><div></div><i class="mp-peek"></i><i class="mp-head"></i></div></div>`;
    document.body.append(root);
    const $ = (s) => root.querySelector(s);
    const map = $(".tb-map"), sheet = openSheet(map), track = $(".mp-graph"), head = $(".mp-head"), peek = $(".mp-peek"), clock = $(".mp-now b"), says = $(".mp-now span");
    const table = onTable(root, map);
    // `L`: names; `T`: the timeline; `at(t)`: where everyone is; `raf`: it plays; `was`: when the last picture was drawn; `sec`, `key`: what is written now
    const now = { F: null, q: null, how: null, L: null, B: null, T: null, at: null, t: 0, raf: 0, was: 0, speed: SPEEDS[1], sec: -1, key: "", marks: new Set(), wide: 0, size: 0, writes: 0, scrub: -1 };
    let people = [];

    const heroOf = (slot) => people.find((p) => p.slot === slot)?.hero?.name || "";
    const write = (k, text) => {

        const el = root.querySelector(`[data-r="${k}"]`);
        if(el && el.textContent !== String(text))
            el.textContent = text;

    };


    // ------------------------------------------------------------ a moment

    // the match at second `t`; `dt`: seconds since the picture before while it plays, 0 for a moment of its own
    function draw(t, dt = 0) {

        const { B, at } = now;
        now.t = t = Math.max(0, Math.min(B.end, t));
        at(t, people);
        const { wide } = sheet, seen = people.filter((p) => p.x != null);
        for(const p of seen) {

            p.px = p.x * wide;
            p.py = p.y * wide;

        }
        spread(seen.map((p) => p.spot = Object.assign(p.spot || { dx: 0, dy: 0 }, { x: p.px, y: p.py, team: p.team, k: p.dead ? DEAD : 1 })), { size: now.size, wide, high: wide * HIGH / 1000, ease: dt && Math.exp(-dt / LOOSEN) });
        // what a piece looks like changes seldom, where it is with every picture
        const key = people.map((p) => (p.x == null ? "-" : p.dead ? "d" : p.age ? "f" : "a") + Math.round((p.y || 0) * 25)).join() + [...now.marks];
        if(key !== now.key) {

            now.key = key;
            sheet.set(people.map((p) => ({ team: p.team, hero: p.hero, off: p.x == null, x: p.x == null ? 0 : p.x + p.spot.dx / wide, y: p.x == null ? 0 : p.y + p.spot.dy / wide, dead: p.dead, faint: !p.dead && p.age > 0, marked: now.marks.has(p.slot),
                title: `${heroOf(p.slot)}, ${TEAMS[p.team]}${p.dead ? ", dead" : ""}` })));

        }
        people.forEach((p, i) => (p.x == null ? sheet.aside(i, 0, 0, 0, 0, 0, p.team, false) : sheet.aside(i, p.x, p.y, p.spot.dx, p.spot.dy, p.spot.size, p.team, Math.hypot(p.spot.dx, p.spot.dy) > now.size * 0.3)));
        head.style.transform = `translate3d(${(t / B.end * now.wide).toFixed(1)}px, 0, 0)`;
        if(Math.floor(t) !== now.sec)
            tell(Math.floor(t));

    }


    // all that is written and changes with the second
    function tell(sec) {

        const { B, T } = now, s = boardAt(B, sec);
        now.sec = sec;
        clock.textContent = mmss(sec);
        const words = moment(nowAt(T, sec), leadAt(T, sec), heroOf);
        if(says.textContent !== words)
            says.textContent = words;
        for(const team of [0, 1]) {

            write(`k${team}`, s.kills[team]);
            write(`a${team}`, s.alive[team]);
            write(`boss${team}`, T.fell.filter((o) => o.boss && o.by === team && o.t <= sec).map((o, i) => `${i ? "" : "Mid Boss "}${mmss(o.t)}`).join(", "));

        }
        for(const p of people) {

            const state = p.dead ? `${p.respawn} s` : p.x == null ? "Not seen" : "";
            if(p.b.lastChild.textContent !== state)
                p.b.lastChild.textContent = state;
            p.b.classList.toggle("dead", p.dead);
            p.b.classList.toggle("lost", !p.dead && p.x == null);

        }
        const down = s.fallen.join();
        if(down !== now.down)
            sheet.fallen((now.down = down) ? s.fallen : []);
        if(!now.raf) {

            track.setAttribute("aria-valuenow", sec);
            track.setAttribute("aria-valuetext", `${mmss(sec)}. ${words}`);

        }
        document.body.dataset.matchAt = String(sec);

    }


    // goes to a second, and holds there
    function go(t) {

        stop();
        draw(Math.round(Math.max(0, Math.min(now.B.end, t))));
        clearTimeout(now.writes);
        now.writes = setTimeout(keep, REST);

    }


    // the address holds the second and who is marked, for whoever is sent it and for Back
    function keep() {

        clearTimeout(now.writes);
        now.writes = 0;
        // (it may lead elsewhere already)
        if(table.here && now.B && boardFromHash() && fileFromHash().key === String(now.F.id))
            history.replaceState(history.state, "", now.how.addressOf({ t: Math.floor(now.t), m: [...now.marks], c: now.q.c }));

    }


    function stop() {

        if(!now.raf)
            return;
        cancelAnimationFrame(now.raf);
        now.raf = 0;
        playing(false);
        // (tells the slider's new time)
        tell(Math.floor(now.t));
        keep();

    }


    function playing(on) {

        root.classList.toggle("on", on);
        const b = $("[data-act=play]");
        b.setAttribute("aria-label", on ? "Pause" : "Play");
        b.title = `${on ? "Pause" : "Play"} (Space)`;

    }


    function play() {

        if(now.raf)
            return stop();
        if(now.t >= now.B.end)
            draw(0);
        playing(true);
        now.was = 0;
        const step = (time) => {

            const dt = now.was ? Math.min(LONGEST, (time - now.was) / 1000) : 0;
            now.was = time;
            now.raf = requestAnimationFrame(step);
            if(dt)
                draw(now.t + dt * now.speed, dt);
            if(now.t >= now.B.end)
                stop();

        };
        now.raf = requestAnimationFrame(step);

    }


    function pace(x) {

        now.speed = x;
        for(const b of root.querySelectorAll("[data-speed]"))
            b.setAttribute("aria-pressed", Number(b.dataset.speed) === x);

    }


    // ------------------------------------------------------------ hands

    const jump = (dir) => go(jumpFrom(now.B, Math.round(now.t), dir));
    const timeAt = (e) => {

        const b = track.getBoundingClientRect();
        return Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)) * now.B.end;

    };
    track.addEventListener("pointerdown", (e) => {

        if(!now.B || e.button || now.scrub >= 0)
            return;
        now.scrub = e.pointerId;
        track.setPointerCapture(e.pointerId);
        track.classList.add("held");
        go(timeAt(e));

    });
    track.addEventListener("pointermove", (e) => {

        if(!now.B)
            return;
        if(now.scrub === e.pointerId)
            return go(timeAt(e));
        // a mouse over it is told what a press leads to
        if(e.pointerType !== "mouse")
            return;
        const t = Math.round(timeAt(e)), what = nowAt(now.T, t);
        peek.textContent = mmss(t) + (what ? `  ${moment(what, null, heroOf)}` : "");
        // (written to the left of the line in the second half)
        const left = t > now.B.end / 2;
        peek.style.transform = `translate3d(${(t / now.B.end * now.wide).toFixed(1)}px, 0, 0)${left ? " translateX(-100%)" : ""}`;
        peek.classList.toggle("left", left);

    });
    for(const end of ["pointerup", "pointercancel"])
        track.addEventListener(end, (e) => {

            if(e.pointerId !== now.scrub)
                return;
            now.scrub = -1;
            track.classList.remove("held");

        });


    function mark(slot) {

        now.marks.has(slot) ? now.marks.delete(slot) : now.marks.add(slot);
        marked();
        draw(now.t);
        if(!now.raf)
            keep();

    }


    const marked = () => people.forEach((p) => p.b.setAttribute("aria-pressed", now.marks.has(p.slot)));

    root.addEventListener("click", (e) => {

        const b = e.target.closest("button, a");
        if(!b)
            return;
        if(b.matches(".ls-back")) {

            if(e.metaKey || e.ctrlKey || e.shiftKey)
                return;
            e.preventDefault();
            return up(b.getAttribute("href"));

        }
        if(!now.B)
            return;
        const { jump: dir, speed, act, slot, t } = b.dataset;
        if(dir)
            jump(Number(dir));
        else if(speed)
            pace(Number(speed));
        else if(act)
            play();
        else if(t) {

            // the finding, or the fight that decided it, with everyone in it marked
            now.marks = new Set(CASES[now.q.c] ? now.q.m : now.T.best.slots);
            marked();
            go(Number(t));

        }
        else if(slot)
            mark(Number(slot));
        else if(b.matches(".ms-piece"))
            mark(people[b.dataset.i].slot);
        else if(b.matches(".mp-plan")) {

            stop();
            keep();
            // (who is dead, or was not seen, stands beside the map)
            plan({ pieces: people.map((p) => ({ team: p.team, hero: p.hero?.id, x: p.dead ? null : p.x, y: p.y })), ink: readMatchInk(globalThis.localStorage, now.F.id) });

        }

    });
    // Space plays or holds, the arrow keys go a second (with Shift ten), Page up and down to the last and next kill or structure
    window.addEventListener("keydown", (e) => {

        if(!table.here || !now.B || e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.("input, select, textarea"))
            return;
        const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key], at = { Home: 0, End: now.B.end }[e.key];
        if(e.key === " " && !e.target.closest?.("button, a"))
            play();
        else if(by)
            go(Math.round(now.t) + by * (e.shiftKey ? 10 : 1));
        else if(e.key === "PageDown" || e.key === "PageUp")
            jump(e.key === "PageDown" ? 1 : -1);
        else if(at != null)
            go(at);
        else
            return;
        e.preventDefault();

    });


    // a hero newer than our small pictures has the game's own
    root.addEventListener("error", ({ target: img }) => {

        const { else: other } = img.dataset || {};
        delete img.dataset?.else;
        if(other)
            img.src = other;

    }, true);


    // ------------------------------------------------------------ the match

    function measure() {

        now.wide = track.clientWidth;
        now.size = root.querySelector(".ms-piece")?.offsetWidth || 0;

    }


    new ResizeObserver(() => {

        if(!table.here || !now.B)
            return;
        measure();
        if(!now.raf)
            draw(now.t);

    }).observe(root);


    function title() {

        const { F, q, how, T } = now, [act, then] = how.story || [], c = CASES[q.c];
        $("h2").textContent = F.won == null ? `Match ${F.id}` : `${TEAMS[F.won]} won`;
        // a finding of the review that led here, else what decided the match
        $(".mp-story").innerHTML = c ? `<button type="button" data-t="${q.t}">${esc(q.c === "fights" ? "The fight you opened" : c[0])}, ${mmss(q.t)}</button>` : !act ? "" : T.best ? `<button type="button" data-t="${Math.max(0, T.best.t - 5)}">${esc(act)}</button>${then ? `<p>${esc(then)}</p>` : ""}` : `<p>${esc(act)}</p>`;

    }


    // both teams, with the heroes' names as far as they are known
    function teams() {

        const names = new Map(now.F.teams.flatMap((t) => t.players).map((p) => [p.slot, p.name]));
        people = now.B.people.map((p, i) => ({ ...people[i], slot: p.slot, team: p.team, hero: now.L?.hero(p.hero) ? { id: p.hero, ...now.L.hero(p.hero) } : null, name: names.get(p.slot) }));
        for(const team of [0, 1])
            $(`.mp-team.t${team}`).innerHTML = side(team, people.filter((p) => p.team === team));
        for(const p of people)
            p.b = root.querySelector(`[data-slot="${p.slot}"]`);
        marked();
        now.key = "";
        now.sec = -1;

    }


    const say = (text) => {

        root.classList.toggle("none", !!text);
        if(!text)
            return;
        $(".mp-story").innerHTML = `<p role="status">${esc(text)}</p>`;

    };


    pace(SPEEDS[1]);

    return {
        lay: table.lay,
        room: table.room,
        // the address leads to a match's Board: the map is there before the match is
        show(id) {

            const was = table.enter();
            if(!was || String(now.F?.id) !== String(id)) {

                stop();
                Object.assign(now, { F: null, B: null });
                $("h2").textContent = `Match ${id}`;
                $(".ls-back").href = `#/match/${encodeURIComponent(id)}`;
                sheet.set(people = []);
                say("Pulling the match");

            }
            table.tell();

        },
        // the match has come, or another moment of it is asked for. `q`: matchState of the address; `how`: {back, addressOf, lookups, story}
        open(F, q, how) {

            stop();
            Object.assign(now, { F, q, how, L: how.lookups, marks: new Set(q.m) });
            $(".ls-back").href = how.back;
            if(!F.board) {

                now.B = null;
                return say("This match's data has no positions to lay out");

            }
            say("");
            if(now.B !== F.board) {

                now.B = F.board;
                now.at = motionOf(F.board);
                now.T = timelineOf(F);
                people = [];
                track.firstChild.innerHTML = graph(now.T);
                track.setAttribute("aria-valuemax", F.board.end);
                $(".mp-turn").innerHTML = turnLabel(now.T);
                sheet.ink(readMatchInk(globalThis.localStorage, F.id));

            }
            title();
            teams();
            // (the pieces have to be there to be measured)
            sheet.set(people.map((p) => ({ team: p.team, hero: p.hero, x: 0, y: 0 })));
            measure();
            draw(q.t);
            // (the keys work from here on; it is shown once one is used)
            if(!track.contains(document.activeElement))
                track.focus({ preventScroll: true, focusVisible: false });

        },
        // names and heroes that came later
        named(L) {

            if(!now.B)
                return;
            now.L = L;
            teams();
            draw(now.t);

        },
        leave() {

            if(!table.here)
                return;
            stop();
            clearTimeout(now.writes);
            now.scrub = -1;
            table.leave();

        },
    };

}
