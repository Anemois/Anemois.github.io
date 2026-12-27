// The camera's places and the walk between them. A place is a function of the screen's aspect
// that returns where the eye is, where it looks and its field of view. A move follows a curve
// through the spot where a person would stand near each place, turning the head a little ahead of
// the feet, so it feels like crossing the room rather than sliding.

import * as THREE from "../../../lib/three.js";

const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const easeSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;


// where a camera at `look`, seen along `dir` (from the eye toward the look point), must stand so a
// w by h rectangle around the look point fills the view at this aspect
export function fit(look, dir, w, h, fov, aspect) {

    const t = Math.tan(THREE.MathUtils.degToRad(fov) / 2);
    const dist = Math.max(h / 2 / t, w / 2 / (t * aspect));
    return {pos: look.clone().addScaledVector(dir, -dist), look: look.clone(), fov};

}


// `views`: name -> (aspect) => {pos, look, fov}; `stands`: name -> where you stand to use it.
// `near`: name -> the place it is a close-up of (the open drawer of the cabinet); a move between a
// place and its close-up is a lean, with no steps back to where you stand.
// Returns the controller the room drives every frame while a move runs.
export function createWalker(camera, views, stands, near = {}) {

    // `look`: the point the eyes are on right now, which a move carries from place to place
    const state = {place: null, move: null, look: new THREE.Vector3()};

    // put the camera exactly at a place
    function snap(name, aspect) {

        const v = views[name](aspect);
        camera.position.copy(v.pos);
        camera.fov = v.fov;
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
        camera.lookAt(v.look);
        state.look.copy(v.look);
        state.place = name;
        state.move = null;

    }


    // start walking from wherever the camera is now (at rest or halfway) to `name`
    function walk(name, aspect) {

        const v = views[name](aspect);
        const from = camera.position.clone();
        const points = [from];
        // leaving a place at rest: step back to where you stood first
        const lean = (near[name] || name) === (near[state.place] || state.place);
        const leaving = !lean && !state.move && state.place && stands[near[state.place] || state.place];
        if(leaving && leaving.distanceTo(from) > 0.3)
            points.push(leaving.clone());
        if(!lean && stands[name] && stands[name].distanceTo(v.pos) > 0.3 && stands[name].distanceTo(from) > 0.3)
            points.push(stands[name].clone());
        points.push(v.pos.clone());
        const path = points.length > 2 ? new THREE.CatmullRomCurve3(points, false, "centripetal") : null;
        const length = path ? path.getLength() : from.distanceTo(v.pos);
        state.move = {
            to: name, view: v, path, from,
            q1: lookQuat(v.pos, v.look),
            look0: state.look.clone(),
            fov0: camera.fov,
            time: 0,
            // 0.7 s for a lean, up to 1.2 s to cross the room
            duration: Math.min(1.2, 0.7 + length * 0.09),
            steps: Math.max(1, Math.round(length / 0.75)),
        };
        state.place = name;

    }


    // advance the move by dt seconds; true while it is still running
    function step(dt) {

        const m = state.move;
        if(!m)
            return false;
        m.time = Math.min(m.duration, m.time + dt);
        const t = m.time / m.duration;
        const k = ease(t);
        if(m.path)
            camera.position.copy(m.path.getPoint(k));
        else
            camera.position.lerpVectors(m.from, m.view.pos, k);
        // a light step in the walk, fading out at both ends
        camera.position.y += Math.sin(Math.PI * t) * Math.abs(Math.sin(Math.PI * m.steps * k)) * 0.018;
        // the eyes move from the old thing to the new one a little ahead of the feet, so you look
        // at where you're going (and the horizon never tilts)
        state.look.lerpVectors(m.look0, m.view.look, easeSine(Math.min(1, t * 1.6)));
        camera.lookAt(state.look);
        camera.fov = m.fov0 + (m.view.fov - m.fov0) * k;
        camera.updateProjectionMatrix();
        if(t >= 1) {

            state.move = null;
            camera.position.copy(m.view.pos);
            camera.quaternion.copy(m.q1);
            state.look.copy(m.view.look);
            return false;

        }
        return true;

    }


    // finish the running move at once
    function finish() {

        if(state.move)
            step(state.move.duration);

    }

    return {state, snap, walk, step, finish};

}


// the rotation of a camera at `pos` looking at `look`
function lookQuat(pos, look) {

    const o = new THREE.PerspectiveCamera();
    o.position.copy(pos);
    o.lookAt(look);
    return o.quaternion.clone();

}
