// The papers among the leads: the map, the evidence tag, the clipping, the wanted poster and the
// memo. The suspect, the mugshots and the crime scene are in leadart.js, with the shared helpers.

import { canvas } from "./textures.js";
import { RED, INK, bust, torn, typed } from "./leadart.js";


// strategy map: a torn corner of a map with three lanes, towers on them and a red plan drawn in pen
export function mapArt() {

    return canvas(340, 270, (g, w, h) => {

        torn(g, w, h, 17, "rb");
        g.save();
        g.clip();
        g.fillStyle = "rgb(214,212,205)";
        g.fillRect(0, 0, w, h);
        g.strokeStyle = "rgba(80,80,80,0.18)";
        g.lineWidth = 1;
        for(let x = 0; x < w; x += 24) {

            g.beginPath();
            g.moveTo(x, 0);
            g.lineTo(x, h);
            g.stroke();

        }
        for(let y = 0; y < h; y += 24) {

            g.beginPath();
            g.moveTo(0, y);
            g.lineTo(w, y);
            g.stroke();

        }
        // three lanes out of the base in the corner
        g.strokeStyle = "rgb(70,70,70)";
        g.lineWidth = 11;
        g.lineCap = "round";
        const lanes = [
            [[30, h - 20], [40, 120], [70, 20]],
            [[30, h - 20], [150, 150], [w - 20, 40]],
            [[30, h - 20], [190, h - 40], [w - 10, h - 70]],
        ];
        for(const [a, b, c] of lanes) {

            g.beginPath();
            g.moveTo(...a);
            g.quadraticCurveTo(...b, ...c);
            g.stroke();

        }
        g.fillStyle = INK;
        g.fillRect(14, h - 40, 34, 34);
        for(const [x, y] of [[40, 150], [52, 84], [120, 162], [205, 104], [140, h - 46], [230, h - 66]])
            g.fillRect(x - 7, y - 7, 14, 14);
        // the plan: an arrow up the middle and a circle round the target
        g.strokeStyle = RED;
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(70, 200);
        g.quadraticCurveTo(140, 175, 196, 112);
        g.stroke();
        g.beginPath();
        g.moveTo(196, 112);
        g.lineTo(178, 116);
        g.moveTo(196, 112);
        g.lineTo(192, 130);
        g.stroke();
        g.beginPath();
        g.ellipse(210, 100, 26, 20, 0.2, 0, Math.PI * 2);
        g.stroke();
        g.restore();

    });

}


// items: a manila evidence tag with its reinforced hole and string
export function tagArt() {

    return canvas(200, 320, (g, w, h) => {

        // the string through the hole, running off the top
        g.strokeStyle = "rgb(200,200,195)";
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(w / 2 - 4, 46);
        g.bezierCurveTo(w / 2 - 30, 20, w / 2 + 10, 10, w / 2 + 6, 0);
        g.stroke();
        // the tag: corners clipped at the top
        g.beginPath();
        g.moveTo(42, 24);
        g.lineTo(w - 42, 24);
        g.lineTo(w - 6, 64);
        g.lineTo(w - 6, h - 6);
        g.lineTo(6, h - 6);
        g.lineTo(6, 64);
        g.closePath();
        g.fillStyle = "rgb(196,190,176)";
        g.fill();
        // the reinforcement ring and the hole through it
        g.fillStyle = "rgb(150,146,136)";
        g.beginPath();
        g.arc(w / 2, 50, 14, 0, Math.PI * 2);
        g.fill();
        g.globalCompositeOperation = "destination-out";
        g.beginPath();
        g.arc(w / 2, 50, 6, 0, Math.PI * 2);
        g.fill();
        g.globalCompositeOperation = "source-over";
        // the header, ruled lines to fill in and a red exhibit number
        g.fillStyle = INK;
        g.fillRect(14, 80, w - 28, 34);
        g.fillStyle = "rgb(200,196,186)";
        g.font = "bold 22px 'Courier New', monospace";
        g.textAlign = "center";
        g.fillText("EVIDENCE", w / 2, 104);
        g.fillStyle = "rgba(40,40,40,0.6)";
        for(let y = 140; y < h - 70; y += 22)
            g.fillRect(18, y, w - 36, 2);
        typed(g, 20, 130, w - 70, 4, 22, 8);
        g.strokeStyle = RED;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(w / 2, h - 40, 22, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = RED;
        g.fillRect(w / 2 - 3, h - 52, 6, 24);

    });

}


// pro builds: a clipping from the paper, headline, halftone photo and columns, ringed in red
export function clippingArt() {

    return canvas(330, 270, (g, w, h) => {

        torn(g, w, h, 23);
        g.save();
        g.clip();
        g.fillStyle = "rgb(206,203,194)";
        g.fillRect(0, 0, w, h);
        // a two-line headline
        g.fillStyle = INK;
        g.fillRect(16, 16, w - 40, 18);
        g.fillRect(16, 40, w * 0.58, 18);
        // the halftone photo: a figure made of dots
        const px = 16, py = 70, pw = 130, ph = 110;
        for(let y = py; y < py + ph; y += 5)
            for(let x = px; x < px + pw; x += 5) {

                const dx = (x - px - pw / 2) / 34, dy = (y - py - 38) / 40;
                const body = y > py + 66 && Math.abs(x - px - pw / 2) < (y - py - 40) * 0.9;
                const dark = dx * dx + dy * dy < 1 || body ? 2.4 : 1;
                g.beginPath();
                g.arc(x, y, dark, 0, Math.PI * 2);
                g.fill();

            }
        // three columns of type
        for(let c = 0; c < 3; c++) {

            const x = c === 0 ? 16 : 158 + (c - 1) * 82;
            const y = c === 0 ? 192 : 70;
            const n = c === 0 ? 5 : 15;
            typed(g, x, y, c === 0 ? 130 : 72, n, 11, 30 + c, "rgba(30,30,30,0.75)");

        }
        g.restore();
        // ringed in red marker, as if someone found the build that mattered
        g.strokeStyle = RED;
        g.lineWidth = 4;
        g.beginPath();
        g.ellipse(240, 140, 66, 56, -0.1, 0, Math.PI * 2);
        g.stroke();

    });

}


// leaderboard: a wanted poster, aged at the edges
export function wantedArt() {

    return canvas(240, 320, (g, w, h) => {

        g.fillStyle = "rgb(214,206,188)";
        g.fillRect(0, 0, w, h);
        const vig = g.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, 210);
        vig.addColorStop(0, "rgba(0,0,0,0)");
        vig.addColorStop(1, "rgba(60,50,30,0.45)");
        g.fillStyle = vig;
        g.fillRect(0, 0, w, h);
        g.fillStyle = INK;
        g.textAlign = "center";
        g.font = "bold 48px Georgia, 'Times New Roman', serif";
        g.fillText("WANTED", w / 2, 58);
        g.fillRect(24, 68, w - 48, 3);
        // the portrait
        g.fillStyle = "rgb(120,116,108)";
        g.fillRect(44, 82, w - 88, 130);
        g.save();
        g.beginPath();
        g.rect(44, 82, w - 88, 130);
        g.clip();
        bust(g, w / 2, 130, 1.6, 2);
        g.restore();
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.strokeRect(44, 82, w - 88, 130);
        typed(g, 40, 228, w - 80, 3, 13, 12, "rgba(30,30,30,0.8)", 4);
        g.font = "bold 22px Georgia, serif";
        g.fillStyle = INK;
        g.fillText("REWARD", w / 2, 290);
        // nail holes in the corners
        g.fillStyle = "rgba(20,20,20,0.7)";
        for(const [x, y] of [[12, 12], [w - 12, 12], [12, h - 12], [w - 12, h - 12]]) {

            g.beginPath();
            g.arc(x, y, 3, 0, Math.PI * 2);
            g.fill();

        }

    });

}


// patch notes: a typed memo with a paper clip and a red stamp
export function memoArt() {

    return canvas(256, 300, (g, w, h) => {

        g.fillStyle = "rgb(232,231,226)";
        g.fillRect(0, 0, w, h);
        g.fillStyle = INK;
        g.font = "bold 28px 'Courier New', monospace";
        g.textAlign = "left";
        g.fillText("MEMO", 22, 46);
        g.fillRect(22, 56, w - 44, 3);
        // to / from / re lines, then the body
        typed(g, 22, 72, 120, 3, 13, 40, "rgba(30,30,30,0.8)");
        for(let i = 0; i < 9; i++) {

            g.fillStyle = "rgba(30,30,30,0.8)";
            g.fillRect(22, 126 + i * 15, 6, 4);

        }
        typed(g, 36, 126, w - 70, 9, 15, 41);
        // a stamp, a little crooked
        g.save();
        g.translate(w - 70, h - 46);
        g.rotate(-0.18);
        g.strokeStyle = RED;
        g.lineWidth = 4;
        g.strokeRect(-46, -18, 92, 36);
        g.fillStyle = RED;
        g.fillRect(-34, -6, 68, 5);
        g.fillRect(-26, 4, 52, 4);
        g.restore();
        // the paper clip over the top edge
        g.strokeStyle = "rgb(120,120,120)";
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(w - 46, 40);
        g.lineTo(w - 46, 6);
        g.arc(w - 37, 6, 9, Math.PI, 0);
        g.lineTo(w - 28, 48);
        g.arc(w - 35, 48, 7, 0, Math.PI);
        g.lineTo(w - 42, 14);
        g.stroke();

    });

}
