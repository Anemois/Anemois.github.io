// The item list (#/items) and one item's page (#/item/<name>).
import { itemTags, HELP } from "./caveats.js";
import { esc, pct, num, mmss, href, img, tone, bar, help, tagHtml, tabs, sortTable, card, empty, stat } from "./ui.js";


const SLOTS = [{ k: "all", label: "All" }, { k: "weapon", label: "Weapon" }, { k: "vitality", label: "Vitality" }, { k: "spirit", label: "Spirit" }];
const TIER_TABS = [{ k: "all", label: "All tiers" }, { k: "1", label: "800" }, { k: "2", label: "1,600" }, { k: "3", label: "3,200" }, { k: "4", label: "6,400" }];


// Every shop item with its all-rank numbers; buy rate is the share of players who bought it.
export function itemRows(ctx) {

    const { S, L } = ctx;
    const players = S.general.groups.all.player_rows || S.general.item_scale || 1;
    const pros = Object.fromEntries((S.pro.cohorts.pro.items || []).map((i) => [i.item_id, i]));
    return S.general.items.filter((i) => S.assets.items[i.item_id]).map((i) => ({
        ...i,
        name: L.I(i.item_id).name,
        slot: L.I(i.item_id).slot,
        tier: L.I(i.item_id).tier,
        buy: i.matches / players,
        pro: pros[i.item_id] || null,
    }));

}


export function itemsView(ctx, q) {

    const { L } = ctx;
    const slot = q.slot || "all", tier = q.tier || "all";
    const link = (extra) => href("items", { slot: slot === "all" ? null : slot, tier: tier === "all" ? null : tier, sort: q.sort, dir: q.dir, ...extra });
    const rows = itemRows(ctx).filter((r) => (slot === "all" || r.slot === slot) && (tier === "all" || String(r.tier) === tier));
    const maxBuy = Math.max(...rows.map((r) => r.buy), 0.0001);
    const cols = [
        { k: "name", label: "Item", get: (r) => r.name, fmt: (r) => L.itemLink(r.item_id) + tagHtml(r.name, r) },
        { k: "tier", label: "Cost", n: 1, get: (r) => r.tier * 1e6 + r.buy, fmt: (r) => num(L.I(r.item_id).cost) },
        { k: "buy", label: "Bought by", get: (r) => r.buy, fmt: (r) => `${bar(r.buy, maxBuy)}${pct(r.buy, r.buy < 0.1 ? 1 : 0)}`, title: "Share of players who bought it at least once" },
        { k: "wr", label: "Win rate", n: 1, get: (r) => r.win_rate, fmt: (r) => `<b class="${tone(r.win_rate)}">${pct(r.win_rate)}</b>` },
        { k: "split", label: "Early → late buyers", n: 1, get: (r) => (r.wr_early != null ? r.wr_early - r.wr_late : null), fmt: (r) => (r.wr_early != null ? `${pct(r.wr_early, 0)} → ${pct(r.wr_late, 0)}` : "–"), title: "Win rate of players who finished it before and after the usual time" },
        { k: "t", label: "Usual buy", n: 1, get: (r) => r.avg_buy_s, fmt: (r) => mmss(r.avg_buy_s) },
        { k: "pro", label: "Pros", n: 1, get: (r) => r.pro?.buy_rate, fmt: (r) => (r.pro ? pct(r.pro.buy_rate, 0) : "–"), title: "Share of pro players' games with the item this week" },
    ];
    return `<header class="dl-hero"><p class="kicker">Deadlock · ${rows.length} items · ranked, last ${ctx.S.general.window.days} days</p>` +
        `<h1>Items <span>&amp; when they are bought</span></h1>` +
        `<p class="lede">How many players buy each item, how they do with it, and when they usually finish it. Tags flag win rates that mislead; click one to see why.</p></header>` +
        `<div class="dl-bar">${tabs(SLOTS, slot, (k) => link({ slot: k === "all" ? null : k }))}${tabs(TIER_TABS, tier, (k) => link({ tier: k === "all" ? null : k }), "small")}${help("winrate", "Reading win rates")}</div>` +
        (rows.length ? sortTable({ cols, rows, sort: q.sort || "buy", dir: q.dir, link: (k, dir) => link({ sort: k, dir }), cls: "items" }) : empty("No items match."));

}


export function itemView(ctx, slug) {

    const { S, L } = ctx;
    const id = L.itemBySlug(slug);
    if(id == null)
        return `<h1>No item called “${esc(slug)}”</h1><p><a href="${href("items")}">All items</a></p>`;
    const it = L.I(id);
    const r = itemRows(ctx).find((x) => x.item_id === id);
    const tags = itemTags(it.name, r || {});

    const head =
        `<header class="dl-itemhead slot-${esc(it.slot)}">${img(it.icon, it.name, "big")}<div>` +
        `<p class="kicker">${esc(it.slot)} · tier ${esc(it.tier)} · ${num(it.cost)} souls${it.active ? " · active" : ""}</p>` +
        `<h1>${esc(it.name)}</h1>${it.desc ? `<p class="role">${esc(it.desc)}</p>` : ""}</div></header>`;
    const strip = r
        ? `<div class="dl-strip">` +
          stat(`<span class="${tone(r.win_rate)}">${pct(r.win_rate)}</span>`, "Win rate", "all ranks") +
          stat(pct(r.buy, 1), "Bought by", "of players") +
          stat(mmss(r.avg_buy_s), "Usual buy", "average finish") +
          (r.wr_early != null ? stat(`${pct(r.wr_early, 0)} → ${pct(r.wr_late, 0)}`, "Early → late", "buyers' win rate") : "") +
          stat(r.pro ? pct(r.pro.buy_rate, 0) : "–", "Pros", r.pro ? `win ${pct(r.pro.win_rate, 0)}` : "this week") +
          `</div>`
        : "";

    // which heroes buy it, from the per-hero item numbers
    const games = Object.fromEntries(S.general.groups.all.heroes.map((h) => [h.hero_id, h]));
    const heroes = Object.entries(S.general.hero_items || {}).flatMap(([hid, list]) => {

        const x = list.find(([iid]) => iid === id);
        const g = games[hid];
        return x && g && S.assets.heroes[hid] ? [{ hero: Number(hid), buy: x[1] / g.matches, wr: x[2] / x[1], base: g.win_rate, t: x[3] }] : [];

    });
    const cols = [
        { k: "hero", label: "Hero", get: (x) => L.H(x.hero).name, fmt: (x) => L.heroLink(x.hero) },
        { k: "buy", label: "Bought in", n: 1, get: (x) => x.buy, fmt: (x) => pct(x.buy, 0) },
        { k: "wr", label: "Win rate", n: 1, get: (x) => x.wr, fmt: (x) => `<span class="${tone(x.wr, x.base)}">${pct(x.wr)}</span>`, title: "Coloured against the hero's own win rate" },
        { k: "vs", label: "vs hero", n: 1, get: (x) => x.wr - x.base, fmt: (x) => `${x.wr - x.base >= 0 ? "+" : "−"}${Math.abs((x.wr - x.base) * 100).toFixed(1)}` },
        { k: "t", label: "Usual buy", n: 1, get: (x) => x.t, fmt: (x) => mmss(x.t) },
    ];
    const why = tags.length
        ? card("Before you read its win rate", tags.map((t) => `<div class="why"><span class="tag tag-${t.k}">${esc(t.t)}</span> ${esc(t.why)} <span class="dl-dim">${esc(HELP[t.k]?.instead || "")}</span></div>`).join(""))
        : "";
    return head + strip + `<div class="dl-cols"><div class="main">` +
        card("Heroes that buy it most", heroes.length
            ? `<p class="dl-dim">Win rates are coloured against each hero's own win rate, which is the fair comparison.</p>` + sortTable({ cols, rows: heroes.sort((a, b) => b.buy - a.buy).slice(0, 20), sort: "buy", dir: "desc", cls: "compact" })
            : empty("No per-hero numbers yet."), help("winrate")) +
        `</div><aside>${why}</aside></div>`;

}
