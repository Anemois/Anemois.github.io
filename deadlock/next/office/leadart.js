// The pictures on the eight leads, drawn in code in greys, with stamp red for marks. Each one has
// to say at a glance what the lead opens; the HTML label under it says it in words.

import { canvas, rng } from "./textures.js";

export const RED = "rgb(170,28,28)";
export const INK = "rgb(22,22,22)";


// a figure's head and shoulders in black; `kind` changes the hair or hat so a row looks varied
export function bust(g, x, y, s, kind = 0) {

    g.fillStyle = INK;
    g.beginPath();
    g.ellipse(x, y, 15 * s, 18 * s, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(x - 44 * s, y + 70 * s);
    g.quadraticCurveTo(x - 40 * s, y + 24 * s, x, y + 22 * s);
    g.quadraticCurveTo(x + 40 * s, y + 24 * s, x + 44 * s, y + 70 * s);
    g.fill();
    if(kind === 1) {

        // a fedora
        g.fillRect(x - 28 * s, y - 15 * s, 56 * s, 5 * s);
        g.fillRect(x - 15 * s, y - 30 * s, 30 * s, 16 * s);

    }
    else if(kind === 2) {

        // spiky hair
        for(let i = -2; i <= 2; i++) {

            g.beginPath();
            g.moveTo(x + i * 6 * s - 5 * s, y - 12 * s);
            g.lineTo(x + i * 7 * s, y - 28 * s);
            g.lineTo(x + i * 6 * s + 5 * s, y - 12 * s);
            g.fill();

        }

    }
    else if(kind === 3) {

        // two horns
        for(const d of [-1, 1]) {

            g.beginPath();
            g.moveTo(x + d * 8 * s, y - 13 * s);
            g.quadraticCurveTo(x + d * 22 * s, y - 22 * s, x + d * 20 * s, y - 36 * s);
            g.lineTo(x + d * 13 * s, y - 14 * s);
            g.fill();

        }

    }

}


// a jagged edge as a closed path inside the canvas, for torn paper
export function torn(g, w, h, seed, edges = "trbl") {

    const r = rng(seed);
    const j = () => 2 + r() * 6;
    g.beginPath();
    g.moveTo(edges.includes("l") ? j() : 0, edges.includes("t") ? j() : 0);
    for(let x = 0; x <= w; x += 9)
        g.lineTo(x, edges.includes("t") ? j() : 0);
    for(let y = 0; y <= h; y += 9)
        g.lineTo(edges.includes("r") ? w - j() : w, y);
    for(let x = w; x >= 0; x -= 9)
        g.lineTo(x, edges.includes("b") ? h - j() : h);
    for(let y = h; y >= 0; y -= 9)
        g.lineTo(edges.includes("l") ? j() : 0, y);
    g.closePath();

}


// lines of type, as grey bars
export function typed(g, x, y, w, n, step = 12, seed = 1, colour = "rgba(40,40,40,0.7)", height = 3) {

    const r = rng(seed);
    g.fillStyle = colour;
    for(let i = 0; i < n; i++)
        g.fillRect(x, y + i * step, w * (0.55 + r() * 0.45), height);

}


// players: a photo of a figure blacked out, with a question mark where the face would be
export function suspectArt() {

    return canvas(256, 310, (g, w, h) => {

        g.fillStyle = "rgb(230,229,225)";
        g.fillRect(0, 0, w, h);
        const grad = g.createLinearGradient(0, 14, 0, h - 46);
        grad.addColorStop(0, "rgb(165,165,165)");
        grad.addColorStop(1, "rgb(95,95,95)");
        g.fillStyle = grad;
        g.fillRect(14, 14, w - 28, h - 60);
        g.save();
        g.beginPath();
        g.rect(14, 14, w - 28, h - 60);
        g.clip();
        bust(g, w / 2, 112, 2.3, 1);
        g.restore();
        g.fillStyle = "rgb(225,225,225)";
        g.font = "bold 64px Georgia, serif";
        g.textAlign = "center";
        g.fillText("?", w / 2, 136);
        // a red tick of marker under the photo: this is who we're after
        g.strokeStyle = RED;
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(w / 2 - 60, h - 24);
        g.quadraticCurveTo(w / 2, h - 16, w / 2 + 60, h - 26);
        g.stroke();

    });

}


// heroes: four mugshots side by side in front of height lines
export function mugshotsArt() {

    return canvas(512, 270, (g, w, h) => {

        g.fillStyle = "rgb(222,221,217)";
        g.fillRect(0, 0, w, h);
        const pw = (w - 50) / 4;
        for(let i = 0; i < 4; i++) {

            const x = 10 + i * (pw + 10);
            g.fillStyle = "rgb(150,150,150)";
            g.fillRect(x, 10, pw, h - 58);
            // the height chart behind each one
            g.fillStyle = "rgba(40,40,40,0.55)";
            for(let y = 22; y < h - 50; y += 14)
                g.fillRect(x, y, y % 42 === 22 ? pw : pw * 0.25, 2);
            g.save();
            g.beginPath();
            g.rect(x, 10, pw, h - 58);
            g.clip();
            bust(g, x + pw / 2, 86 + (i % 2) * 8, 1.55, [1, 0, 3, 2][i]);
            g.restore();
            // the placard each one holds
            g.fillStyle = INK;
            g.fillRect(x + pw * 0.12, h - 44, pw * 0.76, 30);
            typed(g, x + pw * 0.2, h - 36, pw * 0.6, 2, 10, i + 3, "rgba(220,220,220,0.85)");

        }

    });

}


// matches: a crime-scene photo, a chalk outline on the floor and two evidence markers
export function crimeSceneArt() {

    return canvas(340, 270, (g, w, h) => {

        g.fillStyle = "rgb(232,231,227)";
        g.fillRect(0, 0, w, h);
        const x0 = 14, y0 = 14, iw = w - 28, ih = h - 40;
        g.fillStyle = "rgb(58,58,58)";
        g.fillRect(x0, y0, iw, ih);
        g.fillStyle = "rgba(0,0,0,0.35)";
        for(let y = y0 + 20; y < y0 + ih; y += 26)
            g.fillRect(x0, y, iw, 2);
        // a chalk outline: thick white limbs, then the same limbs in floor grey on top
        const limbs = [
            [[150, 120], [175, 175]],
            [[175, 175], [150, 225]], [[175, 175], [215, 222]],
            [[155, 132], [105, 110]], [[105, 110], [80, 70]],
            [[160, 128], [210, 100]], [[210, 100], [250, 120]],
        ];
        const stroke = (colour, width, r) => {

            g.strokeStyle = colour;
            g.fillStyle = colour;
            g.lineWidth = width;
            g.lineCap = "round";
            for(const [a, b] of limbs) {

                g.beginPath();
                g.moveTo(a[0], a[1]);
                g.lineTo(b[0], b[1]);
                g.stroke();

            }
            g.beginPath();
            g.arc(138, 96, r, 0, Math.PI * 2);
            g.fill();

        };
        stroke("rgb(235,235,235)", 24, 19);
        stroke("rgb(58,58,58)", 17, 15.5);
        // numbered tents beside the outline
        for(const [x, y] of [[250, 200], [95, 190]]) {

            g.fillStyle = "rgb(228,228,228)";
            g.beginPath();
            g.moveTo(x - 13, y + 12);
            g.lineTo(x, y - 12);
            g.lineTo(x + 13, y + 12);
            g.fill();
            g.fillStyle = INK;
            g.fillRect(x - 3, y - 1, 6, 8);

        }
        // a dark stain, and the case number circled in red under the photo
        g.fillStyle = "rgba(10,10,10,0.6)";
        g.beginPath();
        g.ellipse(190, 150, 22, 12, 0.4, 0, Math.PI * 2);
        g.fill();
        typed(g, x0, h - 19, 120, 1, 0, 4, "rgba(40,40,40,0.7)", 4);
        g.strokeStyle = RED;
        g.lineWidth = 3;
        g.beginPath();
        g.ellipse(w - 60, h - 14, 34, 9, -0.05, 0, Math.PI * 2);
        g.stroke();

    });

}
