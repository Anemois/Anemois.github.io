// The match projector of godot.html (godot/stations/projector/): the newest matches as one film on the bare wall, the winners first. It is
// a page of its own accord, there before the room is, or without it: its light is then the page's. Once the room is there, the room throws
// the light, right where the page has the film (`screen`), and on a walk says where that lies (`film`), so the matches are bent onto
// the wall. Picking one threads it: the light closes in on it, the reels turn, and its file goes to the desk.
// plain.js brings this script when someone goes there; the line to the room comes from bridge.js.

import { reelState, reelAddress, topFeed, callUp, shelf } from "./data/reels.js";
import { matchAddress } from "./data/matchaddress.js";
import { NEEDS } from "./data/names.js";
import { frame, filmTitle, feedTabs, heroChoice, filmEnd } from "./papers/matches/film.js";
import { esc } from "./papers/folders.js";
import { layOn } from "./lay.js";
import { ADDRESS, queryFromHash } from "./address.js";
import { asOf } from "./asof.js";

// with space beside the film for the machine: the same words as in css/reels.css
const BESIDE = "(min-aspect-ratio: 3/2) and (min-width: 1000px)";
const WAITING = "Threading the film…";


// `turn(address)`: another address in the place of this one
export function openReels({ caseFile, turn }) {

    const root = document.createElement("section");
    root.className = "rl away";
    root.setAttribute("aria-label", "The projector");
    root.innerHTML = `<header class="ls-head rl-head"><a class="ls-back" href="${ADDRESS.board}" aria-label="Back to the board">←</a><h2 tabindex="-1"></h2>` +
        `<nav class="ls-ranks rl-feeds" aria-label="Which games"></nav><select class="rl-hero" aria-label="Only games with this hero"></select>` +
        `<form class="ls-find rl-find" role="search"><input type="search" inputmode="numeric" autocomplete="off" spellcheck="false" enterkeyhint="go" placeholder="Match id" aria-label="Open a match by its id"><p role="status" aria-live="polite"></p></form></header>` +
        `<div class="rl-film"><p class="rl-none" role="status"></p><ol aria-label="Matches, the newest first"></ol><p class="rl-end"></p></div>`;
    document.body.append(root);
    const $ = (s) => root.querySelector(s);
    const film = $(".rl-film"), list = $("ol"), none = $(".rl-none"), end = $(".rl-end"), input = $("input"), note = $(".rl-find p"), choice = $("select");
    // `key`: the address and the numbers the film was made from; `focus`: the match the keyboard goes to once it can be seen, 0 for the title; `top`: how
    // far it was pulled; `room`: a word to the room, once there is one
    const now = { here: false, address: reelState(""), key: null, S: null, L: null, asked: 0, focus: null, top: 0, room: null };

    const rowOf = (id) => list.querySelector(`[data-id="${Number(id) || 0}"]`);
    const matches = () => [...list.querySelectorAll(".rl-match")];


    // ------------------------------------------------------------ the film

    // a match's pictures are asked for when it comes into view, or is next
    const views = new IntersectionObserver((seen) => {

        for(const { isIntersecting, target } of seen)
            if(isIntersecting) {

                views.unobserve(target);
                for(const img of target.querySelectorAll("img")) {

                    img.onload = () => img.classList.add("in");
                    img.onerror = () => {

                        img.onerror = null;
                        img.src = img.dataset.else;

                    };
                    img.src = img.dataset.src;

                }

            }

    }, { root: film, rootMargin: "0px 0px 20%" });


    async function feed(key) {

        if(key === "pro") {

            const { S } = now;
            if(S)
                return S.pro?.recent || [];
            throw new Error(caseFile.see(NEEDS.reels).status === "none" ? "No matches came in. Reload the page to ask again." : WAITING);

        }
        return caseFile.cache.live("top-feed", () => topFeed(caseFile.api)).catch(() => {

            throw new Error("The live Eternus games didn't answer. Pick the tab again to ask once more.");

        });

    }


    function say(text) {

        none.textContent = text;
        if(text) {

            list.innerHTML = end.textContent = "";
            document.body.dataset.reels = "";

        }

    }


    // `same`: newer numbers for the address it shows already; until they are in it stays as it is
    async function fill(same) {

        const n = ++now.asked, a = now.address, { L } = now;
        const problems = [];
        if(!same)
            say(WAITING);
        const [all, got] = await Promise.all([feed(a.feed).catch((e) => (problems.push(e.message), [])), a.match ? callUp(caseFile.api, a.match).catch(() => ({ failed: true })) : {}]);
        if(n !== now.asked)
            return;
        if(a.match && !got.match)
            note.textContent = got.wrong != null ? wrong(got.wrong) : got.none ? `No match has the id ${got.none}.` : "That match couldn't be fetched.";
        const hero = a.hero && L ? L.heroBySlug(a.hero) ?? 0 : null, reels = L ? shelf(all, L.hero, hero, got.match || null) : [];
        if(!reels.length)
            return say(problems[0] || (L ? (a.hero ? `None of the latest games had ${L.hero(hero).name || "that hero"} in it.` : "No games here right now.") : WAITING));
        for(const p of reels.flatMap((r) => r.sides.flat()))
            p.card = L.hero(p.h).card;
        const on = document.activeElement?.closest?.(".rl-match")?.parentNode.dataset.id;
        say("");
        list.innerHTML = reels.map((r) => frame(r, a)).join("");
        end.textContent = filmEnd(reels.length, a, a.hero ? L.hero(hero).name : "") + (a.feed === "pro" ? `, ${asOf(caseFile.see(NEEDS.reels).t)}` : "");
        views.disconnect();
        for(const li of list.children)
            views.observe(li);
        document.body.dataset.reels = `${a.feed}:${reels.length}`;
        if(on)
            rowOf(on)?.firstChild.focus({ preventScroll: true });
        else if(!same && now.focus === null)
            film.scrollTop = 0;
        reach();

    }


    // the keyboard goes to the match whose file was put away, or to the title, from where the arrow down leads to the first
    function reach() {

        const { focus } = now, on = document.activeElement;
        if(focus === null || !now.here || !list.children.length || document.body.hasAttribute("data-walk"))
            return;
        now.focus = null;
        const row = focus ? rowOf(focus) : null;
        row?.scrollIntoView({ block: "nearest" });
        if(on && on !== document.body && !row)
            return;
        (row?.firstChild || $("h2")).focus({ preventScroll: true });

    }


    // ------------------------------------------------------------ on the room

    // where something of the page lies when it is flat, as shares of the window
    const share = (x, y, w, h) => [x / innerWidth, y / innerHeight, w / innerWidth, h / innerHeight].map((v) => +v.toFixed(5));
    const place = () => film.offsetWidth && now.room?.("screen", { at: share(film.offsetLeft, film.offsetTop, film.offsetWidth, film.offsetHeight), side: matchMedia(BESIDE).matches });

    function lay(m) {

        // the camera has left
        if(!m.at)
            return now.here || root.classList.add("gone");
        const flat = m.rest && m.at.length > 0;
        root.classList.toggle("bent", !flat);
        if(flat) {

            film.classList.remove("laid");
            film.style.transform = "";
            requestAnimationFrame(reach);

        }
        else
            layOn(film, m.at);

    }


    // ------------------------------------------------------------ hands

    const wrong = (text) => `"${text}" is no match id. It is the number in a match's address.`;

    // the match is asked for as soon as the mouse is down on it: its file waits for nothing else. (A finger may only pull the film along)
    list.addEventListener("pointerdown", (e) => {

        const id = e.target.closest("li")?.dataset.id;
        if(id && !e.button && e.pointerType === "mouse")
            caseFile.matches.open(Number(id));

    });
    list.addEventListener("keydown", (e) => {

        const all = matches(), at = all.indexOf(document.activeElement), to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[e.key];
        if(to === undefined || at < 0)
            return;
        e.preventDefault();
        if(to < 0)
            return input.focus();
        all[Math.min(to, all.length - 1)].focus({ preventScroll: true });
        document.activeElement.parentNode.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });

    });
    $("h2").addEventListener("keydown", (e) => {

        if(e.key === "ArrowDown" && list.children.length) {

            e.preventDefault();
            matches()[0].focus();

        }

    });
    input.addEventListener("input", () => (note.textContent = ""));
    input.addEventListener("keydown", (e) => {

        if(e.key === "Escape" && input.value) {

            e.preventDefault();
            input.value = note.textContent = "";

        }
        else if(e.key === "ArrowDown" && list.children.length) {

            e.preventDefault();
            matches()[0].focus();

        }

    });
    $(".rl-find").addEventListener("submit", (e) => {

        e.preventDefault();
        // (a whole address pasted in has the id in it)
        const text = input.value.trim(), id = /^\d{1,12}$/.test(text) ? text : /\d{6,12}/.exec(text)?.[0];
        note.textContent = text && !id ? wrong(text.slice(0, 24)) : "";
        if(id)
            location.hash = matchAddress(id, now.address);

    });
    $(".rl-feeds").addEventListener("click", (e) => {

        const a = e.target.closest("a");
        if(!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button)
            return;
        e.preventDefault();
        if(a.hasAttribute("aria-current"))
            return none.textContent && fill();
        turn(a.getAttribute("href"));
        root.querySelector(`[data-feed="${a.dataset.feed}"]`).focus({ preventScroll: true });

    });
    choice.addEventListener("change", () => turn(reelAddress({ ...now.address, match: null, hero: choice.value || null })));
    addEventListener("resize", () => now.here && place());


    return {
        lay,
        // the room is there (`tell`: a word to it), or is gone again (null)
        room(tell) {

            now.room = tell;
            if(!tell)
                lay({ at: [0], rest: true });
            else if(now.here)
                place();

        },
        // the address is #/matches, or newer numbers came
        show() {

            const was = now.here, a = reelState(queryFromHash()), { S, L } = caseFile.see(NEEDS.reels);
            const key = reelAddress(a), other = now.key !== key;
            const news = other || now.S !== S || !!now.L !== !!L;
            Object.assign(now, { here: true, address: a, key, S, L });
            root.inert = false;
            root.classList.remove("away", "gone", "picking");
            if(other || news) {

                $("h2").innerHTML = filmTitle(a);
                $(".rl-feeds").innerHTML = feedTabs(a);
                const heroes = L ? L.heroIds().map((id) => L.hero(id)).filter((h) => h.active !== false).sort((x, y) => x.name.localeCompare(y.name)) : [];
                choice.innerHTML = heroChoice(a, heroes);
                choice.classList.toggle("on", !!a.hero);
                if(other)
                    note.textContent = "";

            }
            if(!was) {

                now.focus ??= 0;
                input.value = "";
                film.scrollTop = now.top;
                // on a walk it is seen once the room says where
                root.classList.toggle("bent", !!now.room && document.body.dataset.at !== "projector");

            }
            place();
            const filled = news ? fill(!other && !none.textContent) : null;
            if(!news)
                reach();
            // (the pros' stand in their file, so with it the film is here)
            return S ? filled : undefined;

        },
        leave() {

            if(!now.here)
                return;
            now.top = film.scrollTop;
            now.here = false;
            if(root.contains(document.activeElement))
                document.activeElement.blur();
            root.inert = true;
            root.classList.add("away");
            // without a room there is no walk to be seen on
            root.classList.toggle("gone", !now.room);

        },
        // match `id` is picked, or was typed in: where it lies in the light, if it does
        pick(id) {

            const li = rowOf(id), at = li?.getBoundingClientRect(), all = film.getBoundingClientRect();
            root.classList.add("picking");
            for(const el of list.children)
                el.classList.toggle("picked", el === li);
            now.focus = id;
            if(!li)
                return null;
            const top = Math.max(at.top, all.top), foot = Math.min(at.bottom, all.bottom);
            return foot - top > 20 ? share(all.left, top, all.width, foot - top) : null;

        },
        back: (id) => (now.focus = id),

    };

}
