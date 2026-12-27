// Lines an HTML element up with a flat thing in the room: given the four screen corners of that
// thing (top left, top right, bottom right, bottom left), the element is sized to it and bent onto
// it with one CSS transform, so its text stays real, sharp and clickable.


// the projective map from the unit square onto four points: (u, v) -> point
function squareToQuad([p0, p1, p2, p3]) {

    const dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, dx3 = p0.x - p1.x + p2.x - p3.x;
    const dy1 = p1.y - p2.y, dy2 = p3.y - p2.y, dy3 = p0.y - p1.y + p2.y - p3.y;
    const det = dx1 * dy2 - dx2 * dy1;
    const g = Math.abs(det) < 1e-9 ? 0 : (dx3 * dy2 - dx2 * dy3) / det;
    const h = Math.abs(det) < 1e-9 ? 0 : (dx1 * dy3 - dx3 * dy1) / det;
    return {
        a: p1.x - p0.x + g * p1.x, b: p3.x - p0.x + h * p3.x, c: p0.x,
        d: p1.y - p0.y + g * p1.y, e: p3.y - p0.y + h * p3.y, f: p0.y, g, h,
    };

}


const span = (p, q) => Math.hypot(q.x - p.x, q.y - p.y);


// Sizes `el` to the corners' own size on the screen (the wider of each pair of edges, at least
// `min` pixels across) and maps it onto them. Returns false and hides `el` when the corners lie
// behind the camera.
export function lineUp(el, corners, {min = 0} = {}) {

    if(corners.some((p) => p.behind || !Number.isFinite(p.x) || !Number.isFinite(p.y))) {

        el.style.visibility = "hidden";
        return false;

    }
    const [p0, p1, p2, p3] = corners;
    const w = Math.max(min, Math.round(Math.max(span(p0, p1), span(p3, p2))));
    const h = Math.max(1, Math.round(Math.max(span(p0, p3), span(p1, p2))));
    if(el.offsetWidth !== w || el.offsetHeight !== h) {

        el.style.width = `${w}px`;
        el.style.height = `${h}px`;

    }
    const m = squareToQuad(corners);
    const n = (v) => +v.toFixed(6);
    el.style.transformOrigin = "0 0";
    el.style.transform = `matrix3d(${[m.a / w, m.d / w, 0, m.g / w, m.b / h, m.e / h, 0, m.h / h, 0, 0, 1, 0, m.c, m.f, 0, 1].map(n).join(",")})`;
    el.style.visibility = "";
    return true;

}
