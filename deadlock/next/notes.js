// The patch notes of godot.html: what the newest patch changed, on a sheet of paper before the wall, sorted by hero and item, and every patch before it
// beside it by its day. All of it can be read at once: only the patch's name is typed, and any click or key ends that. It is a page of its own accord,
// there before the room or without it, as the pros' report is (report.js). plain.js brings this script when someone goes there; the line to the room
// comes from bridge.js.

import { openPatches, patchState, firstOf } from "./data/patches.js";
import { patchCast, sortPatch } from "./data/patchnotes.js";
import { NEEDS } from "./data/names.js";
import { notesTitle, patchList, patchSheet } from "./papers/notes.js";
import { onTable } from "./ontable.js";
import { ADDRESS, queryFromHash } from "./address.js";


// `turn(address)`: another address in the place of this one
export function openNotes({ caseFile, turn }) {

    const root = document.createElement("section");
    root.className = "nt away";
    root.setAttribute("aria-label", "The patch notes");
    root.innerHTML = `<header class="ls-head sf-head"><a class="ls-back" href="${ADDRESS.board}" aria-label="Back to the board">←</a><h2 tabindex="-1">What changed</h2></header>` +
        `<div class="nt-page"><nav aria-label="Every patch"><ol class="nt-list"></ol></nav><article class="nt-sheet" tabindex="0" aria-label="The patch"></article></div><div class="ls-none" role="status" hidden></div>`;
    document.body.append(root);
    const $ = (s) => root.querySelector(s);
    const page = $(".nt-page"), list = $(".nt-list"), sheet = $(".nt-sheet"), none = $(".ls-none");
    // `list`: every patch, `at`: the open one's place, `shown`: what is written on the sheet; `y`: how far each was pulled, by its time; `focus`: the link the keyboard goes back to
    const now = { list: null, S: null, at: 0, shown: "", asked: 0, y: new Map(), focus: null };
    const flat = onTable(root, page, { is: "notes", place: "typewriter", rested: () => reach() });


    // ------------------------------------------------------------ the sheet

    function say(html) {

        none.innerHTML = html;
        none.hidden = !html;
        page.classList.toggle("empty", !!html);

    }


    // the name is typed: it has its whole space from the start, and all under it is there already
    const typed = () => sheet.classList.remove("typing");
    sheet.addEventListener("animationend", (e) => e.target.matches("h3 span") && typed());
    for(const what of ["pointerdown", "keydown", "wheel"])
        root.addEventListener(what, typed, { passive: true });


    function write() {

        const p = now.list[now.at], look = caseFile.see(NEEDS.boot).L || caseFile.lookups, key = `${p.t}/${!!p.lines}/${!!look}`;
        $("h2").innerHTML = notesTitle(p);
        list.innerHTML = patchList(now.list, now.at);
        const on = list.querySelector("[aria-current]").parentNode;
        // (across on a narrow window, down on a wide one)
        list.scrollTo(on.offsetLeft - (list.clientWidth - on.offsetWidth) / 2, on.offsetTop + on.offsetHeight > list.scrollTop + list.clientHeight || on.offsetTop < list.scrollTop ? on.offsetTop - list.clientHeight / 3 : list.scrollTop);
        document.body.dataset.patch = p.t;
        if(key === now.shown)
            return;
        const other = !now.shown.startsWith(`${p.t}/`);
        now.shown = key;
        sheet.innerHTML = patchSheet(p, p.lines && look ? sortPatch(p.lines, patchCast(look)) : null, look);
        sheet.scrollTop = now.y.get(p.t) || 0;
        if(!other)
            return;
        // a new sheet comes in from below
        sheet.classList.remove("typing");
        void sheet.offsetWidth;
        if(!sheet.scrollTop)
            sheet.classList.add("typing");

    }


    // the patch of the address; until its lines are in, its name stands there
    async function ask() {

        const n = ++now.asked, { p } = patchState(queryFromHash());
        if(!now.list)
            say("Bringing the patch notes…");
        // (its lines may be on their way, but not the rest of it)
        else
            now.at = Math.min(p ?? firstOf(now.list), now.list.length - 1), write();
        const got = await openPatches(caseFile, p).catch((e) => ({ failed: e }));
        if(n !== now.asked)
            return;
        if(got.failed || !got.length)
            return now.list || say(got.failed ? `<p>The patch notes didn't come.</p><button type="button">Ask again</button>` : "No patch notes came in.");
        say("");
        // lines read before stay
        Object.assign(now, { list: got.map((x) => (x.lines ? x : { ...x, lines: now.list?.find((y) => y.t === x.t)?.lines })), S: caseFile.see(NEEDS.patches).S, at: Math.min(p ?? firstOf(got), got.length - 1) });
        write();
        reach();

    }


    // ------------------------------------------------------------ hands

    function reach() {

        const { focus } = now, on = document.activeElement;
        if(focus === null || !flat.here || !now.list || document.body.hasAttribute("data-walk") || root.classList.contains("bent"))
            return;
        now.focus = null;
        const to = focus && [...root.querySelectorAll("a")].find((a) => a.getAttribute("href") === focus);
        // (the sheet, so that the arrow keys pull it)
        if(to || !on || on === document.body)
            (to || sheet).focus({ preventScroll: true });

    }

    sheet.addEventListener("scroll", () => now.list && now.y.set(now.list[now.at].t, sheet.scrollTop), { passive: true });
    sheet.addEventListener("error", ({ target: img }) => (img.dataset?.else && img.src !== img.dataset.else ? (img.src = img.dataset.else) : img.remove?.()), true);
    root.addEventListener("click", (e) => {

        const to = e.target.closest("[data-to]")?.dataset.to, a = e.target.closest("a");
        if(to) {

            const el = document.getElementById(`nt-${to}`);
            el.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
            return el.focus({ preventScroll: true });

        }
        if(e.target.closest(".ls-none button"))
            return ask();
        if(!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button)
            return;
        now.focus = a.getAttribute("href");
        if(!a.dataset.p)
            return;
        e.preventDefault();
        turn(now.focus);
        list.querySelector(`[data-p="${a.dataset.p}"]`)?.focus({ preventScroll: true });

    });
    list.addEventListener("keydown", (e) => {

        const li = e.target.closest("li"), way = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], to = way > 0 ? li?.nextElementSibling : way ? li?.previousElementSibling : null;
        if(!to || e.altKey || e.ctrlKey || e.metaKey)
            return;
        e.preventDefault();
        to.firstChild.focus();

    });
    // a patch that is pointed at is asked for at once
    for(const what of ["pointerover", "focusin"])
        list.addEventListener(what, (e) => {

            const p = e.target.closest("a")?.dataset.p;
            if(p !== undefined && now.list[p] && !now.list[p].lines)
                openPatches(caseFile, Number(p)).catch(() => {});

        });


    return {
        lay: flat.lay,
        room: flat.room,
        // the address is #/patches, or newer numbers came
        show() {

            const was = flat.enter(), coming = ask();
            if(!was)
                now.focus ??= "";
            flat.tell();
            requestAnimationFrame(reach);
            return coming;

        },
        leave() {

            if(flat.here)
                flat.leave();

        },
    };

}
