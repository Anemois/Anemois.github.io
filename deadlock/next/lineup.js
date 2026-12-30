// The line-up of the Godot room (godot/stations/lineup/): every hero stands on a plinth, best win rate first, the plinth as high as they
// win. This page says who stands where and has the heroes' own pictures, all that is written and what is pressed; the room moves the
// plinths and tells with every picture where a hero, their shadow and their label are. Another rank asks for nothing: all ranks are in one file.
// While this is up it shows #/heroes in place of plain.js's list, which stays the full list (?view=table).

import { heroLine, lineState, lineAddress, findInLine } from "./data/heroline.js";
import { heroAddress } from "./data/herofile.js";
import { NEEDS } from "./data/names.js";
import { rankTabs, rankWords, countLine, tiersOf, balance, foundLine } from "./papers/heroes/line.js";
import { esc, pct } from "./papers/file/parts.js";
import { layOn } from "./lay.js";
import { ADDRESS, queryFromHash } from "./address.js";
import { asOf } from "./asof.js";

// in metres along the line: one hero, the gap between two tiers, what is free before the first for the scale (lineup.gd has the same)
export const SLOT = 0.4, GAP = 0.12, LEAD = 0.14;
// seconds the room stands still when someone is picked, to see them come forward
export const WAIT = 0.22;
const SCALE = [58, 56, 54, 52, 50, 48, 46, 44];

// how high the plinth is for a win rate: 50% is 1.32 m, a point 4 cm. The few beyond 43.5 and 58% stand at the end of the scale
export const standing = (rate) => 1.32 + (Math.max(0.435, Math.min(0.58, rate)) - 0.5) * 4;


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


const label = (r, rank) => `<a class="ls-tag" href="${esc(heroAddress(r.slug, { rank }))}" data-hero="${r.hero_id}" tabindex="-1" draggable="false" aria-label="${esc(`${r.name}, ${pct(r.win_rate)} win rate, tier ${r.tier}, picked in ${pct(r.pick_rate)} of matches`)}">` +
    `<strong>${(r.win_rate * 100).toFixed(1)}<small>%</small></strong><b>${esc(r.name)}</b><i>Tier ${esc(r.tier)} · picked ${Math.round(r.pick_rate * 100)}%</i></a>`;


// `tell`: a word to the room; `turn(address)`: another address in the place of this one
export function openLineup({ caseFile, tell, turn }) {

    const root = document.createElement("section");
    root.className = "ls away";
    root.hidden = true;
    root.setAttribute("aria-label", "The line-up");
    root.innerHTML = `<div class="ls-wall"><div class="ls-scale" aria-hidden="true">${SCALE.map((p) => `<span${p === 50 ? ` class="even"` : ""}>${p}%</span>`).join("")}</div>` +
        `<div class="ls-shades" aria-hidden="true"></div><ol class="ls-line" aria-label="Heroes, best win rate first"></ol></div>` +
        `<header class="ls-head"><a class="ls-back" href="${ADDRESS.board}" aria-label="Back to the board">←</a><h2 tabindex="-1"></h2>` +
        `<nav class="ls-ranks" aria-label="Rank"></nav>` +
        `<form class="ls-find" role="search"><input type="search" autocomplete="off" spellcheck="false" enterkeyhint="go" placeholder="Find a hero" aria-label="Find a hero"><p role="status" aria-live="polite"></p></form></header>` +
        `<p class="ls-none" role="status" hidden></p>` +
        `<footer class="ls-foot"><p class="ls-count"></p><button class="ls-step prev" type="button" aria-label="Move along the line to stronger heroes">‹</button><nav class="ls-balance" aria-label="Jump to a tier"></nav>` +
        `<button class="ls-step on" type="button" aria-label="Move along the line to weaker heroes">›</button><a class="ls-list">All numbers</a></footer>`;
    document.body.append(root);
    const $ = (s) => root.querySelector(s);
    const wall = $(".ls-wall"), ol = $(".ls-line"), shades = $(".ls-shades"), scale = $(".ls-scale"), input = $("input"), note = $(".ls-find p"), bars = $(".ls-balance");
    // `at`: the place in the line that is to stand in the middle; `room`: what the room told last; `focus`: whom the keyboard
    // goes to once they are seen, 0 for the name; `faces`: who has asked for a picture
    const now = { here: false, S: null, line: null, tiers: [], places: new Map(), at: 0, room: null, focus: null, found: [], faces: new Set() };
    // hero -> {li, tag, hero, shade}: their place in the list, and the pieces of the page that are laid on the room
    const items = new Map();

    const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ------------------------------------------------------------ the line

    function stand(walk) {

        const { S, L, status, t } = caseFile.see(NEEDS.lineup), line = S ? heroLine(S, L.hero, lineState(queryFromHash()).rank) : null;
        const none = $(".ls-none"), some = !!line?.rows.length;
        none.hidden = some;
        if(!some) {

            none.textContent = S || status === "none" ? "No hero numbers came in, so nobody is in the line. Reload the page to ask again." : "Bringing them in…";
            return;

        }
        const { who, tiers } = placesOf(line.rows);
        Object.assign(now, { S, line, tiers, places: new Map(who.map(([id, x]) => [id, x])) });
        // the same element stays with its hero, and so do their pictures
        const was = new Map(items), on = Number(document.activeElement?.dataset.hero);
        items.clear();
        ol.replaceChildren(...line.rows.map((r) => {

            const one = was.get(r.hero_id) || { li: document.createElement("li") };
            one.li.dataset.id = r.hero_id;
            one.li.innerHTML = label(r, line.rank);
            one.tag = one.li.firstChild;
            if(one.hero)
                one.li.prepend(one.hero);
            items.set(r.hero_id, one);
            return one.li;

        }));
        for(const [id, one] of was)
            if(!items.has(id)) {

                one.shade?.remove();
                now.faces.delete(id);

            }
        items.has(on) ? reach(on) : (ol.querySelector("a").tabIndex = 0);
        $("h2").innerHTML = `Who wins <em>${esc(rankWords(line.rank))}</em>`;
        $(".ls-count").textContent = `${countLine(line)}, ${asOf(t)}`;
        const ranks = $(".ls-ranks");
        ranks.innerHTML = rankTabs(line.rank);
        // (on a phone the ranks are wider than the window)
        const tab = ranks.querySelector("[aria-current]");
        ranks.scrollLeft = tab.offsetLeft - (ranks.clientWidth - tab.offsetWidth) / 2;
        $(".ls-list").href = lineAddress({ rank: line.rank, list: true });
        bars.innerHTML = balance(line.rows);
        document.body.dataset.lineup = line.rank;
        tell("line", { who, tiers: tiers.map((x) => [x.from, x.to]), walk: walk && !calm() });
        find();
        if(now.room)
            lay();
        // whoever walks into view has the time of the walk to put their face on
        if(walk && now.room)
            pictures([...now.places].filter(([, x]) => Math.abs(x - now.at) < Math.min(now.room.wide, now.room.half) + SLOT / 2).map(([id]) => id));
        // (the names go before the plinths do)
        root.classList.toggle("sorting", walk && !calm());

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

    // pictures are asked for only for who is in view once the line rests, or will be when it does
    function pictures(ids) {

        for(const id of ids) {

            const one = items.get(id), r = now.faces.has(id) ? null : now.line.rows.find((x) => x.hero_id === id);
            if(!one || !r?.picture)
                continue;
            now.faces.add(id);
            const hero = Object.assign(new Image(), { alt: "", decoding: "async", draggable: false, className: "ls-hero" });
            hero.onload = () => {

                if(items.get(id) !== one)
                    return;
                one.hero = hero;
                // their shadow on the wall is the same picture, black
                one.shade = Object.assign(new Image(), { alt: "", src: hero.src });
                one.li.prepend(hero);
                shades.append(one.shade);
                // (the room says nothing new for it)
                lay();
                requestAnimationFrame(() => [hero, one.shade].forEach((el) => el.classList.add("in")));

            };
            // (asked for again when they next come into view)
            hero.onerror = () => now.faces.delete(id);
            hero.src = r.picture;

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
        for(const [id, hero, tag, shade, before] of m.who) {

            const one = items.get(id);
            if(!one)
                continue;
            seen.add(id);
            layOn(one.tag, tag);
            if(one.hero) {

                layOn(one.hero, hero);
                layOn(one.shade, shade);

            }
            // whoever comes past is before the others
            const z = Math.round(before * 100);
            if(one.z !== z)
                one.li.style.zIndex = one.z = z;

        }
        for(const [id, one] of items)
            if(one.li.classList.toggle("seen", seen.has(id)) === false)
                for(const el of [one.tag, one.hero, one.shade])
                    el?.classList.remove("laid");
        layOn(scale, m.ruler);
        root.classList.toggle("sorting", m.sorts);
        if(!m.rest || !now.here)
            return;
        if(!drag)
            now.at = m.at;
        // at rest: what stands in view on the outline, its pictures, and the keyboard
        for(const i of bars.querySelectorAll("i"))
            i.classList.toggle("seen", seen.has(Number(i.dataset.id)));
        const end = (now.tiers.at(-1)?.to || 0) + 0.12;
        $(".ls-step.prev").disabled = m.at <= m.half + 0.01;
        $(".ls-step.on").disabled = m.at >= end - m.half - 0.01;
        pictures(seen);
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
        items.get(id).tag.focus({ preventScroll: true });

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
        for(const [id, { li }] of items)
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
    $(".ls-find").addEventListener("submit", (e) => {

        e.preventDefault();
        if(now.found.length)
            items.get(now.found[0]).tag.click();

    });
    $(".ls-ranks").addEventListener("click", (e) => {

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
        $(`.ls-step.${name}`).addEventListener("click", () => slide(now.at + way * (2 * now.room.half - 1.5 * SLOT)));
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
            if(line?.rank !== rank || caseFile.see(NEEDS.lineup).S !== now.S)
                stand(was && !!line);
            if(!was)
                now.focus = 0;
            // (told before this was up: `ahead`)
            if(!was && now.room)
                lay();

        },
        // the room is told who stands there before its first picture, while the page still shows the list
        ahead: () => now.line || stand(false),
        leave() {

            if(!now.here)
                return;
            now.here = false;
            drag = null;
            // (it fades while the room still says where everything is, and goes for good once the camera has left)
            root.inert = true;
            root.classList.add("away");

        },
        // the hero's number whose file this address name is, if they stand here
        idOf: (slug) => now.line?.rows.find((r) => r.slug === slug)?.hero_id ?? -1,
        // this one steps forward with their file
        pick(id) {

            root.classList.add("picking");
            for(const [k, { li }] of items)
                li.classList.toggle("picked", k === id);

        },
        // and gets it back: the keyboard goes there too
        back: (id) => (now.focus = id),
        close: () => root.remove(),
    };

}
