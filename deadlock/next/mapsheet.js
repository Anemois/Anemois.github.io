// The map with everything on it, as the map table has it (table.js), and for a match that plays on it: heroes as pieces, lines, fallen
// structures. It draws what it is told and knows nothing of plans, tools or matches. A piece is moved by `transform` alone, so it is where
// the hand is with the very next picture.

import { structures, markPath, face, HIGH } from "./papers/mapsheet.js";

// how wide a line is, in thousandths of the map's width, and on the screen at least
const LINE = 7, LEAST = 4;


// `el`: a box of the map's shape
export function openSheet(el) {

    el.innerHTML = `<img class="ms-map" alt="The map of Deadlock with its three lanes" draggable="false" src="${window.godot.map}"><div class="ms-posts" aria-hidden="true">${structures()}</div>` +
        `<svg class="ms-ink" viewBox="0 0 1000 ${HIGH}" aria-hidden="true"></svg><div class="ms-pieces" role="group" aria-label="Heroes on the map"></div>`;
    const ink = el.querySelector("svg"), host = el.querySelector(".ms-pieces");
    const pieces = [];
    let wide = el.offsetWidth, marks = [], picked = -1;

    const lie = (one) => (one.b.style.transform = `translate3d(${(one.x * wide).toFixed(1)}px, ${(one.y * wide).toFixed(1)}px, 0)${one.k ? ` scale(${one.k.toFixed(3)})` : ""}`);
    // a line from a piece that was moved aside to where they stand, and a mark there; made with the first
    let ties = null;
    const tieOf = (i) => {

        ties ||= el.insertBefore(Object.assign(document.createElement("div"), { className: "ms-ties" }), host);
        while(ties.children.length <= i)
            ties.insertAdjacentHTML("beforeend", "<span><i></i><b></b></span>");
        return ties.children[i];

    };

    function draw(g, m) {

        const [line, solid] = markPath(m, Math.max(1, (LEAST / LINE) * 1000 / wide));
        g.setAttribute("class", `c-${m.c}`);
        for(const [i, d] of [line, line, solid].entries())
            g.children[i].setAttribute("d", d);

    }

    const all = () => {

        ink.style.setProperty("--line", Math.max(LINE, LEAST * 1000 / wide).toFixed(1));
        marks.forEach((m, i) => draw(ink.children[i], m));

    };

    new ResizeObserver(() => {

        // (on a walk the box is bent, but as large as ever)
        if(!el.offsetWidth || el.offsetWidth === wide)
            return;
        wide = el.offsetWidth;
        pieces.forEach(lie);
        all();

    }).observe(el);


    return {
        get wide() {

            return wide;

        },
        // `list`: {team, x, y, off, dead, faint, marked, label, title, hero: {slug, card}} each; the same place in the list is the same piece
        set(list) {

            while(pieces.length > list.length)
                pieces.pop().b.remove();
            while(ties?.children.length > list.length)
                ties.lastChild.remove();
            list.forEach((p, i) => {

                const one = pieces[i] ||= { b: host.appendChild(Object.assign(document.createElement("button"), { type: "button" })) };
                const { b } = one, slug = p.hero?.slug || "";
                b.dataset.i = i;
                if(one.slug !== slug) {

                    one.slug = slug;
                    b.innerHTML = `<i></i>${slug ? face(p.hero) : ""}<b></b>`;

                }
                b.className = `ms-piece t${p.team}${p.off || p.x < 0 ? " off" : ""}${p.dead ? " dead" : ""}${p.marked ? " marked" : ""}${p.faint ? " faint" : ""}${i === picked ? " picked" : ""}`;
                b.setAttribute("aria-label", p.title || "");
                b.lastChild.textContent = p.label || "";
                this.move(i, p.x, p.y);
                // whoever stands further down is before the others, the living before the dead
                const z = String(1 + Math.round(p.y * 100) + (p.dead ? 0 : 200));
                if(b.style.zIndex !== z)
                    b.style.zIndex = z;

            });

        },
        move(i, x, y) {

            const one = pieces[i];
            if(one.x === x && one.y === y)
                return;
            one.x = x;
            one.y = y;
            one.k = 0;
            lie(one);

        },
        // A piece `k` times its size that was moved aside by `dx`, `dy` pixels from where they stand (`x`, `y`): `tied`, with a line there. (It
        // reads nothing of the page: that would lay it out twelve times a picture)
        aside(i, x, y, dx, dy, k, team, tied) {

            const one = pieces[i], px = x * wide, py = y * wide, far = Math.hypot(dx, dy);
            one.x = x + dx / wide;
            one.y = y + dy / wide;
            one.k = k;
            if(k > 0)
                lie(one);
            if(tied !== !!one.tied) {

                one.tied = tied;
                tieOf(i).className = tied ? `on t${team}` : "";

            }
            if(!tied)
                return;
            const [line, spot] = tieOf(i).children;
            line.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) rotate(${Math.atan2(dy, dx).toFixed(3)}rad) scaleX(${(far / 100).toFixed(3)})`;
            spot.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;

        },
        pick(i) {

            pieces[picked]?.b.classList.remove("picked");
            pieces[picked = i]?.b.classList.add("picked");

        },
        piece: (i) => pieces[i]?.b,
        ink(list) {

            marks = list;
            while(ink.children.length > list.length)
                ink.lastChild.remove();
            while(ink.children.length < list.length)
                ink.insertAdjacentHTML("beforeend", "<g><path/><path/><path/></g>");
            all();

        },
        // only the last mark has grown
        grown: () => draw(ink.lastChild, marks.at(-1)),
        // "team:id" each
        fallen(ids) {

            for(const post of el.querySelectorAll("[data-post]"))
                post.classList.toggle("down", ids.includes(post.dataset.post));

        },
        // a point of the window on the map, as shares of its width; asked for where the map lies once, when a hand goes down
        ground() {

            const b = el.getBoundingClientRect();
            return (e) => [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.width];

        },
    };

}
