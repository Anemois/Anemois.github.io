// Is deadlock/pack/ what dev/deadlock/pack.mjs would make of the sources as they are now, and the Godot room
// (deadlock/web/) what room.py would? By content, not by
// dates, which git doesn't keep; line ends don't count, as git may change them. Needs no packages, so
// check.mjs asks on every run, and serve.mjs when the page is opened.

import {createHash} from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {BOARD} from "../../deadlock/next/boardplan.js";
import {LEADS} from "../../deadlock/next/leads.js";
import {cluesLinks, cluesStyle} from "../../deadlock/next/papers/clues.js";

export const REPACK = "run node dev/deadlock/pack.mjs";
export const hashOf = (text) => createHash("sha256").update(String(text).replace(/\r\n/g, "\n")).digest("hex").slice(0, 12);
// the line of index.html and office.html that names the packed files, and index.html's for the engine and the room
export const PAGES = ["index.html", "office.html"];
export const LINE = /window\.pack = (\{.*\});/;
export const GODOT = /window\.godot = (\{.*\});/;


// the engine's and the room's files as index.html names them: a changed one has another address
export function godotFiles(root) {

    const named = (name) => `./${name}?v=${createHash("sha256").update(fs.readFileSync(path.join(root, "deadlock", name))).digest("hex").slice(0, 8)}`;
    return {js: named("engine/index.js"), wasm: named("engine/index.wasm.gz"), pck: named("web/index.pck.gz"), light: named("web/light.webp"), skins: named("web/skins.webp"), lineup: named("web/lineup.webp"), projector: named("web/projector.webp"), still: {wide: named("web/still-wide.webp"), tall: named("web/still-tall.webp")}, leads: named("web/leads.webp"), ranks: named("web/ranks.webp"), font: named("next/css/fonts/barlow-condensed-600.woff2")};

}


// what the board's still pictures were taken of
export const stillOf = (root) => hashOf(["index.pck.gz", "light.webp", "skins.webp"].map((name) => createHash("sha256").update(fs.readFileSync(path.join(root, "deadlock/web", name))).digest("hex")).join() + JSON.stringify(BOARD));


// index.html with the engine's and the room's files, the board's leads, the page's style and the desk's, as they are now
const PLAN = /(<style id="board-plan">)[^]*?(<\/style>)/, LINKS = /(<nav\s+id="clues"[^>]*>)[^]*?(<\/nav>)/;
const DESK = /(<style id="desk-style">)[^]*?(<\/style>)/, PAGE = /(<style id="page-style">)[^]*?(<\/style>)/;
export function withRoom(root, html, {desk, page}) {

    const files = godotFiles(root);
    return html.replace(DESK, (_, a, b) => a + desk + b).replace(PAGE, (_, a, b) => a + page + b).replace(GODOT, () => `window.godot = ${JSON.stringify(files)};`).replace(PLAN, (_, a, b) => a + cluesStyle(BOARD, {...files.still, leads: files.leads}) + b).replace(LINKS, (_, a, b) => a + cluesLinks(LEADS) + b);

}


// the same for a file that may not be text (still.scn)
const hashOfBytes = (file) => createHash("sha256").update(Buffer.from(fs.readFileSync(file, "latin1").replace(/\r\n/g, "\n"), "latin1")).digest("hex").slice(0, 12);


// is web/index.pck.gz older than the project it was built from? One sentence, or none
function roomProblems(root) {

    const project = path.join(root, "deadlock/godot");
    const {from} = JSON.parse(fs.readFileSync(path.join(root, "deadlock/web/made.json"), "utf8"));
    const now = fs.readdirSync(project, {recursive: true, withFileTypes: true}).filter((f) => f.isFile()).map((f) => path.relative(project, path.join(f.parentPath, f.name)).split(path.sep).join("/"))
        .filter((name) => !/(^|\/)\.|^test\//.test(name));
    const old = [...new Set([...now, ...Object.keys(from)])].filter((name) => !now.includes(name) || from[name] !== hashOfBytes(path.join(project, name)));
    return old.length ? [`deadlock/web/index.pck.gz is older than its project (${old.slice(0, 3).join(", ")}): run python3 dev/deadlock/room.py build, then node dev/deadlock/pack.mjs`] : [];

}


// what is wrong with the pack, one sentence each; none when it is up to date
export function packProblems(root) {

    const at = (...names) => path.join(root, "deadlock", ...names), said = [];
    let made;
    try {

        made = JSON.parse(fs.readFileSync(at("pack", "made.json"), "utf8"));

    }
    catch {

        return [`deadlock/pack/made.json can't be read: ${REPACK}`];

    }
    const read = (file) => (fs.existsSync(file) ? hashOf(fs.readFileSync(file, "utf8")) : null);
    const old = Object.entries(made.from).filter(([name, hash]) => read(path.join(root, name)) !== hash).map(([name]) => name);
    if(old.length)
        said.push(`deadlock/pack/ is older than its sources (${old.slice(0, 3).join(", ")}${old.length > 3 ? ` and ${old.length - 3} more` : ""}): ${REPACK}`);
    for(const [name, hash] of Object.entries(made.files))
        if(read(at("pack", name)) !== hash)
            said.push(`deadlock/pack/${name} is missing or was changed by hand: ${REPACK}`);
    for(const name of fs.readdirSync(at("pack")))
        if(name !== "made.json" && !made.files[name])
            said.push(`deadlock/pack/${name} belongs to no page: delete it, or ${REPACK}`);
    for(const page of PAGES)
        if(fs.readFileSync(at(page), "utf8").match(LINE)?.[1] !== JSON.stringify(made.pages[page]))
            said.push(`deadlock/${page} doesn't name the packed files: ${REPACK}`);
    const html = fs.readFileSync(at("index.html"), "utf8");
    if(![GODOT, PLAN, LINKS, DESK, PAGE].every((x) => x.test(html)) || withRoom(root, html, made) !== html)
        said.push(`deadlock/index.html doesn't have the engine, the room or the board's leads as they are: ${REPACK}`);
    if(JSON.parse(fs.readFileSync(at("web/still.json"), "utf8")).of !== stillOf(root))
        said.push(`deadlock/web/still-*.webp show another room than the one there now: run ONLY=still node dev/deadlock/godot.mjs, then ${REPACK.slice(4)}`);
    return said.concat(roomProblems(root));

}
