// The hero's card: picture, tier, type, role, tags and the four abilities. Pinned inside the
// folder's cover, and typed at the top of the sheet on a phone, where the cover is out of sight.

import { esc } from "../file/parts.js";

// a picture printed in greys; it goes when it fails to load, and the words beside it stay
export const print = (src, cls = "") => (/^https?:\/\//.test(src || "") ? `<img src="${esc(src)}" alt="" class="${cls}" loading="lazy" decoding="async" onerror="this.remove()">` : "");


// how hard the hero is to play, as filled and empty boxes
const complexity = (n) => `<span role="img" aria-label="${n} of 3">${"■".repeat(n)}${"□".repeat(Math.max(0, 3 - n))}</span>`;


export function heroCard({ hero, me, abilities }) {

    const facts = [hero.type && ["Type", esc(hero.type)], hero.complexity && ["Complexity", complexity(hero.complexity)]].filter(Boolean);
    return `<div class="hf-card"><figure class="mugshot"><span class="photo">${print(hero.card || hero.icon)}<i class="head" aria-hidden="true"></i></span>` +
        `<figcaption><b>${esc(hero.name)}</b>${me ? `<span class="stamp">Tier ${esc(me.tier)}</span>` : ""}</figcaption></figure>` +
        `<div class="hf-note">${facts.length ? `<dl>${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>` : ""}` +
        (hero.role ? `<p class="role">${esc(hero.role)}</p>` : "") +
        (hero.tags?.length ? `<ul class="tags" aria-label="Known for">${hero.tags.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : "") + `</div>` +
        (abilities.length ? `<ol class="hf-abilities" aria-label="Abilities">${abilities.map((a, i) => `<li><span class="pic">${print(a.icon)}</span><b>${i + 1}</b><span>${esc(a.name)}</span></li>`).join("")}</ol>` : "") + `</div>`;

}
