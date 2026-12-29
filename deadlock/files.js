// Puts the small files (next/data/v2.js) on disk for the deadlock-data branch (Node only, the hourly job):
//   v2/index.json                the newest index: the only file a page asks for again
//   v2/<name>.<hash>.json        a file is named by its content, so the same content keeps its name
//   v2/kept.json                 the files of the last KEEP indexes, for this job only
//   v2/answers.json.gz           the answers asked in advance (answers.js), for this job only
//
// An index can be five minutes old in GitHub's cache, and a page can stay open longer, so the files of
// the last three indexes stay; older ones are deleted. The files are written first, then the index,
// then old files go: a run that stops halfway leaves the last index and all its files.
import { createHash } from "node:crypto";
import { access, mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { makeIndex, pack, pathOf } from "./next/data/v2.js";
import { boardNews } from "./next/data/boardnews.js";

export const KEEP = 3;
const OURS = /^(boot|lineup|reels|patches|(hero|items|pro|ladder|typical|patch)[\\/]\w+)\.[0-9a-f]{8}\.json(\.tmp)?$/;


export const hashOf = (text) => createHash("sha256").update(text).digest("hex").slice(0, 8);

const readJson = (path) => readFile(path, "utf8").then(JSON.parse).catch(() => null);


async function writeAtomic(path, text) {

    await mkdir(dirname(path), { recursive: true });
    await writeFile(path + ".tmp", text);
    await rename(path + ".tmp", path);

}


// Every file an index names, as paths in v2/
export function filesOf(index) {

    return Object.entries(index.files).flatMap(([name, x]) => (typeof x === "string" ? [pathOf(name, x)] : Object.entries(x).map(([key, hash]) => pathOf(`${name}/${key}`, hash))));

}


// Writes the small files of a snapshot, and of the answers asked in advance, into `dir`/v2. -> { files, changed, removed, bytes (zipped) }
export async function saveFiles(dir, snapshot, answers = {}) {

    const root = join(dir, "v2");
    const before = await readJson(join(root, "index.json")), lists = await readJson(join(root, "kept.json"));
    const kept = Array.isArray(lists) ? lists : before?.files ? [filesOf(before)] : [];

    const hashes = {}, packed = pack(snapshot, answers);
    let changed = 0, bytes = 0;
    for(const [name, content] of Object.entries(packed)) {

        const text = JSON.stringify(content), path = join(root, pathOf(name, (hashes[name] = hashOf(text))));
        bytes += gzipSync(text).length;
        if(await access(path).then(() => true, () => false))
            continue;
        await writeAtomic(path, text);
        changed++;

    }

    const index = makeIndex(hashes, snapshot.generated_at, packed.boot, boardNews(snapshot, answers)), last = [filesOf(index), ...kept].slice(0, KEEP);
    await writeAtomic(join(root, "index.json"), JSON.stringify(index));
    await writeAtomic(join(root, "kept.json"), JSON.stringify(last));

    const stay = new Set(last.flat());
    const old = (await readdir(root, { recursive: true })).filter((f) => OURS.test(f) && !stay.has(f.replace(/\\/g, "/")));
    for(const f of old)
        await rm(join(root, f), { force: true });
    return { files: Object.keys(hashes).length, changed, removed: old.length, bytes };

}
