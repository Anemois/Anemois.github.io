// The files opened lately, as a list under the board. Data in, HTML out.

import { esc } from "./folders.js";
import { ago as since } from "./matches/screen.js";

const kindOf = (c) => (c.path.startsWith("match") ? "Match" : "Player");
const ago = (t) => since(t).replace(/^1 days/, "1 day");


// the plain page's list; nothing at all when no file was opened yet
export const casesList = (list) => (list.length ? `<section class="pl-cases"><h3>Open cases</h3><ul class="leads">` + list.map((c) =>
    `<li><a href="#/${esc(c.path)}"><small>${kindOf(c)}</small> ${esc(c.title)} <small>${esc(ago(c.t / 1000))}</small></a></li>`).join("") + `</ul></section>` : "");
