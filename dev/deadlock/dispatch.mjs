// Starts the deadlock-data workflow on GitHub, for a crontab on a machine that is always on.
// GitHub's own hourly schedule can stay silent for hours, so this is the dependable trigger.
//
//   node dev/deadlock/dispatch.mjs
//
// The token is a fine-grained GitHub token limited to this repository with
// "Actions: Read and write". It is read from GH_DISPATCH_TOKEN, or from the file
// ~/.deadlock-dispatch-token (chmod 600). It never goes into the repository.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const REPO = "Anemois/Anemois.github.io";
const WORKFLOW = "deadlock-data.yml";


function token() {

    if(process.env.GH_DISPATCH_TOKEN)
        return process.env.GH_DISPATCH_TOKEN.trim();
    const file = path.join(os.homedir(), ".deadlock-dispatch-token");
    return fs.existsSync(file) ? fs.readFileSync(file, "utf8").trim() : "";

}


const key = token();
if(!key) {

    console.error("No token: set GH_DISPATCH_TOKEN or write it to ~/.deadlock-dispatch-token");
    process.exit(1);

}
const res = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${WORKFLOW}/dispatches`, {
    method: "POST",
    headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${key}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "deadlock-data-dispatch",
    },
    body: JSON.stringify({ ref: "main" }),
});
// GitHub answers 204 with no body when the run is queued
if(res.status !== 204) {

    console.error(`GitHub refused: ${res.status} ${await res.text()}`);
    process.exit(1);

}
console.log(new Date().toISOString(), "deadlock-data started");
