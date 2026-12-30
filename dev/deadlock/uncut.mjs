// snapshot.json has its rates cut to 5 decimals; the job packs them uncut. Put them back where the
// counts say what they were, so both sides divide the same numbers.
// Used by files.mjs and pages.mjs.
export function uncut(S) {

    const walk = (x) => {

        if(!x || typeof x !== "object")
            return;
        const games = x.matches ?? x.games;
        if(typeof x.win_rate === "number" && games)
            x.win_rate = (x.wins ?? Math.round(x.win_rate * games)) / games;
        Object.values(x).forEach(walk);

    };
    walk(S);
    for(const g of Object.values(S.general.groups))
        for(const h of g.heroes)
            h.pick_rate = (h.matches * 12) / g.player_rows;
    for(const b of S.general.bans)
        b.ban_rate = b.bans / b.matches;
    for(const r of [{cohorts: S.pro.cohorts}, ...Object.values(S.pro.ranges)])
        for(const c of Object.values(r.cohorts)) {

            c.heroes.forEach((h) => (h.pick_share = h.games / c.player_games));
            c.items.forEach((i) => (i.buy_rate = i.games / c.player_games));

        }
    for(const b of Object.values(S.pro.cohorts.pro.builds))
        [...b.items, ...b.path, ...b.situational].forEach((i) => (i.buy_rate = i.games / b.games));
    return S;

}


// The cut also moves a number that lay just under half a digit onto it, and the page then prints 8.0 for
// 7.949998 where the small file, cut once, rightly says 7.9. `U`: the same numbers from the small files;
// such numbers are put back on the side they came from.
export function offHalves(S, U) {

    for(const [key, g] of Object.entries(S.general.groups))
        for(const h of g.heroes) {

            const u = U.general.groups[key]?.heroes.find((x) => x.hero_id === h.hero_id);
            for(const [mine, theirs, k, digits] of [[h.avg, u?.avg, "k", 1], [h.avg, u?.avg, "d", 1], [h.avg, u?.avg, "a", 1], [h, u, "kda", 2]]) {

                const half = mine?.[k] * 10 ** digits * 2;
                if(theirs?.[k] != null && Math.abs(half - Math.round(half)) < 1e-7 && Math.round(half) % 2 === 1)
                    mine[k] += Math.sign(theirs[k] - mine[k]) * 4e-6;

            }

        }
    return S;

}
