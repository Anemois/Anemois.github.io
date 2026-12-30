// A player's six sheets behind the first one, in the new look (PLAN.md, 17c): each answers one question at its top, largest first,
// and folds away what only some read. They come as a script of their own (playerdesk.js), once a tab is wanted or the first sheet
// is in. Today's page keeps papers/file/heroes.js to builds.js until the swap (goal 25): the same names, the same data.

import { heroes } from "./heroes.js";
import { performance } from "./performance.js";
import { laning } from "./laning.js";
import { analysis } from "./analysis.js";
import { economy } from "./economy.js";
import { builds } from "./builds.js";

export const sheets = { heroes, performance, laning, analysis, economy, builds };
