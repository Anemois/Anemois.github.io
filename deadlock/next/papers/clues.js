// The board as real links: eight leads, pinned to it by css/board.css. pack.mjs writes them, and where the board lies, into
// index.html, so the menu is there before any script is, over the board's still picture or over the room. The browser itself
// works out the place, from boardplan.js: the board is looked at straight on, so a metre on it is the same number of pixels
// everywhere (--m). What is true this hour (who wins, the newest match) is filled in by next/clues.js.

const n = (x) => String(+x.toFixed(4));
// in order of importance, which is also the keyboard's: the search, then heroes and matches, then the rest. `label`: what it
// opens; `line`: what one finds there
export const CLUES = [
    { id: "players", label: "Find a player", line: "Name or Steam id" },
    { id: "heroes", label: "Heroes", line: "Who wins, at every rank" },
    { id: "matches", label: "Matches", line: "Every fight of a game" },
    { id: "items", label: "Items", line: "Which ones win" },
    { id: "pro", label: "Pro builds", line: "What pros play" },
    { id: "board", label: "Strategy map", line: "Draw your plan" },
    { id: "leaderboard", label: "Leaderboard", line: "The top players" },
    { id: "patches", label: "Patch notes", line: "What changed" },
];
// the blacked-out person: the outline of one of the game's heroes, made by dev/deadlock/boardart.py
const SUSPECT = "M106 51Q102 52 89 64.5Q76 77 74 82Q72 87 70.5 100Q69 113 67.5 114.5Q66 116 62.5 117.5Q59 119 51 124Q43 129 38.5 133.5Q34 138 31 144Q28 150 27.5 156Q27 162 28 166Q29 170 31 174Q33 178 35.5 181.5Q38 185 42.5 189Q47 193 52.5 196Q58 199 65.5 200.5Q73 202 76.5 202Q80 202 81 203Q82 204 82 205.5Q82 207 81 208Q80 209 74 211.5Q68 214 65.5 216Q63 218 65.5 217.5Q68 217 75 213.5Q82 210 83 210Q84 210 86.5 214Q89 218 93.5 230Q98 242 101 245Q104 248 107 249Q110 250 110.5 251Q111 252 110 253Q109 254 98.5 253.5Q88 253 86 254Q84 255 82 257.5Q80 260 75.5 275Q71 290 68 293Q65 296 56.5 300Q48 304 48.5 305Q49 306 54 305.5Q59 305 59.5 304.5Q60 304 61 305Q62 306 41.5 318Q21 330 12 337.5Q3 345 4 346.5Q5 348 6.5 348.5Q8 349 8 350.5Q8 352 5.5 355.5Q3 359 1.5 360L0 361L0 370L0 379L139.5 379L279 379L279 317L279 255L275.5 256Q272 257 270 256.5Q268 256 263 256.5Q258 257 254 259Q250 261 246 260Q242 259 231 245.5Q220 232 214.5 227.5Q209 223 208 217Q207 211 208.5 209.5Q210 208 210.5 206Q211 204 214 202Q217 200 217.5 198.5Q218 197 220.5 194.5Q223 192 227.5 190Q232 188 235.5 184.5Q239 181 240 179Q241 177 241 174Q241 171 240.5 170.5Q240 170 240 163Q240 156 240.5 154.5Q241 153 251.5 142.5Q262 132 264 129Q266 126 266.5 122Q267 118 266 115.5Q265 113 265 108.5Q265 104 262 97Q259 90 256.5 87.5Q254 85 250 82.5Q246 80 242 75Q238 70 236 70.5Q234 71 234.5 73.5Q235 76 234.5 77Q234 78 229.5 77Q225 76 221.5 76Q218 76 217.5 75.5Q217 75 212 75Q207 75 206.5 75.5Q206 76 199.5 76.5Q193 77 187.5 72.5Q182 68 178 66Q174 64 161 60Q148 56 145 54.5Q142 53 134.5 51.5Q127 50 118.5 50Q110 50 106 51z";
const ART = {
    players: `<svg viewBox="1 0 277 378" aria-hidden="true"><path d="${SUSPECT}"/></svg>`,
    heroes: `<span class="clue-art"><img alt=""><img alt=""><img alt=""></span>`,
    matches: `<span class="clue-art"><span>${"<img alt=\"\">".repeat(6)}</span><strong></strong><span>${"<img alt=\"\">".repeat(6)}</span></span>`,
};


// where one shape of the board lies in the window; what is nearer the eye than the wall is seen that much larger
function shape({ view, still, board: [x, y, w, h], off }) {

    const [mx, my] = view.middle, near = view.stay / (view.stay - off - 0.052);
    return `:root{--across:${n(view.hold[0])};--up:${n(view.hold[1])};--still-across:${n(still[0])};--still-up:${n(still[1])};` +
        `--x:${n((x - w / 2 - mx) * near)};--y:${n((my - y - h / 2) * near)};--w:${n(w * near)};--h:${n(h * near)}}`;

}


// `pictures`: the addresses of the two stills, and of the small leads' pictures (`leads`)
export const cluesStyle = (BOARD, pictures) => shape(BOARD.wide) + `.still{background-image:url("${pictures.wide}")}` +
    `@media (aspect-ratio < 1/1){${shape(BOARD.tall)}.still{background-image:url("${pictures.tall}")}}` +
    // (once clues.js has it: it comes after all that can be read)
    `.art :is(${CLUES.filter((c) => !ART[c.id]).map((c) => `[data-clue="${c.id}"]`)}) .clue-art{background-image:url("${pictures.leads}")}`;


export const cluesLinks = (LEADS) => `<div class="clues-board">` + CLUES.map(({ id, label, line }) =>
    `<a class="clue" data-clue="${id}" href="${LEADS.find((l) => l.id === id).href}">${ART[id] || `<span class="clue-art"></span>`}<b>${label}</b><i>${line}</i></a>`).join("") + `</div>`;
