// Lays a piece of the page on something flat in the Godot room, whose four corners on the screen the room tells
// (`papers` and `case`, bridge.js). The piece keeps its own size and is bent onto the corners as a whole, so all in it grows
// and shrinks with the room, at any window size.

// `corners`: x and y of the top left, top right, bottom right and bottom left as shares of the window; none hides it
export function layOn(el, corners) {

    const seen = corners?.length === 8 && el.offsetWidth > 0;
    el.classList.toggle("laid", seen);
    if(!seen)
        return;
    // from where its own style puts it
    const own = [el.offsetLeft, el.offsetTop];
    const [x0, y0, x1, y1, x2, y2, x3, y3] = corners.map((v, i) => v * (i % 2 ? innerHeight : innerWidth) - own[i % 2]);
    // the map from a unit square onto four points
    const ax = x1 - x2, bx = x3 - x2, sx = x0 - x1 + x2 - x3, ay = y1 - y2, by = y3 - y2, sy = y0 - y1 + y2 - y3;
    const all = ax * by - bx * ay;
    if(Math.abs(all) < 1e-6)
        return el.classList.remove("laid");
    const g = (sx * by - bx * sy) / all, h = (ax * sy - sx * ay) / all, w = el.offsetWidth, t = el.offsetHeight;
    const m = [(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + h * x3) / t, (y3 - y0 + h * y3) / t, 0, h / t, 0, 0, 1, 0, x0, y0, 0, 1];
    el.style.transform = `matrix3d(${m.map((v) => +v.toFixed(7))})`;

}


// `f`, with the next picture, once no walk is under way: the room may say where a page lies a picture before it says that the walk is over
export const afterWalk = (f) => requestAnimationFrame(() => (document.body.hasAttribute("data-walk") ? afterWalk(f) : f()));
