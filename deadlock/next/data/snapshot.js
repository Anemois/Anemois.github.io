// The snapshot: every hero, item and pro number, compiled each hour by GitHub Actions onto the
// deadlock-data branch. The newest of the hourly file and a copy next to the page is used, whatever its
// age: an old one is shown at once and says how old it is (asof.js). The page never compiles its own.
// No DOM: the browser passes in fetch, Node passes fakes.

// The same address every time, so an unchanged file is answered with "nothing new" instead of sent
// again. GitHub's own cache keeps it 5 minutes at most.
export const HOURLY = "https://raw.githubusercontent.com/Anemois/Anemois.github.io/deadlock-data/snapshot.json";


const newest = (list) => list.filter(Boolean).reduce((best, s) => (!best || s.generated_at > best.generated_at ? s : best), null);


// Every url at once, so a missing one costs no extra wait. -> { snapshot or null, problems }
export async function loadSnapshot({ urls, fetchImpl = globalThis.fetch }) {

    const problems = [];
    const got = await Promise.all(urls.map(async (url) => {

        try {

            const res = await fetchImpl(url, { cache: "no-cache" });
            if(!res.ok)
                throw new Error("HTTP " + res.status);
            const s = await res.json();
            if(!s?.generated_at || !s.assets)
                throw new Error("not a snapshot");
            return s;

        }
        catch(err) {

            problems.push(`No snapshot at ${url.split("?")[0]} (${err.message || err}).`);
            return null;

        }

    }));
    return { snapshot: newest(got), problems };

}
