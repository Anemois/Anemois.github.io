// A match's sheets behind the first one, in the new look: each answers one question at its top, largest first, and folds away
// what only some read. A script of their own (matchcase.js), with a style of their own (css/matchsheets.css), once one is wanted or the first
// sheet is whole. The Board is no sheet: it is the match on the map table (matchplay.js).

import { decided } from "./decided.js";
import { mistakes } from "./mistakes.js";
import { fights } from "./fights.js";
import { souls } from "./souls.js";
import { time } from "./time.js";
import { deaths } from "./deaths.js";

export const sheets = { decided, mistakes, fights, souls, time, deaths };
