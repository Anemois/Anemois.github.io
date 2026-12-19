// Card effects in battle: brushstrokes in each card's style, drawn on the
// scene's canvas in design space. Attacks fly from the heroine's hand to
// each target (`cast`), each hit flares where it lands (`impact`), and
// skills and powers bloom round her instead. The rules decide who is hit,
// including each hit of a flurry or an Encore.

import {drawBossStroke} from "./boss-fx.js";
import {loadedArt} from "./art.js";
import {CARDS} from "./cards.js";
import {drawCardMotif} from "./icons.js";
import {HERO} from "./heroines.js";

export const IMPACT_SHEET = "art/effects/impacts.webp";
const ELEMENT_CELL = {veria: 0, akane: 1, shiro: 2, homura: 3};
const TAU = Math.PI * 2;

// Each card's style, with a weight that sets its sweep, how many strokes
// it throws and the size of its inkwork.
const STYLES = {
    vine: {thorn: 1, lash: 3, thousand: 5},
    needle: {dart: 2, sting: 1, shard: 3, bash: 5, chill: 2, snap: 4},
    veil: {kiss: 2, wilt: 3, mist: 5, ferment: 4, corrode: 5, headpat: 2},
    blade: {slash: 3, swift: 1, twin: 2, quick: 2, crescent: 5, flurry: 3, moon: 6, petalblade: 2},
    hail: {hail: 3, avalanche: 6, star: 2},
    flame: {spark: 1, fireball: 3, burst: 4, step: 2, firekiss: 3, burnout: 5, heatwave: 5, finale: 7},
    ward: {
        petal: 2, bramble: 4, mantle: 5, parry: 1, flow: 3, riposte: 2, wind: 4,
        frost: 2, wall: 5, iceberg: 6, crystal: 3, armor: 4, mirror: 3, glacier: 5,
        fan: 2, cinder: 4, cool: 3
    },
    bloom: {
        garden: 4, pollen: 2, overgrowth: 5, lotus: 6, rebirth: 3, dance: 4,
        permafrost: 4, dust: 5, winter: 6, phoenix: 6, aid: 2
    },
    orbit: {
        feint: 1, zanshin: 3, focus: 2, cuts: 6, mastery: 5, edge: 4, zero: 6,
        kindle: 2, lights: 4, encore: 3, crowd: 5, sun: 6, think: 1, cheer: 3,
        sugar: 4, dizzy: 2, heartache: 3
    }
};

// styles that bloom round the heroine instead of flying at a target
const SELF = ["ward", "bloom", "orbit"];

// the look of a card missing from STYLES, so a new card still shows something
const PLAIN = {style: "needle", weight: 2};

const PROFILES = new Map();
const glyphs = new Map();

for(const [style, cards] of Object.entries(STYLES))
    for(const [id, weight] of Object.entries(cards))
        PROFILES.set(id, {style, weight});

const clamp = n => Math.max(0, Math.min(1, n));

// eases in and out over 0..1
const smooth = n => clamp(n) ** 2 * (3 - 2 * clamp(n));

const profile = id => PROFILES.get(id) ?? PLAIN;
export const isSelfCast = id => SELF.includes(profile(id).style);


// the card's motif, drawn once on a small canvas and reused
function glyph(ctx, id, x, y, scale){

    if(!glyphs.has(id)){

        const image = document.createElement("canvas");
        const pen = image.getContext("2d");

        image.width = image.height = 144;
        pen.translate(72, 72);
        drawCardMotif(pen, CARDS[id]);
        glyphs.set(id, image);

    }

    const radius = 72 * scale;

    ctx.drawImage(glyphs.get(id), x - radius, y - radius, radius * 2, radius * 2);

}


// a tapered brushstroke, drawn back from its leading tip at (0, 0)
function brush(ctx, length, width, bend, colour){

    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-length * 0.42, bend - width, -length, bend);
    ctx.quadraticCurveTo(-length * 0.44, bend + width * 0.45, 0, 0);
    ctx.fill();

}


// a brushstroke with its tip at (x, y), pointing along `angle`
function flick(ctx, x, y, angle, length, width, bend, colour){

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    brush(ctx, length, width, bend, colour);
    ctx.restore();

}


// an attack on its way from the heroine to one target; t runs 0..1
function trail(ctx, effect, to, t){

    const {from, style, weight, colour, light} = effect;
    const travel = smooth(effect.age / effect.flight);
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const x = from.x + dx * travel;
    const y = from.y + dy * travel - 35 * Math.sin(travel * Math.PI);
    const angle = Math.atan2(dy, dx);

    ctx.globalAlpha *= clamp(t * 10) * clamp((1 - t) * 4);

    if(style === "vine"){

        // a whipping vine with thorns along it
        const wave = u => from.y + dy * u - Math.sin(u * TAU + t * 2) * Math.sin(u * Math.PI) * (35 + weight * 8);

        ctx.beginPath();
        ctx.moveTo(from.x, from.y);

        for(let i = 1; i <= 32; i++){

            const u = travel * i / 32;

            ctx.lineTo(from.x + dx * u, wave(u));

        }

        ctx.lineWidth = 7;
        ctx.strokeStyle = colour;
        ctx.stroke();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = light;
        ctx.stroke();

        for(let i = 1; i <= Math.floor(travel * 15); i++){

            const u = i / 16;

            flick(ctx, from.x + dx * u, wave(u), i % 2 ? 1 : -1, 19, 7, 5, light);

        }

    }
    else if(style === "blade"){

        // one wide slash that sweeps down as it flies
        const reach = 115 + weight * 17;
        const sweep = (1 - travel) * 0.95 - 0.5;

        flick(ctx, x + reach * 0.38, y - 20, angle + sweep, reach * 1.8, 25, 74, colour);
        flick(ctx, x + reach * 0.38, y - 20, angle + sweep, reach * 1.66, 7, 74, "#fff4df");

    }
    else if(style === "hail"){

        // shards falling on the target from up and to the left
        for(let i = 0; i < weight + 2; i++){

            const fall = travel ** (1 + (i % 3) * .28);
            const line = (i - (weight + 1) / 2) * 26;
            const sx = to.x + line - (1 - fall) * 115;
            const sy = to.y + Math.sin(i * 3) * 35 - (1 - fall) * (215 + i * 13);

            flick(ctx, sx, sy, 1.1, 65 + weight * 5, 18, 0, colour);
            flick(ctx, sx, sy, 1.1, 57, 6, 0, light);

        }

    }
    else if(style === "veil"){

        // a spreading cloud of mist
        for(let i = 0; i < weight + 5; i++){

            const a = i * 2.4 + travel * 2;
            const spread = 14 + 64 * travel;
            const px = x + Math.cos(a) * spread;
            const py = y + Math.sin(a) * spread * 0.65;

            ctx.fillStyle = colour + "43";
            ctx.beginPath();
            ctx.arc(px, py, 12 + 20 * travel, 0, TAU);
            ctx.fill();
            flick(ctx, px, py, a, 22, 9, 5, light);

        }

    }
    else if(style === "flame"){

        // licking tongues of fire with a white-hot tip
        for(let i = 0; i < 3 + weight; i++){

            const offset = Math.sin(i * 2.4 + travel * 6);

            flick(ctx, x - i * 3, y + offset * (7 + weight), angle, 62 + weight * 14 + i * 3, 20 + weight * 3, offset * 44, i % 2 ? "#ff683a" : colour);

        }

        flick(ctx, x + 6, y, angle, 72, 22, -4, "#fff1ac");
        drawFirebird(ctx, x, y, 48 + weight * 8, travel * TAU);

    }
    else{

        // a plain dart of ink
        flick(ctx, x, y, angle, 100 + weight * 11, 18 + weight, 4, colour);
        flick(ctx, x, y, angle, 82 + weight * 9, 6, 2, light);

    }

}


// The two paper wings pivot along the same crease in the hand and in flight.
export function drawFirebird(ctx, x, y, span, phase){

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(span / 80, span / 80);
    ctx.strokeStyle = "#fff4a5";
    ctx.lineWidth = 1.1;
    ctx.lineJoin = "round";

    function fold(colour, ax, ay, bx, by, cx, cy){

        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.lineTo(cx, cy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

    }

    const lift = Math.sin(phase);
    const tip = -22 - 19 * lift;
    fold("#ff862e", -6, 5, 22, tip, 7, 7);
    fold("#ffc247", -7, 4, -43, -3, -13, 12);
    fold("#ff6924", -17, 2, 14, -3, 3, 13);
    fold("#ffad38", 3, 13, 18, -16, 23, -10);
    fold("#ffdc62", 18, -16, 37, -11, 23, -10);
    fold("#ff8d24", -15, 5, -37, tip, 3, 4);
    fold("#ffce49", -37, tip, -9, tip * .48, 3, 4);
    ctx.restore();

}


// Plum petals and ice drift past one another, behind and in front of the sleeves.
export function drawFrostOrbit(ctx, x, ground, height, time, front){

    ctx.save();
    ctx.translate(x, ground - height * .54);
    ctx.rotate(-.21);
    const start = front ? 0 : Math.PI;
    const radius = height * .32;

    ctx.strokeStyle = "#a5f6f478";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, radius * .19, 0, start, start + Math.PI);
    ctx.stroke();

    for(let i = 0; i < 6; i++){

        const angle = time * .78 + i * TAU / 6;
        const depth = Math.sin(angle);
        if((depth >= 0) !== front) continue;

        const px = Math.cos(angle) * radius;
        const py = depth * radius * .19 + 5 * Math.sin(3 * angle + time);
        const length = 7 + 2 * Math.sin(angle * 3 + time);

        if(i % 2){

            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(angle + .7 * Math.sin(2 * time + i));
            ctx.fillStyle = "#dc3a54";
            ctx.strokeStyle = "#ffbc9f";
            ctx.lineWidth = .9;
            ctx.beginPath();
            ctx.moveTo(0, length);
            ctx.bezierCurveTo(-10, 0, -6, -12, 0, -6);
            ctx.bezierCurveTo(6, -12, 10, 0, 0, length);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
            continue;

        }
        ctx.fillStyle = "#c9ffff";
        ctx.beginPath();
        ctx.moveTo(px, py - length);
        ctx.lineTo(px + 3, py);
        ctx.lineTo(px, py + length);
        ctx.lineTo(px - 3, py);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

    }

    ctx.restore();

}


// a skill or power blooming round the heroine at `anchor`; t runs 0..1
function aura(ctx, effect, anchor, t){

    const {style, weight, colour, light} = effect;
    const rise = smooth(effect.age / effect.flight);
    const radius = (55 + weight * 7) * (0.5 + rise * 0.5);

    ctx.translate(anchor.x, anchor.y);
    ctx.globalAlpha *= clamp(t * 9) * clamp((1 - t) * 3);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = light;

    if(style === "ward"){

        const hero = CARDS[effect.id].hero;

        // Align each ward with the prop in the casting pose.
        if(hero === "shiro")
            ctx.translate(73, -50);
        else if(hero === "homura")
            ctx.translate(33, -85);
        else if(hero === "veria")
            ctx.translate(61, -78);
        else
            ctx.translate(65, 10);

        ctx.scale(0.74, 1.12);

        if(hero === "shiro"){

            // Six petals of ice open from the seal between Shiro's palms.
            for(let i = 0; i < 6; i++){

                ctx.save();
                ctx.rotate(i * TAU / 6 + .28 * rise);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.quadraticCurveTo(-radius * .50, -radius * .51, 0, -radius);
                ctx.quadraticCurveTo(radius * .50, -radius * .51, 0, 0);
                ctx.fillStyle = i % 2 ? "#7edfea79" : "#b8fdff45";
                ctx.fill();
                ctx.stroke();
                ctx.restore();

            }

        }
        else if(hero === "homura"){

            // fan ribs unfold from a shared hinge
            for(let i = -3; i <= 3; i++){

                const a = -Math.PI / 2 + i * 0.34 * rise;

                flick(ctx, Math.cos(a) * radius, 55 + Math.sin(a) * radius, a, radius, 12, 9, i % 2 ? colour : light);

            }

        }

        // the shield's rim: arcs drawn round, and leaves along them
        for(let i = 0; i < 3; i++){

            ctx.beginPath();
            ctx.ellipse(0, 0, radius + i * 10, radius + i * 10, -0.15, -1.6, -1.6 + rise * 3.3);
            ctx.stroke();

        }

        for(let i = 0; i < 5 + weight; i++){

            const a = -1.42 + i * 2.84 / (weight + 4);

            flick(ctx, Math.cos(a) * radius, Math.sin(a) * radius, a, 30, 9, 7, colour);

        }

    }
    else{

        // slow petals for bloom, a fast spinning ring for the rest
        const bloom = style === "bloom";

        for(let i = 0; i < 4 + weight; i++){

            const a = i * TAU / (4 + weight) + t * (bloom ? 0.55 : 2.2);

            flick(ctx, Math.cos(a) * radius, Math.sin(a) * radius, a + (bloom ? 0 : 1.3), radius * (bloom ? 0.74 : 0.52), 13 + weight, 11, colour);

        }

        ctx.beginPath();
        ctx.ellipse(0, 0, radius * 1.13, radius * 1.13, 0, t * 2.2, t * 2.2 + rise * 5.6);
        ctx.stroke();

    }

    glyph(ctx, effect.id, 0, -t * 9, 0.5 + rise * 0.24);

}


// where a hit lands: a flare in the card's style and its motif; t runs 0..1
function contact(ctx, effect, t){

    const {to, style, weight, colour, light, angle} = effect;
    const spread = 12 + Math.sqrt(t) * (50 + weight * 7);

    ctx.translate(to.x, to.y);
    ctx.globalAlpha *= 1 - t;

    if(style === "blade"){

        // a cut across the target
        const width = 75 + weight * 9 + t * 40;

        ctx.save();
        ctx.rotate(-0.8 + Math.sin(angle) * 0.65);
        flick(ctx, width, 0, 0, width * 2, 18 * (1 - t), -18, colour);
        flick(ctx, width, 0, 0, width * 2, 6 * (1 - t), -18, light);
        ctx.restore();

    }
    else if(style === "flame" || style === "veil"){

        // a soft burst of light
        const radius = spread * 1.4;
        const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);

        glow.addColorStop(0, light);
        glow.addColorStop(0.3, colour + "ab");
        glow.addColorStop(1, colour + "00");
        ctx.fillStyle = glow;
        ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

    }

    // splinters flying outward
    for(let i = 0; i < 5 + weight; i++){

        const a = i * TAU / (5 + weight) + angle;

        flick(ctx, Math.cos(a) * spread, Math.sin(a) * spread, a, 12 + weight * 4, 4 + weight, 3, i % 2 ? colour : light);

    }

    const cell = ELEMENT_CELL[CARDS[effect.id].hero];
    const sheet = cell === undefined ? null : loadedArt(IMPACT_SHEET);
    if(sheet){
        const side = sheet.naturalWidth / 2;
        const radius = (59 + weight * 8) * (.48 + .70 * smooth(t * 3) + .14 * t);
        ctx.rotate(Math.sin(angle) * .23 + t * .13);
        ctx.globalCompositeOperation = "source-over";
        ctx.drawImage(sheet, cell % 2 * side, Math.floor(cell / 2) * side, side, side,
            -radius, -radius, radius * 2, radius * 2);
    }
    else
        glyph(ctx, effect.id, 0, -t * 14, .56 + Math.sin(t * Math.PI) * .24);

}


// Pages lift from the heroine's hands when a skill card is cast.
function leafThrough(ctx, effect){
    const t = clamp(effect.age / (effect.flight + .04));
    if(t >= 1) return;
    ctx.save();
    ctx.translate(effect.from.x, effect.from.y);
    ctx.globalAlpha *= Math.sin(t * Math.PI) * .88;
    for(let i = -2; i <= 2; i++){
        ctx.save();
        ctx.rotate(i * (.13 + .22 * t));
        const height = 24 + 40 * t;
        ctx.fillStyle = i % 2 ? effect.light : "#fff1c9";
        ctx.beginPath();
        ctx.moveTo(0, 3);
        ctx.quadraticCurveTo(-12, -height * .58, -10, -height);
        ctx.lineTo(7, -height - 3);
        ctx.quadraticCurveTo(7, -height * .43, 0, 3);
        ctx.fill();
        ctx.restore();
    }
    ctx.restore();
}


export function createCardFX(){

    const active = [];
    let serial = 0;


    function add(id, duration, extra){

        const hero = HERO[CARDS[id].hero];

        active.push({
            id, ...profile(id), duration,
            colour: hero?.colour ?? "#d783aa",
            light: hero?.glow ?? "#ffe8be",
            ...extra
        });

    }


    // A card is played: it flies from the heroine's hand at its targets, or
    // blooms round her centre (skills, powers, cards with no target).
    function cast(id, from, centre, targets, flight, start){

        const self = isSelfCast(id) || !targets.length;

        add(id, self ? .47 : flight + .045, {from, centre, targets, self, flight, start});

    }


    // one hit of a card lands at `to`; each gets its own angle
    function impact(id, to, start){

        add(id, 0.34, {to, start, angle: ++serial * 2.4});

    }


    function incoming(from, to, flight, start, boss, colour){
        active.push({from, targets: [to], flight, start, boss, angle: ++serial * 2.4, duration: flight + (boss ? .16 : .035),
            style: "blade", weight: 2, colour, light: "#ffe3c3"});
    }


    function draw(ctx, now){

        for(let i = active.length - 1; i >= 0; i--){

            active[i].age = Math.max(0, now - active[i].start);

            if(active[i].age >= active[i].duration)
                active.splice(i, 1);

        }

        for(const effect of active){

            if(now < effect.start) continue;
            const t = effect.age / effect.duration;

            ctx.save();
            ctx.globalCompositeOperation = "screen";

            if(effect.from && effect.id && CARDS[effect.id].type === "skill")
                leafThrough(ctx, effect);

            if(effect.boss)
                drawBossStroke(ctx, effect);
            else if(effect.to)
                contact(ctx, effect, t);
            else if(effect.self)
                aura(ctx, effect, effect.centre, t);
            else{

                for(const target of effect.targets){

                    ctx.save();
                    trail(ctx, effect, target, t);
                    ctx.restore();

                }

            }

            ctx.restore();

        }

    }


    return {clear: () => active.length = 0, cast, incoming, impact, draw};

}
