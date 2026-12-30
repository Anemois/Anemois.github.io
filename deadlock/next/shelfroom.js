// The evidence shelf, joined up: every item stands in a tagged bag on the rack (stations/shelf.js),
// a shelf for each type and a row for each tier. Over each bag lies a real button, so a mouse,
// a tap, Tab and the arrow keys all point at bags; the one pointed at lifts and its tag card shows
// its numbers. The type and tier switches dim the bags left out (and on a narrow screen, or when a
// type is picked, the camera turns to that type's bay), a typed name brings that bag forward, and
// the clipboard on the hook holds the full sortable list. Over each bag lie its name and the item's
// picture as HTML, so both read sharp. Picking a bag carries it to the desk with its record.

import { itemRows, shelfOrder, shelfState, shelfAddress, matches, findItem, TYPES, TIERS } from "./data/items.js";
import { NEEDS } from "./data/names.js";
import { tagCard, listPaper, filterLinks, itemHref } from "./papers/items.js";
import { esc } from "./papers/file/parts.js";
import { lineUp } from "./office/paper.js";

const narrow = () => innerWidth < innerHeight;
// the item's picture in the bag, printed in greys; it goes if it fails, and the name stays
const picture = (it) => (/^https:\/\//.test(it.icon || "") ? `<img src="${esc(it.icon)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : "");
const finePointer = matchMedia("(hover: hover) and (pointer: fine)");


// `root`: the section over the rack; `go(address, {step})`: change the address; `open(address,
// from)`: a bag picked, carried from `from` (a world point) to its record on the desk
export function createShelf({ office, caseFile, root, go, open }) {

    root.innerHTML = `<h2 class="sr-only" tabindex="-1">The evidence shelf: every item in a tagged bag</h2>` +
        `<div class="ev-panel"><div class="ev-filters"></div>` +
        `<form class="ev-find" role="search"><label><span>Find an item</span><input type="search" name="find" autocomplete="off" spellcheck="false" placeholder="find by name"></label></form>` +
        `<button type="button" class="ev-hook">Take the list off the hook</button><p class="ev-count" role="status"></p></div>` +
        `<div class="ev-bags" role="list" aria-label="Evidence bags, by type and tier"></div>` +
        `<div class="ev-card" aria-live="polite" hidden></div>` +
        `<button type="button" class="ev-clip" tabindex="-1" aria-hidden="true" title="The register: every item, by the numbers"></button>` +
        `<article class="ev-list line-sheet" aria-label="The full list of items" hidden></article>`;
    const $ = (s) => root.querySelector(s);
    const bagsEl = $(".ev-bags"), card = $(".ev-card"), sheet = $(".ev-list"), input = $("input"), count = $(".ev-count");
    const state = { here: false, address: shelfState(""), rows: [], order: [], from: null, pointed: -1, focusNext: false, tapped: -1 };


    // the bags in shelf order; the rack is filled once for each new set of numbers. Away from the
    // shelf (an item's record on the desk) its numbers can wait
    const view = () => caseFile.see(NEEDS.shelf, { later: !state.here });
    function stock() {

        const { S, L } = view();
        if(!S || S === state.from)
            return;
        state.from = S;
        state.rows = itemRows(S, L.item);
        state.order = shelfOrder(state.rows).filter((r) => TYPES.some((t) => t.k === r.slot) && TIERS.some((t) => t.k === String(r.tier)));
        office.shelf.set(state.order.map((r) => ({
            name: r.name, mark: TYPES.find((t) => t.k === r.slot).mark, roman: TIERS.find((t) => t.k === String(r.tier)).roman,
            price: (r.cost || 0).toLocaleString("en-US"), bay: TYPES.findIndex((t) => t.k === r.slot), row: Number(r.tier) - 1,
        })));
        bagsEl.innerHTML = state.order.map((r, i) => `<a role="listitem" class="ev-bag" href="${esc(itemHref(r))}" data-i="${i}" tabindex="${i ? -1 : 0}" ` +
            `aria-label="${esc(r.name)}, ${esc(TYPES.find((t) => t.k === r.slot).label)}, tier ${TIERS.find((t) => t.k === String(r.tier)).roman}, ${(r.cost || 0).toLocaleString("en-US")} souls">` +
            `<span class="ev-in" aria-hidden="true">${picture(L.item(r.item_id))}<span class="ev-name">${esc(r.name)}</span></span></a>`).join("");
        fitNames();
        state.pointed = -1;
        apply();

    }


    // how long each name runs, in ems of the font this browser has (`--em`): shelf.css sizes the name by
    // it, so none is cut off. A long one keeps the whole of a narrow bag, without the picture, and the
    // longest are printed narrower, so their letters stay big enough to read
    function fitNames() {

        const names = [...bagsEl.querySelectorAll(".ev-name")];
        const ruler = document.createElement("div");
        ruler.className = "ev-ruler";
        ruler.innerHTML = names.map((el) => `<span class="ev-name">${el.innerHTML}</span>`).join("");
        root.append(ruler);
        const ems = [...ruler.children].map((el) => el.getBoundingClientRect().width / 100);
        ruler.remove();
        names.forEach((el, i) => {

            el.style.setProperty("--em", Math.max(3, ems[i]).toFixed(2));
            el.parentElement.classList.toggle("long", ems[i] > 8.5);
            el.classList.toggle("narrow", ems[i] > 9.5);

        });

    }


    // the address's filters: dim the bags left out, frame the bay, write the switches and the list
    function apply() {

        const a = state.address;
        office.shelf.light((b, i) => matches(state.order[i], a));
        const shown = state.order.filter((r) => matches(r, a)).length;
        count.textContent = state.order.length ? `${shown} of ${state.order.length} items on the shelf` : view().status === "none" ? "No item numbers came in. Reload the page to ask again." : "Bringing the evidence in…";
        $(".ev-filters").innerHTML = filterLinks(a);
        [...bagsEl.children].forEach((el, i) => el.classList.toggle("out", !matches(state.order[i], a)));
        const bay = TYPES.findIndex((t) => t.k === a.slot);
        office.shelf.frame(bay >= 0 ? bay : narrow() ? (state.pointed >= 0 ? TYPES.findIndex((t) => t.k === state.order[state.pointed].slot) : 0) : null);
        if(input.value !== a.find && document.activeElement !== input)
            input.value = a.find;
        if(a.find)
            bring(a.find, false);
        sheet.hidden = !a.list;
        root.classList.toggle("listed", a.list);
        $(".ev-hook").textContent = a.list ? "Hang the list back up" : "Take the list off the hook";
        $(".ev-hook").setAttribute("aria-expanded", String(a.list));
        if(a.list) {

            const left = sheet.querySelector(".list-scroll")?.scrollLeft || 0;
            sheet.innerHTML = state.rows.length ? listPaper(state.rows, a, state.from.general?.window?.days ?? 7) : `<p class="nothing">No item numbers came in. Reload the page to ask again.</p>`;
            const scroll = sheet.querySelector(".list-scroll");
            if(scroll)
                scroll.scrollLeft = left;

        }
        office.render();

    }


    // point at bag i (null: none): it lifts, and its card shows by it
    function point(i) {

        if(i === state.pointed)
            return;
        state.pointed = i ?? -1;
        office.shelf.point(i);
        if(state.pointed < 0) {

            card.hidden = true;
            return;

        }
        card.innerHTML = tagCard(state.order[i]);
        card.hidden = false;
        // on a narrow screen the camera follows to the bag's bay
        if(narrow() && state.address.slot === "all")
            office.shelf.frame(TYPES.findIndex((t) => t.k === state.order[i].slot));
        [...bagsEl.children].forEach((el, k) => el.tabIndex = k === i ? 0 : -1);

    }


    // a typed name brings its bag forward
    function bring(text, focus) {

        const r = findItem(state.order, text);
        const i = r ? state.order.indexOf(r) : -1;
        input.closest("form").classList.toggle("missing", !!text.trim() && i < 0);
        if(i < 0)
            return;
        point(i);
        if(focus)
            bagsEl.children[i]?.focus({ preventScroll: true });

    }


    // ---------------------------------------------------------------- the controls

    // a mouse that moves over a bag points at it (a bag that slides under a still mouse doesn't)
    bagsEl.addEventListener("pointermove", (e) => {

        const el = e.target.closest(".ev-bag");
        if(el && e.pointerType === "mouse")
            point(Number(el.dataset.i));

    });
    // a mouse that leaves the bags for anything else puts the bag back
    bagsEl.addEventListener("pointerout", (e) => {

        if(e.pointerType === "mouse" && !e.relatedTarget?.closest?.(".ev-bag"))
            point(null);

    });
    bagsEl.addEventListener("focusin", (e) => {

        const el = e.target.closest(".ev-bag");
        if(el)
            point(Number(el.dataset.i));

    });
    // a tap points at a bag first; a second tap on the same bag opens it; a click or Enter opens it
    bagsEl.addEventListener("click", (e) => {

        const el = e.target.closest(".ev-bag");
        if(!el || e.ctrlKey || e.metaKey || e.shiftKey || e.button)
            return;
        e.preventDefault();
        const i = Number(el.dataset.i);
        if(e.pointerType === "touch" && state.tapped !== i) {

            state.tapped = i;
            point(i);
            return;

        }
        state.tapped = -1;
        point(null);
        open(itemHref(state.order[i]), office.shelf.from(i));

    });
    // the arrow keys walk along a shelf (left, right) and between tiers or bays (up, down)
    bagsEl.addEventListener("keydown", (e) => {

        const i = state.pointed;
        if(i < 0 || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key))
            return;
        e.preventDefault();
        const here = state.order[i];
        const row = (r) => state.order.filter((x) => x.slot === here.slot && x.tier === r);
        let to = null;
        if(e.key === "ArrowLeft" || e.key === "ArrowRight")
            to = state.order[i + (e.key === "ArrowRight" ? 1 : -1)];
        else if(e.key === "Home" || e.key === "End")
            to = e.key === "Home" ? state.order[0] : state.order[state.order.length - 1];
        else {

            const next = row(here.tier + (e.key === "ArrowDown" ? 1 : -1));
            const at = row(here.tier).indexOf(here);
            to = next[Math.min(at, next.length - 1)];

        }
        if(to)
            bagsEl.children[state.order.indexOf(to)].focus({ preventScroll: true });

    });
    input.addEventListener("input", () => {

        bring(input.value, false);
        go(shelfAddress({ ...state.address, find: input.value.trim() }), { step: false });

    });
    $(".ev-find").addEventListener("submit", (e) => {

        e.preventDefault();
        bring(input.value, true);

    });
    const hook = () => {

        state.focusNext = true;
        go(shelfAddress({ ...state.address, list: !state.address.list }), { step: !state.address.list });

    };
    $(".ev-hook").addEventListener("click", hook);
    $(".ev-clip").addEventListener("click", hook);
    // the switches and the list's headers are links: a filter changes the address in place
    root.addEventListener("click", (e) => {

        const a = e.target.closest("a[data-turn]");
        if(!a)
            return;
        e.preventDefault();
        go(a.getAttribute("href"), { step: false });

    });


    // after every frame: show the HTML while the camera rests here, and keep each button on its bag
    office.afterDraw.push(() => {

        const at = state.here && office.info.place === "shelf" && !office.info.moving;
        if(root.classList.contains("away") === at) {

            root.classList.toggle("away", !at);
            root.inert = !at;

        }
        if(!at)
            return;
        const s = office.shelf.spots();
        s.bags.forEach((c, i) => {

            const el = bagsEl.children[i];
            if(!el)
                return;
            const x0 = Math.min(c[0].x, c[3].x), x1 = Math.max(c[1].x, c[2].x), y0 = Math.min(c[0].y, c[1].y), y1 = Math.max(c[2].y, c[3].y);
            el.style.transform = `translate(${x0.toFixed(1)}px, ${y0.toFixed(1)}px)`;
            el.style.width = `${(x1 - x0).toFixed(1)}px`;
            el.style.height = `${(y1 - y0).toFixed(1)}px`;
            el.hidden = x1 < 0 || x0 > innerWidth;

        });
        const [c0, , c2] = s.clip;
        Object.assign($(".ev-clip").style, { transform: `translate(${c0.x.toFixed(1)}px, ${c0.y.toFixed(1)}px)`, width: `${(c2.x - c0.x).toFixed(1)}px`, height: `${(c2.y - c0.y).toFixed(1)}px` });
        // the card stands beside the pointed bag, above it when there is room (a phone keeps it at the foot)
        if(state.pointed >= 0 && !card.hidden && !narrow()) {

            const c = s.bags[state.pointed];
            const r = card.getBoundingClientRect();
            const mid = (c[0].x + c[1].x) / 2, top = Math.min(c[0].y, c[1].y), bottom = Math.max(c[2].y, c[3].y);
            const x = Math.max(8, Math.min(innerWidth - r.width - 8, mid - r.width / 2));
            const y = top - r.height - 14 > 70 ? top - r.height - 14 : Math.min(innerHeight - r.height - 8, bottom + 14);
            card.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`;

        }
        else
            card.style.transform = "";
        if(state.focusNext) {

            state.focusNext = false;
            (state.address.list ? sheet.querySelector("h2") : $("h2"))?.focus({ preventScroll: true });

        }

    });

    return {
        // the address changed; `here`: it names the shelf, `query`: what stands after the "?"
        show(here, query) {

            const before = state.here, was = state.address;
            state.here = here;
            if(!here) {

                point(null);
                return;

            }
            state.address = shelfState(query);
            stock();
            if(!before || was.list !== state.address.list)
                state.focusNext = true;
            apply();

        },
        // numbers came, or newer ones did
        refresh() {

            if(state.here && (view().S !== state.from || !state.from)) {

                stock();
                apply();

            }

        },
        get rows() {

            return state.order;

        },
        // the item's bag on the shelf for its record: {i, name, mark, from}, or null
        bagOf(slug) {

            stock();
            const i = state.order.findIndex((r) => r.slug === slug);
            if(i < 0)
                return null;
            const r = state.order[i];
            return { i, name: r.name, mark: TYPES.find((t) => t.k === r.slot).mark, from: office.shelf.from(i) };

        },
    };

}
