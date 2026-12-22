// What AneTower keeps in the browser: the climb in progress (saved as you
// enter each room, so a reload restarts the current battle from its first
// turn) and a small record per heroine. Sealed by lib/savecode.js.

import {storeSave, loadStored} from "../../lib/savecode.js";
import {difficultyFor, winsFor} from "./difficulty.js";
import {isClear} from "./run.js";
import {HERO} from "./heroines.js";

const KEY = "anetower-save";
const GAME = "anetower";


const fresh = () => ({v: 1, run: null, last: "veria", difficulty: 1, climbs: 0, wins: {}, best: {}, sound: true, battleSpeed: 1});


export function loadProfile(){

    const saved = loadStored(KEY, GAME);

    if(!saved || saved.v !== 1)
        return fresh();

    const profile = {...fresh(), ...saved};

    profile.battleSpeed = profile.battleSpeed === 2 ? 2 : 1;

    // a run from a heroine that no longer exists is dropped
    if(profile.run && !HERO[profile.run.hero])
        profile.run = null;

    profile.wins ??= {};
    profile.difficulty = difficultyFor(profile, profile.difficulty);
    if(profile.run)
        profile.run.difficulty = difficultyFor(profile, profile.run.difficulty);

    return profile;

}


export function saveProfile(profile){

    try{

        storeSave(KEY, GAME, profile);

    }
    catch{

        // private mode or full storage: play on unsaved

    }

}


// a climb ended: note how far it got
export function endRun(profile){

    const run = profile.run;

    if(!run)
        return;

    profile.best[run.hero] = Math.max(profile.best[run.hero] ?? 0, run.floor);

    if(isClear(run))
        profile.wins[run.hero] = winsFor(profile, run.hero) + 1;

    profile.run = null;

}
