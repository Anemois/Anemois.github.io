// Side-view animation, in the 352-unit coordinates of the character drawings.
// The pelvis carries the spine, the shoulders carry the elbows and wrists.
// Knees are solved from the hips and planted ankles, never animated separately.
export const STEP_HOME = .46;
export const FOLLOW = .255;
export const STRIKE_HOLD = .095;
export const UNIT = 352;
const RAD = Math.PI / 180;
const clamp = t => Math.max(0, Math.min(1, t));
const ease = t => clamp(t) ** 2 * (3 - 2 * clamp(t));
const mix = (a, b, t) => a + (b - a) * t;

// Keys: hip shift x/y, spine tilt, striking arm/forearm/hand angles,
// free arm/forearm angles, trailing cloth, head pitch, front foot step.
// Angles are absolute, clockwise from the direction of attack.
const RIG = {
    veria: {
        hip: [175, 172], neck: [159, 79], back: [116, 318], front: [220, 318],
        arm: [40, 42], leg: [79, 76], width: 15, period: 3.55,
        rest:    [0, 0, 0, 85, -44, -22, 72, 22, 0, 0, 0],
        coil:    [-14, 11, -8, 104, -44, -64, 42, -48, -7, 4, 0],
        drive:   [1, 9, 5, 76, -62, -38, 95, 28, -2, 1, 7],
        strike:  [19, 12, 21, 6, -8, -7, 131, 63, 14, 2, 24],
        through: [21, 15, 23, 13, 1, 17, 124, 49, 20, 4, 24],
        guard:   [-5, 8, -5, 68, -64, -75, 41, 8, 8, 5, 0]
    },
    shiro: {
        hip: [193, 181], neck: [188, 83], back: [159, 315], front: [191, 329],
        arm: [44, 47], leg: [75, 74], width: 14, period: 4.15,
        rest:    [0, 0, 0, 79, -56, -75, 65, 68, 0, 0, 0],
        coil:    [-11, 8, -5, 87, -62, -88, 35, 5, -5, 5, 0],
        drive:   [0, 9, 2, 67, -52, -63, 67, 22, 1, 2, 13],
        strike:  [14, 11, 11, 2, -9, -4, 108, 41, 15, -2, 31],
        through: [16, 12, 13, 9, -3, 3, 99, 49, 22, 0, 31],
        guard:   [-2, 6, -2, 51, -74, -36, 43, -4, 9, 6, 0]
    },
    homura: {
        hip: [167, 167], neck: [166, 90], back: [122, 320], front: [222, 320],
        arm: [39, 43], leg: [81, 80], width: 19, period: 2.8,
        rest:    [0, 0, 0, 57, -58, -16, 122, 21, 0, 0, 0],
        coil:    [-19, 17, -15, 36, -89, -109, 52, -18, -12, 8, 0],
        drive:   [-1, 9, 9, 8, -72, -75, 107, 47, -3, 1, 14],
        strike:  [25, 14, 22, -26, -10, 9, 153, 139, 24, -4, 41],
        through: [29, 19, 26, -2, 12, 38, 163, 118, 31, 4, 41],
        guard:   [-7, 10, -6, 31, -86, -86, 66, -19, 13, 4, 0]
    },
    akane: {
        hip: [173, 217], neck: [174, 136], back: [59, 320], front: [286, 320],
        arm: [40, 42], leg: [83, 82], width: 19, period: 2.55,
        // Last channel: 0 seated in the scabbard, 1 tip clear, 2 free swing.
        rest:    [0, 0, 0, 91, 16, 166, 132, 95, 0, 0, 0, 0],
        coil:    [-25, 20, 14, 115, 18, 170, 136, 101, -6, 10, 0, 0],
        drive:   [5, 22, 31, 121, 14, 170, 145, 105, 20, 5, 3, 0],
        draw:    [20, 21, 39, 76, 3, 166, 151, 113, 34, 3, 8, 1],
        low:     [28, 17, 36, 43, 8, 79, 155, 116, 38, 3, 9, 2],
        strike:  [33, 13, 31, 13, -12, 5, 158, 119, 41, 0, 9, 2],
        through: [30, 4, 15, -23, -50, -73, 143, 125, 29, -6, 9, 2],
        guard:   [-11, 12, -9, 57, -44, 146, 70, -16, 12, 9, 0, 0]
    }
};


export function offset(point, x, y, degrees = 0){

    const sin = Math.sin(degrees * RAD);
    const cos = Math.cos(degrees * RAD);
    return [point[0] + x * cos - y * sin, point[1] + x * sin + y * cos];

}


function leg(rig, hip, ankle, rear = false){

    const [a, b] = rig.leg;
    const dx = ankle[0] - hip[0], dy = ankle[1] - hip[1];
    const d = Math.hypot(dx, dy);
    const along = (d * d + a * a - b * b) / (2 * d);
    const bend = (rear && rig === RIG.akane ? -.44 : 1) * Math.sqrt(Math.max(0, a * a - along * along));
    return {hip, ankle, knee: [hip[0] + (along * dx + bend * dy) / d, hip[1] + (along * dy - bend * dx) / d]};

}


function arm(rig, shoulder, upper, lower){

    const elbow = offset(shoulder, rig.arm[0], 0, upper);
    return {shoulder, elbow, wrist: offset(elbow, rig.arm[1], 0, lower)};

}


// The left hand pulls the saya back while the sword hand draws forward.
// Constrain both to the same axis until the tip clears the mouth. The
// apparent blade length changes as the swing turns towards the camera.
function katana(lead, free, angle, draw){

    const open = ease(draw - 1);
    const axis = draw <= 1 ? angle : 166 + Math.sin((angle - 166) * RAD) * (1 - open) / RAD;
    const grip = offset(lead.wrist, 28 + 65 * clamp(draw), 0, axis);
    free.wrist = grip.map((v, i) => mix(v, free.wrist[i], open));
    const [x, y] = free.shoulder;
    const dx = free.wrist[0] - x, dy = free.wrist[1] - y;
    const d = Math.max(1, Math.hypot(dx, dy));
    const bend = Math.sqrt(Math.max(0, 41 ** 2 - d ** 2 / 4));
    free.elbow = [x + dx / 2 + dy * bend / d, y + dy / 2 - dx * bend / d];
    const mouth = offset(free.wrist, -12, 0, axis);
    const projected = 1 - .41 * Math.max(0, Math.sin(angle * RAD)) ** 2;
    const length = mix(16 + 65 * clamp(draw), 143 * projected, open);
    const tip = offset(lead.wrist, length, -12 * open, angle);
    return {tip, mouth, axis, length, open, glint: Math.sin(Math.PI * clamp(draw))};

}


function skeleton(id, keys, breath, phase){

    const r = RIG[id];
    const [x, y, tilt, upper, lower, angle, other, elbow, drag, pitch, step] = keys;
    const hip = offset(r.hip, x, y);
    const neck = offset(hip, r.neck[0] - r.hip[0], r.neck[1] - r.hip[1] - breath, tilt);
    const side = id === "homura" ? 1 : -1;
    const lead = arm(r, offset(neck, side * r.width, 15, tilt), upper, lower);
    const free = arm(r, offset(neck, -side * r.width, 15, tilt), other, elbow);
    const lift = step ? 9 * Math.sin(Math.PI * clamp(step / r.strike[10])) : 0;
    const front = leg(r, offset(hip, 14, 0), offset(r.front, step, -lift));
    const back = leg(r, offset(hip, -14, 0), r.back, true);
    const sword = id === "akane" ? katana(lead, free, angle, keys[11]) : null;
    const tip = sword?.tip ?? offset(lead.wrist, 27, 0, angle);
    return {hip, neck, front, back, lead, free, tip, sword, angle, tilt, drag, pitch, phase};

}


function between(a, b, t){

    return a.map((value, i) => mix(value, b[i], t));

}


// Cubic interpolation through the poses. Tangents vanish on direction changes,
// so a wrist can pass through a key at speed without overshooting a joint.
function curve(t, times, poses){

    let i = 0;
    while(i < times.length - 2 && t > times[i + 1]) i++;
    const span = times[i + 1] - times[i];
    const u = clamp((t - times[i]) / span);
    const slope = (j, k) => {

        if(!j || j === times.length - 1) return 0;
        const a = (poses[j][k] - poses[j - 1][k]) / (times[j] - times[j - 1]);
        const b = (poses[j + 1][k] - poses[j][k]) / (times[j + 1] - times[j]);
        return a * b > 0 ? 2 * a * b / (a + b) : 0;

    };
    return poses[i].map((v, k) => mix(v, poses[i + 1][k], ease(u))
        + span * u * (1 - u) * ((1 - u) * slope(i, k) - u * slope(i + 1, k)));

}


// Swing through the damage beat. Repeated strokes alternate high and low
// without sheathing or retreating until the last hit.
function drawCut(r, start, age, flight, last, rest){

    const hit = age - flight;
    const follow = STRIKE_HOLD;
    const repeat = start[11] > 1.9;
    const descending = repeat && start[5] < 0;
    const finish = descending ? r.low : r.through;
    if(hit < follow){

        if(repeat)
            return curve(age, [0, flight, flight + follow], [start, r.strike, finish]);
        return curve(age, [0, .38 * flight, .62 * flight, .78 * flight, flight, flight + follow],
            [start, r.drive, r.draw, r.low, r.strike, finish]);

    }
    if(!last) return finish;

    // Turn the spine of the sword back to the mouth on the return step.
    const back = (hit - follow) / STEP_HOME;
    const turn = [-2, -6, 6, 46, -6, descending ? 124 : -137, 132, 109, -17, -3, 3, 2];
    const seat = [-8, 9, 8, 58, -3, 166, 141, 111, -7, 4, 0, 1];
    if(back < .58){

        if(!descending) seat[5] -= 360;
        return curve(back, [0, .3, .58], [finish, turn, seat]);

    }
    return between(seat, rest, ease((back - .58) / .42));

}


export function fighterPose(action, now, id, idleClock = now){

    const r = RIG[id];
    const phase = idleClock * 2 * Math.PI / r.period;
    const wave = delay => Math.sin(phase - delay);
    const rest = r.rest.slice();
    rest[0] += 2.6 * wave(0);
    rest[1] -= 1.6 * wave(.63);
    rest[2] += 1.3 * wave(.9);
    rest[3] += 3.2 * wave(1.3);
    rest[4] -= 4.6 * wave(1.7);
    rest[5] += 3.1 * wave(2);
    rest[6] += 2 * wave(.7);
    rest[7] -= 2.8 * wave(1.1);
    rest[8] += 3 * wave(1.7);
    rest[9] += 1.7 * wave(1.05);
    // A slower weight shift keeps the breath and the guard out of lockstep.
    const shift = Math.sin(phase / 2);
    rest[0] += shift * (id === "akane" ? 5 : 2.2);
    rest[2] -= shift * 1.4;
    rest[4] += shift * 3.5;
    rest[9] += shift * 1.1;
    const idle = {keys: rest, dx: 0, dy: 0, familiar: 1, settled: true};
    const p = action && now >= action.start ? perform(r, action, now - action.start, idle) : idle;
    p.body = skeleton(id, p.keys, 1.6 * wave(.75) * p.familiar, phase);
    return p;

}


function perform(r, action, age, idle){

    const {kind, from, flight, last, reach} = action;
    const start = from.keys;
    const rest = idle.keys;
    const p = {dx: 0, dy: 0, familiar: 0};
    if(kind === "prepare"){

        const t = clamp(age / action.duration);
        const u = ease(t);
        p.dx = from.dx * (1 - u);
        p.dy = from.dy * (1 - u);
        p.familiar = from.familiar * (1 - u);
        if(action.guard || action.melee)
            p.keys = between(start, action.guard ? r.guard : r.coil, u);
        else
            p.keys = curve(t, [0, .48, .73, 1], [start, r.coil, r.drive, r.strike]);

    }
    else if(kind === "hurt" || kind === "brace"){

        const t = age / (kind === "hurt" ? .39 : .32);
        if(t >= 1) return idle;
        const impact = r.guard.slice();
        if(kind === "hurt"){

            impact[0] = -14;
            impact[1] = 15;
            impact[2] = -17;
            impact[9] = -11;

        }
        p.keys = curve(t, [0, .24, 1], [start, impact, rest]);
        p.familiar = mix(from.familiar, 1, ease(t));
        p.dx = from.dx * (1 - ease(t));
        p.dy = from.dy * (1 - ease(t));

    }
    else if(action.melee){

        const hit = age - flight;
        const t = clamp(age / flight);
        const home = last ? clamp((hit - STRIKE_HOLD) / STEP_HOME) : 0;
        if(last && home >= 1) return idle;
        const dash = ease((t - .04) / .61);
        const retreat = ease((home - .08) / .8);
        p.dx = mix(from.dx, reach, dash) * (1 - retreat);
        p.dy = -Math.sin(Math.PI * dash) * Math.min(45, Math.abs(reach - from.dx) * .095)
            - Math.sin(Math.PI * retreat) * Math.min(52, reach * .11);
        p.keys = drawCut(r, start, age, flight, last, rest);
        p.familiar = ease(home);

    }
    else{

        const hit = age - flight;
        if(last && hit >= FOLLOW) return idle;
        if(kind === "cast")
            p.keys = between(start, rest, ease((age - flight * .36) / (flight * .64 + FOLLOW)));
        else if(!last)
            p.keys = curve(age / (flight + .14), [0, .22, .75, 1], [start, r.through, r.drive, r.strike]);
        else
            p.keys = curve(age / (flight + FOLLOW), [0, .18, .4, .81, 1],
                [start, r.through, between(r.strike, r.through, .6), between(r.rest, r.coil, .24), rest]);
        p.familiar = last ? ease(hit / FOLLOW) : 0;

    }
    return p;

}
