// Signature skills run on scene time. The combat queue supplies the exact
// release and contact times and the positions of the enemies actually hit.
import {loadedArt} from "./art.js";

const TAU = Math.PI * 2;
const clamp = n => Math.max(0, Math.min(1, n));
const ease = t => 1 - (1 - clamp(t)) ** 3;
export const skillImage = id => `art/skills/${id}.webp`;

export function drawCutIn(ctx, cut, progress){

    if(progress >= 1) return;
    const enter = ease(progress / .19);
    const exit = ease((progress - .78) / .22);
    const left = -150 + 1880 * exit;
    const right = -150 + 2050 * enter;
    const art = loadedArt(cut.image);
    ctx.save();
    ctx.fillStyle = `rgba(9,5,18,${.55 * enter * (1 - exit)})`;
    ctx.fillRect(0, 0, 1600, 900);

    // A slanted aperture reveals the painting, then slides off the arena.
    ctx.beginPath();
    ctx.moveTo(left + 105, 74);
    ctx.lineTo(right + 105, 74);
    ctx.lineTo(right - 40, 614);
    ctx.lineTo(left - 40, 614);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = "#1b1327";
    ctx.fillRect(0, 74, 1600, 540);
    if(art){
        const width = 1650 + progress * 45;
        const height = width * art.naturalHeight / art.naturalWidth;
        // Shiro's plum hairpin and crescent moon sit along the top edge.
        const crop = cut.image === skillImage("crash") ? 0 : .30;
        ctx.drawImage(art, (1600 - width) * .67, 74 - (height - 540) * crop, width, height);
    }
    const shade = ctx.createLinearGradient(0, 0, 830, 0);
    shade.addColorStop(0, "#080510df");
    shade.addColorStop(1, "#08051000");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 74, 830, 540);
    ctx.fillStyle = cut.tint;
    ctx.fillRect(0, 74, 1600, 3);
    ctx.fillRect(0, 609, 1600, 5);
    ctx.translate(88 - 48 * (1 - enter), 0);
    ctx.fillRect(0, 454, 96 * enter, 3);
    ctx.font = 'italic bold 70px Georgia, serif';
    ctx.fillStyle = "#fff6e8";
    ctx.fillText(cut.title, 0, 536, 1050);
    ctx.restore();

}

function bloom(ctx, arrival, tail){
    // Two thorned stems corkscrew upward before the flower opens.
    for(const sign of [-1, 1]){
        ctx.strokeStyle = sign > 0 ? "#9d58c2" : "#72c998";
        ctx.lineWidth = 5;
        ctx.beginPath();
        for(let i = 0; i <= 28; i++){
            const u = arrival * i / 28;
            const x = sign * Math.sin(u * TAU) * (62 - 29 * u);
            const y = 95 - 112 * u;
            if(i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
    }
    const open = .17 + .27 * arrival + .56 * ease(tail * 4);
    for(let i = 0; i < 12; i++){
        ctx.save();
        ctx.rotate(i * TAU / 12 + .36 * tail);
        ctx.scale(open, open);
        ctx.fillStyle = i % 2 ? "#ad60e4d9" : "#6f379ddd";
        ctx.strokeStyle = "#edc6ff";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-43, -28, -45, -88, -9, -110);
        ctx.bezierCurveTo(32, -81, 39, -23, 0, 0);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }
}

function iaido(ctx, arrival, tail){
    // The blade draws one hairline. The gold return cut opens at contact.
    for(const [i, tilt] of [-.38, .58].entries()){
        if(i && !tail) continue;
        ctx.save();
        ctx.rotate(tilt);
        const width = i ? 220 * ease(tail * 6) : 285 * arrival;
        ctx.fillStyle = i ? "#ffd885" : "#fb617a";
        ctx.beginPath();
        ctx.moveTo(-width, 9);
        ctx.quadraticCurveTo(-40, -12 - tail * 30, width, -8);
        ctx.quadraticCurveTo(32, 5 + tail * 19, -width, 9);
        ctx.fill();
        ctx.strokeStyle = "#fff5db";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
    }
}

function crash(ctx, arrival, tail){
    // A fan of glacier spires punches up through the target, then fractures.
    for(let i = -2; i <= 2; i++){
        const emerge = clamp(arrival * 1.5 - Math.abs(i) * .22);
        const h = (167 - Math.abs(i) * 29) * emerge;
        ctx.save();
        ctx.translate(i * (26 + 34 * tail), 66 + tail * tail * 70);
        ctx.rotate(i * (.15 + .30 * tail));
        ctx.fillStyle = "#6dbdea";
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.lineTo(-14, -h * .68);
        ctx.lineTo(7, -h);
        ctx.lineTo(23, -h * .35);
        ctx.lineTo(13, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#d3faff";
        ctx.beginPath();
        ctx.moveTo(7, -h);
        ctx.lineTo(-3, -h * .29);
        ctx.lineTo(-18, 0);
        ctx.lineTo(-14, -h * .68);
        ctx.fill();
        ctx.restore();
    }
}

function nova(ctx, arrival, tail){
    const r = 9 + 54 * arrival;
    ctx.translate(0, -110 * (1 - arrival));
    ctx.fillStyle = "#35142b";
    ctx.strokeStyle = "#ffe187";
    ctx.lineWidth = 4 + arrival * 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * (1 - .8 * ease(tail * 4)), 0, TAU);
    ctx.fill();
    ctx.stroke();
    for(let i = 0; i < 12; i++){
        ctx.rotate(TAU / 12);
        const radius = r + 104 * ease(tail * 2);
        ctx.fillStyle = i % 2 ? "#ffc560" : "#ff703e";
        ctx.beginPath();
        ctx.moveTo(r * .66, 9);
        ctx.quadraticCurveTo(radius * .72, -24, radius, -28 - tail * 32);
        ctx.quadraticCurveTo(radius * .68, 6, r * .66, 9);
        ctx.fill();
    }
}

const finishers = {bloom, iaido, crash, nova};
export const AFTERGLOW = .30;

export function drawFinisher(ctx, skill, age){

    const tail = clamp((age - skill.flight) / AFTERGLOW);
    if(tail >= 1) return;
    const arrival = clamp(age / skill.flight);
    for(const target of skill.targets){
        ctx.save();
        ctx.translate(target.x, target.y);
        ctx.globalAlpha *= Math.min(1, arrival * 5) * (1 - tail * tail);
        finishers[skill.id](ctx, arrival, tail);
        ctx.restore();
    }

}
