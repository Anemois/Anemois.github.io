// The office page: draws the 3D office, or the plain list of leads when 3D isn't available.
// Add ?nogl to the address to see the plain page on purpose.

const officeHost = document.getElementById("office");
const plain = document.getElementById("plain");


// whether this browser can draw WebGL at all, without keeping the test context
function hasWebGL() {

    if(new URLSearchParams(location.search).has("nogl"))
        return false;
    try {

        const c = document.createElement("canvas");
        const gl = c.getContext("webgl2") || c.getContext("webgl");
        gl?.getExtension("WEBGL_lose_context")?.loseContext();
        return !!gl;

    }
    catch {

        return false;

    }

}


function showPlain() {

    officeHost.hidden = true;
    plain.hidden = false;
    document.body.dataset.office = "plain";

}


async function start() {

    if(!hasWebGL())
        return showPlain();
    try {

        const { createOffice } = await import("./office/room.js");
        const office = createOffice(officeHost);
        // for the browser test: frame and draw-call counts
        window.office = office.info;
        document.body.dataset.office = "ready";

    }
    catch(err) {

        console.error(err);
        showPlain();

    }

}


start();
