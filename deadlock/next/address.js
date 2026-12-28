// The room's addresses: which place, search and file an address names (the list of them is in app.js), and
// where one step up from it leads.

import { shelfState, shelfAddress } from "./data/items.js";
import { matchState, matchAddress, backSheet } from "./data/matchaddress.js";
import { lineState, lineAddress } from "./data/heroline.js";
import { heroState } from "./data/herofile.js";
import { reelState, reelAddress } from "./data/reels.js";

// address -> place in the room, and back
const PLACES = {"": "board", "players": "cabinet", "desk": "desk", "player": "desk", "heroes": "lineup", "hero": "desk", "matches": "projector", "match": "desk", "board": "table", "items": "shelf", "item": "desk", "pro": "wire", "leaderboard": "wanted", "patches": "typewriter"};
export const ADDRESS = {board: "#/", cabinet: "#/players", desk: "#/desk", lineup: "#/heroes", projector: "#/matches", table: "#/board", shelf: "#/items", wire: "#/pro", wanted: "#/leaderboard", typewriter: "#/patches"};


// the place the address names (anything unknown is the board), and the name searched for in it
export function placeFromHash() {

    // a match's Board lies on the map table
    if(boardFromHash())
        return "table";
    return PLACES[location.hash.replace(/^#\/?/, "").split(/[/?]/)[0]] ?? "board";

}


export function searchFromHash() {

    const m = location.hash.match(/^#\/players\/(.+)$/);
    if(!m)
        return null;
    try {

        return decodeURIComponent(m[1]).trim() || null;

    }
    catch {

        return m[1];

    }

}


// the file that lies open on the desk: a player's by id, a hero's by name, a match's by id (a wrong
// one is still a match's file, which says so)
export function fileFromHash() {

    const [, kind, key] = location.hash.match(/^#\/(player|hero|match|item)\/([^?]+)/) || [];
    if(kind === "match")
        return {kind, key, query: queryFromHash()};
    if(kind === "player")
        return /^\d+/.test(key) ? {kind, key: parseInt(key, 10), query: queryFromHash()} : null;
    try {

        return kind ? {kind, key: decodeURIComponent(key).toLowerCase(), query: queryFromHash()} : null;

    }
    catch {

        return null;

    }

}


export const queryFromHash = () => location.hash.split("?")[1] || "";


// a match's file open on its Board (#/match/<id>?tab=board)
export const boardFromHash = () => /^#\/match\/[^?]+\?(.*&)?tab=board(&|$)/.test(location.hash);


// the full list of heroes held up at the line-up: the rank it is at, or null
export function listFromHash() {

    const s = lineState(queryFromHash());
    return placeFromHash() === "lineup" && s.list ? s.rank : null;

}


// where one step up from here leads: the folder goes back to where it is kept (the cabinet, or the
// line-up at the same rank), the open drawer shuts, the hero list is hung back up, then the board
export function upFrom() {

    const file = fileFromHash();
    if(file?.kind === "hero")
        return lineAddress({rank: heroState(file.query).rank});
    if(file?.kind === "match" && boardFromHash()) {

        const q = matchState(file.query);
        return matchAddress(file.key, q, {tab: backSheet(q), p: q.p, tu: q.tu, dm: q.dm});

    }
    if(file?.kind === "match")
        return reelAddress(reelState(file.query));
    if(file?.kind === "item")
        return ADDRESS.shelf;
    if(listFromHash() != null)
        return lineAddress({rank: listFromHash()});
    if(placeFromHash() === "shelf" && shelfState(queryFromHash()).list)
        return shelfAddress({...shelfState(queryFromHash()), list: false});
    return file || searchFromHash() != null ? ADDRESS.cabinet : ADDRESS.board;

}
