// How old the hourly numbers are, in the corner of every place that shows them. Players and matches are
// asked live, so nothing is said there; nor for a ladder or the patches while the small files have none.

const HOURLY_PLACES = ["", "heroes", "hero", "matches", "items", "item", "pro"];
const SOMETIMES = { leaderboard: (S) => S?.ladders, patches: (S) => S?.patches };
const OLD_S = 2 * 3600;


// 14:20 for the visitor; with the date when it wasn't today, and with the age once it is over two hours
export function asOf(t, now = Date.now() / 1000) {

    const at = new Date(t * 1000), age = now - t;
    const day = at.toDateString() === new Date(now * 1000).toDateString() ? "" : at.toLocaleDateString("en", { month: "short", day: "numeric" }) + " ";
    const time = at.toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    const ago = age < OLD_S ? "" : age < 48 * 3600 ? `, ${Math.floor(age / 3600)} h ago` : `, ${Math.floor(age / 86400)} days ago`;
    return `as of ${day}${time}${ago}`;

}


// keeps `el` true for the address and the numbers in hand; call the answer after either changed
export function showAge(el, caseFile) {

    const say = () => {

        const { t, S } = caseFile.here(), place = location.hash.replace(/^#\/?/, "").split(/[/?]/)[0];
        const here = HOURLY_PLACES.includes(place) || SOMETIMES[place]?.(S);
        el.hidden = !t || !here;
        el.textContent = t ? asOf(t) : "";

    };
    window.addEventListener("hashchange", say);
    // the age counts on while the page stays open
    setInterval(say, 60000);
    return say;

}
