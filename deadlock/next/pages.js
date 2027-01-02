// An open file is two pages with its tabs on top. A kind of file types one text; here its tabs go to the top of the folder and its left page
// (.case.left: who it is about, and the answer) to the inside of the cover. Where the window has space for one page alone (the same widths
// as in css/desk.css), that part stays on the sheet, over the rest.

const ALONE = "(max-width: 899px), (aspect-ratio < 1/1)";
// where the keyboard is on the pages, found again after they are typed anew
const markOf = (el) => (el.dataset.turn ? `[data-turn="${el.dataset.turn}"]` : el.dataset.copy ? `[data-copy="${el.dataset.copy}"]` : el.matches("select") ? `select[aria-label="${el.getAttribute("aria-label")}"]` : el.matches("h2") ? "h2" : null);


// `file`: the box of `tabs`, `cover` and `sheet`
export function openPages({ file, tabs, cover, sheet }) {

    const alone = matchMedia(ALONE), folds = () => [...file.querySelectorAll("details[data-build]")];

    function spread(left = file.querySelector(".case.left")) {

        cover.replaceChildren(...(left && !alone.matches ? [left] : []));
        if(left && alone.matches)
            sheet.prepend(left);

    }


    // the tabs are one row that slides where it is narrow: the open one is in view
    function slide() {

        const nav = tabs.firstElementChild, on = nav?.querySelector("[aria-current]");
        if(on && nav.scrollWidth > nav.clientWidth)
            nav.scrollLeft = on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2;

    }


    alone.addEventListener("change", () => (spread(), slide()));

    return {
        // on pages that are being read, what was unfolded stays so and the keyboard stays where it is
        type(html, name) {

            const on = file.contains(document.activeElement) ? markOf(document.activeElement) : null, were = new Map(folds().map((d) => [d.dataset.build, d.open]));
            sheet.innerHTML = html;
            sheet.dataset.sheet = name;
            const nav = sheet.querySelector(".index-tabs");
            // (the same tabs stay as they are, under a finger too)
            if(nav?.outerHTML === tabs.firstElementChild?.outerHTML)
                nav?.remove();
            else
                tabs.replaceChildren(...(nav ? [nav] : []));
            spread(sheet.querySelector(".case.left"));
            slide();
            for(const d of folds())
                d.open = were.get(d.dataset.build) ?? d.open;
            if(on && !file.contains(document.activeElement))
                file.querySelector(on)?.focus({ preventScroll: true });

        },
        clear() {

            for(const page of [tabs, cover, sheet])
                page.replaceChildren();

        },
        // where a sheet begins: under who it is about, where both are on one page
        get from() {

            return alone.matches ? file.querySelector(".filters, .page")?.offsetTop || 0 : 0;

        },
    };

}
