// The ranked leaderboard (#/leaderboard), per region and optionally per hero, from the game's
// own leaderboard through deadlock-api.com.
import { esc, num, href, tabs, empty } from "./ui.js";


const REGIONS = [{ k: "Europe", label: "Europe" }, { k: "NAmerica", label: "North America" }, { k: "Asia", label: "Asia" }, { k: "SAmerica", label: "South America" }, { k: "Oceania", label: "Oceania" }];
const PAGE = 100;


export async function leaderboardView(ctx, q) {

    const { S, L } = ctx;
    const region = REGIONS.some((r) => r.k === q.region) ? q.region : "Europe";
    const hero = L.heroBySlug(q.hero || "");
    const page = Math.max(0, Number(q.page) || 0);
    const link = (extra) => href("leaderboard", { region: region === "Europe" ? null : region, hero: q.hero, ...extra });

    let entries = [];
    let err = "";
    try {

        const r = await ctx.live(`lb-${region}-${hero}`, () => ctx.api.get(`/v1/leaderboard/${region}${hero != null ? "/" + hero : ""}`));
        entries = r.entries || [];

    }
    catch(e) {

        err = e.message;

    }
    const pros = Object.fromEntries(S.pro.players.map((p) => [p.account_id, p]));
    const heroIds = Object.keys(S.assets.heroes).map(Number).filter((id) => L.H(id).active).sort((a, b) => L.H(a).name.localeCompare(L.H(b).name));
    const picker = `<select class="dl-select" data-nav aria-label="Leaderboard for a hero"><option value="${link({ hero: null, page: null })}">All heroes</option>${heroIds.map((id) => `<option value="${link({ hero: L.H(id).slug, page: null })}"${id === hero ? " selected" : ""}>${esc(L.H(id).name)}</option>`).join("")}</select>`;
    const shown = entries.slice(page * PAGE, (page + 1) * PAGE);
    const rows = shown.map((e) => {

        // names are not unique: link only when the API found exactly one account
        const ids = e.possible_account_ids || [];
        const id = ids.length === 1 ? ids[0] : null;
        const pro = ids.map((x) => pros[x]).find(Boolean);
        const name = esc(e.account_name || "Hidden");
        return `<tr><td class="n pos">${num(e.rank)}</td>` +
            `<td>${id ? `<a href="${href("player/" + id)}">${name}</a>` : name}${pro?.dlns ? '<span class="tag">DLNS</span>' : ""}${ids.length > 1 ? `<small class="dl-dim"> ${ids.length} accounts share this name</small>` : ""}</td>` +
            `<td><span class="hs">${(e.top_hero_ids || []).slice(0, 3).map((h) => (S.assets.heroes[h] ? L.heroIcon(h, "small") : "")).join("")}</span></td></tr>`;

    }).join("");
    const pages = Math.ceil(entries.length / PAGE);
    return `<header class="dl-hero"><p class="kicker">Deadlock · ranked leaderboard${hero != null ? " · " + esc(L.H(hero).name) : ""}</p><h1>Leaderboard <span>top ${num(entries.length)}</span></h1>` +
        `<p class="lede">The game's own ranked leaderboard. Click a name to open the player, when the name points to one account.</p></header>` +
        `<div class="dl-bar">${tabs(REGIONS, region, (k) => link({ region: k === "Europe" ? null : k, page: null }))}${picker}</div>` +
        (err ? empty(`Could not load the leaderboard (${err}).`) : "") +
        (rows ? `<div class="dl-scroll"><table class="dl-tbl lb"><thead><tr><th class="n">#</th><th>Player</th><th>Top heroes</th></tr></thead><tbody>${rows}</tbody></table></div>` : err ? "" : empty("No entries.")) +
        (pages > 1 ? `<nav class="dl-tabs small pager">${Array.from({ length: pages }, (_, i) => `<a href="${link({ page: i || null })}"${i === page ? ' class="on"' : ""}>${i * PAGE + 1}–${Math.min(entries.length, (i + 1) * PAGE)}</a>`).join("")}</nav>` : "");

}
