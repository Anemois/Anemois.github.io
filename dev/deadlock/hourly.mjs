// The hourly data job's timing (deadlock/hourly.mjs and .github/workflows/deadlock-data.yml), without GitHub:
//   - the rules one by one: no environment, no wait timer, a short one, fresh data, two chains, ...
//   - the script itself against a fake GitHub that answers like the real one, fails, or says nothing,
//   - weeks of runs on a clock of their own, with a schedule that skips hours and compiles that fail:
//     as many runs as hours and hardly more, never more than one chain for long, and never a dead one,
//   - what the workflow file must say for all that to hold.
//
//   node dev/deadlock/hourly.mjs

import { spawn } from "node:child_process";
import fs from "node:fs";
import { createServer } from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { decide, mayStart, FRESH, MIN_WAIT } from "../../deadlock/hourly.mjs";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
let failed = 0;
const expect = (ok, what) => ok || (failed++, console.error("FAIL " + what));


// ------------------------------------------------------------ the rules

{

    const base = { age: 70, timer: 55, others: 0, branch: "main" };
    const RULES = [
        ["old data", {}, true, true],
        ["no environment, or one without a timer", { timer: null }, true, false],
        ["a wait timer of 5 minutes", { timer: 5 }, true, false],
        ["another branch", { branch: "claude-auto" }, true, false],
        ["fresh data, a chain is waiting", { age: 10, others: 1 }, false, false],
        ["fresh data, no chain (the button was pressed)", { age: 10 }, false, true],
        ["fresh data, runs unknown", { age: 10, others: null }, false, false],
        ["fresh data, no timer", { age: 10, timer: null }, false, false],
        ["no data yet", { age: null }, true, true],
        ["data from the future", { age: -500 }, true, true],
        ["old data beside another chain", { others: 1 }, true, true],
    ];
    for(const [name, over, run, chain] of RULES) {

        const d = decide({ ...base, ...over });
        expect(d.run === run && d.chain === chain, `decide, ${name}: run ${d.run}, chain ${d.chain}`);

    }
    const wait = { waited: 56, newer: 0, branch: "main" };
    for(const [name, over, go] of [["after the wait", {}, true], ["the wait didn't happen", { waited: 0.5 }, false], ["no time known", { waited: NaN }, false],
        ["a newer run is going", { newer: 1 }, false], ["runs unknown", { newer: null }, false], ["another branch", { branch: "x" }, false]])
        expect(mayStart({ ...wait, ...over }).go === go, `next, ${name}: ${!go}`);
    console.log(`rules: ${RULES.length + 6} cases`);

}


// ------------------------------------------------------------ the script against a fake GitHub

{

    const NOW = 1800000000;
    let G = null, started = [], asked = [];
    const server = createServer((req, res) => {

        const url = req.url.replace("/repos/o/r/", "");
        asked.push(req.method + " " + url);
        const say = (status, body) => (res.writeHead(status, { "content-type": "application/json" }), res.end(body === undefined ? "" : JSON.stringify(body)));
        if(G.down)
            return say(500, { message: "down" });
        if(url === "commits/deadlock-data")
            return G.age === null ? say(422, { message: "No commit found" }) : say(200, { commit: { committer: { date: new Date((NOW - G.age * 60) * 1000).toISOString() } } });
        if(url === "environments/hourly")
            return G.rules ? say(200, { name: "hourly", protection_rules: G.rules }) : say(404, { message: "Not Found" });
        if(url.startsWith("actions/workflows/deadlock-data.yml/runs"))
            return G.noRuns ? say(403, { message: "Resource not accessible by integration" }) : say(200, { total_count: G.runs.length, workflow_runs: G.runs });
        if(url === "actions/workflows/deadlock-data.yml/dispatches" && req.method === "POST") {

            let body = "";
            req.on("data", (d) => (body += d)).on("end", () => (started.push(JSON.parse(body)), G.newer ? say(200, { workflow_run_id: 1 }) : say(204)));
            return;

        }
        say(404, {});

    });
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hourly-"));
    const me = { id: 100, run_number: 50, status: "in_progress" };

    async function run(command, over, env = {}) {

        G = { age: 70, rules: [{ type: "branch_policy" }, { type: "wait_timer", wait_timer: 55 }], runs: [me, { id: 99, run_number: 49, status: "completed" }], ...over };
        started = [];
        asked = [];
        const out = path.join(dir, "out");
        fs.writeFileSync(out, "");
        const child = spawn(process.execPath, [path.join(site, "deadlock/hourly.mjs"), command], { env: {
            PATH: process.env.PATH, GITHUB_API_URL: `http://127.0.0.1:${server.address().port}`, GITHUB_REPOSITORY: "o/r", GITHUB_TOKEN: "t", GITHUB_REF_NAME: "main",
            GITHUB_RUN_ID: "100", GITHUB_RUN_NUMBER: "50", GITHUB_OUTPUT: out, HOURLY_NOW: String(NOW), DECIDED_AT: String(NOW - 56 * 60), ...env } });
        let text = "";
        child.stdout.on("data", (d) => (text += d));
        child.stderr.on("data", (d) => (text += d));
        const code = await new Promise((r) => child.on("close", r));
        return { code, text, out: Object.fromEntries(fs.readFileSync(out, "utf8").split("\n").filter(Boolean).map((l) => l.split("="))) };

    }

    const DECIDE = [
        ["an ordinary hour", {}, "yes", "yes"],
        ["no environment", { rules: null }, "yes", "no"],
        ["an environment without a timer", { rules: [] }, "yes", "no"],
        ["fresh data beside a waiting run", { age: 12, runs: [me, { id: 98, run_number: 48, status: "waiting" }] }, "no", "no"],
        ["fresh data, no chain", { age: 12 }, "no", "yes"],
        ["the first run ever", { age: null }, "yes", "yes"],
        ["the list of runs is refused", { noRuns: true }, "yes", "yes"],
        ["GitHub's API is down", { down: true }, "yes", "no"],
    ];
    for(const [name, over, compile, chain] of DECIDE) {

        const r = await run("decide", over);
        expect(r.code === 0 && r.out.run === compile && r.out.chain === chain && Number(r.out.at) === NOW, `script decide, ${name}: ${JSON.stringify(r)}`);
        expect(!started.length, `script decide, ${name}: started a run`);

    }
    const noted = await run("decide", { rules: null });
    expect(/Settings, Environments/.test(noted.text), "script decide: the log doesn't say how to set the timer");

    const NEXT = [
        ["after the wait", {}, {}, 1],
        ["after the wait, today's kind of answer", { newer: true }, {}, 1],
        ["no wait happened", {}, { DECIDED_AT: String(NOW - 30) }, 0],
        ["no time handed over", {}, { DECIDED_AT: "" }, 0],
        ["a newer run is waiting", { runs: [me, { id: 101, run_number: 51, status: "waiting" }] }, {}, 0],
        ["an older run is still going", { runs: [me, { id: 98, run_number: 48, status: "waiting" }] }, {}, 1],
        ["the list of runs is refused", { noRuns: true }, {}, 0],
        ["another branch", {}, { GITHUB_REF_NAME: "claude-auto" }, 0],
    ];
    for(const [name, over, env, n] of NEXT) {

        const r = await run("next", over, env);
        expect(r.code === 0 && started.length === n && started.every((s) => s.ref === "main"), `script next, ${name}: ${started.length} started, ${r.text}`);

    }
    server.close();
    fs.rmSync(dir, { recursive: true });
    console.log(`script: ${DECIDE.length + NEXT.length} cases against a fake GitHub`);

}


// ------------------------------------------------------------ weeks of it
// Two runs that start in the same minute both compile, one after the other: `twice` counts them.

// a run: decide, compile (0.7 min), wait, next. `merges`: whether GitHub's concurrency group cancels an
// older waiting `next`: its documentation doesn't say that it does so for a job held by a wait timer
function weeks({ days = 21, timer = 55, fails = () => false, merges = true, seed = 1, extra = [] }) {

    let s = seed * 7919, n = 0, published = -300, most = 0;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const live = new Set(), compiles = [], starts = [], events = [];
    const at = (t, what) => events.push({ t, what });
    const start = (t) => {

        const me = { no: ++n };
        starts.push(t);
        live.add(me);
        const d = decide({ age: t - published, timer, others: live.size - 1, branch: "main" });
        const done = t + 0.3 + (d.run ? 0.7 : 0);
        if(d.run) {

            compiles.push(t);
            if(!fails(t))
                at(done, () => (published = done));

        }
        at(done, () => {

            if(!d.chain)
                return live.delete(me);
            me.waits = true;
            if(merges)
                [...live].filter((x) => x.waits && x !== me).forEach((x) => (x.gone = true, live.delete(x)));
            most = Math.max(most, [...live].filter((x) => x.waits).length);
            // an environment without a timer holds nothing back
            at(done + (timer || 0) + 0.2, () => {

                if(me.gone)
                    return;
                const go = mayStart({ waited: done + (timer || 0) + 0.2 - t, newer: [...live].filter((x) => x.no > me.no).length, branch: "main" }).go;
                live.delete(me);
                if(go)
                    at(done + (timer || 0) + 0.4, () => start(done + (timer || 0) + 0.4));

            });

        });

    };
    // GitHub's own schedule as measured: every 3 to 10 hours
    for(let t = 0; t < days * 1440; t += 170 + rnd() * 430)
        at(t, () => start(t));
    for(const t of extra)
        at(t, () => start(t));
    while(events.length) {

        events.sort((a, b) => a.t - b.t);
        const e = events.shift();
        if(e.t > days * 1440)
            break;
        e.what();

    }
    const gaps = compiles.slice(1).map((t, i) => t - compiles[i]);
    return { starts: starts.length, compiles: compiles.length, twice: gaps.filter((g) => g < FRESH).length, longest: Math.max(...gaps), most, waiting: live.size };

}
{

    const HOURS = 21 * 24;
    for(let seed = 1; seed <= 20; seed++)
        for(const merges of [true, false]) {

            const plain = weeks({ seed, merges });
            expect(plain.longest < 75 && plain.twice <= 6 && plain.compiles <= HOURS * 1.2 && plain.most <= 2, `weeks, merges ${merges}, seed ${seed}: ${JSON.stringify(plain)}`);
            // the API is down for good: nothing is ever fresh, and chains must still not pile up
            const down = weeks({ seed, merges, fails: () => true });
            expect(down.starts <= HOURS * 1.4 && down.most <= 2 && down.longest < 75, `weeks of failed compiles, merges ${merges}, seed ${seed}: ${JSON.stringify(down)}`);
            // the button pressed five times in a minute, twice
            const pressed = weeks({ seed, merges, extra: [100, 100.2, 100.4, 100.6, 100.8, 5000, 5000.2, 5000.4, 5000.6, 5000.8] });
            expect(pressed.starts <= HOURS * 1.2 + 20 && pressed.waiting <= 2, `weeks with an impatient owner, merges ${merges}, seed ${seed}: ${JSON.stringify(pressed)}`);

        }
    for(const timer of [null, 1, 30]) {

        const bare = weeks({ timer });
        expect(bare.starts < 21 * 24 / 2.8 + 2, `weeks with a wait timer of ${timer}: ${bare.starts} runs, more than the schedule's own`);

    }
    console.log(`weeks: ${JSON.stringify(weeks({}))}`);

}


// ------------------------------------------------------------ the workflow file

{

    const yml = fs.readFileSync(path.join(site, ".github/workflows/deadlock-data.yml"), "utf8").replace(/\s+#.*$/gm, "");
    const [head, jobs] = yml.split(/^jobs:$/m), parts = jobs.split(/^ {2}(?=\w+:$)/m).slice(1);
    const [first, work, next] = parts;
    expect(parts.length === 3, "workflow: the three jobs aren't there");
    expect(/^permissions: \{\}$/m.test(head) && !/^concurrency:/m.test(head), "workflow: rights or concurrency for the whole workflow");
    expect(/actions: read/.test(first) && !/write/.test(first), "workflow: decide may only read");
    expect(/contents: write/.test(work) && !/actions:/.test(work) && /needs\.decide\.outputs\.run == 'yes'/.test(work), "workflow: compile's rights or condition");
    expect(/actions: write/.test(next) && /contents: read/.test(next) && !/contents: write/.test(next), "workflow: next's rights");
    expect(/name: hourly/.test(next) && /!cancelled\(\) && needs\.decide\.outputs\.chain == 'yes'/.test(next) && /cancel-in-progress: true/.test(next), "workflow: next's environment, condition or concurrency");
    expect(MIN_WAIT > FRESH, "after the shortest wait the data would still count as fresh");
    console.log("workflow: three jobs, each with its own rights");

}

if(failed)
    process.exit(1);
console.log("hourly: all good");
