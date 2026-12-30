// Packs the Deadlock page's scripts and styles (deadlock/next/, 130 files) into a few: deadlock/pack/, and
// the line of deadlock/index.html and godot.html that names them (in godot.html also the engine, the room and the board's leads).
// Run it after every change in deadlock/next/ or deadlock/web/ and commit what it writes; dev/check.mjs fails while the pack is older than its sources.
//
//   npm i --prefix <folder> rollup@5 esbuild@0.28
//   PACK_DIR=<folder> node dev/deadlock/pack.mjs
//
// A first visit loads page.css, start.js, what the address is drawn with (room.js or plain.js) and the script of
// the kind of file it opens. What several of them share goes into the start, except what only matches,
// players and the room read (study.js: the match analysis).
// Each name holds the hash of the content, and a script names the ones it imports, so two versions never mix.
// made.json: the hash of every source, for packed.mjs.

import fs from "node:fs";
import {createRequire} from "node:module";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {brotliCompressSync, constants} from "node:zlib";
import {LINE, PAGES, godotFiles, hashOf, withRoom} from "./packed.mjs";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const next = path.join(site, "deadlock/next"), out = path.join(site, "deadlock/pack");
const nameOf = (file) => path.relative(site, file).split(path.sep).join("/");

// what the page loads on its own, by the module that starts it; start is there first, always
const START = "app.js";
const PARTS = {"inroom.js": "room", "plain.js": "plain", "bridge.js": "godot", "reels.js": "reels", "table.js": "table", "shelf.js": "shelf", "ladder.js": "ladder", "report.js": "report", "notes.js": "notes", "matchplay.js": "play", "playerdesk.js": "player", "papers/sheets/all.js": "sheets", "herodesk.js": "hero", "matchtyped.js": "match", "matchcase.js": "matchcase", "papers/match/sheets/all.js": "matchsheets", "itemdesk.js": "item"};
const THREE = "/*! three.js, MIT License, copyright three.js authors: ../../lib/three.js */\n";


function tools() {

    for(const dir of [process.env.PACK_DIR, process.env.PLAYWRIGHT_DIR, site].filter(Boolean)) {

        const need = createRequire(path.resolve(dir, "noop.js"));
        try {

            return {rollup: need("rollup"), esbuild: need("esbuild")};

        }
        catch { /* next */ }

    }
    console.error("No rollup and esbuild here. In a folder of their own: npm i --prefix <folder> rollup@5 esbuild@0.28, then PACK_DIR=<folder> node dev/deadlock/pack.mjs");
    process.exit(1);

}


// module -> the script it goes into
function sort(getInfo) {

    const users = new Map();
    const walk = (id, part) => {

        const of = users.get(id) || users.set(id, new Set()).get(id);
        if(of.has(part))
            return;
        of.add(part);
        getInfo(id).importedIds.forEach((x) => walk(x, part));

    };
    walk(path.join(next, START), "start");
    for(const [file, part] of Object.entries(PARTS))
        walk(path.join(next, file), part);
    // shared by some of the match, the player and the room alone
    const large = (of) => of.size > 1 && [...of].every((part) => ["match", "matchcase", "matchsheets", "player", "room", "play"].includes(part));
    return (id) => {

        const of = users.get(id) || new Set();
        // (the player's sheets come only after the player)
        if(of.has("player"))
            of.delete("sheets");
        if(of.has("matchcase"))
            of.delete("matchsheets");
        // (what a match on the map table shares with a plan there is the plan's)
        if(of.has("table"))
            of.delete("play");
        return of.has("start") ? "start" : of.size === 1 ? [...of][0] : large(of) ? "study" : "start";

    };

}


const {rollup, esbuild} = tools();
let place = null;
const bundle = await rollup.rollup({
    input: {start: path.join(next, START)}, preserveEntrySignatures: false,
    onwarn(w) {

        // modules that import each other run here as they do unpacked
        if(w.code !== "CIRCULAR_DEPENDENCY")
            throw new Error(w.message);

    },
});
const {output} = await bundle.generate({
    format: "es", hashCharacters: "hex", entryFileNames: "[name].[hash:8].js", chunkFileNames: "[name].[hash:8].js",
    manualChunks: (id, {getModuleInfo}) => (place ||= sort(getModuleInfo))(id),
    plugins: [{name: "minify", renderChunk: async (code, chunk) => {

        const {code: small} = await esbuild.transform(code, {minify: true, format: "esm", target: "es2022", legalComments: "none", charset: "utf8"});
        return {code: (chunk.moduleIds.some((id) => /lib\/three\.js$/.test(nameOf(id))) ? THREE : "") + small, map: null};

    }}],
});
const styleOf = (name, more = {}) => esbuild.build({entryPoints: [path.join(next, "css", name)], bundle: true, minify: true, write: false, metafile: true, charset: "utf8", absWorkingDir: site, loader: {".woff2": "dataurl"}, ...more});
// the page's style, the one of the Godot room's objects, the one of a match's sheets behind the first, and what godot.html itself holds for an open file
const css = [await styleOf("all.css"), await styleOf("room.css"), await styleOf("matchsheets.css"), await styleOf("godot.css", {external: ["*.woff2", "*.webp"]})], [style, objects, behind, desk] = css.map((x) => x.outputFiles[0].text);

const files = {[`page.${hashOf(style).slice(0, 8)}.css`]: style, [`objects.${hashOf(objects).slice(0, 8)}.css`]: objects, [`behind.${hashOf(behind).slice(0, 8)}.css`]: behind};
for(const x of output)
    files[x.fileName] = x.code;
const names = Object.fromEntries(output.map((x) => [x.name, x]));
const parts = Object.values(PARTS);
const strange = output.filter((x) => !["start", "study", ...parts].includes(x.name));
if(strange.length)
    throw new Error(`more scripts than expected: ${strange.map((x) => x.fileName)}`);
// what index.html has to know: the style, the start, and every script each part needs beside the start
const url = (name) => `./pack/${name}`;
const pack = {css: url(Object.keys(files)[0]), objects: url(Object.keys(files)[1]), matchstyle: url(Object.keys(files)[2]), start: url(names.start.fileName),
    ...Object.fromEntries(parts.map((k) => [k, [names[k], ...names[k].imports.map((f) => output.find((x) => x.fileName === f))].filter((x) => x !== names.start).map((x) => url(x.fileName))]))};
const sources = [...new Set([...bundle.watchFiles, ...css.flatMap((x) => Object.keys(x.metafile.inputs)).map((f) => path.join(site, f)), fileURLToPath(import.meta.url)])].map(nameOf).sort();
const made = {page: pack, files: Object.fromEntries(Object.entries(files).map(([name, text]) => [name, hashOf(text)])), desk: desk.trim().replace(/\.\/fonts\/[\w-]+\.woff2/, () => godotFiles(site).font).replace(/(?:\.\.\/)+web\/ranks\.webp/g, () => godotFiles(site).ranks), from: Object.fromEntries(sources.map((name) => [name, hashOf(fs.readFileSync(path.join(site, name), "utf8"))]))};
await bundle.close();

const pages = PAGES.map((name) => {

    const file = path.join(site, "deadlock", name), html = fs.readFileSync(file, "utf8");
    if(!LINE.test(html))
        throw new Error(`deadlock/${name} has no line window.pack = {...};`);
    const now = html.replace(LINE, () => `window.pack = ${JSON.stringify(pack)};`);
    return {file, html, now: name === "godot.html" ? withRoom(site, now, made) : now};

});
// the folder holds nothing but what this script writes
fs.mkdirSync(out, {recursive: true});
for(const name of fs.readdirSync(out))
    if(/^\w+\.[0-9a-f]{8}\.(js|css)$/.test(name) && !files[name])
        fs.unlinkSync(path.join(out, name));
for(const [name, text] of Object.entries(files))
    fs.writeFileSync(path.join(out, name), text);
fs.writeFileSync(path.join(out, "made.json"), JSON.stringify(made, null, 1) + "\n");
for(const {file, html, now} of pages)
    if(now !== html)
        fs.writeFileSync(file, now);

const zip = (text) => (brotliCompressSync(text, {params: {[constants.BROTLI_PARAM_QUALITY]: 5}}).length / 1024).toFixed(1);
for(const [name, text] of Object.entries(files))
    console.log(`${name.padEnd(22)} ${(Buffer.byteLength(text) / 1024).toFixed(0).padStart(5)} KB, zipped ${zip(text)}`);
console.log(`${sources.length} sources -> ${Object.keys(files).length} files in deadlock/pack/`);
// MODULES=1: what each script is made of
if(process.env.MODULES)
    for(const x of output)
        console.log(`\n${x.name}\n` + Object.entries(x.modules).map(([id, m]) => [m.renderedLength, nameOf(id)]).sort((a, b) => b[0] - a[0]).slice(0, 25).map(([n, f]) => `  ${(n / 1024).toFixed(1).padStart(6)} KB  ${f}`).join("\n"));
