// Fetches and starts the office's own Godot engine (deadlock/engine/) with the room (deadlock/web/: its
// things in index.pck, its light and its surfaces as pictures).
// Godot's own loader stays unused: it can't unpack. The engine is sent gzipped and unpacked here, because
// not every server compresses .wasm by itself: 5 MB, not 22.

const get = async (url) => {

    const r = await fetch(url, { priority: "low" });
    if(!r.ok)
        throw new Error(`${url}: ${r.status}`);
    return r;

};


// engine/index.js is a plain script that leaves `Godot`, the function that makes an engine
const script = (src) => new Promise((come, fail) => {

    const tag = Object.assign(document.createElement("script"), { src, async: true, fetchPriority: "low", onload: () => come(window.Godot), onerror: () => fail(new Error(`${src} didn't come`)) });
    document.head.append(tag);

});


// The engine's program, compiled while it comes in. A server that marks .gz files as compressed answers has the
// browser unpack them, so the first two bytes decide
async function program(url) {

    const [look, all] = (await get(url)).body.tee(), reader = look.getReader();
    const { value = [] } = await reader.read();
    reader.cancel();
    const bytes = value[0] === 0x1f && value[1] === 0x8b ? all.pipeThrough(new DecompressionStream("gzip")) : all;
    return WebAssembly.compileStreaming(new Response(bytes, { headers: { "content-type": "application/wasm" } }));

}


// A grey picture as plain bytes, one a point: our small engine can't read .webp. The room's look.gd takes them
export async function grey(url) {

    const picture = await createImageBitmap(await (await get(url)).blob());
    const { width: w, height: h } = picture, c = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
    const bytes = new Uint8Array(w * h);
    // in strips, so that nothing holds the page up for long
    for(let y = 0, step = 256; y < h; y += step) {

        c.drawImage(picture, 0, y, w, step, 0, 0, w, step);
        const p = c.getImageData(0, 0, w, step).data;
        for(let i = 0, to = y * w; i < p.length; i += 4)
            bytes[to++] = p[i];
        await new Promise((r) => setTimeout(r));

    }
    picture.close();
    return bytes;

}


// some browsers hand out made-up points against tracking: the room would be noise
function readable() {

    const c = new OffscreenCanvas(8, 8).getContext("2d");
    c.fillStyle = "#808080";
    c.fillRect(0, 0, 8, 8);
    return c.getImageData(0, 0, 8, 8).data.every((v, i) => i % 4 === 3 || Math.abs(v - 128) < 4);

}


// `files`: {js, wasm, pck, light, skins}, window.godot of the page. Nothing runs before everything is here
export async function fetchEngine(files) {

    if(!readable())
        throw new Error("this browser doesn't let pictures be read");
    const [make, wasm, pck, light, skins] = await Promise.all([script(files.js), program(files.wasm), get(files.pck).then((r) => r.arrayBuffer()), grey(files.light), grey(files.skins)]);
    return { make, wasm, pck, light, skins };

}


// Starts it on `canvas`: {run, stop} for its loop, which otherwise turns 60 times a second for good; put(name, bytes): a picture that comes later
export async function startEngine({ make, wasm, pck, light, skins }, canvas) {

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
    engine.copyToFS("light.grey", light.buffer);
    engine.copyToFS("skins.grey", skins.buffer);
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
