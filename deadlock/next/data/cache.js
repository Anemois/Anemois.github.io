// A cache for live API calls, kept while the page is open: asking twice for the same thing waits
// for the first answer instead of calling again. A failed call is forgotten, so a later visit
// tries again. No DOM.

export function makeCache() {

    const kept = new Map();


    function live(key, fn) {

        if(!kept.has(key)) {

            const answer = Promise.resolve().then(fn);
            answer.catch(() => kept.get(key) === answer && kept.delete(key));
            kept.set(key, answer);

        }
        return kept.get(key);

    }


    return { live, forget: (key) => kept.delete(key), has: (key) => kept.has(key) };

}
