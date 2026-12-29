// Pieces of the new look that only the player's other sheets are written with (the rest: papers/case.js). Data in, HTML out.

import { esc } from "../folders.js";
import { over, share } from "../case.js";

// an answer in words
export const words = (text, note) => `<div class="case-lead words"><b class="case-big">${esc(text)}</b><p><span>${esc(note)}</span></p></div>`;

// The same thing in wins and in losses, on one scale from 0 to 100: a dark end for wins, a pale one for losses. `rows`: [{name, sub,
// win, loss (places on the scale), says: [in wins, in losses]}]
export const pairs = (rows, mark) => `<div class="case-scale case-pairs">${over(mark)}<p class="case-ends"><b>Won</b><span>Lost</span></p><ol>${rows.map((r) => {

    const w = share(r.win), l = share(r.loss);
    return `<li><div class="row"><span class="who"><span><b>${esc(r.name)}</b><small>${esc(r.sub)}</small></span></span><i class="track" style="--a:${Math.min(w, l).toFixed(1)}%;--v:${Math.abs(w - l).toFixed(1)}%">` +
        `<u style="left:${l.toFixed(1)}%"></u><u class="w" style="left:${w.toFixed(1)}%"></u></i><strong>${r.says[0]}</strong><strong class="l">${r.says[1]}</strong></div></li>`;

}).join("")}</ol></div>`;

// the rest of a long list or a longer story, folded under `label`
export const more = (key, label, html) => `<details class="case-more" data-build="${esc(key)}"><summary>${esc(label)}</summary>${html}</details>`;
