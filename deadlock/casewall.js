// The Deadlock home (#/) as a detective's case wall: every tab pinned to a dark board as a sheet of
// evidence, joined by red string, in a 2D space you drag, zoom and pinch around. On a phone the wall
// becomes one column of the same sheets (CSS), so nothing needs panning there. The sheets are plain
// HTML from the view; mountCaseWall only moves the world under the viewport.
import { MAP } from "./mapdata.js";
import { groundPaths } from "./ground.js";
import { esc } from "./ui.js";


// the world, in board pixels
export const WALL = { W: 1760, H: 1240 };

// sheets that string joins besides the spokes from the case file (each pair by id)
const THREADS = [["meta", "tiers"], ["items", "pro"], ["pro", "matches"], ["matches", "board"], ["players", "tiers"], ["patches", "leaderboard"]];

const MIN_S = 0.3;
const VIEW_KEY = "dl-wall-view";
const MAX_S = 1.6;


// sheets: [{id, x, y, w, r (tilt in degrees), to (the tab it opens), title, body, paper (a light note)}]
export function caseWall(sheets) {

    const at = Object.fromEntries(sheets.map((s) => [s.id, s]));
    const pin = (s) => ({ x: s.x + s.w / 2, y: s.y + 10 });
    const hub = sheets[0];
    const pairs = [...sheets.slice(1).map((s) => [hub.id, s.id]), ...THREADS.filter(([a, b]) => at[a] && at[b])];

    // string sags a little under its own weight
    const strings = pairs.map(([a, b]) => {

        const p = pin(at[a]), q = pin(at[b]);
        const sag = Math.min(70, Math.hypot(q.x - p.x, q.y - p.y) * 0.08);
        return `<path d="M${p.x} ${p.y} Q${(p.x + q.x) / 2} ${(p.y + q.y) / 2 + sag} ${q.x} ${q.y}"/>`;

    }).join("");

    const sheet = (s) =>
        `<section class="cw-sheet${s.paper ? " paper" : ""} cw-${s.id}"${s.to ? ` data-href="${esc(s.to)}"` : ""} style="--x:${s.x};--y:${s.y};--w:${s.w};--r:${s.r || 0}deg">` +
        `<i class="cw-pin" aria-hidden="true"></i>` +
        (s.title ? `<header><h3><a href="${esc(s.to)}">${s.title}</a></h3>${s.tag ? `<span class="cw-tag">${s.tag}</span>` : ""}</header>` : "") +
        s.body + `</section>`;

    return `<div class="cw-wall" tabindex="0" role="region" aria-label="Case wall: every Deadlock page pinned to one board">` +
        `<div class="cw-world" style="--W:${WALL.W};--H:${WALL.H}">` +
        `<svg class="cw-strings" viewBox="0 0 ${WALL.W} ${WALL.H}" aria-hidden="true">${strings}</svg>` +
        sheets.map(sheet).join("") +
        `</div>` +
        `<div class="cw-ctl"><button type="button" data-z="in" aria-label="Zoom in">+</button><button type="button" data-z="out" aria-label="Zoom out">−</button><button type="button" data-z="fit" aria-label="Show the whole wall">▢</button></div>` +
        `</div>`;

}


// the map as a small sketch for the Board sheet, cached (it is the same every time)
let sketch = null;
export function mapSketch(w = 300) {

    const h = Math.round(w * MAP.aspect);
    sketch ??= `<svg class="cw-map" viewBox="0 0 ${w} ${h}" aria-hidden="true">${groundPaths((r, c) => +MAP.ground[r][c], MAP.cols, MAP.rows, w, h)}` +
        (MAP.boss ? `<circle class="boss" cx="${(MAP.boss.x * w).toFixed(1)}" cy="${(MAP.boss.y * w).toFixed(1)}" r="9"/>` : "") + `</svg>`;
    return sketch;

}


// ------------------------------------------------------------ in the browser

export function mountCaseWall(root) {

    const wall = root.querySelector?.(".cw-wall");
    if(!wall || wall.dataset.live)
        return;
    wall.dataset.live = "1";
    const world = wall.querySelector(".cw-world");
    const narrow = matchMedia("(max-width:760px)");
    let s = 1, x = 0, y = 0;
    let glide = false;
    let saving = 0;
    // where the wall was left, so coming back from a page lands on the same spot
    const save = () => {

        try {

            if(!narrow.matches)
                sessionStorage.setItem(VIEW_KEY, JSON.stringify({ s, x, y, w: box().width }));

        }
        catch {}

    };

    const apply = () => {

        world.classList.toggle("glide", glide);
        world.style.transform = narrow.matches ? "" : `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(4)})`;
        glide = false;
        clearTimeout(saving);
        saving = setTimeout(save, 250);

    };
    const box = () => wall.getBoundingClientRect();

    // the opening view: the case file in the middle at a size that reads; "all" fits the whole wall
    function fit(all) {

        const r = box();
        const whole = Math.min(r.width / WALL.W, r.height / WALL.H);
        s = all ? whole * 0.96 : Math.max(0.5, Math.min(1, whole * 1.15));
        x = (r.width - WALL.W * s) / 2;
        y = (r.height - WALL.H * s) / 2;
        apply();

    }

    // zoom by f around a point of the wall (px, py in wall pixels)
    function zoomAt(px, py, f) {

        const ns = Math.max(MIN_S, Math.min(MAX_S, s * f));
        x = px - (px - x) * (ns / s);
        y = py - (py - y) * (ns / s);
        s = ns;
        apply();

    }

    // keep part of the world on screen, so the wall can't be lost off the edge
    function clamp() {

        const r = box(), keep = 120;
        x = Math.min(r.width - keep, Math.max(keep - WALL.W * s, x));
        y = Math.min(r.height - keep, Math.max(keep - WALL.H * s, y));

    }

    // drag with one pointer, pinch with two; a press that moved is a drag, not a click
    const down = new Map();
    let dragged = false, last = null;
    wall.addEventListener("pointerdown", (e) => {

        if(narrow.matches || e.target.closest("input, button, select, textarea") || (e.pointerType === "mouse" && e.button !== 0))
            return;
        down.set(e.pointerId, { x: e.clientX, y: e.clientY });
        dragged = false;
        last = null;

    });
    wall.addEventListener("pointermove", (e) => {

        const p = down.get(e.pointerId);
        if(!p)
            return;
        const r = box();
        if(down.size === 1) {

            const dx = e.clientX - p.x, dy = e.clientY - p.y;
            if(!dragged && Math.hypot(dx, dy) < 6)
                return;
            if(!dragged) {

                dragged = true;
                wall.setPointerCapture(e.pointerId);
                wall.classList.add("grab");

            }
            x += dx;
            y += dy;
            clamp();
            apply();

        }
        else {

            p.x = e.clientX;
            p.y = e.clientY;
            const [a, b] = [...down.values()];
            const now = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2 - r.left, my: (a.y + b.y) / 2 - r.top };
            if(last && last.d > 0) {

                x += now.mx - last.mx;
                y += now.my - last.my;
                zoomAt(now.mx, now.my, now.d / last.d);

            }
            dragged = true;
            last = now;
            return;

        }
        p.x = e.clientX;
        p.y = e.clientY;

    });
    const up = (e) => {

        down.delete(e.pointerId);
        last = null;
        if(!down.size)
            wall.classList.remove("grab");

    };
    wall.addEventListener("pointerup", up);
    wall.addEventListener("pointercancel", up);
    wall.addEventListener("click", (e) => {

        if(dragged) {

            e.preventDefault();
            e.stopPropagation();
            dragged = false;

        }

    }, true);

    wall.addEventListener("dragstart", (e) => e.preventDefault()); // links and pictures drag the wall, not themselves

    wall.addEventListener("wheel", (e) => {

        if(narrow.matches)
            return;
        e.preventDefault();
        const r = box();
        // a trackpad's two-finger scroll pans; a wheel or pinch (ctrlKey) zooms
        if(!e.ctrlKey && e.deltaMode === 0 && Math.abs(e.deltaX) > 0) {

            x -= e.deltaX;
            y -= e.deltaY;
            clamp();
            apply();
            return;

        }
        zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * 0.0025));

    }, { passive: false });

    wall.addEventListener("click", (e) => {

        const b = e.target.closest(".cw-ctl button");
        if(!b)
            return;
        const r = box();
        glide = true;
        if(b.dataset.z === "fit")
            fit(true);
        else
            zoomAt(r.width / 2, r.height / 2, b.dataset.z === "in" ? 1.25 : 0.8);

    });

    // the keyboard: arrows pan, + and - zoom, 0 shows the whole wall; tabbing to a sheet brings it in
    wall.addEventListener("keydown", (e) => {

        if(e.target !== wall || narrow.matches)
            return;
        const r = box();
        const step = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 90], ArrowDown: [0, -90] }[e.key];
        if(step) {

            x += step[0];
            y += step[1];
            clamp();

        }
        else if(e.key === "+" || e.key === "=")
            zoomAt(r.width / 2, r.height / 2, 1.2);
        else if(e.key === "-")
            zoomAt(r.width / 2, r.height / 2, 1 / 1.2);
        else if(e.key === "0")
            return fit(true);
        else
            return;
        e.preventDefault();
        glide = true;
        apply();

    });
    // focus scrolls even a hidden overflow: undo that, the transform does the moving
    wall.addEventListener("scroll", () => {

        if(wall.scrollLeft || wall.scrollTop) {

            wall.scrollLeft = 0;
            wall.scrollTop = 0;

        }

    });
    wall.addEventListener("focusin", (e) => {

        if(e.target === wall || !e.target.closest(".cw-sheet") || narrow.matches)
            return;
        // where it sits on the world, from layout (a rect would catch a glide half way)
        let ex = 0, ey = 0;
        for(let el = e.target; el && el !== world; el = el.offsetParent) {

            ex += el.offsetLeft;
            ey += el.offsetTop;

        }
        const r = box(), w = e.target.offsetWidth * s, h = e.target.offsetHeight * s, pad = 40;
        const sx = x + ex * s, sy = y + ey * s;
        if(sx >= pad && sx + w <= r.width - pad && sy >= pad && sy + h <= r.height - pad)
            return;
        x = r.width / 2 - (ex * s + w / 2);
        y = r.height / 2 - (ey * s + h / 2);
        clamp();
        glide = true;
        apply();

    });

    // leaving the wall through a sheet: the view dives into that sheet first, then the page opens
    wall.addEventListener("click", (e) => {

        if(e.defaultPrevented || narrow.matches || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)
            return;
        const sh = e.target.closest(".cw-sheet");
        if(!sh || e.target.closest("input, button, select, form"))
            return;
        const a = e.target.closest("a[href]");
        const to = a ? a.getAttribute("href") : sh.dataset.href;
        if(!to || !to.startsWith("#/"))
            return;
        e.preventDefault();
        e.stopPropagation();
        save();
        clearTimeout(saving);
        if(matchMedia("(prefers-reduced-motion: reduce)").matches) {

            location.hash = to;
            return;

        }
        const r = box();
        const ns = Math.min(MAX_S * 1.5, Math.min(r.width / sh.offsetWidth, r.height / sh.offsetHeight) * 0.9);
        x = r.width / 2 - (sh.offsetLeft + sh.offsetWidth / 2) * ns;
        y = r.height / 2 - (sh.offsetTop + sh.offsetHeight / 2) * ns;
        s = ns;
        wall.classList.add("dive");
        sh.classList.add("chosen");
        world.classList.add("glide");
        world.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(4)})`;
        setTimeout(() => { location.hash = to; }, 330);

    });

    narrow.addEventListener?.("change", () => fit(false));
    let kept = null;
    try {

        kept = JSON.parse(sessionStorage.getItem(VIEW_KEY) || "null");

    }
    catch {}
    if(kept && !narrow.matches && Math.abs(kept.w - box().width) < 40 && [kept.s, kept.x, kept.y].every(Number.isFinite)) {

        ({ s, x, y } = kept);
        apply();

    }
    else
        fit(false);

}
