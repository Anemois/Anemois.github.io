import {drawFirebird, drawFrostOrbit} from "./card-fx.js";
import {drawLeg, drawArm, drawBodice, drawScabbard, overskirt} from "./costume.js";
import {UNIT} from "./fighter-motion.js";

export const battleSheet = id => `art/heroines/${id}-rig.webp`;

// Painted details from the original model sheets, attached to rigid bones.
// Each part is clipped once when the heroine enters the battle, then cached.
const PARTS = {
    veria: {
        head: [159, 79, "M90 18H199V90L179 83L161 77L141 89Q123 115 101 113Q114 103 90 92Z"],
        hair: [153, 59, "M44 35L137 40L155 65L134 93L139 126L125 162H47Z"],
        coat: [170, 151, "M56 124L140 138L158 130L163 148L142 182L137 205L93 282H57Z"]
    },
    akane: {
        head: [174, 136, "M111 36L139 11H270V165L225 178L202 143L193 135L182 129L175 138L156 133Q136 126 118 134Z"],
        hair: [173, 96, "M43 32H239L272 131L236 170L215 165L202 137L158 125L116 155L93 175L46 194Z"],
        coat: [145, 152, "M8 200L86 169L116 146L131 135L158 144L127 175L110 212L71 240L25 279L7 272Z"],
        skirt: [173, 217, "M122 271L157 241L164 215L190 214L243 233L284 255L264 312L185 337L102 323L116 285Z"]
    },
    shiro: {
        head: [188, 83, "M131 3H221V74L204 73L198 80L184 80L174 106Q149 138 114 146Q125 125 110 112Z"],
        hair: [183, 56, "M62 44L139 38L191 56L182 80L160 109L143 167Q125 192 116 225Q65 217 68 150Z"],
        skirt: [193, 181, "M101 194L160 148L217 145L225 183L250 219L267 322L213 327L181 322L144 342L102 332Z"]
    },
    homura: {
        head: [166, 90, "M93 4H218V87L198 104L188 93L174 89L154 87L138 95L108 88Z"],
        coat: [161, 97, "M50 153L100 136L106 105L139 90L162 91L121 114L113 132L141 149L135 189L112 221L48 200Z"],
        skirt: [167, 167, "M91 241L142 181L157 157L197 151L239 241L204 249L185 275L154 270L146 251L121 260Z"]
    }
};
const figures = new WeakMap();


function parts(sheet, id){

    if(figures.has(sheet)) return figures.get(sheet);
    const result = {};

    for(const [name, [x, y, outline]] of Object.entries(PARTS[id])){

        const layer = document.createElement("canvas");
        layer.width = layer.height = UNIT;
        const pen = layer.getContext("2d");
        pen.clip(new Path2D(outline));
        pen.drawImage(sheet, 0, 0);
        result[name] = {layer, x, y};

    }
    figures.set(sheet, result);
    return result;

}


function attach(c, part, point, angle){

    c.save();
    c.translate(...point);
    c.rotate(angle * Math.PI / 180);
    c.drawImage(part.layer, -part.x, -part.y);
    c.restore();

}


function drape(c, origin, end, width, colour, trim, wave){

    const [x, y] = origin;
    const [u, v] = end;
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(x - width, y + 30, u + 40, v - 45 + wave, u, v);
    c.bezierCurveTo(u + width, v - 22 + wave, x + 20, y + 66, x + 16, y + 22);
    c.closePath();
    c.fillStyle = colour;
    c.fill();
    c.lineWidth = 1.15;
    c.strokeStyle = trim;
    c.stroke();

}


function figure(c, sheet, id, b){

    const art = parts(sheet, id);
    const {hip, neck, lead, free, drag, phase, pitch, angle} = b;
    const akane = id === "akane", shiro = id === "shiro", homura = id === "homura";
    const [x, y] = hip;
    const ripple = Math.sin(phase - 1.7);
    const trail = drag + ripple * 4;
    c.lineJoin = c.lineCap = "round";

    if(art.hair){

        const anchor = [neck[0] + art.hair.x - art.head.x, neck[1] + art.hair.y - art.head.y];
        if(shiro)
            drape(c, anchor, [neck[0] - 122 - drag * 1.5, neck[1] + 114 - trail * 2], 12, "#204354", "#83acae", ripple * 18);
        attach(c, art.hair, anchor, pitch * .45 + trail * (akane ? .55 : .82));

    }
    if(art.coat){

        const pivot = akane ? lead.shoulder : homura ? neck : [x - 5, y - 21];
        attach(c, art.coat, pivot, trail * (akane ? .83 : 1.1));

    }
    drawLeg(c, id, b.back, false);
    if(akane){

        drape(c, [x - 15, y - 12], [x - 98 - drag, y + 83 - drag], 70, "#461e2a", "#9d4d52", ripple * 9);
        attach(c, art.skirt, [x, Math.min(y, 227)], trail * .25);

    }
    drawLeg(c, id, b.front, true);
    if(homura || akane)
        overskirt(c, b, akane);
    const rearAngle = Math.atan2(free.wrist[1] - free.elbow[1], free.wrist[0] - free.elbow[0]) * 180 / Math.PI;
    if(!homura) drawArm(c, id, free, rearAngle, drag, false);
    if(homura) drawArm(c, id, lead, angle, drag, true);
    if(!akane && art.skirt)
        attach(c, art.skirt, [x, shiro ? 181 + (y - 181) * .38 : y], trail * .28);
    drawBodice(c, id, b);
    if(akane) drawScabbard(c, b.sword);
    attach(c, art.head, neck, pitch);
    if(homura)
        drawArm(c, id, free, rearAngle, drag, false);
    else
        drawArm(c, id, lead, angle, drag, true, b.sword);

}


// The curved edge is a history of the sword tip in world space. Sampling the
// actual swing keeps the cut the same length at 2x and on a slow frame.
export function bladeTrail(c, stroke, now){

    const {points, start, duration} = stroke;
    const t = (now - start) / duration;
    if(t <= 0 || t >= 1.57) return;
    const n = points.length - 1;
    const first = Math.max(0, Math.ceil((t - 1) * n));
    const last = Math.min(n, Math.floor(t * n));
    if(last <= first) return;

    c.save();
    c.globalCompositeOperation = "screen";
    c.globalAlpha *= Math.min(1, (1.57 - t) * 1.85);
    // Paint the swept area of the edge, tapering both ends into a crescent.
    for(const [width, colour] of [[.76, "#e918543f"], [.37, "#ff28598f"], [.13, "#ff7954ed"], [.045, "#fffadd"]]){

        c.beginPath();
        for(let i = first; i <= last; i++)
            c.lineTo(points[i].x, points[i].y);
        for(let i = last; i >= first; i--){

            const {x, y, wristX, wristY} = points[i];
            const w = width * Math.sin(Math.PI * (i - first) / (last - first));
            c.lineTo(x + (wristX - x) * w, y + (wristY - y) * w);

        }
        c.fillStyle = colour;
        c.fill();

    }
    c.restore();

}


export function drawBattleCel(c, sheet, hero, pose, x, ground, size, time){

    const {body, familiar} = pose;
    const frost = familiar && hero.id === "shiro";
    c.save();
    c.translate(x, ground);
    c.scale(size / UNIT, size / UNIT);
    c.translate(-UNIT / 2, -345);
    if(frost){

        c.save();
        c.globalAlpha *= familiar;
        drawFrostOrbit(c, body.hip[0], 345, UNIT, time, false);
        c.restore();

    }
    figure(c, sheet, hero.id, body);
    if(familiar){

        c.globalAlpha *= familiar;
        if(frost) drawFrostOrbit(c, body.hip[0], 345, UNIT, time, true);
        if(hero.id === "homura")
            drawFirebird(c, body.tip[0] - 7, body.tip[1] - 12 + Math.sin(time * 3) * 2, 57, time * 6);

    }
    c.restore();

}
