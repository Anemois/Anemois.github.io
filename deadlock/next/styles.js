// The style of what the Godot room's objects show themselves (css/room.css), a file of its own that the board doesn't wait for: it comes with
// the room, or before it where someone goes to an object that is a page by itself (reels.js). Once a page.

let coming = null;

export const objectStyles = () => (coming ||= new Promise((come, fail) => document.head.append(Object.assign(document.createElement("link"),
    { rel: "stylesheet", href: window.roomStyle, onload: come, onerror: () => fail(new Error("the style of the room's objects didn't come")) }))).catch((e) => {

    coming = null;
    throw e;

}));
