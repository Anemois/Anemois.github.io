// The line-up, joined up: the heroes at the picked rank stand along the wall in the room, with
// their pictures, placards and the controls as real HTML over it. The line is a real scroller, so
// a wheel, a swipe, the arrow keys and Tab all move it, and the room follows. Typing a name brings
// that hero out of the line; picking one opens their page. The clipboard holds the full list.

import { heroLine, lineState, lineAddress, findInLine } from "./data/heroline.js";
import { suspect, rankTabs, countLine, tiersOf, tierSign, outline, foundLine } from "./papers/heroes/line.js";
import { createList } from "./herolist.js";
import { lineUp } from "./office/paper.js";
import { LINEUP, standing, wallWidth } from "./office/stations/lineup.js";

const { slot: SLOT, gap: GAP, half: HALF } = LINEUP;
// room before the first hero, for the win-rate scale (metres)
const LEAD = 0.3;
const SCALE = [0.56, 0.54, 0.52, 0.5, 0.48, 0.46, 0.44];
const narrow = () => innerWidth < 640;


// `root`: the section over the wall; `sheet`: the element lined up with the clipboard's paper;
// `go(address, {step})`: change the address, as a new step or in place
export function createLineup({ office, caseFile, root, sheet, go, reduced }) {

    root.innerHTML =
        `<header class="lu-head"><div class="lu-title"><h2 tabindex="-1">The line-up</h2><p class="lu-count"></p></div>` +
        `<nav class="lu-ranks" aria-label="Rank"></nav>` +
        `<form class="lu-find" role="search"><label><span>Name</span><input type="search" autocomplete="off" spellcheck="false" enterkeyhint="go" placeholder="Call a hero"></label><p role="status" aria-live="polite"></p></form></header>` +
        `<div class="lu-scale" aria-hidden="true">${SCALE.map((p) => `<span${p === 0.5 ? ` class="even"` : ""}>${Math.round(p * 100)}%</span>`).join("")}</div>` +
        `<div class="lu-signs" aria-hidden="true"></div>` +
        `<div class="lu-scroll" tabindex="-1"><ol class="lu-line" aria-label="Heroes, best win rate first"></ol></div>` +
        `<p class="lu-none" role="status" hidden></p>` +
        `<button class="lu-step back" type="button" aria-label="Move along the line to stronger heroes">‹</button><button class="lu-step on" type="button" aria-label="Move along the line to weaker heroes">›</button>` +
        `<nav class="lu-outline" aria-label="Jump to a tier"></nav>` +
        `<button class="lu-list" type="button"><b>Full list</b><small>all the numbers</small></button>`;
    const $ = (s) => root.querySelector(s);
    const scroller = $(".lu-scroll"), ol = $(".lu-line"), input = $("input"), note = $(".lu-find p"), signs = $(".lu-signs");

    const state = { here: false, address: lineState(""), line: null, from: null, spots: new Map(), length: 0, tiers: [], found: null, leaving: false };
    // the size of the wall on the screen, measured when the camera has come to rest
    let box = null;
    let focusNext = false;
    const list = createList({ office, sheet });

    // ---------------------------------------------------------------- who stands where

    // the line for the rank in the address; with `walk` everyone walks to their new place
    function stand(walk) {

        const S = caseFile.snapshot;
        const H = (h) => caseFile.lookups.hero(h);
        const line = S ? heroLine(S, H, state.address.rank) : null;
        const none = $(".lu-none");
        none.hidden = !!line?.rows.length;
        if(!line?.rows.length) {

            none.textContent = S || caseFile.info.status === "none" ? "No hero numbers came in, so nobody is in the line. Reload the page to ask again." : "Bringing them in…";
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
        follow();

    }

    // every hero's element over their figure
    function dress() {

        const top = box.y(2.36);
        for(const li of ol.children) {

            const f = office.line.figures.get(Number(li.dataset.id));
            if(f)
                li.style.transform = `translate(${((f.x - SLOT / 2) * box.m).toFixed(1)}px, ${(box.y(f.h) - top).toFixed(1)}px) scale(${office.line.sizeOf(f).toFixed(3)})`;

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

    // ---------------------------------------------------------------- calling a name

    function find() {

        if(!state.line)
            return;
        const text = input.value.trim();
        const found = findInLine(state.line.rows, text);
        state.found = text ? found : null;
        root.classList.toggle("calling", !!text && found.length > 0);
        note.textContent = foundLine(found, text);
        note.classList.toggle("nobody", !!text && !found.length);
        const ids = found.map((r) => r.hero_id);
        for(const li of ol.children)
            li.classList.toggle("called", ids.includes(Number(li.dataset.id)));
        for(const i of root.querySelectorAll(".lu-outline i"))
            i.classList.toggle("called", ids.includes(Number(i.dataset.id)));
        office.line.out(ids.length <= 3 ? ids : ids.slice(0, 1));
        if(ids.length && box)
            bring(state.spots.get(ids[0]).x - box.width / 2 / box.m);

    }

    // the picked hero steps out of the line, then their page opens
    function open(a) {

        if(state.leaving)
            return;
        state.leaving = true;
        const id = Number(a.dataset.hero);
        office.line.out([id]);
        a.closest("li").classList.add("picked");
        setTimeout(() => {

            state.leaving = false;
            location.assign(a.href);

        }, reduced() ? 0 : 260);

    }

    ol.addEventListener("click", (e) => {

        const a = e.target.closest("a");
        if(!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button)
            return;
        e.preventDefault();
        open(a);

    });
    // whoever the mouse or the keyboard points at leans out of the line
    const lean = (e) => office.line.out([Number(e.target.closest("li")?.dataset.id)]);
    const rest = () => !state.leaving && office.line.out((state.found || []).slice(0, 3).map((r) => r.hero_id));
    ol.addEventListener("focusin", lean);
    ol.addEventListener("focusout", rest);
    ol.addEventListener("pointerover", (e) => e.pointerType === "mouse" && e.target.closest("li") && lean(e));
    ol.addEventListener("pointerleave", rest);
    ol.addEventListener("keydown", (e) => {

        const li = e.target.closest("li");
        const to = { ArrowRight: li?.nextElementSibling, ArrowLeft: li?.previousElementSibling, Home: ol.firstElementChild, End: ol.lastElementChild }[e.key];
        if(!to)
            return;
        e.preventDefault();
        to.firstChild.focus({ preventScroll: true });
        bring(state.spots.get(Number(to.dataset.id)).x - box.width / 2 / box.m);

    });
    // Tab onto someone out of view brings them to the middle
    ol.addEventListener("focusin", (e) => {

        const s = state.spots.get(Number(e.target.closest("li")?.dataset.id));
        const x = box && s ? s.x * box.m - scroller.scrollLeft : null;
        if(x != null && (x < SLOT * box.m || x > box.width - SLOT * box.m))
            bring(s.x - box.width / 2 / box.m);

    });
    scroller.addEventListener("scroll", follow, { passive: true });
    // a plain mouse wheel moves the line sideways
    root.addEventListener("wheel", (e) => {

        if(Math.abs(e.deltaY) <= Math.abs(e.deltaX) || e.ctrlKey)
            return;
        e.preventDefault();
        scroller.scrollLeft += e.deltaY * (e.deltaMode ? 30 : 1);

    }, { passive: false });
    for(const [cls, dir] of [["back", -1], ["on", 1]])
        $(`.lu-step.${cls}`).addEventListener("click", () => bring(scroller.scrollLeft / box.m + dir * Math.max(SLOT, box.width / box.m - SLOT * 1.5)));
    $(".lu-outline").addEventListener("click", (e) => {

        const t = state.tiers.find((t) => t.tier === e.target.closest("button")?.dataset.tier);
        if(t)
            bring(t === state.tiers[0] ? 0 : t.start - LEAD);

    });

    input.addEventListener("input", find);
    input.addEventListener("keydown", (e) => {

        // Escape first clears the name, and only then leaves the wall
        if(e.key === "Escape" && input.value) {

            e.stopPropagation();
            e.preventDefault();
            input.value = "";
            find();

        }
        const first = state.found?.[0]?.hero_id;
        if(e.key === "ArrowDown") {

            e.preventDefault();
            (first ? ol.querySelector(`[data-hero="${first}"]`) : ol.querySelector("a"))?.focus({ preventScroll: true });

        }

    });
    $(".lu-find").addEventListener("submit", (e) => {

        e.preventDefault();
        const first = state.found?.[0]?.hero_id;
        if(first)
            open(ol.querySelector(`[data-hero="${first}"]`));

    });

    // ---------------------------------------------------------------- ranks and the clipboard

    // a filter or a column changes the address in place; the focus stays on it
    const inPlace = (e) => {

        const a = e.target.closest("a[data-rank], a[data-turn]");
        if(!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button)
            return;
        e.preventDefault();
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
        if(at)
            office.line.light(true);
        if(root.classList.contains("away") === showLine) {

            root.classList.toggle("away", !showLine);
            root.inert = !showLine;
            office.line.faces(showLine);
            office.render();

        }
        if(at && (!box || box.w !== innerWidth || box.h !== innerHeight))
            measure();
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
            if(!a || a === document.body || a.closest("#leads, #line-sheet") || a === root)
                (matchMedia("(hover: hover)").matches && !narrow() ? input : $("h2")).focus({ preventScroll: true });

        }

    });

    return {
        // the address changed; `here`: it names this wall, `query`: what stands after the "?"
        show(here, query, { instant = false } = {}) {

            const was = state.address, before = state.here;
            state.here = here;
            if(!here) {

                office.line.light(false);
                office.line.clipboard(false, { instant });
                return;

            }
            state.address = lineState(query);
            const rankChanged = was.rank !== state.address.rank;
            if(!state.line || rankChanged || state.from !== caseFile.snapshot)
                stand(before && rankChanged && !state.address.list && !instant && !reduced());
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
        // the snapshot came, or a newer one did
        refresh() {

            if(!state.here && !state.line)
                return;
            stand(false);
            if(state.address.list)
                list.write(state.line, state.address);
            office.render();

        },
    };

}
