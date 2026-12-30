// The pros' report of index.html: whom the pros play, the most played first, each on a stone as high as they win with them, and under that the real builds
// they win with, what they buy, with whom, and who they are. A hero pressed brings the builds pros win with on them. It is a page of its own accord, there
// before the room or without it, as the wanted wall is (ladder.js): the room has the wall behind it and on a walk says where it is to be seen.
// plain.js brings this script when someone goes there; the line to the room comes from bridge.js.

import { proState, proAddress, proReport } from "./data/pro.js";
import { wireBuilds } from "./data/builds.js";
import { NEEDS } from "./data/names.js";
import { reportTitle, groupTabs, rangeTabs, heroRow, evenLine, winning, habits, allHeroes, reportLine, heroLine } from "./papers/report.js";
import { onTable } from "./ontable.js";
import { ADDRESS, queryFromHash } from "./address.js";
import { asOf } from "./asof.js";


// `turn(address)`: another address in the place of this one
export function openReport({ caseFile, turn }) {

    const root = document.createElement("section");
    root.className = "rp away";
    root.setAttribute("aria-label", "The pros' report");
    root.innerHTML = `<header class="ls-head sf-head rp-head"><a class="ls-back" href="${ADDRESS.board}" aria-label="Back to the board">←</a><h2 tabindex="-1">${reportTitle()}</h2><nav class="ls-ranks rp-groups" aria-label="Which pros"></nav><nav class="ls-ranks rp-ranges" aria-label="Over how long"></nav></header>` +
        `<div class="rp-page"><div class="rp-top"><p class="rp-order">Most played first</p><ol class="rp-row" aria-label="Whom they play, the most played first"></ol><p class="rp-even"><span></span></p><button type="button" class="ls-step" data-way="-1" aria-label="Back">‹</button><button type="button" class="ls-step" data-way="1" aria-label="Further">›</button></div>` +
        `<div class="rp-more"><section class="rp-wins"></section><div class="rp-habits"></div><section class="rp-all"></section></div></div><div class="ls-none" role="status" hidden></div><footer class="sf-foot"><p></p><a class="ls-list" href="${ADDRESS.projector}">Their matches</a></footer>`;
    document.body.append(root);
    const $ = (s) => root.querySelector(s);
    const page = $(".rp-page"), row = $(".rp-row"), wins = $(".rp-wins"), none = $(".ls-none"), foot = $(".sf-foot p"), steps = root.querySelectorAll(".ls-step");
    // `key`: the group and range that are shown, `S`: the numbers they were read from; `y`, `x`: how far the page and the heroes were pulled; `focus`: the address
    // of the link the keyboard goes back to
    const now = { key: "", S: null, L: null, R: null, t: 0, asked: 0, built: "", y: 0, x: 0, focus: null };
    const flat = onTable(root, page, { is: "report", place: "wire", rested: () => (below(), reach()) });


    // ------------------------------------------------------------ pictures, once they are in view or nearly

    const seen = new IntersectionObserver((all) => {

        for(const { isIntersecting, target } of all)
            if(isIntersecting) {

                seen.unobserve(target);
                target.src = target.dataset.src;

            }

    }, { root: page, rootMargin: "80px 160px" });
    const watch = (el) => el.querySelectorAll("img[data-src]:not([src])").forEach((img) => seen.observe(img));
    for(const what of ["load", "error"])
        page.addEventListener(what, ({ target: img }) => {

            if(!img.dataset?.src)
                return;
            if(what === "load")
                img.classList.add("in");
            else if(img.src !== img.dataset.else)
                img.src = img.dataset.else;
            else
                img.remove();

        }, true);


    // ------------------------------------------------------------ the report

    function say(html) {

        none.innerHTML = html;
        none.hidden = !html;
        page.classList.toggle("empty", !!html);

    }


    function further() {

        const end = row.scrollWidth - row.clientWidth - 2;
        steps[0].disabled = row.scrollLeft < 2;
        steps[1].disabled = row.scrollLeft > end;

    }


    // the builds of the hero in the address, or of all; `again`: although they are there
    async function builds(state, again = false) {

        const { R, L } = now, key = `${now.key}|${R.pick ?? ""}|${now.t}`, look = (l) => ({ H: l.hero, I: l.item, A: l.ability });
        if(key === now.built && !again)
            return;
        now.built = key;
        // (in the same file, for all heroes)
        const ready = R.pick == null ? now.S.pro.wins?.[R.key] : undefined;
        wins.innerHTML = winning(R, ready, look(L), state);
        watch(wins);
        if(ready !== undefined)
            return;
        const got = await wireBuilds(caseFile, R).catch(() => ({ list: null, look: L }));
        if(now.built !== key)
            return;
        wins.innerHTML = winning(R, got.list, look(got.look), state);
        watch(wins);

    }


    // (`fresh`: the numbers are newer ones)
    function write(state, fresh = false) {

        const { S, L } = now, R = now.R = proReport(S, L, state), key = `${state.c}|${R?.range}`, other = fresh || key !== now.key;
        $(".rp-groups").innerHTML = groupTabs(state);
        if(!R)
            return say("No data came in. Reload the page to ask again.");
        $("h2").innerHTML = reportTitle(R);
        $(".rp-ranges").innerHTML = rangeTabs(R, state);
        for(const nav of root.querySelectorAll(".ls-ranks")) {

            const on = nav.querySelector("[aria-current]");
            if(on)
                nav.scrollLeft = on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2;

        }
        now.key = key;
        document.body.dataset.report = `${key}|${R.pickName || ""}`;
        if(!R.matches)
            return say(`No ${R.label} matches in this time. Another group or a longer time has some.`);
        say("");
        root.classList.toggle("chosen", R.pick != null);
        $(".rp-even span").textContent = evenLine(R);
        // another hero is chosen: nobody moves
        if(!other)
            for(const li of row.children) {

                const on = Number(li.dataset.id) === R.pick, a = li.firstChild;
                a.href = proAddress({ ...state, hero: on ? null : a.dataset.hero });
                on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");

            }
        else {

            row.innerHTML = heroRow(R, L.hero, state);
            watch(row);

        }
        // what is out of sight below comes once one stands there: written on the walk it holds up every picture of it on a phone
        // (those of a report that is still waiting for it are owed)
        const all = other || !!now.below?.all;
        now.below = Object.assign(() => {

            if(all)
                $(".rp-habits").innerHTML = habits(R, { H: L.hero, I: L.item });
            watch($(".rp-habits"));
            $(".rp-all").innerHTML = allHeroes(R, L.hero, state);

        }, { all });
        if(!root.classList.contains("bent") || now.y)
            below();
        else
            setTimeout(below, 2000);
        // whoever is chosen is in view
        const li = R.pick != null && row.querySelector(`[data-id="${R.pick}"]`), middle = li ? li.offsetLeft + li.offsetWidth / 2 : now.x;
        if(middle < now.x || middle > now.x + row.clientWidth)
            row.scrollLeft = now.x = middle - row.clientWidth / 2;
        further();
        builds(state);
        tell();

    }


    function below() {

        now.below?.();
        now.below = null;

    }


    // the group of the address; until it is in, the one before stays, a little darker
    async function ask(state) {

        const n = ++now.asked;
        root.classList.add("changing");
        if(!now.R)
            say("Bringing the report…");
        const { S, L, t } = await caseFile.load(NEEDS.pros(state.c)).catch(() => ({}));
        if(n !== now.asked)
            return;
        root.classList.remove("changing");
        const on = linkOf(document.activeElement);
        Object.assign(now, { S, L, t: t || 0 });
        write(proState(queryFromHash()), true);
        if(on !== null)
            link(on)?.focus({ preventScroll: true });
        row.scrollLeft = now.x;
        reach();

    }


    // ------------------------------------------------------------ hands

    // links are known by where they lead: what is written anew keeps the keyboard. A hero and a column change their address as they are pressed
    const linkOf = (el) => (!root.contains(el) ? null : el.dataset.hero ? `[data-hero="${el.dataset.hero}"]` : el.dataset.sort ? `[data-sort="${el.dataset.sort}"]` : el.hash ? `[href="${CSS.escape(el.getAttribute("href"))}"]` : null);
    const link = (css) => root.querySelector(css);
    function reach() {

        const { focus } = now, on = document.activeElement;
        if(focus === null || !flat.here || !now.R || document.body.hasAttribute("data-walk") || root.classList.contains("bent"))
            return;
        now.focus = null;
        const to = focus && link(focus);
        if(to || !on || on === document.body)
            (to || $("h2")).focus({ preventScroll: true });

    }


    let told = "";
    function tell() {

        if(!now.R?.matches)
            return void (foot.innerHTML = told = "");
        const id = (row.querySelector("li:hover") || row.querySelector("a:focus-visible")?.parentNode)?.dataset.id ?? now.R.pick, h = now.R.heroes.find((x) => String(x.hero_id) === String(id));
        const html = h ? heroLine(now.R, h) : reportLine(now.R, asOf(now.t));
        if(html !== told)
            foot.innerHTML = told = html;

    }
    for(const what of ["pointerover", "pointerout", "focusin", "focusout"])
        row.addEventListener(what, () => requestAnimationFrame(tell));

    // what changes only this page takes the place of its address
    root.addEventListener("click", (e) => {

        const b = e.target.closest(".ls-step"), a = e.target.closest("a");
        if(b)
            return row.scrollBy({ left: b.dataset.way * (row.clientWidth - row.firstChild.offsetWidth), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        if(e.target.closest("[data-copy]"))
            return navigator.clipboard?.writeText(e.target.closest("button").dataset.copy).then(() => (e.target.closest("button").firstChild.textContent = "Copied"), () => {});
        if(e.target.matches(".rp-again"))
            return builds(proState(queryFromHash()), true);
        if(!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button)
            return;
        now.focus = linkOf(a);
        if(!/^#\/pro(\?|$)/.test(a.getAttribute("href")))
            return;
        e.preventDefault();
        turn(a.getAttribute("href"));

    });
    // whoever points at another group is about to press
    for(const what of ["pointerover", "focusin"])
        $(".rp-groups").addEventListener(what, (e) => {

            const c = e.target.closest("[data-c]")?.dataset.c;
            if(c)
                caseFile.load(NEEDS.pros(c)).catch(() => {});

        });
    row.addEventListener("keydown", (e) => {

        const li = e.target.closest("li"), to = { ArrowLeft: li?.previousElementSibling, ArrowRight: li?.nextElementSibling, Home: row.firstElementChild, End: row.lastElementChild }[e.key];
        if(!to || e.altKey || e.ctrlKey || e.metaKey)
            return;
        e.preventDefault();
        to.firstChild.focus({ preventScroll: true });
        to.scrollIntoView({ block: "nearest", inline: "nearest" });

    });
    row.addEventListener("scroll", further, { passive: true });
    addEventListener("resize", () => flat.here && further());


    return {
        lay: flat.lay,
        room: flat.room,
        // the address is #/pro, or newer numbers came
        show() {

            const was = flat.enter(), state = proState(queryFromHash()), { S, L, t } = caseFile.see(NEEDS.pros(state.c));
            let coming;
            if(was)
                now.x = row.scrollLeft;
            // (read before: at once)
            if(S?.pro) {

                const on = linkOf(document.activeElement), fresh = S !== now.S;
                now.asked++;
                root.classList.remove("changing");
                Object.assign(now, { S, L, t });
                write(state, fresh);
                if(on)
                    link(on)?.focus({ preventScroll: true });

            }
            else
                coming = ask(state);
            if(!was) {

                now.focus ??= "";
                page.scrollTop = now.y;

            }
            row.scrollLeft = now.x;
            flat.tell();
            requestAnimationFrame(reach);
            return coming;

        },
        leave() {

            if(!flat.here)
                return;
            Object.assign(now, { y: page.scrollTop, x: row.scrollLeft });
            flat.leave();

        },
    };

}
