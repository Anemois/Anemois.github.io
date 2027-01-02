// Where everybody was: match_paths (Valve's CMsgMatchPlayerPathsData) lined up with the clock. One
// sample every interval_s, with the position in steps between that path's own smallest and largest x
// and y, the health, and combat_type (what the hero was hitting).

// timings tried when a path doesn't run at the nominal pace from 0:00
const PACE = { from: 0.9, to: 1.1, step: 0.0025 };
const SHIFT_MAX = 900; // samples a path may be shifted either way
const MOVE_MIN = 3, MOVE_SHARE = 0.6; // deaths a timing other than nominal must line up: this many, and this share
const LEAVE_WINDOW = 300; // abandon_match_time_s is set when a reconnect window of about this long runs out


// The samples where health first reads 0: a flag per sample, and their numbers.
function dropsOf(health) {

    const flag = new Uint8Array(health.length + 2), list = [];
    for(let i = 1; i < health.length; i++)
        if(health[i - 1] > 0 && !(health[i] > 0)) {

            flag[i] = 1;
            list.push(i);

        }
    return { flag, list };

}


// The timing that lines most of a hero's deaths up with drops to 0 health: sample = pace / step x t + shift.
// A death at t shows as a drop on the first sample after it: 2 points there, 1 for a sample off. Ties
// go to the timing nearest nominal.
function timingOf(health, deaths, step) {

    const { flag, list } = dropsOf(health);
    // null as soon as it can't reach `least` points any more: most of the thousands tried end after two deaths
    const fit = (pace, shift, least = 0) => {

        const a = pace / step;
        let score = 0, matched = 0, could = deaths.length * 2;
        for(const t of deaths) {

            const r = Math.floor(a * t + shift) + 1;
            const points = flag[r] ? 2 : flag[r - 1] || flag[r + 1] ? 1 : 0;
            score += points;
            matched += points > 0;
            could += points - 2;
            if(could < least)
                return null;

        }
        return { pace, shift, score, matched };

    };
    const off = (x) => Math.abs(x.pace - 1) * 100 + Math.abs(x.shift) / 1000;
    const nominal = fit(1, 0);
    // another timing has to line up more deaths than this one, and enough of them: where it can't, none is tried
    const open = list.length && deaths.length > nominal.matched && deaths.length >= MOVE_MIN;
    let best = nominal;
    for(let k = 0; open && PACE.from + k * PACE.step <= PACE.to + 1e-9; k++) {

        const pace = PACE.from + k * PACE.step, a = pace / step;
        for(const t of deaths)
            for(const i of list) {

                const shift = Math.ceil(i - 1 - a * t); // puts this death's drop exactly on sample i
                if(Math.abs(shift) > SHIFT_MAX)
                    continue;
                const x = fit(pace, shift, best.score);
                if(x && (x.score > best.score || (x.score === best.score && off(x) < off(best))))
                    best = x;

            }

    }
    // Half the deaths lined up is enough for the documented timing. Leaving it takes more, since among
    // this many timings two deaths can line up by chance.
    const moved = best !== nominal && best.matched > nominal.matched && best.matched >= MOVE_MIN && best.matched >= Math.ceil(deaths.length * MOVE_SHARE);
    const use = moved ? best : nominal;
    return { pace: use.pace, shift: use.shift, matched: use.matched, nominal: !moved, ok: deaths.length < 2 || moved || nominal.matched * 2 >= deaths.length };

}


// The same, kept with the path: the analysis and the map table ask for it, and both again once the typical players are in
const timed = new WeakMap();
function timingFor(path, health, deaths, step) {

    const of = `${step} ${deaths}`, had = timed.get(path);
    if(had?.of === of)
        return had.timing;
    const timing = timingOf(health, deaths, step);
    timed.set(path, { of, timing });
    return timing;

}


// Every path with its timing: slot -> {pace, shift, matched, deaths, nominal, ok, index(t), time(i),
// alive(i), path}, or null without paths. Samples carry no times and are only nominally interval_s apart,
// so each path is timed by its own deaths. When those say its timing can't be trusted (2 or more deaths,
// no timing lines up half of them), ok is false and the path gives no positions at all.
export function tracksOf(mp, players = []) {

    const paths = Array.isArray(mp?.paths) ? mp.paths : [], step = Number(mp?.interval_s) || 0;
    if(!paths.length || !step)
        return null;
    const deathsBy = new Map(players.map((p) => [p.player_slot, (p.deaths || []).filter((d) => !d.rough).map((d) => d.t)]));
    return new Map(paths.map((path) => {

        const health = Array.isArray(path.health) ? path.health : null, deaths = deathsBy.get(path.player_slot) || [];
        const timing = health && deaths.length ? timingFor(path, health, deaths, step) : { pace: 1, shift: 0, matched: null, nominal: true, ok: true };
        const a = timing.pace / step;
        return [path.player_slot, {
            ...timing, deaths: deaths.length, path,
            // the sample at moment t (-1 outside the path), and the moment of sample i
            index: (t) => {

                const i = Math.round(a * t + timing.shift);
                return timing.ok && i >= 0 ? i : -1;

            },
            time: (i) => (i - timing.shift) / a,
            alive: (i) => !health || health[i] > 0,
        }];

    }));

}


// (path, i) => the position of sample i in game units, or null; none at 0 health, when the data says 0, 0.
export function placer(mp, tracks) {

    const rx = Number(mp?.x_resolution) || 0, ry = Number(mp?.y_resolution) || 0;
    if(!rx || !ry || !tracks)
        return null;
    return (path, i) => {

        if(!Array.isArray(path?.x_pos) || !Array.isArray(path.y_pos) || i < 0 || i >= path.x_pos.length || i >= path.y_pos.length || !tracks.get(path.player_slot).alive(i))
            return null;
        return { x: path.x_min + (path.x_pos[i] / rx) * (path.x_max - path.x_min), y: path.y_min + (path.y_pos[i] / ry) * (path.y_max - path.y_min) };

    };

}


// (slot, t) => {x, y} in game units, or null: where a hero stood. Null without paths.
export function pathsOf(mp, players = [], tracks = tracksOf(mp, players)) {

    const place = placer(mp, tracks);
    return place && ((slot, t) => {

        const k = tracks.get(slot);
        if(!k)
            return null;
        // at a death the nearest sample can be the first one at 0 health: the one before is where they fell
        const i = k.index(t);
        return place(k.path, i > 0 && !k.alive(i) && k.alive(i - 1) ? i - 1 : i);

    });

}


// Valve's ECombatType, as a number or its name: out of combat, hitting heroes, troopers and structures, or neutrals.
const COMBAT = ["out", "heroes", "npc", "neutral"];
export function combatKind(v) {

    if(typeof v === "number")
        return COMBAT[v] || "out";
    const s = String(v);
    return /EnemyNPC/i.test(s) ? "npc" : /Neutral/i.test(s) ? "neutral" : /Player/i.test(s) ? "heroes" : "out";

}


// (slot, t) => what the hero was hitting at t; null without combat_type and at 0 health.
export function combatOf(tracks) {

    return (slot, t) => {

        const k = tracks?.get(slot), types = k?.path.combat_type;
        if(!Array.isArray(types))
            return null;
        const i = k.index(t);
        return i >= 0 && i < types.length && k.alive(i) ? combatKind(types[i]) : null;

    };

}


// What a hero did over a stretch, a look a second at combat_type: {seen (seconds known), heroes (the share
// spent hitting heroes), doing (what they did most, or null)}.
export function doingIn(combat, slot, from, to) {

    const n = { out: 0, heroes: 0, npc: 0, neutral: 0 };
    let seen = 0;
    for(let t = Math.max(0, from); t <= to; t++) {

        const kind = combat(slot, t);
        if(kind) {

            n[kind]++;
            seen++;

        }

    }
    return { seen, heroes: seen ? n.heroes / seen : 0, doing: seen ? Object.entries(n).sort((a, b) => b[1] - a[1])[0][0] : null };

}


// When a player who left was last in the match, or null for one who stayed. A path stops when its
// player disconnects: its end, when trusted and not after the abandon time, else 300 s before that time.
export function goneAt(p, tracks) {

    const abandoned = Number(p.abandon_match_time_s) || 0;
    if(!abandoned)
        return null;
    const k = tracks?.get(p.player_slot), n = Math.min(k?.path?.x_pos?.length ?? 0, k?.path?.y_pos?.length ?? Infinity);
    const end = k?.ok && n ? k.time(n - 1) : null;
    return Math.round(Math.max(0, end != null && end <= abandoned + 5 ? end : abandoned - LEAVE_WINDOW));

}
