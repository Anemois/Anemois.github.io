// Where each player's time went once the lanes broke up, from Valve's combat_type.
import { downAt } from "./numbers.js";
import { combatKind, tracksOf } from "./paths.js";

export const TIME_FROM = 600; // read from 10:00 on, when most heroes have left their lane ...
const TIME_MIN = 300; // ... in games that went at least this long past it
export const LATE_FROM = 1200; // the late game's time use is read from 20:00 on, ...
const LATE_ALIVE = 300; // ... when the hero was alive for at least this long of it
const COVERED = 0.9; // a path must cover this share of the time to speak for the game

const none = () => ({ npc: 0, neutral: 0, heroes: 0, out: 0, dead: 0 });
const shares = (n, total) => Object.fromEntries(Object.entries(n).map(([kind, v]) => [kind, v / total]));


// slot -> each kind's share of the time from 10:00 on: npc (troopers and structures), neutral (camps,
// Sinners, Mid Boss), heroes, out (of combat) and dead; farm (npc + neutral) and farmAlive (the same of
// the time alive, so deaths, costed on their own, don't lower it); late: the same from 20:00 on, alive
// only. Null without combat_type or when the game was too short.
export function timeUseOf(mp, players, dur, tracks = tracksOf(mp, players)) {

    const step = Number(mp?.interval_s) || 0;
    if(!step || !tracks || dur < TIME_FROM + TIME_MIN)
        return null;
    const first = Math.ceil(TIME_FROM / step), last = Math.floor(dur / step);
    const out = new Map();
    for(const p of players) {

        const k = tracks.get(p.player_slot), types = k?.path.combat_type;
        if(!Array.isArray(types))
            continue;
        const all = none(), late = none();
        let total = 0, lateAlive = 0;
        for(let j = first; j <= last; j++) {

            const t = j * step, i = k.index(t);
            if(i < 0 || i >= types.length)
                continue;
            // 0 health without a death is a Rejuvenator revive: a few seconds that count as down
            const kind = !k.alive(i) || downAt(p, t) ? "dead" : combatKind(types[i]);
            all[kind]++;
            total++;
            if(t >= LATE_FROM && kind !== "dead") {

                late[kind]++;
                lateAlive++;

            }

        }
        if(total < (last - first + 1) * COVERED)
            continue;
        const share = shares(all, total), farmed = all.npc + all.neutral;
        out.set(p.player_slot, {
            ...share, farm: share.npc + share.neutral, farmAlive: total > all.dead ? farmed / (total - all.dead) : 0,
            late: lateAlive * step >= LATE_ALIVE ? { ...shares(late, lateAlive), farm: (late.npc + late.neutral) / lateAlive, alive: lateAlive * step } : null,
        });

    }
    return out.size ? out : null;

}
