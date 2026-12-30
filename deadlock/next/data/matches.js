// One match's answers, asked in one wave and kept in the browser. No DOM: Node passes fakes.
//
//   the match   what Valve recorded of it, from the API; cut to what its file reads (trimMatch)
//   the names   its players on Steam, asked by the match's id, so they don't wait for the match
//
// A match never changes, so one in the store is never asked for again; the names stay as they were that day.

import { forTheDay } from "./cache.js";

// of the record in the store: another number and the stored ones are left alone. One more when trimMatch keeps
// something new
const VERSION = 1;
const HOUR = 60 * 60 * 1000;
// how long the browser's own database may take before the match is asked for
const PATIENCE_MS = 500;
const SAVE_MS = 300;
// matches held in hand while the page is open; the ones before are in the store
const IN_HAND = 8;

const NOTHING = { get: async () => [], put: async () => {} };
const names = (id) => `{ names: match_players(where: {match_id: {eq: ${id}}}, limit: 12) { account_id steam { personaname } } }`;


// ---------------------------------------------------------------- what is kept

const MATCH = ["match_id", "start_time", "duration_s", "winning_team", "match_mode", "game_mode", "average_badge", "average_badge_team0", "average_badge_team1"];
const PLAYER = ["player_slot", "account_id", "hero_id", "team", "level", "assigned_lane", "abandon_match_time_s", "mvp_rank", "net_worth", "kills", "deaths", "assists", "last_hits", "denies"];
const SAMPLE = ["time_stamp_s", "net_worth", "kills", "deaths", "assists", "creep_kills", "possible_creeps", "denies", "player_damage", "boss_damage", "player_healing", "shots_hit", "shots_missed",
    "hero_bullets_hit", "hero_bullets_hit_crit", "gold_death_loss", "gold_neutral_creep", "gold_lane_creep", "gold_player"];
const DEATH = ["game_time_s", "death_duration_s", "killer_player_slot"];
const PATH = ["player_slot", "x_min", "x_max", "y_min", "y_max", "x_pos", "y_pos", "health", "combat_type"];
// the damage matrix's kinds that killers.js reads: lethal damage and crowd control
const MATRIX = (type) => (typeof type === "number" ? type === 4 || type === 6 : /lethal|crowd/i.test(String(type)));

// the fields of an object that it has; a list stays a list, and what is missing stays missing
const pick = (x, keys) => x && Object.fromEntries(keys.filter((k) => x[k] !== undefined).map((k) => [k, x[k]]));
const each = (list, make) => (Array.isArray(list) ? list.map(make) : list);
const some = (parts) => Object.fromEntries(Object.entries(parts).filter(([, v]) => v !== undefined));


// The API's match_info -> the same shape with only what matchfile.js and next/match/ read: under half of it
export function trimMatch(mi) {

    const { match_paths: paths, damage_matrix: matrix } = mi, types = matrix?.source_details?.stat_type;
    return { ...pick(mi, MATCH), ...some({
        players: each(mi.players, (p) => ({ ...pick(p, PLAYER), ...some({
            stats: each(p.stats, (s) => pick(s, SAMPLE)), items: each(p.items, (x) => pick(x, ["item_id", "game_time_s", "sold_time_s"])),
            death_details: each(p.death_details, (d) => ({ ...pick(d, DEATH), ...some({ death_pos: pick(d.death_pos, ["x", "y"]), killer_pos: pick(d.killer_pos, ["x", "y"]) }) })),
            player_rank_data: pick(p.player_rank_data, ["initial_display_rank"]),
            player_rank_initial_display_rank: p.player_rank_initial_display_rank,
        }) })),
        objectives: each(mi.objectives, (o) => pick(o, ["team", "team_objective_id", "destroyed_time_s"])),
        mid_boss: each(mi.mid_boss, (o) => pick(o, ["team_killed", "team_claimed", "destroyed_time_s"])),
        match_paths: paths && { ...pick(paths, ["interval_s", "x_resolution", "y_resolution"]), ...some({ paths: each(paths.paths, (k) => pick(k, PATH)) }) },
        damage_matrix: matrix && { ...pick(matrix, ["sample_time_s", "source_details"]), ...some({ damage_dealers: each(matrix.damage_dealers, (D) => ({
            ...pick(D, ["dealer_player_slot"]), damage_sources: (D.damage_sources || []).filter((s) => MATRIX(types?.[s.source_details_index ?? 0]))
                .map((s) => ({ ...pick(s, ["source_details_index"]), damage_to_players: each(s.damage_to_players, (t) => pick(t, ["target_player_slot", "damage"])) })),
        })) }) },
    }) };

}


// ---------------------------------------------------------------- asking

// Every match opened in this page. `api`: client.js; `store`: the matches of browserStores(); `rest`: how
// long nothing must come before the store is written (ms)
export function openMatches({ api, store = NOTHING, clock = Date.now, rest = SAVE_MS }) {

    const open = new Map();
    return {
        // the match `id` (a number); `onNews` is called after every answer, until another caller takes its place
        open(id, onNews = null) {

            let m = open.get(id);
            open.delete(id);
            if(!m)
                m = openMatch(id, { api, store, clock, rest });
            else
                m.retry();
            // the ones opened last are at the end
            open.set(id, m);
            if(open.size > IN_HAND)
                open.delete(open.keys().next().value);
            if(onNews)
                m.onNews = onNews;
            return m;

        },
    };

}


function openMatch(id, { api, store, clock, rest }) {

    // What is kept in the store. `names`: {account: name on Steam, null for one Steam doesn't know}, whole once
    // `named`; `orders`: today's same-order buy times (orders.js)
    let D = { id, v: VERSION, opened: 0, mi: null, names: {}, named: false, orders: { day: 0, kept: {} } };
    let saving = null, coming = null, naming = null;
    // `status`: "loading", "ready", or why there is no file: "none" (the API has no such match), "empty" (no
    // players in it) or "failed" (`why`)
    const self = { id, status: "loading", why: "", onNews: null, retry, ...forTheDay({ book: () => D.orders, save, clock }),
        get mi() {

            return D.mi;

        },
        get names() {

            return D.names;

        },
        // whether anything is still on its way
        get busy() {

            return !coming || self.status === "loading" || !!naming;

        },
    };

    const news = () => self.onNews?.();


    async function askMatch() {

        self.status = "loading";
        try {

            const got = await api.get(`/v1/matches/${id}/metadata`), mi = got?.match_info || got || {};
            if(mi.players?.length)
                D.mi = trimMatch(mi);
            self.status = D.mi ? "ready" : "empty";

        }
        catch(e) {

            self.status = e.status === 404 ? "none" : "failed";
            self.why = e.message;

        }
        save();
        news();

    }


    async function askNames() {

        const take = (rows) => rows.length && (D.names = { ...D.names, ...Object.fromEntries(rows) });
        const rows = await api.gql(names(id)).then((x) => x.names || []).catch(() => []);
        if(take(rows.filter((r) => r.account_id).map((r) => [r.account_id, r.steam?.personaname ?? null])))
            news();
        await coming;
        // a new match can be here before its players can be asked for that way
        const left = (D.mi?.players || []).map((p) => p.account_id).filter((a) => a && !(a in D.names));
        if(left.length) {

            const list = await api.get("/v1/players/steam", { account_ids: left }).catch(() => null);
            if(!list)
                return;
            const by = new Map(list.map((p) => [p.account_id, p.personaname]));
            take(left.map((a) => [a, by.get(a) ?? null]));

        }
        D.named = !!D.mi;

    }


    const begin = () => {

        if(!D.mi)
            coming = askMatch();
        if(!D.named)
            naming ||= askNames().finally(() => {

                naming = null;
                save();
                news();

            });

    };


    // what an earlier visit left, or both questions side by side
    const start = async () => {

        const late = new Promise((r) => setTimeout(() => r([]), PATIENCE_MS));
        const [had] = await Promise.race([store.get([id]).catch(() => []), late]);
        if(had?.v === VERSION) {

            D = had;
            self.status = "ready";
            coming = Promise.resolve();
            // the time it was opened, for the store to know the oldest
            if(clock() - D.opened > HOUR)
                save();
            news();

        }
        begin();

    };


    // asks again for what didn't come
    function retry() {

        if(coming && self.status !== "loading")
            begin();

    }


    function save() {

        clearTimeout(saving);
        if(D.mi)
            saving = setTimeout(() => {

                D.opened = clock();
                store.put([D]);

            }, rest);

    }


    start();
    return self;

}
