// A match's file in today's look, for the office of index.html: matchdesk.js written with papers/match/file.js

import { matchDesk } from "./matchdesk.js";
import * as paper from "./papers/match/file.js";
import { onMapPaper } from "./papers/match/onmap.js";

export const matchKind = matchDesk({ ...paper, onMapPaper });
