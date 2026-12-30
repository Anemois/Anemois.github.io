// Packs the Deadlock page's scripts and styles (deadlock/next/, 130 files) into a few: deadlock/pack/, and
// the line of deadlock/index.html and office.html that names them (in index.html also the engine, the room and the board's leads).
// Run it after every change in deadlock/next/ or deadlock/web/ and commit what it writes; dev/check.mjs fails while the pack is older than its sources.
//
//   npm i --prefix <folder> rollup@5 esbuild@0.28
//   PACK_DIR=<folder> node dev/deadlock/pack.mjs          (MODULES=1: what each script is made of; UNUSED=1: the styles index.html leaves out)
//
// The two pages share sources, not packs: what only one of them ever opens (BOOKS) would otherwise weigh on the other's start, which holds
// what several parts share. A first visit loads the page's style, its start, and the script of the kind of file or the object its address
// opens. What only the match analysis' readers share is a script of its own (study.js).
// Each name holds the hash of the content, and a script names the ones it imports, so two versions never mix.
// made.json: the hash of every source, for packed.mjs.

import fs from "node:fs";
import {createRequire} from "node:module";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {brotliCompressSync, constants} from "node:zlib";
import {LINE, godotFiles, hashOf, withRoom} from "./packed.mjs";
import {unused} from "./unused.mjs";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const next = path.join(site, "deadlock/next"), out = path.join(site, "deadlock/pack");
const nameOf = (file) => path.relative(site, file).split(path.sep).join("/");

// what a page loads on its own, by the module that starts it; start is there first, always. `never`: what it doesn't open though a script
// names it; `with`: a style that comes in the script that needs it, so that an object of the room is one file
const START = "app.js";
const BOOKS = {
    // the three.js office, kept beside the page since the swap
    "office.html": {
        parts: {"inroom.js": "room", "plain.js": "plain", "flat.js": "flat", "playerdesk.js": "player", "herodesk.js": "hero", "matchtyped.js": "match", "itemdesk.js": "item"},
        never: ["bridge.js", "air.js", "reels.js", "table.js", "shelf.js", "ladder.js", "report.js", "notes.js", "matchplay.js", "papers/sheets/all.js", "matchcase.js"], with: {},
    },
    "index.html": {
        // (the plain page is in the start: every address needs it)
        parts: {"bridge.js": "godot", "air.js": "air", "sounds.js": "sound", "reels.js": "reels", "table.js": "table", "shelf.js": "shelf", "ladder.js": "ladder", "report.js": "report", "notes.js": "notes", "matchplay.js": "table", "playerdesk.js": "player", "papers/sheets/all.js": "sheets", "herodesk.js": "hero", "matchcase.js": "matchcase", "papers/match/sheets/all.js": "matchsheets", "itemdesk.js": "item"},
        inStart: ["plain.js"], styles: ["all.css", "line.css", "stations.css"],
        never: ["inroom.js", "flat.js", "matchtyped.js"],
        with: {godot: ["cabinet.css"], reels: ["reels.css"], table: ["plan.css", "matchplay.css"], shelf: ["rack.css"], ladder: ["ladder.css"], report: ["report.css"], notes: ["notes.css"], matchsheets: ["matchsheets.css"]},
    },
};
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
function sort(getInfo, {parts, inStart = []}) {

    const users = new Map();
    const walk = (id, part) => {

        const of = users.get(id) || users.set(id, new Set()).get(id);
        if(of.has(part))
            return;
        of.add(part);
        getInfo(id)?.importedIds.forEach((x) => walk(x, part));

    };
    for(const file of [START, ...inStart])
        walk(path.join(next, file), "start");
    for(const [file, part] of Object.entries(parts))
        walk(path.join(next, file), part);
    // shared by some of the match, the player, the map table (a match plays there) and the room alone
    const large = (of) => of.size > 1 && [...of].every((part) => ["match", "matchcase", "matchsheets", "player", "room", "table"].includes(part));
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
const styleOf = (name, more = {}) => esbuild.build({entryPoints: [path.join(next, "css", name)], bundle: true, minify: true, write: false, metafile: true, charset: "utf8", absWorkingDir: site, loader: {".woff2": "dataurl"}, ...more});
const files = {}, used = new Set([fileURLToPath(import.meta.url), path.join(path.dirname(fileURLToPath(import.meta.url)), "unused.mjs")]), books = {}, seen = [];
const styled = async (name, more) => {

    const x = await styleOf(name, more);
    Object.keys(x.metafile.inputs).forEach((f) => used.add(path.join(site, f)));
    return x.outputFiles[0].text;

};
const put = (name, text) => (files[`${name}.${hashOf(text).slice(0, 8)}.css`] = text, `./pack/${name}.${hashOf(text).slice(0, 8)}.css`);


// index.html's own style stands in the page itself: one file less before anything can be read
let inPage = "";


async function bind(page, book) {

    let place = null;
    const never = new Set(book.never.map((f) => path.join(next, f))), own = {};
    for(const [part, names] of Object.entries(book.with))
        own[part] = (await Promise.all(names.map((n) => styled(n, {loader: {".webp": "dataurl", ".svg": "dataurl"}})))).join("").trim();
    const bundle = await rollup.rollup({
        input: {start: path.join(next, START)}, preserveEntrySignatures: false,
        plugins: [{name: "never", load: (id) => (never.has(id) ? "throw new Error('not on this page');" : null)}],
        onwarn(w) {

            // modules that import each other run here as they do unpacked; what is never opened has nothing to give
            if(!["CIRCULAR_DEPENDENCY"].includes(w.code))
                throw new Error(w.message);

        },
    });
    const all = {...book.parts, ...Object.fromEntries([...never].map((f) => [path.relative(next, f), "never"]))};
    const {output} = await bundle.generate({
        format: "es", hashCharacters: "hex", entryFileNames: "[name].[hash:8].js", chunkFileNames: "[name].[hash:8].js",
        manualChunks: (id, {getModuleInfo}) => (never.has(id) ? "never" : (place ||= sort(getModuleInfo, {...book, parts: Object.fromEntries(Object.entries(all).filter(([, part]) => part !== "never"))}))(id)),
        plugins: [{name: "minify", renderChunk: async (code, chunk) => {

            // (an object's style is there before anything of the script runs)
            const style = own[chunk.name] ? `document.head.append(Object.assign(document.createElement("style"),{textContent:${JSON.stringify(own[chunk.name])}}));\n` : "";
            const {code: small} = await esbuild.transform(style + code, {minify: true, format: "esm", target: "es2022", legalComments: "none", charset: "utf8"});
            return {code: (chunk.moduleIds.some((id) => /lib\/three\.js$/.test(nameOf(id))) ? THREE : "") + small, map: null};

        }}],
    });
    bundle.watchFiles.filter((f) => !never.has(f)).forEach((f) => used.add(f));
    const names = Object.fromEntries(output.map((x) => [x.name, x])), parts = Object.values(book.parts);
    const strange = output.filter((x) => !["start", "study", "never", ...parts].includes(x.name));
    if(strange.length)
        throw new Error(`more scripts than expected: ${strange.map((x) => x.fileName)}`);
    for(const x of output)
        files[x.fileName] = x.code;
    seen.push([page, output]);
    // what the page has to know: its style, the start, and every script each part needs beside the start
    const url = (x) => `./pack/${x.fileName}`;
    let style = (await Promise.all((book.styles || ["all.css"]).map((n) => styled(n)))).join("").trim();
    if(page === "index.html") {

        const {css, left} = unused(style, output.map((x) => x.code).join("\n") + fs.readFileSync(path.join(site, "deadlock/index.html"), "utf8").replace(/<style[^]*?<\/style>/g, ""));
        style = css;
        if(process.env.UNUSED)
            console.log(left.join("\n"));

    }
    if(page === "index.html")
        inPage = style;
    books[page] = {css: inPage ? "" : put("page", style), start: url(names.start), ...Object.fromEntries(parts.map((k) => [k, [names[k], ...names[k].imports.map((f) => output.find((x) => x.fileName === f))].filter((x) => x !== names.start).map(url)]))};
    await bundle.close();

}


for(const [page, book] of Object.entries(BOOKS))
    await bind(page, book);
// what index.html itself holds for the board and an open file
const desk = (await styled("godot.css", {external: ["*.woff2", "*.webp"]})).trim().replace(/\.\/fonts\/[\w-]+\.woff2/, () => godotFiles(site).font).replace(/(?:\.\.\/)+web\/ranks\.webp/g, () => godotFiles(site).ranks);
const sources = [...used].map(nameOf).sort();
const made = {pages: books, page: inPage, files: Object.fromEntries(Object.entries(files).map(([name, text]) => [name, hashOf(text)])), desk, from: Object.fromEntries(sources.map((name) => [name, hashOf(fs.readFileSync(path.join(site, name), "utf8"))]))};

const pages = Object.keys(BOOKS).map((name) => {

    const file = path.join(site, "deadlock", name), html = fs.readFileSync(file, "utf8");
    if(!LINE.test(html))
        throw new Error(`deadlock/${name} has no line window.pack = {...};`);
    const now = html.replace(LINE, () => `window.pack = ${JSON.stringify(books[name])};`);
    return {file, html, now: name === "index.html" ? withRoom(site, now, made) : now};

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
if(process.env.MODULES)
    for(const [page, output] of seen)
        for(const x of output)
            console.log(`\n${page} ${x.name}\n` + Object.entries(x.modules).map(([id, m]) => [m.renderedLength, nameOf(id)]).sort((a, b) => b[0] - a[0]).slice(0, 25).map(([n, f]) => `  ${(n / 1024).toFixed(1).padStart(6)} KB  ${f}`).join("\n"));
