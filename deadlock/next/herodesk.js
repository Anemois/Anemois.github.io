// A hero's file on the desk: one small file holds the hero's numbers, the winning builds and the skill
// orders. What the hourly job hasn't asked yet is asked here and typed in when it arrives.

import { heroState, heroFile, heroRecords, HERO_SHEETS } from "./data/herofile.js";
import { heroAgainst } from "./data/heroagainst.js";
import { NEEDS } from "./data/names.js";
import * as typed from "./papers/hero/file.js";
import { heroCard } from "./papers/hero/card.js";
import * as look from "./papers/hero/case.js";

// "lady-geist" -> "Lady geist", for a file whose hero isn't known yet
const spoken = (slug) => slug.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());


// `art`: in the new look (godot.html)
export const heroKind = ({ caseFile, art = false }) => (desk) => {

    const paper = art ? look : { ...typed, heroCard };
    const state = { slug: null, rank: "all", tab: "play", S: null, F: null, A: null, live: {}, asked: 0 };
    const view = () => caseFile.see(NEEDS.hero(state.slug));

    // type the file at the rank in the address; `turn`: its numbers changed under the reader's hand
    function type(turn = 0) {

        const v = view(), { S, L } = v;
        if(!S) {

            const gone = v.status === "none";
            desk.type(gone ? paper.heroMissing(spoken(state.slug), true) : paper.heroWaiting(spoken(state.slug)));
            desk.cover.innerHTML = "";
            return desk.say(gone ? "failed" : "loading");

        }
        const F = heroFile(S, L, state.slug, state.rank);
        if(!F) {

            desk.type(paper.heroMissing(state.slug));
            desk.cover.innerHTML = "";
            return desk.say("failed");

        }
        const fresh = !state.F, news = S !== state.S;
        // the numbers of the other two sheets are read once a rank: the items' share follows the rank
        if(news || F.rank !== state.F?.rank || !state.A)
            state.A = heroAgainst(S, L, F);
        Object.assign(state, { F, S });
        if(fresh || news)
            pull(v, F);
        desk.type(paper.heroPaper(F, { H: L.hero, I: L.item, live: state.live, A: state.A, tab: state.tab }), { turn, name: state.tab });
        if(fresh || news || turn)
            desk.cover.innerHTML = paper.heroCard(F);
        const { builds, orders } = state.live;
        desk.say(builds === undefined || orders === undefined ? "loading" : builds && orders ? "ready" : "partial");

    }

    // the records beside the numbers: those in the hero's file at once, the others typed in one by one
    // as the API answers. What is there already stays until a newer answer takes its place
    function pull(v, F) {

        const asked = ++state.asked, { ready, live } = heroRecords(caseFile, v, F.id);
        Object.assign(state.live, ready);
        for(const [k, answer] of Object.entries(live))
            answer.then((x) => {

                if(asked !== state.asked)
                    return;
                state.live[k] = x;
                type();

            });

    }

    return {
        show(slug, query) {

            const { rank, tab } = heroState(query), same = slug === state.slug;
            const order = (k) => HERO_SHEETS.findIndex((t) => t.k === k);
            // a new rank turns the page in place; a new sheet turns toward it
            const turned = same && (rank !== state.rank || tab !== state.tab) ? Math.sign(order(tab) - order(state.tab)) || 1 : 0;
            Object.assign(state, { rank, tab });
            if(!same) {

                Object.assign(state, { slug, S: null, F: null, A: null, live: {} });
                desk.sheet.innerHTML = "";

            }
            if(!same || turned)
                type(turned);
            if(!turned)
                desk.focus();

        },
        leave() {

            state.asked++;
            Object.assign(state, { slug: null, S: null, F: null, A: null });

        },
        retry() {

            state.F = null;
            type();

        },
        // the numbers came, or newer ones did
        refresh() {

            if(state.slug && (!state.F || view().S !== state.S))
                type();

        },
        // asks for a hero's file ahead, while they step out of the line
        ahead(id) {

            const slug = caseFile.lookups?.hero(id).slug;
            if(slug)
                caseFile.load(NEEDS.hero(slug)).then((v) => v.S && heroRecords(caseFile, v, id));

        },
    };

};
