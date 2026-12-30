// A match's file in the look of the three.js office, for office.html: matchdesk.js written with papers/match/file.js

import { matchDesk } from "./matchdesk.js";
import * as paper from "./papers/match/file.js";
import { onMapPaper } from "./papers/match/onmap.js";

export const matchKind = matchDesk({ ...paper, onMapPaper });
