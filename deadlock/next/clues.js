// The leads on the board (papers/clues.js) kept true: who wins, the newest match, the newest patch, and the pictures that go
// with them. Everything has its place from the start, so nothing moves when it comes. While the room's camera walks, the
// whole board is laid on the room's (lay.js), so the leads stay where they are pinned.

import { ago } from "./papers/matches/screen.js";
import { pct } from "./papers/file/parts.js";
import { layOn } from "./lay.js";

const day = (t) => new Date(t * 1000).toLocaleDateString("en", { month: "short", day: "numeric" });


// `nav`: #clues
export function openClues(nav) {

    const $ = (id, s = "") => nav.querySelector(`[data-clue="${id}"] ${s}`), all = (id, s) => nav.querySelectorAll(`[data-clue="${id}"] ${s}`);
    const board = nav.querySelector(".clues-board");
    let told = null, art = null;

    const say = (id, line) => ($(id, "i").textContent = line);
    // the pictures come in when they are whole
    function picture(img, src) {

        if(!src || img.getAttribute("src") === src)
            return;
        img.classList.remove("in");
        img.onload = () => img.classList.add("in");
        img.fetchPriority = "low";
        img.src = src;

    }


    return {
        // the small leads' pictures, once someone looks at the board
        dress() {

            art ||= Object.assign(new Image(), { onload: () => nav.classList.add("art"), fetchPriority: "low", src: window.godot.leads });

        },
        // `S`, `L`: the numbers at hand and who is who
        fill(S, L) {

            const news = S?.news;
            if(!news || !L || news === told)
                return;
            told = news;
            const { heroes, match, first, patch } = news;
            if(heroes) {

                const all_ = heroes.map(([id]) => L.hero(id));
                all("heroes", "img").forEach((img, i) => picture(img, all_[i]?.card));
                say("heroes", `${all_[0].name} wins most, ${pct(heroes[0][1])}`);

            }
            if(match) {

                const faces = match.heroes.flatMap((team) => [...team, 0, 0, 0, 0, 0, 0].slice(0, 6));
                all("matches", "img").forEach((img, i) => picture(img, L.hero(faces[i]).icon?.replace("_sm.webp", "_mm.webp")));
                $("matches", "strong").textContent = match.kills.join(" : ");
                say("matches", `Pro game, ${ago(match.t)}`);

            }
            if(first)
                say("leaderboard", `No. 1: ${first}`);
            if(patch)
                say("patches", `Newest: ${day(patch)}`);

        },
        // where the room has the board now: its four corners, none when it isn't seen
        lay(corners) {

            layOn(board, corners);
            board.classList.toggle("unseen", !corners.length);

        },
        // the camera stands before it again: flat, and sharp
        rest() {

            board.classList.remove("laid", "unseen");
            board.style.transform = "";

        },
    };

}
