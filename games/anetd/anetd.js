// AneTD: a tower defence game made in Godot (source in games/anetd/godot, built
// into games/anetd/web by dev/godot/kit.py). The engine is big, so it only loads
// when Play is pressed, in an iframe of its own; Close frees it again.


export function init(container){

    const card =
        container.querySelector(".anetd");

    const field =
        card.querySelector(".td-field");

    const cover =
        card.querySelector(".td-cover");

    const close =
        card.querySelector(".td-close");

    let frame = null;


    card.querySelector(".td-play").addEventListener(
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

    frame.src = new URL("./web/index.html", import.meta.url).href;

    frame.title = "AneTD";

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
