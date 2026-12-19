// Little pictures: the art window on every card (a motif glowing out of
// the dark in its heroine's colours), and the emoji used for statuses,
// intents and map rooms. Card art is drawn once per card and kept as a data
// URL for CSS.

import {mix} from "../../lib/fx.js";
import {HERO} from "./heroines.js";

const W = 200;
const H = 128;
const INK = "#2a1a2e";

const cache = new Map();


// which motif each card's `icon` shows
const MOTIF = {
    thorn: "thorn", petal: "flower", kiss: "heart", dart: "dart", bramble: "thorn", whip: "thorn",
    sting: "dart", wilt: "leaf", mist: "cloud", flask: "flask", garden: "flower", pollen: "sparkle",
    mantle: "shield", corrode: "drop", vine: "leaf", lotus: "lotus", thorns: "thorn", rebirth: "drop",
    slash: "slash", parry: "blade", swift: "slash", twin: "slash", quick: "blade", flow: "wind",
    crescent: "moon", feint: "wind", riposte: "blade", dance: "petals", flurry: "slash", zanshin: "blade",
    wind: "wind", focus: "star", moon: "moon", cuts: "petals", mastery: "blade", edge: "blade", petalblade: "petals",
    shard: "crystal", shield: "shield", wall: "crystal", bash: "burst", iceberg: "crystal", chill: "snow",
    hail: "snow", crystal: "crystal", snap: "snow", permafrost: "snow", armor: "shield", mirror: "crystal",
    heart: "heart", avalanche: "crystal", zero: "snow", dust: "sparkle", winter: "snow",
    spark: "sparkle", fan: "fan", fireball: "flame", burst: "burst", kindle: "flame", cinder: "shield",
    step: "note", cool: "drop", firekiss: "heart", lights: "star", burnout: "flame", encore: "mic",
    heatwave: "flame", crowd: "note", phoenix: "flame", sun: "sun", finale: "star",
    think: "book", star: "star", aid: "heart", cheer: "note", headpat: "heart", sugar: "star",
    dizzy: "swirl", heartache: "heart"
};


// the art window of a card (its table entry), as a CSS url()
export function cardArt(def){

    const key = def.icon + ":" + def.hero + ":" + def.type;

    if(!cache.has(key)){

        const canvas = document.createElement("canvas");

        canvas.width = W;
        canvas.height = H;
        paintCard(canvas.getContext("2d"), def);
        cache.set(key, `url(${canvas.toDataURL()})`);

    }

    return cache.get(key);

}


export function drawCardMotif(ctx, def, p = palette(def)){

    (MOTIFS[MOTIF[def.icon]] ?? MOTIFS.star)(ctx, p, def);

}


function palette(def){

    if(def.type === "status" || def.type === "curse")
        return {base: "#7a2a3a", light: "#c9a0a8", ink: "#2a0a12"};

    const hero = HERO[def.hero];
    const base = hero?.colour ?? "#f58fb8";

    return {base, light: hero?.glow ?? "#fff0a8", ink: mix(base, "#000000", 0.45)};

}


function paintCard(ctx, def){

    const p = palette(def);
    const sky = ctx.createLinearGradient(0, 0, W, H);

    sky.addColorStop(0, mix(p.base, "#000000", 0.55));
    sky.addColorStop(1, mix(p.base, "#000000", 0.9));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    ctx.lineJoin = ctx.lineCap = "round";

    // a backdrop by card type: streaks, a soft halo, or rays
    ctx.save();
    ctx.globalAlpha = 0.1;
    ctx.strokeStyle = p.light;
    ctx.fillStyle = p.light;

    if(def.type === "attack"){

        ctx.lineWidth = 6;

        for(let i = -2; i <= 3; i++){

            ctx.beginPath();
            ctx.moveTo(i * 44, H + 10);
            ctx.lineTo(i * 44 + 90, -10);
            ctx.stroke();

        }

    }
    else if(def.type === "power"){

        ctx.translate(W / 2, H / 2);

        for(let i = 0; i < 12; i++){

            ctx.rotate(Math.PI / 6);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(-10, -130);
            ctx.lineTo(10, -130);
            ctx.closePath();
            ctx.fill();

        }

    }
    else{

        ctx.beginPath();
        ctx.arc(W / 2, H / 2, 54, 0, Math.PI * 2);
        ctx.fill();

    }

    ctx.restore();

    // soft glow behind the motif
    const halo = ctx.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, 70);

    halo.addColorStop(0, p.light + "99");
    halo.addColorStop(1, p.light + "00");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(W / 2, H / 2 + 2);
    drawCardMotif(ctx, def, p);
    ctx.restore();

    // motes of gold
    for(const [x, y, r] of [[22, 20, 4], [176, 104, 3.5], [168, 24, 3]])
        star(ctx, x, y, r, "#e0b862");

}


function draw(ctx, path, fill, stroke = INK, width = 3){

    ctx.beginPath();
    path(ctx);

    if(fill){

        ctx.fillStyle = fill;
        ctx.fill();

    }

    if(stroke){

        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.stroke();

    }

}


// a five-pointed star
function star(ctx, x, y, r, fill, stroke = null){

    draw(ctx, c => {

        for(let i = 0; i < 10; i++){

            const a = -Math.PI / 2 + i * Math.PI / 5;
            const k = i % 2 ? 0.45 : 1;

            c.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k);

        }

        c.closePath();

    }, fill, stroke, 1.6);

}


const ring = r => c => c.arc(0, 0, r, 0, Math.PI * 2);


function heartPath(c, s = 1, dy = 0){

    c.moveTo(0, (34 + dy) * s);
    c.bezierCurveTo(-46 * s, 4 * s, -34 * s, -36 * s, 0, -16 * s);
    c.bezierCurveTo(34 * s, -36 * s, 46 * s, 4 * s, 0, (34 + dy) * s);
    c.closePath();

}


function petal(ctx, a, r, fill, stroke){

    ctx.save();
    ctx.rotate(a);
    draw(ctx, c => c.ellipse(0, -r, r * 0.55, r, 0, 0, Math.PI * 2), fill, stroke, 2.5);
    ctx.restore();

}


// each draws around (0, 0), about 45 px across
const MOTIFS = {

    heart(ctx, p, def){

        const fill = def.type === "curse" ? "#7a5a8a" : "#ff6f9a";

        draw(ctx, c => heartPath(c, 1.1), fill, p.ink);
        draw(ctx, c => c.ellipse(-14, -10, 8, 5, -0.6, 0, Math.PI * 2), "rgba(255, 255, 255, 0.7)", null);

        if(def.type === "curse"){

            ctx.strokeStyle = INK;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-4, -18);
            ctx.lineTo(6, 0);
            ctx.lineTo(-6, 12);
            ctx.lineTo(2, 34);
            ctx.stroke();

        }

    },

    flower(ctx, p){

        for(let i = 0; i < 5; i++)
            petal(ctx, i * Math.PI * 2 / 5, 20, mix(p.base, "#ffffff", 0.45), p.ink);

        draw(ctx, ring(10), "#ffe27a", p.ink);

    },

    lotus(ctx, p){

        for(let i = -2; i <= 2; i++)
            petal(ctx, i * 0.45, 26, i % 2 ? "#3a2a4a" : "#5a3a6a", "#ffffff");

        draw(ctx, ring(8), "#ffe27a", INK);

    },

    petals(ctx){

        for(const [x, y, a] of [[-40, -14, 0.4], [-6, 10, -0.3], [30, -20, 0.9], [44, 22, 0.1], [-30, 28, 1.2]]){

            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(a);
            draw(ctx, c => {

                c.moveTo(0, -14);
                c.quadraticCurveTo(14, -4, 0, 14);
                c.quadraticCurveTo(-14, -4, 0, -14);

            }, "#ffc2d9", "#d9577f", 2.5);
            ctx.restore();

        }

    },

    thorn(ctx, p){

        ctx.strokeStyle = "#2f7a4a";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(-70, 30);
        ctx.bezierCurveTo(-30, -40, 20, 50, 70, -30);
        ctx.stroke();

        for(const [x, y, a] of [[-48, 4, -2.2], [-18, -4, 0.8], [14, 16, -2.3], [44, -6, 0.6]]){

            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(a);
            draw(ctx, c => {

                c.moveTo(-5, 0);
                c.lineTo(0, -16);
                c.lineTo(5, 0);
                c.closePath();

            }, "#c8f2b0", "#2f7a4a", 2);
            ctx.restore();

        }

        draw(ctx, c => c.arc(56, -26, 12, 0, Math.PI * 2), mix(p.base, "#ff5aa0", 0.5), p.ink, 2.5);

    },

    leaf(ctx){

        draw(ctx, c => {

            c.moveTo(-40, 26);
            c.bezierCurveTo(-40, -30, 20, -40, 44, -32);
            c.bezierCurveTo(40, 10, 0, 40, -40, 26);
            c.closePath();

        }, "#7fd99a", "#2f7a4a");
        ctx.strokeStyle = "#2f7a4a";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-40, 26);
        ctx.quadraticCurveTo(0, -6, 40, -30);
        ctx.stroke();

    },

    drop(ctx){

        draw(ctx, c => {

            c.moveTo(0, -40);
            c.bezierCurveTo(16, -16, 32, 0, 32, 16);
            c.bezierCurveTo(32, 36, -32, 36, -32, 16);
            c.bezierCurveTo(-32, 0, -16, -16, 0, -40);
            c.closePath();

        }, "#7ef0b4", "#0b6b48");
        draw(ctx, c => c.ellipse(-12, 8, 6, 10, 0.3, 0, Math.PI * 2), "rgba(255, 255, 255, 0.7)", null);

        for(const [x, y, r] of [[44, -18, 7], [54, 6, 4], [-46, -20, 5]])
            draw(ctx, c => c.arc(x, y, r, 0, Math.PI * 2), "#bff7d8", "#0b6b48", 2);

    },

    dart(ctx){

        ctx.rotate(-0.5);
        draw(ctx, c => c.rect(-50, -4, 70, 8), "#e9d5ff", INK, 2.5);
        draw(ctx, c => {

            c.moveTo(20, -10);
            c.lineTo(52, 0);
            c.lineTo(20, 10);
            c.closePath();

        }, "#7ef0b4", INK, 2.5);

        for(const side of [-1, 1])
            draw(ctx, c => {

                c.moveTo(-50, 0);
                c.lineTo(-64, side * 16);
                c.lineTo(-38, side * 4);
                c.closePath();

            }, "#d6337a", INK, 2);

    },

    cloud(ctx){

        draw(ctx, c => {

            c.arc(-26, 8, 22, Math.PI * 0.5, Math.PI * 1.5);
            c.arc(-4, -12, 24, Math.PI, Math.PI * 1.9);
            c.arc(26, 0, 22, Math.PI * 1.3, Math.PI * 0.5);
            c.closePath();

        }, "#c8f7dc", "#2f7a4a");

        for(const [x, y] of [[-20, 40], [6, 46], [28, 38]])
            draw(ctx, c => c.arc(x, y, 5, 0, Math.PI * 2), "#7ef0b4", "#2f7a4a", 2);

    },

    flask(ctx){

        draw(ctx, c => {

            c.moveTo(-10, -40);
            c.lineTo(10, -40);
            c.lineTo(10, -14);
            c.lineTo(34, 28);
            c.quadraticCurveTo(36, 38, 24, 38);
            c.lineTo(-24, 38);
            c.quadraticCurveTo(-36, 38, -34, 28);
            c.lineTo(-10, -14);
            c.closePath();

        }, "#ffffff", INK);
        draw(ctx, c => {

            c.moveTo(-24, 14);
            c.lineTo(24, 14);
            c.lineTo(32, 30);
            c.lineTo(-32, 30);
            c.closePath();

        }, "#7ef0b4", null);

    },

    sparkle(ctx, p){

        star(ctx, 0, 0, 34, "#fff6a8", p.ink);
        star(ctx, -42, -22, 12, "#ffffff", p.ink);
        star(ctx, 40, 20, 14, "#ffffff", p.ink);

    },

    star(ctx, p){

        star(ctx, 0, 0, 40, "#ffe27a", p.ink);
        draw(ctx, c => c.ellipse(-8, -10, 8, 5, -0.5, 0, Math.PI * 2), "rgba(255, 255, 255, 0.7)", null);

    },

    shield(ctx, p){

        draw(ctx, c => {

            c.moveTo(0, -42);
            c.quadraticCurveTo(26, -30, 38, -32);
            c.quadraticCurveTo(40, 20, 0, 44);
            c.quadraticCurveTo(-40, 20, -38, -32);
            c.quadraticCurveTo(-26, -30, 0, -42);
            c.closePath();

        }, mix(p.base, "#ffffff", 0.6), p.ink);
        draw(ctx, c => heartPath(c, 0.45, 2), p.base, p.ink, 2);

    },

    slash(ctx, p){

        ctx.strokeStyle = "#ffffff";
        ctx.shadowColor = p.light;
        ctx.shadowBlur = 12;

        for(const [r, w] of [[46, 8], [34, 5], [22, 3]]){

            ctx.lineWidth = w;
            ctx.beginPath();
            ctx.arc(-6, 18, r, -Math.PI * 0.95, -Math.PI * 0.15);
            ctx.stroke();

        }

    },

    blade(ctx, p){

        ctx.rotate(-0.65);
        draw(ctx, c => {

            c.moveTo(-20, -4);
            c.lineTo(58, -4);
            c.quadraticCurveTo(66, 0, 58, 4);
            c.lineTo(-20, 4);
            c.closePath();

        }, "#f2f6ff", INK, 2.5);
        draw(ctx, c => c.ellipse(-22, 0, 4, 12, 0, 0, Math.PI * 2), "#ffd36e", INK, 2);
        draw(ctx, c => c.rect(-56, -4, 32, 8), p.base, INK, 2);

    },

    wind(ctx){

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 6;

        for(const [y, w] of [[-18, 50], [4, 64], [26, 40]]){

            ctx.beginPath();
            ctx.moveTo(-w, y);
            ctx.lineTo(w - 14, y);
            ctx.arc(w - 14, y - 10, 10, Math.PI / 2, -Math.PI * 0.8, true);
            ctx.stroke();

        }

    },

    moon(ctx, p){

        draw(ctx, c => {

            c.arc(0, 0, 38, 0.9, Math.PI * 2 - 0.9);
            c.arc(18, -6, 30, Math.PI * 2 - 1.2, 1.2, true);
            c.closePath();

        }, "#fff3b0", p.ink);

    },

    crystal(ctx){

        for(const [x, h, w] of [[-26, 50, 16], [22, 58, 18], [0, 76, 22]]){

            draw(ctx, c => {

                c.moveTo(x, 38 - h);
                c.lineTo(x + w, 38 - h * 0.7);
                c.lineTo(x + w * 0.8, 38);
                c.lineTo(x - w * 0.8, 38);
                c.lineTo(x - w, 38 - h * 0.7);
                c.closePath();

            }, "#dff6ff", "#1f5f9e");

        }

    },

    snow(ctx){

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 6;

        for(let i = 0; i < 6; i++){

            ctx.rotate(Math.PI / 3);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, -40);
            ctx.moveTo(0, -24);
            ctx.lineTo(-12, -34);
            ctx.moveTo(0, -24);
            ctx.lineTo(12, -34);
            ctx.stroke();

        }

        draw(ctx, ring(7), "#7fd3ff", "#1f5f9e", 2);

    },

    burst(ctx, p){

        star(ctx, 0, 0, 44, "#ffffff", p.ink);
        star(ctx, 0, 0, 24, p.light, null);

    },

    flame(ctx){

        draw(ctx, c => {

            c.moveTo(0, 42);
            c.bezierCurveTo(-40, 40, -40, 0, -18, -20);
            c.bezierCurveTo(-14, -6, -6, -4, -4, -12);
            c.bezierCurveTo(-8, -30, 6, -40, 10, -46);
            c.bezierCurveTo(14, -24, 40, -10, 36, 14);
            c.bezierCurveTo(34, 34, 20, 42, 0, 42);
            c.closePath();

        }, "#ff7a3d", "#8f1d1d");
        draw(ctx, c => {

            c.moveTo(0, 38);
            c.bezierCurveTo(-18, 36, -18, 14, -4, 2);
            c.bezierCurveTo(0, 12, 10, 10, 12, 2);
            c.bezierCurveTo(22, 16, 18, 36, 0, 38);
            c.closePath();

        }, "#ffe27a", null);

    },

    fan(ctx, p){

        for(let i = -3; i <= 3; i++){

            ctx.save();
            ctx.translate(0, 30);
            ctx.rotate(i * 0.24);
            draw(ctx, c => {

                c.moveTo(-6, 0);
                c.lineTo(-12, -62);
                c.lineTo(12, -62);
                c.lineTo(6, 0);
                c.closePath();

            }, i % 2 ? "#fff1d6" : p.base, p.ink, 2);
            ctx.restore();

        }

        draw(ctx, c => c.arc(0, 30, 6, 0, Math.PI * 2), "#ffd36e", INK, 2);

    },

    note(ctx, p){

        draw(ctx, c => c.ellipse(-18, 24, 14, 10, -0.4, 0, Math.PI * 2), "#ffffff", p.ink);
        draw(ctx, c => c.ellipse(26, 14, 14, 10, -0.4, 0, Math.PI * 2), "#ffffff", p.ink);
        draw(ctx, c => {

            c.moveTo(-6, 22);
            c.lineTo(-6, -34);
            c.lineTo(38, -44);
            c.lineTo(38, 12);
            c.lineTo(34, 12);
            c.lineTo(34, -30);
            c.lineTo(-2, -22);
            c.lineTo(-2, 22);
            c.closePath();

        }, "#ffffff", p.ink, 2);

    },

    mic(ctx, p){

        draw(ctx, c => c.roundRect(-16, -44, 32, 46, 16), "#e9e9f2", INK);
        draw(ctx, c => c.rect(-4, 2, 8, 30), "#3a2a3a", INK, 2);
        draw(ctx, c => c.ellipse(0, 36, 18, 6, 0, 0, Math.PI * 2), p.base, INK, 2);
        star(ctx, 34, -30, 10, "#ffe27a", INK);

    },

    sun(ctx){

        ctx.strokeStyle = "#ffe27a";
        ctx.lineWidth = 6;

        for(let i = 0; i < 12; i++){

            ctx.rotate(Math.PI / 6);
            ctx.beginPath();
            ctx.moveTo(0, -30);
            ctx.lineTo(0, -46);
            ctx.stroke();

        }

        draw(ctx, ring(24), "#ffb347", "#8f1d1d");

    },

    book(ctx, p){

        for(const side of [-1, 1])
            draw(ctx, c => {

                c.moveTo(0, -24);
                c.quadraticCurveTo(side * 24, -36, side * 48, -28);
                c.lineTo(side * 48, 28);
                c.quadraticCurveTo(side * 24, 20, 0, 32);
                c.closePath();

            }, "#fff6df", p.ink);

    },

    swirl(ctx){

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 6;
        ctx.beginPath();

        for(let a = 0; a < Math.PI * 6; a += 0.2)
            ctx.lineTo(Math.cos(a) * a * 2.2, Math.sin(a) * a * 2.2);

        ctx.stroke();

    }

};


/* ---------------- Emoji ---------------- */

export const STATUS_ICONS = {
    poison: "🧪", weak: "🥀", vuln: "💔", frail: "🪶", strength: "💪", dexterity: "👢", thorns: "🌵", ritual: "🔮"
};

export const STATUS_NAMES = {
    poison: "Poison", weak: "Weak", vuln: "Vulnerable", frail: "Frail", strength: "Strength",
    dexterity: "Dexterity", thorns: "Thorns", ritual: "Ritual"
};

export const STATUS_TEXT = {
    poison: n => `Loses ${n} HP at the start of its turn, then Poison goes down by 1.`,
    weak: n => `Deals 25% less attack damage for ${n} more turn${n === 1 ? "" : "s"}.`,
    vuln: n => `Takes 50% more damage for ${n} more turn${n === 1 ? "" : "s"}.`,
    frail: n => `Gains 25% less Block for ${n} more turn${n === 1 ? "" : "s"}.`,
    strength: n => `Attacks deal ${n} ${n < 0 ? "less" : "more"} damage.`,
    dexterity: n => `Gains ${n} more Block from cards.`,
    thorns: n => `Attacking it deals ${n} damage back.`,
    ritual: n => `Gains ${n} Strength at the end of each of its turns.`
};

export const POWER_ICONS = {
    garden: "🌹", pollen: "🌼", overgrowth: "🌿", lotus: "🪷", zanshin: "🗡️", focus: "🎯", cuts: "🌸",
    mastery: "⚔️", permafrost: "🧊", armor: "🛡️", mirror: "🪞", zero: "❄️", dust: "✨", lights: "💡",
    crowd: "📣", phoenix: "🔥", sun: "☀️"
};

export const ROOM_ICONS = {
    fight: "⚔️", elite: "💀", boss: "👑", rest: "🔥", shop: "⚖️", event: "❓", treasure: "🗝️"
};

export const ROOM_NAMES = {
    fight: "Living story", elite: "Elite", boss: "Boss", rest: "Traveler’s Bonfire", shop: "Curio Shop", event: "Unknown", treasure: "Locked Chest"
};

export const INTENT_ICONS = {attack: "🗡️", defend: "🛡️", buff: "✨", debuff: "🌀"};

export const CHARM_ICONS = {
    daifuku: "🔖", ribbon: "🎀", bell: "🔔", scarf: "🧥", tooth: "🦇", teaset: "🫖", maneki: "🪙",
    hairpin: "🧤", slippers: "👢", compass: "🧭", locket: "💗", vial: "🧪", sheath: "🗡️", globe: "🔮",
    lighter: "🔥", crown: "👑", moonmirror: "🌙", hourglass: "⏳", mic: "🎤", wings: "🪶"
};

export const SWEET_ICONS = {
    milk: "🌹", soda: "🐉", parfait: "⛓️", boba: "⚡", candy: "🖋️", macaron: "🕷️", matcha: "🧿", choco: "👹"
};
