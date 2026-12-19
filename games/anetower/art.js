// Design-space sizes shared by the canvas and the DOM overlays.
export const ART_W = 400;
export const ART_H = 500;
export const BOX = 320;
export const FOOT = 306;

const images = new Map();
const CACHE_LIMIT = 14;
let visit = 0;

// Age entries on use, but only scan for eviction when a new file is needed.
// The browser can still reuse its HTTP cache if the player revisits a wing.
function makeRoom(){
    if(images.size < CACHE_LIMIT)
        return;
    let oldest;
    for(const entry of images.values())
        if(!oldest || entry.used < oldest.used)
            oldest = entry;
    images.delete(oldest.path);
}

export function loadedArt(path, onLoad){
    if(!path)
        return null;
    let entry = images.get(path);
    if(!entry){
        makeRoom();
        const image = new Image();
        image.decoding = "async";
        entry = {path, image, ready: false, used: 0, redraw: onLoad};
        images.set(path, entry);
        image.onerror = () => {
            if(images.get(path) !== entry) return;
            entry.failed = true;
            entry.redraw?.();
        };
        image.onload = async () => {
            try { await image.decode?.(); } catch { /* drawImage can still use a loaded image */ }
            if(images.get(path) !== entry) return;
            entry.ready = Boolean(image.naturalWidth);
            entry.redraw?.();
        };
        image.src = new URL(path, import.meta.url).href;
    }
    if(!entry.ready && onLoad)
        entry.redraw = onLoad;
    entry.used = ++visit;
    return entry.ready ? entry.image : null;
}

// Avoid fetching a full portrait solely as a one-frame pose fallback.
export const cachedArt = path => images.get(path)?.ready ? images.get(path).image : null;
export const artFailed = path => images.get(path)?.failed === true;
export const faceURL = hero => new URL(hero.face, import.meta.url).href;
