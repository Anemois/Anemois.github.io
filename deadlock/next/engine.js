// Fetches and starts the office's own Godot engine (deadlock/engine/) with the room (deadlock/web/index.pck).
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


// `files`: {js, wasm, pck}, window.godot of the page. Nothing runs before everything is here
export async function fetchEngine(files) {

    const [make, wasm, pck] = await Promise.all([script(files.js), program(files.wasm), get(files.pck).then((r) => r.arrayBuffer())]);
    return { make, wasm, pck };

}


// Starts it on `canvas`: {run, stop} for its loop, which otherwise turns 60 times a second for good
export async function startEngine({ make, wasm, pck }, canvas) {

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
    // the page makes the sounds
    engine.callMain(["--main-pack", "index.pck", "--audio-driver", "Dummy", "--quiet"]);
    let runs = true;
    return {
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
