// The battle screen. The rules (battle.js) settle every action at once;
// this plays their events back one by one with numbers, shakes and
// banners, and keeps the HP bars in step with what has been shown so far.
// Input waits while the foes take their turn.

import {createPlayback} from "./combat-cues.js";
import {createHand} from "./hand.js";
import * as B from "./battle.js";
import {CARDS, cardDef, needsTarget} from "./cards.js";
import {REPRISE} from "./difficulty.js";
import {FOES} from "./foes.js";
import {HERO} from "./heroines.js";
import {SWEETS} from "./items.js";
import {HERO_SPOT, GROUND, DW, DH} from "./scene.js";
import {esc, powerTip, toast} from "./ui.js";
import {STATUS_ICONS, STATUS_NAMES, STATUS_TEXT, POWER_ICONS, INTENT_ICONS} from "./icons.js";

const SKILL_SPOT = {x: 575, y: 395};
const HIT_COLOURS = {poison: "#3fdc8a", bloom: "#c77bff", nova: "#ff8a3d", crash: "#7fd3ff", iaido: "#ff5a6e", burn: "#ff7a3d", curse: "#b07ad9", thorns: "#9be37d", mirror: "#7fd3ff", cuts: "#ffb3d1"};

export function openFight(app, b){

    const {screen, scene, sound, stage} = app;
    const hero = HERO[b.hero.id];
    const playback = createPlayback(show, hero);
    const shown = {};
    const unseen = new Set();

    let busy = false;
    let armed = null;           // {kind: "card" | "skill" | "sweet", uid | slot}
    let ending = false;
    let pointerX = null;
    let pointerY = null;
    let arrowDirty = false;

    screen.innerHTML = `
        <div class="at-battle">
            <div class="at-spot at-hero"></div>
            <button class="at-skill" style="--tint:${hero.colour}">
                <div class="at-skill-core"><div><b></b><small>/${hero.skill.need}<br>${hero.skill.resource}</small></div></div>
                <span class="at-skill-label">
                    <span class="at-skill-name">${esc(hero.skill.name)}</span>
                    <span class="at-option crash" hidden></span>
                    <span class="at-skill-outlook" hidden></span>
                </span>
            </button>
            <div class="at-foes"></div>
            <div class="at-energy" data-tip="<b>Energy</b><p>Cards cost energy. It refills at the start of each turn.</p>"></div>
            <button class="at-pile draw" data-pile="draw" data-tip="Your draw pile, in a random order. Click to look."><span></span><small>Draw</small></button>
            <button class="at-pile exhaust" data-pile="exhaust" data-tip="Exhausted cards, gone until the next battle."><span></span><small>Gone</small></button>
            <button class="at-pile discard" data-pile="discard" data-tip="Played and discarded cards. They shuffle back in when the draw pile runs out."><span></span><small>Discard</small></button>
            <button class="at-btn gold at-end" aria-describedby="at-outlook">End Turn</button>
            <span class="at-outlook" id="at-outlook" hidden></span>
            <button type="button" class="at-btn at-hold" aria-keyshortcuts="R" hidden
                data-tip="<b>Hold an Attack</b><p>While pressure builds, keep one unplayed Attack alongside your next draw. Play it now to cancel the hold.</p><p>Click or press R to cycle through Attacks and back to none.</p>">
                <span aria-live="polite"></span><small></small>
            </button>
            <button type="button" class="at-btn at-speed" aria-label="Double battle animation speed" title="Toggle battle speed"></button>
            <div class="at-hand"></div>
            <div class="at-hand at-flight" aria-hidden="true" inert></div>
            <svg class="at-arrow" viewBox="0 0 ${DW} ${DH}" preserveAspectRatio="none">
                <defs><marker id="at-head" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#fff"/></marker></defs>
                <path fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-dasharray="2 22" marker-end="url(#at-head)" hidden/>
            </svg>
        </div>`;

    const $ = selector => screen.querySelector(selector);
    const ui = {
        hero: $(".at-hero"), skill: $(".at-skill"), gauge: $(".at-skill-core b"), foes: $(".at-foes"), energy: $(".at-energy"),
        draw: $(".at-pile.draw"), exhaust: $(".at-pile.exhaust"), discard: $(".at-pile.discard"),
        speed: $(".at-speed"), end: $(".at-end"), hold: $(".at-hold"), outlook: $(".at-outlook"), skillOutlook: $(".at-skill-outlook"),
        crashCost: $(".at-skill-label .crash"), arrow: $(".at-arrow > path"), battle: $(".at-battle")
    };
    const hand = createHand($(".at-hand"), $(".at-flight"), b, syncAnimations);

    place(ui.hero, HERO_SPOT.x - 170, GROUND - HERO_SPOT.h, 340, HERO_SPOT.h);
    place(ui.skill, SKILL_SPOT.x, SKILL_SPOT.y);
    ui.skill.style.transform = "translate(-50%, -50%)";

    function updateSpeedButton(){
        ui.speed.textContent = app.profile.battleSpeed + "×";
        ui.speed.setAttribute("aria-pressed", String(app.profile.battleSpeed === 2));
    }

    function syncAnimations(animations){
        for(const animation of animations)
            animation.updatePlaybackRate(app.profile.battleSpeed);
    }

    function syncNewAnimation(event){
        if(app.profile.battleSpeed === 2)
            syncAnimations(event.target.getAnimations());
    }

    ui.battle.addEventListener("animationstart", syncNewAnimation);
    ui.battle.addEventListener("transitionrun", syncNewAnimation);
    updateSpeedButton();

    scene.set({kind: "battle", act: app.run.act, hero, battle: b, hidden: unseen});
    B.takeEvents(b); // The opening deal is already on screen.
    sound.combat.warm();
    syncShown();
    renderAll();
    banner(b.turn === 1 ? "Battle Start!" : "Your Turn");
    sound.turn();


    /* ---------------- Layout ---------------- */

    function place(el, x, y, w = null, h = null){

        el.style.left = x / DW * 100 + "%";
        el.style.top = y / DH * 100 + "%";

        if(w !== null){

            el.style.width = w / DW * 100 + "%";
            el.style.height = h / DH * 100 + "%";

        }

    }


    // the middle of something on the stage, in design space
    function centre(key){

        if(key === "hero")
            return {x: HERO_SPOT.x, y: GROUND - HERO_SPOT.h * 0.55};

        const spot = scene.spots().find(s => s.key === key);

        return spot ? {x: spot.x, y: spot.y - spot.h * 0.45} : {x: 1200, y: 350};

    }


    function syncShown(){

        shown.hero = {hp: b.hero.hp, block: b.hero.block, st: {...b.hero.st}};

        for(const foe of b.foes)
            shown[foe.key] = {hp: foe.hp, block: foe.block, st: {...foe.st}};

    }


    /* ---------------- Drawing the DOM ---------------- */

    function renderAll(){

        renderHero();
        renderFoes();
        renderControls();
        hand.render(busy);

    }


    function bar(who, max, cls = ""){

        const s = shown[who.key];
        const poisoned = s.st.poison && who !== b.hero;

        return `<div class="at-bar-wrap">
            ${s.block > 0 ? `<span class="at-block" data-tip="<b>Block</b>: stops damage until ${who === b.hero ? "your" : "its"} next turn.">${s.block}</span>` : ""}
            <div class="at-bar ${cls} ${poisoned ? "poisoned" : ""}"><i style="width:${Math.max(0, s.hp / max * 100)}%"></i><span>${Math.max(0, s.hp)}/${max}</span></div>
        </div>`;

    }


    function statuses(who){

        const list = Object.entries(shown[who.key].st)
            .filter(([, n]) => n)
            .map(([id, n]) => `<span class="at-status" data-tip="<b>${STATUS_NAMES[id]}</b><p>${STATUS_TEXT[id](n)}</p>">${STATUS_ICONS[id]}${n}</span>`);

        if(who === b.hero){

            for(const [id, n] of Object.entries(who.powers))
                list.push(`<span class="at-status power" data-tip="${esc(powerTip(id, n))}">${POWER_ICONS[id]}${n > 1 ? n : ""}</span>`);

        }

        return `<div class="at-statuses">${list.join("")}</div>`;

    }


    function renderHero(){

        ui.hero.innerHTML = `<div class="at-plate">${bar(b.hero, b.hero.maxHp, "hero")}${statuses(b.hero)}</div>`;

    }


    function foePlate(foe){

        const rank = foe.boss ? "👑 " : foe.elite ? "⭐ " : "";
        return `<span class="at-name">${rank}${esc(foe.name)}</span>${bar(foe, foe.maxHp)}${statuses(foe)}`;

    }


    function renderFoes(){

        const spots = scene.spots();

        ui.foes.innerHTML = spots.map(spot => {

            const foe = spot.foe;
            // A defeated foe is still visible until the killing blow plays.
            const dead = foe.hp <= 0 && shown[foe.key].hp <= 0;

            return `<div class="at-spot at-foe ${dead ? "dead" : ""}" data-key="${foe.key}"
                style="left:${(spot.x - spot.w / 2) / DW * 100}%;top:${(spot.y - spot.h) / DH * 100}%;width:${spot.w / DW * 100}%;height:${spot.h / DH * 100}%">
                ${intent(foe)}
                <span class="at-choice ${foe.id === "page" ? "page" : ""}" hidden>
                    <span class="at-option cast ${hero.skill.id}" hidden></span>
                    <span class="at-option end"></span>
                    <span class="at-option cast flash" hidden></span>
                </span>
                <div class="at-plate">${foePlate(foe)}</div>
            </div>`;

        }).join("");

        markTargets();

    }


    function pages(count){

        return count === 1 ? "1 Page" : `${count} Pages`;

    }


    function attackLabel(hit){

        const main = hit.dmg + (hit.times > 1 ? "×" + hit.times : "");

        return hit.extra ? `${main} +${hit.extra}` : main;

    }


    function intent(foe){

        if(busy || foe.hp <= 0)
            return "";

        const info = B.intentOf(b, foe);

        if(!info)
            return "";

        const attack = info.kinds.includes("attack");
        const icons = info.kinds.filter(k => k !== "attack").map(k => {

            if(k === "defend")
                return INTENT_ICONS[k] + info.block;
            if(k === "buff" && info.index){

                if(info.index.count)
                    return ` · Summon ${pages(info.index.count)}`;
                return info.index.sealed ? " · No new Pages" : " · Index";

            }
            if(k === "buff" && info.strAll)
                return `${STATUS_ICONS.strength}+${info.strAll} all`;
            if(k === "buff"){

                const effects = [];

                if(info.str) effects.push(`+${info.str} Strength`);
                if(info.heal) effects.push(`Heal ${info.heal}`);
                if(info.ritual) effects.push(`+${info.ritual} Ritual`);
                if(info.summon) effects.push(`Summon ${info.summon}`);
                if(effects.length)
                    return `<span class="at-buff">${info.block ? " · " : ""}${effects.join(" · ")}</span>`;

            }
            if(k === "debuff"){

                // Small foes stand close together even after a neighbour dies.
                const separator = foe.boss || foe.elite ? " · " : "<br>";
                const effects = info.debuffs.map(({id, turns}) => `${STATUS_NAMES[id]} ${turns}`);

                if(info.gift)
                    effects.push(`+${info.gift.count} ${CARDS[info.gift.id].name}`);

                return `<span class="at-debuff">${attack || info.block ? " · " : ""}${effects.map(esc).join(separator)}</span>`;

            }
            return INTENT_ICONS[k];

        }).join("");
        const damage = attack ? `${INTENT_ICONS.attack}${info.dmg}${info.times > 1 ? "×" + info.times : ""}` : "";
        const tip = `<b>${esc(info.name)}</b><p>${describeIntent(info)}</p>`;

        let extra = info.lethal ? `<span class="at-cancelled">Lethal Poison</span>` : "";

        if(info.index){

            const {block, need, sealed, count} = info.index;

            if(sealed)
                extra = `<span class="at-cancelled">1 sealed · Keep ${need} Block</span>`;
            else if(count)
                extra = `<span class="at-reprise">Seal 1 · Your Block ${block}/${need}</span>`;
            else
                extra = `<span class="at-cancelled">No room for Pages</span>`;

        }

        if(info.silence)
            extra = info.silence === "hush" ? `<span class="at-cancelled">Frail prevented</span>` : `<span class="at-reprise">Hit with Q to stop Frail</span>`;

        if(info.next){

            const next = info.next;
            const colour = next.dimmed ? "at-cancelled" : "at-reprise";
            let label = esc(next.name);

            if(next.dmg !== undefined)
                label += ` ${attackLabel(next)}`;
            if(next.dimmed)
                label = `${esc(next.name)} ${next.full} → ${attackLabel(next)} · Keep 1 Energy`;
            else if(next.dimmed === false)
                label += " · Need 1 Energy to dim";
            else if(next.vent)
                label += ` → ${next.vent.dmg} if you break its Block`;

            const when = info.ward ? "Next if you end now" : "Next";
            extra = `<span class="at-followup ${colour}">${when} · ${label}</span>`;

        }

        if(info.ward){

            const {block, need, guarded} = info.ward;

            extra += guarded
                ? `<span class="at-cancelled">Vulnerable prevented · Keep ${need} Block</span>`
                : `<span class="at-reprise">Stop Vulnerable · Block ${block}/${need}</span>`;

        }

        if(info.vent)
            extra = `<span class="at-reprise">Break ${info.vent.block} Block → Hammer ${info.vent.dmg}</span>`;
        if(info.vented)
            extra = `<span class="at-cancelled">${esc(info.name)}</span>`;

        if(info.extra)
            extra = `<span class="at-reprise">+${info.extra} · Deal ${info.remaining} to cancel</span>`;
        else if(info.remaining === 0){

            const label = info.poison ? `Poison stops +${REPRISE.damage}` : "Reprise cancelled";
            extra = `<span class="at-cancelled">${label}</span>`;

        }

        if(info.warning){

            const risk = info.warning === "attack" ? "attack" : `+${REPRISE.damage}`;
            extra += `<span class="at-reprise">Bloom restores ${risk}</span>`;

        }

        return `<div class="at-intent ${attack ? "attack" : ""} ${foe.elite || info.warning ? "elite" : ""} ${info.lethal ? "poison" : info.index ? "index" : info.silence ? "silence" : ""}" data-tip="${esc(tip)}">
            ${info.lethal ? "" : `<span>${damage}${icons}</span>`}${extra}
        </div>`;

    }


    function describeIntent(info){

        const parts = [];

        if(info.lethal)
            parts.push("Poison will defeat this foe before it acts.");

        if(info.kinds.includes("attack"))
            parts.push(`Attacks for ${info.dmg}${info.times > 1 ? ` x${info.times}` : ""}.`);

        if(info.boost)
            parts.push(`The attack already includes ${info.boost} Strength from allies acting first.`);

        if(info.poison)
            parts.push(`Poison will deal ${info.poison} before the attack${info.extra ? "" : " and stop Reprise"}.`);

        if(info.extra)
            parts.push(`Reprise adds a separate hit for ${info.extra}. Take ${info.remaining} more HP off this foe this turn to cancel it, or Block it.`);

        if(info.warning)
            parts.push("Block will absorb too much of Toxic Bloom. Halving Poison will let the hit through again.");

        if(info.block)
            parts.push(`Gains ${info.block} Block.`);

        if(info.vent)
            parts.push(`Break the remaining <b>${info.vent.block} Block</b> this turn to vent pressure and cut the hit to ${info.vent.dmg}. Poison bypasses Block.`);
        if(info.vented)
            parts.push("Breaking the shield weakened this strike. You can still Block it.");

        if(info.index){

            const {count, need, sealed} = info.index;

            if(!count && !sealed)
                parts.push("Defeating a Page now opens a slot for a replacement.");
            else if(count)
                parts.push(`Summons ${pages(count)} if you end now.`);

            parts.push(`End with ${need} Block to seal one Torn Page. Frozen Armor counts. The seal spends no Block.`);
            parts.push("New Pages first act next turn. Watch for Chapter's End (3 hits).");

        }
        else if(info.strAll)
            parts.push(`Gives all foes ${info.strAll} Strength. Later attacks already include this bonus.`);

        if(info.str)
            parts.push(`Gains <b>${info.str} Strength</b> (+${info.str} damage per hit) for this fight.`);
        if(info.heal)
            parts.push(`Heals up to ${info.heal} HP.`);
        if(info.ritual)
            parts.push(`Gains ${info.ritual} <b>Ritual</b>. Each stack grants 1 Strength after every move, starting now.`);
        if(info.summon)
            parts.push(`Summons ${info.summon} helpers.`);

        if(info.ward){

            parts.push(`End with <b>${info.ward.need} Block</b> to stop Hex from adding Vulnerable. Weak still applies.`);
            if(b.hero.powers.armor)
                parts.push("Includes Block from Frozen Armor.");

        }

        if(info.next){

            const next = info.next;

            const effect = next.dmg === undefined ? "comes next" : `hits for ${attackLabel(next)} before Block next turn`;
            parts.push(`<br>If you end now, <b>${esc(next.name)}</b> ${effect}.`);
            if(next.dimmed !== undefined)
                parts.push(`Leave at least 1 Energy unspent this turn to dim Full Moon from ${next.full} to ${next.dim} damage.`);
            if(next.vent)
                parts.push(`Break all ${next.vent.block} Block before the swing to vent pressure and cut the hit to ${next.vent.dmg}.`);
            if(next.extra)
                parts.push(`The extra ${next.extra} is a separate Reprise you can cancel next turn.`);

        }

        for(const {id, turns} of info.debuffs ?? []){

            const duration = `${turns} turn${turns === 1 ? "" : "s"}`;

            if(id === "weak")
                parts.push(`<b>Weak</b> reduces your attack damage by 25% for ${duration}.`);
            if(id === "frail")
                parts.push(`<b>Frail</b> reduces Block from cards by 25% for ${duration}.`);
            if(id === "vuln")
                parts.push(`<b>Vulnerable ${turns}</b> makes incoming attacks hit 50% harder. Drops by 1 when you end your turn.`);

        }

        if(info.gift){

            const {id, count} = info.gift;

            parts.push(`Adds ${count} unplayable <b>${esc(CARDS[id].name)}</b> card${count === 1 ? "" : "s"} to your discard pile.`);

        }

        if(info.silence === "silence")
            parts.push(`Hit the Archivist with <b>${esc(hero.skill.name)} (Q)</b> this turn to prevent Frail. Weak still applies.`);
        if(info.silence === "hush")
            parts.push("Your Skill stopped Frail this turn.");

        return parts.join(" ");

    }


    function setLabel(el, value){

        const text = String(value);
        if(el.textContent !== text)
            el.textContent = text;

    }


    function renderSkill(s){

        const fill = Math.min(1, s.value / s.need);
        const result = busy ? null : B.skillOutlook(b, s);
        const uses = s.left === 1 ? "1 use left" : `${s.left} uses left`;
        const availability = busy ? "Wait for your turn" : `${uses} this turn`;

        ui.skill.style.setProperty("--fill", fill);
        ui.skill.classList.toggle("ready", s.ready && !busy);
        ui.skill.classList.toggle("used", s.left <= 0);
        ui.skill.dataset.tip = `<b>${esc(s.name)}</b> (Q · free)` +
            `<p>${s.resource} ${s.value} / ${s.need} · ${availability}</p>` +
            (s.note ? `<p>${esc(s.note)}</p>` : "") +
            (result ? `<p><b>Cast now</b> · ${result.damage} HP damage<br>${s.resource} gauge ${s.value} → ${result.gauge}</p>` +
                (result.finisher ? "<p>You win immediately.</p>" : `<p>End immediately after · ${b.hero.hp} → ${result.hp} HP</p>`) : "") +
            `<p><b>Base skill</b> · ${esc(s.text)}</p>`;
        setLabel(ui.gauge, s.value);
        showOutlook(ui.skillOutlook, result);
        app.tips.refresh(ui.skill);

    }


    function renderHold(){

        const options = busy ? [] : B.holdOptions(b);

        ui.hold.hidden = !options.length;
        if(ui.hold.hidden)
            return;

        const card = options.find(c => c.uid === b.held);

        ui.hold.classList.toggle("sky", Boolean(card));
        setLabel(ui.hold.firstElementChild, card ? `Holding ${cardDef(card).name}` : "Hold an Attack");
        setLabel(ui.hold.lastElementChild, card ? `Card ${b.hand.indexOf(card) + 1} · R to cycle or clear` : "R · Keep for next turn");

    }


    function cycleHold(){

        if(busy || !B.cycleHold(b))
            return false;

        sound.click();
        renderHold();
        hand.markHeld();
        return true;

    }


    function renderControls(){

        const h = b.hero;
        const skill = B.skillState(b);

        shown.skill = skill;
        renderSkill(skill);
        renderHold();
        setLabel(ui.energy, `${h.energy}/${h.maxEnergy}`);
        ui.energy.classList.toggle("empty", h.energy === 0);
        setLabel(ui.draw.firstElementChild, b.draw.length);
        setLabel(ui.discard.firstElementChild, b.discard.length);
        setLabel(ui.exhaust.firstElementChild, b.exhaust.length);
        ui.exhaust.hidden = !b.exhaust.length;
        ui.end.disabled = busy || b.phase !== "player";
        ui.end.classList.toggle("done", !ui.end.disabled && !skill.ready && !b.hand.some(card => !B.blocked(b, card)));
        shown.outlook = ui.end.disabled ? null : B.turnOutlook(b);
        showOutlook(ui.outlook, shown.outlook);

    }


    function showOutlook(el, result){

        el.hidden = !result;
        if(!result)
            return;

        const loss = b.hero.hp - result.hp;
        let label = loss ? `You lose ${loss} HP` : "No HP loss";

        if(!result.hp)
            label = "You fall";
        else if(result.won)
            label = loss ? `Win · −${loss} HP` : "You win";

        const flash = el.classList.contains("flash");
        const compare = flash || result.flash || result.poison !== undefined || result.crash;
        const hold = el === ui.outlook && armed?.kind === "skill";

        // Compare casting with ending immediately in the same units.
        if((compare || hold) && result.hp && !result.won)
            label = `${result.hp} HP left`;

        if(compare){

            label = result.finisher ? "You win now" : `End · ${label}`;
            if(flash)
                label = `Q · ${result.damage} total damage\n${result.finisher ? "You win" : label}`;

        }
        else if(el === ui.skillOutlook)
            label = result.finisher ? "Q · You win" : `Q then End · ${label}`;

        // Don't cover every target with a repeat of the warden's intent.
        if(result.pageChange && result.hp && !result.won){

            if(el !== ui.skillOutlook && loss && !compare)
                label = `−${loss} HP`;
            label += (compare ? "\n" : " · ") + pages(result.pages);

        }

        if(result.stoppedFrail && result.hp && !result.won)
            label += compare ? "\nStops Frail" : " · Stops Frail";

        setLabel(el, label);
        el.classList.toggle("safe", !loss);
        el.classList.toggle("more-pages", result.pageChange > 0);
        el.classList.toggle("lethal", !result.hp);
        if(el === ui.outlook)
            el.dataset.tip = `<b>If you end now</b><p>${result.blocked} damage blocked. ${b.hero.hp} → ${result.hp} HP.</p>`;

    }


    function showCast(el, result){

        const {damage, poison, crash} = result;

        el.hidden = poison === undefined && !crash;
        if(el.hidden)
            return;

        const lines = [`Q · ${damage} damage`];

        if(crash){

            if(crash.blocked)
                lines.push(`${crash.blocked} blocked`);
            if(crash.defeated)
                lines.push("Defeated");
            else if(crash.stopsReprise)
                lines.push(`Stops +${REPRISE.damage}`);

        }
        else{

            if(!damage)
                lines[0] = "Q · Blocked";
            lines.push(poison === null ? "Defeated" : `${poison} Poison left`);

        }

        setLabel(el, lines.join("\n"));

    }


    function markTargets(){

        const skill = armed?.kind === "skill" ? B.skillState(b) : null;
        let afterCrash;

        for(const el of ui.foes.querySelectorAll(".at-foe")){

            const foe = B.foeByKey(b, Number(el.dataset.key));
            const ok = foe && armed && (!skill || skill.valid(foe));

            const choice = el.querySelector(".at-choice");

            el.classList.toggle("targetable", Boolean(ok));
            if(!ok){

                choice.hidden = true;
                continue;

            }

            const result = skill ? B.skillOutlook(b, skill, foe.key)
                : B.aimOutlook(b, next => applyAction(next, armed, foe.key));

            choice.hidden = !result;
            if(!result)
                continue;

            if(result.crash)
                afterCrash = result.gauge;

            showCast(choice.firstElementChild, result);
            showOutlook(choice.querySelector(".end"), result);
            showOutlook(choice.querySelector(".flash"), result.flash);

        }

        // The cost is the same for every target. Show it once by Shiro.
        ui.crashCost.hidden = afterCrash === undefined;
        if(!ui.crashCost.hidden)
            setLabel(ui.crashCost, afterCrash === skill.value
                ? `Q · Keep ${afterCrash} Block` : `Q · Block ${skill.value} → ${afterCrash}`);

    }


    function banner(text, foe = false){

        const el = document.createElement("div");

        el.className = "at-banner" + (foe ? " foe" : "");
        el.textContent = text;
        ui.battle.appendChild(el);
        el.addEventListener("animationend", () => el.remove(), {once: true});

    }


    // Stay at the foe's feet through the sweep and the Enemy Turn banner.
    // A finishing hit can replace an earlier Reprise cue on the same foe.
    function showStop(e, at){

        ui.battle.querySelector(`.at-stop[data-key="${e.who}"]`)?.remove();
        const el = document.createElement("span");

        el.className = "at-stop";
        el.dataset.key = e.who;
        if(e.stopped === "pressure"){

            el.textContent = "Pressure vented";
            for(const side of [-1, 1])
                scene.fx.burst(at.x + side * 90, at.y - 60, {count: 7, shape: "smoke", colour: "#cceeff",
                    angle: -Math.PI / 2 + side * .85, spread: .55, speed: 280, drag: 2, gravity: -90,
                    size: 20, grow: 1.4, scatter: 10, life: .68});

        }
        else
            el.textContent = e.stopped === "attack" ? "Attack stopped" : `+${REPRISE.damage} stopped`;

        place(el, at.x, GROUND - 36);
        ui.battle.appendChild(el);
        el.addEventListener("animationend", () => el.remove(), {once: true});

    }


    // Each strike gets a fixed spot above the HP bar, including the
    // strike that spends the last Block and also takes HP.
    function showStrike(e){

        const {index, total, reprise} = e.volley;
        const el = document.createElement("span");
        const tag = reprise ? "<strong>Reprise</strong>" : "";
        const loss = e.amount && e.blocked ? `−${e.amount} HP` : `−${e.amount}`;
        const detail = e.amount && e.blocked ? `${e.blocked} blocked` : e.blocked ? "blocked" : "HP";

        el.className = "at-strike";
        el.classList.toggle("hurt", e.amount > 0);
        el.innerHTML = `${tag}<b>${e.amount ? loss : e.blocked}</b><small>${detail}</small>`;

        // Keep a five-hit flurry clear of the Skill and its next forecast.
        const width = (total - 1) * 86;
        const left = Math.min(HERO_SPOT.x - width / 2, SKILL_SPOT.x - 120 - width);

        place(el, left + index * 86, GROUND - 100);
        ui.battle.appendChild(el);
        el.addEventListener("animationend", () => el.remove(), {once: true});

    }


    function clearStrikes(){

        for(const el of ui.battle.querySelectorAll(".at-strike"))
            el.remove();

    }


    /* ---------------- Acting ---------------- */

    function arm(next){

        if(!armed && !next)
            return;

        const wasSkill = armed?.kind === "skill";

        hand.find(armed?.uid)?.classList.remove("armed");
        armed = next;
        hand.find(next?.uid)?.classList.add("armed");
        ui.skill.classList.toggle("armed", next?.kind === "skill");
        ui.arrow.toggleAttribute("hidden", !next);
        arrowDirty = Boolean(next);
        markTargets();
        if(wasSkill !== (next?.kind === "skill"))
            showOutlook(ui.outlook, shown.outlook);

    }


    function chooseCard(uid){

        if(busy || b.phase !== "player")
            return;

        if(armed?.uid === uid){

            arm(null);

            return;

        }

        const card = b.hand.find(c => c.uid === uid);
        if(!card)
            return;

        const why = B.blocked(b, card);

        if(why){

            sound.nope();
            toast(stage, why);

            return;

        }

        sound.click();

        const targets = B.alive(b);
        const action = {kind: "card", uid};

        if(needsTarget(cardDef(card)) && targets.length > 1)
            arm(action);
        else
            perform(action, targets[0]?.key);

    }


    // Aiming and committing use the same rules. Only a committed action can
    // consume a bottle from the saved climb or queue an animation.
    function applyAction(battle, action, key){

        if(action.kind === "card")
            return B.play(battle, action.uid, key);
        if(action.kind === "skill")
            return B.useSkill(battle, key);
        return B.useSweet(battle, app.run.sweets[action.slot], key);

    }


    function perform(action, key){

        if(!applyAction(b, action, key))
            return false;

        clearStrikes();
        if(action.kind === "sweet"){

            app.run.sweets[action.slot] = null;
            app.changed();

        }

        arm(null);
        app.tips.hide();
        // Capture the played button for its flight before updating the hand.
        take();
        renderControls();
        hand.render(busy);

        // The next card is playable immediately. Update the counter while
        // the swing is playing, keeping the HP bars on the contact beat.
        if(b.phase === "player")
            renderFoes();

        return true;

    }


    function chooseSkill(){

        if(busy)
            return;

        const s = B.skillState(b);

        if(!s.ready){

            sound.nope();
            toast(stage, s.left <= 0 ? "Already used this turn" : `Needs ${s.need} ${s.resource}${s.id === "bloom" ? " on an enemy" : ""}`);

            return;

        }

        if(armed?.kind === "skill"){

            arm(null);

            return;

        }

        const action = {kind: "skill"};

        if(s.aim)
            arm(action);
        else
            perform(action, s.key);

    }


    // a sweet from the top bar (slot in run.sweets)
    function sweet(slot){

        const id = app.run.sweets[slot];

        if(!id || busy || b.phase !== "player")
            return false;

        const targets = B.alive(b);
        const action = {kind: "sweet", slot};

        if(SWEETS[id].target && targets.length > 1){

            arm(action);

            return true;

        }

        return perform(action, targets[0]?.key);

    }


    function aimAt(key){

        if(armed && B.foeByKey(b, key))
            perform(armed, key);

    }


    function endTurn(){

        if(busy || b.phase !== "player")
            return;

        arm(null);
        app.tips.hide();
        busy = true;
        sound.click();

        // The rules deal the next hand immediately. Keep the last playable
        // resources and inspectable piles together until that deal is shown.
        shown.piles = {draw: b.draw.slice(), discard: b.discard.slice(), exhaust: b.exhaust.slice()};
        renderControls();
        hand.render(busy);

        const keys = B.endPlayerTurn(b);

        take();

        for(const key of keys){

            B.foeTurn(b, key);
            take([{type: "pause"}]);

        }

        B.foesDone(b);
        take();

    }


    /* ---------------- Playing events back ---------------- */

    function take(after = []){

        const events = B.takeEvents(b);

        for(const e of events){

            if(e.type === "summon")
                unseen.add(e.who);
            if(e.type === "play")
                e.element = hand.find(e.uid);
            // A winning sweep already has the victory banner.
            if(e.stopped && b.phase === "won")
                delete e.stopped;

        }

        if(events.length)
            playback.enqueue(events.concat(after));

    }


    function frame(dt){

        if(arrowDirty)
            drawArrow();

        if(!playback.advance(dt))
            return;
        if(ending)
            app[ending](b);
        else
            settle();

    }


    // the queue ran dry: make the screen match the rules exactly
    let settled = true;

    function settle(){

        if(settled)
            return;

        settled = true;

        for(const foe of b.foes)
            if(foe.hp <= 0)
                scene.die(foe.key);

        syncShown();
        renderAll();

    }


    function show(e, late){

        settled = false;

        const at = e.who !== undefined ? centre(e.who) : null;
        const fx = scene.fx;

        if(e.card && !(e.type === "hit" && !e.amount && e.blocked))
            scene.cardImpact(e.card, at, late);
        if(e.type === "hit" && e.kind === "cuts")
            scene.cardImpact("cuts", at, late);
        if(e.type === "hit" && e.kind === "curse")
            scene.cardImpact("heartache", at, late);
        if(e.type === "exhaust" && e.id === "dizzy")
            scene.cardImpact("dizzy", centre("hero"), late);

        switch(e.type){

            case "play":
            case "echo":
                scene.prepare(e.id, e.windup, late);
                sound.combat.paper();
                if(e.element)
                    hand.fly(e.element, e.target != null ? centre(e.target) : {x: 800, y: 380});
                if(e.type === "echo")
                    fx.text(centre("hero").x, centre("hero").y - 120, "Encore!", {colour: "#ffb347", size: 40, pop: true});
                break;

            case "release": {
                const targets = e.targets.map(centre);
                if(e.enemy != null){
                    scene.foeRelease(e, centre(e.enemy), centre("hero"), late);
                    sound.combat.release(null, .38, e.flight / app.profile.battleSpeed, e.repeat);
                }
                else{
                    scene.playCard(e, targets, late);
                    if(!e.melee || e.repeat)
                        sound.combat.release(CARDS[e.id].hero, -.32, e.flight / app.profile.battleSpeed, e.repeat);
                }
                break;
            }

            case "unsheathe":
                sound.combat.release(CARDS[e.id].hero, -.32, e.flight / app.profile.battleSpeed, false);
                break;

            case "hit": {

                const s = shown[e.who];

                if(s){

                    s.hp -= e.amount;
                    s.block -= e.blocked;

                }

                const colour = HIT_COLOURS[e.kind] ?? (e.who === "hero" ? "#ff5a7a" : "#ffffff");
                // Thousand Cuts lands with the card's first hit, even when
                // the passive spends the last Block and the blade gets through.
                const cuts = e.kind === "cuts";
                const x = at.x + (e.side ? 36 * e.side : 0);
                const y = at.y - (cuts ? 108 : 40);

                if(e.kind === "attack" && !e.volley?.index)
                    clearStrikes();
                if(e.volley)
                    showStrike(e);
                else if(e.amount > 0)
                    fx.text(x + rand(e.side ? 8 : 30), y + rand(20), e.amount, {colour, size: cuts ? 32 : e.amount >= 20 ? 58 : 44, pop: true, life: e.side ? .58 : 1, rise: 70});
                else if(e.blocked && e.stopped !== "pressure")
                    fx.text(x, y, "Blocked", {colour: "#9fd8ff", size: e.side || cuts ? 24 : 30, life: e.side ? .28 : .75});

                // An exact shield break vents pressure without taking HP.
                if(e.stopped)
                    showStop(e, at);
                if(!e.amount && e.blocked){
                    if(e.who === "hero") scene.brace(late);
                    fx.ring(at.x, at.y, 80, {colour: "#bfe6ff", width: 4, life: .2});
                    sound.block();
                    refreshPlate(e.who);
                    break;
                }
                scene.hit(e.who, late, e.kind === "attack");

                if(e.who === "hero"){

                    sound.hurt();
                    fx.shake(e.amount > 10 ? 6 : 3);
                    flashHurt();

                }
                else{

                    if(e.card)
                        sound.combat.contact(CARDS[e.card].hero, (at.x / DW - .5) * 1.2, e.amount >= 15);
                    else
                        sound.hit(e.amount >= 15);
                    if(!e.card)
                        fx.impact(at.x, at.y, Math.PI, {colour, count: 8, big: e.amount >= 15});

                }

                refreshPlate(e.who);
                break;

            }

            case "block":
                if(shown[e.who])
                    shown[e.who].block += e.amount;

                fx.text(at.x - 60, at.y, `+${e.amount}`, {colour: "#8fd3ff", size: 34});
                fx.ring(at.x, at.y, 110, {colour: "#bfe6ff", width: 4});
                sound.block();
                refreshPlate(e.who);
                break;

            case "unblock":
                if(shown[e.who])
                    shown[e.who].block = e.remaining ?? 0;

                refreshPlate(e.who);
                break;

            case "heal":
                if(shown[e.who])
                    shown[e.who].hp += e.amount;

                fx.text(at.x, at.y - 30, `+${e.amount}`, {colour: "#7ef0b4", size: 40, pop: true});
                fx.burst(at.x, at.y, {count: 14, colour: "#bff7d8", speed: 160, gravity: -60, shape: "dot", glow: true});
                sound.heal();
                refreshPlate(e.who);
                break;

            case "ward":
                fx.ring(at.x, at.y, 135, {colour: "#7ef0b4", width: 5, life: .35});
                fx.text(at.x, at.y + 70, "Vulnerable blocked", {colour: "#7ef0b4", size: 28});
                sound.block();
                break;

            case "status": {

                const st = shown[e.who]?.st;
                if(st) st[e.status] = e.value;

                // Show spent Poison on contact without playing the cast again.
                if(e.amount < 0){

                    refreshPlate(e.who);
                    break;

                }

                const good = ["strength", "dexterity", "thorns", "ritual"].includes(e.status);

                // Weak can arrive together with Frail or Vulnerable.
                if(e.who === "hero" && !good)
                    fx.text(at.x, at.y + (e.status === "weak" ? 30 : 70), `${STATUS_NAMES[e.status]} +${e.amount}`, {colour: "#d9b8ff", size: 28});
                else
                    fx.text(at.x + rand(40), at.y + 30, `${STATUS_ICONS[e.status]} ${e.amount > 0 ? "+" : ""}${e.amount}`, {colour: e.status === "poison" ? "#7ef0b4" : good ? "#ffe27a" : "#d9b8ff", size: 28});

                if(e.card)
                    sound.combat.contact(CARDS[e.card].hero, (at.x / DW - .5) * 1.2, false);
                if(e.status === "poison"){

                    if(!e.card) sound.poison();
                    fx.burst(at.x, at.y, {count: 8, colour: "#7ef0b4", speed: 90, gravity: -50, shape: "dot", glow: true, scatter: 30});

                }
                else if(good)
                    sound.buff();

                refreshPlate(e.who);
                break;

            }

            case "power":
            case "sweet":
                sound.buff();
                fx.burst(centre("hero").x, centre("hero").y, {count: 18, colour: "#ffe27a", speed: 200, shape: "dot", glow: true});
                renderHero();
                break;

            case "heat":
            case "combo":
            case "energy":
                fx.text(SKILL_SPOT.x, SKILL_SPOT.y - 70, `${e.amount > 0 ? "+" : ""}${e.amount} ${e.type === "heat" ? "Heat" : e.type === "combo" ? "Combo" : "Energy"}`, {colour: e.type === "heat" ? "#ffb347" : e.type === "combo" ? "#ff7b86" : "#ffd36e", size: 26});
                break;

            case "skill":
                scene.beginSkill(e.intro, e.windup, late);
                sound.skill();
                fx.ring(centre("hero").x, centre("hero").y, 260, {colour: hero.glow, width: 8, life: 0.6});
                fx.flash(800, 400, 900, {colour: hero.glow, life: 0.35, strength: 0.5});
                break;

            case "death": {

                // A warden's helpers flee without taking a final hit.
                if(e.fled){

                    shown[e.who].hp = 0;
                    refreshGauge();

                }

                scene.die(e.who);
                fx.shatter(at.x, at.y, 40, FOES[b.foes.find(f => f.key === e.who).id].colour, {big: Boolean(e.boss)});
                sound.death();

                const el = ui.foes.querySelector(`[data-key="${e.who}"]`);

                el?.classList.add("dead");
                break;

            }

            case "interrupt":
                fx.ring(at.x, at.y, 105, {colour: HIT_COLOURS.poison, width: 5, life: .32});
                fx.text(at.x, at.y + 42, "Reprise cancelled", {colour: "#7ef0b4", size: 27, life: .9, rise: 24});
                break;

            case "pause":
                // Let the whole volley fade together after recovery. The
                // next foe can wind up while the final hit is still visible.
                for(const el of ui.battle.querySelectorAll(".at-strike"))
                    el.classList.add("done");
                break;

            case "act":
                if(e.index){

                    const colour = e.index.sealed ? "#7ef0b4" : "#ffd282";
                    fx.ring(at.x, at.y, 180, {colour, width: 4, life: e.windup});
                    if(e.index.sealed){

                        const hero = centre("hero");
                        fx.text(hero.x, hero.y - 120, "Page sealed", {colour, size: 32, life: 1.1, rise: 32});

                    }

                }
                if(e.silence)
                    fx.ring(at.x, at.y, 160, {colour: e.silence === "hush" ? "#7ef0b4" : "#d9b8ff", width: 4, life: e.windup});
                if(e.ward)
                    fx.ring(at.x, at.y, 150, {colour: "#d9b8ff", width: 4, life: e.windup});
                if(e.pressure)
                    fx.ring(at.x, at.y - 30, 42, {from: 4, colour: "#ffc065", width: 6, life: e.windup});
                if(e.gather){

                    const colour = e.gather.dimmed ? "#7ef0b4" : "#e7caff";

                    fx.ring(at.x, at.y, e.gather.dimmed ? 110 : 190, {colour, width: 5, life: e.windup});
                    if(e.gather.dimmed)
                        fx.text(at.x, at.y - 100, "Moon dimmed", {colour, size: 32, life: 1.1, rise: 20});

                }
                if(e.attack) scene.foeWindup(e, late);
                if(e.boss){
                    if(late < e.intro) sound.bossCut(e.boss, (e.intro - late) / app.profile.battleSpeed);
                }
                else
                    fx.text(at.x, at.y - 150, e.move, {colour: "#ffffff", size: 26, life: 1.1, rise: 20});
                break;

            case "enrage": {

                const foe = b.foes.find(f => f.key === e.who);

                banner(`${foe.name} awakens!`, true);
                fx.ring(at.x, at.y, 220, {colour: "#ff4f7e", width: 8, life: 0.6});
                renderFoes();
                break;

            }

            case "summon":
                unseen.delete(e.who);
                scene.born(e.who);
                syncNew(e.who);
                renderFoes();
                break;

            case "gift":
                fx.text(1490, 760, `+${e.n} ${e.id === "dizzy" ? "Dizzy" : e.id}`, {colour: "#d9b8ff", size: 30});
                break;

            case "draw":
                sound.draw();
                break;

            case "shuffle":
                fx.text(90, 760, "Shuffle!", {colour: "#ffffff", size: 26});
                break;

            case "overheat":
                fx.text(centre("hero").x, centre("hero").y - 120, b.hero.powers.phoenix ? "Phoenix!" : "Overheat!", {colour: "#ff7a3d", size: 40, pop: true});
                fx.burst(centre("hero").x, centre("hero").y, {count: 22, colour: "#ffb347", speed: 220, gravity: -120, glow: true});
                break;

            case "endTurn":
                shown.defending = true;
                hand.clear();
                banner("Enemy Turn", true);
                renderFoes();
                break;

            case "turn":
                busy = false;
                shown.defending = false;
                shown.piles = null;
                syncShown();
                renderAll();

                if(e.turn > 1){

                    banner("Your Turn");
                    sound.turn();

                }

                break;

            case "won":
                ending = "won";
                banner("Victory!");
                sound.win();
                break;

            case "lost":
                ending = "lost";
                banner("Defeated...", true);
                sound.lose();
                break;

        }

    }


    const rand = r => (Math.random() - 0.5) * r;


    // The rules have dealt the next hand by the time attacks land.
    // Follow visible resources only once the player's queued actions finish.
    function refreshGauge(){

        if(!shown.defending)
            return;

        const skill = shown.skill;
        let value = skill.value;

        if(skill.id === "crash")
            value = shown.hero.block;
        else if(skill.id === "bloom")
            value = B.bloomGauge(b.foes.map(foe => shown[foe.key]));

        if(value !== skill.value){

            skill.value = value;
            renderSkill(skill);

        }

    }


    function refreshPlate(key){

        if(key === "hero")
            renderHero();
        else{

            const el = ui.foes.querySelector(`[data-key="${key}"] .at-plate`);
            const foe = b.foes.find(f => f.key === key);

            if(el && foe)
                el.innerHTML = foePlate(foe);

        }

        refreshGauge();

    }


    function syncNew(key){

        const foe = b.foes.find(f => f.key === key);

        // Rose Garden applies at the next deal, after the summon appears.
        shown[key] = {hp: foe.maxHp, block: 0, st: {}};

    }


    function flashHurt(){

        const el = document.createElement("div");

        el.className = "at-hurt";
        ui.battle.appendChild(el);
        el.addEventListener("animationend", () => el.remove(), {once: true});

    }


    /* ---------------- Pointer and keys ---------------- */

    function drawArrow(){

        arrowDirty = false;
        if(!armed || pointerX === null){

            ui.arrow.setAttribute("d", "");

            return;

        }

        const box = stage.getBoundingClientRect();
        const x = (pointerX - box.left) / box.width * DW;
        const y = (pointerY - box.top) / box.height * DH;
        let from;

        if(armed.kind === "skill")
            from = SKILL_SPOT;
        else if(armed.kind === "sweet")
            from = {x: 520, y: 40};
        else{

            const r = hand.find(armed.uid)?.firstElementChild.getBoundingClientRect();

            from = r ? {x: (r.left + r.width / 2 - box.left) / box.width * DW, y: (r.top - box.top) / box.height * DH} : {x: 800, y: 700};

        }

        const mx = (from.x + x) / 2;
        const my = Math.min(from.y, y) - 160;

        ui.arrow.setAttribute("d", `M${from.x} ${from.y} Q${mx} ${my} ${x} ${y}`);

    }


    ui.battle.addEventListener("pointermove", event => {

        pointerX = event.clientX;
        pointerY = event.clientY;
        arrowDirty = Boolean(armed);

    });

    // The selected card settles lower even if the pointer stops moving.
    ui.battle.addEventListener("transitionend", event => {

        if(armed?.kind === "card" && event.propertyName === "transform" && event.target.parentElement === hand.find(armed.uid))
            arrowDirty = true;

    });

    ui.battle.addEventListener("click", event => {

        const card = event.target.closest(".at-hand-card[data-uid]");
        const foe = event.target.closest(".at-foe");

        if(event.target.closest(".at-speed")){
            app.profile.battleSpeed = app.profile.battleSpeed === 2 ? 1 : 2;
            updateSpeedButton();
            syncAnimations(ui.battle.getAnimations({subtree: true}));
            app.changed();
        }
        else if(card)
            chooseCard(Number(card.dataset.uid));
        else if(foe && armed)
            aimAt(Number(foe.dataset.key));
        else if(event.target.closest(".at-skill"))
            chooseSkill();
        else if(event.target.closest(".at-hold"))
            cycleHold();
        else if(event.target.closest(".at-end"))
            endTurn();
        else if(event.target.closest(".at-pile"))
            app.showPile(shown.piles ?? b, event.target.closest(".at-pile").dataset.pile);
        else if(armed)
            arm(null);

    });

    ui.battle.addEventListener("contextmenu", event => {

        if(armed){

            event.preventDefault();
            arm(null);

        }

    });


    function key(event){

        const k = event.key.toLowerCase();

        if((k === "enter" || k === " ") && event.target?.closest?.("button"))
            return false;

        if(/^[0-9]$/.test(k)){

            const card = b.hand[(Number(k) + 9) % 10];

            if(card)
                chooseCard(card.uid);

            return true;

        }

        if(k === "e" || k === "enter"){

            endTurn();

            return true;

        }

        if(k === "q" || k === "s"){

            chooseSkill();

            return true;

        }

        if(k === "r" && !event.repeat)
            return cycleHold();

        if(k === "escape" && armed){

            arm(null);

            return true;

        }

        return false;

    }


    return {
        frame, key, sweet,
        rerender: renderAll,
        get busy(){ return busy || Boolean(ending); },
        get hp(){ return shown.hero?.hp ?? b.hero.hp; }
    };

}
