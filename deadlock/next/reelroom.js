// The projector, joined up: recent matches stand as film reels on the rack under the screen, the
// pros' shelf on top and the Eternus lobbies' below. Pointing at a reel (mouse, focus, a tap) runs
// it on the screen: both teams, souls, who won, length, rank, the pros. The shelf signs switch feed,
// the hero filter thins the reels, and a match id typed on the empty reel's label calls up that
// match. Picking a reel threads it: the can leaves the shelf for the projector's front reel, the
// reels turn, the screen flares, and the match's file goes to the desk (matchdesk.js).

import { reelState, reelAddress, topFeed, callUp, shelf } from "./data/reels.js";
import { NEEDS } from "./data/names.js";
import { screenPaper, blankScreen, reelLabel, rackControls } from "./papers/matches/screen.js";
import { matchAddress } from "./data/matchaddress.js";
import { lineUp } from "./office/paper.js";

// how long the can flies to the projector, and how long the film runs before the file is carried off
const FLY = 0.6, RUNS = 0.45;


// `root`: the section over the wall; `go(address, {step})`: change the address
export function createReels({ office, caseFile, root, go, reduced }) {

    root.innerHTML = `<h2 class="sr-only" tabindex="-1">The projector: recent matches</h2><div class="pj-screen" aria-live="polite"></div>` +
        `<div class="pj-rack"><div class="pj-controls"></div><div class="pj-row" role="list" aria-label="Reels"></div><div class="pj-idle" aria-hidden="true">${"<span></span>".repeat(9)}</div><p class="pj-note" role="status"></p></div>`;
    const $ = (s) => root.querySelector(s);
    const screen = $(".pj-screen"), row = $(".pj-row"), note = $(".pj-note"), controls = $(".pj-controls");
    const state = { here: false, address: reelState(""), reels: [], pointed: 0, asked: 0, blank: "", focusNext: false, last: null, thread: null, from: null };


    // the heroes the filter offers: every active hero, by name
    function heroes() {

        const L = caseFile.lookups;
        if(!L)
            return [];
        return L.heroIds().map((id) => ({ id, ...L.hero(id) })).filter((h) => h.active !== false).sort((a, b) => a.name.localeCompare(b.name));

    }


    // the feed's matches: the pros' from their small file, the Eternus lobbies asked live (kept a while)
    async function feed(key) {

        if(key === "pro") {

            const { S, status } = caseFile.see(NEEDS.reels);
            if(!S)
                throw new Error(status === "none" ? "No match list came in. Reload the page to ask again." : "wait");
            state.from = S;
            return S.pro?.recent || [];

        }
        return caseFile.cache.live("top-feed", () => topFeed(caseFile.api)).catch((e) => {

            throw new Error(`The live Eternus list didn't answer (${e.message}). Switch shelf and back to ask again.`);

        });

    }


    // put the reels for the address on their shelf; a newer ask wins over a slower older one. Newer data for
    // the same address leaves the old note up until its own answer is in, so the note never blinks away
    async function fill(same = false) {

        const ask = ++state.asked;
        const a = state.address;
        controls.innerHTML = rackControls(a, heroes());
        root.dataset.feed = a.feed;
        if(!same)
            note.textContent = "";
        let list = [], called = null, problem = "";
        try {

            list = await feed(a.feed);

        }
        catch(e) {

            problem = e.message === "wait" ? "Bringing the reels in…" : e.message;

        }
        if(a.match) {

            const got = await callUp(caseFile.api, a.match).catch((e) => ({ failed: e.message }));
            if(got.match)
                called = got.match;
            else
                problem = got.wrong != null ? `"${got.wrong}" is no match id: an id is the number in a match's address, like 61234567.`
                    : got.none ? `No match has the id ${got.none}.` : `The match couldn't be fetched (${got.failed}).`;

        }
        if(ask !== state.asked)
            return;
        const L = caseFile.lookups;
        const heroId = a.hero && L ? L.heroBySlug(a.hero) : null;
        state.reels = L ? shelf(list, L.hero, heroId ?? null, called) : [];
        // back from a match's file, the reel it came from is pointed at again
        state.pointed = Math.max(0, state.reels.findIndex((r) => String(r.id) === String(state.last)));
        row.innerHTML = state.reels.map((r, i) => `<div role="listitem">${reelLabel(r, i)}</div>`).join("");
        if(!state.reels.length && !problem)
            problem = a.hero ? `No ${L?.hero(heroId).name || "such hero"} in these matches. Pick another hero or "Any hero".` : "No matches on this shelf right now.";
        note.textContent = problem;
        row.querySelectorAll(".pj-reel").forEach((b, i) => (b.tabIndex = i === state.pointed ? 0 : -1));
        if(state.pointed)
            row.querySelectorAll(".pj-reel")[state.pointed]?.scrollIntoView({ block: "nearest", inline: "center" });
        state.blank = problem;
        project();
        document.body.dataset.reels = `${a.feed}:${state.reels.length}`;

    }


    // the pointed reel on the screen, and marked on the shelf
    function project() {

        const r = state.reels[state.pointed];
        screen.innerHTML = r ? screenPaper(r) : blankScreen(state.blank || "The reels are coming in…");
        screen.dataset.match = r ? r.id : "";
        row.querySelectorAll(".pj-reel").forEach((b, i) => b.classList.toggle("on", i === state.pointed));

    }


    function point(i, { focus = false } = {}) {

        if(i < 0 || i >= state.reels.length)
            return;
        state.pointed = i;
        const btns = row.querySelectorAll(".pj-reel");
        btns.forEach((b, k) => (b.tabIndex = k === i ? 0 : -1));
        if(focus)
            btns[i].focus();
        btns[i].scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduced() ? "auto" : "smooth" });
        project();

    }


    // ---------------------------------------------------------------- threading

    // the picked reel's can flies from its shelf to the projector's front reel, the film runs and the
    // screen flares, then the file is asked for; a click or a key finishes it at once
    function thread(i) {

        const r = state.reels[i];
        if(!r)
            return;
        if(state.thread)
            return finishThread();
        state.last = r.id;
        // the match is asked for now: it is usually here before the folder is open
        caseFile.matches.open(Number(r.id));
        const to = matchAddress(r.id, state.address);
        if(reduced())
            return go(to, { step: true });
        const btn = row.querySelectorAll(".pj-reel")[i], can = btn.querySelector(".pj-can");
        const from = can.getBoundingClientRect(), spot = office.projectorSpots().reel;
        // a phone's view leaves the projector out of frame: the can flies out at the edge toward it
        const end = { x: Math.min(innerWidth - from.width * 0.3, spot.x), y: Math.max(from.height, Math.min(innerHeight * 0.4, spot.y)) };
        const fly = can.cloneNode(true);
        fly.className = "pj-can pj-fly";
        Object.assign(fly.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
        document.body.append(fly);
        btn.classList.add("gone");
        root.classList.add("threading");
        screen.classList.add("flare");
        document.body.dataset.thread = "flying";
        // up off the shelf in an arc, turning as it goes, down to the projector's reel arm
        const dx = end.x - (from.left + from.width / 2), dy = end.y - (from.top + from.height / 2);
        const anim = fly.animate([
            { transform: "translate(0, 0) rotate(0deg) scale(1)" },
            { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 90}px) rotate(200deg) scale(0.95)`, offset: 0.5 },
            { transform: `translate(${dx}px, ${dy}px) rotate(420deg) scale(0.8)`, opacity: 0.2 },
        ], { duration: FLY * 1000, easing: "cubic-bezier(.4,0,.3,1)", fill: "forwards" });
        const t = { to, fly, btn, timer: 0 };
        state.thread = t;
        anim.onfinish = () => {

            if(state.thread !== t)
                return;
            fly.remove();
            office.projector.run();
            document.body.dataset.thread = "running";
            t.timer = setTimeout(finishThread, RUNS * 1000);

        };

    }


    function finishThread() {

        const t = state.thread;
        if(!t)
            return;
        clearThread();
        go(t.to, { step: true });

    }


    function clearThread() {

        const t = state.thread;
        state.thread = null;
        if(!t)
            return;
        clearTimeout(t.timer);
        t.fly.remove();
        t.btn.classList.remove("gone");
        root.classList.remove("threading");
        screen.classList.remove("flare");
        delete document.body.dataset.thread;

    }

    // any key or click while a reel is threaded finishes it
    addEventListener("keydown", (e) => {

        if(state.thread) {

            e.preventDefault();
            e.stopImmediatePropagation();
            finishThread();

        }

    }, true);
    addEventListener("pointerdown", (e) => {

        if(state.thread && !e.target.closest?.(".pj-reel")) {

            e.preventDefault();
            finishThread();

        }

    }, true);


    // ---------------------------------------------------------------- controls

    const reelOf = (e) => e.target.closest(".pj-reel");
    // a mouse points by passing over a reel; a touch points with its first tap and runs with the second
    let tapped = null;
    row.addEventListener("pointerover", (e) => e.pointerType === "mouse" && reelOf(e) && point(Number(reelOf(e).dataset.i)));
    row.addEventListener("pointerdown", (e) => (tapped = reelOf(e) && e.pointerType !== "mouse" ? Number(reelOf(e).dataset.i) === state.pointed : null));
    row.addEventListener("focusin", (e) => reelOf(e) && point(Number(reelOf(e).dataset.i)));
    row.addEventListener("click", (e) => {

        const b = reelOf(e);
        if(!b)
            return;
        const i = Number(b.dataset.i), first = tapped === false;
        tapped = null;
        if(first)
            return point(i);
        thread(i);

    });
    row.addEventListener("keydown", (e) => {

        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if(step) {

            e.preventDefault();
            point(Math.max(0, Math.min(state.reels.length - 1, state.pointed + step)), { focus: true });

        }
        else if(e.key === "Home" || e.key === "End") {

            e.preventDefault();
            point(e.key === "Home" ? 0 : state.reels.length - 1, { focus: true });

        }

    });
    controls.addEventListener("click", (e) => {

        const b = e.target.closest("[data-feed]");
        if(b)
            go(reelAddress({ ...state.address, feed: b.dataset.feed }), { step: false });

    });
    controls.addEventListener("change", (e) => {

        if(e.target.matches("select"))
            go(reelAddress({ ...state.address, hero: e.target.value || null }), { step: false });

    });
    controls.addEventListener("submit", (e) => {

        e.preventDefault();
        const text = e.target.querySelector("input").value.trim();
        go(reelAddress({ ...state.address, match: text || null }), { step: false });

    });


    // after every frame: show the HTML while the camera rests here, and keep it on the screen and rack
    office.afterDraw.push(() => {

        const at = state.here && office.info.place === "projector" && !office.info.moving;
        if(root.classList.contains("away") === at) {

            root.classList.toggle("away", !at);
            root.inert = !at;

        }
        if(!at)
            return;
        const s = office.projectorSpots();
        lineUp(screen, s.screen);
        const [a, b, , d] = s.rack;
        const left = Math.min(a.x, d.x), right = Math.max(b.x, s.rack[2].x);
        Object.assign($(".pj-rack").style, { left: `${left}px`, width: `${right - left}px`, top: `${a.y}px`, height: `${d.y - a.y}px` });
        // the reels stand on the shelf of their feed: the pros' on top, the Eternus lobbies' below
        root.style.setProperty("--s0", `${(s.shelves[0].y - a.y).toFixed(1)}px`);
        root.style.setProperty("--s1", `${(s.shelves[1].y - a.y).toFixed(1)}px`);
        root.style.setProperty("--gap", `${(s.shelves[1].y - s.shelves[0].y).toFixed(1)}px`);
        if(state.focusNext) {

            state.focusNext = false;
            const on = row.querySelector(".pj-reel[tabindex='0']");
            (on && matchMedia("(hover: hover)").matches ? on : $("h2")).focus({ preventScroll: true });

        }

    });

    return {
        // the address changed; `here`: it names the projector, `query`: what stands after the "?"
        show(here, query) {

            const before = state.here, was = state.address;
            state.here = here;
            if(!here) {

                clearThread();
                return;

            }
            state.address = reelState(query);
            if(!before || was.feed !== state.address.feed || was.hero !== state.address.hero || was.match !== state.address.match || !state.reels.length)
                fill();
            if(!before)
                state.focusNext = true;
            office.render();

        },
        // numbers came, or newer ones did
        refresh() {

            if(!state.here)
                return;
            const news = state.address.feed === "pro" ? caseFile.see(NEEDS.reels).S : caseFile.lookups;
            if(!news || news !== state.from) {

                state.from = news;
                fill(true);

            }

        },
    };

}
