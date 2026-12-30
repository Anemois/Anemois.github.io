// The line-up, joined up: the heroes at the picked rank stand along the wall in the room, with
// their pictures, placards and the controls as real HTML over it. The line is a real scroller, so
// a wheel, a swipe, the arrow keys and Tab all move it, and the room follows. Typing a name brings
// that hero out of the line; the one picked steps forward holding their file, which goes to the desk,
// and steps back once it is returned. The clipboard holds the full list.

import { heroLine, lineState, lineAddress } from "./data/heroline.js";
import { NEEDS } from "./data/names.js";
import { wallMarkup, suspect, rankTabs, countLine, tiersOf, tierSign, outline } from "./papers/heroes/line.js";
import { createList } from "./herolist.js";
import { wireHands } from "./linehands.js";
import { lineUp } from "./office/paper.js";
import { LINEUP, standing, wallWidth } from "./office/stations/lineup.js";

const { slot: SLOT, gap: GAP, half: HALF, lead: LEAD } = LINEUP;
const SCALE = [0.56, 0.54, 0.52, 0.5, 0.48, 0.46, 0.44];
const narrow = () => innerWidth < 640;


// `root`: the section over the wall; `sheet`: the element lined up with the clipboard's paper;
// `go(address, {step})`: change the address, as a new step or in place; `onPick(id)`: a hero was picked
export function createLineup({ office, caseFile, root, sheet, go, reduced, onPick = () => {} }) {

    root.innerHTML = wallMarkup(SCALE);
    const $ = (s) => root.querySelector(s);
    const scroller = $(".lu-scroll"), ol = $(".lu-line"), input = $("input"), signs = $(".lu-signs");

    const state = { here: false, address: lineState(""), line: null, from: null, spots: new Map(), length: 0, tiers: [], found: null, leaving: null, centre: null, want: null };
    // the size of the wall on the screen, measured when the camera has come to rest
    let box = null;
    let focusNext = false;
    const list = createList({ office, sheet });
    // with a hero's file on the desk the wall is out of sight, so its numbers come after that file's
    const view = () => caseFile.see(NEEDS.lineup, { later: !state.here });

    // ---------------------------------------------------------------- who stands where

    // the line for the rank in the address; with `walk` everyone walks to their new place
    function stand(walk) {

        const { S, L, status } = view();
        const line = S ? heroLine(S, L.hero, state.address.rank) : null;
        const none = $(".lu-none");
        none.hidden = !!line?.rows.length;
        if(!line?.rows.length) {

            none.textContent = S || status === "none" ? "No hero numbers came in, so nobody is in the line. Reload the page to ask again." : "Bringing them in…";
            state.line = null;
            return;

        }
        state.line = line;
        state.from = S;
        const tiers = tiersOf(line.rows);
        let x = LEAD;
        state.spots = new Map();
        state.tiers = tiers.map((t) => {

            const start = x;
            for(const r of t.rows) {

                state.spots.set(r.hero_id, { x: x + SLOT / 2, h: standing(r.win_rate) });
                x += SLOT;

            }
            x += GAP;
            return { ...t, start, end: x - GAP };

        });
        state.length = x - GAP + 0.12;

        // the same element stays with its hero, so pictures don't load again; the list is in the line's order
        const old = new Map([...ol.children].map((li) => [Number(li.dataset.id), li]));
        ol.replaceChildren(...line.rows.map((r) => {

            const li = old.get(r.hero_id) || document.createElement("li");
            li.dataset.id = r.hero_id;
            const img = li.querySelector("img");
            const next = document.createElement("div");
            next.innerHTML = suspect(r, line.rank);
            const a = next.firstChild;
            const fresh = a.querySelector("img");
            if(img && fresh && img.getAttribute("src") === fresh.getAttribute("src"))
                fresh.replaceWith(img);
            else if(fresh)
                watch(fresh, r.hero_id);
            li.replaceChildren(a);
            return li;

        }));
        $(".lu-count").textContent = countLine(line);
        $(".lu-ranks").innerHTML = rankTabs(line.rank);
        signs.innerHTML = state.tiers.map((t) => `<div>${tierSign(t)}</div>`).join("");
        $(".lu-outline").innerHTML = outline(line.rows, (rate) => (standing(rate) - 1.1) / 1.04);
        office.line.set([...state.spots].map(([id, s]) => ({ id, ...s })), state.tiers.map((t) => ({ key: t.tier, x: t.start - GAP / 2 })).slice(1), { walk });
        document.body.dataset.lineup = line.rank;
        // until the wall is measured, the line stands as it will on arrival, so nobody jumps
        if(!box)
            office.line.scroll(Math.min(HALF, wallWidth(innerWidth / innerHeight) / 2));
        find();
        box = null;

    }

    // a picture shows only once it has loaded; without one the hero stays a black figure
    function watch(img, id) {

        const ok = () => {

            img.classList.add("in");
            office.line.face(id);

        };
        img.addEventListener("load", ok);
        img.addEventListener("error", () => img.remove());
        if(img.complete && img.naturalWidth)
            ok();

    }

    // ---------------------------------------------------------------- lining the HTML up

    // pixels per metre along the line, and where heights fall on the screen
    function measure() {

        const [a, b, c, d] = office.screen([office.line.at(0, 1), office.line.at(1, 1), office.line.at(0, 2), office.line.at(0, 0.56)]);
        const m = b.x - a.x;
        const width = Math.min(innerWidth, 2 * HALF * m);
        box = { m, w: innerWidth, h: innerHeight, width, left: (innerWidth - width) / 2, y: (h) => c.y + (2 - h) * (a.y - c.y), foot: d.y };
        root.style.setProperty("--slot", `${(SLOT * m).toFixed(2)}px`);
        root.style.setProperty("--m", `${m.toFixed(2)}px`);
        Object.assign(scroller.style, { left: `${box.left}px`, width: `${width}px`, top: `${box.y(2.36)}px`, height: `${box.foot - box.y(2.36)}px` });
        ol.style.width = `${Math.max(width, state.length * m)}px`;
        [...$(".lu-scale").children].forEach((s, i) => (s.style.transform = `translate(${box.left}px, ${box.y(standing(SCALE[i])).toFixed(1)}px) translateY(-50%)`));
        signs.style.top = `${box.y(2.17)}px`;
        for(const el of root.querySelectorAll(".lu-step"))
            el.style.top = `${box.y(1.0)}px`;
        root.style.setProperty("--foot", `${innerHeight - box.y(0.6)}px`);
        // whoever's file was opened by its address stands in the middle when you first come here
        if(state.spots.has(state.centre))
            bring(state.spots.get(state.centre).x - box.width / 2 / m, false);
        state.centre = null;
        follow();

    }

    // the room's line, moved so `id` stands as near the middle as the line's ends allow
    function centreOn(id) {

        const s = state.spots.get(id), half = Math.min(HALF, wallWidth(innerWidth / innerHeight) / 2);
        if(!s)
            return;
        state.centre = id;
        box = null;
        office.line.scroll(Math.max(half, Math.min(state.length - half, s.x)));

    }

    // every hero's element over their figure; whoever stands forward is nearer, so larger
    function dress() {

        const top = box.y(2.36);
        for(const li of ol.children) {

            const f = office.line.figures.get(Number(li.dataset.id));
            if(!f)
                continue;
            let x = f.x * box.m, y = box.y(f.h), size = office.line.sizeOf(f);
            if(f.id === office.line.picked) {

                const [head, below] = office.screen(office.line.headOf(f));
                x = head.x - box.left + scroller.scrollLeft;
                y = head.y;
                size *= (below.y - head.y) / box.m;

            }
            li.style.transform = `translate(${(x - SLOT / 2 * box.m).toFixed(1)}px, ${(y - top).toFixed(1)}px) scale(${size.toFixed(3)})`;

        }

    }

    // the room follows the scroller: the wall's middle is the scroller's middle
    function follow() {

        if(!box)
            return;
        const x = scroller.scrollLeft / box.m;
        office.line.scroll(x + box.width / 2 / box.m);
        // a tier's sign stays over the part of it that is in view
        state.tiers.forEach((t, i) => {

            const el = signs.children[i];
            const from = Math.max(0, (t.start - x) * box.m), to = (t.end - x) * box.m;
            const at = Math.min(from, to - el.offsetWidth);
            el.style.transform = `translateX(${(box.left + at).toFixed(1)}px)`;
            el.classList.toggle("off", to < el.offsetWidth * 0.8 || from > box.width - 20);

        });
        // the part of the line in view, marked on the outline
        const seen = [...state.spots].filter(([, s]) => s.x > x + SLOT / 3 && s.x < x + box.width / box.m - SLOT / 3).map(([id]) => String(id));
        for(const i of root.querySelectorAll(".lu-outline i"))
            i.classList.toggle("seen", seen.includes(i.dataset.id));
        $(".lu-step.back").disabled = scroller.scrollLeft < 4;
        $(".lu-step.on").disabled = scroller.scrollLeft > scroller.scrollWidth - scroller.clientWidth - 4;

    }

    const bring = (x, smooth = true) => scroller.scrollTo({ left: x * box.m, behavior: smooth && !reduced() ? "smooth" : "instant" });

    // the picked hero steps forward and holds up their file; then it goes to the desk (afterDraw)
    function open(a) {

        if(state.leaving)
            return;
        const id = Number(a.dataset.hero), at = state.spots.get(id).x * box.m - scroller.scrollLeft;
        if(at < 0 || at > box.width)
            bring(state.spots.get(id).x - box.width / 2 / box.m, false);
        state.leaving = a.getAttribute("href");
        onPick(id);
        office.line.out([]);
        forward(id);
        office.line.pick(id, { instant: reduced() });

    }

    // marks who stands forward: the light is on them, and everyone else's picture goes dark
    function forward(id) {

        root.classList.toggle("picking", id != null);
        for(const li of ol.children)
            li.classList.toggle("picked", Number(li.dataset.id) === id);

    }

    // the name field, the arrows, the wheel and whoever the mouse or the keyboard points at (linehands.js)
    const { find } = wireHands({ root, office, state, scroller, ol, box: () => box, bring, open });
    scroller.addEventListener("scroll", follow, { passive: true });

    // ---------------------------------------------------------------- ranks and the clipboard

    // a filter or a column changes the address in place; the focus stays on it
    const inPlace = (e) => {

        const a = e.target.closest("a[data-rank], a[data-turn]");
        const hero = e.target.closest("a[href^='#/hero/']");
        if(!(a || hero) || e.ctrlKey || e.metaKey || e.shiftKey || e.button)
            return;
        e.preventDefault();
        // a hero on the clipboard's list: their file is a new step
        if(hero)
            return go(hero.getAttribute("href"), { step: true });
        const keep = a.dataset.rank ? [root, `[data-rank="${a.dataset.rank}"]`] : [sheet, `[data-turn="${a.dataset.turn}"]`];
        go(a.getAttribute("href"), { step: false });
        keep[0].querySelector(keep[1])?.focus({ preventScroll: true });

    };
    $(".lu-ranks").addEventListener("click", inPlace);
    sheet.addEventListener("click", inPlace);
    $(".lu-list").addEventListener("click", () => go(lineAddress({ ...state.address, list: true }), { step: true }));

    // after every frame: show the HTML while the camera rests here, and keep it on the figures
    office.afterDraw.push(() => {

        const at = state.here && office.info.place === "lineup" && !office.info.moving;
        const up = office.line.state.up, asked = state.address.list;
        const showLine = at && !asked && up < 0.3;
        // the lamp comes on when you arrive and goes out as you leave; on a hero who stands forward it
        // stays while the camera can still see them
        const { moving, progress } = office.info, held = office.line.holding != null;
        if(at || (held && state.here && progress > 0.45))
            office.line.light(true);
        else if(held && !state.here && (!moving || progress > 0.45))
            office.line.light(false);
        if(root.classList.contains("away") === showLine) {

            root.classList.toggle("away", !showLine);
            root.inert = !showLine;
            office.line.faces(showLine);
            office.render();

        }
        if(at && (!box || box.w !== innerWidth || box.h !== innerHeight))
            measure();
        // the file is up: off to the desk. And once it is back, whoever holds it steps back in line
        if(at && state.leaving && !office.line.stepping) {

            const to = state.leaving;
            state.leaving = null;
            go(to, { step: true });

        }
        else if(at && !state.leaving && office.line.holding != null && !office.folder.out && office.line.state.light === 1) {

            office.line.pick(null, { instant: reduced() });
            forward(null);

        }
        if(at && box) {

            dress();
            const paper = office.screen(office.line.paper());
            if(showLine)
                lineUp($(".lu-list"), paper);
            list.follow(asked ? up : 0, paper);

        }
        else
            sheet.hidden = true;
        // arriving puts the cursor in the name field, except where that would open a phone's keyboard
        if(showLine && focusNext && !office.line.moving) {

            focusNext = false;
            const a = document.activeElement;
            const back = ol.querySelector(`[data-hero="${state.back}"]`);
            if(back)
                back.focus({ preventScroll: true });
            else if(!a || a === document.body || a.closest("#leads, #line-sheet") || a === root)
                (matchMedia("(hover: hover)").matches && !narrow() ? input : $("h2")).focus({ preventScroll: true });

        }

    });

    return {
        // the address changed; `here`: it names this wall, `query`: what stands after the "?"
        show(here, query, { instant = false } = {}) {

            const was = state.address, before = state.here;
            state.here = here;
            if(!here) {

                state.leaving = null;
                if(office.line.holding == null || instant)
                    office.line.light(false);
                office.line.clipboard(false, { instant });
                return;

            }
            state.address = lineState(query);
            const rankChanged = was.rank !== state.address.rank;
            if(!state.line || rankChanged || state.from !== view().S)
                stand(before && rankChanged && !state.address.list && !instant && !reduced());
            // coming back from a hero's file, the keyboard goes to that hero
            if(!before) {

                state.back = office.line.holding;
                forward(state.back);
                if(rankChanged && state.back != null)
                    centreOn(state.back);

            }
            if(state.address.list) {

                list.write(state.line, state.address);
                if(!was.list || !before)
                    list.focus();

            }
            else if(was.list || !before)
                focusNext = true;
            office.line.clipboard(state.address.list, { instant: instant || reduced() });
            if(instant || reduced()) {

                office.line.light(true);
                office.line.finish();

            }
            office.render();

        },
        // a hero's file lies on the desk: they are the one standing forward here, so the file has
        // somewhere to go back to. Someone not picked at the wall is moved to its middle. Without their
        // numbers yet it is done when those come; null: no hero's file lies there
        hold(slug, query) {

            state.want = slug && { slug, query };
            if(!slug)
                return;
            const id = caseFile.lookups?.heroBySlug(slug);
            if(id == null || !view().S || office.line.holding === id)
                return;
            if(!state.line) {

                state.address = lineState(query);
                stand(false);

            }
            centreOn(id);
            office.line.pick(id, { instant: true });

        },
        // numbers came, or newer ones did
        refresh() {

            if(state.want)
                this.hold(state.want.slug, state.want.query);
            if(!state.here && !state.line || state.line && state.from === view().S)
                return;
            stand(false);
            if(state.address.list)
                list.write(state.line, state.address);
            office.render();

        },
    };

}
