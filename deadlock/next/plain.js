// The page without the room, for a browser that can't draw 3D: the same documents, typed on the same
// papers, on a plain dark page. Every address opens the document it opens in the office, and every
// link stays on this page. The files on the desk come from the same kinds the office's desk uses.
// In godot.html the home document is the board itself (#clues, css/board.css): here only the open cases are typed.

import { LEADS } from "./leads.js";
import { fileKind } from "./kinds.js";
import { findPlayers } from "./data/players.js";
import { heroLine, lineState } from "./data/heroline.js";
import { itemRows, shelfState } from "./data/items.js";
import { proState, proReport } from "./data/pro.js";
import { wireBuilds } from "./data/builds.js";
import { NEEDS } from "./data/names.js";
import { wantedState, openLadder, wantedWall } from "./data/wanted.js";
import { patchState, openPatches, firstOf, patchNames } from "./data/patches.js";
import { reelState, reelAddress, topFeed, callUp, shelf } from "./data/reels.js";
import { heroPool, readPlan } from "./data/plan.js";
import { drawerPaper, CARD, esc } from "./papers/folders.js";
import { listPaper as heroList } from "./papers/heroes/list.js";
import { listPaper as itemList } from "./papers/items.js";
import { wirePaper, wireKeys } from "./papers/pro.js";
import { wantedList, wantedKeys, wantedWhere } from "./papers/wanted.js";
import { sheetPaper, pilePaper } from "./papers/patches.js";
import { rackControls, screenPaper } from "./papers/matches/screen.js";
import { matchAddress } from "./data/matchaddress.js";
import { mapPaper } from "./papers/map.js";
import { openCases } from "./data/cases.js";
import { casesList } from "./papers/cases.js";
import { placeFromHash, boardFromHash, upFrom, searchFromHash, queryFromHash } from "./address.js";
import { openDesk, openTab } from "./desk.js";
import { nameTab } from "./title.js";
import { openClues } from "./clues.js";
import { objectStyles } from "./styles.js";
import { part } from "./parts.js";

const nothing = (text) => `<p class="nothing" role="status">${esc(text)}</p>`;
const spoken = (slug) => (/^\d+$/.test(slug) ? `No. ${slug}` : slug.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase()));
// what Back does with the open file, by the address it goes to
const labelOf = (to) => (/^#\/(player|hero|match|item)\//.test(to || "") ? "The file before" : "Put the file away");
const GONE = "No data came in. Reload the page to ask again.";


// `root`: the page's <main>; `room`: the Godot room is expected behind it, so files lie on its desk (desk.js).
// show() types the document the address names; refresh() after new data.
export function openPlain({ root, caseFile, room = false }) {

    root.innerHTML = `<nav class="pl-nav" aria-label="Pages"><a href="../index.html">Home</a><a href="#/" data-lead="">The case files</a>` +
        LEADS.map((l) => `<a href="${l.href}" data-lead="${l.id}">${esc(l.label)}</a>`).join("") + `</nav>` +
        `<div class="pl-doc"></div><div class="pl-file" hidden><aside class="folder-cover" aria-label="The card in the file"></aside>` +
        `<article class="folder-sheet" aria-label="The file"></article></div>`;
    const $ = (s) => root.querySelector(s);
    const doc = $(".pl-doc"), file = $(".pl-file"), sheet = $(".folder-sheet"), cover = $(".folder-cover");
    const ctx = { api: caseFile.api, live: (key, ask) => caseFile.cache.live(key, ask) };
    // which document is wanted: an answer to an older question is dropped
    let asked = 0, open = null, board = null, shown = null, typedAt = null;
    // `typed`: once the first paper can be read; `whole`: once all of it is in, or it is known that it never will be
    const first = {}, typed = new Promise((r) => (first.typed = r)), whole = new Promise((r) => (first.whole = r));
    const done = () => (first.typed(), first.whole());


    // ------------------------------------------------------------ the files the desk holds

    const said = (status) => {

        document.body.dataset.file = status;
        nameTab(sheet);
        // a match that didn't come says so on its sheet
        if(status === "failed" && played)
            noBoard();
        if(status !== "loading")
            done();

    };
    // the addresses on the way here, as far as the browser's Back would go
    const trail = [];
    const back = () => (trail.length > 1 ? history.back() : go(upFrom()));
    // another address in the place of this one
    const turn = (address) => (trail.pop(), location.replace(address));
    const laid = room ? openDesk({ file, sheet, cover, back, said, go: turn, typed: () => sheet.querySelector(".page[data-sheet]") && first.typed() }) : null;
    const desk = laid || {
        sheet, cover, scroller: null,
        say: said,
        focus() {},
        type(html, { name = "" } = {}) {

            sheet.innerHTML = html;
            sheet.dataset.sheet = name;
            openTab(sheet);
            // before that it only says what it waits for
            if(sheet.querySelector(".page[data-sheet]"))
                first.typed();

        },
    };
    // godot.html has the new look
    const art = !!window.godot;
    // the match that plays on the map table, while the address says so: {match: what its file gave, there: the table is ready for it}
    let played = null;
    // a match's Board: it plays on the map table (matchplay.js), or is the map with everyone on it at the address's second and steps
    // to the next event. `named`: the heroes' names came after it was laid
    const boards = art ? {
        open(...match) {

            if(!played)
                return;
            played.match = match;
            if(played.there)
                play.its.open(...match);

        },
        named: (lookups) => played?.there && play.its.named(lookups),
    } : {
        open: (F, q, how) => (board = { F, q, ...how }),
        named(lookups) {

            if(!board)
                return;
            board.lookups = lookups;
            layBoard();

        },
    };
    const files = {
        player: fileKind("player", { caseFile, art, names: (id) => stations.players?.nameOf(id) || "" })(desk), hero: fileKind("hero", { caseFile, art })(desk),
        match: fileKind("match", { caseFile, art, board: boards })(desk), item: fileKind("item", { caseFile, art, bagOf: () => null })(desk),
    };


    // ------------------------------------------------------------ the other documents

    // the leads pinned on the board, where the page has it; `led`: the one followed last by the keyboard
    const clues = document.getElementById("clues");
    let led = null;
    // (nothing is fetched for a board nobody looks at)
    const pinned = clues && openClues(clues), news = () => placeFromHash() === "board" && pinned?.fill(caseFile.here().S, caseFile.here().L);

    // each: (query, rest of the address) -> HTML, now or later; `put` types an earlier version of it
    const docs = {
        "": () => (clues && placeFromHash() === "board" ? casesList(openCases()) : `<h2>The case files</h2>${clues ? "" : "<p>This browser can't draw the office in 3D, so here are its files as plain pages.</p>"}` +
            `<ul class="leads">${LEADS.map((l) => `<li><a href="${l.href}">${esc(l.label)}</a></li>`).join("")}</ul>` + casesList(openCases())),

        async heroes(query, text, put) {

            const page = (html) => `<article class="line-sheet">${html}</article>`;
            put(page(nothing("Calling the line-up…")));
            const { S, L } = await caseFile.load(NEEDS.lineup), line = S && heroLine(S, L.hero, lineState(query).rank);
            return page(line ? heroList(line, lineState(query)) : nothing(GONE));

        },

        async items(query, text, put) {

            const page = (html) => `<article class="line-sheet ev-list">${html}</article>`;
            put(page(nothing("Bringing the bags up…")));
            const { S, L } = await caseFile.load(NEEDS.shelf), rows = S ? itemRows(S, L.item) : [];
            return page(rows.length ? itemList(rows, { ...shelfState(query), list: true }, S.general?.window?.days ?? 7) : nothing(GONE));

        },

        async players(query, text, put) {

            const form = (note) => `<h2>Players</h2><form class="pl-search" role="search"><label for="pl-name">Player name, Steam id or Steam profile link</label>` +
                `<input id="pl-name" name="q" type="search" autocomplete="off" spellcheck="false" value="${esc(text)}"><button>Search</button></form>${note}`;
            if(!text)
                return form("");
            put(form(nothing(CARD.searching)));
            // the room needn't wait for the answer: its cabinet shows it as well
            done();
            const answer = await findPlayers(caseFile.api, text, { cache: caseFile.cache });
            return form(answer.kind === "failed" ? nothing(CARD.failed) : answer.kind === "empty" ? "" : `<section class="drawer-open">${drawerPaper(answer, text)}</section>`);

        },

        async matches(query, text, put) {

            put(nothing("Bringing the reels in…"));
            const a = reelState(query), { S, L } = await caseFile.load(NEEDS.reels);
            if(!S)
                return nothing(GONE);
            const heroes = L.heroIds().map((id) => ({ id, ...L.hero(id) })).filter((h) => h.active !== false).sort((x, y) => x.name.localeCompare(y.name));
            const head = `<h2>Recent matches</h2><div class="pl-rack">${rackControls(a, heroes)}</div>`;
            put(head + nothing("Bringing the reels in…"));
            let note = "";
            const list = a.feed === "pro" ? S.pro?.recent || [] : await ctx.live("top-feed", () => topFeed(caseFile.api)).catch((e) => {

                note = `The live Eternus list didn't answer (${e.message}).`;
                return [];

            });
            const got = a.match ? await callUp(caseFile.api, a.match).catch((e) => ({ failed: e.message })) : {};
            if(a.match && !got.match)
                note = got.wrong != null ? `"${got.wrong}" is no match id.` : got.none ? `No match has the id ${got.none}.` : `The match couldn't be fetched (${got.failed}).`;
            const reels = shelf(list, L.hero, a.hero ? L.heroBySlug(a.hero) ?? null : null, got.match || null);
            return head + (note || !reels.length ? nothing(note || "No matches here right now.") : "") +
                `<ol class="pl-reels">${reels.map((r) => `<li><a href="${matchAddress(r.id, a)}" class="pl-open">Open match ${r.id}</a>${screenPaper(r)}</li>`).join("")}</ol>`;

        },

        async pro(query, text, put) {

            put(nothing("Waiting for the wire…"));
            const state = proState(query), { S, L } = await caseFile.load(NEEDS.pros(state.c));
            const R = S && proReport(S, L, state);
            if(!R)
                return nothing(GONE);
            const page = (builds, look = L) => `<div class="wr-keys">${wireKeys(R, state)}</div><article class="wr-strip"><div class="wr-feed">${wirePaper(R, state, { builds, H: look.hero, I: L.item, A: look.ability })}</div></article>`;
            if(!R.matches)
                return page(undefined);
            put(page(undefined));
            const { list, look } = await wireBuilds(caseFile, R).catch(() => ({ list: null }));
            return page(list, look);

        },

        async leaderboard(query, text, put) {

            put(nothing("Reading the ladder…"));
            const state = wantedState(query), { L } = await caseFile.load(NEEDS.boot);
            if(!L)
                return nothing(GONE);
            const page = (html) => `<div class="wt-keys">${wantedKeys(state, { L, hero: state.hero ? L.heroBySlug(state.hero) ?? null : null })}</div><article class="wt-list"><div class="wt-sheet">${html}</div></article>`;
            put(page(nothing("Reading the ladder…")));
            const { got, S } = await openLadder(caseFile, state), W = wantedWall(S, got, state);
            return page(wantedList(W, state, { H: L.hero, where: wantedWhere(state, W, L.hero) }));

        },

        async patches(query, text, put) {

            put(nothing("Rolling in the paper…"));
            const { p } = patchState(query), list = await openPatches(caseFile, p).catch(() => null);
            if(!list?.length)
                return nothing(list ? "No patch notes came in." : "Could not load the patch notes.");
            const at = Math.min(p ?? firstOf(list), list.length - 1);
            return `<article class="tw-sheet"><div class="tw-page">${sheetPaper(list[at], caseFile.lookups ? patchNames(caseFile.lookups) : null)}</div></article><nav class="tw-pile" aria-label="Older patches">${pilePaper(list, at)}</nav>`;

        },

        async board() {

            const { S, L } = await caseFile.load(NEEDS.lineup);
            const { pieces } = readPlan(globalThis.localStorage, heroPool(S, L));
            return `<h2>The map</h2><p>The board as it was last left. Moving the pieces needs the 3D table.</p>` + mapPaper({ pieces, H: L?.hero });

        },
    };


    // objects of the Godot room that show a page's document themselves (bridge.js): page -> {show, leave}, and `takes` where
    // an address of theirs may still be a paper
    const stations = {};
    // The match projector (reels.js), the map table (table.js), the item shelf (shelf.js), the wanted wall (ladder.js), the pros' report (report.js) and the patch notes (notes.js) are that from the start, with a room or without: a script and a style of their
    // own, which come when someone goes there, or is about to. `open`: -> what the script gives
    const early = (open) => {

        const one = {
            its: null, coming: null, wanted: false, tell: null,
            come: () => (one.coming ||= Promise.all([part(open), objectStyles()]).then(([its]) => {

                one.its = its;
                its.room(one.tell);
                return its;

            }).catch((e) => {

                one.coming = null;
                throw e;

            })),
            async show(...how) {

                one.wanted = true;
                if(!one.its)
                    try {

                        await one.come();

                    }
                    catch {

                        return window.lost?.();

                    }
                return one.wanted ? one.its.show(...how) : undefined;

            },
            leave() {

                one.wanted = false;
                one.its?.leave();

            },
            // for bridge.js: a word to the room, and what the room says
            room: (tell) => (one.tell = tell, one.its?.room(tell)),
            lay: (m) => one.its?.lay(m),
        };
        return one;

    };
    // (of the film also: which match goes to the desk and which comes back)
    const film = Object.assign(early(() => import("./reels.js").then((m) => m.openReels({ caseFile, turn }))), { pick: (id) => film.its?.pick(id) ?? null, back: (id) => film.its?.back(id) });
    const table = early(() => import("./table.js").then((m) => m.openTable({ caseFile })));
    // (the full list of items is still a paper)
    const rack = Object.assign(early(() => import("./shelf.js").then((m) => m.openShelf({ caseFile, turn }))), { takes: () => !shelfState(queryFromHash()).list, pick: (slug) => rack.its?.pick(slug) ?? null, back(slug) {

        // (a file opened by its address: the shelf's script is only on its way)
        rack.its || rack.come().then((its) => its.back(slug), () => {});
        return rack.its?.back(slug) ?? null;

    } });
    const ladder = Object.assign(early(() => import("./ladder.js").then((m) => m.openWall({ caseFile, turn }))), { pick: (id) => ladder.its?.pick(id) ?? null, back: () => ladder.its?.back() ?? null });
    const report = early(() => import("./report.js").then((m) => m.openReport({ caseFile, turn })));
    const notes = early(() => import("./notes.js").then((m) => m.openNotes({ caseFile, turn })));
    // back to the file by the browser's own way, where that is where it leads
    const up = (address) => (trail.at(-2) === address ? history.back() : go(address));
    const play = early(() => import("./matchplay.js").then((m) => m.openMatchPlay({ up, plan: async (moment) => {

        await table.come();
        await table.its.take(moment);
        go("#/board");

    } })));
    if(art) {

        Object.assign(stations, { matches: film, board: table, items: rack, leaderboard: ladder, pro: report, patches: notes });
        // whoever points at a match's Board is about to go there
        for(const what of ["pointerover", "focusin"])
            root.addEventListener(what, (e) => e.target.closest?.("a[href*='tab=board']") && play.come().catch(() => {}));

    }


    // a match's Board that never comes: the sheet says why
    function noBoard() {

        played = null;
        play.leave();
        document.documentElement.classList.remove("at-station");
        layBoard();

    }


    // back at the board, and once the camera is there too, the keyboard is on the lead it followed
    function follow() {

        if(!led || placeFromHash() !== "board")
            return;
        if(getComputedStyle(clues).visibility !== "visible")
            return setTimeout(follow, 60);
        if(document.activeElement === document.body)
            led.focus({ preventScroll: true, focusVisible: true });
        led = null;

    }


    async function show({ fresh = true, typed } = {}) {

        const n = ++asked;
        const [path, query = ""] = location.hash.replace(/^#\/?/, "").split("?");
        const [page, ...more] = path.split("/");
        let key = more.join("/");
        try {

            key = decodeURIComponent(key);

        }
        catch {}
        const kind = files[page] && key ? page : null;
        if(open && open !== kind)
            files[open].leave();
        open = kind;
        document.body.dataset.place = kind || page || "board";
        if(clues) {

            const home = placeFromHash() === "board";
            document.documentElement.classList.toggle("at-board", home);
            if(home) {

                // (once whoever had the keyboard has let go of it)
                setTimeout(follow);
                pinned.dress();

            }
            else
                led ||= document.activeElement?.closest?.(".clue:focus-visible") || null;

        }
        if(trail.at(-2) === location.hash)
            trail.pop();
        else if(trail.at(-1) !== location.hash)
            trail.push(location.hash);
        laid?.show(!!kind && placeFromHash() === "desk", { title: stations.players?.nameOf(Number(key)) || spoken(key), label: labelOf(trail.at(-2)) });
        played = art && kind === "match" && boardFromHash() ? {} : null;
        const lent = played ? play : kind ? null : stations[page], station = lent?.takes?.() === false ? null : lent;
        document.documentElement.classList.toggle("at-station", !!station);
        for(const other of [...Object.values(stations), play])
            if(other !== station)
                other.leave();
        const lead = { player: "players", hero: "heroes", match: "matches", item: "items" }[page] || page;
        for(const a of root.querySelectorAll(".pl-nav a[data-lead]"))
            a.dataset.lead === lead ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
        // on a phone the pages slide in one row: keep the open one in view
        const nav = $(".pl-nav"), on = nav.querySelector("[aria-current]");
        if(on)
            nav.scrollLeft = on.offsetLeft - nav.offsetLeft - 60;
        file.hidden = !kind || !!played;
        doc.hidden = !!kind || !!station;
        if(fresh)
            scrollTo(0, 0);
        if(kind) {

            board = null;
            if(played) {

                const mine = played;
                play.show(key).then(() => {

                    if(played !== mine || !play.its)
                        return;
                    mine.there = true;
                    if(mine.match)
                        play.its.open(...mine.match);

                });

            }
            files[kind].show(kind === "player" ? Number(key) : kind === "match" ? key : key.toLowerCase(), query);
            return layBoard();

        }
        shown = caseFile.here().S;
        news();
        nameTab(sheet);
        if(station) {

            doc.innerHTML = "";
            await station.show(key.trim(), { typed });
            return done();

        }
        const same = typedAt === location.hash;
        typedAt = location.hash;
        const put = (html) => {

            if(n !== asked)
                return;
            // typed again (numbers came): the name someone is typing stays, and so does the keyboard
            const old = same && doc.querySelector("#pl-name"), value = old?.value, on = old && document.activeElement === old && [old.selectionStart, old.selectionEnd];
            doc.innerHTML = html;
            const field = old && doc.querySelector("#pl-name");
            if(!field)
                return;
            field.value = value;
            if(on) {

                field.focus({ preventScroll: true });
                field.setSelectionRange(...on);

            }

        };
        const type = docs[page] || docs[""];
        put(await type(query, key, put));
        done();

    }


    // the match's Board stands in place of its sheet once the match has come
    function layBoard() {

        const here = open === "match" && !!board;
        file.hidden = !open || here || !!played;
        doc.hidden = !!open && !here;
        if(here)
            doc.innerHTML = board.paper(board);

    }
    new MutationObserver(() => open && layBoard()).observe(sheet, { childList: true });


    // ------------------------------------------------------------ hands

    const go = (address) => (location.hash = address);
    root.addEventListener("submit", (e) => {

        e.preventDefault();
        const text = e.target.querySelector("input").value.trim();
        if(e.target.matches(".pl-search") && text)
            go("#/players/" + encodeURIComponent(text));
        else if(e.target.matches(".pj-call"))
            go(reelAddress({ ...reelState(location.hash.split("?")[1]), match: text || null }));

    });
    root.addEventListener("change", (e) => {

        if(e.target.matches(".pj-filter select"))
            go(reelAddress({ ...reelState(location.hash.split("?")[1]), hero: e.target.value || null }));
        else if(e.target.matches("select") && e.target.value.startsWith("#/"))
            go(e.target.value);

    });
    root.addEventListener("click", (e) => {

        const b = e.target.closest("button");
        if(!b)
            return;
        if(b.matches(".folder"))
            go("#/player/" + b.dataset.id);
        else if(b.matches(".pj-shelf"))
            go(reelAddress({ ...reelState(location.hash.split("?")[1]), feed: b.dataset.feed }));
        else if(b.dataset.copy)
            navigator.clipboard?.writeText(b.dataset.copy).then(() => (b.textContent = "Copied"), () => {});
        else if(b.matches(".retry"))
            open ? files[open].retry() : show();

    });

    if(clues) {

        // a hand on the mouse again: the keyboard's place is no longer wanted
        window.addEventListener("pointerdown", () => (led = null));
        // Escape goes one step up, unless it is meant for a list, for what is typed in a field, or for the walk it ends (bridge.js)
        window.addEventListener("keydown", (e) => {

            if(e.key === "Escape" && !e.defaultPrevented && !e.target.matches?.("select") && !e.target.value && !document.body.hasAttribute("data-walk") && placeFromHash() !== "board")
                open ? (placeFromHash() === "desk" ? back() : up(upFrom())) : go(upFrom());

        });

    }

    show();
    return {
        show, turn, typed, whole, desk: laid, clues: pinned, film, table, rack, ladder, report, notes, play,
        // an object of the room shows `page` from now on; without one the paper does again
        lend(page, station) {

            if(!station && !stations[page])
                return;
            stations[page]?.leave();
            delete stations[page];
            if(station)
                stations[page] = station;
            const [here] = location.hash.replace(/^#\/?/, "").split(/[/?]/);
            // (not out of the hand of someone who is about to pick something from the paper)
            if(here === page && !doc.querySelector(".folder:is(:hover, :focus)"))
                show({ fresh: false, typed: doc.querySelector("input")?.value });

        },
        // numbers came: the page is typed again only for newer ones of its own
        refresh() {

            const { S } = caseFile.here();
            news();
            if(open)
                files[open].refresh?.();
            else if(S !== shown)
                show({ fresh: false });

        },
    };

}
