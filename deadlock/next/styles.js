// The styles that nothing on the first screen waits for: what the Godot room's objects show themselves (css/room.css), and a match's sheets
// behind the first one (css/matchsheets.css). In pack/ each travels in the script that needs it (pack.mjs, `with`), so there is nothing to ask for;
// with ?src they are files of their own, whose addresses godot.html has.

const coming = {};

const style = async (name) => window[name] && (coming[name] ||= new Promise((come, fail) => document.head.append(Object.assign(document.createElement("link"),
    { rel: "stylesheet", href: window[name], onload: come, onerror: () => fail(new Error(`${name} didn't come`)) }))).catch((e) => {

    coming[name] = null;
    throw e;

}));

export const objectStyles = () => style("roomStyle");
export const sheetStyles = () => style("matchStyle");
