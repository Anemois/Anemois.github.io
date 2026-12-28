// The deadlock-api.com client: GET with query parameters, and GraphQL. Busy answers (429, 503,
// 520 and up) and dropped connections are retried with a wait; any other failure throws an
// ApiError that says the status, so a caller can tell "the API failed" from "nothing found".
// No DOM: runs in the browser and in Node 18+.

export const API = "https://api.deadlock-api.com";

const DAY = 86400;


// The start of the day `days` ago, for the times in addresses: cut to the second, no cache would ever
// see the same address twice.
export const daysAgo = (days, now = Date.now() / 1000) => (Math.floor(now / DAY) - days) * DAY;


// {a: {gte: 1}, b: ["x"]} -> GraphQL text; queries are written out in full, without variables
export function literal(v) {

    if(Array.isArray(v))
        return "[" + v.map(literal).join(",") + "]";
    if(v && typeof v === "object")
        return "{" + Object.entries(v).map(([k, x]) => k + ":" + literal(x)).join(",") + "}";
    return JSON.stringify(v);

}


const wait = (ms) => new Promise((r) => setTimeout(r, ms));


export class ApiError extends Error {

    constructor(message, { status = 0, path = "" } = {}) {

        super(message);
        this.name = "ApiError";
        this.status = status; // 0 when the server never answered
        this.path = path;

    }

}


// { a: 1, ids: [2, 3], order: { each: [4, 5] }, gone: null } -> "a=1&ids=2%2C3&order=4&order=5"
// A plain list is one comma list; { each } repeats the parameter (item_order needs that).
export function query(params = {}) {

    const q = new URLSearchParams();
    for(const [key, value] of Object.entries(params)) {

        if(value === undefined || value === null || value === "")
            continue;
        if(value.each)
            value.each.forEach((x) => q.append(key, String(x)));
        else
            q.set(key, Array.isArray(value) ? value.join(",") : String(value));

    }
    return q.toString();

}


// Too many calls at once, a full queue, or the proxy in front timing out: worth waiting and trying again.
const busy = (status) => status === 429 || status === 503 || status >= 520;


export function makeClient({ base = API, fetchImpl = globalThis.fetch, log = () => {}, apiKey, tries = 5, pause = wait } = {}) {

    let calls = 0;

    async function request(path, init = {}) {

        const headers = { accept: "application/json", ...init.headers };
        if(apiKey)
            headers["X-API-Key"] = apiKey;
        for(let attempt = 0; ; attempt++) {

            calls++;
            let res;
            try {

                res = await fetchImpl(base + path, { ...init, headers });

            }
            catch(err) {

                if(attempt >= tries)
                    throw new ApiError(`No answer for ${path}: ${err.message || err}`, { path });
                await pause(1000 * 2 ** attempt);
                continue;

            }
            if(res.ok)
                return res.json();
            if(busy(res.status) && attempt < tries) {

                const seconds = Number(res.headers?.get?.("retry-after")) || 2 ** attempt;
                log(`  ${res.status} on ${path.slice(0, 60)}… retrying in ${seconds}s`);
                await pause(seconds * 1000);
                continue;

            }
            const body = await res.text().catch(() => "");
            throw new ApiError(`HTTP ${res.status} for ${path}: ${body.slice(0, 300)}`, { status: res.status, path });

        }

    }


    const get = (path, params) => {

        const q = query(params);
        return request(path + (q ? "?" + q : ""));

    };


    // Sent as plain text, which the API reads just as well: a browser asks another site for permission
    // before it posts JSON to it, one more trip there and back in front of every first question
    let type = "text/plain";
    async function gql(text, variables = {}) {

        const ask = () => request("/v1/graphql", { method: "POST", headers: { "content-type": type }, body: JSON.stringify({ query: text, variables }) });
        const r = await ask().catch((e) => {

            if(e.status !== 415)
                throw e;
            type = "application/json";
            return ask();

        });
        if(r.errors?.length)
            throw new ApiError("GraphQL: " + r.errors.map((e) => e.message).join("; "), { status: 200, path: "/v1/graphql" });
        return r.data;

    }


    return { get, gql, calls: () => calls };

}
