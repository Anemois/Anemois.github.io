// A match's sheets behind the first one, in the new look (PLAN.md, 17d): each answers one question at its top, largest first, and folds away
// what only some read. A script of their own (matchcase.js), with a style of their own (css/matchsheets.css), once one is wanted or the first
// sheet is whole. The Board is no sheet: it is the match on the map table (matchplay.js). Today's page keeps papers/match/review.js and
// economy.js until the swap (goal 25): the same names, the same data.

import { decided } from "./decided.js";
import { mistakes, costliest } from "./mistakes.js";
import { fights } from "./fights.js";
import { souls, richest } from "./souls.js";
import { time, farmer } from "./time.js";
import { deaths, unluckiest } from "./deaths.js";

// whom a sheet speaks of at its top, for the cover beside it: a slot, or null for the match's best
const ABOUT = { mistakes: (F) => !F.waits && costliest(F.A), souls: (F) => richest(F.E), time: (F, tu) => farmer(F.A, tu), deaths: (F) => unluckiest(F.A) };

export const sheets = { decided, mistakes, fights, souls, time, deaths, about: (F, tab, tu) => ABOUT[tab]?.(F, tu)?.slot ?? null };
