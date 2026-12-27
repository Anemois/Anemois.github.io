// Hotspots are in percentages of the same 16:9 stage as the room painting.
// Keep every choice on a real button so a tap or keyboard can reach it.
import * as R from "./run.js";
import {HERO} from "./heroines.js";
import {canUpgrade} from "./cards.js";
import {CHARMS, SWEETS} from "./items.js";
import {CHARM_ICONS, SWEET_ICONS} from "./icons.js";
import {cardHTML, esc, toast} from "./ui.js";

const LINES = {
    veria: ["That violet bottle? I know exactly what’s in it.", "Tea first. Then I’ll tell you which flowers to avoid."],
    akane: ["She has a whetstone under the counter. I can hear it.", "If the kettle whistles, wake me."],
    shiro: ["That’s my sect’s mountain pass. Whoever painted it left out all nine thousand steps.", "Master says I should practice keeping my tea warm. I’m on my third cup."],
    homura: ["Bet I can make that coin disappear.", "One little spark and we could have fireworks."]
};


function point(action, x, y, label, detail = "", disabled = false){

    return `<button class="at-point" data-place="${action}" style="left:${x}%;top:${y}%" ${disabled ? "disabled" : ""}>
        <span class="at-pin" aria-hidden="true"></span>
        <span class="at-tag">${esc(label)}${detail ? `<small>${esc(detail)}</small>` : ""}</span>
    </button>`;

}


function place(app, title, content, choose, exit = "Leave"){

    const run = app.run;
    const hero = HERO[run.hero];
    app.scene.set({kind: run.screen, act: run.act, side: hero});
    app.screen.innerHTML = `<section class="at-place at-place-${run.screen}" aria-label="${esc(title)}">
        <h3>${esc(title)}</h3>
        ${content}
        ${run.screen === "treasure" ? "" : `<button class="at-speak" data-place="talk" aria-label="Talk to ${hero.name}"><span>···</span></button>`}
        <output class="at-speech" hidden></output>
        ${exit ? `<button class="at-btn plain at-exit" data-place="leave">${exit} ⟶</button>` : ""}
    </section>`;
    const speech = app.screen.querySelector(".at-speech");
    app.screen.onclick = event => {

        const button = event.target.closest("[data-place]");
        const action = button?.dataset.place;
        const wasOpen = !speech.hidden;
        speech.hidden = true;
        if(!action || button.disabled) return;
        if(action === "talk"){

            app.sound.click();
            speech.textContent = LINES[hero.id][run.screen === "shop" ? 0 : 1];
            speech.hidden = wasOpen;
            return;

        }
        if(action === "leave"){

            app.sound.click();
            R.leave(run);
            app.changed();
            app.show();
            return;

        }
        choose(action);

    };

}


function stockItem(kind, item, index){

    const price = `at-price-${kind}-${index}`;
    const attrs = `data-buy="${kind}" data-i="${index}" aria-describedby="${price}" ${item.sold ? "disabled" : ""}`;
    let goods;
    if(kind === "cards")
        goods = cardHTML({id: item.id, up: false}, {tag: "button", attrs});
    else{

        const charm = kind === "charms";
        const data = (charm ? CHARMS : SWEETS)[item.id];
        const icon = (charm ? CHARM_ICONS : SWEET_ICONS)[item.id];
        goods = `<button class="at-trinket" ${attrs}><span class="at-ico">${icon}</span>
            <span>${esc(data.name)}<small>${esc(data.text)}</small></span></button>`;

    }

    return `<div class="at-ware">${goods}<span id="${price}" class="at-price ${item.sale ? "sale" : ""}">
        ${item.sold ? "Sold" : (item.sale ? "Sale · " : "") + item.price + " gold"}</span></div>`;

}


function browse(app, cards){

    const run = app.run;
    const stock = run.room.stock;
    const kinds = cards ? ["cards"] : ["charms", "sweets"];
    app.overlay(`<div class="at-panel at-shelf" role="dialog" aria-modal="true" aria-label="Shop inventory">
        <header><h3>${cards ? "Card display" : "Charms &amp; inks"}</h3>
            <output></output><button class="at-btn plain small" data-back>Back to shop</button></header>
        <div class="${cards ? "at-cards" : "at-cabinet"}">
            ${kinds.map(kind => stock[kind].map((item, i) => stockItem(kind, item, i)).join("")).join("")}
        </div>
    </div>`, event => {

        if(event.target.closest("[data-back]"))
            return app.closeLayer();

        const item = event.target.closest(".at-ware")?.querySelector("[data-buy]");
        if(!item || item.disabled) return;
        const kind = item.dataset.buy;
        if(!R.buy(run, kind, Number(item.dataset.i))){

            app.sound.nope();
            toast(app.stage, kind === "sweets" && !run.sweets.includes(null) ? "Your pockets are full" : "Not enough gold");
            return;

        }
        app.tips.hide();
        app.sound.coin();
        app.changed();
        const focused = item === document.activeElement;
        item.disabled = true;
        item.nextElementSibling.textContent = "Sold";
        updatePrices();
        updateShop(app);
        if(focused){

            const next = item.parentElement.nextElementSibling?.querySelector("[data-buy]:enabled");
            (next ?? app.layer.querySelector("[data-back]")).focus();

        }

    });

    function updatePrices(){

        app.layer.querySelector("output").textContent = run.gold + " gold";
        for(const button of app.layer.querySelectorAll("[data-buy]")){

            const item = stock[button.dataset.buy][button.dataset.i];
            button.nextElementSibling.classList.toggle("poor", !item.sold && item.price > run.gold);

        }

    }

    updatePrices();
    app.layer.querySelector("[data-back]").focus();

}


function updateShop(app){

    const run = app.run;
    const stock = run.room.stock;
    const rack = app.screen.querySelector('[data-place="cards"] small');
    const cabinet = app.screen.querySelector('[data-place="curios"] small');
    const remove = app.screen.querySelector('[data-place="remove"]');
    const count = items => items.filter(item => !item.sold).length;
    const charms = count(stock.charms);
    const inks = count(stock.sweets);
    rack.textContent = stock.cards.some(item => item.sale && !item.sold) ? "One card on sale" : `${count(stock.cards)} left`;
    cabinet.textContent = `${charms} charm${charms === 1 ? "" : "s"} · ${inks} ink${inks === 1 ? "" : "s"}`;
    remove.disabled = !R.canRemove(run) || !run.deck.length;

}


export function shop(app){

    const run = app.run;
    place(app, "Madame Mimi’s Curios", `
        ${point("cards", 44, 55, "Cards", "Card display")}
        ${point("curios", 86, 32, "Curios", "Charms & inks")}
        ${point("remove", 81, 72, "Remove a card", run.room.removed ? "Already used" : run.removeCost + " gold")}
    `, action => {

        app.sound.click();
        if(action === "remove"){

            if(!R.canRemove(run)) return;
            R.startPick(run, "remove");
            app.changed();
            app.show();

        }
        else
            browse(app, action === "cards");

    });
    updateShop(app);

}


function wardenNote({name, floor, intent, last}){

    const attack = intent.next ?? intent;
    let move = intent.name;
    let counter = "";

    if(intent.index)
        move += ` · End with ${intent.index.need} Block to seal one Page.`;
    else if(attack.dmg !== undefined){

        if(intent.next)
            move += ` → ${attack.name}`;
        move += ` · ${attack.dmg}×${attack.times}`;
        if(attack.extra){

            move += ` +${attack.extra}`;
            counter = `Deal ${attack.remaining} damage on turn ${intent.next ? 2 : 1} to cancel +${attack.extra}.`;

        }

    }

    return `<aside class="at-warden-note">
        <b>${floor}F · ${esc(name)}</b>
        <span>${esc(move)}</span>
        ${counter ? `<span>${esc(counter)}</span>` : ""}
        ${last ? "" : "<small>Win to start the next wing at full HP.</small>"}
    </aside>`;

}


export function rest(app){

    const run = app.run;
    const canRest = R.canRest(run);
    const canStudy = run.deck.some(canUpgrade);
    const done = run.room.done;
    const opening = R.wardenOpening(run);
    const gain = Math.min(R.restHeal(run), run.maxHp - run.hp);
    const heal = gain > 0 ? `Heal ${gain} HP → ${run.hp + gain}/${run.maxHp}` : "Full health";
    const choices = done ? `<p class="at-find" role="status">Ready for the next floor.</p>` : `
        ${opening ? wardenNote(opening) : ""}
        ${point("rest", 36, 67, "Rest", canRest ? heal : "Blocked by Golden Hourglass", !canRest)}
        ${point("study", 72, 57, "Study", canStudy ? "Upgrade a card" : "All cards upgraded", !canStudy)}`;
    place(app, "Rest here, traveler.", `<div class="at-desk"></div>${choices}`, action => {

        if(action === "rest"){

            R.rest(run);
            app.sound.heal();
            app.scene.fx.burst(248, 550, {count: 26, colour: "#9efdda", speed: 130, gravity: -130, glow: true});

        }
        else{

            R.startPick(run, "upgrade");
            app.sound.click();

        }
        app.changed();
        app.show();

    }, done ? "Continue" : "Leave");

}


export function treasure(app){

    const run = app.run;
    const {opened, charm, gold} = run.room;
    const reward = opened ? `<div class="at-find" role="status"><b>+${gold} gold</b>
        ${charm ? `<span>${CHARM_ICONS[charm]} ${esc(CHARMS[charm].name)}</span><small>${esc(CHARMS[charm].text)}</small>` : ""}
    </div>` : point("open", 59, 57, "Open chest");
    place(app, opened ? "The lock gives way" : "A chest bound in iron", `
        <div class="at-coffer ${opened ? "opened" : ""}"></div>${reward}`, () => {

        R.openTreasure(run);
        app.sound.gacha(4);
        app.scene.fx.burst(944, 495, {count: 44, colour: "#ffe27a", speed: 325, shape: "dot", glow: true, gravity: 80});
        app.changed();
        app.show();

    }, opened ? "Continue" : "");

}
