// The item shelf of godot.html: every item in the shop's own picture on a stone as high as it wins, on three steel shelves for one price, a shelf
// for each type (data/shelf.js). It is a page of its own accord, there before the room or without it, as the match projector is (reels.js): the
// room (godot/stations/shelf/) has the wall behind it, and on a walk says where the shelves are. An item picked comes forward, and its file goes to the desk.
// plain.js brings this script when someone goes there; the line to the room comes from bridge.js.

import { itemRows, shelfState, shelfAddress, TYPES, TIERS } from "./data/items.js";
import { rackOf, spanOf, calledBy, FIRST } from "./data/shelf.js";
import { NEEDS } from "./data/names.js";
import { shelfTitle, shelfTabs, shelves, shelfLine, itemLine, calledLine } from "./papers/shelf.js";
import { esc } from "./papers/folders.js";
import { layOn } from "./lay.js";
import { ADDRESS, queryFromHash } from "./address.js";
import { asOf } from "./asof.js";

// the lowest shelf there may be (px): a window that is lower has the shelves under one another to slide through
const LOWEST = 196, LOWEST_NARROW = 226;
// the least of a stone that shows, its cap
const CAP = 13;
// pictures that are asked for beyond the last one in view
const AHEAD = 2;
const narrow = () => matchMedia("(max-width: 639px)").matches;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;


// `turn(address)`: another address in the place of this one
export function openShelf({ caseFile, turn }) {

    const root = document.createElement("section");
    root.className = "sf away";
    root.setAttribute("aria-label", "The item shelf");
    root.innerHTML = `<header class="ls-head sf-head"><a class="ls-back" href="${ADDRESS.board}" aria-label="Back to the board">←</a><h2 tabindex="-1">What wins</h2><nav class="sf-tabs"></nav>` +
        `<form class="ls-find" role="search"><input type="search" autocomplete="off" spellcheck="false" enterkeyhint="go" placeholder="Find an item" aria-label="Find an item"><p role="status" aria-live="polite"></p></form></header>` +
        `<div class="sf-rack"></div><p class="ls-none" role="status" hidden></p><footer class="sf-foot"><p></p><a class="ls-list">All numbers</a></footer>`;
    // (what the shelves and the stones are photographed from: dev/deadlock/office3d/shelf.py)
    for(const [name, file] of Object.entries(window.godot?.rack || {}))
        root.style.setProperty(`--${name}`, `url("${new URL(file, location.href)}")`);
    document.body.append(root);
    const $ = (s) => root.querySelector(s);
    const rack = $(".sf-rack"), tabs = $(".sf-tabs"), input = $("input"), note = $(".ls-find p"), foot = $(".sf-foot p"), none = $(".ls-none");
    // `shown`: the shelves that stand there; `focus`: the item the keyboard goes to once it can be seen, 0 for the field; `tops`: how far each
    // shelf was pulled; `from`: the item whose file lies on the desk, and where it stood; `find`: what was typed; `room`: a word to the room
    const now = { here: false, S: null, L: null, t: 0, rows: [], shown: null, key: "", focus: null, tops: new Map(), from: null, find: "", called: [], room: null };

    const li = (slug) => rack.querySelector(`li[data-slug="${CSS.escape(slug)}"]`);
    const rowOf = (el) => now.rows.find((r) => r.slug === el?.closest?.("li")?.dataset.slug);


    // ------------------------------------------------------------ the shelves

    // a picture is asked for once its item is in view, and those of the next few with it
    const load = (img) => {

        if(!img || img.src)
            return;
        img.onload = () => img.classList.add("in");
        img.onerror = () => {

            img.onerror = null;
            img.src = img.dataset.else;

        };
        img.src = img.dataset.src;

    };
    const views = new IntersectionObserver((seen) => {

        for(const { isIntersecting, target } of seen)
            if(isIntersecting) {

                views.unobserve(target);
                for(let el = target, i = 0; el && i <= AHEAD; el = el.nextElementSibling, i++)
                    load(el.querySelector("img"));

            }

    });


    // everything on the shelves hangs on their height
    function measure() {

        const n = now.shown?.shelves.length;
        if(!n || !rack.clientHeight)
            return;
        const small = narrow(), high = Math.max(small ? LOWEST_NARROW : LOWEST, Math.floor(rack.clientHeight / n));
        // from the shelf's front up: the stones, the pictures (the first is larger), and on a phone the shelf's name over them
        const lip = small ? 54 : 62, wall = high - lip - (small ? 26 : 8), first = Math.round(wall * 0.62);
        const set = { high, lip, first, size: Math.round(wall * (n > 3 ? 0.55 : 0.48)), point: (wall - first - CAP) / now.span, cap: CAP };
        for(const [name, v] of Object.entries(set))
            rack.style.setProperty(`--${name}`, `${+v.toFixed(3)}px`);
        steps();

    }


    // which shelf goes on beyond its edges
    function steps(rows = rack.querySelectorAll(".sf-row")) {

        for(const row of rows) {

            const [back, on] = row.parentNode.querySelectorAll(".ls-step");
            back.disabled = row.scrollLeft < 2;
            on.disabled = row.scrollLeft > row.scrollWidth - row.clientWidth - 2;
            row.parentNode.classList.toggle("whole", back.disabled && on.disabled);

        }

    }


    const keep = () => rack.querySelectorAll(".sf-row").forEach((row) => now.tops.set(`${now.key}/${row.parentNode.dataset.key}`, row.scrollLeft));


    function fill(state) {

        const { L } = now, shown = rackOf(now.rows, state), key = `${shown.by}/${shown.key}`;
        if(now.key)
            keep();
        const on = document.activeElement?.closest?.("li")?.dataset.slug;
        Object.assign(now, { shown, key, span: spanOf(now.rows) });
        $("h2").innerHTML = shelfTitle(shown);
        tabs.innerHTML = shelfTabs(shown, now.rows, L.item);
        tabs.setAttribute("aria-label", shown.by === "tier" ? "Price" : "Type");
        tabs.querySelectorAll("img").forEach(load);
        views.disconnect();
        rack.innerHTML = shelves(shown, L.item);
        rack.style.setProperty("--n", shown.shelves.length);
        rack.classList.toggle("by-type", shown.by === "slot");
        measure();
        for(const row of rack.querySelectorAll(".sf-row")) {

            row.scrollLeft = now.tops.get(`${key}/${row.parentNode.dataset.key}`) || 0;
            row.addEventListener("scroll", () => steps([row]), { passive: true });

        }
        rack.querySelectorAll("li").forEach((el) => views.observe(el));
        $(".ls-list").href = shelfAddress({ ...state, find: "", list: true });
        document.body.dataset.shelf = key;
        if(on && li(on))
            reachItem(li(on));
        mark();
        tell();

    }


    // newer numbers, or another address; -> whether there is anything to show
    function stock() {

        const { S, L, status, t } = caseFile.see(NEEDS.shelf), state = shelfState(queryFromHash());
        const fresh = S !== now.S;
        if(fresh)
            Object.assign(now, { S, L, t, rows: S ? itemRows(S, L.item).filter((r) => TYPES.some((x) => x.k === r.slot) && TIERS.some((x) => x.k === String(r.tier))) : [] });
        none.hidden = now.rows.length > 0;
        rack.hidden = !none.hidden;
        if(!none.hidden) {

            none.textContent = S || status === "none" ? "No item numbers came in, so the shelves are empty. Reload the page to ask again." : "Bringing the items in…";
            return;

        }
        // an item whose file was opened by its address stands at its own price
        const from = state.slot === "all" && state.tier === "all" && now.focus && now.rows.find((r) => r.slug === now.focus);
        if(from && !li(from.slug))
            state.tier = String(from.tier);
        const { by, key } = rackOf([], state);
        if(fresh || `${by}/${key}` !== now.key)
            fill(state);

    }


    // ------------------------------------------------------------ on the room

    // where the shelves lie when they are flat, as shares of the window
    const share = (x, y, w, h) => [x / innerWidth, y / innerHeight, w / innerWidth, h / innerHeight].map((v) => +v.toFixed(5));
    const place = () => rack.offsetWidth && now.room?.("rack", { at: share(rack.offsetLeft, rack.offsetTop, rack.offsetWidth, rack.offsetHeight) });

    function lay(m) {

        // the camera has left
        if(!m.at)
            return now.here || root.classList.add("gone");
        const flat = m.rest && m.at.length > 0;
        root.classList.toggle("bent", !flat);
        if(flat) {

            rack.classList.remove("laid");
            rack.style.transform = "";
            requestAnimationFrame(reach);

        }
        else
            layOn(rack, m.at);

    }


    // the keyboard goes to the item whose file was put away, or to the field
    function reach() {

        const { focus } = now, on = document.activeElement;
        if(focus === null || !now.here || !now.rows.length || document.body.hasAttribute("data-walk") || root.classList.contains("bent"))
            return;
        now.focus = null;
        const el = focus ? li(focus) : null;
        if(el)
            return reachItem(el);
        // (on a phone the field would bring the keyboard up)
        if(!on || on === document.body)
            (matchMedia("(hover: hover) and (min-width: 640px)").matches ? input : $("h2")).focus({ preventScroll: true });

    }


    // ------------------------------------------------------------ hands

    // `el` comes into view on its shelf, `middle`: into the middle of it, and its shelf into the window
    function bring(el, middle = false) {

        const row = el.parentNode, edge = 24, left = el.offsetLeft, right = left + el.offsetWidth, was = row.scrollLeft;
        const to = middle && (left < was + edge || right > was + row.clientWidth - edge) ? left - (row.clientWidth - el.offsetWidth) / 2
            : left < was + edge ? left - edge * 2 : right > was + row.clientWidth - edge ? right - row.clientWidth + edge * 2 : was;
        if(to !== was)
            row.scrollTo({ left: to, behavior: calm() || document.body.hasAttribute("data-walk") ? "auto" : "smooth" });
        const shelf = row.parentNode, up = shelf.offsetTop, down = up + shelf.offsetHeight;
        if(up < rack.scrollTop || down > rack.scrollTop + rack.clientHeight + 2)
            rack.scrollTop = up < rack.scrollTop ? up : down - rack.clientHeight;

    }
    // the keyboard on this item; Tab comes back to it
    function reachItem(el) {

        for(const a of el.parentNode.querySelectorAll("a"))
            a.tabIndex = a === el.firstChild ? 0 : -1;
        el.firstChild.focus({ preventScroll: true });
        bring(el);

    }


    // under the shelves: the item that is pointed at, in words
    let told = null;
    function tell() {

        const r = rowOf(rack.querySelector("li:hover") || rack.querySelector("a:focus-visible")) || (now.called.length === 1 ? now.called[0] : null);
        const key = r?.slug || now.key;
        if(!now.shown || told === (told = `${key}/${now.t}`))
            return;
        const n = now.shown.shelves.reduce((all, s) => all + s.rows.length, 0);
        foot.innerHTML = r ? itemLine(r) : shelfLine(n, esc(now.S.general?.window?.days ?? 7), esc(asOf(now.t)));

    }
    for(const what of ["pointerover", "pointerout", "focusin", "focusout"])
        rack.addEventListener(what, () => requestAnimationFrame(tell));


    // who is called stands in the light
    function mark() {

        root.classList.toggle("calling", now.called.length > 0);
        for(const el of rack.querySelectorAll("li"))
            el.classList.toggle("called", now.called.some((r) => r.slug === el.dataset.slug));

    }


    let typing = 0;
    function find() {

        const text = input.value.trim(), got = now.rows.length ? calledBy(now.rows, text, (r) => !!li(r.slug)) : [];
        now.find = text;
        now.called = got;
        note.innerHTML = now.rows.length ? calledLine(got, text) : "";
        // (one of another price brings its shelves along)
        if(got.length && !li(got[0].slug))
            fill({ slot: "all", tier: String(got[0].tier) });
        mark();
        tell();
        if(got.length)
            bring(li(got[0].slug), true);
        clearTimeout(typing);
        typing = setTimeout(settle, 400);

    }
    // the address says what stands there, once the typing rests
    function settle() {

        if(!now.here || !now.shown)
            return;
        const { by, key } = now.shown, to = shelfAddress({ ...(by === "tier" ? { tier: key === FIRST ? "all" : key } : { slot: key }), find: now.find });
        if(to !== location.hash)
            turn(to);

    }

    input.addEventListener("input", find);
    input.addEventListener("keydown", (e) => {

        // Escape clears the name first (plain.js leaves only from an empty field)
        if(e.key === "Escape" && input.value) {

            e.preventDefault();
            input.value = "";
            find();

        }
        else if(e.key === "ArrowDown" && rack.querySelector("li")) {

            e.preventDefault();
            reachItem(now.called.length ? li(now.called[0].slug) : rack.querySelector("li"));

        }

    });
    $(".ls-find").addEventListener("submit", (e) => {

        e.preventDefault();
        if(now.called.length)
            li(now.called[0].slug).firstChild.click();

    });

    // another price or type, or a shelf's own name: in the place of this address
    root.addEventListener("click", (e) => {

        const a = e.target.closest(".sf-tabs a, .sf-name");
        if(!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button)
            return;
        e.preventDefault();
        if(input.value) {

            input.value = "";
            find();

        }
        clearTimeout(typing);
        turn(a.getAttribute("href"));
        if(a.dataset.key)
            tabs.querySelector(`[data-key="${a.dataset.key}"]`)?.focus({ preventScroll: true });

    });
    rack.addEventListener("click", (e) => {

        const b = e.target.closest(".ls-step"), row = b?.closest(".sf-shelf").querySelector(".sf-row");
        if(row)
            row.scrollBy({ left: b.dataset.way * (row.clientWidth - row.querySelector("li").offsetWidth), behavior: calm() ? "auto" : "smooth" });

    });
    rack.addEventListener("keydown", (e) => {

        const el = e.target.closest("li");
        if(!el || e.altKey || e.ctrlKey || e.metaKey)
            return;
        const side = { ArrowLeft: el.previousElementSibling, ArrowRight: el.nextElementSibling, Home: el.parentNode.firstElementChild, End: el.parentNode.lastElementChild };
        let to = side[e.key];
        if(e.key === "ArrowUp" || e.key === "ArrowDown") {

            const all = [...rack.querySelectorAll(".sf-row")], next = all[all.indexOf(el.parentNode) + (e.key === "ArrowUp" ? -1 : 1)];
            e.preventDefault();
            if(!next)
                return e.key === "ArrowUp" && input.focus();
            // the one that stands right over or under it
            const x = (one) => { const at = one.getBoundingClientRect(); return at.left + at.width / 2; }, here = x(el);
            to = [...next.children].reduce((best, one) => (!best || Math.abs(x(one) - here) < Math.abs(x(best) - here) ? one : best), null);

        }
        if(!to)
            return;
        e.preventDefault();
        reachItem(to);

    });

    // the wheel goes along the shelf under it, as long as all shelves are in the window
    rack.addEventListener("wheel", (e) => {

        const row = e.target.closest(".sf-shelf")?.querySelector(".sf-row");
        if(!row || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || rack.scrollHeight > rack.clientHeight + 2)
            return;
        e.preventDefault();
        row.scrollLeft += e.deltaY * (e.deltaMode ? 30 : 1);

    }, { passive: false });
    // and the mouse pulls it, as a finger does by itself; the click that comes with it is the end of the pull, not a pick
    let pull = null, pulled = -1000;
    rack.addEventListener("pointerdown", (e) => {

        const row = e.pointerType === "mouse" && !e.button ? e.target.closest(".sf-row") : null;
        pull = row && { row, x: e.clientX, from: row.scrollLeft, far: false };

    });
    addEventListener("pointermove", (e) => {

        if(!pull)
            return;
        pull.far ||= Math.abs(e.clientX - pull.x) > 6;
        if(pull.far)
            pull.row.scrollLeft = pull.from - (e.clientX - pull.x);

    });
    for(const what of ["pointerup", "pointercancel"])
        addEventListener(what, (e) => {

            if(pull?.far)
                pulled = e.timeStamp;
            pull = null;

        });
    rack.addEventListener("click", (e) => e.timeStamp - pulled < 80 && e.preventDefault(), true);
    // (without a room nobody else says which one it was)
    rack.addEventListener("click", (e) => {

        const el = e.target.closest("li");
        if(el && !e.defaultPrevented)
            now.focus = el.dataset.slug;

    });

    addEventListener("resize", () => {

        if(!now.here)
            return;
        measure();
        place();

    });


    return {
        lay,
        // the room is there (`word`: tells it something), or is gone again (null)
        room(word) {

            now.room = word;
            if(!word)
                lay({ at: [0], rest: true });
            else if(now.here)
                place();

        },
        // the address is #/items, or newer numbers came
        show() {

            const was = now.here, state = shelfState(queryFromHash());
            now.here = true;
            root.inert = false;
            root.classList.remove("away", "gone", "picking");
            if(!was) {

                now.focus ??= 0;
                // on a walk it is seen once the room says where
                root.classList.toggle("bent", !!now.room && document.body.dataset.at !== "shelf");

            }
            stock();
            measure();
            if(!was || state.find !== now.find) {

                input.value = state.find;
                now.find = state.find;
                if(now.rows.length)
                    find();

            }
            place();
            reach();

        },
        leave() {

            if(!now.here)
                return;
            keep();
            clearTimeout(typing);
            now.here = false;
            pull = null;
            if(root.contains(document.activeElement))
                document.activeElement.blur();
            root.inert = true;
            root.classList.add("away");
            // without a room there is no walk to be seen on
            root.classList.toggle("gone", !now.room);

        },
        // this one's file is wanted: it comes forward, and the folder from where it stands
        pick(slug) {

            const el = li(slug), at = el?.querySelector("img").getBoundingClientRect();
            root.classList.add("picking");
            for(const one of rack.querySelectorAll("li"))
                one.classList.toggle("picked", one === el);
            now.focus = slug;
            now.from = el ? { slug, at: share(at.left, at.top, at.width, at.height) } : null;
            return now.from?.at || null;

        },
        // it was put away: the keyboard goes back to it. -> where it stands, if that is known
        back(slug) {

            now.focus = slug;
            // its file was opened by its address, and it stands at another price than the one shown: that one, in the address as well
            if(now.here && now.rows.length && !li(slug)) {

                stock();
                settle();

            }
            return now.from?.slug === slug ? now.from.at : null;

        },
    };

}
