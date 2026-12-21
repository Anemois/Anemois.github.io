// One shared ladder. The existing per-heroine records are the only clear
// counters, so older victories count and a replay can unlock the next tier.
import {HEROINES} from "./heroines.js";

export const REPRISE = {damage: 5, elite: 6, boss: 10};

export const DIFFICULTIES = [
    "Turn the last page on 30F with any heroine. Each clear unlocks the next difficulty.",
    `Elites add a ${REPRISE.damage}-damage Reprise to alternating attacks. Deal ${REPRISE.elite} HP damage to that elite this turn to cancel it.`,
    `Elites and wardens use Reprise (+${REPRISE.damage}) on alternating attacks. Deal ${REPRISE.elite} HP damage to an elite or ${REPRISE.boss} to a warden this turn to cancel it.`
];


export function winsFor(profile, id){

    const wins = profile.wins?.[id];

    return Number.isSafeInteger(wins) && wins > 0 ? wins : 0;

}


export const clears = profile => HEROINES.reduce((sum, hero) => sum + winsFor(profile, hero.id), 0);

export const unlocked = profile => Math.min(DIFFICULTIES.length, clears(profile) + 1);


// Missing on old climbs. Never raise the difficulty of a run on load.
export function difficultyFor(profile, level){

    return Number.isInteger(level) && level >= 1 && level <= unlocked(profile) ? level : 1;

}
