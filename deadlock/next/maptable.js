// The map table, joined up: the plan (data/plan.js) on the table in the room (stations/table.js),
// with the tools over it as real buttons. The pointer works on the map itself: Move picks a piece
// up and puts it down where you let go, Pen draws, Arrow drags an arrow, Pin drops a pin, Erase
// rubs out the mark under it. Each piece is also a button over its crown, so Tab reaches it and
// the arrow keys walk it across the map. Undo takes back the last change; the plan is saved in
// the browser after every one, in today's board's form. A match's timeline (goal 18) can lay its
// own pieces and fallen structures with lend(), which the plan doesn't save.

import { NEEDS } from "./data/names.js";
import { heroPool, freshPieces, readPlan, writePlan, onMap, markNear, pieceNear } from "./data/plan.js";

const TOOLS = [["move", "Move", "✥"], ["pen", "Pen", "✎"], ["arrow", "Arrow", "➚"], ["pin", "Pin", "⌖"], ["erase", "Erase", "⌫"]];
const INKS = [["silver", "Silver"], ["red", "Red"], ["t0", "Hidden King (white)"], ["t1", "Archmother (black)"]];
const TEAMS = ["Hidden King", "Archmother"];
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"})[c]);
const initials = (name) => String(name || "?").split(/[\s-]+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase();


export function createMapTable({ office, caseFile, root }) {

    root.innerHTML = `<h2 class="sr-only" tabindex="-1">The map table: plan a fight</h2>` +
        `<div class="mt-surface" aria-hidden="true"></div><div class="mt-keys" role="group" aria-label="Pieces on the map"></div>` +
        `<p class="mt-tag" aria-hidden="true"></p>` +
        `<div class="mt-bar"><div class="mt-tools" role="toolbar" aria-label="Map tools">` +
        TOOLS.map(([k, label, icon], i) => `<button type="button" class="mt-tool" data-tool="${k}" aria-pressed="${i ? "false" : "true"}" title="${label}"><i aria-hidden="true">${icon}</i><span>${label}</span></button>`).join("") +
        `</div><div class="mt-inks" role="group" aria-label="Ink">` +
        INKS.map(([k, label], i) => `<button type="button" class="mt-ink ink-${k}" data-ink="${k}" aria-pressed="${i ? "false" : "true"}" aria-label="${label} ink" title="${label}"></button>`).join("") +
        `</div><div class="mt-acts"><button type="button" data-act="undo">Undo</button><button type="button" data-act="clear">Clear ink</button><button type="button" data-act="reset">Reset pieces</button></div>` +
        `<label class="mt-who"><span class="mt-team"></span><select aria-label="Hero of the picked piece"></select></label></div>` +
        `<p class="mt-note sr-only" role="status"></p>`;
    const $ = (s) => root.querySelector(s);
    const surface = $(".mt-surface"), keys = $(".mt-keys"), tag = $(".mt-tag"), who = $(".mt-who select"), note = $(".mt-note");
    const state = {here: false, pool: [], pieces: [], ink: [], fallen: new Set(), lent: false, tool: "move", ink0: "silver",
        picked: 0, undo: [], loaded: false};

    const hero = (id) => (id != null && caseFile.lookups ? caseFile.lookups.hero(id) : null);
    const labelled = () => state.pieces.map((p) => ({...p, label: initials(hero(p.hero)?.name)}));


    // the plan as it stands, onto the table and into the browser's store
    function lay({instant = false, save = true} = {}) {

        office.table.pieces.set(labelled(), {instant});
        office.table.ink(state.ink, state.fallen);
        office.table.pieces.pick(state.here ? state.picked : -1);
        if(save && !state.lent && state.loaded)
            writePlan(globalThis.localStorage, state);
        // ink drawn over a match is kept with that match, not in the plan
        else if(save && state.lent)
            state.onInk?.(state.ink);
        buttons();
        roster();
        document.body.dataset.table = `${state.pieces.length}:${state.ink.length}`;

    }


    // remember the plan before a change, so Undo can take it back
    const remember = () => {

        state.undo.push(JSON.stringify({pieces: state.pieces, ink: state.ink}));
        if(state.undo.length > 60)
            state.undo.shift();

    };


    // the saved plan, once the heroes are known (the pieces stand in their rows until then)
    function load() {

        // away from the table the page's own numbers go first
        const { S, L } = caseFile.see(NEEDS.lineup, { later: !state.here });
        state.pool = heroPool(S, S && L);
        if(state.loaded && state.pieces.length)
            return;
        const plan = readPlan(globalThis.localStorage, state.pool);
        Object.assign(state, plan);
        state.loaded = !!S;
        lay({instant: true, save: false});

    }


    // one button over each crown, for the keyboard and screen readers (the pointer works on the map)
    // `move`: put them over the pieces now (in play they follow after the frame is drawn, with the pieces)
    function buttons({move = true} = {}) {

        if(keys.children.length !== state.pieces.length)
            keys.innerHTML = state.pieces.map((_, i) => `<button type="button" class="mt-piece" data-i="${i}"></button>`).join("");
        state.pieces.forEach((p, i) => {

            const b = keys.children[i];
            const name = hero(p.hero)?.name || "Hero";
            b.setAttribute("aria-label", `${name}, ${TEAMS[p.team]}${p.dead ? `, dead, back in ${p.respawn || 0} seconds` : ""}${p.x < 0 ? ", no position" : ""}${state.lent ? "" : ". Arrow keys move it."}`);
            b.classList.toggle("t1", p.team === 1);
            b.classList.toggle("on", i === state.picked);
            // a match's pieces: the heroes a finding is about ringed red, the dead with their countdown
            b.classList.toggle("marked", !!p.marked);
            b.classList.toggle("gone", p.x < 0);
            const cd = p.dead && p.respawn ? `${p.respawn}s` : "";
            if(b.textContent !== cd)
                b.textContent = cd;

        });
        if(move)
            place();

    }


    // keep the buttons and the name tag over the pieces as the camera moves
    function place() {

        if(!state.here)
            return;
        state.pieces.forEach((p, i) => {

            const b = keys.children[i];
            if(!b)
                return;
            const s = office.table.spot(p.x, p.y, 0.05);
            b.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px)`;

        });
        const p = state.pieces[state.picked];
        if(p) {

            const s = office.table.spot(p.x, p.y, 0.05);
            tag.textContent = hero(p.hero)?.name || "";
            tag.style.transform = `translate(${s.x.toFixed(1)}px, ${(s.y - 18).toFixed(1)}px)`;

        }

    }


    // the picked piece's hero, to change it, and its team
    function roster() {

        const p = state.pieces[state.picked];
        $(".mt-team").textContent = p ? TEAMS[p.team] : "";
        $(".mt-who").classList.toggle("t1", p?.team === 1);
        const opts = state.pool.map((id) => [id, hero(id).name]).sort((a, b) => a[1].localeCompare(b[1]));
        const want = opts.map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join("");
        if(who.dataset.opts !== String(opts.length)) {

            who.innerHTML = want;
            who.dataset.opts = String(opts.length);

        }
        if(p?.hero != null)
            who.value = String(p.hero);
        who.disabled = !p || !opts.length || state.lent;

    }


    function pick(i, {focus = false} = {}) {

        state.picked = i;
        office.table.pieces.pick(i);
        buttons();
        roster();
        if(focus)
            keys.children[i]?.focus();

    }


    function setTool(k) {

        state.tool = k;
        root.dataset.tool = k;
        root.querySelectorAll(".mt-tool").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tool === k)));

    }


    // ---- the pointer on the map

    let drag = null;
    surface.addEventListener("pointerdown", (e) => {

        if(!state.here || office.moving) {

            office.finish();
            return;

        }
        const at = office.table.at(e.clientX, e.clientY);
        if(!at?.inside)
            return;
        e.preventDefault();
        surface.setPointerCapture(e.pointerId);
        const [x, y] = onMap(at.x, at.y);
        if(state.tool === "move") {

            const i = pieceNear(state.pieces, x, y);
            if(i < 0 || state.lent)
                return;
            remember();
            pick(i);
            office.table.pieces.hold(i);
            // the piece keeps the distance from its middle to where it was grabbed
            drag = {kind: "move", i, dx: state.pieces[i].x - x, dy: state.pieces[i].y - y};
            follow(e);
            return;

        }
        remember();
        if(state.tool === "erase") {

            drag = {kind: "erase", hit: false};
            rub(x, y);
            return;

        }
        const m = {k: state.tool, c: state.ink0, p: [[+x.toFixed(4), +y.toFixed(4)]]};
        state.ink.push(m);
        if(state.tool === "arrow")
            m.p.push(m.p[0].slice());
        drag = state.tool === "pin" ? null : {kind: state.tool, m};
        lay();

    });


    function follow(e) {

        const at = office.table.at(e.clientX, e.clientY);
        if(!at || !drag)
            return;
        if(drag.kind === "move") {

            const [x, y] = onMap(at.x + drag.dx, at.y + drag.dy);
            Object.assign(state.pieces[drag.i], {x, y});
            office.table.pieces.set(labelled());
            place();
            return;

        }
        const [x, y] = onMap(at.x, at.y);
        if(drag.kind === "erase")
            return rub(x, y);
        const p = drag.m.p, last = p[p.length - 1];
        if(drag.kind === "arrow")
            p[1] = [+x.toFixed(4), +y.toFixed(4)];
        else if(Math.hypot(x - last[0], y - last[1]) > 0.004)
            p.push([+x.toFixed(4), +y.toFixed(4)]);
        office.table.ink(state.ink, state.fallen);

    }


    function rub(x, y) {

        const i = markNear(state.ink, x, y);
        if(i >= 0) {

            state.ink.splice(i, 1);
            drag.hit = true;
            office.table.ink(state.ink, state.fallen);

        }

    }


    surface.addEventListener("pointermove", (e) => drag && follow(e));
    const drop = () => {

        if(!drag)
            return;
        if(drag.kind === "move")
            office.table.pieces.hold(-1);
        // an eraser that touched nothing changed nothing, so it leaves nothing to undo
        if(drag.kind === "erase" && !drag.hit)
            state.undo.pop();
        drag = null;
        lay();

    };
    surface.addEventListener("pointerup", drop);
    surface.addEventListener("pointercancel", drop);


    // ---- the keyboard on a piece: arrows walk it, Shift for long steps

    keys.addEventListener("keydown", (e) => {

        const b = e.target.closest(".mt-piece");
        const step = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key];
        if(!b || !step || state.lent)
            return;
        e.preventDefault();
        const i = +b.dataset.i, p = state.pieces[i], d = e.shiftKey ? 0.05 : 0.012;
        remember();
        [p.x, p.y] = onMap(p.x + step[0] * d, p.y + step[1] * d);
        if(state.picked !== i)
            pick(i);
        lay();
        note.textContent = `${hero(p.hero)?.name || "Hero"} moved.`;

    });
    keys.addEventListener("focusin", (e) => {

        const b = e.target.closest(".mt-piece");
        if(b && +b.dataset.i !== state.picked)
            pick(+b.dataset.i);

    });
    keys.addEventListener("click", (e) => {

        const b = e.target.closest(".mt-piece");
        if(b)
            pick(+b.dataset.i);

    });


    // ---- the tool bar

    root.querySelector(".mt-bar").addEventListener("click", (e) => {

        const b = e.target.closest("button");
        if(!b)
            return;
        if(b.dataset.tool)
            return setTool(b.dataset.tool);
        if(b.dataset.ink) {

            state.ink0 = b.dataset.ink;
            root.querySelectorAll(".mt-ink").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
            return;

        }
        const act = b.dataset.act;
        if(act === "undo") {

            const last = state.undo.pop();
            if(!last)
                return void (note.textContent = "Nothing to undo.");
            const was = JSON.parse(last);
            // over a match only the ink is undone: the pieces are the match's
            Object.assign(state, state.lent ? {ink: was.ink} : was);
            note.textContent = "Undone.";

        }
        else if(act === "clear") {

            if(!state.ink.length)
                return;
            remember();
            state.ink = [];
            note.textContent = "Ink cleared.";

        }
        else if(act === "reset") {

            if(state.lent)
                return;
            remember();
            state.pieces = freshPieces(state.pool);
            note.textContent = "Pieces back in their rows.";

        }
        lay();

    });
    who.addEventListener("change", () => {

        const p = state.pieces[state.picked];
        if(!p)
            return;
        remember();
        p.hero = Number(who.value);
        lay();

    });

    office.afterDraw.push(place);
    setTool("move");
    load();


    return {
        // at the table or not: the tools show, the room's clicks go to the map
        show(here) {

            if(here === state.here)
                return;
            state.here = here;
            root.classList.toggle("away", !here);
            root.inert = !here;
            office.table.pieces.pick(here ? state.picked : -1);
            if(here)
                place();

        },
        // the numbers came in: the heroes are known now
        refresh() {

            if(state.loaded)
                return;
            load();
            roster();
            buttons();

        },
        // a match lays its own pieces ({team, hero, x, y, dead, respawn, marked}) and fallen structures
        // ("team:id"), with its own ink (onInk keeps it); the plan, its ink and its undo come back with
        // lend(null). Laying the same match again (`id`) only moves the pieces: `instant` in play.
        lend(match, {instant = false} = {}) {

            if(match && state.lent && state.lentId === match.id) {

                const fallen = (match.fallen || []).join();
                state.pieces = match.pieces;
                office.table.pieces.set(labelled(), {instant});
                if(fallen !== [...state.fallen].join()) {

                    state.fallen = new Set(match.fallen || []);
                    office.table.ink(state.ink, state.fallen);

                }
                buttons({move: false});
                return;

            }
            if(match) {

                state.saved ??= {pieces: state.pieces, ink: state.ink, undo: state.undo};
                Object.assign(state, {lent: true, lentId: match.id, onInk: match.onInk, pieces: match.pieces, ink: match.ink || [], undo: [],
                    fallen: new Set(match.fallen || [])});

            }
            else if(state.saved) {

                Object.assign(state, state.saved, {lent: false, lentId: null, onInk: null, saved: null, fallen: new Set()});

            }
            root.classList.toggle("lent", state.lent);
            state.picked = Math.min(state.picked, state.pieces.length - 1);
            lay({save: false, instant: !match});

        },
        // the moment on the table, with its ink, becomes the plan (Undo takes it back): six a side
        adopt() {

            if(!state.lent || !state.saved)
                return;
            const keep = state.pieces.filter((p) => p.x >= 0);
            const rows = freshPieces(state.pool);
            const pieces = [0, 1].flatMap((team) => {

                // a hero with no position stands in its team's row
                const mine = keep.filter((p) => p.team === team), lost = state.pieces.filter((p) => p.team === team && p.x < 0);
                return rows.filter((r) => r.team === team).map((r, i) => (mine[i] ? {team, hero: mine[i].hero, x: mine[i].x, y: mine[i].y, dead: false}
                    : {...r, hero: lost[i - mine.length]?.hero ?? r.hero}));

            });
            const ink = state.ink;
            Object.assign(state, state.saved, {lent: false, lentId: null, onInk: null, saved: null, fallen: new Set()});
            remember();
            Object.assign(state, {pieces, ink: JSON.parse(JSON.stringify(ink))});
            root.classList.remove("lent");
            lay();

        },
        get lent() {

            return state.lent;

        },
    };

}
