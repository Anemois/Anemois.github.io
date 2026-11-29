// A limited ink palette keeps moving figures distinct from the printed scenery.
const INK = '#101615';
const COAL = '#27312f';
const PAPER = '#eeeae0';
const BONE = '#cdcbbd';
const VERMILION = '#ff5039';
const REGIONS = [
    {wall:'#9da99c', light:'#ced1b9', mist:'#88988c', far:'#77877d', mid:'#647770', near:'#41564f', scar:'#936958'},
    {wall:'#8897a0', light:'#c4cbc8', mist:'#778994', far:'#697c86', mid:'#566b74', near:'#384d56', scar:'#94665e'},
    {wall:'#b4a89a', light:'#d7cbb5', mist:'#a49589', far:'#94887e', mid:'#7b726e', near:'#524c4a', scar:'#a56250'}
];
const WIDTH = 1120;
const HEIGHT = 540;
const paths = new Map();


function path(ctx, data, fill, stroke, width = 1) {

    let p = paths.get(data);
    if(!p) {

        p = new Path2D(data);
        paths.set(data, p);

    }
    if(fill) {

        ctx.fillStyle = fill;
        ctx.fill(p);

    }
    if(stroke) {

        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.stroke(p);

    }

}


function rect(ctx, x, y, w, h, color) {

    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);

}


function disk(ctx, x, y, radius, color) {

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();

}


function line(ctx, x, y, ex, ey, color, width = 1) {

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(ex, ey);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

}


function noise(seed, i) {

    let n = Math.imul((seed | 0) ^ Math.imul(i + 1, 374761393), 668265263);
    n = Math.imul(n ^ n >>> 13, 1274126177);
    return ((n ^ n >>> 16) >>> 0) / 4294967296;

}


// The cylinder and its missing wall show the full depth of a ventilation shaft.
function shaft(ctx, p) {

    path(ctx, 'M-150 -80H12V490H-150ZM39 -80H53V490H39ZM281 -80H432L400 511H270Z', p.mid);
    path(ctx, 'M132 -80H229L192 451L75 475Z', p.light);
    path(ctx, 'M285 15H417L414 29H282ZM281 107H409L407 118H281ZM275 264H398L395 275H275Z', p.far);
    path(ctx, 'M-18 193H78L77 202H-18ZM-20 205H61L15 252H3L44 214H-20Z', p.near);
    for(let j = 0; j < 5; j++) rect(ctx, 325 + j * 11, 58, 5, 17, p.near);
    line(ctx, 246, -40, 203, 404, p.mid, 1.4);

}


// A fractured steel span hangs from two spars. The empty lower triangle stays open.
function span(ctx, p) {

    path(ctx, 'M-340 189L166 42L165 59L-340 213ZM207 32L530 -62L530 -45L212 48Z', p.near);
    path(ctx, 'M-310 208L-280 201L-243 229L-232 187L-218 184L-239 247ZM-158 164L-147 160L-114 187L-94 144L-81 140L-108 205ZM-25 129L-12 123L17 150L37 106L49 103L21 169ZM68 98L131 79L126 92L76 106Z', p.mid);
    path(ctx, 'M-147 -80H-126L-118 490H-144ZM285 -80H311L280 488H264Z', p.far);
    line(ctx, -137, -40, 58, 72, p.mid, 3);
    line(ctx, 301, -65, 130, 54, p.mid, 3);
    path(ctx, 'M-131 222L-70 198L-66 201L-115 228L-119 269Z', p.near);
    rect(ctx, 75, 59, 31, 3, p.scar);

}


function stair(ctx, p) {

    ctx.save();
    ctx.translate(-266, 351);
    for(let i = 0; i < 11; i++) {

        const x = i * 57, y = -i * 29;
        rect(ctx, x, y, 57.5, 224 + i * 29, p.mid);
        rect(ctx, x, y, 45, 2, p.light);
        if(i % 3 === 1) rect(ctx, x + 9, y + 22, 6, 51, p.far);

    }
    path(ctx, 'M0 106L628 -210V-140L0 167Z', p.far);
    ctx.restore();
    line(ctx, -213, 281, 339, -1, p.near, 2.3);
    for(let j = 0; j < 6; j++) {

        const x = -196 + j * 106, y = 274 - j * 54;
        line(ctx, x, y, x, y + 33, p.near, 2.3);

    }

}


// Concentric broken rings leave a large, quiet aperture in the concrete.
function vault(ctx, p) {

    ctx.save();
    ctx.translate(81, 190);
    disk(ctx, 0, 0, 194, p.mid);
    disk(ctx, 0, 0, 170, p.wall);
    disk(ctx, 0, 0, 149, p.far);
    disk(ctx, 0, 0, 142, p.light);
    ctx.beginPath();
    ctx.arc(0, 0, 142, 0, 2 * Math.PI);
    ctx.clip();
    path(ctx, 'M-183 39L179 -129V-112L-183 61ZM-170 97L160 -52V-46L-170 106Z', p.mist);
    path(ctx, 'M83 -180H106L82 167H69ZM-76 163L14 -180H52L-44 167Z', p.wall);
    ctx.restore();
    path(ctx, 'M-96 70L-66 83L-62 78L-90 62ZM202 312L222 330L229 324L210 304ZM198 44L215 16L225 22L205 49Z', p.wall);
    path(ctx, 'M-108 231L-121 342L-156 502H-63L-37 323ZM244 261L275 484H338L302 238Z', p.mid);

}


function shrine(ctx, p) {

    // Two hewn slabs surround the hanging memorial tablet.
    path(ctx, 'M-224 -90L-90 -73L-68 111L-96 305L-137 430L-160 477H-250ZM121 -77H257L291 473L211 439L172 330L137 231Z', p.mid);
    path(ctx, 'M-84 -68L-58 47L-69 181L-93 311L-77 101ZM115 -70L133 82L145 187L127 133Z', p.light);
    line(ctx, -15, -20, 16, 116, p.near, 2);
    line(ctx, 58, -20, 31, 116, p.near, 2);
    path(ctx, 'M9 112L37 107L44 218L26 247L14 230Z', p.near);
    path(ctx, 'M21 131L27 124L34 176L25 184Z', p.light);
    path(ctx, 'M0 300L92 299L125 319L-29 322ZM-44 331L133 326L152 353L-61 357Z', p.far);

}


function arena(ctx, p) {

    // The turbines' crooked impeller vanes carry the same silhouette at any scale.
    ctx.save();
    ctx.translate(70, 185);
    disk(ctx, 0, 0, 178, p.far);
    disk(ctx, 0, 0, 167, p.light);
    for(let i = 0; i < 6; i++) {

        ctx.rotate(Math.PI / 3);
        path(ctx, 'M-1 -17Q-65 -71 -14 -154Q-30 -83 14 -29L20 -17Z', p.mid);

    }
    disk(ctx, 0, 0, 20, p.near);
    disk(ctx, -3, -3, 7, p.wall);
    ctx.restore();
    path(ctx, 'M-205 290H330L320 304H-194ZM-187 321H296V329H-179Z', p.mid);
    path(ctx, 'M-176 306H-149L-199 470H-229ZM262 305H284L321 470H289Z', p.far);

}


function landing(ctx, p) {

    path(ctx, 'M-185 -50H-155V365H-185ZM-146 -55H-138V365H-146ZM137 -55H160V365H137ZM181 -55H188V365H181Z', p.far);
    for(const x of [-53, 75]) line(ctx, x, -50, x, 160, p.near, 2);
    path(ctx, 'M-68 143H85L123 178H-104ZM-105 181H125V193H-105ZM-86 194L-81 203L-40 229H63L110 196H97L58 219H-36L-70 194Z', p.near);
    path(ctx, 'M-47 149H55L77 168H-67Z', p.mid);
    path(ctx, 'M-19 197H50L47 204H-21Z', p.scar);
    line(ctx, -145, 333, 157, 309, p.mid, 3);
    line(ctx, -144, 342, 157, 318, p.mid, 1.2);

}


const STRUCTURES = {shaft, span, stair, vault, shrine, arena, landing};
const STRUCTURE_NAMES = Object.keys(STRUCTURES);


function skyline(ctx, p, seed, index) {

    const x = .15 + noise(seed, index + 1) * .66;
    ctx.save();
    ctx.translate(x * WIDTH, 0);
    ctx.scale(noise(seed, index + 39) > .5 ? -1 : 1, 1);
    // Pale shafts of light and broken pipes establish a separate depth plane.
    path(ctx, 'M-179 -3H-42L-292 459L-431 459ZM10 -2H23L-219 451H-235Z', p.light);
    path(ctx, 'M-540 349L-443 306L-414 306L-397 250L-359 247L-345 221L-303 218L-280 247L-255 252L-241 325L-136 347L-96 380L-44 385L12 417L108 416V499H-540Z', p.mist);
    path(ctx, 'M273 422V226Q273 174 336 174H510V198H340Q301 198 301 229V422ZM319 424V244Q319 217 346 217H511V227H349Q330 227 330 247V424Z', p.far);
    ctx.restore();

}


function colonnade(ctx, p, seed, i) {

    ctx.save();
    ctx.translate(110 + noise(seed, i + 124) * 650, 0);
    if(noise(seed, i + 14) > .5) ctx.scale(-1, 1);
    path(ctx, 'M-94 -20H-51L-62 59L-88 80L-77 146L-99 242L-93 305L-78 346L-92 372L-98 472L-125 480L-134 394L-121 277L-129 191L-108 113L-114 61Z', p.mid);
    path(ctx, 'M-99 245L-103 323L-100 350L-95 328ZM-110 92L-94 69L-108 117Z', p.wall);
    path(ctx, 'M-96 -1L-22 -1L-39 17L-72 27Z', p.near);
    line(ctx, -71, 16, 91, -42, p.near, 2);
    ctx.restore();

}


function layer(ctx, camera, speed, span, draw) {

    const start = camera * speed;
    const first = Math.floor(start / WIDTH);
    const last = Math.floor((start + span) / WIDTH);
    // Structures can cross a tile edge, so include both adjacent tiles.
    for(let i = first - 1; i <= last + 1; i++) {

        ctx.save();
        ctx.translate(i * WIDTH - start, 0);
        draw(i);
        ctx.restore();

    }

}


export function drawBackdrop(ctx, region, cameraX, time, width, height, seed = 1, layout = '') {

    const p = REGIONS[region] || REGIONS[0];
    const span = width * HEIGHT / height;
    const design = STRUCTURES[layout] || STRUCTURES[STRUCTURE_NAMES[Math.floor(noise(seed, region) * STRUCTURE_NAMES.length)]];
    ctx.save();
    ctx.scale(height / HEIGHT, height / HEIGHT);
    rect(ctx, 0, 0, span, HEIGHT, p.wall);
    layer(ctx, cameraX, .12, span, i => skyline(ctx, p, seed, i));
    layer(ctx, cameraX, .28, span, i => {

        ctx.translate(285 + noise(seed, i + 8) * 410, 5 + noise(seed, i + 11) * 55);
        const scale = .92 + noise(seed, i + 17) * .42;
        ctx.scale(noise(seed, i + 18) > .5 ? -scale : scale, scale);
        design(ctx, p);

    });
    layer(ctx, cameraX, .43, span, i => colonnade(ctx, p, seed, i));
    // Sparse printed grit across the scene, with a few slowly falling scraps.
    for(let i = 0; i < 66; i++) {

        const x = (noise(seed, i) * 1800 - cameraX * .17) % span;
        const y = 12 + noise(seed + 37, i) * 427;
        const dx = x < 0 ? x + span : x;
        rect(ctx, dx, y, 1 + noise(seed + 6, i) * 2.3, .85, p.far);

    }
    for(let i = 0; i < 10; i++) {

        const x = (noise(seed + 12, i) * span - cameraX * .54 + Math.sin(time * .52 + i) * 9) % span;
        const y = (noise(seed + 7, i) * 480 + time * (4 + i % 3)) % 465;
        rect(ctx, x < 0 ? x + span : x, y, 1.1, i % 3 === 0 ? 3 : 1.4, p.light);

    }
    ctx.restore();

}


export function drawPlatform(ctx, platform, region) {

    const {x, y, w, h, kind} = platform;
    const p = REGIONS[region] || REGIONS[0];
    const seed = Math.round(x + 31 * y);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = INK;
    if(kind === 'ledge') {

        const d = Math.min(17, h);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(w, 0);
        ctx.lineTo(w - 3, d * .66);
        ctx.lineTo(w * .72, d * .78);
        ctx.lineTo(w * .66, d);
        ctx.lineTo(8, d * .72);
        ctx.closePath();
        ctx.fill();
        rect(ctx, 7, d * .65, Math.min(w * .28, 33), 1.2, p.mid);

    } else {

        rect(ctx, 0, 0, w, h, INK);
        // A handful of diagonal fissures break up the solid foreground without obscuring the edge.
        for(let j = 0; (j + 1) * 82 < w; j++) {

            ctx.save();
            ctx.translate(35 + j * 82 + 27 * noise(seed, j), 3 + noise(seed + 3, j) * 9);
            const size = .6 + noise(seed + 5, j) * .4;
            ctx.scale(size, size);
            path(ctx, j % 2 === 0 ? 'M0 0L-9 16L-8 23L-24 53L-11 23L-12 19Z' : 'M0 0L12 12L9 19L23 29L8 20L8 14Z', p.near);
            ctx.restore();

        }
        for(let j = 0; j * 74 + 20 < w; j++) {

            const dx = 9 + j * 74;
            rect(ctx, dx, 6, 7 + noise(seed, j + 1) * 21, 1, p.near);

        }

    }
    rect(ctx, 0, 0, w, 2.2, PAPER);
    rect(ctx, 2, 2.2, Math.min(w - 2, 11), 2.4, p.mid);
    rect(ctx, Math.max(0, w - 13), 2.2, 10, 2.4, p.mid);
    ctx.restore();

}


function heldWeapon(ctx, weapon, attack) {

    const active = Math.max(0, attack || 0);
    ctx.save();
    ctx.translate(8, -16);
    if(weapon === 'pike') {

        ctx.translate(active ? 5 : 0, 0);
        ctx.rotate(active ? .18 : -.42);
        line(ctx, -13, 5, 31, -3, INK, 3);
        line(ctx, -10, 4, 29, -3, BONE, 1);
        path(ctx, 'M24 -4L42 -8L31 -1L25 -1Z', PAPER, INK, .85);

    } else if(weapon === 'cleaver') {

        ctx.rotate(active ? -1.2 + active * 5.1 : .2);
        path(ctx, 'M-4 2L3 -3L5 -2L-3 5Z', INK, BONE, .7);
        path(ctx, 'M3 -4L13 -11L20 -19L28 -19L27 -7L22 -2L8 1Z', INK, BONE, 1);
        path(ctx, 'M8 0L23 -4L28 -15L27 -7L22 -2Z', PAPER);

    } else {

        ctx.rotate(active ? -.75 + active * 5.6 : .5);
        path(ctx, 'M2 -4L28 -23Q20 -10 7 -1L4 0Z', PAPER, INK, 1);
        path(ctx, 'M-4 2L3 -4L0 -6L1 -7L10 -2L9 -1L5 -2L-2 5Z', INK, BONE, .7);

    }
    ctx.restore();

}


export function drawHero(ctx, player, time) {

    const {x, y, w, h} = player;
    const travel = Math.min(1, Math.abs(player.vx || 0) / 100);
    const gait = player.grounded ? Math.sin(time * 16) * travel : .4;
    const second = Boolean(player.slot);
    ctx.save();
    ctx.translate(x + w / 2, y + h);
    ctx.scale((player.face < 0 ? -1 : 1) * w / 28, h / 44);
    ctx.lineJoin = 'round';
    if(player.dash > 0) ctx.transform(1, 0, -.25, .82, 0, 0);
    ctx.save();
    ctx.translate(-4, -12);
    ctx.rotate(gait * .42);
    path(ctx, 'M-2 -2H2L1 9L4 11L4 12H-3Z', INK, BONE, .7);
    ctx.restore();
    ctx.save();
    ctx.translate(2, -12);
    ctx.rotate(-gait * .46);
    path(ctx, 'M-1 -2H3L2 9L7 10L7 12H0Z', INK, BONE, .7);
    ctx.restore();
    ctx.translate(0, -.7 * Math.abs(gait));
    ctx.save();
    ctx.translate(-5, -27);
    ctx.rotate(-.05 - .16 * travel + .09 * Math.sin(time * 5));
    // The long, single-ended streamer remains visible on either side of the facing flip.
    path(ctx, 'M2 -3L-7 -3Q-13 0 -18 -1L-28 -5L-21 2L-29 2Q-19 7 -12 4L-5 1L2 2Z', VERMILION, INK, .85);
    ctx.restore();
    path(ctx, 'M-6 -29L3 -29L8 -24L8 -16L11 -8L5 -5L0 -16L-2 -7L-9 -3L-8 -11L-20 -7L-16 -11L-12 -18Z', second ? '#ccd6c9' : PAPER, INK, 1.35);
    path(ctx, 'M-6 -23L-10 -13L-17 -9L-11 -10L-13 -7L-6 -12L-2 -24Z', second ? '#889b91' : '#b6b8ab');
    path(ctx, 'M2 -22L4 -20L8 -12L6 -14Z', INK);
    path(ctx, 'M-7 -28L-10 -37L-6 -42L1 -44L8 -41L11 -34L8 -29L2 -25Z', INK, PAPER, 1);
    path(ctx, 'M-8 -37L-4 -42L1 -43L7 -40L10 -35L5 -36L1 -33L-1 -28L-5 -29L-4 -34Z', second ? '#c6d6ca' : PAPER);
    path(ctx, 'M2 -34L9 -35L7 -32L3 -31Z', PAPER);
    if(second) path(ctx, 'M-6 -40L-3 -42L1 -39L0 -36Z', INK);
    path(ctx, 'M-7 -29L2 -27L8 -29L7 -25L0 -23L-7 -26Z', VERMILION, INK, .65);
    heldWeapon(ctx, player.weapon, player.attack);
    ctx.restore();

}


// Enemy plates use the same drawings as gameplay. A narrow paper outline holds the
// silhouette on dark journal paper as well as against a light playfield.
function body(ctx, d, ink, edge = BONE) {

    path(ctx, d, ink, edge, 1.05);

}


function husk(ctx, e, t, ink) {

    const gait = Math.sin(t * 6);
    const ready = e.mode === 'warn', strike = e.mode === 'strike';
    ctx.save();
    ctx.translate(-6, -19);
    ctx.rotate(gait * .14);
    body(ctx, 'M-4 -2L3 0L4 8L0 16L4 19H-5L-3 9Z', ink);
    ctx.restore();
    body(ctx, 'M3 -22L10 -20L9 -13L13 -4L17 -2L16 0H9L4 -10Z', ink);
    ctx.transform(1, 0, strike ? -.23 : ready ? .12 : -.04, 1, 0, 0);
    body(ctx, 'M-15 -36L-12 -46L-5 -48L2 -43L10 -41L11 -33L6 -29L6 -21L10 -16L3 -15L-1 -19L-8 -15L-11 -18L-15 -16L-13 -28L-18 -32Z', ink);
    path(ctx, 'M-9 -43L-4 -45L3 -41L-1 -40ZM-8 -38L4 -40L7 -36L-3 -35ZM-5 -32L5 -34L1 -30Z', BONE);
    ctx.save();
    ctx.translate(5, -38);
    ctx.rotate(ready ? -.86 : strike ? -.34 : .3);
    body(ctx, 'M-1 0L4 -2L9 6L20 5L22 2L22 6L19 9L6 10L1 7Z', ink);
    path(ctx, 'M8 5L17 5L13 7L7 8Z', BONE);
    ctx.restore();
    body(ctx, 'M-8 -51L-3 -61L6 -65L13 -61L14 -55L18 -51L15 -48L12 -48L11 -42L7 -41L4 -45L0 -44L-4 -48Z', ink);
    path(ctx, 'M-3 -58L6 -63L12 -60L13 -55L9 -54L7 -50L3 -54L-3 -52Z', BONE);
    path(ctx, 'M5 -57L13 -58L10 -55L6 -54Z', VERMILION);
    path(ctx, 'M4 -46L9 -44L14 -48L11 -42L8 -42Z', PAPER);

}


function moth(ctx, e, t, ink) {

    const warn = e.mode === 'warn';
    ctx.translate(0, -33);
    for(const s of [-1, 1]) {

        ctx.save();
        ctx.scale(s, 1);
        ctx.rotate((warn ? -.14 : .08) + Math.sin(t * (warn ? 17 : 9)) * .13);
        body(ctx, 'M0 -4Q8 -22 23 -29L27 -29L21 -9L23 -6L16 -1L17 3L11 7L13 12L5 15L1 6Z', ink);
        path(ctx, 'M4 -3L22 -24L17 -11L10 -3L13 -3L6 4Z', BONE);
        path(ctx, 'M12 -11L16 -16L17 -12L15 -9Z', VERMILION);
        path(ctx, 'M5 7L10 4L8 10L5 13Z', PAPER);
        ctx.restore();

    }
    body(ctx, 'M-4 -6L3 -8L7 0L5 11L1 24L-2 28L-3 15L-5 10Z', ink);
    path(ctx, 'M-3 6L5 4L4 8L-2 10ZM-1 13L3 12L1 17Z', BONE);
    body(ctx, 'M-7 -10L-4 -15L2 -17L7 -14L8 -9L4 -6L2 -4L-3 -5Z', PAPER, ink);
    path(ctx, 'M-4 -11L-1 -12L0 -9L-3 -8ZM2 -12L6 -13L5 -9L2 -8Z', ink);
    path(ctx, 'M-2 -15L-8 -24L-6 -24L1 -16ZM4 -16L11 -25L10 -20L6 -14Z', ink, BONE, .65);

}


function gravedigger(ctx, e, t, ink) {

    const warn = e.mode === 'warn', strike = e.mode === 'strike';
    body(ctx, 'M-10 -22L-4 -20L-7 -6L-4 -2L-5 0H-16L-12 -6ZM1 -23L10 -19L10 -7L15 -2L14 0H5L5 -5Z', ink);
    ctx.scale(1, warn ? 1.04 : strike ? .84 : 1);
    body(ctx, 'M-19 -38L-15 -46L-4 -48L3 -44L12 -44L17 -34L14 -27L17 -14L8 -17L5 -12L0 -16L-12 -12L-13 -19L-18 -18L-15 -29Z', ink);
    path(ctx, 'M-10 -44L-4 -46L5 -41L10 -34L6 -33L-3 -40L-6 -37Z', BONE);
    path(ctx, 'M-8 -36L2 -39L5 -36L-3 -33ZM-5 -30L5 -33L3 -29L-3 -27Z', BONE);
    body(ctx, 'M-7 -55L-4 -61L6 -64L12 -61L13 -53L9 -47L3 -44L-3 -47Z', ink);
    path(ctx, 'M0 -54L11 -57L12 -53L8 -50L8 -47L4 -47L1 -50Z', PAPER);
    path(ctx, 'M5 -53L11 -55L9 -52L5 -51Z', VERMILION);
    body(ctx, 'M-15 -56L-9 -59L-7 -65L2 -68L9 -66L11 -62L17 -62L16 -59L-10 -54Z', ink);
    ctx.save();
    ctx.translate(8, -31);
    ctx.rotate(warn ? -.75 : strike ? .83 : Math.sin(t * 2) * .045 - .15);
    line(ctx, -12, 23, 15, -20, BONE, 3);
    line(ctx, -11, 23, 16, -20, ink, 1.4);
    body(ctx, 'M9 -18L11 -27L23 -37L27 -33L23 -22L15 -16Z', ink);
    path(ctx, 'M11 -23L24 -35L21 -29L12 -20Z', PAPER);
    ctx.restore();
    path(ctx, 'M4 -33L8 -34L12 -31L9 -27L6 -29Z', BONE);

}


function sexton(ctx, e, t, ink) {

    const warn = e.mode === 'warn', strike = e.mode === 'strike';
    const slam = e.move === 'slam', charge = e.move === 'charge';
    const bell = e.move === 'knell';
    body(ctx, 'M-14 -22L-6 -21L-6 -13L-10 -6L-9 -1L-19 0L-16 -5L-15 -12ZM2 -23L11 -21L14 -6L19 -2L17 0L7 -1L7 -7Z', ink);
    if(charge && (warn || strike)) ctx.transform(1, 0, warn ? .13 : -.20, .92, 0, 0);
    if(slam && strike) ctx.scale(1.05, .81);
    // A great cracked shoulder bell encircles a hollow, open rib cage.
    body(ctx, 'M-20 -42L-14 -50L-5 -52L4 -48L11 -50L17 -42L19 -32L13 -36L10 -25L15 -13L8 -14L5 -10L0 -16L-6 -10L-9 -14L-16 -12L-14 -20L-21 -17L-18 -30Z', ink);
    path(ctx, 'M-16 -42L-9 -48L-4 -47L-11 -41L-14 -37ZM-11 -35L4 -40L10 -37L-6 -32ZM-8 -29L5 -34L7 -31L-5 -26ZM-5 -23L4 -28L2 -23L-3 -20Z', BONE);
    ctx.save();
    ctx.translate(2, -47);
    ctx.rotate(bell && (warn || strike) ? Math.sin(t * (strike ? 16 : 6)) * .20 : -.06);
    body(ctx, 'M-16 -4L-14 -10L-10 -13L-8 -18L-4 -20L0 -19L2 -22L5 -21L6 -18L12 -16L13 -10L17 -6L18 -3L9 -1L7 6L0 10L-4 6L-6 0Z', ink);
    path(ctx, 'M-12 -7L-7 -14L-4 -16L-6 -8ZM-12 -4L14 -6L15 -4L-9 -1Z', BONE);
    path(ctx, 'M-3 0L3 -1L0 4L4 1L9 -1L5 5L1 7Z', PAPER);
    line(ctx, 4, -14, 8, -9, VERMILION, 2);
    ctx.restore();
    ctx.save();
    ctx.translate(14, -37);
    const tilt = slam ? (warn ? -1.65 : 1.12) : bell ? (warn ? -.52 : .53) : -.14;
    ctx.rotate((warn || strike) ? tilt : .09 * Math.sin(t * 2));
    body(ctx, 'M-4 -2L1 -4L6 0L8 9L5 12L2 7Z', ink);
    line(ctx, 6, 8, 11, 13, BONE, 1.6);
    line(ctx, 11, 13, 11.5, 19, BONE, 1.6);
    body(ctx, 'M6 18L11 15L16 18L16 24L21 29L20 31L1 31L1 28L5 24Z', ink);
    path(ctx, 'M7 21L9 19L8 24L6 26ZM3 28H18L19 30H2Z', BONE);
    disk(ctx, 11, 32.3, 1.9, VERMILION);
    ctx.restore();

}


function widow(ctx, e, t, ink) {

    const warn = e.mode === 'warn', strike = e.mode === 'strike';
    const dive = e.move === 'dive';
    const folded = dive && strike;
    const splay = dive ? (warn ? -.14 : .04) : (warn ? .18 : -.04);
    if(folded) ctx.transform(1, 0, -.23, .82, 0, 0);
    for(const sign of [-1, 1]) {

        ctx.save();
        ctx.scale(sign, 1);
        ctx.rotate((warn || strike) ? splay : .035 * Math.sin(t * 2.7 + sign));
        body(ctx, 'M3 -37L13 -47L20 -53L26 -43L24 -27L29 -6L26 -8L19 -28L21 -43L17 -46L13 -37L6 -31Z', ink);
        body(ctx, 'M5 -32L18 -39L23 -36L23 -25L27 -21L26 -7L31 -1L27 -1L23 -6L23 -18L18 -23L18 -31L7 -24Z', ink);
        path(ctx, 'M13 -43L20 -51L23 -46L19 -48ZM18 -36L21 -36L20 -31Z', PAPER);
        ctx.restore();

    }
    body(ctx, 'M-7 -48L5 -49L10 -41L7 -34L11 -27L13 -14L8 -6L8 -2L2 -5L0 0L-3 -7L-10 -4L-9 -12L-15 -11L-11 -19L-12 -26L-7 -36L-10 -42Z', ink);
    path(ctx, 'M-8 -24L-2 -31L1 -26L7 -30L4 -23L0 -21L-4 -23L-8 -19ZM-6 -17L0 -20L6 -19L2 -16L-2 -15L-6 -12Z', BONE);
    // Her veil splits into two distinct points around the narrow white death mask.
    body(ctx, 'M-13 -44L-11 -54L-7 -61L0 -67L7 -64L12 -55L14 -41L11 -44L11 -33L5 -39L6 -31L1 -41L-5 -40L-11 -33L-9 -41L-15 -37Z', ink);
    path(ctx, 'M-7 -54L0 -61L7 -58L8 -51L4 -47L1 -43L-2 -47L-5 -46Z', PAPER);
    path(ctx, 'M-5 -53L0 -54L-1 -50L-4 -50ZM2 -54L7 -56L6 -52L3 -51Z', ink);
    path(ctx, 'M-7 -59L-5 -64L-1 -62L1 -68L4 -64L8 -66L7 -61L1 -59Z', VERMILION);
    path(ctx, 'M-10 -55L-8 -58L-9 -49L-12 -43Z', BONE);

}


function saint(ctx, e, t, ink) {

    const warn = e.mode === 'warn', strike = e.mode === 'strike';
    const cinders = e.move === 'cinders', charge = e.move === 'charge', volley = e.move === 'volley';
    if((warn || strike) && charge) ctx.transform(1, 0, strike ? -.19 : .12, .92, 0, 0);
    if(strike && e.move === 'slam') ctx.scale(1.06, .81);
    ctx.save();
    ctx.translate(1, -51);
    ctx.rotate((cinders && warn ? t * .7 : .17));
    ctx.beginPath();
    ctx.arc(0, 0, 13.5, -.95, 3.88);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    path(ctx, 'M-10 -9L-14 -16L-10 -13ZM-3 -13L-4 -20L-1 -14ZM7 -12L12 -18L10 -11Z', VERMILION);
    ctx.restore();
    for(const sign of [-1, 1]) {

        ctx.save();
        ctx.scale(sign, 1);
        ctx.translate(4, -39);
        let lift = .045 * Math.sin(t * 1.7);
        if(warn || strike) lift = cinders || volley ? (warn ? -.36 : -.55) : (warn ? .12 : .40);
        ctx.rotate(lift);
        // Each wing is a broken blade fan, with sky between its three vanes.
        body(ctx, 'M-1 5L3 -3L16 -13L22 -27L24 -31L23 -18L17 -7L23 -15L28 -18L23 -7L15 1L20 -1L15 5L10 7L12 2L5 8Z', ink);
        path(ctx, 'M3 2L16 -9L22 -22L19 -10L13 -4ZM11 2L23 -11L21 -6L15 0Z', BONE);
        ctx.restore();

    }
    body(ctx, 'M-8 -45L-2 -47L7 -45L11 -37L9 -24L12 -12L19 -2L14 -3L13 0L6 -3L2 -12L-1 -1L-4 -3L-10 0L-9 -6L-16 -3L-13 -11L-12 -24L-14 -32Z', ink);
    path(ctx, 'M-6 -43L0 -45L5 -42L4 -36L-3 -33L-8 -35ZM-6 -31L5 -35L6 -32L-4 -28ZM-5 -26L6 -30L4 -26L-4 -23Z', BONE);
    path(ctx, 'M-1 -23L3 -25L2 -17L5 -11L6 -5L1 -11L-1 -6L-3 -7L0 -17Z', PAPER);
    body(ctx, 'M-6 -54L-3 -61L4 -62L8 -58L9 -53L6 -49L3 -44L0 -49L-4 -47Z', PAPER, ink);
    path(ctx, 'M-4 -55L1 -56L0 -52L-3 -51ZM3 -56L8 -58L7 -54L3 -52Z', ink);
    path(ctx, 'M-7 -58L-10 -65L-5 -62L-5 -68L0 -63L2 -68L5 -63L9 -66L7 -59L3 -60L-1 -58Z', ink, BONE, .8);
    path(ctx, 'M0 -38L3 -40L5 -37L2 -33Z', VERMILION);

}


const CREATURES = {husk, moth, gravedigger, sexton, widow, saint};
const PLATE_WIDTH = {husk:39, moth:53, gravedigger:44, sexton:47, widow:60, saint:61};


export function drawEnemy(ctx, enemy, time) {

    const paint = CREATURES[enemy.kind];
    if(!paint || enemy.hp <= 0) return;
    const {x, y, w, h} = enemy;
    ctx.save();
    ctx.translate(x + w / 2, y + h);
    ctx.scale((enemy.face < 0 ? -1 : 1) * w / PLATE_WIDTH[enemy.kind], h / 67);
    ctx.lineJoin = 'round';
    if(enemy.mode === 'recover') ctx.scale(1, .95);
    paint(ctx, enemy, time + (enemy.phase || 0), enemy.hit > .075 ? COAL : INK);
    ctx.restore();

}
