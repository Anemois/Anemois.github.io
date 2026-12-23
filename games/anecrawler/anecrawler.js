// AneCrawler: a dungeon crawler about one living flame, made in Godot
// (source in godot/, built into web/ by dev/godot/kit.py). The engine is
// big, so it only loads when Play is pressed, and runs in an iframe that
// Close removes again. The game scales itself to the size of the frame.


export function init(container){

    const card =
        container.querySelector(".anecrawler");

    const field =
        card.querySelector(".ac-field");

    const cover =
        card.querySelector(".ac-cover");

    const close =
        card.querySelector(".ac-close");

    let frame = null;


    card.querySelector(".ac-play").addEventListener(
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

    frame.src =
        new URL("web/index.html", import.meta.url).href;

    frame.title = "AneCrawler";

    // the clipboard is for the link that invites a friend
    frame.allow = "fullscreen; autoplay; clipboard-write";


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
