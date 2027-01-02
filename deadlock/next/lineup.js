// The line-up of index.html: all heroes on five stone steps, a tier on each, the best the largest and the best lit, every hero with the win rate and the
// name on the stone under them. It is a page of its own accord, there before the room or without it, as the pros' report is (report.js): in the room it
// stands before the item shelf's wall (bridge.js), and a hero's folder comes from where the hero stands. Another rank asks for nothing, all ranks are in
// one file: whoever moves walks to the new place. The full list stays a paper (?view=table, plain.js). plain.js brings this script when someone goes there.

import { heroLine, lineState, lineAddress, findInLine } from "./data/heroline.js";
import { NEEDS } from "./data/names.js";
import { rankTabs, rankWords, steps, lineWords, heroWords, foundLine } from "./papers/heroes/line.js";
import { esc } from "./papers/file/parts.js";
import { onTable } from "./ontable.js";
import { ADDRESS, queryFromHash } from "./address.js";
import { asOf } from "./asof.js";

// (px) the air over the heroes of a line, the same as --air in css/lineup.css
const AIR = 6;
// how small the heroes may get for all steps to be in one window; a window that is lower still has them larger, and slides
const LEAST = 0.55, SLIDING = 0.9;
// (px) a picture drawn higher than this is taken from the larger ones
const SHARP = 210;
const WALK = 450;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;


// `turn(address)`: another address in the place of this one
export function openLineup({ caseFile, turn }) {

    const root = document.createElement("section");
    root.className = "hs away";
    root.setAttribute("aria-label", "The line-up");
    root.innerHTML = `<header class="ls-head sf-head"><a class="ls-back" href="${ADDRESS.board}" aria-label="Back to the board">←</a><h2 tabindex="-1">Who wins</h2><nav class="ls-ranks" aria-label="Rank"></nav>` +
        `<form class="ls-find" role="search"><input type="search" autocomplete="off" spellcheck="false" enterkeyhint="go" placeholder="Find a hero" aria-label="Find a hero"><p role="status" aria-live="polite"></p></form></header>` +
        `<div class="hs-page"></div><p class="ls-none" role="status" hidden></p><footer class="sf-foot"><p></p><a class="ls-list">All numbers</a></footer>`;
    document.body.append(root);
    const $ = (s) => root.querySelector(s);
    const page = $(".hs-page"), ranks = $(".ls-ranks"), input = $("input"), note = $(".ls-find p"), foot = $(".sf-foot p"), none = $(".ls-none");
    // `most`: how many stand beside each other; `focus`: whom the keyboard goes to once they can be seen, 0 for the field; `faces`: every hero's picture, which
    // stays with them; `from`: where the one stood whose file is on the desk; `y`: how far the page was pulled
    const now = { S: null, line: null, t: 0, most: 0, focus: null, found: [], faces: new Map(), from: null, y: 0 };
    const flat = onTable(root, page, { is: "rack", place: "shelf", rested: () => reach() });
    const narrow = matchMedia("(max-width: 639px)");
    const li = (id) => page.querySelector(`li[data-id="${Number(id)}"]`);
    const all = () => [...page.querySelectorAll("li")];


    // ------------------------------------------------------------ pictures, once they are in view

    const views = new IntersectionObserver((seen) => {

        for(const { isIntersecting, target: img } of seen)
            if(isIntersecting) {

                views.unobserve(img);
                img.src = img.clientHeight * Math.min(2, devicePixelRatio) > SHARP ? img.dataset.large : img.dataset.src;

            }

    }, { root: page, rootMargin: "160px 0px" });
    for(const what of ["load", "error"])
        page.addEventListener(what, ({ target: img }) => {

            if(what === "load")
                img.classList.add("in");
            else if(img.dataset.else && img.src !== img.dataset.else)
                img.src = img.dataset.else;

        }, true);


    // ------------------------------------------------------------ the steps

    const fits = () => (narrow.matches ? Math.max(3, Math.floor((page.clientWidth - 34) / 81)) : Math.max(5, Math.min(14, Math.floor((page.clientWidth - 96) / (page.clientWidth < 1000 ? 88 : 96)))));


    // all steps in one window, if that leaves the heroes large enough: the style says how high a hero and the stone under them are beside the others
    // (--b, --h), this how large that is drawn (--v, --f)
    function measure() {

        const lines = [...page.querySelectorAll(".hs-line")].map((ol) => ["--b", "--h"].map((x) => Number(getComputedStyle(ol.parentNode).getPropertyValue(x))));
        if(!lines.length || !page.clientHeight)
            return;
        const [heroes, stone] = [0, 1].map((i) => lines.reduce((sum, l) => sum + l[i], 0)), high = page.clientHeight - lines.length * AIR;
        let f = Math.max(0.92, Math.min(1.5, high / (heroes + stone))), v = Math.min(2, (high - f * stone) / heroes);
        if(narrow.matches || v < LEAST)
            [f, v] = narrow.matches ? [1, 1] : [1, SLIDING];
        page.style.setProperty("--v", `${v.toFixed(3)}px`);
        page.style.setProperty("--f", `${f.toFixed(3)}px`);

    }


    // `walk`: whoever stands elsewhere now goes there
    function fill(walk) {

        const on = page.contains(document.activeElement) ? document.activeElement.dataset.hero : 0;
        const was = walk && !calm() && !root.classList.contains("bent") ? new Map(all().map((x) => [x.dataset.id, x.querySelector("img").getBoundingClientRect()])) : null;
        now.most = fits();
        page.style.setProperty("--most", now.most);
        page.innerHTML = steps(now.line, { most: now.most, even: !narrow.matches });
        measure();
        for(const one of all()) {

            const { id } = one.dataset, img = one.querySelector("img"), face = now.faces.get(id);
            if(face)
                img.replaceWith(face);
            else
                now.faces.set(id, img);
            if(!(face || img).src)
                views.observe(face || img);

        }
        on && li(on) ? stand(li(on)) : all()[0]?.firstChild.setAttribute("tabindex", "0");
        find();
        if(was)
            for(const one of all()) {

                const a = was.get(one.dataset.id), b = one.querySelector("img").getBoundingClientRect(), x = a && a.left + a.width / 2 - b.left - b.width / 2, y = a && a.bottom - b.bottom;
                if(a && (Math.abs(x) > 2 || Math.abs(y) > 2))
                    one.firstChild.animate([{ transform: `translate(${x}px, ${y}px) scale(${(a.height / b.height).toFixed(3)})` }, { transform: "none" }], { duration: WALK, easing: "cubic-bezier(0.3, 0, 0.2, 1)" });

            }

    }


    // the numbers of the rank in the address -> whether there are any
    function write() {

        const { S, L, status, t } = caseFile.see(NEEDS.lineup), line = S ? heroLine(S, L.hero, lineState(queryFromHash()).rank) : null, some = !!line?.rows.length;
        none.hidden = some;
        page.classList.toggle("empty", !some);
        if(!some) {

            none.textContent = S || status === "none" ? "No hero numbers came in, so nobody is in the line. Reload the page to ask again." : "Bringing them in…";
            return false;

        }
        const walk = !!now.line;
        Object.assign(now, { S, line, t });
        $("h2").innerHTML = `Who wins <em>${esc(rankWords(line.rank))}</em>`;
        const on = ranks.contains(document.activeElement);
        ranks.innerHTML = rankTabs(line.rank);
        // (on a phone the ranks are wider than the window)
        const tab = ranks.querySelector("[aria-current]");
        if(on)
            tab.focus({ preventScroll: true });
        ranks.scrollLeft = tab.offsetLeft - (ranks.clientWidth - tab.offsetWidth) / 2;
        $(".ls-list").href = lineAddress({ rank: line.rank, list: true });
        fill(walk);
        document.body.dataset.lineup = line.rank;
        return true;

    }


    // ------------------------------------------------------------ hands

    // the keyboard goes to the hero whose file was put away, or to the field
    function reach() {

        const { focus } = now, on = document.activeElement;
        if(focus === null || !flat.here || !now.line || document.body.hasAttribute("data-walk") || root.classList.contains("bent"))
            return;
        now.focus = null;
        const one = focus && li(focus);
        if(one)
            return stand(one);
        // (on a phone the field would bring the keyboard up)
        if(!on || on === document.body)
            (matchMedia("(hover: hover) and (min-width: 640px)").matches ? input : $("h2")).focus({ preventScroll: true });

    }
    // the keyboard on this one; Tab comes back to them
    function stand(one) {

        for(const a of page.querySelectorAll("a[tabindex='0']"))
            a.tabIndex = -1;
        one.firstChild.tabIndex = 0;
        one.firstChild.focus({ preventScroll: true });
        one.scrollIntoView({ block: "nearest" });

    }


    // under the steps: who is pointed at, or the one who was called
    let told = "";
    function tell() {

        if(!now.line)
            return;
        const on = page.querySelector("li:hover") || page.querySelector("a:focus-visible")?.parentNode, id = Number(on?.dataset.id) || (now.found.length === 1 ? now.found[0] : 0);
        const r = now.line.rows.find((x) => x.hero_id === id), html = r ? heroWords(r) : lineWords(now.line, asOf(now.t));
        if(html !== told)
            foot.innerHTML = told = html;

    }
    for(const what of ["pointerover", "pointerout", "focusin", "focusout"])
        page.addEventListener(what, () => requestAnimationFrame(tell));


    function find() {

        const text = input.value.trim(), got = now.line ? findInLine(now.line.rows, text) : [];
        now.found = got.map((r) => r.hero_id);
        note.textContent = now.line ? foundLine(got, text) : "";
        root.classList.toggle("calling", !!text && got.length > 0);
        for(const one of all())
            one.classList.toggle("called", now.found.includes(Number(one.dataset.id)));
        tell();

    }
    input.addEventListener("input", () => {

        find();
        if(now.found.length)
            li(now.found[0]).scrollIntoView({ block: "nearest" });

    });
    input.addEventListener("keydown", (e) => {

        // Escape clears the name first (plain.js leaves only from an empty field)
        if(e.key === "Escape" && input.value) {

            e.preventDefault();
            input.value = "";
            find();

        }
        else if(e.key === "ArrowDown" && now.line) {

            e.preventDefault();
            stand(now.found.length ? li(now.found[0]) : all()[0]);

        }

    });
    $(".ls-find").addEventListener("submit", (e) => {

        e.preventDefault();
        if(now.found.length)
            li(now.found[0]).firstChild.click();

    });
    ranks.addEventListener("click", (e) => {

        const a = e.target.closest("a");
        if(!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button)
            return;
        e.preventDefault();
        turn(a.getAttribute("href"));

    });
    page.addEventListener("keydown", (e) => {

        const one = e.target.closest("li"), every = all(), i = every.indexOf(one);
        if(!one || e.altKey || e.ctrlKey || e.metaKey)
            return;
        let to = { ArrowLeft: every[i - 1], ArrowRight: every[i + 1], Home: every[0], End: every.at(-1) }[e.key];
        if(e.key === "ArrowUp" || e.key === "ArrowDown") {

            const lines = [...page.querySelectorAll(".hs-line")], next = lines[lines.indexOf(one.parentNode) + (e.key === "ArrowUp" ? -1 : 1)];
            e.preventDefault();
            if(!next)
                return e.key === "ArrowUp" && input.focus();
            // the one that stands right over or under them
            const middle = (x) => x.offsetLeft + x.offsetWidth / 2, here = middle(one);
            to = [...next.children].reduce((best, x) => (Math.abs(middle(x) - here) < Math.abs(middle(best) - here) ? x : best));

        }
        if(!to)
            return;
        e.preventDefault();
        stand(to);

    });
    // whoever is picked is where the way back leads (without a room nobody else says who it was)
    page.addEventListener("click", (e) => {

        const one = e.target.closest("li");
        if(one)
            now.focus = Number(one.dataset.id);

    });
    addEventListener("resize", () => {

        if(flat.here && now.line)
            fits() === now.most ? measure() : fill();

    });


    return {
        lay: flat.lay,
        room: flat.room,
        // the address is #/heroes at some rank, or newer numbers came
        show() {

            const was = flat.enter();
            let coming;
            root.classList.remove("picking");
            if(!was)
                now.focus ??= 0;
            if(now.line?.rank !== lineState(queryFromHash()).rank || caseFile.see(NEEDS.lineup).S !== now.S)
                coming = write() ? undefined : caseFile.load(NEEDS.lineup).catch(() => {}).then(() => flat.here && !now.line && write() && reach());
            // (the window may be another one than when they last stood here)
            else if(!was)
                fits() === now.most ? measure() : fill();
            if(!was)
                page.scrollTop = now.y;
            flat.tell();
            reach();
            return coming;

        },
        leave() {

            if(!flat.here)
                return;
            now.y = page.scrollTop;
            flat.leave();

        },
        // the file of this one is wanted: they come forward, and the folder from where they stand
        pick(slug) {

            const id = now.line?.rows.find((r) => r.slug === slug)?.hero_id, one = id && li(id), box = one?.querySelector("img").getBoundingClientRect(), edge = page.getBoundingClientRect();
            root.classList.add("picking");
            for(const x of all())
                x.classList.toggle("picked", x === one);
            if(!one || box.bottom < edge.top || box.top > edge.bottom)
                return null;
            now.focus = id;
            return (now.from = [box.left / innerWidth, box.top / innerHeight, box.width / innerWidth, box.height / innerHeight].map((x) => +x.toFixed(5)));

        },
        // it was put away: where they stand, if that is known. The keyboard goes back to them
        back(slug) {

            now.focus = now.line?.rows.find((r) => r.slug === slug)?.hero_id ?? now.focus;
            return now.from;

        },
    };

}
