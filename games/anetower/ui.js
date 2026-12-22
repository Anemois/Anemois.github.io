// DOM pieces every screen uses: cards, the top bar, tooltips and toasts.

import {KEYWORDS, POWERS, cardDef, cardText} from "./cards.js";
import {CHARMS, SWEETS} from "./items.js";
import {HERO} from "./heroines.js";
import {ACTS} from "./foes.js";
import {cardArt, CHARM_ICONS, SWEET_ICONS} from "./icons.js";
import {faceURL} from "./art.js";

const STARS = {basic: "", common: "★", uncommon: "★★", rare: "★★★", special: ""};
const TYPES = {attack: "Attack", skill: "Skill", power: "Power", status: "Status", curse: "Curse"};


export const esc = text => String(text).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);


// The hand supplies live rules text. Deck, shop and reward cards use base values.
export function cardHTML(card, {tag = "div", attrs = "", text} = {}){

    const def = cardDef(card);
    text ??= cardText(def);
    const hero = HERO[def.hero];
    const tint = def.type === "curse" || def.type === "status" ? "#6b5a7a" : hero?.colour ?? "#f58fb8";
    const classes = ["at-card", def.type, def.rarity === "basic" ? "common" : def.rarity, def.upgraded ? "upgraded" : ""].join(" ");
    const cost = def.cost < 0 ? "" : `<span class="at-card-cost">${def.cost}</span>`;

    return `<${tag} class="${classes}" style="--tint:${tint}" data-tip="${esc(cardTip(text))}" ${attrs}>
        ${cost}
        <div class="at-card-inner">
            <div class="at-card-name">${esc(def.name)}</div>
            <div class="at-card-art" style="background-image:${cardArt(def)}"></div>
            <span class="at-card-type">${TYPES[def.type]}</span>
            <div class="at-card-text"><span>${text}</span></div>
            <span class="at-card-stars">${STARS[def.rarity] ?? ""}</span>
        </div>
    </${tag}>`;

}


// the keywords a card mentions, explained
function cardTip(text){

    const words = new Set([...text.matchAll(/data-key="([^"]+)"/g)].map(m => m[1]));
    const lines = [...words]
        .map(word => [word, KEYWORDS[word] ?? KEYWORDS[word.replace(/ed$/, "")]])
        .filter(([, text]) => text)
        .map(([word, text]) => `<b>${word}</b>: ${text}`);

    return lines.join("<br>");

}


export const charmTip = id => `<b>${esc(CHARMS[id].name)}</b><p>${esc(CHARMS[id].text)}</p>`;

export const sweetTip = id => `<b>${esc(SWEETS[id].name)}</b><p>${esc(SWEETS[id].text)}</p>`;

export const powerTip = (id, n) => `<b>${esc(POWERS[id].name)}</b><p>${POWERS[id].text(n).replace(/<\/?k>/g, "")}</p>`;


// the bar across the top during a climb
export function topBar(run, hp = run.hp){

    const hero = HERO[run.hero];
    const act = ACTS[run.act];
    const pockets = run.sweets.map((id, i) => id
        ? `<button class="at-slot full" data-sweet="${i}" data-tip="${esc(sweetTip(id) + "<p>Click to use or drop.</p>")}">${SWEET_ICONS[id]}</button>`
        : `<span class="at-slot" data-tip="An empty pocket for a bottle of ink."></span>`).join("");
    const charms = run.charms.map(id =>
        `<span class="at-slot charm" data-tip="${esc(charmTip(id))}">${CHARM_ICONS[id]}</span>`).join("");

    return `
        <div class="at-who">
            <img class="at-face" src="${faceURL(hero)}" alt="">
            <div>${esc(hero.name)}<br><small>${esc(hero.title)}</small></div>
        </div>
        <span class="at-stat hp" data-tip="Your health. At 0 the climb ends.">❤️ ${hp}/${run.maxHp}</span>
        <span class="at-stat" data-tip="Gold, for the curio shop and the odd fortune machine.">🪙 ${run.gold}</span>
        <div class="at-pockets">${pockets}</div>
        <div class="at-charms">${charms}</div>
        <span class="at-spacer"></span>
        <span class="at-floor">D${run.difficulty} · ${run.floor}F · ${esc(act.name)}</span>
        <button class="at-btn plain" data-top="map" data-tip="Look at the map (M)">Map</button>
        <button class="at-btn plain" data-top="deck" data-tip="Look at your deck (D)">Deck ${run.deck.length}</button>
        <button class="at-btn plain" data-top="menu" data-tip="Menu (Esc)">☰</button>`;

}


// hover tips for anything with data-tip, kept inside the stage
export function tips(stage, tip){

    let over = null;

    stage.addEventListener("pointerover", event => {

        const target = event.target.closest("[data-tip]");

        if(target === over)
            return;

        over = target;

        if(!target || !target.dataset.tip){

            tip.hidden = true;

            return;

        }

        tip.hidden = false;
        refresh(target);

    });

    stage.addEventListener("pointerleave", () => {

        over = null;
        tip.hidden = true;

    });


    function refresh(target){

        if(target !== over || tip.hidden)
            return;

        tip.innerHTML = target.dataset.tip;

        const box = stage.getBoundingClientRect();
        const r = target.getBoundingClientRect();
        const w = tip.offsetWidth;
        const h = tip.offsetHeight;
        // The forecast can be wider than the skill ring.
        const label = target.querySelector(".at-skill-label");
        let left = Math.max(r.right, label?.getBoundingClientRect().right ?? 0) - box.left + 8;
        let top = r.top - box.top;

        if(left + w > box.width - 4)
            left = r.left - box.left - w - 8;

        if(left < 4)
            left = Math.min(box.width - w - 4, Math.max(4, r.left - box.left));

        if(top + h > box.height - 4)
            top = box.height - h - 4;

        if(left < r.right - box.left && left + w > r.left - box.left && top < r.bottom - box.top)
            top = Math.max(4, r.top - box.top - h - 8);

        tip.style.left = left + "px";
        tip.style.top = Math.max(4, top) + "px";

    }

    return {refresh, hide: () => { over = null; tip.hidden = true; }};

}


// a short message in the middle of the stage
export function toast(stage, text){

    const el = document.createElement("div");

    el.className = "at-toast";
    el.textContent = text;
    stage.appendChild(el);
    setTimeout(() => el.remove(), 1900);

}

