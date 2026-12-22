// AneFK: a tide pool at night that plays itself, made in Godot (source in
// godot/, the build in web/). The engine is big, so it only loads when Play
// is pressed, and runs in an iframe: it expects a page of its own.
//
// The game keeps its save in the browser's IndexedDB. The first AneFK's save
// in localStorage is left alone.


export function init(container){

    const card =
        container.querySelector(".anefk");

    const field =
        card.querySelector(".afk-field");

    const cover =
        card.querySelector(".afk-cover");

    const close =
        card.querySelector(".afk-close");

    let frame = null;


    card.querySelector(".afk-play").addEventListener(
        "click",
        () => {

            frame = openGame(field);

            cover.hidden = true;

            close.hidden = false;

        }
    );


    close.addEventListener(
        "click",
        () => {

            frame?.remove();

            frame = null;

            cover.hidden = false;

            close.hidden = true;

        }
    );

}


function openGame(field){

    const frame =
        document.createElement("iframe");

    frame.src = new URL("web/index.html", import.meta.url).href;

    frame.title = "AneFK";

    frame.allow = "fullscreen; autoplay";


    // keys go to the game from the start
    frame.addEventListener(
        "load",
        () => frame.focus()
    );


    field.appendChild(
        frame
    );

    return frame;

}
