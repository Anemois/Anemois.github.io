// Every screen but the battle, and the boxes that open over them (deck,
// map, menu, help, card and charm choices). Each screen fills app.screen
// and answers its own clicks; anything that changes the run goes through
// run.js, then app.changed() saves and app.show() redraws.

import * as R from "./run.js";
import {DIFFICULTIES, clears, unlocked, winsFor} from "./difficulty.js";
import {shop, rest, treasure} from "./places.js";
import {HEROINES, HERO} from "./heroines.js";
import {CARDS, cardDef} from "./cards.js";
import {ACTS, FOES} from "./foes.js";
import {CHARMS, SWEETS} from "./items.js";
import {EVENTS} from "./events.js";
import {faceURL} from "./art.js";
import {cardHTML, charmTip, sweetTip, esc, toast} from "./ui.js";
import {CHARM_ICONS, SWEET_ICONS, ROOM_ICONS, ROOM_NAMES} from "./icons.js";

const EVENT_ART = {gacha: "⚙️", shrine: "🕯️", spring: "⛲", books: "📚", kitten: "🐈‍⬛", mirror: "🪞", stall: "🖋️", duel: "🎭", star: "📜"};
const MAP_TOP = 8;
const MAP_ROW = 10;


/* ---------------- Title ---------------- */

function title(app){

    const run = app.run;
    const hero = HERO[run?.hero ?? app.profile.last];
    const wins = clears(app.profile);

    app.scene.set({kind: "title", act: "title", hero});
    app.screen.innerHTML = `
        <div class="at-title">
            <h1 class="at-logo">AneTower</h1>
            <p class="at-subtitle">The Endless Library</p>
            <div class="at-row">
                ${run ? `<button class="at-btn gold" data-go="continue">Continue · ${esc(HERO[run.hero].name)} ${run.floor}F · Difficulty ${run.difficulty}</button>` : ""}
                <button class="at-btn ${run ? "" : "gold"}" data-go="new">New Climb</button>
                <button class="at-btn plain" data-go="help">How to play</button>
            </div>
            <p class="at-title-note">${wins ? `Last pages reached: ${wins} ✦ ` : ""}Every story ever written has a floor here. Tonight, they woke up, and they do not want to be read.</p>
        </div>`;

    app.screen.onclick = event => {

        const go = event.target.closest("[data-go]")?.dataset.go;

        if(go === "continue")
            app.to(null);
        else if(go === "new"){

            if(run)
                confirmBox(app, "Start a new climb?", "Your climb in progress will be lost.", () => app.to("select"));
            else
                app.to("select");

        }
        else if(go === "help")
            help(app);

        if(go)
            app.sound.click();

    };

}


/* ---------------- Choosing a heroine ---------------- */

function progress(profile){

    const level = unlocked(profile);
    const count = clears(profile);

    return level === DIFFICULTIES.length
        ? `${count} clears · All difficulties unlocked`
        : `${count}/${level} clears for Difficulty ${level + 1}`;

}


function difficultyPicker(app){

    const level = unlocked(app.profile);
    const buttons = DIFFICULTIES.map((text, i) => {

        const n = i + 1;
        const locked = n > level;
        const label = `Difficulty ${n}` + (locked ? ` · Requires ${i} ${i === 1 ? "clear" : "clears"}` : "");

        return `<button class="at-btn ${n === app.difficulty ? "gold" : "plain"}" data-difficulty="${n}"
            aria-pressed="${n === app.difficulty}" aria-label="${label}" data-tip="${label}<p>${esc(text)}</p>" ${locked ? "disabled" : ""}>${n}</button>`;

    });

    return `<div class="at-panel at-difficulty" role="group" aria-label="Difficulty">
        <div class="at-row">
            <b>Difficulty</b>${buttons.join("")}
            <span>${progress(app.profile)}</span>
        </div>
        <p aria-live="polite">${esc(DIFFICULTIES[app.difficulty - 1])}</p>
    </div>`;

}


function select(app){

    const hero = HERO[app.selected];
    const counts = {};

    for(const id of hero.deck)
        counts[id] = (counts[id] ?? 0) + 1;

    app.scene.set({kind: "select", act: "select", hero});
    app.screen.innerHTML = `
        <button class="at-btn plain small" data-go="back" style="position:absolute;left:1.4cqw;top:1.4cqw">‹ Back</button>
        <div class="at-panel at-select-info" style="--tint:${hero.colour}">
            <span class="at-kicker">Choose your heroine</span>
            <h3>${esc(hero.name)} <small style="font-size:.5em">${esc(hero.title)}</small></h3>
            <div class="at-row">
                <span class="at-stars">${"★".repeat(hero.stars)}</span>
                <span class="at-badge">${esc(hero.element)}</span>
                <span>❤️ ${hero.hp}</span>
            </div>
            <p class="at-blurb">${esc(hero.blurb)}</p>
            <div class="at-skillbox"><b>Skill · ${esc(hero.skill.name)}</b><br>${esc(hero.skill.text)}<br><small>Free, once per turn. Build your deck around it.</small></div>
            <span class="at-kicker">Starting deck</span>
            <div class="at-mini">${Object.entries(counts).map(([id, n]) => `<span>${esc(CARDS[id].name)}${n > 1 ? " ×" + n : ""}</span>`).join("")}</div>
            <p style="margin:.8em 0 0;color:var(--dim)">Best floor: ${app.profile.best[hero.id] ?? 0}F · Last pages: ${winsFor(app.profile, hero.id)}</p>
        </div>
        <div class="at-tabs">
            ${HEROINES.map(h => `<button class="${h.id === hero.id ? "on" : ""}" style="--tint:${h.colour}" data-hero="${h.id}" data-tip="<b>${esc(h.name)}</b> · ${esc(h.title)}"><img src="${faceURL(h)}" alt="${esc(h.name)}"></button>`).join("")}
        </div>
        ${difficultyPicker(app)}
        <button class="at-btn gold at-go" data-go="start">Enter the library ✦</button>`;

    app.screen.onclick = event => {

        const pick = event.target.closest("[data-hero]")?.dataset.hero;
        const go = event.target.closest("[data-go]")?.dataset.go;
        const level = event.target.closest("[data-difficulty]")?.dataset.difficulty;

        if(level && Number(level) <= unlocked(app.profile)){

            app.difficulty = Number(level);
            app.sound.click();
            app.tips.hide();
            const picker = app.screen.querySelector(".at-difficulty");

            picker.querySelector("p").textContent = DIFFICULTIES[app.difficulty - 1];
            for(const button of picker.querySelectorAll("[data-difficulty]")){

                const active = button.dataset.difficulty === level;

                button.classList.toggle("gold", active);
                button.classList.toggle("plain", !active);
                button.setAttribute("aria-pressed", String(active));

            }

        }
        else if(pick){

            app.selected = pick;
            app.sound.click();
            select(app);

        }
        else if(go === "back")
            app.to("title");
        else if(go === "start"){

            app.sound.skill();
            app.startRun(hero.id);

        }

    };

}


/* ---------------- The map ---------------- */

function mapHTML(run, interactive){

    const open = interactive ? R.choices(run) : [];
    const isOpen = n => open.some(o => o.row === n.row && o.col === n.col);
    const walked = n => run.path.some(p => p.row === n.row && p.col === n.col);
    const x = n => (n.col + 0.5 + n.dx * 0.7) / R.COLS * 100;
    const y = n => MAP_TOP + (R.ROWS - n.row) * MAP_ROW + n.dy * 3;
    const height = MAP_TOP + (R.ROWS + 1) * MAP_ROW;
    const lines = [];
    const nodes = [];

    run.map.rows.forEach((row, r) => row.forEach(n => {

        const targets = r === R.ROWS - 1 ? [{x: 50, y: MAP_TOP}] : n.next.map(col => R.nodeAt(run, r + 1, col)).map(m => ({x: x(m), y: y(m)}));

        for(const t of targets)
            lines.push(`<line data-origin="${n.row}-${n.col}" x1="${x(n)}" y1="${y(n)}" x2="${t.x}" y2="${t.y}" vector-effect="non-scaling-stroke"/>`);

        const here = run.pos?.row === n.row && run.pos?.col === n.col;
        const cls = [isOpen(n) ? "open" : "", here ? "here" : walked(n) ? "past" : ""].join(" ");

        nodes.push(`<button class="at-node ${cls}" style="left:${x(n)}%;top:${y(n)}cqw" data-row="${n.row}" data-col="${n.col}" aria-label="${ROOM_NAMES[n.kind]}" data-tip="${ROOM_NAMES[n.kind]}" ${isOpen(n) ? "" : "tabindex=-1"}>${ROOM_ICONS[n.kind]}</button>`);

    }));

    const bossOpen = open.some(o => o.kind === "boss");

    nodes.push(`<button class="at-node boss ${bossOpen ? "open" : ""}" style="left:50%;top:${MAP_TOP}cqw" data-row="${R.ROWS}" data-col="3" aria-label="Boss: ${esc(FOES[run.map.boss].name)}" data-tip="Boss: ${esc(FOES[run.map.boss].name)}" ${bossOpen ? "" : "tabindex=-1"}>${ROOM_ICONS.boss}</button>`);

    return `<div class="at-map-inner" style="height:${height + 6}cqw">
        <svg viewBox="0 0 100 ${height + 6}" preserveAspectRatio="none">
            <g stroke="rgba(201,160,74,0.5)" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round">${lines.join("")}</g>
        </svg>
        ${nodes.join("")}
    </div>`;

}


function scrollMap(app, box){

    const run = app.run;
    const row = run.pos ? run.pos.row + 1 : 0;
    const cqw = app.stage.clientWidth / 100;

    box.scrollTop = (MAP_TOP + (R.ROWS - row) * MAP_ROW) * cqw - box.clientHeight * 0.55;

}


function map(app){

    const run = app.run;
    const act = ACTS[run.act];

    app.scene.set({kind: "map", act: run.act, hero: HERO[run.hero]});
    app.screen.innerHTML = `
        <div class="at-map">${mapHTML(run, true)}</div>
        <div class="at-map-title"><b>Act ${run.act + 1} · ${esc(act.name)}</b>${act.floors}<br><small>Pick a glowing room</small></div>
        <div class="at-legend">${Object.entries(ROOM_NAMES).map(([k, name]) => `<span>${ROOM_ICONS[k]} ${name}</span>`).join("")}</div>`;

    const trail = app.screen.querySelector(".at-map");
    scrollMap(app, trail);

    // Light the next paths ahead of the room under the pointer or keyboard.
    function preview(event){

        const node = event.target.closest(".at-node.open");
        for(const line of trail.querySelectorAll(".at-branch"))
            line.classList.remove("at-branch");
        if(node && event.type !== "pointerout" && event.type !== "focusout"){
            const origin = node.dataset.row + "-" + node.dataset.col;
            for(const line of trail.querySelectorAll(`[data-origin="${origin}"]`))
                line.classList.add("at-branch");
        }

    }
    for(const type of ["focusin", "focusout", "pointerover", "pointerout"])
        trail.addEventListener(type, preview);

    app.screen.onclick = event => {

        const node = event.target.closest(".at-node.open");

        if(node && R.go(run, Number(node.dataset.row), Number(node.dataset.col))){

            app.sound.click();
            app.changed();
            app.show();

        }

    };

}


/* ---------------- Rooms ---------------- */

// a panel on the right with the heroine watching from the left
function room(app, html){

    app.scene.set({kind: app.run.screen === "event" ? "event" : "room", act: app.run.act, side: HERO[app.run.hero]});
    app.screen.innerHTML = `<div class="at-center side ${app.run.screen === "event" ? "at-story" : ""}"><div class="at-panel at-room">${html}</div></div>`;

}


function reward(app){

    const run = app.run;
    const r = run.room.reward;
    const boss = run.room.kind === "boss";
    const pocket = run.sweets.includes(null);
    const rows = [];

    if(r.gold)
        rows.push(`<button class="at-reward" data-take="gold"><span class="at-ico">🪙</span><div>${r.gold} Gold</div></button>`);

    if(r.cards)
        rows.push(`<button class="at-reward" data-take="cards"><span class="at-ico">🃏</span><div>Add a card to your deck<small>Choose one of ${r.cards.length}</small></div></button>`);

    if(r.sweet)
        rows.push(`<button class="at-reward" data-take="sweet" ${pocket ? "" : "disabled"} data-tip="${esc(sweetTip(r.sweet))}"><span class="at-ico">${SWEET_ICONS[r.sweet]}</span><div>${esc(SWEETS[r.sweet].name)}<small>${pocket ? esc(SWEETS[r.sweet].text) : "Your pockets are full"}</small></div></button>`);

    if(r.charm)
        rows.push(`<button class="at-reward" data-take="charm" data-tip="${esc(charmTip(r.charm))}"><span class="at-ico">${CHARM_ICONS[r.charm]}</span><div>${esc(CHARMS[r.charm].name)}<small>${esc(CHARMS[r.charm].text)}</small></div></button>`);

    if(r.charms)
        rows.push(`<button class="at-reward" data-take="charms"><span class="at-ico">👑</span><div>Claim a boss charm<small>Choose one of ${r.charms.length}</small></div></button>`);

    const last = boss && run.act === ACTS.length - 1;

    room(app, `
        <span class="at-kicker">${boss ? "The warden falls" : "The story ends"}</span>
        <h3>${boss ? "A warden's treasure" : "Spoils of battle"}</h3>
        <div class="at-rewards">${rows.join("") || "<p>Nothing left to take.</p>"}</div>
        <button class="at-btn ${rows.length ? "plain" : "gold"}" data-take="leave">${last ? "Turn the last page ✦" : boss ? "Into the next wing ✦" : "Continue"}</button>`);

    app.screen.onclick = event => {

        const take = event.target.closest("[data-take]")?.dataset.take;

        if(!take)
            return;

        if(take === "gold"){

            R.takeGold(run);
            app.sound.coin();

        }
        else if(take === "sweet")
            R.takeSweet(run);
        else if(take === "charm"){

            R.takeCharm(run, r.charm);
            app.sound.buff();

        }
        else if(take === "cards"){

            chooseCard(app, r.cards, index => {

                index === null ? R.skipCards(run) : R.takeCard(run, index);
                app.changed();
                app.show();

            });

            return;

        }
        else if(take === "charms"){

            chooseCharm(app, r.charms);

            return;

        }
        else if(take === "leave"){

            const skipped = r.gold || r.cards || r.charm || r.charms;

            if(skipped && !app.sure){

                app.sure = true;
                toast(app.screen, "Leave rewards behind? Click again to go.");

                return;

            }

            app.sure = false;
            R.leave(run);
            app.sound.click();

        }

        // finish() saves the clear and removes the run together.
        if(run.screen !== "won")
            app.changed();
        app.show();

    };

}


function chooseCard(app, cards, done){

    app.overlay(`
        <div class="at-panel" style="text-align:center">
            <span class="at-kicker">Choose a card</span>
            <h3>Add one to your deck</h3>
            <div class="at-cards big">${cards.map((card, i) => cardHTML(card, {tag: "button", attrs: `data-pick="${i}"`})).join("")}</div>
            <p><button class="at-btn plain" data-pick="skip">Skip</button></p>
        </div>`, event => {

        const pick = event.target.closest("[data-pick]")?.dataset.pick;

        if(pick === undefined)
            return;

        app.closeLayer();
        app.sound.click();
        done(pick === "skip" ? null : Number(pick));

    });

}


function chooseCharm(app, ids){

    app.overlay(`
        <div class="at-panel" style="width:56cqw">
            <span class="at-kicker">Boss charm</span>
            <h3>Choose one</h3>
            <div class="at-rewards">${ids.map(id => `<button class="at-reward" data-charm="${id}"><span class="at-ico">${CHARM_ICONS[id]}</span><div>${esc(CHARMS[id].name)}<small>${esc(CHARMS[id].text)}</small></div></button>`).join("")}</div>
            <button class="at-btn plain" data-charm="later">Not yet</button>
        </div>`, event => {

        const id = event.target.closest("[data-charm]")?.dataset.charm;

        if(!id)
            return;

        if(id !== "later"){

            R.takeCharm(app.run, id);
            app.sound.buff();
            app.changed();

        }

        app.closeLayer();
        app.show();

    });

}


function event(app){

    const run = app.run;
    const r = run.room;
    const data = EVENTS[r.event];
    const stars = r.stars ? `<div class="at-gacha">${"★".repeat(r.stars)}</div>` : "";

    room(app, `
        <div class="at-event-art">${EVENT_ART[data.art] ?? "❓"}</div>
        <span class="at-kicker">Unknown room</span>
        <h3>${esc(data.title)}</h3>
        <p class="at-blurb">${esc(data.text)}</p>
        ${r.result ? `${stars}<div class="at-result">${r.result.map(esc).join("<br>")}</div>` : ""}
        ${r.reward?.cards ? `<div class="at-rewards"><button class="at-reward" data-opt="cards"><span class="at-ico">🃏</span><div>Add a card to your deck<small>Choose one of ${r.reward.cards.length}</small></div></button></div>` : ""}
        ${r.done ? `<button class="at-btn gold" data-opt="leave">Continue</button>` : `<div class="at-options">${data.options.map((o, i) => `
            <button class="at-reward" data-opt="${i}" ${run.gold < (o.gold ?? 0) ? "disabled" : ""}>
                <div><b>${esc(o.label)}</b>${o.note ? `<small>${esc(o.note)}</small>` : ""}</div>
            </button>`).join("")}</div>`}`);

    // a card choice that the event offered
    const offerCards = () => chooseCard(app, r.reward.cards, index => {

        index === null ? R.skipCards(run) : R.takeCard(run, index);
        app.changed();
        app.show();

    });

    app.screen.onclick = e => {

        const opt = e.target.closest("[data-opt]")?.dataset.opt;

        if(opt === undefined)
            return;

        if(opt === "cards"){

            offerCards();

            return;

        }

        if(opt === "leave"){

            r.stars = null;
            R.leave(run);
            app.sound.click();

        }
        else if(R.choose(run, Number(opt))){

            if(r.stars)
                app.sound.gacha(r.stars);
            else
                app.sound.click();

        }

        app.changed();
        app.show();

        // an option that offers cards opens the choice at once
        if(run.screen === "event" && r.reward?.cards)
            offerCards();

    };

}


function pick(app){

    const run = app.run;
    const purpose = run.room.pick.purpose;
    const cards = R.pickable(run);
    const upgrade = purpose === "upgrade";
    const opening = upgrade && R.wardenOpening(run);
    const hint = opening
        ? `<b>Turn 1</b> marks cards in your opening hand against ${esc(opening.name)}.`
        : "Hover or focus a card to see it upgraded.";

    function choice(card){

        const mark = opening && opening.hand.includes(card.uid) ? ' data-opening="Turn 1"' : "";

        return cardHTML(card, {tag: "button", attrs: `data-uid="${card.uid}"${mark}`});

    }

    app.scene.set({kind: "room", act: run.act, side: null});
    app.screen.innerHTML = `
        <div class="at-center"><div class="at-panel at-deck">
            <span class="at-kicker">${upgrade ? "Practice" : "Let go"}</span>
            <h3>${upgrade ? "Choose a card to upgrade" : "Choose a card to remove"}</h3>
            ${upgrade ? `<div class="at-row at-study"><span>${hint}</span>
                <button class="at-btn small plain" data-preview>Show upgrades</button></div>` : ""}
            <div class="at-cards">${sortDeck(cards).map(choice).join("")}</div>
            <p style="text-align:center"><button class="at-btn plain" data-uid="cancel">Cancel</button></p>
        </div></div>`;

    if(upgrade){

        const grid = app.screen.querySelector(".at-cards");
        const toggle = app.screen.querySelector("[data-preview]");
        let all = false;

        toggle.onclick = () => {

            all = !all;
            toggle.textContent = all ? "Show originals" : "Show upgrades";
            for(const el of grid.querySelectorAll("[data-uid]"))
                swap(el, all);

        };

        function preview(e){

            const el = e.target.closest(".at-card[data-uid]");

            if(all || !el || el.contains(e.relatedTarget))
                return;

            const entering = e.type === "pointerover" || e.type === "focusin";

            swap(el, entering || el.matches(e.type === "pointerout" ? ":focus" : ":hover"));

        }

        for(const type of ["pointerover", "pointerout", "focusin", "focusout"])
            grid.addEventListener(type, preview);

    }


    // Only the button's insides change. Replacing the button itself put a
    // new element under the pointer, which counted as a new hover, so the
    // card was rebuilt every frame and clicks never landed on it.
    function swap(el, up){

        if(el.classList.contains("upgraded") === up)
            return;

        const card = run.deck.find(c => c.uid === Number(el.dataset.uid));
        const holder = document.createElement("div");

        holder.innerHTML = cardHTML({...card, up});

        const face = holder.firstElementChild;

        el.innerHTML = face.innerHTML;
        el.dataset.tip = face.dataset.tip;
        el.classList.toggle("upgraded", up);

    }


    app.screen.onclick = e => {

        const uid = e.target.closest("[data-uid]")?.dataset.uid;

        if(!uid)
            return;

        if(uid === "cancel")
            R.cancelPick(run);
        else if(R.pickCard(run, Number(uid)))
            app.sound[upgrade ? "buff" : "click"]();

        app.changed();
        app.show();

    };

}


/* ---------------- Endings ---------------- */

function ending(app){

    const run = app.ended;
    const won = R.isClear(run);
    const count = clears(app.profile);
    const note = won && count < DIFFICULTIES.length
        ? `✦ Difficulty ${count + 1} unlocked · ${count} ${count === 1 ? "clear" : "clears"}`
        : progress(app.profile);
    const hero = HERO[run.hero];

    app.top.hidden = true;
    app.scene.set({kind: "room", act: won ? "title" : run.act, side: hero});
    app.screen.innerHTML = `
        <div class="at-panel at-ending" style="--tint:${hero.colour}">
            <span class="at-kicker">${won ? "The last page" : run.abandoned ? "Climb abandoned" : "The story pauses"}</span>
            <h3>${won ? "The last page is turned" : run.abandoned ? `Stopped on ${run.floor}F` : `Fallen on ${run.floor}F`}</h3>
            <p class="at-blurb">${won ? `${esc(hero.name)} closes the final book. For one night, every story in the library sleeps.` : `${esc(hero.name)}'s story pauses here. The library keeps her place; it isn't going anywhere.`}</p>
            <dl>
                <dt>Difficulty</dt><dd>${run.difficulty}</dd>
                <dt>Floor</dt><dd>${run.floor}F · ${esc(ACTS[run.act].name)}</dd>
                <dt>Monsters defeated</dt><dd>${run.stats.kills}</dd>
                <dt>Elites · Guardians</dt><dd>${run.stats.elites} · ${run.stats.bosses}</dd>
                <dt>Damage dealt</dt><dd>${run.stats.dealt}</dd>
                <dt>Deck</dt><dd>${run.deck.length} cards, ${run.charms.length} charms</dd>
            </dl>
            <p class="at-progress">${note}</p>
            <button class="at-btn gold" data-go="title">Back to the title</button>
        </div>`;

    app.screen.onclick = e => {

        if(e.target.closest("[data-go]")){

            app.ended = null;
            app.to("title");

        }

    };

}


/* ---------------- Boxes over the screen ---------------- */

const ORDER = {attack: 0, skill: 1, power: 2, status: 3, curse: 4};

function sortDeck(cards){

    return [...cards].sort((a, b) =>
        ORDER[cardDef(a).type] - ORDER[cardDef(b).type] || cardDef(a).name.localeCompare(cardDef(b).name));

}


export function showCards(app, cards, heading, note = ""){

    app.overlay(`
        <div class="at-panel at-deck">
            <span class="at-kicker">${esc(note)}</span>
            <h3>${esc(heading)}</h3>
            <div class="at-cards">${sortDeck(cards).map(card => cardHTML(card)).join("") || "<p>No cards here.</p>"}</div>
            <p style="text-align:center"><button class="at-btn plain" data-close>Close</button></p>
        </div>`, e => e.target.closest("[data-close]") && app.closeLayer());

}


export function showMap(app){

    const run = app.run;

    app.overlay(`
        <div class="at-panel" style="width:64cqw;height:92%;padding:1cqw;display:flex;flex-direction:column">
            <div class="at-row" style="justify-content:space-between"><h3 style="margin:0">Act ${run.act + 1} · ${esc(ACTS[run.act].name)}</h3><button class="at-btn plain small" data-close>Close</button></div>
            <div class="at-map" style="position:relative;inset:auto;flex:1">${mapHTML(run, false)}</div>
        </div>`, e => e.target.closest("[data-close]") && app.closeLayer());

    scrollMap(app, app.layer.querySelector(".at-map"));

}


export function menu(app){

    app.overlay(`
        <div class="at-panel" style="width:34cqw;text-align:center">
            <h3>Menu</h3>
            <div style="display:grid;gap:.8cqw">
                <button class="at-btn" data-m="resume">Resume</button>
                <button class="at-btn plain" data-m="sound">Sound: ${app.profile.sound ? "on" : "off"}</button>
                <button class="at-btn plain" data-m="help">How to play</button>
                <button class="at-btn plain" data-m="title">Save and go to the title</button>
                <button class="at-btn plain" data-m="abandon">Abandon this climb</button>
            </div>
        </div>`, e => {

        const m = e.target.closest("[data-m]")?.dataset.m;

        if(m === "resume")
            app.closeLayer();
        else if(m === "sound"){

            app.toggleSound();
            menu(app);

        }
        else if(m === "help")
            help(app);
        else if(m === "title"){

            app.closeLayer();
            app.to("title");

        }
        else if(m === "abandon")
            confirmBox(app, "Abandon this climb?", "It will end here, as if you had fallen.", () => app.abandon());

    });

}


export function help(app){

    app.overlay(`
        <div class="at-panel at-help">
            <span class="at-kicker">How to play</span>
            <h3>The Endless Library</h3>
            <p>Every story ever written has a floor in the library, and tonight the stories have come alive. Pick a <b>heroine</b> and climb its three wings by choosing a path on the map: living stories, elites, curio shops, bonfires, locked chests and strange "?" rooms. A warden waits at the top of each wing.</p>
            <p>In battle you draw 5 cards each turn and have <b>3 Energy</b> to play them. <b>Block</b> stops damage until your next turn. Monsters act from left to right. Their <b>intents</b> include bonuses from earlier allies. Check your HP loss under <b>End Turn</b>. While aiming, each target shows what you would lose if you chose it and then ended your turn.</p>
            <p>The glowing ring is your free <b>Skill</b>. It fills with Veria's <b>Poison</b>, Akane's <b>Combo</b>, Shiro's <b>Block</b> or Homura's <b>Heat</b>. You normally get one use per turn. When the skill fires without aiming, <b>Q then End</b> shows what happens if you cast it and end your turn. Q alone only casts the skill.</p>
            <p>After a win, pick a new card (or skip it: a lean deck draws its best cards more often). <b>Charms</b> help for the whole climb; <b>inks</b> are one-use bottles that still remember a little of their story.</p>
            <p>Turn the last page on 30F to unlock the next <b>difficulty</b>. Clears with any heroine and on any difficulty count. On higher difficulties, a marked foe adds a <b>Reprise</b> on its first attack and every other attack after that. Deal the indicated HP damage to cancel the extra hit, or Block it. The number already counts the Poison that will land before the attack.</p>
            <p>Keys while the game is open: <b>1-9</b> play a card, <b>Q</b> Skill, <b>E</b> end turn, <b>Esc</b> cancel or menu, <b>M</b> map, <b>D</b> deck. Right-click cancels aiming.</p>
            <p style="text-align:center"><button class="at-btn gold" data-close>Got it</button></p>
        </div>`, e => e.target.closest("[data-close]") && app.closeLayer());

}


export function sweetBox(app, slot, usable){

    const id = app.run.sweets[slot];

    app.overlay(`
        <div class="at-panel" style="width:36cqw;text-align:center">
            <div style="font-size:4cqw">${SWEET_ICONS[id]}</div>
            <h3>${esc(SWEETS[id].name)}</h3>
            <p>${esc(SWEETS[id].text)}</p>
            <div class="at-row" style="justify-content:center">
                <button class="at-btn gold" data-s="use" ${usable ? "" : "disabled"}>${usable ? "Use" : "Only in battle"}</button>
                <button class="at-btn plain" data-s="drop">Drop</button>
                <button class="at-btn plain" data-s="close">Keep</button>
            </div>
        </div>`, e => {

        const s = e.target.closest("[data-s]")?.dataset.s;

        if(!s)
            return;

        app.closeLayer();

        if(s === "use")
            app.useSweet(slot);
        else if(s === "drop"){

            app.run.sweets[slot] = null;
            app.changed();

        }

    });

}


function confirmBox(app, heading, text, yes){

    app.overlay(`
        <div class="at-panel" style="width:40cqw;text-align:center">
            <h3>${esc(heading)}</h3>
            <p>${esc(text)}</p>
            <div class="at-row" style="justify-content:center">
                <button class="at-btn" data-c="yes">Yes</button>
                <button class="at-btn plain" data-c="no">No</button>
            </div>
        </div>`, e => {

        const c = e.target.closest("[data-c]")?.dataset.c;

        if(!c)
            return;

        app.closeLayer();

        if(c === "yes")
            yes();

    });

}


export const SCREENS = {title, select, map, reward, shop, rest, treasure, event, pick, ending};
