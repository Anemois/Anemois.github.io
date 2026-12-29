// The filing cabinet of the Godot room (godot/stations/cabinet/): the name is typed on the label card of its top drawer, the
// drawer slides out, and a folder for every player found stands in it, one behind the other: rank, name, and how much they play. The
// card flies up to the window's upper edge meanwhile, so what was asked stands over what was found and can be asked anew. The room moves
// the drawer and the folders and tells where they lie; what can be read, typed and pressed is here.
// While this is up it shows #/players and #/players/<name> in place of plain.js's paper, which has the same words.

import { findPlayers, parseId } from "./data/players.js";
import { rankName, esc, CARD } from "./papers/folders.js";
import { layOn } from "./lay.js";
import { ADDRESS, searchFromHash } from "./address.js";

// a pause this long in typing, and the name is asked for already: Enter then finds the answer there
const PAUSE = 250;
// no answer for this long is told as a failed search. (The client goes on trying for half a minute: whoever tries again
// then finds that answer.)
const LONG = 8000;
// how long the card is in the air
const FLIGHT = 600;
// the places for a name on the drawer's card and on a folder's tab, and their largest and smallest letters (css/cabinet.css)
const ON_CARD = { wide: 388, most: 78, least: 34 }, ON_TAB = { wide: 308, most: 41, least: 29 };
const wide = (c) => c.codePointAt(0) > 0x2e80;
const late = () => new Promise((r) => setTimeout(r, LONG, { kind: "failed" }));


// how wide a name is, in letters of one pixel
let pen = null;
function widthOf(name) {

    pen ||= document.createElement("canvas").getContext("2d");
    pen.font = `600 100px ${getComputedStyle(document.documentElement).getPropertyValue("--display")}`;
    return Math.max(0.1, pen.measureText(name).width / 100);

}
// the size at which it fills its place: the longer, the smaller
const sizeFor = (name, { wide: place, most, least }) => Math.max(least, Math.min(most, place / widthOf(name)));


function nameOnTab(name) {

    // a long one takes two lines, that may break anywhere
    const long = widthOf(name) * ON_TAB.least > ON_TAB.wide;
    const size = long ? Math.min(27, 1.8 * ON_TAB.wide / widthOf(name)) : sizeFor(name, ON_TAB);
    return `<b${long ? ' class="long"' : ""} style="font-size:${(size - 0.05).toFixed(1)}px">${esc(name)}</b>`;

}


function tab(p) {

    const rank = p.byNumber ? "Steam id" : p.badge ? rankName(p.badge) : "No rank", tier = Math.floor(p.badge / 10);
    const games = p.games == null ? "" : `<small>${p.games} recent game${p.games === 1 ? "" : "s"}</small>`;
    return `<li><button type="button" class="cab-tab" data-id="${p.id}" title="${esc(p.name)}, No. ${p.id}${p.games == null ? "" : `, ${p.games} games in 30 days`}">` +
        `<i${tier ? ` style="--tier:${tier - 1}"` : ""}></i>${nameOnTab(p.name)} <span${p.badge || p.byNumber ? "" : ' class="none"'}>${rank}${games}</span></button></li>`;

}


// `tell`: a word to the room; `go`: the camera goes to where `place` says by now; `ranks`: the address of the badges
export function openCabinet({ caseFile, tell, go, ranks }) {

    const root = document.createElement("section");
    root.className = "cabinet";
    root.setAttribute("aria-label", "The filing cabinet");
    root.hidden = true;
    root.style.setProperty("--ranks", `url("${new URL(ranks, location.href)}")`);
    root.innerHTML = `<a class="cab-back"></a><form class="cab-card" role="search"><label for="cab-name">Find a player</label>` +
        `<input id="cab-name" type="search" aria-label="Player name, Steam id or Steam profile link" placeholder="Name or Steam id" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">` +
        `<button class="cab-enter" aria-label="Open the drawer"></button>` +
        `<p class="cab-note"><span role="status"></span> <button type="button" class="cab-again" hidden>Try again</button></p></form>` +
        `<button type="button" class="cab-pull" tabindex="-1" aria-hidden="true"></button><ol class="cab-tabs" aria-label="Players found"></ol><div class="cab-slip" tabindex="-1"></div>`;
    document.body.append(root);
    const $ = (s) => root.querySelector(s);
    const back = $(".cab-back"), card = $(".cab-card"), input = $("input"), note = $(".cab-note span"), again = $(".cab-again"), pull = $(".cab-pull"), list = $(".cab-tabs"), slip = $(".cab-slip");
    // `text`: the name the drawer answers, null while it is shut; `out`: whether it is; `wants`: what the keyboard goes to
    // once it is seen, a folder's place or the card; `up`: the folder held up
    const now = { text: null, out: false, asked: 0, wants: null, picked: 0, up: -1 };
    let tabs = [], pause = 0, laid = null, badges = null;

    const say = (status, words = "") => {

        document.body.dataset.drawer = card.dataset.status = status;
        note.textContent = words;
        again.hidden = status !== "failed";
        back.href = now.out ? ADDRESS.cabinet : ADDRESS.board;
        back.innerHTML = now.out ? "<b>Shut<span> the drawer</span></b>" : "The board";
        changed();

    };
    // something else is typed than what the drawer answers
    const changed = () => card.classList.toggle("changed", !!input.value.trim() && input.value.trim() !== now.text);
    // what is typed fits on the card
    const fit = () => {

        input.style.setProperty("--fit", `${sizeFor(input.value, ON_CARD).toFixed(1)}px`);
        changed();

    };
    const point = () => {

        const up = tabs.indexOf(list.querySelector(".cab-tab:hover") || list.querySelector(".cab-tab:focus-visible"));
        if(up !== now.up)
            tell("touch", { i: now.up = up });

    };


    async function search(text) {

        const asked = ++now.asked;
        Object.assign(now, { text, out: true, wants: null, up: -1 });
        input.value = text;
        fit();
        list.innerHTML = slip.innerHTML = "";
        tabs = [];
        say("searching", "Searching…");
        // out with the drawer while the answer is on its way
        tell("file", { n: 0 });
        go();
        const a = await Promise.race([findPlayers(caseFile.api, text, { cache: caseFile.cache }), late()]);
        if(asked !== now.asked)
            return;
        if(a.kind === "failed") {

            now.out = false;
            say("failed", CARD.failed);
            go();
            return tell("jam");

        }
        const found = a.kind === "id" ? [{ id: a.id, name: `Account ${a.id}`, byNumber: true }] : a.players || [];
        list.innerHTML = found.map(tab).join("");
        tabs = [...list.querySelectorAll(".cab-tab")];
        slip.innerHTML = found.length ? "" : `<b>Nobody on Steam goes by &ldquo;${esc(text)}&rdquo;</b><p>Try part of the name, or paste their Steam profile link.</p>`;
        now.wants = found.length ? Math.max(0, found.findIndex((p) => p.id === now.picked)) : 0;
        say(a.kind, found.length ? `${found.length} player${found.length === 1 ? "" : "s"}` : "0 players");
        // (read out when the keyboard comes to the first folder)
        list.setAttribute("aria-label", `${found.length} file${found.length === 1 ? "" : "s"} under ${text}`);
        // (`picked`: the folder that lay open on the desk goes back into its place)
        tell("file", found.length ? { n: found.length, picked: found.findIndex((p) => p.id === now.picked) } : { none: true });

    }


    function shut() {

        now.asked++;
        Object.assign(now, { text: null, out: false, wants: null, up: -1 });
        clearTimeout(pause);
        say("idle");

    }


    // a folder is picked: its file opens at its own address
    const pick = (id) => {

        now.picked = id;
        location.hash = `#/player/${id}`;

    };
    const enter = () => {

        const text = input.value.trim(), to = "#/players/" + encodeURIComponent(text);
        if(text && location.hash === to)
            search(text);
        else if(text)
            location.hash = to;
        else
            input.focus();

    };
    card.addEventListener("submit", (e) => {

        e.preventDefault();
        enter();

    });
    again.addEventListener("click", enter);
    pull.addEventListener("click", () => (now.out ? (location.hash = ADDRESS.cabinet) : enter()));
    input.addEventListener("input", () => {

        const text = input.value.trim();
        fit();
        clearTimeout(pause);
        if([...text].reduce((n, c) => n + (wide(c) ? 2 : 1), 0) > 2 && parseId(text) == null)
            pause = setTimeout(() => findPlayers(caseFile.api, text, { cache: caseFile.cache }), PAUSE);

    });
    list.addEventListener("click", (e) => {

        const on = e.target.closest(".cab-tab");
        if(on)
            pick(Number(on.dataset.id));

    });
    for(const what of ["pointerover", "pointerout", "focusin", "focusout"])
        list.addEventListener(what, () => requestAnimationFrame(point));
    // the arrows go through the folders, and from the card to them and back
    root.addEventListener("keydown", (e) => {

        const at = tabs.indexOf(document.activeElement), last = tabs.length - 1;
        const to = { ArrowDown: at + 1, ArrowRight: at + 1, ArrowUp: at - 1, ArrowLeft: at - 1, Home: 0, End: last }[e.key];
        if(to === undefined || (at < 0 && (document.activeElement !== input || e.key !== "ArrowDown" || last < 0)))
            return;
        e.preventDefault();
        (to < 0 ? input : tabs[Math.min(to, last)]).focus({ preventScroll: true });

    });


    // with the drawer out the card is at the window's upper edge, where the style has it: it flies there from the drawer
    function layCard(corners) {

        const { classList } = card, up = now.out;
        if(up !== classList.contains("up")) {

            const from = up && classList.contains("laid") && !matchMedia("(prefers-reduced-motion: reduce)").matches ? card.getBoundingClientRect() : null;
            classList.toggle("up", up);
            card.style.transform = "";
            if(from) {

                const to = card.getBoundingClientRect(), k = from.width / to.width;
                card.animate([{ transform: `translate(${from.x - to.x}px, ${from.y + from.height / 2 - k * to.height / 2 - to.y}px) scale(${k})` }, { transform: "none" }], { duration: FLIGHT, easing: "cubic-bezier(0.35, 0, 0.15, 1)" });

            }

        }
        if(up)
            classList.toggle("laid", corners.length === 8);
        else
            layOn(card, corners);

    }


    function lay(papers = laid) {

        laid = papers;
        if(!papers || root.hidden)
            return;
        layCard(papers.card);
        layOn(pull, papers.pull);
        layOn(slip, papers.slip);
        tabs.forEach((el, i) => layOn(el, papers.files[i]));
        const { wants } = now, el = wants === "card" ? card : wants === null ? null : tabs[wants] || slip;
        if(!el?.classList.contains("laid"))
            return;
        now.wants = null;
        if(el === card) {

            input.focus({ preventScroll: true });
            input.select();

        }
        // whoever types on already stays at the card
        else if(input.value.trim() === now.text)
            el.focus({ preventScroll: true });

    }


    return {
        lay,
        // the address is #/players, or #/players/<text>. `typed`: what stands in the paper's own field already
        show(text, { typed } = {}) {

            root.hidden = false;
            // (the badges are there before the names then)
            if(!badges)
                Object.assign(badges = new Image(), { src: ranks });
            if(typed) {

                input.value = typed;
                fit();

            }
            if(text) {

                if(text !== now.text)
                    search(text);
                return lay();

            }
            shut();
            // (on a phone this would bring the keyboard up over the walk)
            if(matchMedia("(pointer: fine)").matches)
                now.wants = "card";
            lay();

        },
        leave() {

            // (nothing stays where the room had it last)
            lay({ card: [], pull: [], files: [], slip: [] });
            root.hidden = true;
            shut();

        },
        // which folder is this player's, -1 for none, and the name on it
        folderOf: (id) => tabs.findIndex((el) => Number(el.dataset.id) === id),
        nameOf: (id) => tabs.find((el) => Number(el.dataset.id) === id)?.querySelector("b").textContent || "",
        // where the camera stands for the address there is now
        place: () => (now.out && searchFromHash() != null ? "drawer" : "cabinet"),
        close: () => root.remove(),
    };

}
