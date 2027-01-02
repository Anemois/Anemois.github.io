// Packs the Deadlock page's scripts and styles (deadlock/next/) into a few: deadlock/pack/, and
// the line of deadlock/index.html that names them, with the engine, the room and the board's leads.
// Run it after every change in deadlock/next/ or deadlock/web/ and commit what it writes; dev/check.mjs fails while the pack is older than its sources.
//
//   npm i --prefix <folder> rollup@5 esbuild@0.28
//   PACK_DIR=<folder> node dev/deadlock/pack.mjs          (MODULES=1: what each script is made of; UNUSED=1: the styles the page leaves out)
//
// A first visit loads the page's style, its start, which holds what several parts share, and the script of the kind of file or the object
// its address opens. What only the match analysis' readers share is a script of its own (study.js).
// Each name holds the hash of the content, and a script names the ones it imports, so two versions never mix.
// made.json: the hash of every source, for packed.mjs.

import fs from "node:fs";
import {createRequire} from "node:module";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {brotliCompressSync, constants} from "node:zlib";
import {LINE, PAGE_FILE, godotFiles, hashOf, withRoom} from "./packed.mjs";
import {unused} from "./unused.mjs";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const next = path.join(site, "deadlock/next"), out = path.join(site, "deadlock/pack");
const nameOf = (file) => path.relative(site, file).split(path.sep).join("/");

// what the page loads on its own, by the module that starts it; start is there first, always (the plain page is in it: every address needs
// it). `with`: a style that comes in the script that needs it, so that an object of the room is one file
const START = ["app.js", "plain.js"], STYLES = ["all.css", "line.css", "stations.css"];
const PARTS = {"bridge.js": "godot", "air.js": "air", "sounds.js": "sound", "lineup.js": "lineup", "reels.js": "reels", "table.js": "table", "shelf.js": "shelf", "ladder.js": "ladder", "report.js": "report", "notes.js": "notes", "matchplay.js": "table", "playerdesk.js": "player", "papers/sheets/all.js": "sheets", "herodesk.js": "hero", "matchcase.js": "matchcase", "papers/match/sheets/all.js": "matchsheets", "itemdesk.js": "item"};
const WITH = {godot: ["cabinet.css"], lineup: ["lineup.css"], reels: ["reels.css"], table: ["plan.css", "matchplay.css"], shelf: ["rack.css"], ladder: ["ladder.css"], report: ["report.css"], notes: ["notes.css"], matchsheets: ["matchsheets.css"]};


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
        getInfo(id)?.importedIds.forEach((x) => walk(x, part));

    };
    for(const file of START)
        walk(path.join(next, file), "start");
    for(const [file, part] of Object.entries(PARTS))
        walk(path.join(next, file), part);
    // shared by some of the match, the player and the map table (a match plays there) alone
    const large = (of) => of.size > 1 && [...of].every((part) => ["matchcase", "matchsheets", "player", "table"].includes(part));
    return (id) => {

        const of = users.get(id) || new Set();
        // (the player's sheets come only after the player)
        if(of.has("player"))
            of.delete("sheets");
        if(of.has("matchcase"))
            of.delete("matchsheets");
        return of.has("start") ? "start" : of.size === 1 ? [...of][0] : large(of) ? "study" : "start";

    };

}


const {rollup, esbuild} = tools();
const files = {}, used = new Set([fileURLToPath(import.meta.url), path.join(path.dirname(fileURLToPath(import.meta.url)), "unused.mjs")]);
const styled = async (name, more = {}) => {

    const x = await esbuild.build({entryPoints: [path.join(next, "css", name)], bundle: true, minify: true, write: false, metafile: true, charset: "utf8", absWorkingDir: site, loader: {".woff2": "dataurl"}, ...more});
    Object.keys(x.metafile.inputs).forEach((f) => used.add(path.join(site, f)));
    return x.outputFiles[0].text;

};


// ------------------------------------------------------------ the scripts

let place = null;
const own = {};
for(const [part, names] of Object.entries(WITH))
    own[part] = (await Promise.all(names.map((n) => styled(n, {loader: {".webp": "dataurl", ".svg": "dataurl"}})))).join("").trim();
const bundle = await rollup.rollup({
    input: {start: path.join(next, START[0])}, preserveEntrySignatures: false,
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

        // (an object's style is there before anything of the script runs)
        const style = own[chunk.name] ? `document.head.append(Object.assign(document.createElement("style"),{textContent:${JSON.stringify(own[chunk.name])}}));\n` : "";
        const {code: small} = await esbuild.transform(style + code, {minify: true, format: "esm", target: "es2022", legalComments: "none", charset: "utf8"});
        return {code: small, map: null};

    }}],
});
bundle.watchFiles.forEach((f) => used.add(f));
await bundle.close();
const names = Object.fromEntries(output.map((x) => [x.name, x])), parts = [...new Set(Object.values(PARTS))];
const strange = output.filter((x) => !["start", "study", ...parts].includes(x.name));
if(strange.length)
    throw new Error(`more scripts than expected: ${strange.map((x) => x.fileName)}`);
for(const x of output)
    files[x.fileName] = x.code;


// ------------------------------------------------------------ what the page itself holds

const file = path.join(site, PAGE_FILE), html = fs.readFileSync(file, "utf8");
if(!LINE.test(html))
    throw new Error(`${PAGE_FILE} has no line window.pack = {...};`);
// its style stands in it: one file less before anything can be read
const {css, left} = unused((await Promise.all(STYLES.map((n) => styled(n)))).join("").trim(), output.map((x) => x.code).join("\n") + html.replace(/<style[^]*?<\/style>/g, ""));
if(process.env.UNUSED)
    console.log(left.join("\n"));
// and it knows the start, and every script each part needs beside the start
const url = (x) => `./pack/${x.fileName}`;
const pack = {start: url(names.start), ...Object.fromEntries(parts.map((k) => [k, [names[k], ...names[k].imports.map((f) => output.find((x) => x.fileName === f))].filter((x) => x !== names.start).map(url)]))};
// how the board and an open file look
const desk = (await styled("godot.css", {external: ["*.woff2", "*.webp"]})).trim().replace(/\.\/fonts\/[\w-]+\.woff2/, () => godotFiles(site).font).replace(/(?:\.\.\/)+web\/ranks\.webp/g, () => godotFiles(site).ranks);
const sources = [...used].map(nameOf).sort();
const made = {pack, page: css, files: Object.fromEntries(Object.entries(files).map(([name, text]) => [name, hashOf(text)])), desk, from: Object.fromEntries(sources.map((name) => [name, hashOf(fs.readFileSync(path.join(site, name), "utf8"))]))};
const now = withRoom(site, html.replace(LINE, () => `window.pack = ${JSON.stringify(pack)};`), made);


// ------------------------------------------------------------ written

// the folder holds nothing but what this script writes
fs.mkdirSync(out, {recursive: true});
for(const name of fs.readdirSync(out))
    if(/^\w+\.[0-9a-f]{8}\.(js|css)$/.test(name) && !files[name])
        fs.unlinkSync(path.join(out, name));
for(const [name, text] of Object.entries(files))
    fs.writeFileSync(path.join(out, name), text);
fs.writeFileSync(path.join(out, "made.json"), JSON.stringify(made, null, 1) + "\n");
if(now !== html)
    fs.writeFileSync(file, now);

const zip = (text) => (brotliCompressSync(text, {params: {[constants.BROTLI_PARAM_QUALITY]: 5}}).length / 1024).toFixed(1);
for(const [name, text] of Object.entries(files))
    console.log(`${name.padEnd(22)} ${(Buffer.byteLength(text) / 1024).toFixed(0).padStart(5)} KB, zipped ${zip(text)}`);
console.log(`${sources.length} sources -> ${Object.keys(files).length} files in deadlock/pack/`);
if(process.env.MODULES)
    for(const x of output)
        console.log(`\n${x.name}\n` + Object.entries(x.modules).map(([id, m]) => [m.renderedLength, nameOf(id)]).sort((a, b) => b[0] - a[0]).slice(0, 25).map(([n, f]) => `  ${(n / 1024).toFixed(1).padStart(6)} KB  ${f}`).join("\n"));
