// The map table of godot.html: a plan drawn on the map, to show to the others. Heroes are pulled from beside the map onto it, arrows and
// lines drawn over it, and the plan (data/plan.js) is kept in the browser after every change, in the form it always had.
// It is a page of its own accord, there before the room or without it, as the match projector is (reels.js): the room (godot/stations/table/)
// has the table under the map, and on a walk says where the map lies. Whatever follows a hand is the page's alone, and wakes no engine.
// plain.js brings this script when someone goes there; the line to the room comes from bridge.js.

import { heroPool, benched, readPlan, writePlan, onMap, markNear, pieceNear } from "./data/plan.js";
import { NEEDS } from "./data/names.js";
import { toolbar, bench, benchHero, heroes } from "./papers/plan.js";
import { HIGH, TEAMS } from "./papers/mapsheet.js";
import { openSheet } from "./mapsheet.js";
import { layOn } from "./lay.js";
import { ADDRESS } from "./address.js";

// pixels a finger or the mouse may tremble before a press is a pull
const PULL = 5;
// how far beside the map a hero may be let go and still stands on its edge (share of its width)
const EDGE = 0.02;
const UNDO = 60;


export function openTable({ caseFile }) {

    const root = document.createElement("section");
    root.className = "tb away";
    root.setAttribute("aria-label", "The map table");
    root.innerHTML = `<header class="tb-head"><a class="ls-back" href="${ADDRESS.board}" aria-label="Back to the board">←</a><h2 tabindex="-1">Plan a fight</h2></header>` +
        `<div class="tb-bar">${toolbar()}</div>${bench(1)}<div class="tb-map"></div>${bench(0)}<p class="sr-only" role="status"></p>` +
        `<dialog class="tb-pick" aria-labelledby="tb-who"><header><h3 id="tb-who"></h3><button type="button" class="ls-back" aria-label="Close">×</button></header><div></div></dialog>`;
    document.body.append(root);
    const $ = (s) => root.querySelector(s);
    const map = $(".tb-map"), sheet = openSheet(map), note = $("[role=status]"), choice = $("dialog");
    const slots = [...root.querySelectorAll(".tb-hero")].sort((a, b) => a.dataset.i - b.dataset.i);
    // `lined`: the heroes are known, and only then a plan is kept; `drag`: what the hand on the map or on a hero does now
    const now = { here: false, lined: false, pool: [], pieces: [], ink: [], undo: [], picked: -1, tool: "move", colour: "red", drag: null, room: null };

    const hero = (id) => (id != null && now.L ? { id, ...now.L.hero(id) } : null);
    const nameOf = (i) => hero(now.pieces[i].hero)?.name || "Hero";


    // ------------------------------------------------------------ the plan

    function show({ keep = true } = {}) {

        sheet.set(now.pieces.map((p, i) => ({ ...p, hero: hero(p.hero), title: `${nameOf(i)}, ${TEAMS[p.team]}` })));
        sheet.ink(now.ink);
        now.pieces.forEach((p, i) => {

            const b = slots[i], h = hero(p.hero);
            if(b.dataset.hero !== String(h?.id)) {

                b.innerHTML = benchHero(h);
                b.dataset.hero = String(h?.id);

            }
            b.classList.toggle("out", !p.off);
            b.setAttribute("aria-label", `${nameOf(i)}, ${TEAMS[p.team]}, ${p.off ? "beside" : "on"} the map`);

        });
        pick(now.picked);
        $("[data-act=undo]").disabled = !now.undo.length;
        $("[data-act=ink]").disabled = !now.ink.length;
        $("[data-act=heroes]").disabled = now.pieces.every((p) => p.off);
        document.body.dataset.table = `${now.pieces.filter((p) => !p.off).length}:${now.ink.length}`;
        if(keep && now.lined)
            writePlan(globalThis.localStorage, now);

    }


    // the plan before a change, for Undo
    function remember() {

        now.undo.push(JSON.stringify({ pieces: now.pieces, ink: now.ink }));
        if(now.undo.length > UNDO)
            now.undo.shift();

    }


    function undo() {

        const was = now.undo.pop();
        if(!was)
            return;
        const { pieces, ink } = JSON.parse(was);
        // (a change from before the heroes were known has none)
        pieces.forEach((p, i) => (p.hero ??= now.pieces[i].hero));
        Object.assign(now, { pieces, ink });
        show();
        note.textContent = "Undone.";

    }


    // the plan as it was kept; what someone has already done before the heroes were known stays
    function line() {

        const { S, L, status } = caseFile.see(NEEDS.lineup), none = !S && status === "none";
        if(now.lined && now.pool.length)
            return;
        note.classList.toggle("sr-only", !none);
        note.textContent = none ? "No heroes came in, so there is only the map. Reload the page to ask again." : "";
        Object.assign(now, { L, pool: heroPool(S, S && L) });
        const plan = readPlan(globalThis.localStorage, now.pool);
        if(now.undo.length)
            now.pieces.forEach((p, i) => (p.hero ??= plan.pieces[i].hero));
        else
            Object.assign(now, plan);
        now.lined = !!S;
        show({ keep: now.undo.length > 0 });

    }


    function pick(i) {

        now.picked = i;
        sheet.pick(i);
        slots.forEach((b, j) => b.classList.toggle("picked", j === i));

    }


    // off the map again, to their place beside it
    function sendBack(i) {

        const { x, y } = benched(now.pool)[i];
        Object.assign(now.pieces[i], { x, y, off: true });

    }


    // ------------------------------------------------------------ the hand

    // hero `i` is in the hand: the piece keeps the distance to it (`from`: a point of the map), or comes right under it from beside the map
    let pulled = null;
    function hold(i, e, el, from) {

        const p = now.pieces[i], ground = sheet.ground(), fresh = !from;
        remember();
        pick(i);
        now.drag = { is: "hero", i, el, id: e.pointerId, ground, dx: fresh ? 0 : p.x - from[0], dy: fresh ? 0 : p.y - from[1], x: p.x, y: p.y, off: !!p.off };
        p.off = false;
        root.classList.add("pulling");
        // (the click that ends a pull is none to choose a hero with, also when Escape has ended it before)
        pulled = el;
        const b = sheet.piece(i);
        b.classList.remove("off");
        b.classList.add("held");
        el.setPointerCapture(e.pointerId);
        follow(e);

    }


    function follow(e) {

        const { drag } = now;
        if(!drag || e.pointerId !== drag.id)
            return;
        if(drag.is === "wait") {

            if(Math.hypot(e.clientX - drag.from[0], e.clientY - drag.from[1]) > PULL)
                hold(drag.i, e, drag.el);
            return;

        }
        const [x, y] = drag.ground(e);
        if(drag.is === "hero") {

            // (free of the map's edge until it is let go: it has to stay in the hand)
            const p = now.pieces[drag.i];
            p.x = x + drag.dx;
            p.y = y + drag.dy;
            return sheet.move(drag.i, p.x, p.y);

        }
        if(drag.is === "erase")
            return rub(x, y);
        const { p } = drag.mark;
        if(drag.is === "arrow")
            p[1] = onMap(x, y);
        else
            // every point the hand went through, not only the one of this picture
            for(const one of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {

                const at = onMap(...drag.ground(one)), last = p.at(-1);
                if(Math.hypot(at[0] - last[0], at[1] - last[1]) > 0.003)
                    p.push(at);

            }
        sheet.grown();

    }


    function rub(x, y) {

        const i = markNear(now.ink, x, y, Math.max(0.02, 14 / sheet.wide));
        if(i < 0)
            return;
        now.ink.splice(i, 1);
        now.drag.hit = true;
        sheet.ink(now.ink);

    }


    // `lost`: the hand was taken away (a call comes in, Escape): as it was before
    function drop(e, lost = false) {

        if(!now.drag || (e && e.pointerId !== now.drag.id))
            return;
        // (a quick finger is up before the browser has told of its last move)
        if(!lost)
            follow(e);
        const { drag } = now;
        now.drag = null;
        if(drag.is === "wait")
            return;
        root.classList.remove("pulling");
        if(drag.is === "hero")
            sheet.piece(drag.i).classList.remove("held");
        if(lost)
            return undo();
        if(drag.is === "hero") {

            const p = now.pieces[drag.i];
            if(p.x < -EDGE || p.x > 1 + EDGE || p.y < -EDGE || p.y > HIGH / 1000 + EDGE)
                sendBack(drag.i);
            else
                [p.x, p.y] = onMap(p.x, p.y);
            // back where it was: nothing to undo
            if(p.x === drag.x && p.y === drag.y && !!p.off === drag.off)
                now.undo.pop();

        }
        if((drag.is === "erase" && !drag.hit) || (drag.is === "arrow" && Math.hypot(drag.mark.p[1][0] - drag.mark.p[0][0], drag.mark.p[1][1] - drag.mark.p[0][1]) < 0.012)) {

            // a rubber that touched nothing, an arrow that goes nowhere
            now.ink = JSON.parse(now.undo.pop()).ink;

        }
        if(drag.mark)
            drag.mark.p = drag.mark.p.map((q) => q.map((v) => +v.toFixed(4)));
        show();

    }


    map.addEventListener("pointerdown", (e) => {

        if(!now.here || now.drag || e.button || root.classList.contains("bent"))
            return;
        e.preventDefault();
        const ground = sheet.ground(), [x, y] = ground(e);
        if(now.tool === "move") {

            const on = e.target.closest(".ms-piece"), i = on ? +on.dataset.i : pieceNear(now.pieces.map((p) => (p.off ? { x: -1, y: 0 } : p)), x, y, Math.max(0.03, 24 / sheet.wide));
            if(i >= 0) {

                hold(i, e, map, [x, y]);
                return sheet.piece(i).focus({ preventScroll: true });

            }
            // whoever was picked beside the map comes to where the map is pressed
            if(now.pieces[now.picked]?.off)
                return hold(now.picked, e, map);
            return pick(-1);

        }
        remember();
        map.setPointerCapture(e.pointerId);
        now.drag = { is: now.tool, id: e.pointerId, ground };
        if(now.tool === "erase")
            return rub(x, y);
        const at = onMap(x, y), mark = now.drag.mark = { k: now.tool, c: now.colour, p: now.tool === "arrow" ? [at, [...at]] : [at] };
        now.ink.push(mark);
        sheet.ink(now.ink);

    });


    // a hero beside the map: pulled onto it, or pressed to have another one there
    for(const [i, b] of slots.entries()) {

        b.addEventListener("pointerdown", (e) => {

            if(now.here && !now.drag && !e.button)
                now.drag = { is: "wait", i, el: b, id: e.pointerId, from: [e.clientX, e.clientY] };

        });
        b.addEventListener("click", () => {

            if(pulled === b)
                return;
            pick(i);
            choose(i);

        });

    }
    window.addEventListener("pointermove", follow);
    window.addEventListener("pointerup", (e) => {

        drop(e);
        setTimeout(() => (pulled = null));

    });
    window.addEventListener("pointercancel", (e) => drop(e, true));


    // ------------------------------------------------------------ the keyboard

    root.addEventListener("keydown", (e) => {

        const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], on = e.target.closest?.(".ms-piece, .tb-hero");
        if(!on || (!step && !["Delete", "Backspace"].includes(e.key)))
            return;
        e.preventDefault();
        const i = +on.dataset.i, p = now.pieces[i], d = e.shiftKey ? 0.05 : 0.012;
        if(!step && p.off)
            return;
        remember();
        if(!step)
            sendBack(i);
        // (from beside the map the first step is onto it, before their own base)
        else if(p.off)
            p.off = false;
        else
            [p.x, p.y] = onMap(p.x + step[0] * d, p.y + step[1] * d);
        now.picked = i;
        show();
        (step ? sheet.piece(i) : slots[i]).focus({ preventScroll: true });
        note.textContent = `${nameOf(i)} ${step ? "moved" : "is beside the map"}.`;

    });
    root.addEventListener("focusin", (e) => {

        const on = e.target.closest(".ms-piece");
        if(on && !now.drag)
            pick(+on.dataset.i);

    });
    window.addEventListener("keydown", (e) => {

        if(!now.here || choice.open)
            return;
        if(e.key === "Escape" && now.drag) {

            e.preventDefault();
            e.stopImmediatePropagation();
            drop(null, true);

        }
        if((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z" && !now.drag) {

            e.preventDefault();
            undo();

        }

    }, true);


    // ------------------------------------------------------------ the tools

    function take(tool) {

        now.tool = root.dataset.tool = tool;
        for(const b of root.querySelectorAll("[data-tool]"))
            b.setAttribute("aria-pressed", b.dataset.tool === tool);

    }


    function dip(colour) {

        now.colour = colour;
        for(const b of root.querySelectorAll("[data-ink]"))
            b.setAttribute("aria-pressed", b.dataset.ink === colour);

    }


    function press(b) {

        const { tool, ink, act } = b.dataset;
        if(tool)
            take(tool);
        else if(ink) {

            dip(ink);
            // whoever takes a colour is about to draw
            if(["move", "erase"].includes(now.tool))
                take("arrow");

        }
        else if(act === "undo")
            undo();
        else if(act) {

            remember();
            if(act === "ink")
                now.ink = [];
            else
                now.pieces.forEach((_, i) => sendBack(i));
            show();
            note.textContent = act === "ink" ? "All lines are gone." : "Everyone is beside the map.";

        }

    }


    // A tool is taken as it is touched: the browser drops the click of a finger that comes right after a pull. Clearing waits for the click
    $(".tb-bar").addEventListener("pointerdown", (e) => {

        const b = e.target.closest(".tb-tools button, .tb-inks button");
        if(b && !b.disabled && !e.button && !now.drag)
            press(b);

    });
    $(".tb-bar").addEventListener("click", (e) => {

        const b = e.target.closest("button");
        if(b && (!e.detail || b.closest(".tb-clear")))
            press(b);

    });


    // ------------------------------------------------------------ another hero

    let place = -1;
    function choose(i) {

        if(!now.pool.length)
            return;
        place = i;
        const list = now.pool.map(hero).sort((a, b) => a.name.localeCompare(b.name)), { team, hero: id } = now.pieces[i];
        $("#tb-who").textContent = `${TEAMS[team]}, in place of ${nameOf(i)}`;
        choice.lastChild.innerHTML = heroes(list, new Map(now.pieces.map((p) => [p.hero, p.team])), id);
        choice.classList.toggle("high", team === 1);
        choice.showModal();
        choice.querySelector("[aria-current]")?.focus();

    }


    choice.addEventListener("click", (e) => {

        const b = e.target.closest("button");
        // (a press on the dialog itself is one beside it)
        if(!b)
            return e.target === choice && choice.close();
        choice.close();
        const id = Number(b.dataset.hero), p = now.pieces[place];
        if(!id || id === p.hero)
            return;
        remember();
        // someone who stands elsewhere already changes places
        const other = now.pieces.find((q) => q.hero === id);
        if(other)
            other.hero = p.hero;
        p.hero = id;
        show();
        note.textContent = `${nameOf(place)} is in.`;

    });
    choice.addEventListener("close", () => slots[place]?.focus({ preventScroll: true }));
    choice.addEventListener("keydown", (e) => {

        e.stopPropagation();
        if(e.key === "Escape") {

            e.preventDefault();
            return choice.close();

        }
        // a letter goes to the next hero whose name begins with it
        const all = [...choice.querySelectorAll("[data-hero]")], at = all.indexOf(document.activeElement);
        if(e.key.length === 1 && !e.ctrlKey && !e.metaKey && e.key !== " ")
            [...all.slice(at + 1), ...all].find((b) => b.textContent.toLowerCase().startsWith(e.key.toLowerCase()))?.focus();

    });


    // a hero newer than our small pictures has the game's own
    root.addEventListener("error", ({ target: img }) => {

        const { else: other } = img.dataset || {};
        delete img.dataset?.else;
        if(other)
            img.src = other;

    }, true);


    // ------------------------------------------------------------ on the room

    const tellPlace = () => map.offsetWidth && now.room?.("map", { at: [map.offsetLeft / innerWidth, map.offsetTop / innerHeight, map.offsetWidth / innerWidth, map.offsetHeight / innerHeight].map((v) => +v.toFixed(5)) });
    addEventListener("resize", () => now.here && tellPlace());

    function lay(m) {

        // the camera has left
        if(!m.at)
            return now.here || root.classList.add("gone");
        const flat = m.rest && m.at.length > 0;
        root.classList.toggle("bent", !flat);
        if(flat) {

            map.classList.remove("laid");
            map.style.transform = "";

        }
        else
            layOn(map, m.at);

    }


    take("move");
    dip("red");

    return {
        lay,
        // the room is there (`tell`: a word to it), or is gone again (null)
        room(tell) {

            now.room = tell;
            if(!tell)
                lay({ at: [0], rest: true });
            else if(now.here)
                tellPlace();

        },
        // the address is #/board, or newer numbers came
        show() {

            const was = now.here;
            now.here = true;
            root.inert = false;
            root.classList.remove("away", "gone");
            line();
            // (nobody calls again when nothing came)
            if(!now.lined)
                caseFile.load(NEEDS.lineup).then(line, line);
            if(!was) {

                // on a walk it is seen once the room says where
                root.classList.toggle("bent", !!now.room && document.body.dataset.at !== "table");
                $("h2").focus({ preventScroll: true });

            }
            tellPlace();

        },
        leave() {

            if(!now.here)
                return;
            drop(null, true);
            now.here = false;
            choice.close();
            if(root.contains(document.activeElement))
                document.activeElement.blur();
            root.inert = true;
            root.classList.add("away");
            // without a room there is no walk to be seen on
            root.classList.toggle("gone", !now.room);

        },
    };

}
