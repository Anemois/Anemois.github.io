// The wanted wall of godot.html: who leads the ladder of a region, the first three on stones as high as they stand, each under the hero they are known for, and
// beside them everyone else in one list. It is a page of its own accord, there before the room or without it, as the item shelf is (shelf.js): the room
// has the wall behind it (godot/stations/shelf/shelf.gd), and on a walk says where it is to be seen. A player picked opens on the desk; a name that several
// accounts have is looked up in the cabinet. plain.js brings this script when someone goes there; the line to the room comes from bridge.js.

import { wantedState, wantedAddress, openLadder, everyone } from "./data/wanted.js";
import { named, firstOf } from "./data/ladder.js";
import { NEEDS } from "./data/names.js";
import { ladderTitle, regionTabs, heroChoice, stone, row, ladderLine, playerLine, foundLine } from "./papers/ladder.js";
import { onTable } from "./ontable.js";
import { ADDRESS, queryFromHash } from "./address.js";
import { asOf } from "./asof.js";

const TOP = 3;
// (px) a row of the list, the same as --row in css/ladder.css
const ROW = 54;
// rows whose pictures are asked for beyond those in view
const AHEAD = 4;
// (a thousand rows at once would hold the page up for a tenth of a second) those in view are written first, the others so many at a time
const SOME = 120;
// one under the other instead of side by side: the same words as in css/ladder.css
const NARROW = "(max-width: 899px), (max-aspect-ratio: 1/1)";
const WAITING = "Reading the ladder…";


// `turn(address)`: another address in the place of this one
export function openWall({ caseFile, turn }) {

    const root = document.createElement("section");
    root.className = "ld away";
    root.setAttribute("aria-label", "The wanted wall");
    root.innerHTML = `<header class="ls-head sf-head ld-head"><a class="ls-back" href="${ADDRESS.board}" aria-label="Back to the board">←</a><h2 tabindex="-1"></h2><nav class="ls-ranks" aria-label="Region"></nav>` +
        `<select class="rl-hero" aria-label="The ladder on one hero"></select>` +
        `<form class="ls-find" role="search"><input type="search" autocomplete="off" spellcheck="false" enterkeyhint="go" placeholder="Find a player" aria-label="Find a player on this ladder"><p role="status" aria-live="polite"></p></form></header>` +
        `<div class="ld-wall"><ol class="ld-top" aria-label="The first three"></ol><ol class="ld-list" aria-label="The ladder" start="${TOP + 1}"></ol></div><div class="ls-none" role="status" hidden></div><footer class="sf-foot"><p></p></footer>`;
    root.style.setProperty("--block", `url("${new URL(window.godot?.rack?.block || "", location.href)}")`);
    document.body.append(root);
    const $ = (s) => root.querySelector(s);
    const wall = $(".ld-wall"), top = $(".ld-top"), list = $(".ld-list"), tabs = $(".ls-ranks"), choice = $("select"), input = $("input"), note = $(".ls-find p"), foot = $(".sf-foot p"), none = $(".ls-none");
    // `key`: the ladder that is shown or asked for; `S`: the numbers it was read from; `rows`: all of it, each with its place `n` (two may share a rank),
    // `shown`: those in the list; `y`: how far it was
    // pulled; `focus`: the place the keyboard goes to once it can be seen, 0 for the field; `to`: a place an old address begins with
    const now = { key: "", S: null, L: null, asked: 0, rows: [], shown: [], y: 0, focus: null, to: 0 };

    const narrow = matchMedia(NARROW);
    // what slides: the list beside the stones, or on a narrow window all of it
    const slider = () => (narrow.matches ? wall : list);
    const flat = onTable(root, wall, { is: "wall", place: "wanted", rested: () => reach() });
    const at = (n) => wall.querySelector(`li[data-n="${Number(n) || 0}"]`);
    const rowOf = (el) => now.rows[Number(el?.closest?.("li")?.dataset.n) - 1];


    // ------------------------------------------------------------ the ladder

    // a picture is asked for once its row is in view, or is next
    function load(li) {

        for(const img of li?.querySelectorAll("img:not([src])") || [])
            img.src = img.dataset.src;

    }
    for(const what of ["load", "error"])
        wall.addEventListener(what, ({ target: img }) => {

            if(what === "load")
                img.classList.add("in");
            else if(img.dataset.else && img.src !== img.dataset.else)
                img.src = img.dataset.else;
            else
                img.remove();

        }, true);
    let looked = 0;
    function look() {

        cancelAnimationFrame(looked);
        looked = requestAnimationFrame(() => {

            const by = slider(), from = Math.floor((by.scrollTop - (by === wall ? list.offsetTop : 0)) / ROW), to = from + Math.ceil(by.clientHeight / ROW) + AHEAD;
            for(let i = Math.max(0, from - 1); i < Math.min(to, list.children.length); i++)
                load(list.children[i]);

        });

    }
    for(const el of [wall, list])
        el.addEventListener("scroll", look, { passive: true });


    // rows up to the `to`th of the list now, and the others in the pauses; the list is as long as it will be from the start
    let due = 0;
    function more(to) {

        clearTimeout(due);
        const from = list.children.length, all = now.shown.length;
        list.insertAdjacentHTML("beforeend", now.shown.slice(from, to).map((r) => row(r, now.L.hero)).join(""));
        const left = all - list.children.length;
        list.style.setProperty("--left", `${left * ROW}px`);
        if(left)
            due = setTimeout(() => more(list.children.length + SOME), 20);
        look();

    }
    // the last row that can be seen with the list pulled to `y`
    const lastAt = (y) => Math.ceil((y + innerHeight) / ROW) + AHEAD;


    // the list for what is typed, pulled to `y`: with nothing typed everyone after the first three
    function fill(y = 0) {

        const text = input.value.trim();
        now.shown = text ? named(now.rows, text) : now.rows.slice(TOP);
        root.classList.toggle("finding", !!text);
        list.innerHTML = "";
        more(lastAt(y));
        list.firstChild?.firstChild.setAttribute("tabindex", "0");
        note.innerHTML = foundLine(now.shown.length, now.rows.length, text);
        // (how many there are is told under the wall, where it covers nobody)
        note.classList.toggle("sr-only", now.shown.length > 0);
        tell();

    }


    function say(html) {

        none.innerHTML = html;
        none.hidden = !html;
        wall.classList.toggle("empty", !!html);

    }


    function write(state) {

        const { L } = now, hero = state.hero && L ? L.hero(L.heroBySlug(state.hero) ?? 0) : null;
        root.querySelector("h2").innerHTML = ladderTitle(state, hero?.slug ? hero : null);
        tabs.innerHTML = regionTabs(state);
        // on a phone they slide in one row: the one that is chosen stays in view
        const on = tabs.querySelector("[aria-current]");
        tabs.scrollLeft = on.offsetLeft - (tabs.clientWidth - on.offsetWidth) / 2;
        const heroes = L ? L.heroIds().map((id) => L.hero(id)).filter((h) => h.active !== false).sort((a, b) => a.name.localeCompare(b.name)) : [];
        choice.innerHTML = heroChoice(state.hero, heroes);
        choice.classList.toggle("on", !!hero?.slug);

    }


    // the ladder of the address; until it is in, the one before stays, a little darker
    async function ask(state) {

        const n = ++now.asked;
        root.classList.add("changing");
        if(!now.rows.length)
            say(WAITING);
        const { got, S } = await openLadder(caseFile, state).catch((e) => ({ got: { entries: [], error: e.message } }));
        if(n !== now.asked)
            return;
        const { L, t } = caseFile.see(NEEDS.boot);
        root.classList.remove("changing");
        Object.assign(now, { S, L, t: got?.rows ? t : 0, rows: L ? everyone(S, got).map((r, i) => ({ ...r, n: i + 1 })) : [] });
        document.body.dataset.ladder = now.rows.length ? now.key : "";
        if(L)
            write(state);
        if(!now.rows.length) {

            clearTimeout(due);
            list.style.setProperty("--left", 0);
            now.shown = [];
            top.innerHTML = list.innerHTML = note.innerHTML = foot.innerHTML = "";
            return say(!L ? "No data came in. Reload the page to ask again." : got?.error ? `<p>The ladder didn't answer.</p><button type="button">Ask again</button>` : "Nobody is on this ladder right now.");

        }
        say("");
        const y = slider().scrollTop, on = document.activeElement?.closest?.(".ld-wall li")?.dataset.n;
        top.innerHTML = now.rows.slice(0, TOP).map((r) => stone(r, L.hero)).join("");
        top.querySelectorAll("li").forEach(load);
        // the same place on another ladder, or the one that was asked for
        const to = now.to > 1 ? (now.to - 1 - TOP) * ROW + (narrow.matches ? list.offsetTop : 0) : y;
        fill(to);
        slider().scrollTop = to;
        now.to = 0;
        if(on)
            at(on)?.firstChild.focus({ preventScroll: true });
        reach();

    }


    // ------------------------------------------------------------ hands

    // the keyboard goes to the player whose file was put away, or to the field
    function reach() {

        const { focus } = now, on = document.activeElement;
        if(focus === null || !flat.here || !now.rows.length || document.body.hasAttribute("data-walk") || root.classList.contains("bent"))
            return;
        now.focus = null;
        if(focus)
            more(Math.max(focus, list.children.length));
        const li = focus ? at(focus) : null;
        if(li)
            return reachRow(li);
        // (on a phone the field would bring the keyboard up)
        if(!on || on === document.body)
            (matchMedia("(hover: hover) and (min-width: 640px)").matches ? input : $("h2")).focus({ preventScroll: true });

    }
    // the keyboard on this one; Tab comes back to it
    function reachRow(li) {

        for(const a of li.parentNode === list ? list.querySelectorAll("a[tabindex='0']") : [])
            a.tabIndex = -1;
        li.firstChild.tabIndex = 0;
        li.firstChild.focus({ preventScroll: true });
        li.scrollIntoView({ block: "nearest" });

    }


    let told = null;
    function tell() {

        const text = input.value.trim(), r = rowOf(wall.querySelector("li:hover") || wall.querySelector("a:focus-visible")), key = `${now.key}/${r?.n || 0}/${now.t}/${text}`;
        if(!now.rows.length || told === (told = key))
            return;
        foot.innerHTML = r ? playerLine(r, now.L.hero) : text ? foundLine(now.shown.length, now.rows.length, text) : ladderLine(now.rows.length, now.t ? asOf(now.t) : "");

    }
    for(const what of ["pointerover", "pointerout", "focusin", "focusout"])
        wall.addEventListener(what, () => requestAnimationFrame(tell));

    input.addEventListener("input", () => {

        if(!now.rows.length)
            return;
        // back in the place where the typing began
        if(!root.classList.contains("finding"))
            now.y = slider().scrollTop;
        const y = input.value.trim() ? 0 : now.y;
        fill(y);
        slider().scrollTop = y;

    });
    input.addEventListener("keydown", (e) => {

        // Escape clears the name first (plain.js leaves only from an empty field)
        if(e.key === "Escape" && input.value) {

            e.preventDefault();
            input.value = "";
            input.dispatchEvent(new Event("input"));

        }
        else if(e.key === "ArrowDown" && now.rows.length) {

            e.preventDefault();
            const li = input.value.trim() ? list.firstChild : at(1);
            if(li)
                reachRow(li);

        }

    });
    $(".ls-find").addEventListener("submit", (e) => {

        e.preventDefault();
        if(input.value.trim())
            list.querySelector("a")?.click();

    });
    wall.addEventListener("keydown", (e) => {

        more(e.key === "End" ? now.shown.length : list.children.length + SOME);
        const all = [...(root.classList.contains("finding") ? [] : top.children), ...list.children], i = all.indexOf(e.target.closest("li"));
        const page = Math.max(1, Math.floor(slider().clientHeight / ROW) - 1);
        const to = { ArrowDown: i + 1, ArrowRight: i < TOP ? i + 1 : i, ArrowUp: i - 1, ArrowLeft: i < TOP ? i - 1 : i, PageDown: i + page, PageUp: Math.max(0, i - page), Home: 0, End: all.length - 1 }[e.key];
        if(to === undefined || i < 0 || e.altKey || e.ctrlKey || e.metaKey)
            return;
        e.preventDefault();
        if(to < 0)
            return input.focus();
        reachRow(all[Math.min(to, all.length - 1)]);

    });
    // the wheel over the stones slides the list beside them
    wall.addEventListener("wheel", (e) => {

        if(e.ctrlKey || narrow.matches || list.contains(e.target))
            return;
        list.scrollTop += e.deltaY * (e.deltaMode ? 30 : 1);

    }, { passive: true });
    // whoever is picked is where the way back leads
    wall.addEventListener("click", (e) => {

        const r = rowOf(e.target);
        if(r)
            now.focus = r.n;

    });
    none.addEventListener("click", (e) => {

        if(!e.target.matches("button"))
            return;
        const state = wantedState(queryFromHash());
        caseFile.cache.forget(`lb-${state.region}-${now.L?.heroBySlug(state.hero) ?? null}`);
        ask(state);

    });

    tabs.addEventListener("click", (e) => {

        const a = e.target.closest("a");
        if(!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button)
            return;
        e.preventDefault();
        turn(a.getAttribute("href"));
        tabs.querySelector(`[data-region="${a.dataset.region}"]`).focus({ preventScroll: true });

    });
    // a region that is pointed at is asked for at once
    for(const what of ["pointerover", "focusin"])
        tabs.addEventListener(what, (e) => {

            const region = e.target.closest("a")?.dataset.region;
            if(region && !wantedState(queryFromHash()).hero)
                caseFile.load(NEEDS.ladder(region)).catch(() => {});

        });
    choice.addEventListener("change", () => turn(wantedAddress({ ...wantedState(queryFromHash()), page: 0, hero: choice.value || null })));
    narrow.addEventListener("change", look);
    addEventListener("resize", look);


    return {
        lay: flat.lay,
        room: flat.room,
        // the address is #/leaderboard, or newer numbers came
        show() {

            const was = flat.enter(), state = wantedState(queryFromHash()), key = `${state.region}|${state.hero || ""}`;
            root.classList.remove("picking");
            if(!was) {

                now.focus ??= 0;
                slider().scrollTop = now.y;
                look();

            }
            const other = key !== now.key, needs = state.hero ? NEEDS.people : NEEDS.ladder(state.region);
            let coming;
            if(other || (now.S && caseFile.see(needs).S !== now.S) || !now.rows.length && !root.classList.contains("changing")) {

                if(other)
                    now.to = firstOf(state);
                now.key = key;
                write(state);
                coming = ask(state);

            }
            flat.tell();
            reach();
            return coming;

        },
        leave() {

            if(!flat.here)
                return;
            now.y = slider().scrollTop;
            flat.leave();

        },
        // the file of account `id` is wanted: the folder comes from where they stand
        pick(id) {

            const li = [...wall.querySelectorAll(`a[href="#/player/${Number(id)}"]`)].map((a) => a.parentNode).find((x) => x.dataset.n === String(now.focus) || !now.focus), box = li?.getBoundingClientRect(), all = wall.getBoundingClientRect();
            root.classList.add("picking");
            for(const el of wall.querySelectorAll(".picked"))
                el.classList.remove("picked");
            li?.classList.add("picked");
            if(!li || box.bottom < all.top || box.top > all.bottom)
                return null;
            now.focus = Number(li.dataset.n);
            return (now.from = [box.left / innerWidth, box.top / innerHeight, box.width / innerWidth, Math.min(box.height, all.bottom - box.top) / innerHeight].map((v) => +v.toFixed(5)));

        },
        // it was put away: where it came from, if that is known
        back: () => now.from || null,
    };

}
