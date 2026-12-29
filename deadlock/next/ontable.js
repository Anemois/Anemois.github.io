// What the pages of the map table share (table.js: a plan; matchplay.js: a match), and the wanted wall (ladder.js) with them: the page says where its map
// lies, the room (godot/stations/) has the table under it, and on a walk tells where the map is to be seen. Without a room, or before it, the map is simply there.

import { layOn } from "./lay.js";
import { placeFromHash } from "./address.js";


// `root`: the page, `map`: the map on it, or whatever else lies flat at `place`; `is`: the word for it on the line to the room (bridge.js); `rested`: called
// when it lies still
export function onTable(root, map, { is = "map", place = "table", rested = () => {} } = {}) {

    let here = false, room = null;

    const tell = () => map.offsetWidth && room?.(is, { at: [map.offsetLeft / innerWidth, map.offsetTop / innerHeight, map.offsetWidth / innerWidth, map.offsetHeight / innerHeight].map((v) => +v.toFixed(5)) });
    addEventListener("resize", () => here && tell());

    function lay(m) {

        // (the other page has the table)
        if(!here && root.classList.contains("gone"))
            return;
        // the camera has left
        if(!m.at)
            return here || root.classList.add("gone");
        const flat = m.rest && m.at.length > 0;
        root.classList.toggle("bent", !flat);
        if(flat) {

            map.classList.remove("laid");
            map.style.transform = "";
            requestAnimationFrame(rested);

        }
        else
            layOn(map, m.at);

    }


    return {
        lay, tell,
        get here() {

            return here;

        },
        // the room is there (`word`: tells it something), or is gone again (null)
        room(word) {

            room = word;
            if(!word)
                lay({ at: [0], rest: true });
            else if(here)
                tell();

        },
        // the address leads here; says whether it did so already
        enter() {

            const was = here;
            here = true;
            root.inert = false;
            root.classList.remove("away", "gone");
            // on a walk it is seen once the room says where
            if(!was)
                root.classList.toggle("bent", !!room && document.body.dataset.at !== place);
            return was;

        },
        leave() {

            here = false;
            if(root.contains(document.activeElement))
                document.activeElement.blur();
            root.inert = true;
            root.classList.add("away");
            // without a room there is no walk to be seen on, and from one map to the other none either
            root.classList.toggle("gone", !room || placeFromHash() === place);

        },
    };

}
