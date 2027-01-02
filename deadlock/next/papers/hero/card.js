import { esc } from "../file/parts.js";

// a picture printed in greys; it goes when it fails to load, and the words beside it stay
export const print = (src, cls = "") => (/^https?:\/\//.test(src || "") ? `<img src="${esc(src)}" alt="" class="${cls}" loading="lazy" decoding="async" onerror="this.remove()">` : "");
