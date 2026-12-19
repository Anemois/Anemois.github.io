// Each stroke flies from the acting boss to the defender. A multi-hit
// move repeats the stroke, with a new angle, under a single title cut-in.
export function drawBossStroke(ctx, effect){
    const {from, targets, boss, age, flight, angle} = effect;
    const to = targets[0];
    const t = Math.min(1, age / flight);
    const tail = Math.min(1, Math.max(0, (age - flight) / .16));
    const u = t * t * (3 - 2 * t);
    const arc = Math.sin(t * Math.PI);
    const x = from.x + (to.x - from.x) * u;
    const y = from.y + (to.y - from.y) * u - 66 * arc;
    ctx.translate(x, y);
    ctx.globalAlpha *= Math.min(1, t * 5 + .18) * (1 - tail);
    const scale = .45 + .55 * t + .38 * tail;
    ctx.scale(scale, scale);

    if(boss === "kitsune"){
        // Three pointed tongues of foxfire briefly separate, then converge.
        for(let i = -1; i <= 1; i++){
            ctx.save();
            ctx.translate(0, i * (46 * arc + 9));
            ctx.rotate(i * .24 + Math.sin(angle) * .14);
            ctx.fillStyle = "#4ba3ff";
            ctx.beginPath();
            ctx.moveTo(-38, 0);
            ctx.bezierCurveTo(-9, -43, 58, -20, 130, -44);
            ctx.quadraticCurveTo(67, 33, -38, 0);
            ctx.fill();
            ctx.fillStyle = "#b6fffc";
            ctx.beginPath();
            ctx.ellipse(0, 0, 29, 8, -.14, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }
    else if(boss === "archivist"){
        // Razor leaves rotate edge-on around a running brass escapement.
        ctx.rotate(angle + 2.8 * t + tail);
        for(let i = 0; i < 8; i++){
            ctx.rotate(Math.PI / 4);
            const r = 52 + 85 * tail;
            ctx.fillStyle = i % 2 ? "#feebbb" : "#c58a47";
            ctx.beginPath();
            ctx.moveTo(r - 33, -9);
            ctx.lineTo(r + 27, -24);
            ctx.lineTo(r + 18, 3);
            ctx.lineTo(r - 22, 16);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#75441d";
            ctx.beginPath();
            ctx.moveTo(r - 12, 0);
            ctx.lineTo(r + 12, -8);
            ctx.stroke();
        }
    }
    else{
        ctx.rotate(-.36 + Math.sin(angle) * .32);
        const r = 90 + tail * 66;
        ctx.fillStyle = "#dfc8ff";
        ctx.beginPath();
        ctx.moveTo(35, -r);
        ctx.bezierCurveTo(-107, -r * .48, -107, r * .48, 35, r);
        ctx.bezierCurveTo(-66, r * .18, -61, -r * .38, 35, -r);
        ctx.fill();
        ctx.strokeStyle = "#fff6ff";
        ctx.lineWidth = 2;
        ctx.stroke();
    }
}
