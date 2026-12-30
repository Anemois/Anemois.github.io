// A match's file in the new look, for godot.html: matchdesk.js written with papers/match/case.js. Its sheets behind the first one, and their
// style, come once one is wanted or the first one is whole

import { matchDesk } from "./matchdesk.js";
import { sheetStyles } from "./styles.js";
import * as paper from "./papers/match/case.js";

export const matchKind = matchDesk({ ...paper, story: paper.turned, more: () => Promise.all([import("./papers/match/sheets/all.js"), sheetStyles()]).then(([m]) => m.sheets) });
