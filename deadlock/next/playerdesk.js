// A player's file on the desk: pulls the player from the API, types the sheet the address names,
// and says when the file came only in part, or not at all.

import { loadPlayer } from "./data/players.js";
import { waitingPaper, failedPaper } from "./papers/overview.js";
import { filePaper } from "./papers/file/file.js";
import { coverCard } from "./papers/file/cover.js";
import { fileState, fileGames, SHEETS } from "./data/playerfile.js";
import { noteCase, playerTitle } from "./data/cases.js";
import { sheetExtra, heroesOf, NEEDS_MORE } from "./data/playerextra.js";
import { NEEDS } from "./data/names.js";

// nothing that names or sums up the player came: no profile, no history and no games
const nothingCame = (P) => !P || (P.missing.includes("profile") && P.missing.includes("history") && !P.games.length);


// `names(id)`: a name already known for that id (from the drawer's tab), shown while the file loads
export const playerKind = ({ caseFile, names = () => "" }) => (desk) => {

    const { sheet, cover } = desk;
    const state = { id: null, asked: 0, failed: false, file: fileState(""), P: null, patches: [] };
    // the Analysis and Builds sheets' extra records, by player and address, so turning back is instant
    const extras = new Map();

    async function load(id) {

        const asked = ++state.asked;
        Object.assign(state, { id, P: null, failed: false });
        desk.say("loading");
        sheet.innerHTML = waitingPaper(id, names(id));
        cover.innerHTML = coverCard({id, history: []}, {fallbackName: names(id)});
        sheet.scrollTop = 0;
        // side by side: the player's own answers wait for nothing, boot names the heroes and items
        const [P] = await Promise.all([loadPlayer(caseFile.api, id, { cache: caseFile.cache }).catch(() => null), caseFile.ready]);
        if(asked !== state.asked)
            return;
        if(nothingCame(P)) {

            state.failed = true;
            sheet.innerHTML = failedPaper(id, names(id));
            desk.say("failed");

        }
        else {

            cover.innerHTML = coverCard(P, {fallbackName: names(id)});
            // the patch list dates the Performance sheet's "patch by patch"; without it that part is left out
            const patches = await caseFile.cache.live("patches", () => caseFile.api.get("/v1/patches")).catch(() => []);
            if(asked !== state.asked)
                return;
            Object.assign(state, { P, patches });
            type();
            noteCase(`player/${id}`, playerTitle(P, names(id)));
            desk.say(P.missing.length ? "partial" : "ready");

        }
        desk.focus();

    }

    const address = () => `${state.id}${location.hash.replace(/^[^?]*/, "")}|${state.file.tab}`;

    // type the file's current sheet; `turn` = the paper is turned over to it
    function type(turn = 0) {

        const H = (h) => caseFile.lookups?.hero(h) || { name: `Hero ${h}`, slug: String(h) };
        const I = (i) => caseFile.lookups?.item(i) || { name: `Item ${i}`, slug: String(i) };
        const key = address(), extra = extras.get(key);
        if(NEEDS_MORE.includes(state.file.tab) && extra === undefined)
            more(key);
        desk.type(filePaper(state.P, state.file, { H, I, extra: extra || null, patches: state.patches, fallbackName: names(state.id) }), { turn, name: state.file.tab });

    }

    // the records a sheet needs beyond the player's games; typed again when they come, if still wanted
    async function more(key) {

        extras.set(key, null);
        const P = state.P;
        let got = null;
        try {

            const { tab, hero } = state.file, { rows } = fileGames(P, state.file), heroes = heroesOf(tab, rows, hero), names = NEEDS.heroes(heroes);
            // Builds also shows the first hero's winning builds
            const { S } = await (tab === "builds" && heroes.length ? caseFile.withPros(names, heroes[0]) : caseFile.load(names));
            got = await sheetExtra(tab, { S, api: caseFile.api, cache: caseFile.cache, P, rows, hero });

        }
        catch {

            got = null;

        }
        // nothing came (no snapshot, a failed call): the sheet says the parts didn't come rather than wait
        extras.set(key, got || { failed: true, heroes: [], sets: [], wins: null, timing: null, repeats: { games: 0, list: [] } });
        if(P && state.P === P && address() === key)
            type();
        // a failed answer is shown once; the next visit to the sheet asks again
        if(!got)
            extras.delete(key);

    }

    return {
        home: "cabinet", label: "The player",
        show(id, query) {

            const before = state.file;
            state.file = fileState(query);
            const order = (k) => SHEETS.findIndex((t) => t.k === k);
            if(id !== state.id || state.failed)
                load(id);
            else if(state.P && JSON.stringify(before) !== JSON.stringify(state.file))
                type(Math.sign(order(state.file.tab) - order(before.tab)) || 1);
            else if(state.P)
                desk.focus();

        },
        leave() {

            state.asked++;
            Object.assign(state, { id: null, P: null });

        },
        retry: () => state.id && load(state.id),
    };

};
