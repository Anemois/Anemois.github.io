// The same reading over a player's recent games: which mistakes come back.
import { byTime, teamOf } from "./numbers.js";
import { analyseMatch } from "./analyse.js";


// the souls lost to deaths by a second, from [[second, souls]]
const lostBy = (list, t) => list?.findLast((x) => x[0] <= t)?.[1] || 0;

// a lobby's rows as a match. They carry less than its metadata (no soul sources), and only the player's own row has
// purchases. `fell`: what fell in it, {objectives, mid_boss}; `dropped`: the souls the player had lost to deaths by each sample
const matchOf = (r, lobby, isMe, fell, dropped) => ({
    ...fell,
    duration_s: r.duration_s, winning_team: r.won ? teamOf(r.team) : 1 - teamOf(r.team),
    players: lobby.map((x) => ({
        player_slot: x.player_slot, account_id: x.account_id, team: x.team, hero_id: x.hero_id, assigned_lane: x.assigned_lane, net_worth: x.net_worth,
        max_boss_damage: x.max_boss_damage, stats: byTime(dropped && isMe(x) ? (x.stats || []).map((s) => ({ ...s, gold_death_loss: lostBy(dropped, s.time_stamp_s) })) : x.stats || []), death_details: x.death_details, items: isMe(x) ? r.upgrades : [],
    })),
});


// rows: the player's own detail rows; lobbies: {match_id: all twelve players' rows}; opts: {itemCost, brawlOf(row),
// distsOf(brawl)} with the typical players per game, and `fell` and `dropped` by match id (matchOf): without `fell` nobody can be dead
// as an objective fell, the commonest mistake of all (one game in six). -> {games, list: [{key, games, n, cost, worst, share, perGame,
// costPerGame}]}, the costliest per game first.
export function recurring(rows, lobbies, accountId, { itemCost, brawlOf = () => false, distsOf = () => null, fell = null, dropped = null } = {}) {

    const isMe = (x) => Number(x.account_id) === Number(accountId), found = {};
    let games = 0;
    for(const r of rows) {

        const lobby = lobbies[r.match_id];
        if(!lobby || lobby.length < 10 || lobby.some((x) => x.player_slot == null))
            continue;
        const brawl = !!brawlOf(r), me = analyseMatch(matchOf(r, lobby, isMe, fell?.[r.match_id], dropped?.[r.match_id]), { itemCost, brawl, dists: distsOf(brawl) })?.players.find(isMe);
        if(!me)
            continue;
        games++;
        for(const m of me.mistakes) {

            // (without the souls their deaths cost, the unspent ones can't be told from those)
            if(m.key === "unspent" && dropped && !dropped[r.match_id])
                continue;
            const k = (found[m.key] ||= { key: m.key, games: 0, n: 0, cost: 0, worst: null });
            k.games++;
            k.n += m.n || 1;
            k.cost += m.cost || 0;
            if(m.cost != null && (!k.worst || m.cost > k.worst.cost))
                k.worst = { match_id: r.match_id, start_time: r.start_time, hero_id: r.hero_id, cost: m.cost };

        }

    }
    const list = Object.values(found).map((k) => ({ ...k, share: k.games / games, perGame: k.n / games, costPerGame: k.cost / games }))
        .sort((a, b) => b.costPerGame - a.costPerGame || b.share - a.share);
    return { games, list };

}
