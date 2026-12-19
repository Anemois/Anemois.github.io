// In the painted cloister the top of the logs is at (580, 652).
export function drawFirelight(ctx, time){
    const x = 580;
    const y = 652;
    const flicker = .56 + .13 * Math.sin(time * 4) + .08 * Math.sin(time * 9);
    ctx.save();
    ctx.translate(x, y);
    ctx.globalCompositeOperation = "screen";
    const glow = ctx.createRadialGradient(0, -24, 4, 0, -24, 174);
    glow.addColorStop(0, `rgba(255,148,36,${flicker * .42})`);
    glow.addColorStop(1, "rgba(255,83,20,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(-174, -198, 348, 348);
    for(let i = 0; i < 20; i++){
        const rise = (time * (.21 + i % 4 * .028) + i * .618) % 1;
        const px = Math.sin(i * 5.1) * 36 + rise * (42 + 18 * Math.sin(i + time * 1.6));
        ctx.globalAlpha = Math.sin(rise * Math.PI) * .85;
        ctx.fillStyle = i % 3 ? "#ffa74b" : "#fff0a5";
        ctx.fillRect(px, -20 - 179 * rise, 2 + i % 2, 3 + i % 4);
    }
    ctx.restore();
}
