// The full list of heroes on the line-up's clipboard: written when it is asked for, and lined up
// with the paper as the clipboard is held up. heroline.js says when.

import { listPaper } from "./papers/heroes/list.js";
import { lineUp } from "./office/paper.js";


export function createList({ office, sheet }) {

    let focusNext = false;

    return {
        write(line, address) {

            const left = sheet.querySelector(".list-scroll")?.scrollLeft || 0;
            sheet.innerHTML = line ? listPaper(line, address) : `<p class="nothing">No hero numbers came in. Reload the page to ask again.</p>`;
            const scroll = sheet.querySelector(".list-scroll");
            if(scroll)
                scroll.scrollLeft = left;

        },
        // the heading takes the keyboard once the paper is up
        focus() {

            focusNext = true;
            office.render();

        },
        // `up`: how far the clipboard is held up (0 to 1); `paper`: its paper's corners on the screen
        follow(up, paper) {

            sheet.hidden = up <= 0.55;
            if(sheet.hidden)
                return;
            let spots = paper;
            // on a phone the paper is held up to fill the view, below the way back
            if(innerWidth < 640) {

                const t = (up - 0.55) / 0.45, top = 60, side = 6, bottom = innerHeight - 8;
                const want = [{ x: side, y: top }, { x: innerWidth - side, y: top }, { x: innerWidth - side, y: bottom }, { x: side, y: bottom }];
                spots = paper.map((p, i) => ({ x: p.x + (want[i].x - p.x) * t, y: p.y + (want[i].y - p.y) * t }));

            }
            lineUp(sheet, spots);
            sheet.style.opacity = Math.min(1, (up - 0.55) / 0.3).toFixed(2);
            if(focusNext && up >= 1) {

                focusNext = false;
                sheet.querySelector("h2")?.focus({ preventScroll: true });

            }

        },
    };

}
