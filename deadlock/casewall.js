// The Deadlock home (#/) as a detective's case wall: every tab pinned to a dark board as a sheet of
// evidence, joined by red string, in a 2D space you drag, zoom and pinch around. On a phone the wall
// becomes one column of the same sheets (CSS), so nothing needs panning there. The sheets are plain
// HTML from the view; mountCaseWall only moves the world under the viewport.
import { MAP } from "./mapdata.js";
import { groundPaths } from "./ground.js";
import { esc } from "./ui.js";


// the world, in board pixels
export const WALL = { W: 1760, H: 1680 };

// sheets that string joins besides the spokes from the case file: [from, to, what the string says,
// where along it the label would rather sit (0 at the first pin, 1 at the second)]; no words where
// the sheets leave no open board between them
const THREADS = [
    ["meta", "tiers", "same patch", 0.5], ["items", "pro"], ["pro", "matches", "played in", 0.55],
    ["matches", "board", "replay it", 0.6], ["players", "tiers", "who plays them", 0.62], ["patches", "leaderboard", "since then", 0.5],
    ["recent", "players", "back on", 0.5], ["tiers", "lineup", "the usual suspects", 0.5],
];

const MIN_S = 0.3;
const MAX_S = 1.6;
// sessionStorage: where the wall was left, the sheet it was left through, and the page shown since
const VIEW_KEY = "dl-wall-view";
const DIVE_KEY = "dl-wall-dive";
const PAGE_KEY = "dl-wall-page";


// sheets: [{id, x, y, w, r (tilt in degrees), to (the tab it opens), title, body, paper (a light note)}]
export function caseWall(sheets) {

    const at = Object.fromEntries(sheets.map((s) => [s.id, s]));
    const pin = (s) => ({ x: s.x + s.w / 2, y: s.y + 10 });
    const hub = sheets[0];
    const pairs = [...sheets.slice(1).map((s) => [hub.id, s.id]), ...THREADS.filter(([a, b]) => at[a] && at[b])];

    // string sags a little under its own weight
    const curve = (a, b) => {

        const p = pin(at[a]), q = pin(at[b]);
        const sag = Math.min(70, Math.hypot(q.x - p.x, q.y - p.y) * 0.08);
        return { p, q, c: { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 + sag } };

    };
    const strings = pairs.map(([a, b]) => {

        const { p, q, c } = curve(a, b);
        return `<path d="M${p.x} ${p.y} Q${c.x} ${c.y} ${q.x} ${q.y}"/>`;

    }).join("");
    // a word in pencil on a scrap taped over the string, turned with it but never past readable
    const labels = pairs.filter((pr) => pr[2]).map(([a, b, text, t = 0.5]) => {

        const { p, q, c } = curve(a, b);
        const u = 1 - t;
        const lx = u * u * p.x + 2 * u * t * c.x + t * t * q.x;
        const ly = u * u * p.y + 2 * u * t * c.y + t * t * q.y;
        let deg = Math.atan2(2 * u * (c.y - p.y) + 2 * t * (q.y - c.y), 2 * u * (c.x - p.x) + 2 * t * (q.x - c.x)) * 180 / Math.PI;
        if(deg > 90)
            deg -= 180;
        if(deg < -90)
            deg += 180;
        deg = Math.max(-24, Math.min(24, deg));
        // the curve goes along, so the browser can slide the label to where the string is not behind a sheet
        return `<span class="cw-label" style="--x:${lx.toFixed(0)};--y:${ly.toFixed(0)};--r:${deg.toFixed(1)}deg" data-curve="${[p.x, p.y, c.x, c.y, q.x, q.y].map((v) => v.toFixed(0)).join(" ")}" data-t="${t}">${esc(text)}</span>`;

    }).join("");

    const sheet = (s) =>
        `<section class="cw-sheet${s.paper ? " paper" : ""} cw-${s.id}" data-id="${s.id}"${s.to ? ` data-href="${esc(s.to)}"` : ""} style="--x:${s.x};--y:${s.y};--w:${s.w};--r:${s.r || 0}deg">` +
        `<i class="cw-pin" aria-hidden="true"></i>` +
        (s.title ? `<header><h3><a href="${esc(s.to)}">${s.title}</a></h3>${s.tag ? `<span class="cw-tag">${s.tag}</span>` : ""}</header>` : "") +
        s.body + `</section>`;

    return `<div class="cw-wall" tabindex="0" role="region" aria-label="Case wall: every Deadlock page pinned to one board">` +
        `<div class="cw-world" style="--W:${WALL.W};--H:${WALL.H}">` +
        `<svg class="cw-strings" viewBox="0 0 ${WALL.W} ${WALL.H}" aria-hidden="true">${strings}</svg>` +
        sheets.map(sheet).join("") + labels +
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


// Every other page of the tab is one big sheet pinned to the same board, string running off its pin
// to the rest of the wall, and a pin back to it.
export function pageSheet(html) {

    return `<svg class="cw-page-strings" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">` +
        `<path d="M50 10 Q22 3 0 0" vector-effect="non-scaling-stroke"/><path d="M50 10 Q80 4 100 1" vector-effect="non-scaling-stroke"/></svg>` +
        `<article class="cw-page"><i class="cw-pin" aria-hidden="true"></i>` +
        `<a class="cw-back" href="#/"><span aria-hidden="true">←</span>Case wall</a>${html}</article>`;

}


// Evidence that arrives after the wall is drawn (a live fetch): the sheet shows `placeholder` until
// `promise` gives its HTML, then mountCaseWall swaps it in. Failures keep the placeholder.
const pending = new Map();
let lateSeq = 0;
export function late(promise, placeholder) {

    const key = "l" + ++lateSeq;
    pending.set(key, Promise.resolve(promise).catch(() => null));
    return `<div class="cw-late" data-late="${key}">${placeholder}</div>`;

}


function fillLate(root, filled) {

    for(const el of root.querySelectorAll("[data-late]")) {

        const p = pending.get(el.dataset.late);
        pending.delete(el.dataset.late);
        p?.then((html) => {

            if(html && el.isConnected) {

                el.innerHTML = html;
                el.classList.add("in");
                filled();

            }

        });

    }
    pending.clear();

}


// Slide each string's label along its string to the free spot nearest where it was meant to sit:
// off every sheet and every other label. A label with no free spot stays hidden.
function placeLabels(world) {

    const boxes = [...world.querySelectorAll(".cw-sheet")].map((el) => ({ l: el.offsetLeft - 8, t: el.offsetTop - 8, r: el.offsetLeft + el.offsetWidth + 8, b: el.offsetTop + el.offsetHeight + 8 }));
    const hit = (a) => boxes.some((b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t);
    for(const el of world.querySelectorAll(".cw-label[data-curve]")) {

        const [px, py, cx, cy, qx, qy] = el.dataset.curve.split(" ").map(Number);
        const want = Number(el.dataset.t) || 0.5;
        el.hidden = false; // measured as shown
        const w = el.offsetWidth, h = el.offsetHeight;
        const steps = Array.from({ length: 47 }, (_, i) => 0.04 + i * 0.02).sort((a, b) => Math.abs(a - want) - Math.abs(b - want));
        let spot = null;
        for(const t of steps) {

            const u = 1 - t;
            const x = u * u * px + 2 * u * t * cx + t * t * qx;
            const y = u * u * py + 2 * u * t * cy + t * t * qy;
            let deg = Math.atan2(2 * u * (cy - py) + 2 * t * (qy - cy), 2 * u * (cx - px) + 2 * t * (qx - cx)) * 180 / Math.PI;
            deg = Math.max(-24, Math.min(24, deg > 90 ? deg - 180 : deg < -90 ? deg + 180 : deg));
            // the turned label's bounding box
            const k = Math.abs(Math.cos(deg * Math.PI / 180)), m = Math.abs(Math.sin(deg * Math.PI / 180));
            const bw = w * k + h * m, bh = w * m + h * k;
            const a = { l: x - bw / 2, t: y - bh / 2, r: x + bw / 2, b: y + bh / 2 };
            if(!hit(a)) {

                spot = { x, y, deg, a };
                break;

            }

        }
        el.hidden = !spot;
        if(spot) {

            el.style.setProperty("--x", spot.x.toFixed(0));
            el.style.setProperty("--y", spot.y.toFixed(0));
            el.style.setProperty("--r", spot.deg.toFixed(1) + "deg");
            boxes.push(spot.a);

        }

    }

}


// The matches and players a visitor opened lately (newest first), kept in this browser only, for
// the wall's "Open cases" sheet.
const RECENT_KEY = "dl-recent-cases";
const RECENT_MAX = 4;
export function recentCases() {

    try {

        const list = JSON.parse(globalThis.localStorage?.getItem(RECENT_KEY) || "[]");
        return Array.isArray(list) ? list.filter((c) => c && /^(match|player)\/[\w-]+$/.test(c.path) && c.title) : [];

    }
    catch {

        return [];

    }

}


// a match or player page just drawn: put it at the top of the open cases
export function noteCase(path, title) {

    if(!/^(match|player)\/[\w-]+$/.test(path) || !title)
        return;
    const list = [{ path, title: String(title).slice(0, 80), t: Date.now() }, ...recentCases().filter((c) => c.path !== path)].slice(0, RECENT_MAX);
    try {

        globalThis.localStorage?.setItem(RECENT_KEY, JSON.stringify(list));

    }
    catch {}

}


// the tab a sheet or a page belongs to: "#/heroes" and "hero/lash" -> "heroes"
const ONE = { hero: "heroes", item: "items", match: "matches", player: "players" };
export const navOf = (to) => {

    const first = String(to || "").replace(/^#\/?/, "").split(/[/?]/)[0];
    return ONE[first] || first;

};


function stored(key) {

    try {

        return JSON.parse(sessionStorage.getItem(key) || "null");

    }
    catch {

        return null;

    }

}


function store(key, v) {

    try {

        if(v == null)
            sessionStorage.removeItem(key);
        else
            sessionStorage.setItem(key, JSON.stringify(v));

    }
    catch {}

}


const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;


// ------------------------------------------------------------ in the browser

// A page just drawn (deadlock.js): remember it for the way back, and if the wall was left through a
// sheet a moment ago, grow the page out of where that sheet ended up, so it reads as the same paper.
export function mountPage(root, nav) {

    const page = root.querySelector?.(".cw-page");
    if(!page)
        return;
    store(PAGE_KEY, { nav });
    const d = stored(DIVE_KEY);
    store(DIVE_KEY, null);
    if(!d || d.nav !== nav || Date.now() - d.t > 4000 || calm() || !d.rect)
        return;
    const r = page.getBoundingClientRect();
    const k = d.rect.w / r.width;
    page.style.transformOrigin = "0 0";
    page.style.transform = `translate(${(d.rect.x - r.left).toFixed(1)}px, ${(d.rect.y - r.top).toFixed(1)}px) scale(${k.toFixed(4)})`;
    page.style.opacity = "0.4";
    page.getBoundingClientRect(); // start from there
    page.classList.add("grow");
    page.style.transform = "";
    page.style.opacity = "";
    setTimeout(() => page.classList.remove("grow"), 450);

}


export function mountCaseWall(root) {

    const wall = root.querySelector?.(".cw-wall");
    if(!wall || wall.dataset.live)
        return;
    wall.dataset.live = "1";
    const world = wall.querySelector(".cw-world");
    placeLabels(world);
    fillLate(root, () => placeLabels(world));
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

    // the opening view: the wall across the middle at a size that reads; "all" fits the whole wall
    function fit(all) {

        const r = box();
        const whole = Math.min(r.width / WALL.W, r.height / WALL.H);
        s = all ? whole * 0.96 : Math.max(0.5, Math.min(1, whole * 1.15));
        x = (r.width - WALL.W * s) / 2;
        // taller than the view: keep the top sheets whole and let the line-up peek in at the bottom
        y = all || WALL.H * s <= r.height ? (r.height - WALL.H * s) / 2 : 16;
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
        bring(e.target);

    });

    // glide an element into the middle of the view, unless it is already well inside it
    function bring(target) {

        const [px, py] = onWorld(target);
        const r = box(), w = target.offsetWidth * s, h = target.offsetHeight * s, pad = 40;
        const sx = x + px * s, sy = y + py * s;
        if(sx >= pad && sx + w <= r.width - pad && sy >= pad && sy + h <= r.height - pad)
            return;
        x = r.width / 2 - (px * s + w / 2);
        y = r.height / 2 - (py * s + h / 2);
        clamp();
        glide = true;
        apply();

    }

    // where an element sits on the world, from layout (a rect would catch a glide half way)
    function onWorld(el) {

        let ex = 0, ey = 0;
        for(; el && el !== world; el = el.offsetParent) {

            ex += el.offsetLeft;
            ey += el.offsetTop;

        }
        return [ex, ey];

    }

    // a mugshot in the line-up (or a pro's name on the Pro meta sheet) pins that file over the wall,
    // joined to it by string, instead of leaving; the same link, the file's ×, or Escape takes it down
    let file = null;
    function closeFile(refocus) {

        if(!file)
            return;
        file.card.remove();
        file.string.remove();
        if(refocus)
            file.mug.focus({ preventScroll: true });
        file = null;

    }

    function openFile(mug) {

        const again = file?.mug === mug;
        closeFile(false);
        const tpl = mug.parentElement.querySelector("template[data-file]");
        if(again || !tpl)
            return;
        const li = mug.parentElement;
        const [mx, my] = onWorld(li);
        const w = 360;
        const card = document.createElement("section");
        card.className = "cw-sheet cw-dossier";
        card.dataset.id = mug.closest(".cw-sheet").dataset.id;
        card.dataset.href = mug.getAttribute("href");
        card.setAttribute("role", "dialog");
        card.setAttribute("aria-label", (mug.querySelector("b") || mug).textContent.trim() + "'s file");
        // a slight tilt that stays the same for the same hero
        const tilt = ((mug.getAttribute("href").length * 37) % 5 - 2) * 0.6;
        card.style.cssText = `--x:${Math.round(Math.max(20, Math.min(WALL.W - w - 20, mx + li.offsetWidth / 2 - w / 2)))};--y:0;--w:${w};--r:${tilt}deg`;
        card.innerHTML = `<i class="cw-pin" aria-hidden="true"></i>` + tpl.innerHTML;
        world.appendChild(card);
        // hang it above the link, as far up as its height needs; where there is no room above (a
        // sheet near the top of the wall), hang it beside the sheet instead, level with the link
        const h = card.offsetHeight;
        let top = my - h - 46, p, q;
        if(top >= 20) {

            p = { x: card.offsetLeft + w / 2, y: top + h - 8 };
            q = { x: mx + li.offsetWidth / 2, y: my + 4 };

        }
        else {

            const sheet = mug.closest(".cw-sheet");
            const [sx] = onWorld(sheet);
            const left = sx - w - 50 >= 20;
            const fx = left ? sx - w - 50 : Math.min(WALL.W - w - 20, sx + sheet.offsetWidth + 50);
            top = Math.max(20, Math.min(WALL.H - h - 20, my - 40));
            card.style.setProperty("--x", Math.round(fx));
            p = { x: left ? fx + w - 8 : fx + 8, y: top + 60 };
            q = { x: left ? mx - 6 : mx + li.offsetWidth + 6, y: my + li.offsetHeight / 2 };
            card.classList.add("cw-side");
            if(!left)
                card.classList.add("cw-side-r");

        }
        card.style.setProperty("--y", top);
        // its own layer of string, over the line-up (which hides the wall's strings) and under the file
        const string = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        string.setAttribute("class", "cw-strings cw-file-string");
        string.setAttribute("viewBox", `0 0 ${WALL.W} ${WALL.H}`);
        string.setAttribute("aria-hidden", "true");
        string.innerHTML = `<path d="M${p.x} ${p.y} Q${(p.x + q.x) / 2} ${Math.max(p.y, q.y) + 14} ${q.x} ${q.y}"/>`;
        world.insertBefore(string, card);
        file = { card, string, mug };
        const tack = document.createElement("i");
        tack.className = "cw-pin cw-tack";
        tack.setAttribute("aria-hidden", "true");
        card.appendChild(tack);
        // the file and its link together in view, then focus inside it for the keyboard
        const y0 = Math.min(top, my), y1 = Math.max(top + h, my + li.offsetHeight);
        bringBox(Math.min(card.offsetLeft, mx), y0, Math.max(card.offsetLeft + w, mx + li.offsetWidth) - Math.min(card.offsetLeft, mx), y1 - y0);
        card.querySelector("h3 a")?.focus({ preventScroll: true });

    }

    // glide a box of the world (board pixels) into view, unless it is already well inside it
    function bringBox(px, py, bw, bh) {

        // close enough to read the file, unless the box would not fit
        const r = box(), pad = 30;
        const ns = Math.max(MIN_S, Math.min(Math.max(s, 0.85), (r.width - pad * 2) / bw, (r.height - pad * 2) / bh));
        const sx = x + px * ns, sy = y + py * ns;
        if(ns === s && sx >= pad && sx + bw * s <= r.width - pad && sy >= pad && sy + bh * s <= r.height - pad)
            return;
        s = ns;
        x = r.width / 2 - (px + bw / 2) * s;
        y = r.height / 2 - (py + bh / 2) * s;
        clamp();
        glide = true;
        apply();

    }

    wall.addEventListener("click", (e) => {

        if(e.defaultPrevented || narrow.matches || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)
            return;
        if(e.target.closest(".cw-dossier .cw-x")) {

            e.preventDefault();
            closeFile(true);
            return;

        }
        const mug = e.target.closest(".cw-mugs a, .cw-filed a.nm");
        if(!mug)
            return;
        e.preventDefault();
        openFile(mug);

    });
    wall.addEventListener("keydown", (e) => {

        if(e.key === "Escape" && file) {

            e.preventDefault();
            closeFile(true);

        }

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
        store("dl-wall-last", sh.dataset.id);
        if(calm()) {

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
        setTimeout(() => {

            const b = sh.getBoundingClientRect();
            store(DIVE_KEY, { nav: navOf(to), id: sh.dataset.id, t: Date.now(), rect: { x: b.left, y: b.top, w: b.width } });
            location.hash = to;

        }, 330);

    });

    // phones: the line-up opens from the best and worst four to every hero, and back
    wall.addEventListener("click", (e) => {

        const b = e.target.closest(".cw-allmugs");
        if(!b)
            return;
        const all = b.previousElementSibling.classList.toggle("all");
        b.setAttribute("aria-expanded", String(all));
        b.textContent = all ? "Best and worst four" : `All ${b.dataset.n} heroes`;

    });

    narrow.addEventListener?.("change", () => {

        closeFile(false);
        placeLabels(world);
        fit(false);

    });
    const kept = stored(VIEW_KEY);
    if(kept && !narrow.matches && Math.abs(kept.w - box().width) < 40 && [kept.s, kept.x, kept.y].every(Number.isFinite)) {

        ({ s, x, y } = kept);
        apply();

    }
    else
        fit(false);
    comeBack();

    // back from a page: start zoomed into that page's sheet and pull out to the wall (on a phone,
    // scroll the column to it), so the page goes back to where it hangs
    function comeBack() {

        const from = stored(PAGE_KEY);
        store(PAGE_KEY, null);
        if(!from?.nav)
            return;
        // the sheet it was left through, if it leads there (its own link or one inside it), else the tab's sheet
        const leads = (el) => [el.dataset.href, ...[...el.querySelectorAll("a[href]")].map((a) => a.getAttribute("href"))].some((h) => h && navOf(h) === from.nav);
        const left = [...world.querySelectorAll(".cw-sheet")].find((el) => el.dataset.id === stored("dl-wall-last"));
        const sh = (left && leads(left) ? left : null) || [...world.querySelectorAll(".cw-sheet[data-href]")].find((el) => navOf(el.dataset.href) === from.nav);
        if(!sh || calm())
            return;
        if(narrow.matches) {

            requestAnimationFrame(() => sh.scrollIntoView({ block: "center" }));
            return;

        }
        const r = box();
        const ns = Math.min(MAX_S * 1.5, Math.min(r.width / sh.offsetWidth, r.height / sh.offsetHeight) * 0.9);
        const dx = r.width / 2 - (sh.offsetLeft + sh.offsetWidth / 2) * ns;
        const dy = r.height / 2 - (sh.offsetTop + sh.offsetHeight / 2) * ns;
        world.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${ns.toFixed(4)})`;
        wall.classList.add("dive");
        sh.classList.add("chosen");
        world.getBoundingClientRect(); // start from there
        world.classList.add("back");
        wall.classList.remove("dive");
        sh.classList.remove("chosen");
        world.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(4)})`;
        setTimeout(() => world.classList.remove("back"), 600);

    }

}
