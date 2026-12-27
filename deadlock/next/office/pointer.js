// The mouse and touch on the room: what a click points at, a press that finishes a move, and the
// pointer over a lead on the board, which lifts it.

import * as THREE from "../../../lib/three.js";


// `targets`: name -> object (cabinet, desk, board); `pick(name)`: a click chose it, where a lead on
// the board comes as "lead:<id>"; `hover(id)`: the lead under the mouse changed (null for none)
export function attachPointer(canvas, {camera, walker, render, targets, pick, hover, busy, finish}) {

    const ray = new THREE.Raycaster();

    // the thing under the pointer; leads count only while the camera rests at the board
    function under(x, y) {

        const r = canvas.getBoundingClientRect();
        ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1), camera);
        const hit = ray.intersectObjects(Object.values(targets), true)[0];
        if(!hit)
            return null;
        if(walker.state.place === "board" && !walker.state.move)
            for(let o = hit.object; o; o = o.parent)
                if(o.userData.lead)
                    return "lead:" + o.userData.lead;
        for(let o = hit.object; o; o = o.parent)
            for(const [name, t] of Object.entries(targets))
                if(o === t)
                    return name;
        return null;

    }

    // a press during a move finishes it and does nothing else
    let swallow = false;
    canvas.addEventListener("pointerdown", (e) => {

        if(walker.state.move || busy?.()) {

            if(finish)
                finish();
            else
                walker.finish();
            render();
            e.preventDefault();
            swallow = true;

        }

    });
    canvas.addEventListener("click", (e) => {

        if(swallow) {

            swallow = false;
            return;

        }
        const name = under(e.clientX, e.clientY);
        if(name)
            pick(name);

    });

    // a mouse over a lead lifts it; moving off it drops it. A lead is asked again on every move,
    // since a label under the same lead may have dropped it in between.
    let pointed = null;
    const point = (id) => {

        if(id || pointed)
            hover(id);
        pointed = id;

    };
    canvas.addEventListener("pointermove", (e) => {

        if(e.pointerType !== "mouse" || walker.state.move)
            return;
        const name = under(e.clientX, e.clientY);
        const id = name?.startsWith("lead:") ? name.slice(5) : null;
        canvas.style.cursor = id || (name && name !== walker.state.place && name !== "board") ? "pointer" : "";
        point(id);

    });
    canvas.addEventListener("pointerleave", () => point(null));

}
