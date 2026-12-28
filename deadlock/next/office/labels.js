// The labels under the leads on the board: real links lined up with each paper, so they stay sharp,
// read out to a screen reader and take Tab. Pointing at or focusing a label lifts its lead in the
// room, and a lead lifted in the room lights its label. They show only while the camera rests at
// the board.

import { boardShape } from "./stations/board.js";


// `nav`: the element to fill; `leads`: LEADS from leads.js; `follow(lead)`: what following a lead
// does when it walks to a place in the room
export function createLabels(nav, office, leads, follow) {

    const links = new Map();
    for(const lead of leads) {

        const a = document.createElement("a");
        a.href = lead.href;
        a.className = "lead-label";
        a.dataset.lead = lead.id;
        a.innerHTML = `<b>${lead.label}</b><span>${lead.hint}</span>`;
        const on = () => office.hover(lead.id);
        const off = () => office.info.lead === lead.id && office.hover(null);
        a.addEventListener("pointerenter", on);
        a.addEventListener("focus", on);
        a.addEventListener("pointerleave", () => document.activeElement !== a && off());
        a.addEventListener("blur", off);
        if(lead.place)
            a.addEventListener("click", (e) => {

                e.preventDefault();
                follow(lead);

            });
        nav.appendChild(a);
        links.set(lead.id, a);

    }

    office.onHover = (id) => {

        for(const [key, a] of links)
            a.classList.toggle("lit", key === id);

    };

    // after every frame: line each label up under its lead, or hide them all away from the board
    let shown = null;
    office.onDraw = () => {

        const here = office.info.place === "board" && !office.info.moving;
        if(here !== shown) {

            shown = here;
            nav.classList.toggle("away", !here);

        }
        if(!here)
            return;
        const spots = office.leadSpots();
        const metre = spots[0]?.metre || 300;
        // labels scale with the board; on a small board the hint under the name is left out
        // (a phone's standing board has the room for both, over two columns)
        const tall = boardShape(innerWidth / innerHeight) === "tall";
        nav.style.setProperty("--label-size", `${(tall ? Math.max(13.8, Math.min(18, metre * 0.066)) : Math.max(10.5, Math.min(17, metre * 0.05))).toFixed(1)}px`);
        nav.style.setProperty("--label-width", `${Math.round(metre * (tall ? 0.74 : 0.62))}px`);
        nav.classList.toggle("small", !tall && metre < 210);
        for(const s of spots) {

            const a = links.get(s.id);
            a.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translateX(-50%) rotate(${(-s.tilt * 0.6).toFixed(3)}rad)`;

        }

    };

}
