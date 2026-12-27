// A skill order as the game draws it: a row per ability, a column per point. A dot is the unlock,
// 1 to 3 the upgrades. Used for each build's own order and for the orders most people play.

import { esc } from "../file/parts.js";
import { print } from "./card.js";


// `abilities`: the hero's, in order; `steps`: [{id, up}]
export function skillGrid(abilities, steps) {

    const name = (id) => abilities.find((a) => a.id === id)?.name || `Ability ${id}`;
    const said = steps.map((s) => (s.up ? `${name(s.id)} ${s.up}` : `unlock ${name(s.id)}`)).join(", ");
    return `<div class="hf-skills" style="--n:${steps.length}" role="img" aria-label="${esc(said)}">` +
        abilities.map((a, i) => `<div><span class="nm" title="${esc(a.name)}"><span class="pic">${print(a.icon)}<i>${i + 1}</i></span><span>${esc(a.name)}</span></span>` +
            steps.map((s) => `<span class="c${s.id !== a.id ? "" : s.up ? " up" : " unlock"}">${s.id !== a.id ? "" : s.up || "●"}</span>`).join("") + `</div>`).join("") + `</div>`;

}
