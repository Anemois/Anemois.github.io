// The salvage dock between dives: choose the next diver, spend scrap in the Workshop,
// and choose how deep the lift goes. Only builds HTML; anez.js handles the clicks.
import {UPGRADES, CLASSES, TRAITS, TOOLS, level, price, heirTitle} from "./legacy.js";
import {WINGS} from "./world.js";

const escape = text => String(text).replace(/[&<>"]/g,c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"})[c]);


function heirCard(legacy, heir, index){

    const picked = index === legacy.pick;
    const cls = CLASSES[heir.cls];
    const traits = heir.traits.map(t => "<li><b>" + TRAITS[t].name + "</b> " + TRAITS[t].text + "</li>").join("");
    return '<button class="az-heir" data-heir="' + index + '" aria-pressed="' + picked + '">' +
        "<strong>" + escape(heirTitle(legacy,heir)) + "</strong>" +
        '<span class="az-kicker">' + cls.name + " · " + TOOLS[heir.tool].name + "</span>" +
        "<small>" + cls.text + " " + TOOLS[heir.tool].text + "</small>" +
        (traits ? "<ul>" + traits + "</ul>" : "") +
        (heir.bonus ? "<em>+" + heir.bonus + "% scrap</em>" : "") + "</button>";

}


function upgradeRow(legacy, upgrade){

    const owned = level(legacy,upgrade.id), cost = price(legacy,upgrade);
    const label = cost === null ? "Done" : cost + " ⬡";
    const steps = upgrade.max > 1 ? " <span>" + owned + "/" + upgrade.max + "</span>" : "";
    return "<li><div><strong>" + upgrade.name + steps + "</strong><small>" + upgrade.text + "</small></div>" +
        '<button data-buy="' + upgrade.id + '"' + (cost === null || legacy.scrap < cost ? " disabled" : "") + ">" + label + "</button></li>";

}


// note: a line about the co-op partner, or "". canDive: whether this player starts the dive,
// and chooseLift whether they pick its depth (in co-op, the host does).
export function dockHtml(legacy, wing, note, canDive, chooseLift = true){

    const lifts = chooseLift && legacy.lifts ? '<div class="az-lifts"><span class="az-kicker">The lift goes down to</span>' +
        WINGS.slice(0,legacy.lifts+1).map((w,i) =>
            '<button data-wing="' + i + '" aria-pressed="' + (i === wing) + '">' + (i+1) + " · " + w.name + "</button>").join("") + "</div>" : "";
    return '<div class="az-dock">' +
        '<section><h4>Who dives next?</h4><div class="az-heirs">' +
        legacy.heirs.map((heir,i) => heirCard(legacy,heir,i)).join("") + "</div>" + lifts + "</section>" +
        '<section><h4>Workshop <span class="az-hold">' + Math.floor(legacy.scrap) + " ⬡</span></h4>" +
        '<ul class="az-workshop">' + UPGRADES.filter(u => !u.unlock || level(legacy,u.id) || legacy.dives > 0).map(u => upgradeRow(legacy,u)).join("") + "</ul></section>" +
        "</div>" + (note ? '<p class="az-status" role="status">' + note + "</p>" : "") +
        '<div class="az-actions">' + (canDive ? '<button class="az-gold" data-action="dive">Dive</button>' : "") +
        '<button data-action="title">Leave the dock</button></div>';

}
