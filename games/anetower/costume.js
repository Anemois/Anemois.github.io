// Ink and cloth for the articulated battle figures. All paths use local
// coordinates. The same painted seams follow a joint at any display scale.
const ink = "#2a1425";
const gold = "#edbe79";
const skin = ["#af5b58", "#ffd4bb", "#fff0d6"];
const plum = ["#241722", "#503344", "#815261"];
const wine = ["#340f22", "#812d37", "#d57162"];
const silk = ["#74839d", "#dce5f6", "#fffffb"];
const jade = ["#16344a", "#28616a", "#84ccbe"];
const linen = ["#97605e", "#efc7b2", "#fff3de"];
const leather = ["#251220", "#502630", "#a56046"];
const charcoal = ["#211723", "#4a3840", "#806361"];


function gradient(c, x, width, colour){

    const g = c.createLinearGradient(x, 0, x + width, 0);
    g.addColorStop(0, colour[0]);
    g.addColorStop(.33, colour[1]);
    g.addColorStop(.73, colour[1]);
    g.addColorStop(1, colour[2]);
    return g;

}


const paths = new Map();

function paint(c, shape, fill, edge = ink, width = 1.2){

    let path = paths.get(shape);
    if(!path){

        path = new Path2D(shape);
        paths.set(shape, path);

    }
    if(fill){

        c.fillStyle = fill;
        c.fill(path);

    }
    if(edge){

        c.lineWidth = width;
        c.strokeStyle = edge;
        c.stroke(path);

    }

}


// Local down points along the bone. Round caps overlap at the joint.
function along(c, a, b){

    c.save();
    c.translate(...a);
    c.rotate(Math.atan2(a[0] - b[0], b[1] - a[1]));
    return Math.hypot(b[0] - a[0], b[1] - a[1]);

}


function cloth(c, height, top, bottom, colour, trim){

    const w = Math.max(top, bottom);
    c.beginPath();
    c.moveTo(-top, 0);
    c.bezierCurveTo(-top, -top * 1.35, top, -top * 1.35, top, 0);
    c.quadraticCurveTo(top, height * .56, bottom, height);
    c.quadraticCurveTo(0, height + bottom * .82, -bottom, height);
    c.lineTo(-top, 0);
    c.closePath();
    c.fillStyle = gradient(c, -w, 2 * w, colour);
    c.fill();
    c.lineWidth = 1.25;
    c.strokeStyle = ink;
    c.stroke();
    c.fillStyle = "#2d0f302e";
    c.beginPath();
    c.moveTo(-top, 0);
    c.lineTo(-bottom, height);
    c.lineTo(bottom * .7, height);
    c.lineTo(-bottom * .46, height * .8);
    c.lineTo(-top * .33, height * .4);
    c.fill();
    if(trim){

        c.strokeStyle = trim;
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(-bottom, height - 4);
        c.quadraticCurveTo(0, height + bottom * .45 - 4, bottom, height - 4);
        c.stroke();

    }

}


export function drawLeg(c, id, leg, front){

    const {hip, knee, ankle} = leg;
    const akane = id === "akane";
    const veria = id === "veria";
    const shiro = id === "shiro";
    const pants = veria ? charcoal : shiro ? silk : akane ? wine : leather;
    let h = along(c, hip, knee);
    cloth(c, h + 4, akane ? 19 : 16, veria ? 14 : 11, pants);
    if(veria){

        paint(c, "M-15 24Q1 30 15 21M-15 30Q1 37 15 28M-8 5L-10 68", null, "#ad8058", .9);
        paint(c, "M-13 46L7 61L-3 50L8 53L-13 34Z M-13 65L10 70L-2 64L9 62L-13 53Z", "#281a2990", null);

    }
    c.restore();

    h = along(c, knee, ankle);
    cloth(c, h, veria ? 14 : 10, 8, id === "homura" ? linen : pants);
    if(veria)
        paint(c, "M-13 -5L12 1L-6 6L8 11L-8 15L3 24L-10 20Z", "#392c34", null);
    if(id === "homura"){

        for(let y = 2; y < h - 15; y += 15){

            c.fillStyle = "#381e29";
            c.fillRect(-10, y, 20, 7);

        }

    }
    if(akane || veria){

        c.translate(0, h);
        const top = akane ? -67 : -37;
        c.translate(0, top);
        cloth(c, -top + 5, 13, 10, akane ? wine : leather, gold);
        paint(c, "M-14 0 L-9 -7 Q0 -5 14 -8 L14 0 Q3 6 -14 0Z", "#502131", "#c88757");
        for(let y = 7; y < -top - 4; y += 8){

            c.translate(0, 8);
            paint(c, "M-2 -3L6 3M6 -3L-2 3", null, "#d5a17a", .9);

        }

    }
    c.restore();

    c.save();
    c.translate(...ankle);
    if(!front) c.scale(id === "veria" ? .64 : -.82, 1);
    if(shiro){

        paint(c, "M-11 -4L8 -5Q11 3 23 7Q28 15 12 16L-11 15Z", gradient(c, -10, 33, silk), "#526072");
        paint(c, "M-11 12Q12 16 24 10", null, gold, 2);

    }
    else{

        paint(c, "M-11 -6L9 -7Q12 8 24 12Q31 13 30 22Q19 27 4 23L-11 18Z", gradient(c, -10, 38, leather));
        paint(c, "M-10 0Q-2 -5 10 -4L12 1L-10 5Z", "#4b2928", "#bb8555", .8);
        paint(c, "M-6 3L-2 2L-1 -1L2 1L6 1L2 3L2 7L-1 4Z", gold, null);
        paint(c, "M-11 14Q5 24 29 20L30 25L7 26L-4 21L-4 26L-11 26Z", "#291724");
        paint(c, "M-10 -2Q-2 5 10 0M6 17Q16 19 26 17", null, "#e29b69", 1.3);
        if(id === "homura")
            paint(c, "M-8 2L10 9L13 6L-8 -2Z", gold);

    }
    c.restore();

}


export function overskirt(c, body, akane){

    const {hip, front} = body;
    const h = along(c, hip, front.knee);
    c.scale(1, h / 90);
    if(akane){

        paint(c, "M-31 0Q-29 49 -11 102Q-5 83 4 76L21 95Q26 47 17 1Z", gradient(c, -33, 60, wine));
        paint(c, "M-24 5Q-18 55 -11 96L-4 75L-12 7L12 71L2 6Z", "#481c2b", null);
        paint(c, "M-27 5Q-21 58 -12 91M-21 12L-13 67", null, "#ffbd8d", 1);
        rose(c, -11, 68, 1.35);

    }
    else{

        paint(c, "M-14 -10Q-17 51 -22 91Q0 105 44 88L39 -12Z", gradient(c, -21, 65, charcoal));
        paint(c, "M-14 7L-18 91L-10 95L-6 52L-2 89L9 95L7 56L26 85L10 1Z", "#311c28", null);
        paint(c, "M-20 87Q6 98 40 84M-16 83L-11 23", null, "#c79053", 1.25);

    }
    c.restore();

}


function rose(c, x, y, size){

    c.save();
    c.translate(x, y);
    c.scale(size, size);
    for(let i = 0; i < 5; i++){

        paint(c, "M0 0Q-4 -3 -2 -6L0 -5L1 -6Q4 -5 0 0Z", "#c04a4d", null);
        c.rotate(Math.PI * .4);

    }
    c.fillStyle = gold;
    c.fillRect(-1, -1, 2, 2);
    c.restore();

}


export function drawBodice(c, id, body){

    const {hip, neck} = body;
    const pale = id === "shiro";
    const low = id === "akane";
    const coat = id === "veria";
    const fabric = pale ? silk : coat ? plum : linen;
    const belt = pale ? jade : coat ? charcoal : low ? wine : leather;
    const h = along(c, neck, hip);
    c.scale(1, h / 90);
    paint(c, "M-9 -19L10 -18L13 11L1 27L-10 8Z", gradient(c, -10, 23, skin));
    paint(c, "M-10 2L-23 9Q-28 14 -21 37L-20 61L-34 91L-9 98L10 85L27 98L21 60Q20 53 29 42Q36 31 19 10L10 2L4 19Z", gradient(c, -25, 55, fabric));
    paint(c, "M-22 20L-12 32L-18 36L8 52L18 46L11 55L21 61L-18 68Z", "#44233849", null);
    paint(c, "M-21 26L-4 50L-16 46L-11 55L-20 55Z M13 54L27 41L23 51Z", "#33172c77", null);
    paint(c, "M17 12Q22 17 26 28L19 23Z M-13 37L0 46L-10 44Z", "#ffeddb85", null);
    paint(c, "M-10 1L4 20L13 3L19 9L-8 53L-13 45L0 26L-15 7Z", pale ? "#efeeee" : coat ? "#e3c7b1" : "#8d3441", pale ? "#477684" : "#541a2c");
    paint(c, "M-13 7L1 23L15 6M-9 50L12 18", null, gold, 1);
    if(coat){

        paint(c, "M14 8Q35 29 30 39L20 55L27 98L12 86L7 59Z", gradient(c, 9, 20, linen));
        paint(c, "M-24 14L-6 29L-13 42L-4 55M-15 20L-13 14M-7 28L7 24", null, gold, .85);
        paint(c, "M-16 1L-14 -7L8 3L13 -5L14 9L6 22Z", "#371e38", "#cd9a64");
        paint(c, "M-1 16L5 10L12 17L6 22Z", "#a874d9", gold, 1.4);

    }
    else if(id === "homura"){

        paint(c, "M-27 12L-12 -3Q-5 11 8 18L17 0L28 17L23 32L8 23L-27 33Z", gradient(c, -26, 56, wine), gold);
        paint(c, "M-20 14L-7 17L-11 12L2 20L-12 25L-9 20Z", gold, null);
        paint(c, "M4 19L9 15L13 20L8 26Z", gold);

    }
    paint(c, "M-22 54Q0 60 21 52L23 75Q5 72 -24 78Z", gradient(c, -24, 48, belt));
    paint(c, "M-22 57Q0 63 21 55M-22 74Q3 69 21 70", null, gold, 1.3);
    paint(c, "M-20 64L15 70L-9 65L18 59L-6 62Z", "#1308229e", null);
    c.translate(10, 66);
    c.rotate(body.drag * .017);
    paint(c, "M-4 0L-11 28L-6 30L0 9L1 37L7 35L3 0", pale ? "#bb2e34" : low ? "#c03348" : "#d9a867");
    paint(c, "M-7 0Q-6 -9 1 -8Q9 -7 8 1Q6 9 -1 8Q-8 7 -7 0Z", pale ? "#a7dacd" : "#943750", gold, 1.8);
    paint(c, "M-3 -2L0 -5L3 -2L0 3Z", "#ffebbb", null);
    c.restore();

}


// A long sleeve hangs from both elbow and wrist. The hem trails the
// acceleration of the body while the cuff stays locked to the hand.
function waterSleeve(c, arm, drag){

    const [x, y] = arm.wrist;
    const [a, b] = arm.elbow;
    const hem = x - 68 - drag * 2;
    c.beginPath();
    c.moveTo(a - 12, b - 3);
    c.quadraticCurveTo(a + 8, b - 11, x + 1, y - 11);
    c.bezierCurveTo(x + 22, y + 56, hem + 12, y + 81, hem, y + 126);
    c.bezierCurveTo(hem - 18, y + 82, a - 27, b + 42, a - 12, b - 3);
    c.fillStyle = gradient(c, hem, x - hem, silk);
    c.fill();
    c.strokeStyle = "#45556a";
    c.lineWidth = 1.3;
    c.stroke();
    c.beginPath();
    c.moveTo(a - 10, b + 6);
    c.quadraticCurveTo(x - 26, y + 23, hem - 2, y + 109);
    c.lineTo(a - 4, b + 33);
    c.lineTo(x - 16, y + 4);
    c.fillStyle = "#7584a359";
    c.fill();
    c.beginPath();
    c.moveTo(x, y - 10);
    c.bezierCurveTo(x + 15, y + 44, hem + 3, y + 85, hem, y + 126);
    c.quadraticCurveTo(x + 12, y + 62, x + 10, y - 7);
    c.fillStyle = gradient(c, hem, x - hem, jade);
    c.fill();
    c.strokeStyle = gold;
    c.stroke();
    c.beginPath();
    c.moveTo(x - 8, y - 8);
    c.quadraticCurveTo(x - 6, y + 26, (hem + x) / 2, y + 62);
    c.stroke();
    rose(c, x - 9, y + 17, .65);
    rose(c, x - 17 - drag * .31, y + 37, 1);
    rose(c, x - 25 - drag * .65, y + 44, .52);

}


function fist(c){

    paint(c, "M-4 -5Q4 -11 9 -5L8 5L5 7L1 6L-2 7L-6 5Z", gradient(c, -5, 14, skin));
    paint(c, "M-2 6L-2 0M2 6L2 0M6 5L6 0", null, "#a65b52", .9);

}


export function drawScabbard(c, sword){

    c.save();
    c.translate(...sword.mouth);
    c.rotate(sword.axis * Math.PI / 180);
    paint(c, "M0 -7Q78 -8 139 -20L142 -10Q86 4 0 7Z", "#271421", "#120d1a", 1.5);
    paint(c, "M3 -4Q85 -6 138 -17L138 -14Q89 -3 3 0Z", "#963140", null);
    paint(c, "M0 -7L5 -7L5 7L0 7Z M135 -20L141 -21L143 -10L138 -9Z", gold);
    paint(c, "M24 -8L29 -8L30 6L25 6Z M35 -8L38 -8L39 6L36 6Z", "#f6c070");
    paint(c, "M28 -4Q41 -23 35 -40L42 -44Q46 -25 32 0Z", "#bc3241");
    c.translate(12, 0);
    fist(c);
    if(sword.glint > .01){

        c.translate(-12, 0);
        c.scale(sword.glint, sword.glint);
        c.globalCompositeOperation = "screen";
        paint(c, "M-49 0L-4 -2L0 -23L3 -2L38 0L3 2L0 21L-3 2Z", "#ff647a", null);
        paint(c, "M-30 0L-2 -1L0 -15L2 -1L26 0L2 1L0 14L-2 1Z", "#fff4c5", null);

    }
    c.restore();

}


function steel(c, sword){

    const {length, open} = sword;
    if(length <= 16) return;
    const bend = -12 * open;
    const mid = (length + 16) / 2;
    const g = c.createLinearGradient(16, 0, length, 0);
    g.addColorStop(0, "#a19aba");
    g.addColorStop(.36, "#fffcef");
    g.addColorStop(.6, "#92a1cc");
    g.addColorStop(1, "#ffedf4");
    c.beginPath();
    c.moveTo(14, -4);
    c.quadraticCurveTo(mid, -2, length, bend - 4 * (1 - open));
    c.quadraticCurveTo(length - open * 5, bend + 5, length - open * 14, bend + 7 * open + 4 * (1 - open));
    c.quadraticCurveTo(mid, 7, 14, 4);
    c.closePath();
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 1;
    c.stroke();
    c.beginPath();
    c.moveTo(14, 3);
    c.quadraticCurveTo(mid + 3, 7, length, bend + 2);
    c.strokeStyle = "#fffcec";
    c.lineWidth = 2.3;
    c.stroke();

}


export function drawArm(c, id, arm, angle, drag, lead, sword){

    const {shoulder, elbow, wrist} = arm;
    const shiro = id === "shiro";
    const akane = id === "akane";
    const veria = id === "veria";
    const coat = veria ? lead ? plum : linen : shiro ? silk : akane ? wine : linen;
    let h = along(c, shoulder, elbow);
    cloth(c, h, akane ? 13 : 12, 10, coat, gold);
    if(veria)
        paint(c, "M-10 4L0 11L-2 21L7 33M0 11L6 7M-2 23L-8 28", null, gold, .85);
    if(akane || shiro){

        paint(c, "M-14 -1Q-1 -19 13 -1L16 16Q-2 10 -14 23Z", gradient(c, -12, 24, shiro ? silk : linen), shiro ? "#4a6776" : "#731e35");
        paint(c, "M-14 11L4 6L-6 6L8 2 M-14 20Q0 11 14 14L16 18Q2 14 -14 24Z", shiro ? "#256074" : "#98344a", null);
        rose(c, 3, 2, .94);

    }
    if(id === "homura")
        paint(c, "M-11 6Q-22 24 -11 30L-14 35L-9 40L-3 36L3 40L14 31Q22 26 11 8L3 25Z", gradient(c, -14, 30, linen));
    c.restore();
    h = along(c, elbow, wrist);
    cloth(c, h, 8, 5, akane ? leather : skin);
    if(akane)
        paint(c, "M-8 2L7 8L-7 15L6 23L-6 32L5 36", null, "#ac6151", 1.6);
    if(veria || id === "homura")
        cloth(c, 11, 11, 11, coat, gold);
    c.restore();
    if(shiro) waterSleeve(c, arm, drag);

    c.save();
    c.translate(...wrist);
    c.rotate(angle * Math.PI / 180);
    if(akane && lead){

        paint(c, "M-37 -4L8 -4L8 4L-37 4Z", "#612534", gold);
        for(let i = 0; i < 5; i++){

            c.translate(-7, 0);
            paint(c, "M-3 0L0 -3L3 0L0 3Z", gold, null);

        }
        c.translate(35, 0);
        steel(c, sword);
        paint(c, "M9 -12Q19 -14 16 12L9 13Q5 1 9 -12Z", gradient(c, 7, 10, [gold, "#895435", "#fff69d"]));
        fist(c);

    }
    else if(!akane){

        const fingers = shiro && lead ? "M-2 -5L10 -5L29 -3L29 -1L15 0L28 1L27 3L14 3L11 8L6 9L-2 5Z"
            : "M-2 -5Q6 -6 15 -11L17 -10L11 -4L24 -6L28 -5L20 -2L29 -2L30 0L19 2L27 3L26 5L17 5L22 8L19 9L10 6L-2 5Z";
        paint(c, fingers, gradient(c, -3, 30, skin), "#62343a", .95);
        paint(c, "M5 1L12 0L8 4Z", "#bc66624d", null);

    }
    c.restore();

}
