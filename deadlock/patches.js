// Patch notes (#/patches), from the official forum feed through deadlock-api.com, and the
// per-hero "recent changes" lines the hero pages show.
import { esc, href, card, empty, day } from "./ui.js";


// The feed's HTML as plain lines ("- Lash: Grapple cooldown ...") without any markup.
export function patchLines(html) {

    const text = String(html || "")
        .replace(/<\s*(li)[^>]*>/gi, "\n- ")
        .replace(/<\s*(br|\/p|p|\/div|div|\/ul|ul|h\d|\/h\d)[^>]*>/gi, "\n")
        .replace(/<[^>]*>/g, "")
        .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'");
    return text.split("\n").map((l) => l.trim()).filter((l) => l && l !== "-");

}


// The newest patch posts, newest first.
export function patchList(ctx) {

    return ctx.live("patches", () => ctx.api.get("/v1/patches")).then((list) => [...(list || [])].sort((a, b) => Date.parse(b.pub_date) - Date.parse(a.pub_date)));

}


// Only links to the game's own forum and Steam pages are shown.
const safeLink = (u) => (/^https:\/\/(forums\.playdeadlock\.com|store\.steampowered\.com|steamcommunity\.com)\//.test(u || "") ? u : null);


// Lines from the last few patches that name this hero (or its abilities).
export async function changesFor(ctx, names, max = 3) {

    const list = await patchList(ctx).catch(() => []);
    // whole words, same case: "Seven" the hero, not "seven seconds"
    const res = names.filter(Boolean).map((n) => new RegExp(`(^|[^A-Za-z])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^A-Za-z])`));
    const out = [];
    for(const p of list.slice(0, 6)) {

        const lines = patchLines(p.content_encoded).filter((l) => res.some((re) => re.test(l)));
        if(lines.length)
            out.push({ t: Date.parse(p.pub_date) / 1000, title: p.title, lines: lines.slice(0, 12) });
        if(out.length >= max)
            break;

    }
    return out;

}


// A patch line with hero and item names turned into links.
function linkNames(ctx, line) {

    const { S, L } = ctx;
    let s = esc(line);
    const names = [
        ...Object.keys(S.assets.heroes).map((id) => [L.H(id).name, href("hero/" + L.H(id).slug)]),
        ...Object.keys(S.assets.items).map((id) => [L.I(id).name, href("item/" + L.I(id).slug)]),
    ].sort((a, b) => b[0].length - a[0].length);
    for(const [n, h] of names) {

        const at = s.indexOf(esc(n));
        if(at === 0 || (at > 0 && /^[-\s]*$/.test(s.slice(0, at)))) {

            s = s.slice(0, at) + `<a href="${h}">${esc(n)}</a>` + s.slice(at + esc(n).length);
            break;

        }

    }
    return s;

}


export async function patchesView(ctx, q) {

    let list = [];
    let err = "";
    try {

        list = await patchList(ctx);

    }
    catch(e) {

        err = e.message;

    }
    const open = q.p != null ? Number(q.p) : 0;
    return `<header class="dl-hero"><p class="kicker">Deadlock · patch notes</p><h1>Patch notes <span>from the official forum</span></h1>` +
        `<p class="lede">Hero and item names link to their pages, so you can see how a change is doing.</p></header>` +
        (err ? empty(`Could not load the patch notes (${err}).`) : "") +
        list.slice(0, 15).map((p, i) => {

            const lines = patchLines(p.content_encoded);
            const link = safeLink(p.link);
            return `<details class="dl-card patch"${i === open ? " open" : ""}><summary><b>${esc(p.title)}</b><span class="dl-dim">${esc(day(Date.parse(p.pub_date) / 1000))} · ${lines.length} lines</span></summary>` +
                `<ul class="notes">${lines.map((l) => `<li${/^- /.test(l) ? "" : ' class="head"'}>${linkNames(ctx, l.replace(/^- /, ""))}</li>`).join("")}</ul>` +
                (link ? `<p class="src"><a href="${esc(link)}">Read it on the forum</a></p>` : "") + `</details>`;

        }).join("");

}


// Used on hero pages.
export function changesCard(changes) {

    if(!changes.length)
        return "";
    return card("Recent changes", changes.map((c) => `<h4>${esc(day(c.t))} <small>${esc(c.title)}</small></h4><ul class="notes">${c.lines.map((l) => `<li>${esc(l.replace(/^- /, ""))}</li>`).join("")}</ul>`).join("") +
        `<p class="dl-dim small"><a href="${href("patches")}">All patch notes ›</a></p>`);

}
