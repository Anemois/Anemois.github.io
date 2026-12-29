// The board as real links: one over each lead's paper, its name typed on a slip of card under it. pack.mjs writes both
// parts into godot.html, so the menu is there before any script is, over the board's still picture or over the room.
// Where each lies is worked out by the browser itself, from boardplan.js: the board is looked at straight on, so a
// metre on the wall is the same number of pixels everywhere (--m, css/board.css).

const n = (x) => String(+x.toFixed(4));


// the numbers of one shape as CSS; what is nearer the eye than the wall is seen that much larger
function shape({ view, still, board, off, leads }) {

    const [mx, my] = view.middle, near = view.stay / (view.stay - off - 0.035);
    const all = `:root{--across:${n(view.hold[0])};--up:${n(view.hold[1])};--still-across:${n(still[0])};--still-up:${n(still[1])}}`;
    return all + Object.entries(leads).map(([id, [x, top, w, h, tilt]]) =>
        `[data-clue="${id}"]{--x:${n((board[0] + x - mx) * near)};--y:${n((my - board[1] - top) * near)};--w:${n(w * near)};--h:${n(h * near)};--turn:${n(-tilt)}rad}`).join("");

}


// `pictures`: the addresses of the two stills
export const cluesStyle = (BOARD, pictures) => shape(BOARD.wide) + `.still{background-image:url("${pictures.wide}")}` +
    `@media (aspect-ratio < 1/1){${shape(BOARD.tall)}.still{background-image:url("${pictures.tall}")}}`;


export const cluesLinks = (LEADS) => LEADS.map(({ id, label, hint, href }) =>
    `<a class="clue" data-clue="${id}" href="${href}"><span class="clue-slip"><b>${label}</b> <i>${hint}</i></span></a>`).join("");
