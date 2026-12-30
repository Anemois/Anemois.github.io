// The styles that nothing on the first screen waits for, each a file of its own, asked for once a page: what the Godot room's objects show
// themselves (css/room.css: with the room, or before it where someone goes to an object that is a page by itself, reels.js), and a match's
// sheets behind the first one (css/matchsheets.css, matchcase.js). Their addresses: godot.html.

const coming = {};

const style = (name) => (coming[name] ||= new Promise((come, fail) => document.head.append(Object.assign(document.createElement("link"),
    { rel: "stylesheet", href: window[name], onload: come, onerror: () => fail(new Error(`${name} didn't come`)) }))).catch((e) => {

    coming[name] = null;
    throw e;

}));

export const objectStyles = () => style("roomStyle");
export const sheetStyles = () => style("matchStyle");
