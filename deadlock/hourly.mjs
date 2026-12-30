// Keeps the hourly data job hourly (.github/workflows/deadlock-data.yml). GitHub's own schedule skips
// hours, so each run starts the next one, after a wait that costs nothing: the wait timer of the
// environment "hourly" (repository Settings, Environments). Without that timer nothing is chained and
// the schedule is all there is.
//
//   node deadlock/hourly.mjs decide    first job: is it time to compile, and may a next run follow?
//   node deadlock/hourly.mjs next      last job, after the wait: start the next run
//
// A chain that runs in circles would be the worst mistake here, so each of these alone stops it:
//   - no next run without a wait timer of at least MIN_WAIT minutes,
//   - `next` measures the wait itself and starts nothing if it was shorter,
//   - `next` leaves it to a newer run when one is still going, so two chains become one,
//   - data younger than FRESH minutes is not compiled again,
//   - a wait timer or a list of runs that can't be read starts nothing.
// The rules are plain functions; dev/deadlock/hourly.mjs tests them, and this file against a fake GitHub.

import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const FRESH = 40, MIN_WAIT = 45;
const ENVIRONMENT = "hourly", WORKFLOW = "deadlock-data.yml", BRANCH = "main";
const SETUP = "To make the job hourly: Settings, Environments, New environment, name it hourly, tick Wait timer, 55 minutes, save.";


// `age`: minutes since the data was published, null when there is none or it couldn't be read;
// `timer`: the environment's wait in minutes, null without one; `others`: how many other runs are still
// going, null when unknown; `branch`: the branch this run is on. -> { run, chain, why }
export function decide({ age, timer, others, branch }) {

    const run = !(age !== null && age >= 0 && age < FRESH);
    const what = run ? "Compiling." : `The data is ${Math.round(age)} minutes old: nothing to compile.`;
    const stop = (why) => ({ run, chain: false, why: `${what} ${why}` });
    if(branch !== BRANCH)
        return stop(`No next run: only ${BRANCH} starts one.`);
    if(timer === null)
        return stop(`No next run: the environment "${ENVIRONMENT}" has no wait timer. ${SETUP}`);
    if(timer < MIN_WAIT)
        return stop(`No next run: the wait timer is ${timer} minutes, under ${MIN_WAIT}. ${SETUP}`);
    // fresh data came from a run that is waiting to start the next one; only if none is, this one does
    if(!run && others !== 0)
        return stop("Another run starts the next one.");
    return { run, chain: true, why: `${what} The next run starts in ${timer} minutes.` };

}


// `waited`: minutes since this run decided; `newer`: how many later runs are still going (null: unknown)
export function mayStart({ waited, newer, branch }) {

    if(branch !== BRANCH)
        return { go: false, why: `Nothing started: only ${BRANCH} starts a next run.` };
    if(!(waited >= MIN_WAIT))
        return { go: false, why: `Nothing started: this run waited ${Math.round(waited)} minutes, not ${MIN_WAIT} or more.` };
    if(newer !== 0)
        return { go: false, why: newer === null ? "Nothing started: GitHub's list of runs didn't come." : "Nothing started: a newer run is going and starts the next one." };
    return { go: true, why: "Starting the next run." };

}


// ------------------------------------------------------------ asking GitHub

const env = process.env;
const now = () => Number(env.HOURLY_NOW) || Date.now() / 1000; // HOURLY_NOW: the test's clock


async function github(path, body) {

    const res = await fetch(`${env.GITHUB_API_URL || "https://api.github.com"}/repos/${env.GITHUB_REPOSITORY}/${path}`, {
        method: body ? "POST" : "GET", body: body && JSON.stringify(body), signal: AbortSignal.timeout(20000),
        headers: { accept: "application/vnd.github+json", authorization: `Bearer ${env.GITHUB_TOKEN}`, "x-github-api-version": "2022-11-28" },
    });
    if(!res.ok)
        throw new Error(`${res.status} for ${path}`);
    return res.status === 204 ? null : res.json();

}


// the answer, or null (said in the log) when it didn't come
const ask = (path, read) => github(path).then(read).catch((err) => (console.log(`Not read: ${err.message}`), null));


const publishedAt = () => ask("commits/deadlock-data", (c) => Date.parse(c.commit.committer.date) / 1000 || null);
const waitTimer = () => ask(`environments/${ENVIRONMENT}`, (e) => e.protection_rules.find((r) => r.type === "wait_timer")?.wait_timer ?? null);


// the runs of this workflow that aren't over, this one left out
const going = () => ask(`actions/workflows/${WORKFLOW}/runs?per_page=30`,
    (r) => r.workflow_runs.filter((x) => x.status !== "completed" && x.id !== Number(env.GITHUB_RUN_ID)));


function tell(outputs, why) {

    console.log(`::notice title=Hourly data::${why}`);
    if(env.GITHUB_OUTPUT)
        appendFileSync(env.GITHUB_OUTPUT, Object.entries(outputs).map(([k, v]) => `${k}=${v}\n`).join(""));

}


async function main(command) {

    const branch = env.GITHUB_REF_NAME;
    if(command === "decide") {

        const [at, timer, runs] = await Promise.all([publishedAt(), waitTimer(), going()]);
        const d = decide({ age: at === null ? null : (now() - at) / 60, timer, others: runs && runs.length, branch });
        return tell({ run: d.run ? "yes" : "no", chain: d.chain ? "yes" : "no", at: Math.floor(now()) }, d.why);

    }
    if(command !== "next")
        throw new Error("say decide or next");
    const runs = await going();
    const s = mayStart({ waited: (now() - Number(env.DECIDED_AT || NaN)) / 60, newer: runs && runs.filter((x) => x.run_number > Number(env.GITHUB_RUN_NUMBER)).length, branch });
    if(s.go)
        await github(`actions/workflows/${WORKFLOW}/dispatches`, { ref: BRANCH });
    tell({}, s.why);

}


if(process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
    await main(process.argv[2]);
