// Fetches and starts the office's own Godot engine (deadlock/engine/) with the room (deadlock/web/: its
// things in index.pck.gz, its light and its surfaces as pictures).
// Godot's own loader stays unused: it can't unpack. The engine is sent gzipped and unpacked here, because
// not every server compresses .wasm by itself: 5 MB, not 22.

// `asked`: the answer, where it is on its way already; asked for anew if it doesn't come (the browser had put it away)
const get = async (url, asked) => {

    const r = await asked?.catch(() => null) || await fetch(url, { priority: "low" });
    if(!r.ok)
        throw new Error(`${url}: ${r.status}`);
    return r;

};


// engine/index.js is a plain script that leaves `Godot`, the function that makes an engine
const script = (src) => new Promise((come, fail) => {

    const tag = Object.assign(document.createElement("script"), { src, async: true, fetchPriority: "low", onload: () => come(window.Godot), onerror: () => fail(new Error(`${src} didn't come`)) });
    document.head.append(tag);

});


// A .gz file, unpacked while it comes in. A server that marks these as compressed answers has the browser unpack them, so the
// first two bytes decide
async function unpacked(url, asked, type) {

    const [look, all] = (await get(url, asked)).body.tee(), reader = look.getReader();
    const { value = [] } = await reader.read();
    reader.cancel();
    const bytes = value[0] === 0x1f && value[1] === 0x8b ? all.pipeThrough(new DecompressionStream("gzip")) : all;
    return new Response(bytes, { headers: { "content-type": type } });

}


// A grey picture as plain bytes, one a point: our small engine can't read .webp. The room's look.gd takes them.
// A square, and squares under each other, come with their smaller and smaller copies, the way Godot lays them: half the size each, a point the
// mean of four, down to one. Seven million points are 0.2 to 0.3 s of work, so a worker does it, beside the page and the engine that starts.
// (Its script is this function's own text: nothing from outside it may be named in here)
async function points(blob) {

    const picture = await createImageBitmap(blob), { width: w, height: h } = picture;
    const c = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
    c.drawImage(picture, 0, 0);
    picture.close();
    const all = new Uint32Array(c.getImageData(0, 0, w, h).data.buffer), squares = h % w ? 0 : h / w;
    const bytes = new Uint8Array(squares ? squares * (4 * w * w - 1) / 3 : w * h);
    let at = 0;
    for(let n = 0; n < (squares || 1); n++) {

        const from = n * w * w, count = squares ? w * w : w * h;
        for(let i = 0; i < count; i++)
            bytes[at + i] = all[from + i];
        for(let side = squares ? w : 1; side > 1; side /= 2) {

            const to = at + side * side, half = side / 2;
            for(let y = 0; y < half; y++)
                for(let x = 0, i = at + 2 * y * side; x < half; x++, i += 2)
                    bytes[to + y * half + x] = (bytes[i] + bytes[i + 1] + bytes[i + side] + bytes[i + side + 1] + 2) >> 2;
            at = to;

        }
        at += 1;

    }
    return bytes;

}
const WORK = `${points}; onmessage = (e) => ${points.name}(e.data).then((bytes) => postMessage(bytes, [bytes.buffer]), () => postMessage(null))`;

async function read(url, asked) {

    const blob = await (await get(url, asked)).blob(), script = URL.createObjectURL(new Blob([WORK], { type: "text/javascript" }));
    let worker = null;
    const bytes = await new Promise((come) => {

        try {

            worker = new Worker(script);
            Object.assign(worker, { onmessage: (e) => come(e.data), onerror: () => come(null) });
            worker.postMessage(blob);

        }
        catch {

            come(null);

        }

    });
    worker?.terminate();
    URL.revokeObjectURL(script);
    // (no worker here, or none that can draw)
    return bytes || points(blob);

}


// Read, they are kept for the next visit: reading takes 0.1 s then, just when all else is there. `LATER`: once the room stands, ms
const LATER = 5000;
const store = () => caches.open("dl-room-2");
async function keep(url, bytes) {

    const kept = await store(), plain = (address) => new URL(address, location.href).pathname;
    // (another version of the same picture is of no use any more)
    await Promise.all((await kept.keys()).filter((r) => plain(r.url) === plain(url)).map((r) => kept.delete(r)));
    await kept.put(url, new Response(bytes));
    // (what they lay in before Dec 30, without their copies)
    await caches.delete("dl-room");

}

export async function grey(url, asked) {

    const had = await store().then((kept) => kept.match(url)).catch(() => null);
    if(had)
        return new Uint8Array(await had.arrayBuffer());
    const bytes = await read(url, asked);
    setTimeout(() => keep(url, bytes).catch(() => {}), LATER);
    return bytes;

}


// some browsers hand out made-up points against tracking: the room would be noise
function readable() {

    const c = new OffscreenCanvas(8, 8).getContext("2d", { willReadFrequently: true });
    c.fillStyle = "#808080";
    c.fillRect(0, 0, 8, 8);
    return c.getImageData(0, 0, 8, 8).data.every((v, i) => i % 4 === 3 || Math.abs(v - 128) < 4);

}


// `files`: {js, wasm, pck, light, skins}, window.godot of the page; `coming`: answers to some of them. Nothing runs before everything is here
export async function fetchEngine(files, coming = {}) {

    const all = Promise.all([script(files.js), WebAssembly.compileStreaming(unpacked(files.wasm, coming.wasm, "application/wasm")), unpacked(files.pck, coming.pck, "application/octet-stream").then((r) => r.arrayBuffer()), grey(files.light, coming.light), grey(files.skins, coming.skins)]);
    all.catch(() => {});
    if(!readable())
        throw new Error("this browser doesn't let pictures be read");
    const [make, wasm, pck, light, skins] = await all;
    return { make, wasm, pck, light, skins };

}


// Starts it on `canvas`: {run, stop} for its loop, which otherwise turns 60 times a second for good; put(name, bytes): a picture that comes later.
// `more`: pictures that are here now, by name
export async function startEngine({ make, wasm, pck, light, skins }, canvas, more = {}) {

    const engine = await new Promise((come, fail) => make({
        // here already, so nothing is fetched
        instantiateWasm(imports, done) {

            WebAssembly.instantiate(wasm, imports).then((instance) => done(instance, wasm), fail);
            return {};

        },
        locateFile: (name) => name,
        // without this a stopped loop ends the program
        noExitRuntime: true,
        print: () => {},
        printErr: (...said) => console.warn(...said),
    }).then(come, fail));
    await engine.initFS([]);
    // 2: the canvas is as large as the window
    engine.initConfig({ canvas, canvasResizePolicy: 2, locale: "en", focusCanvas: false });
    engine.copyToFS("index.pck", pck);
    for(const [name, bytes] of Object.entries({ light, skins, ...more }))
        engine.copyToFS(`${name}.grey`, bytes.buffer);
    // the page makes the sounds
    engine.callMain(["--main-pack", "index.pck", "--audio-driver", "Dummy", "--quiet"]);
    let runs = true;
    return {
        put: (name, bytes) => engine.copyToFS(`${name}.grey`, bytes.buffer),
        run() {

            if(!runs)
                engine.resumeMainLoop();
            runs = true;

        },
        stop() {

            if(runs)
                engine.pauseMainLoop();
            runs = false;

        },
    };

}
