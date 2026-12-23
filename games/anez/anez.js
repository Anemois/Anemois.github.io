// The homepage card of AneZ. The game is made in Godot (source in godot/, build in web/). The
// engine is big, so it only loads when Play is pressed, in an iframe that Close removes again.

const RELAY = "https://anemois-game-server.onrender.com/health";
const LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname);


export function init(container){

    const card = container.querySelector(".anez");
    const field = card.querySelector(".az-field");
    const cover = card.querySelector(".az-cover");
    const close = card.querySelector(".az-close");

    let frame = null;


    drawStreet(card.querySelector(".az-street"));


    card.querySelector(".az-play").addEventListener("click", () => {

        frame ??= openGame(field);
        wakeRelay();
        cover.hidden = true;
        close.hidden = false;

    });


    close.addEventListener("click", () => {

        frame?.remove();
        frame = null;
        cover.hidden = false;
        close.hidden = true;

    });

}


// The server that connects friends sleeps when unused and needs up to a minute to wake, so it is called early.
function wakeRelay(){

    if(!LOCAL)
        fetch(RELAY, {mode: "no-cors"}).catch(() => {});

}


function openGame(field){

    const frame = document.createElement("iframe");

    frame.src = new URL("web/index.html", import.meta.url).href;
    frame.title = "AneZ";
    frame.allow = "fullscreen; autoplay; clipboard-read; clipboard-write";

    // keys go to the game from the start
    frame.addEventListener("load", () => frame.focus());
    field.appendChild(frame);

    return frame;

}


// The cover: a street at dusk with the horde coming up it, drawn once.
function drawStreet(canvas){

    const pen = canvas.getContext("2d");
    const {width, height} = canvas;
    const random = dice(7);
    const horizon = height * 0.56;

    // where the street runs to
    const far = width * 0.7;

    const sky = pen.createLinearGradient(0, 0, 0, horizon);

    sky.addColorStop(0, "#15122a");
    sky.addColorStop(0.6, "#4a2b52");
    sky.addColorStop(1, "#f08a3c");
    pen.fillStyle = sky;
    pen.fillRect(0, 0, width, height);

    const road = pen.createLinearGradient(0, horizon, 0, height);

    road.addColorStop(0, "#b8623a");
    road.addColorStop(0.25, "#4b2c47");
    road.addColorStop(1, "#15122a");
    pen.fillStyle = road;
    pen.fillRect(0, horizon, width, height - horizon);

    // both rows of houses get taller and darker towards us
    for(const side of [-1, 1])
        for(let i = 0; i < 6; i++)
            drawHouse(pen, random, {side, far, horizon, near: (i + 1) / 6, back: i / 6});

    drawHorde(pen, random, {far, horizon, height});

    // the notice stands on the dark side of the street
    const shade = pen.createLinearGradient(0, 0, width * 0.62, 0);

    shade.addColorStop(0, "#12101ff5");
    shade.addColorStop(0.65, "#12101fc0");
    shade.addColorStop(1, "#12101f00");
    pen.fillStyle = shade;
    pen.fillRect(0, 0, width, height);

}


function drawHouse(pen, random, {side, far, horizon, near, back}){

    // the distance from the end of the street, bent so that near houses are much wider
    const at = part => far + side * (60 + 900 * part ** 2);
    const roof = horizon - (50 + 460 * near ** 1.4) * (0.85 + random() * 0.3);
    const foot = horizon + 330 * back ** 2;
    const left = Math.min(at(back), at(near));
    const wide = Math.abs(at(near) - at(back)) + 2;

    pen.fillStyle = `hsl(262 ${22 + 10 * (1 - near)}% ${24 - 15 * near}%)`;
    pen.fillRect(left, roof, wide, foot + 400 * near ** 2 - roof);

    const size = 6 + 22 * near;

    for(let y = roof + size; y < horizon - size; y += size * 1.9)
        for(let x = left + size * 0.8; x < left + wide - size; x += size * 1.6){

            pen.fillStyle = random() < 0.13 ? "#ffb95a" : "#ffffff0a";
            pen.fillRect(x, y, size * 0.6, size);

        }

}


// Rows of figures from the far end to the front, each row bigger and darker than the last.
function drawHorde(pen, random, {far, horizon, height}){

    for(let row = 0; row < 11; row++){

        const near = row / 10;
        const size = 10 + 150 * near ** 1.7;
        const ground = horizon + 14 + (height - horizon + 60) * near ** 1.5;
        const half = 60 + 640 * near ** 1.5;
        const count = 18 - row;

        for(let i = 0; i < count; i++){

            const x = far + (i / (count - 1) * 2 - 1) * half + (random() - 0.5) * size * 0.6;

            drawFigure(pen, random, x, ground + random() * size * 0.15, size * (0.85 + random() * 0.3), near);

        }

    }

}


function drawFigure(pen, random, x, ground, size, near){

    const lean = (random() - 0.5) * 0.35;
    const reach = random() < 0.4 ? (random() < 0.5 ? -1 : 1) : 0;

    pen.save();
    pen.translate(x, ground);
    pen.scale(size, size);
    pen.fillStyle = `hsl(258 28% ${19 - 12 * near}%)`;
    pen.strokeStyle = pen.fillStyle;
    pen.lineCap = "round";

    // legs
    pen.lineWidth = 0.13;
    line(pen, -0.08, -0.5, -0.13 - random() * 0.08, 0);
    line(pen, 0.08, -0.5, 0.13 + random() * 0.08, 0);

    // body, leaning, with arms that hang or reach out
    pen.rotate(lean);
    pen.beginPath();
    pen.roundRect(-0.19, -1.02, 0.38, 0.58, 0.12);
    pen.fill();
    pen.lineWidth = 0.1;
    line(pen, -0.18, -0.92, reach < 0 ? -0.5 : -0.27, reach < 0 ? -0.86 : -0.45);
    line(pen, 0.18, -0.92, reach > 0 ? 0.5 : 0.27, reach > 0 ? -0.86 : -0.45);

    // head, tilted off its neck, with the last light of the sky on it
    pen.translate((random() - 0.5) * 0.14, -1.15);
    pen.beginPath();
    pen.ellipse(0, 0, 0.115, 0.145, (random() - 0.5) * 0.9, 0, 7);
    pen.fill();
    pen.strokeStyle = `rgb(255 176 90 / ${0.75 - 0.35 * near})`;
    pen.lineWidth = 0.022;
    pen.beginPath();
    pen.ellipse(0, 0, 0.115, 0.145, 0, Math.PI * 1.1, Math.PI * 1.9);
    pen.stroke();
    pen.restore();

}


function line(pen, x, y, toX, toY){

    pen.beginPath();
    pen.moveTo(x, y);
    pen.lineTo(toX, toY);
    pen.stroke();

}


// The same picture on every visit.
function dice(seed){

    return () => {

        seed = (seed * 16807) % 2147483647;

        return seed / 2147483647;

    };

}
