// What the visitor's hands do at the line-up: a name typed brings that hero out of the line, the mouse
// and the keyboard make people lean out, and the wheel, the arrows and the outline move the line.

import { findInLine } from "./data/heroline.js";
import { foundLine } from "./papers/heroes/line.js";
import { LINEUP } from "./office/stations/lineup.js";

const { slot: SLOT, lead: LEAD } = LINEUP;


// `state`: heroline.js's own; `box()`: the wall's size on the screen; `bring(x)`: move the line there;
// `open(a)`: pick that hero. Gives back find(), which reads the name field again.
export function wireHands({ root, office, state, scroller, ol, box, bring, open }) {

    const $ = (s) => root.querySelector(s);
    const input = $("input"), note = $(".lu-find p");
    // the scroller's place that puts a hero in the middle
    const middle = (id) => state.spots.get(id).x - box().width / 2 / box().m;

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
        if(ids.length && box())
            bring(middle(ids[0]));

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
        bring(middle(Number(to.dataset.id)));

    });
    // Tab onto someone out of view brings them to the middle
    ol.addEventListener("focusin", (e) => {

        const id = Number(e.target.closest("li")?.dataset.id), s = state.spots.get(id);
        const x = box() && s ? s.x * box().m - scroller.scrollLeft : null;
        if(x != null && (x < SLOT * box().m || x > box().width - SLOT * box().m))
            bring(middle(id));

    });
    // a plain mouse wheel moves the line sideways
    root.addEventListener("wheel", (e) => {

        if(Math.abs(e.deltaY) <= Math.abs(e.deltaX) || e.ctrlKey)
            return;
        e.preventDefault();
        scroller.scrollLeft += e.deltaY * (e.deltaMode ? 30 : 1);

    }, { passive: false });
    for(const [cls, dir] of [["back", -1], ["on", 1]])
        $(`.lu-step.${cls}`).addEventListener("click", () => bring(scroller.scrollLeft / box().m + dir * Math.max(SLOT, box().width / box().m - SLOT * 1.5)));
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

    return { find };

}
