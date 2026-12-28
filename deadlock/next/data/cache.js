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


const DAY = 86400000;

// Answers that hold for a day, like the usual buy times, kept inside a record that a store keeps:
// `book()` gives its {day, kept}, `save` writes the record
export function forTheDay({ book, save, clock = Date.now }) {

    const today = () => Math.floor(clock() / DAY);
    // today's answer under `key`, or undefined
    const known = (key) => (book().day === today() ? book().kept[key] : undefined);


    // `worth()`: whether the answer may be kept (not when a call failed on the way)
    async function live(key, question, worth = () => true) {

        const b = book();
        if(b.day !== today())
            Object.assign(b, { day: today(), kept: {} });
        const { kept } = b;
        if(key in kept)
            return kept[key];
        const got = await question();
        if(worth()) {

            kept[key] = got;
            save();

        }
        return got;

    }


    return { known, live };

}
