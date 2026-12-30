// What a paper says while it waits, or when nothing came.

import { esc } from "./folders.js";

export const nothing = (text) => `<p class="nothing" role="status">${esc(text)}</p>`;
export const GONE = "No data came in. Reload the page to ask again.";
