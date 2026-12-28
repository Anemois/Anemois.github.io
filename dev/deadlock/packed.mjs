// Is deadlock/pack/ what dev/deadlock/pack.mjs would make of the sources as they are now? By content, not by
// dates, which git doesn't keep; line ends don't count, as git may change them. Needs no packages, so
// check.mjs asks on every run, and serve.mjs when the page is opened.

import {createHash} from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const REPACK = "run node dev/deadlock/pack.mjs";
export const hashOf = (text) => createHash("sha256").update(String(text).replace(/\r\n/g, "\n")).digest("hex").slice(0, 12);
// the line of index.html that names the packed files
export const LINE = /window\.pack = (\{.*\});/;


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
    if(fs.readFileSync(at("index.html"), "utf8").match(LINE)?.[1] !== JSON.stringify(made.page))
        said.push(`deadlock/index.html doesn't name the packed files: ${REPACK}`);
    return said;

}
