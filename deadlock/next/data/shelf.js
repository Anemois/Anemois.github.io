// What stands on the item shelf of godot.html (shelf.js): one price with a shelf for each type, or one type with a shelf for each price, the
// item that wins most first. Win rates are only ever compared on one price: whoever is ahead can afford more, so what costs more wins more. No DOM.

import { TYPES, TIERS, findItem, shelfAddress } from "./items.js";

// the price that is shown when the address names none: the one where the choice matters most
export const FIRST = "4";
// the few beyond these stand at the end of the scale
const LOW = 0.44, HIGH = 0.62;
// of an item that hardly anyone bought nobody can say how much it wins
const FEW = 500;

const held = (rate) => Math.max(LOW, Math.min(HIGH, rate));
const thin = (r) => (r.matches < FEW ? 1 : 0);
const typeOf = (k) => TYPES.find((t) => t.k === k);
const tierOf = (k) => TIERS.find((t) => t.k === String(k));

const onShelf = (rows, slot, tier) => rows.filter((r) => r.slot === slot && String(r.tier) === tier).sort((a, b) => thin(a) - thin(b) || b.win_rate - a.win_rate || a.name.localeCompare(b.name));


// `state`: shelfState of the address. -> {by: "tier" or "slot", key, shelves: [{key, label, unit, href, rows, foot, out}]}; `foot`: the win rate that
// lies on the board (all shelves of one price have the same), `out`: an old address asked for another type alone
export function rackOf(rows, { slot, tier }) {

    if(slot !== "all" && tier === "all")
        return { by: "slot", key: slot, shelves: TIERS.map((t) => {

            const on = onShelf(rows, slot, t.k);
            return { key: t.k, label: t.label, unit: "souls", href: shelfAddress({ tier: t.k }), rows: on, foot: footOf(on), out: false };

        }) };
    const key = tier === "all" ? FIRST : tier, foot = footOf(rows.filter((r) => String(r.tier) === key));
    return { by: "tier", key, shelves: TYPES.map((t) => ({ key: t.k, label: t.label, unit: "", href: shelfAddress({ slot: t.k }), rows: onShelf(rows, t.k, key), foot, out: slot !== "all" && slot !== t.k })) };

}


// never above 50%, so the red line is always there
const footOf = (rows) => Math.min(0.5, ...rows.map((r) => held(r.win_rate)));

// how far an item stands over the board, in points of win rate
export const over = (rate, foot) => (held(rate) - foot) * 100;

// the most points any price needs from its board to its best item: so a point is as high on every shelf
export const spanOf = (rows) => Math.max(4, ...TIERS.map((t) => {

    const on = rows.filter((r) => String(r.tier) === t.k);
    return on.length ? over(Math.max(...on.map((r) => r.win_rate)), footOf(on)) : 0;

}));


// the item that wins most at each price
export const bests = (rows) => TIERS.map((t) => ({ ...t, best: rows.filter((r) => String(r.tier) === t.k).sort((a, b) => thin(a) - thin(b) || b.win_rate - a.win_rate)[0] || null }));

export const named = (r) => ({ type: typeOf(r.slot)?.label || "", price: tierOf(r.tier)?.label || "" });


// who a typed name calls: the one it means first (findItem), then the others that have it in their name, the best first. One that stands
// `here` goes before the others, so the shelves only change once nothing on them is meant
export function calledBy(rows, text, here = () => false) {

    const means = findItem(rows, text);
    if(!means)
        return [];
    const near = means.name.toLowerCase() === text.trim().toLowerCase() ? null : findItem(rows.filter(here), text), first = near || means;
    const t = text.trim().toLowerCase(), at = (r) => r.name.toLowerCase().split(/[\s-]+/).some((w) => w.startsWith(t)) || r.name.toLowerCase().startsWith(t);
    const by = at(first) ? at : (r) => r.name.toLowerCase().includes(t);
    return [first, ...rows.filter((r) => r !== first && by(r)).sort((a, b) => here(b) - here(a) || b.win_rate - a.win_rate)];

}
