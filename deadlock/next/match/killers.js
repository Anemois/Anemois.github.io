// What killed each hero and how long they were held, from Valve's damage matrix. Each series in it is
// cumulative and right-aligned to sample_time_s, and the samples are minutes apart (deadlock-api's notes).
const LETHAL = 4, CROWD = 6; // stat_type: damage taken in the 40 s or so before health reached 0, ms of crowd control

export const KILL_KINDS = ["gun", "ability", "melee", "other", "units"];
const KILL_GROUP = { Bullet: "gun", Ability: "ability", UnknownAbility: "ability", Melee: "melee", Misc: "other" };
export const CC_KINDS = ["stun", "sleep", "tether", "root", "silence", "slow"];
export const HELD = ["stun", "sleep", "tether", "root"]; // the ones that stop a hero moving

const isStat = (v, number, name) => (typeof v === "number" ? v === number : name.test(String(v)));
const zeros = (kinds) => Object.fromEntries(kinds.map((k) => [k, 0]));
const add = (box, key, v) => (box[key] = (box[key] || 0) + v);

// an exact source's kind from its class name: weapons, melee, items (upgrade_...), else a hero's ability
const sourceKind = (name) => (/weapon|bullet/i.test(name) ? "gun" : /melee/i.test(name) ? "melee" : /^upgrade_/i.test(name) ? "other" : "ability");


// The matrix's series that `read(stat type, source name, dealer)` answers for, by target: slot ->
// [{dealer, ...read's answer, upTo(k): the total at sample k}]. Slot 0 is every unit that is no hero.
function seriesOf(dm, read) {

    const det = dm?.source_details, times = dm?.sample_time_s;
    if(!det || !Array.isArray(times) || !times.length || !Array.isArray(dm.damage_dealers))
        return null;
    const by = new Map();
    for(const D of dm.damage_dealers)
        for(const S of D.damage_sources || []) {

            const i = S.source_details_index ?? 0, dealer = D.dealer_player_slot ?? 0;
            const what = read(det.stat_type?.[i], String(det.source_name?.[i] ?? ""), dealer);
            if(!what)
                continue;
            for(const P of S.damage_to_players || []) {

                const list = P.damage || [], late = times.length - list.length, target = P.target_player_slot ?? 0;
                if(!list.length || late < 0)
                    continue;
                if(!by.has(target))
                    by.set(target, []);
                by.get(target).push({ dealer, ...what, upTo: (k) => (k >= late && list[k - late]) || 0 });

            }

        }
    return by.size ? { by, times, end: times[times.length - 1] } : null;

}

// the first sample at or after t (the one that holds the moment), else the last
const sampleAfter = (times, t) => {

    const k = times.findIndex((x) => x >= t);
    return k < 0 ? times.length - 1 : k;

};


// {between(target, from, to, skip(dealer)), end}: the lethal damage a target took between two moments, as
// {total, kinds, dealers, guess}. Damage is listed under a group (Bullet, Ability, ...) and again under its
// exact source: a dealer's groups are read, or the exact sources sorted by class name (guess: true).
export function lethalOf(dm) {

    const M = seriesOf(dm, (type, name, dealer) => {

        const group = Object.hasOwn(KILL_GROUP, name);
        return isStat(type, LETHAL, /lethal/i) && { group, kind: !dealer ? "units" : group ? KILL_GROUP[name] : sourceKind(name) };

    });
    if(!M)
        return null;
    const between = (target, from, to, skip = () => false) => {

        const list = (M.by.get(target) || []).filter((x) => !x.dealer || !skip(x.dealer));
        const grouped = new Set(list.filter((x) => x.group).map((x) => x.dealer));
        const a = M.times.findLastIndex((x) => x <= from), b = sampleAfter(M.times, to);
        const out = { total: 0, kinds: zeros(KILL_KINDS), dealers: {}, guess: list.some((x) => x.dealer && !grouped.has(x.dealer)) };
        for(const x of list) {

            const v = Math.max(0, x.upTo(b) - (a < 0 ? 0 : x.upTo(a)));
            if(!v || x.group !== grouped.has(x.dealer))
                continue;
            out.total += v;
            out.kinds[x.kind] += v;
            add(out.dealers, x.dealer, v);

        }
        return out;

    };
    return { between, end: M.end };

}


// {upTo(target, t, skip(dealer)), end}: seconds of crowd control a target took by then, as {held, kinds,
// dealers}. held and dealers count only what stops a hero moving (two at once count twice).
export function ccOf(dm) {

    const M = seriesOf(dm, (type, name) => {

        const kind = isStat(type, CROWD, /crowd/i) && /CrowdControl_?([A-Za-z]+)$/i.exec(name)?.[1].toLowerCase();
        return CC_KINDS.includes(kind) && { kind };

    });
    if(!M)
        return null;
    const upTo = (target, t, skip = () => false) => {

        const k = sampleAfter(M.times, t), out = { held: 0, kinds: zeros(CC_KINDS), dealers: {} };
        for(const x of M.by.get(target) || []) {

            const v = skip(x.dealer) ? 0 : x.upTo(k) / 1000;
            if(!(v > 0))
                continue;
            out.kinds[x.kind] += v;
            if(HELD.includes(x.kind)) {

                out.held += v;
                add(out.dealers, x.dealer, v);

            }

        }
        return out;

    };
    return { upTo, end: M.end };

}


const mates = (p, players) => new Set(players.filter((x) => x.team === p.team).map((x) => x.player_slot));

// the hero who did the most of a dealers' list: {by, amount}, or null
const topOf = (dealers, players) => {

    const [slot, amount] = Object.entries(dealers).filter(([d]) => Number(d)).sort((a, b) => b[1] - a[1])[0] || [];
    const by = players.find((x) => x.player_slot === Number(slot));
    return by ? { by, amount } : null;

};


// One hero's deaths over the whole game by kind of damage, and the enemy hero who did most of it.
export function killedOf(p, players, lethal) {

    if(!lethal || !p.deaths.length)
        return null;
    const own = mates(p, players), L = lethal.between(p.player_slot, 0, Infinity, (d) => own.has(d));
    if(!L.total)
        return null;
    const top = topOf(L.dealers, players);
    return {
        total: L.total, shares: Object.fromEntries(KILL_KINDS.map((k) => [k, L.kinds[k] / L.total])), guess: L.guess,
        top: top && { hero_id: top.by.hero_id, slot: top.by.player_slot, share: top.amount / L.total },
    };

}


// How long enemy heroes held one hero over the game, and the one who held them most.
export function heldOf(p, players, cc) {

    if(!cc)
        return null;
    const own = mates(p, players), C = cc.upTo(p.player_slot, Infinity, (d) => !d || own.has(d));
    const top = topOf(C.dealers, players);
    return { held: C.held, kinds: C.kinds, top: top && C.held ? { hero_id: top.by.hero_id, share: top.amount / C.held } : null };

}
