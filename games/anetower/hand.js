// A card keeps its button until it leaves the hand. The button owns the
// resting hit area and the tooltip, while its child handles the animation.
import {blocked, iaidoOutlook, preview} from "./battle.js";
import {cardDef, cardText} from "./cards.js";
import {cardHTML} from "./ui.js";
import {DW, DH} from "./scene.js";


function makeSlot(card, def, text){

    const button = document.createElement("button");
    button.type = "button";
    button.className = "at-hand-card";
    button.dataset.uid = card.uid;
    button.setAttribute("aria-label", def.name);
    button.innerHTML = cardHTML(card, {text});

    const face = button.firstElementChild;
    button.dataset.tip = face.dataset.tip;
    delete face.dataset.tip;

    return {button, text, rules: face.querySelector(".at-card-text span")};

}


function showFlash(button, result, crowded){

    const face = button.firstElementChild;

    if(!result){

        if(!face.hasAttribute("data-flash"))
            return;

        delete face.dataset.flash;
        delete face.dataset.chain;
        button.removeAttribute("aria-description");
        return;

    }

    const {combo, energy, focus, damage, won, next} = result;
    const lines = [`${combo} Combo · ${energy} Energy left`];

    if(focus)
        lines.push(`Battle Focus +${focus} Energy`);
    lines.push(won ? `Then Q · Win (${damage} HP)` : `Then Q · ${damage} HP damage`);
    if(next){

        const hits = next.times > 1 ? `×${next.times}` : "";
        const extra = next.extra ? `+${next.extra}` : "";

        lines.push(`Next · ${next.name} ${next.dmg}${hits}${extra}`);

    }

    const reserve = crowded ? "" : ` · ${energy} Energy left`;
    face.dataset.flash = won ? "Q · Win" : `Q ${damage}${reserve}`;
    face.dataset.chain = lines.join("\n");
    button.setAttribute("aria-description", lines.join(". "));

}


export function createHand(root, flight, battle, syncAnimations){

    const slots = new Map();
    const find = uid => slots.get(uid)?.button;


    // Cycling the hold shouldn't replay the deal or recalculate Iaido.
    function markHeld(){

        for(const card of battle.hand){

            const button = find(card.uid);
            const held = card.uid === battle.held;

            if(button.classList.contains("held") === held)
                continue;

            button.classList.toggle("held", held);
            button.setAttribute("aria-label", cardDef(card).name + (held ? ", held" : ""));

        }

    }


    function render(busy){

        const cards = battle.hand;
        const live = preview(battle);
        const step = Math.min(10.6, 64 / Math.max(1, cards.length));
        const present = new Set(cards.map(card => card.uid));
        // Identical copies in the same hand have the same follow-up.
        const flashes = battle.hero.id === "akane" ? new Map() : null;

        for(const [uid, slot] of slots){

            if(present.has(uid))
                continue;

            slot.button.remove();
            slots.delete(uid);

        }

        let dealt = 0;

        cards.forEach((card, i) => {

            const def = cardDef(card);
            const text = cardText(def, live);
            let slot = slots.get(card.uid);

            if(!slot){

                slot = makeSlot(card, def, text);
                slots.set(card.uid, slot);
                root.insertBefore(slot.button, root.children[i] ?? null);
                const deal = slot.button.animate([
                    {translate: "-7cqw 3cqw", rotate: "-9deg", opacity: 0},
                    {translate: "0 0", rotate: "0deg", opacity: 1}
                ], {duration: 170, delay: dealt++ * 23, easing: "ease-out", fill: "backwards"});
                syncAnimations([deal]);

            }
            else if(slot.text !== text){

                slot.rules.innerHTML = text;
                slot.text = text;

            }

            const {button} = slot;
            if(flashes){

                if(!flashes.has(def))
                    flashes.set(def, busy ? null : iaidoOutlook(battle, card));
                showFlash(button, flashes.get(def), cards.length > 6);

            }

            const offset = i - (cards.length - 1) / 2;
            button.style.setProperty("--x", offset * step + "cqw");
            button.style.setProperty("--y", offset ** 2 * .18 + "cqw");
            button.style.setProperty("--r", offset * 3.2 + "deg");
            button.classList.toggle("playable", !busy && !blocked(battle, card));
            button.classList.toggle("short", Boolean(def.unplayable || def.cost > battle.hero.energy));

        });

        if(battle.held !== null)
            markHeld();

    }


    function clear(){

        slots.clear();
        root.replaceChildren();

    }


    // The flight layer starts at the stage's bottom centre, just like the hand.
    // Convert the target directly to stage-width units without measuring the DOM.
    function fly(button, to){

        const x = (to.x - DW / 2) * 100 / DW;
        const y = (to.y - DH) * 100 / DW;

        button.removeAttribute("data-uid");
        flight.appendChild(button);
        const animation = button.animate([
            {transform: "translate(var(--x),var(--y)) rotate(var(--r))", opacity: 1},
            {transform: `translate(${x}cqw,${y}cqw) scale(.28)`, opacity: 0}
        ], {duration: 190, easing: "cubic-bezier(.3,.05,.7,1)", fill: "forwards"});
        syncAnimations([animation]);
        animation.onfinish = () => button.remove();

    }


    return {render, clear, find, fly, markHeld};

}
