// The objectives: names, what they pay, and when each one fell to whom.
import { teamOf } from "./numbers.js";

// Valve's ECitadelTeamObjective, as a number or its name. 9 (Titan) is the Patron's first phase; 0 (Core)
// is its second, the Weakened Patron, whose fall ends the game.
const BY_NUMBER = ["Weakened Patron", ...Array(4).fill("Guardian"), ...Array(4).fill("Walker"), "Patron", "Shrine", "Shrine", ...Array(4).fill("Base Guardian")];
const BY_NAME = [[/Tier1/i, "Guardian"], [/Tier2/i, "Walker"], [/BarrackBoss/i, "Base Guardian"], [/Shield/i, "Shrine"], [/Titan/i, "Patron"], [/Core/i, "Weakened Patron"]];
export const objectiveName = (id) => (typeof id === "number" ? BY_NUMBER[id] : BY_NAME.find(([re]) => re.test(String(id || "")))?.[1]) || "Objective";

// Souls a structure gives the team that destroys it (deadlock.wiki Soul and Walkers pages, read
// 2026-12-20; the Walker's 3,675 is the 2026-09-16 patch's +5%).
export const OBJ_SOULS = { Guardian: 1375, Walker: 3675, "Base Guardian": 1000, Shrine: 2000 };


// Every objective that fell, in time order: {t, by (the team that took it), name, boss, stolen?}. The Mid
// Boss goes to the team that picked up the Rejuvenator, even when the other one landed the kill.
export function objectivesOf(mi) {

    const fallen = (list) => (list || []).filter((o) => o.destroyed_time_s);
    return [
        ...fallen(mi.objectives).map((o) => ({ t: o.destroyed_time_s, by: 1 - teamOf(o.team), name: objectiveName(o.team_objective_id), boss: false })),
        ...fallen(mi.mid_boss).map((o) => ({
            t: o.destroyed_time_s, by: teamOf(o.team_claimed ?? o.team_killed), name: "Mid Boss", boss: true,
            stolen: o.team_claimed != null && o.team_killed != null && teamOf(o.team_claimed) !== teamOf(o.team_killed),
        })),
    ].sort((a, b) => a.t - b.t);

}


// did a team take an objective between two moments? (`which` narrows it to some objectives)
export const tookIn = (objectives, team, from, to, which = () => true) => objectives.some((o) => o.by === team && o.t >= from && o.t <= to && which(o));

// Did the fight come to the team? The enemy took an objective of theirs (Mid Boss included) during it or just after.
export const defendingIn = (objectives, team, from, to) => tookIn(objectives, 1 - team, from - 30, to + 60);
