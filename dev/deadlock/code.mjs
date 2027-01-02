// The page's match analysis as one thing, for the checks and the studies: every file of deadlock/next/match/, and what a player's games are
// read with (next/data/). analyseMatch here also puts the cases that only the studies read (next/match/study.js) on each player.

import fs from "node:fs";
import path from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";

export const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const load = (file) => import(pathToFileURL(path.join(site, "deadlock", file)));
const match = fs.readdirSync(path.join(site, "deadlock/next/match")).filter((f) => f.endsWith(".js")).map((f) => `next/match/${f}`);
const all = Object.assign({}, ...await Promise.all([...match, "next/data/scores.js", "next/data/playerform.js", "next/data/playerbuild.js"].map(load)));


function analyseMatch(mi, opts = {}) {

    const G = all.analyseMatch(mi, opts), cases = G && all.studyOf(mi, opts);
    G?.players.forEach((p) => Object.assign(p, cases.get(p.slot)));
    return G;

}


export const code = {...all, analyseMatch};
