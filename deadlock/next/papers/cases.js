// The labels on the open cases' folders, and the same list for the plain page. Data in, HTML out.

import { esc } from "./folders.js";
import { ago as since } from "./matches/screen.js";

const kindOf = (c) => (c.path.startsWith("match") ? "Match" : "Player");
const ago = (t) => since(t).replace(/^1 days/, "1 day");
const said = (c) => `${kindOf(c)}: ${c.title}, opened ${ago(c.t / 1000)}`;


// one link per folder, newest first
export const casesPaper = (list) => `<h2 class="cs-title">Open cases</h2>` + list.map((c, i) =>
    `<a class="cs-case" href="#/${esc(c.path)}" data-i="${i}" title="${esc(c.title)}" aria-label="${esc(said(c))}">` +
    `<span class="cs-slip"><small>${kindOf(c)}</small><b>${esc(c.title)}</b><i>${esc(ago(c.t / 1000))}</i></span></a>`).join("");


// the plain page's list; nothing at all when no file was opened yet
export const casesList = (list) => (list.length ? `<section class="pl-cases"><h3>Open cases</h3><ul class="leads">` + list.map((c) =>
    `<li><a href="#/${esc(c.path)}"><small>${kindOf(c)}</small> ${esc(c.title)} <small>${esc(ago(c.t / 1000))}</small></a></li>`).join("") + `</ul></section>` : "");
