// Grey textures drawn in code: wood, cork, plaster, paper, and the window blind's light mask.
// Every texture is a canvas, so nothing is downloaded.

import * as THREE from "../../../lib/three.js";


// a seeded random, so the room looks the same on every load
function rng(seed) {

    let s = seed >>> 0;
    return () => {

        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;

    };

}


function canvas(w, h, draw) {

    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;

}


function repeat(tex, x, y) {

    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(x, y);
    return tex;

}


// floor boards: long planks with grain and dark seams
export function floorTexture() {

    const r = rng(7);
    return repeat(canvas(512, 512, (g, w, h) => {

        const rows = 8;
        for(let i = 0; i < rows; i++) {

            const y = i * h / rows;
            let x = -r() * 300;
            while(x < w) {

                const len = 180 + r() * 220;
                const v = 52 + r() * 26;
                g.fillStyle = `rgb(${v},${v},${v})`;
                g.fillRect(x, y, len, h / rows);
                // grain lines along the plank
                for(let k = 0; k < 14; k++) {

                    const gv = v + (r() - 0.5) * 22;
                    g.strokeStyle = `rgba(${gv},${gv},${gv},0.6)`;
                    g.lineWidth = 0.6 + r();
                    const gy = y + r() * h / rows;
                    g.beginPath();
                    g.moveTo(x, gy);
                    g.bezierCurveTo(x + len * 0.3, gy + (r() - 0.5) * 6, x + len * 0.6, gy + (r() - 0.5) * 6, x + len, gy);
                    g.stroke();

                }
                g.fillStyle = "rgb(18,18,18)";
                g.fillRect(x, y, 2, h / rows);
                x += len;

            }
            g.fillStyle = "rgb(16,16,16)";
            g.fillRect(0, y, w, 2);

        }

    }), 3, 3);

}


// wood for the desk, cabinet trim and frames: tight grain on a mid grey
export function woodTexture(base = 70, seed = 3) {

    const r = rng(seed);
    return canvas(256, 256, (g, w, h) => {

        g.fillStyle = `rgb(${base},${base},${base})`;
        g.fillRect(0, 0, w, h);
        for(let k = 0; k < 70; k++) {

            const v = base + (r() - 0.5) * 30;
            g.strokeStyle = `rgba(${v},${v},${v},0.7)`;
            g.lineWidth = 0.5 + r() * 1.5;
            const y = r() * h;
            g.beginPath();
            g.moveTo(0, y);
            g.bezierCurveTo(w * 0.33, y + (r() - 0.5) * 14, w * 0.66, y + (r() - 0.5) * 14, w, y);
            g.stroke();

        }

    });

}


// cork for the board: speckles of light and dark
export function corkTexture() {

    const r = rng(11);
    return canvas(512, 512, (g, w, h) => {

        g.fillStyle = "rgb(120,120,120)";
        g.fillRect(0, 0, w, h);
        for(let i = 0; i < 9000; i++) {

            const v = 80 + r() * 90;
            g.fillStyle = `rgba(${v},${v},${v},0.8)`;
            g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);

        }

    });

}


// plaster for the walls: faint blotches and stains
export function plasterTexture() {

    const r = rng(5);
    return repeat(canvas(512, 512, (g, w, h) => {

        g.fillStyle = "rgb(150,150,150)";
        g.fillRect(0, 0, w, h);
        for(let i = 0; i < 260; i++) {

            const v = 130 + r() * 40;
            g.fillStyle = `rgba(${v},${v},${v},0.08)`;
            g.beginPath();
            g.arc(r() * w, r() * h, 10 + r() * 60, 0, Math.PI * 2);
            g.fill();

        }

    }), 2, 1);

}


// a sheet of paper with typed lines (shapes only, nothing readable)
export function paperTexture(seed = 1, {lines = 14, photo = false, title = true} = {}) {

    const r = rng(seed);
    return canvas(256, 330, (g, w, h) => {

        g.fillStyle = "rgb(214,212,206)";
        g.fillRect(0, 0, w, h);
        let y = 30;
        if(photo) {

            g.fillStyle = "rgb(60,60,60)";
            g.fillRect(24, 24, 96, 120);
            y = 160;

        }
        if(title) {

            g.fillStyle = "rgb(40,40,40)";
            g.fillRect(photo ? 136 : 24, 30, 70 + r() * 50, 9);

        }
        for(let i = 0; i < lines && y < h - 24; i++, y += 15) {

            g.fillStyle = "rgba(50,50,50,0.75)";
            g.fillRect(24, y, (w - 48) * (0.55 + r() * 0.45), 4);

        }

    });

}


// a photograph: a figure in silhouette against a grey wall, with a white border
export function silhouetteTexture() {

    return canvas(256, 320, (g, w, h) => {

        g.fillStyle = "rgb(225,224,220)";
        g.fillRect(0, 0, w, h);
        const grad = g.createLinearGradient(0, 16, 0, h - 50);
        grad.addColorStop(0, "rgb(150,150,150)");
        grad.addColorStop(1, "rgb(90,90,90)");
        g.fillStyle = grad;
        g.fillRect(16, 16, w - 32, h - 66);
        // head, hat and shoulders
        g.fillStyle = "rgb(10,10,10)";
        g.beginPath();
        g.ellipse(w / 2, 120, 34, 40, 0, 0, Math.PI * 2);
        g.fill();
        g.fillRect(w / 2 - 62, 82, 124, 10);
        g.beginPath();
        g.moveTo(w / 2 - 36, 84);
        g.lineTo(w / 2 - 30, 52);
        g.lineTo(w / 2 + 30, 52);
        g.lineTo(w / 2 + 36, 84);
        g.fill();
        g.beginPath();
        g.moveTo(w / 2 - 96, h - 50);
        g.quadraticCurveTo(w / 2 - 90, 170, w / 2, 165);
        g.quadraticCurveTo(w / 2 + 90, 170, w / 2 + 96, h - 50);
        g.fill();

    });

}


// a corner of a street map: blocks and a river
export function mapTexture() {

    const r = rng(21);
    return canvas(300, 240, (g, w, h) => {

        g.fillStyle = "rgb(200,198,192)";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "rgb(150,150,148)";
        for(let x = 10; x < w; x += 34)
            for(let y = 10; y < h; y += 30)
                if(r() > 0.15)
                    g.fillRect(x, y, 26 + r() * 4, 22);
        g.strokeStyle = "rgb(90,90,90)";
        g.lineWidth = 12;
        g.beginPath();
        g.moveTo(0, h * 0.7);
        g.bezierCurveTo(w * 0.3, h * 0.5, w * 0.6, h * 0.95, w, h * 0.6);
        g.stroke();

    });

}


// the mask a window blind casts: bright slats with dark gaps, soft at the edges.
// Used as the window light's projected map.
export function blindsMask() {

    return canvas(256, 256, (g, w, h) => {

        g.fillStyle = "black";
        g.fillRect(0, 0, w, h);
        const m = 22;
        g.fillStyle = "white";
        g.filter = "blur(1px)";
        const slats = 17;
        for(let i = 0; i < slats; i++) {

            const y = m + i * (h - 2 * m) / slats;
            g.fillRect(m, y, w - 2 * m, (h - 2 * m) / slats * 0.5);

        }
        // the window bars: one upright through the middle
        g.fillStyle = "black";
        g.fillRect(w / 2 - 4, 0, 8, h);

    });

}
