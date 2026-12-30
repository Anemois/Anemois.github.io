// Buy times of players who bought the same big items in the same order: the only times a buy is held
// against, never the API's mixed average. No DOM.

import { orderTimesKept, rivalsOf, ORDER_DAYS } from "../../core.js";
import { daysAgo } from "./client.js";

// The last balance patch: orders from before it say nothing about the game now. Move it with each one.
export const BALANCE_PATCH = "2026-11-26";


// what an answer is kept under
export const orderKey = ({ hero, buys, group, shares = false }) => `order-${group.key}-${hero}-${buys.map((x) => x.id + (shares ? "@" + Math.round(x.t) : "")).join(".")}`;


// `live(key, ask)`: the live-call cache; `buys`: the big items in the order bought, [{id, t}]; `group`:
// the rank group; `general`: the snapshot's general part (the hero's other usual items come from it);
// `shares`: also the share of those players who bought later. One answer per buy, since the balance
// patch and at most ORDER_DAYS back; none when the lookup fails or finds too few games. `live` is also told
// whether the answer is worth keeping: not when a call failed on the way (`onLost` hears of that too). `limit`: lookups at once
export function sameOrder({ api, live, onLost = () => {} }, { hero, buys, group, general, shares = false, limit = 3 }) {

    if(!hero || !buys.length)
        return Promise.resolve([]);
    const since = Math.max(daysAgo(ORDER_DAYS), Math.floor(Date.parse(BALANCE_PATCH) / 1000) || 0);
    let lost = false;
    const watched = { get: (...x) => api.get(...x).catch((e) => {

        lost = true;
        onLost();
        throw e;

    }) };
    return live(orderKey({ hero, buys, group, shares }), () => orderTimesKept(watched, { hero, buys, rivals: rivalsOf(general, hero, group), group, since, limit, shares }), () => !lost).catch(() => []);

}
