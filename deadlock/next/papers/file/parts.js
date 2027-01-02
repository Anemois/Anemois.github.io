// What every paper is written with: how numbers, dates and times are printed, a labelled figure and a block. Data in, HTML out.

import { esc } from "../folders.js";
import { verdict, avg } from "../../data/scores.js";

export { esc };
export const pct = (x, d = 1) => (x == null || !isFinite(x) ? "–" : (x * 100).toFixed(d) + "%");
// (toLocaleString and toLocaleDateString look their language up anew each time: a third of the work of typing a file)
const figures = {}, days = new Intl.DateTimeFormat("en-US", {month: "short", day: "numeric"});
export const num = (x, d = 0) => (x == null || !isFinite(x) ? "–" : (figures[d] ||= new Intl.NumberFormat("en-US", {maximumFractionDigits: d, minimumFractionDigits: d})).format(x));
export const r0 = (x) => (x == null || !isFinite(x) ? "–" : String(Math.round(x)));
export const dec = (x, d = 1) => (x == null || !isFinite(x) ? "–" : x.toFixed(d));
export const sgnNum = (x, d = 1) => (x == null || !isFinite(x) ? "–" : (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(d));
export const kda = (k, d, a) => ((k + a) / Math.max(1, d)).toFixed(2);
export const day = (t) => (isFinite(t) ? days.format(t * 1000) : "–");
export const mmss = (s) => {

    if(s == null || !isFinite(s))
        return "–";
    const t = Math.round(s);
    return `${t < 0 ? "-" : ""}${Math.floor(Math.abs(t) / 60)}:${String(Math.abs(t) % 60).padStart(2, "0")}`;

};
export const short = (x) => {

    if(x == null || !isFinite(x))
        return "–";
    return Math.abs(x) >= 1e6 ? (x / 1e6).toFixed(1) + "M" : Math.abs(x) >= 1e3 ? (x / 1e3).toFixed(1) + "k" : String(Math.round(x));

};
// above typical is underlined, below typical is red
export const tone = (x) => (x == null ? "" : x >= 0.515 ? "up" : x <= 0.485 ? "down" : "");
export { verdict, avg };
// a build category's name; the game's own default names come as tokens: "#Citadel_HeroBuilds_EarlyGame" -> "Early game"
export const catName = (n) => {

    const m = /^#Citadel_HeroBuilds_(\w+)$/.exec(n || "");
    if(!m)
        return n || "";
    const words = m[1].replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").toLowerCase();
    return words.charAt(0).toUpperCase() + words.slice(1);

};

// the files a name or a game leads to
export const heroLink = (H, h) => `#/hero/${encodeURIComponent(H(h).slug || h)}`;
export const itemLink = (I, id) => `#/item/${encodeURIComponent(I(id).slug || id)}`;
export const matchLink = (r) => `#/match/${r.match_id}?p=${r.account_id}`;

const fmt = (M, v) => (M.fmt === "pct" ? pct(v, 1) : M.fmt === "dec" ? dec(v) : num(v));
export { fmt };


// a labelled figure
export const fig = (label, value, sub = "") => `<div class="fig"><dt>${esc(label)}</dt><dd>${value}</dd>${sub ? `<small>${sub}</small>` : ""}</div>`;
export const figs = (list, cls = "") => `<dl class="figs ${cls}">${list.join("")}</dl>`;
export const block = (title, body) => (body ? `<section class="block"><h3>${title}</h3>${body}</section>` : "");
