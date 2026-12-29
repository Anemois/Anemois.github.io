// The line-up of the Godot room (godot/stations/lineup/): the heroes stand along the wall, best win rate first, as high as
// they win. This page says who stands where, holds all that is written there, the pictures and what is pressed; the room moves
// them and tells with every picture where a face and a placard are. Another rank asks for nothing: all ranks are in one file.
// While this is up it shows #/heroes in place of plain.js's list, which stays the full list (?view=table).

import { heroLine, lineState, lineAddress, findInLine } from "./data/heroline.js";
import { heroAddress } from "./data/herofile.js";
import { NEEDS } from "./data/names.js";
import { rankTabs, countLine, tiersOf, tierSign, outline, foundLine } from "./papers/heroes/line.js";
import { esc, pct } from "./papers/file/parts.js";
import { layOn } from "./lay.js";
import { ADDRESS, queryFromHash } from "./address.js";
import { asOf } from "./asof.js";

// in metres along the line: one hero, the gap between two tiers, what is free before the first for the scale
export const SLOT = 0.36, GAP = 0.2, LEAD = 0.3;
// seconds the room stands still when someone is picked, to see them step forward
export const WAIT = 0.22;
const SCALE = [0.56, 0.54, 0.52, 0.5, 0.48, 0.46, 0.44];

// how high the top of the head is for a win rate: 50% stands at 1.68 m, a point is 5.5 cm (the wall is painted by the same, things.py)
export const standing = (rate) => 1.68 + (Math.max(0.42, Math.min(0.585, rate)) - 0.5) * 5.5;


// who stands where: `who`: [id, place, height], `tiers`: {tier, rows, from, to}
export function placesOf(rows) {

    let x = LEAD;
    const who = [], tiers = tiersOf(rows).map((t) => {

        const from = x;
        for(const r of t.rows) {

            who.push([r.hero_id, +(x + SLOT / 2).toFixed(3), +standing(r.win_rate).toFixed(4)]);
            x += SLOT;

        }
        x += GAP;
        return { ...t, from: +from.toFixed(3), to: +(x - GAP).toFixed(3) };

    });
    return { who, tiers };

}


// a name on its placard, 1000 px a metre: the longer, the smaller
const sizeOf = (name) => Math.min(47, 318 / (name.length * 0.602)).toFixed(1);

const suspect = (r, rank) => `<a href="${esc(heroAddress(r.slug, { rank }))}" data-hero="${r.hero_id}" tabindex="-1" draggable="false" aria-label="${esc(`${r.name}, ${pct(r.win_rate)} win rate, tier ${r.tier}`)}">` +
    `<span class="ls-tag"><b style="font-size:${sizeOf(r.name)}px">${esc(r.name)}</b><i>${pct(r.win_rate)}</i></span></a>`;


// `tell`: a word to the room; `turn(address)`: another address in the place of this one
export function openLineup({ caseFile, tell, turn }) {

    const root = document.createElement("section");
    root.className = "lineup ls away";
    root.hidden = true;
    root.setAttribute("aria-label", "The line-up");
    root.innerHTML = `<div class="ls-wall"><div class="ls-signs" aria-hidden="true"></div><ol class="ls-line" aria-label="Heroes, best win rate first"></ol>` +
        `<div class="ls-scale" aria-hidden="true">${SCALE.map((p) => `<span${p === 0.5 ? ` class="even"` : ""}>${Math.round(p * 100)}%</span>`).join("")}</div></div>` +
        `<header class="lu-head"><a class="cab-back" href="${ADDRESS.board}">← The board</a><div class="lu-title"><h2 tabindex="-1">The line-up</h2><p class="lu-count"></p></div>` +
        `<nav class="lu-ranks" aria-label="Rank"></nav>` +
        `<form class="lu-find" role="search"><label><span>Name</span><input type="search" autocomplete="off" spellcheck="false" enterkeyhint="go" placeholder="Call a hero"></label><p role="status" aria-live="polite"></p></form></header>` +
        `<p class="lu-none" role="status" hidden></p>` +
        `<button class="lu-step prev" type="button" aria-label="Move along the line to stronger heroes">‹</button><button class="lu-step on" type="button" aria-label="Move along the line to weaker heroes">›</button>` +
        `<nav class="lu-outline" aria-label="Jump to a tier"></nav><a class="ls-list"><b>Full list</b> <small>all the numbers</small></a>`;
    document.body.append(root);
    const $ = (s) => root.querySelector(s);
    const wall = $(".ls-wall"), ol = $(".ls-line"), signs = $(".ls-signs"), scale = $(".ls-scale"), input = $("input"), note = $(".lu-find p"), bars = $(".lu-outline");
    // `at`: the place in the line that is to stand in the middle; `room`: what the room told last; `focus`: whom the keyboard
    // goes to once they are seen, 0 for the name; `faces`: who has asked for a picture
    const now = { here: false, S: null, line: null, tiers: [], places: new Map(), at: 0, room: null, focus: null, found: [], faces: new Set() };
    const items = new Map();

    const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ------------------------------------------------------------ the line

    function stand(walk) {

        const { S, L, status, t } = caseFile.see(NEEDS.lineup), line = S ? heroLine(S, L.hero, lineState(queryFromHash()).rank) : null;
        const none = $(".lu-none"), some = !!line?.rows.length;
        none.hidden = some;
        if(!some) {

            none.textContent = S || status === "none" ? "No hero numbers came in, so nobody is in the line. Reload the page to ask again." : "Bringing them in…";
            return;

        }
        const { who, tiers } = placesOf(line.rows);
        Object.assign(now, { S, line, tiers, places: new Map(who.map(([id, x]) => [id, x])) });
        // the same element stays with its hero, and so does the picture in it
        const was = new Map(items), on = Number(document.activeElement?.dataset.hero);
        items.clear();
        ol.replaceChildren(...line.rows.map((r) => {

            const li = was.get(r.hero_id) || document.createElement("li"), img = li.querySelector("img");
            li.dataset.id = r.hero_id;
            li.innerHTML = suspect(r, line.rank);
            if(img)
                li.firstChild.prepend(img);
            items.set(r.hero_id, li);
            return li;

        }));
        items.has(on) ? reach(on) : (ol.querySelector("a").tabIndex = 0);
        signs.innerHTML = tiers.map((x) => `<div class="${x.rows.length < 2 ? "one" : ""}">${tierSign(x)}</div>`).join("");
        $(".lu-count").textContent = `${countLine(line)}, ${asOf(t)}`;
        $(".lu-ranks").innerHTML = rankTabs(line.rank);
        $(".ls-list").href = lineAddress({ rank: line.rank, list: true });
        bars.innerHTML = outline(line.rows, (rate) => (standing(rate) - 1.1) / 1.04);
        document.body.dataset.lineup = line.rank;
        tell("line", { who, tiers: tiers.map((x) => [x.from, x.to]), walk: walk && !calm() });
        find();
        if(now.room)
            lay();

    }

    // the line moves until this place stands in the middle, as far as it goes
    function slide(to, s = 0.45) {

        const { half } = now.room || { half: 0.8 }, end = (now.tiers.at(-1)?.to || 0) + 0.12;
        now.at = Math.max(half, Math.min(Math.max(half, end - half), to));
        tell("slide", { to: +now.at.toFixed(4), s: calm() ? 0 : s });

    }
    // `id` comes into view; `middle`: into the middle of it
    function bring(id, middle = false) {

        const x = now.places.get(id), { half } = now.room || {};
        if(half && x !== undefined && (middle || Math.abs(x - now.at) > half - SLOT))
            slide(x);

    }

    // pictures are asked for only for who is in view once the line has come to rest
    function pictures() {

        for(const [id] of now.room.who) {

            const li = items.get(id), r = now.faces.has(id) ? null : now.line.rows.find((x) => x.hero_id === id);
            if(!li || !r?.picture)
                continue;
            now.faces.add(id);
            const img = Object.assign(new Image(), { alt: "", decoding: "async", draggable: false });
            img.onload = () => {

                img.classList.add("in");
                tell("faced", { ids: [id] });
                // (the room says nothing new for it)
                lay();

            };
            // without one they stay a black figure
            img.onerror = () => img.remove();
            img.src = r.picture;
            li.firstChild.prepend(img);

        }

    }

    // ------------------------------------------------------------ on the room

    function lay(m = now.room) {

        now.room = m;
        if(!m || root.hidden)
            return;
        // the camera is elsewhere by now
        if(!m.who) {

            if(!now.here)
                root.hidden = true;
            return;

        }
        const seen = new Set();
        for(const [id, face, tag] of m.who) {

            const a = items.get(id)?.firstChild;
            if(!a)
                continue;
            seen.add(id);
            layOn(a.lastChild, tag);
            if(a.firstChild !== a.lastChild)
                layOn(a.firstChild, face);

        }
        for(const [id, li] of items)
            if(li.classList.toggle("seen", seen.has(id)) === false)
                for(const el of li.firstChild.children)
                    el.classList.remove("laid");
        layOn(scale, m.ruler);
        [...signs.children].forEach((el, i) => layOn(el, m.signs[i]));
        if(m.foot)
            root.style.setProperty("--foot", `${Math.round(innerHeight * (1 - m.foot))}px`);
        if(!m.rest || !now.here)
            return;
        if(!drag)
            now.at = m.at;
        // at rest: what stands in view on the outline, its pictures, and the keyboard
        for(const i of bars.querySelectorAll("i"))
            i.classList.toggle("seen", seen.has(Number(i.dataset.id)));
        const end = (now.tiers.at(-1)?.to || 0) + 0.12;
        $(".lu-step.prev").disabled = m.at <= m.half + 0.01;
        $(".lu-step.on").disabled = m.at >= end - m.half - 0.01;
        if(seen.size)
            pictures();
        const { focus } = now, on = document.activeElement;
        if(focus === null || !seen.size)
            return;
        now.focus = null;
        if(focus && items.has(focus))
            reach(focus);
        // (on a phone this would bring the keyboard up)
        else if(!root.contains(on))
            (matchMedia("(hover: hover) and (min-width: 640px)").matches ? input : $("h2")).focus({ preventScroll: true });

    }

    // ------------------------------------------------------------ hands

    // the keyboard on this hero; Tab comes back to them
    function reach(id) {

        for(const a of ol.querySelectorAll("a"))
            a.tabIndex = Number(a.dataset.hero) === id ? 0 : -1;
        items.get(id).firstChild.focus({ preventScroll: true });

    }
    const idOf = (e) => Number(e.target.closest?.("[data-hero]")?.dataset.hero) || 0;
    let leaning = "";
    // whoever the pointer or the keyboard is on leans out, or else who was called
    const point = () => {

        const on = ol.querySelector("a:hover") || ol.querySelector("a:focus-visible"), ids = on && !drag?.far ? [Number(on.dataset.hero)] : now.found.length <= 3 ? now.found : [now.found[0]];
        if(leaning !== (leaning = ids.join()))
            tell("lean", { ids });

    };

    function find() {

        const text = input.value.trim(), got = now.line ? findInLine(now.line.rows, text) : [];
        now.found = got.map((r) => r.hero_id);
        note.textContent = now.line ? foundLine(got, text) : "";
        root.classList.toggle("calling", !!text && got.length > 0);
        for(const [id, li] of items)
            li.classList.toggle("called", now.found.includes(id));
        for(const i of bars.querySelectorAll("i"))
            i.classList.toggle("called", now.found.includes(Number(i.dataset.id)));
        leaning = "none";
        point();
        return got;

    }

    input.addEventListener("input", () => find().length && bring(now.found[0], true));
    input.addEventListener("keydown", (e) => {

        // Escape clears the name first (plain.js leaves only from an empty field)
        if(e.key === "Escape" && input.value) {

            e.preventDefault();
            input.value = "";
            find();

        }
        else if(e.key === "ArrowDown" && now.line) {

            e.preventDefault();
            reach(now.found[0] || now.line.rows[0].hero_id);

        }

    });
    $(".lu-find").addEventListener("submit", (e) => {

        e.preventDefault();
        if(now.found.length)
            items.get(now.found[0]).firstChild.click();

    });
    $(".lu-ranks").addEventListener("click", (e) => {

        const a = e.target.closest("a");
        if(!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button)
            return;
        e.preventDefault();
        turn(a.getAttribute("href"));
        $(`[data-rank="${a.dataset.rank}"]`)?.focus({ preventScroll: true });

    });
    bars.addEventListener("click", (e) => {

        const t = now.tiers.find((x) => x.tier === e.target.closest("button")?.dataset.tier);
        if(t && now.room)
            slide(t.from - LEAD + now.room.half);

    });
    for(const [name, way] of [["prev", -1], ["on", 1]])
        $(`.lu-step.${name}`).addEventListener("click", () => slide(now.at + way * (2 * now.room.half - 1.5 * SLOT)));
    ol.addEventListener("keydown", (e) => {

        const li = e.target.closest("li");
        const to = { ArrowRight: li?.nextElementSibling, ArrowLeft: li?.previousElementSibling, Home: ol.firstElementChild, End: ol.lastElementChild }[e.key];
        if(e.key === "ArrowUp")
            input.focus();
        if(!to)
            return;
        e.preventDefault();
        reach(Number(to.dataset.id));

    });
    ol.addEventListener("focusin", (e) => bring(idOf(e)));
    for(const what of ["pointerover", "pointerout", "focusin", "focusout"])
        ol.addEventListener(what, () => requestAnimationFrame(point));

    // a hand or a finger pulls the line along, and lets it run on; the wheel moves it too
    let drag = null;
    const metre = () => innerWidth / 2 / now.room.wide;
    wall.addEventListener("pointerdown", (e) => {

        if(!e.button && now.room)
            drag = { x: e.clientX, from: now.at, far: false, last: e.clientX, t: e.timeStamp, speed: 0 };

    });
    window.addEventListener("pointermove", (e) => {

        if(!drag || !now.here)
            return;
        const dt = e.timeStamp - drag.t;
        if(dt > 0)
            Object.assign(drag, { speed: 0.6 * drag.speed + 0.4 * (e.clientX - drag.last) / dt, last: e.clientX, t: e.timeStamp });
        drag.far ||= Math.abs(e.clientX - drag.x) > 6;
        if(drag.far) {

            slide(drag.from - (e.clientX - drag.x) / metre(), 0);
            wall.classList.add("pulled");

        }

    });
    const let_go = (e) => {

        const was = drag;
        drag = null;
        if(!was?.far)
            return;
        wall.classList.remove("pulled");
        pulled = e.timeStamp;
        if(Math.abs(was.speed) > 0.05 && e.timeStamp - was.t < 80)
            slide(now.at - was.speed * 260 / metre(), 0.6);

    };
    // (the click that comes with it is the end of the pull, not a pick)
    let pulled = -1000;
    wall.addEventListener("click", (e) => e.timeStamp - pulled < 80 && e.preventDefault());
    window.addEventListener("pointerup", let_go);
    window.addEventListener("pointercancel", let_go);
    wall.addEventListener("wheel", (e) => {

        if(e.ctrlKey || !now.room)
            return;
        e.preventDefault();
        slide(now.at + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 30 : 1) / metre(), 0.16);

    }, { passive: false });


    return {
        lay,
        // the full list is a paper: plain.js lays it over the wall
        takes: () => !lineState(queryFromHash()).list,
        // the address is #/heroes at some rank, or newer numbers came
        show() {

            const was = now.here, line = now.line, { rank } = lineState(queryFromHash());
            now.here = true;
            root.hidden = root.inert = false;
            root.classList.remove("away", "picking");
            tell("faces", { up: true });
            if(line?.rank !== rank || caseFile.see(NEEDS.lineup).S !== now.S)
                stand(was && !!line);
            if(!was)
                now.focus = 0;

        },
        leave() {

            if(!now.here)
                return;
            now.here = false;
            drag = null;
            // (it fades while the room still says where everything is, and goes for good once the camera has left)
            root.inert = true;
            root.classList.add("away");
            // whoever steps forward keeps their face until the file covers it (pick, right after this)
            requestAnimationFrame(() => now.here || root.matches(".picking") || tell("faces", { up: false }));

        },
        // the hero's number whose file this address name is, if they stand here
        idOf: (slug) => now.line?.rows.find((r) => r.slug === slug)?.hero_id ?? -1,
        // this one steps forward with their file
        pick(id) {

            root.classList.add("picking");
            for(const [k, li] of items)
                li.classList.toggle("picked", k === id);

        },
        // and gets it back: the keyboard goes there too
        back: (id) => (now.focus = id),
        close: () => root.remove(),
    };

}
