// Each encounter loads one sheet per visible species. The tiles have extra
// room for an extended wing or weapon, around the original standing drawing.
export const FOE_COLS = 4;
export const foeSheet = art => art.battleSheet ?? art.image.replace(".webp", "-battle.webp");
const FRAME = {margin: .125, lead: .23};
const GREATSWORD = {margin: .25, lead: .43};
export const foeFrame = id => id === "knight" ? GREATSWORD : FRAME;

const clamp = n => Math.max(0, Math.min(1, n));
const ease = n => { const t = clamp(n); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// Windup is the visible anticipation on the battlefield, after any cut-in.
const CAST = {windup: .32, flight: .215, repeatFlight: .16, recovery: .21, step: 0, hop: 0, hover: 0};
const HOVER = {...CAST, step: 18, hop: 5, hover: 6};
const POUNCE = {...CAST, windup: .32, flight: .22, step: 69, hop: 27};
const HEAVY = {...CAST, windup: .39, flight: .25, recovery: .25};
const FLYING = {...HOVER, step: 46, hop: 13};
const PROFILES = {
    shroom: HEAVY, knight: HEAVY, automaton: HEAVY, tanuki: POUNCE, hound: POUNCE,
    cat: {...POUNCE, hover: 5}, tengu: FLYING, sprite: FLYING, moth: FLYING,
    ink: HOVER, page: HOVER, wisp: FLYING, jelly: HOVER, cherub: HOVER,
    oni: HOVER, mimic: HOVER, witch: CAST,
    kitsune: {...POUNCE, windup: .39, flight: .255, recovery: .27, step: 90, hop: 36},
    archivist: {...HOVER, windup: .41, flight: .26, recovery: .27},
    empress: {...CAST, windup: .41, flight: .26, recovery: .27}
};

export const foeTiming = id => PROFILES[id] ?? CAST;

// All species run one continuous take, with full extension at frame eight.
// For a flurry the arm recoils into the passing pose before the next release.
function drawing(t, contact, motion, timing){

    if(motion.windup) return Math.min(7, Math.floor(t * 8));
    if(!motion.last){
        if(contact < 0) return 8 + Math.min(2, Math.floor(t * 3));
        return 10 - Math.round(3 * clamp(contact / .11));
    }
    if(contact < 0) return 8 + Math.min(3, Math.floor(t * 4));
    return 12 + Math.min(3, Math.floor(contact / timing.recovery * 4));

}


export function enemyPose(id, key, motion, now, idleClock = now){

    const timing = foeTiming(id);
    const breath = Math.sin(idleClock * 2.05 + key * 1.7);
    const rest = {cel: 0, dx: 0, lift: timing.hover * (1 + breath * .45), lean: breath * .007};
    if(!motion || now < motion.start) return rest;

    const age = now - motion.start;
    const t = clamp(age / motion.flight);
    const from = motion.from;
    const contact = age - motion.flight;
    const cel = drawing(t, contact, motion, timing);
    if(motion.windup){
        const u = ease(t);
        const push = ease((t - .73) / .27);
        return {cel, dx: lerp(from.dx, 0, u) - timing.step * .4 * push,
            lift: lerp(from.lift, rest.lift, u) + timing.hop * .65 * push, lean: lerp(from.lean, -.014, u)};
    }

    // A flurry flexes the limb for the next stroke while the attacker keeps
    // its forward position. Only the final stroke brings it home.
    const travel = ease(t / .8);
    const landing = ease(contact / timing.recovery);
    const pullback = motion.last ? landing : .22 * ease(contact / .095);
    const reach = -timing.step;
    const distance = Math.abs(reach - from.dx);
    const arc = Math.sin(travel * Math.PI) * Math.min(timing.hop * .64, distance * .40);
    const back = motion.last ? Math.sin(landing * Math.PI) * timing.hop * .44 : 0;

    return {cel, dx: lerp(lerp(from.dx, reach, travel), 0, pullback),
        lift: lerp(from.lift, rest.lift, travel) + arc + back,
        lean: lerp(lerp(from.lean, -.025, travel), rest.lean, pullback)};

}
