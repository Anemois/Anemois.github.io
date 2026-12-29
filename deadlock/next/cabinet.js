// The filing cabinet of the Godot room (godot/stations/cabinet/): the name is typed on the label card of its top drawer, the
// drawer slides out, and a folder for every player found stands in it, name and rank on its tab. The room moves the
// drawer and the folders and tells where they lie; what can be read, typed and pressed is here.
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
const wide = (c) => c.codePointAt(0) > 0x2e80;
const late = () => new Promise((r) => setTimeout(r, LONG, { kind: "failed" }));


// a name's size on its tab: the longer, the smaller; a long one takes two lines
function sizeOf(name) {

    const size = 272 / [...name].reduce((n, c) => n + (wide(c) ? 1 : 0.6), 0);
    return size < 24 ? 'class="long"' : `style="font-size:${Math.min(33, size).toFixed(1)}px"`;

}

const tab = (p) => `<li><button type="button" class="cab-tab" data-id="${p.id}" title="${esc(p.name)}, No. ${p.id}">` +
    `<b ${sizeOf(p.name)}>${esc(p.name)}</b> <span>${p.byNumber ? "Steam id" : p.badge ? rankName(p.badge) : "Rank unknown"}</span></button></li>`;


// `tell`: a word to the room; `go`: the camera goes to where `place` says by now
export function openCabinet({ caseFile, tell, go }) {

    const root = document.createElement("section");
    root.className = "cabinet";
    root.setAttribute("aria-label", "The filing cabinet");
    root.hidden = true;
    root.innerHTML = `<a class="cab-back"></a><form class="cab-card" role="search"><label class="sr-only" for="cab-name">Player name, Steam id or Steam profile link</label>` +
        `<input id="cab-name" type="search" placeholder="Name or Steam id" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">` +
        `<button class="cab-enter" aria-label="Open the drawer"></button><b class="cab-stamp" aria-hidden="true">Jammed</b>` +
        `<p class="cab-note"><span role="status"></span> <button type="button" class="cab-again" hidden>Try again</button></p></form>` +
        `<button type="button" class="cab-pull" tabindex="-1" aria-hidden="true"></button><ol class="cab-tabs" aria-label="Players found"></ol><div class="cab-slip" tabindex="-1"></div>`;
    document.body.append(root);
    const $ = (s) => root.querySelector(s);
    const back = $(".cab-back"), card = $(".cab-card"), input = $("input"), note = $(".cab-note span"), again = $(".cab-again"), pull = $(".cab-pull"), list = $(".cab-tabs"), slip = $(".cab-slip");
    // `text`: the name the drawer answers, null while it is shut; `out`: whether it is; `wants`: what the keyboard goes to
    // once it is seen, a folder's place or the card; `up`: the folder held up
    const now = { text: null, out: false, asked: 0, wants: null, picked: 0, up: -1 };
    let tabs = [], pause = 0, laid = null;

    const say = (status, words = "") => {

        document.body.dataset.drawer = card.dataset.status = status;
        note.textContent = words;
        again.hidden = status !== "failed";
        back.href = now.out ? ADDRESS.cabinet : ADDRESS.board;
        back.textContent = now.out ? "← Shut the drawer" : "← The board";

    };
    // what is typed fits on the card: the longer, the smaller
    const fit = () => {

        input.style.fontSize = `${Math.max(24, Math.min(42, 640 / Math.max(1, input.value.length))).toFixed(1)}px`;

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
        slip.innerHTML = found.length ? "" : `<b class="cab-none">No file</b><p>Nobody on Steam goes by &ldquo;${esc(text)}&rdquo;.</p><p>Try part of the name, or paste their Steam profile link.</p>`;
        now.wants = found.length ? Math.max(0, found.findIndex((p) => p.id === now.picked)) : 0;
        say(a.kind, "");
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


    function lay(papers = laid) {

        laid = papers;
        if(!papers || root.hidden)
            return;
        layOn(card, papers.card);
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
