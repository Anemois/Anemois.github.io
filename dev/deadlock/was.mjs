// What the two pages before this one said, the flat stats site and the three.js office: recorded on fixed inputs before they were deleted
// (the last commit with both is 6b9b292), so that today's page is still held against their numbers.
//   was/data.json.br    for data.mjs: their pages on the fake API, set to the moment NOW and giving the same answer to the same question
//   was/study.json      for analysis.mjs: what the flat site's analysis found in the matches of the study sets, as hashes
// A failure says that a number of the page changed. Where it should have (a new rule of the game, a fault put right), that check has done
// its work: take it out.

import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {brotliDecompressSync} from "node:zlib";

const folder = path.join(path.dirname(fileURLToPath(import.meta.url)), "was");
export const NOW = Date.UTC(2027, 0, 2, 10) / 1000;

// name -> what was said there
export function recording() {

    const all = JSON.parse(brotliDecompressSync(fs.readFileSync(path.join(folder, "data.json.br"))).toString());
    return (name) => {

        if(!(name in all))
            throw new Error(`nothing is recorded for "${name}"`);
        return all[name];

    };

}
