// AneTower: a deckbuilding climb through a dark, endless library whose
// stories have come alive, with gacha-style heroines. This file wires
// the parts together: the save, the screens (screens.js), the battle
// (fight.js), the painted scene behind them, sound, keys and the frame loop.
//
// app is what every screen gets: the stage and its layers, the scene, the
// sound, the profile (the save) and the run in progress, plus show() to
// redraw the screen the run is on and changed() to save after a change.

import {createScene} from "./scene.js";
import {createSounds} from "./sounds.js";
import {loadProfile, saveProfile, endRun} from "./save.js";
import {clears, difficultyFor} from "./difficulty.js";
import {createBattle} from "./battle.js";
import {openFight} from "./fight.js";
import * as R from "./run.js";
import {SCREENS, showCards, showMap, menu, sweetBox} from "./screens.js";
import {topBar, tips} from "./ui.js";

const PILES = {draw: "Draw pile", discard: "Discard pile", exhaust: "Exhausted"};


// Both editions keep their own run. Only the validated Classic win count
// crosses into Godot, and the big engine is loaded on demand.
export function init(container){

    const host = container.querySelector(".at-edition");
    const cover = host.querySelector(".at-cover");
    const classic = container.querySelector(".at-stage");
    const close = container.querySelector(".at-close-edition");
    let initialized = false;

    host.querySelector(".at-launch").onclick = () => {

        const frame = document.createElement("iframe");

        frame.title = "AneTower — The Borrowed Dawn";
        frame.allow = "autoplay; fullscreen";
        frame.dataset.clears = clears(loadProfile());
        frame.src = new URL("web/index.html", import.meta.url).href;
        frame.onload = () => frame.focus();
        cover.hidden = true;
        close.hidden = false;
        host.append(frame);

    };

    host.querySelector(".at-classic").onclick = () => {

        host.hidden = true;
        classic.hidden = false;
        close.hidden = false;
        if(!initialized){

            initClassic(container);
            initialized = true;

        }
        container.dispatchEvent(new Event("gameopen"));

    };

    close.onclick = () => {

        if(!classic.hidden)
            container.dispatchEvent(new Event("gameclose"));
        host.querySelector("iframe")?.remove();
        classic.hidden = true;
        close.hidden = true;
        host.hidden = false;
        cover.hidden = false;

    };

}


function initClassic(container){

    const stage = container.querySelector(".at-stage");
    const $ = selector => stage.querySelector(selector);
    const profile = loadProfile();
    const sound = createSounds();

    const app = {
        stage, profile, sound,
        scene: createScene($(".at-scene"), $(".at-fx")),
        screen: $(".at-screen"),
        top: $(".at-top"),
        layer: $(".at-layer"),
        tips: tips(stage, $(".at-tip")),
        selected: profile.last,
        difficulty: profile.difficulty,
        page: "title",          // title or select; null shows the climb
        fight: null,
        ended: null,            // the run whose ending is on screen
        sure: false,            // a second click on "leave rewards" goes
        get run(){ return profile.run; },
        show, changed, to, startRun, abandon, overlay, closeLayer,
        toggleSound, useSweet, won, lost, showPile
    };

    let open = false;
    let frameId = 0;
    let last = 0;
    let shownHp = null;
    let topMarkup = "";


    /* ---------------- Screens ---------------- */

    // draws whatever the run (or the title) is showing now
    function show(){

        const run = profile.run;

        app.tips.hide();
        app.sure = false;
        app.screen.onclick = app.screen.onpointerover = app.screen.onpointerout = null;

        if(app.ended){

            app.fight = null;
            SCREENS.ending(app);

            return;

        }

        if(app.page || !run){

            app.fight = null;
            app.top.hidden = true;
            SCREENS[app.page ?? "title"](app);

            return;

        }

        app.top.hidden = false;
        renderTop();

        if(run.screen === "battle"){

            app.fight ??= openFight(app, createBattle(R.battleSetup(run)));

            return;

        }

        app.fight = null;

        if(run.screen === "over" || run.screen === "won")
            finish();
        else
            SCREENS[run.screen](app);

    }


    function to(page){

        app.page = page;
        app.fight = null;
        closeLayer();
        show();

    }


    function changed(){

        saveProfile(profile);

        if(profile.run && !app.page && !app.ended)
            renderTop();

    }


    function renderTop(){

        // A save and the following screen change often request the same bar.
        const hp = app.fight?.hp ?? profile.run.hp;
        const markup = topBar(profile.run, hp);
        if(topMarkup === markup)
            return;

        topMarkup = markup;
        app.top.innerHTML = markup;
        shownHp = hp;

    }


    function startRun(hero){

        profile.difficulty = difficultyFor(profile, app.difficulty);
        profile.run = R.newRun(hero, undefined, profile.difficulty);
        profile.last = hero;
        profile.climbs++;
        app.page = null;
        changed();
        show();

    }


    // the climb is over: note the record, then show how it went
    function finish(){

        const run = profile.run;

        app.ended = run;
        endRun(profile);
        saveProfile(profile);
        closeLayer();
        show();

    }


    function abandon(){

        profile.run.abandoned = true;
        profile.run.screen = "over";
        app.fight = null;
        finish();

    }


    function won(b){

        R.winBattle(profile.run, b);
        app.fight = null;
        changed();
        show();

    }


    function lost(){

        R.loseBattle(profile.run);
        app.fight = null;
        finish();

    }


    /* ---------------- Boxes over the screen ---------------- */

    let returnFocus = null;

    // a box over everything; a click outside it closes it
    function overlay(html, onClick){

        if(app.layer.hidden && stage.contains(document.activeElement))
            returnFocus = document.activeElement;

        app.tips.hide();
        app.screen.inert = app.top.inert = true;
        app.layer.innerHTML = html;
        app.layer.hidden = false;
        app.layer.onclick = event => event.target === app.layer ? closeLayer() : onClick(event);

    }


    function closeLayer(){

        app.screen.inert = app.top.inert = false;
        app.layer.hidden = true;
        app.layer.innerHTML = "";
        app.layer.onclick = null;
        app.tips.hide();
        if(returnFocus?.isConnected)
            returnFocus.focus({preventScroll: true});
        returnFocus = null;

    }


    function showPile(b, pile){

        const note = pile === "draw" ? "Shown in no particular order" : "";

        showCards(app, b[pile], PILES[pile], note);

    }


    // an ink (a "sweet") from a pocket: in battle the fight uses it, on the
    // map only Rose Ink works
    function useSweet(slot){

        if(app.fight){

            app.fight.sweet(slot);

            return;

        }

        if(R.drinkMilk(profile.run, slot)){

            sound.heal();
            changed();
            // The bonfire advertises the actual HP it can still restore.
            if(profile.run.screen === "rest")
                show();

        }

    }


    function toggleSound(){

        profile.sound = !profile.sound;
        sound.setVolume("master", profile.sound ? 1 : 0);
        saveProfile(profile);

    }


    app.top.onclick = event => {

        const run = profile.run;
        const button = event.target.closest("[data-top], [data-sweet]");

        if(!button || !run)
            return;

        sound.click();

        if(button.dataset.sweet !== undefined){

            const slot = Number(button.dataset.sweet);
            const usable = app.fight ? !app.fight.busy : run.sweets[slot] === "milk";

            sweetBox(app, slot, usable);

        }
        else if(button.dataset.top === "map")
            showMap(app);
        else if(button.dataset.top === "deck")
            showCards(app, run.deck, "Your deck", `${run.deck.length} cards`);
        else if(button.dataset.top === "menu")
            menu(app);

    };


    /* ---------------- Keys ---------------- */

    function onKey(event){

        if(!open || event.ctrlKey || event.metaKey || event.altKey)
            return;

        const k = event.key.toLowerCase();
        const climbing = profile.run && !app.page && !app.ended;
        let used = true;

        if(!app.layer.hidden){

            if(k === "escape")
                closeLayer();
            else
                used = false;

        }
        else if(app.fight?.key(event)){

            // the battle used it

        }
        else if(climbing && k === "m")
            showMap(app);
        else if(climbing && k === "d")
            showCards(app, profile.run.deck, "Your deck", `${profile.run.deck.length} cards`);
        else if(climbing && k === "escape")
            menu(app);
        else
            used = false;

        if(used)
            event.preventDefault();

    }


    /* ---------------- Frames ---------------- */

    // the scene moves only while the card is open and the tab is shown
    function startFrames(){

        if(frameId || !open || document.hidden)
            return;

        last = performance.now();
        frameId = requestAnimationFrame(frame);

    }


    function frame(now){

        if(!open || document.hidden){

            frameId = 0;

            return;

        }

        const dt = Math.min(0.05, (now - last) / 1000);

        last = now;
        const battleDt = app.fight ? dt * profile.battleSpeed : dt;
        app.scene.frame(battleDt, app.fight?.frame, dt);
        syncHp();
        frameId = requestAnimationFrame(frame);

    }


    // in battle the top bar follows the HP the battle has shown so far
    function syncHp(){

        if(!app.fight || shownHp === app.fight.hp)
            return;

        shownHp = app.fight.hp;
        app.top.querySelector(".at-stat.hp").textContent = `❤️ ${shownHp}/${profile.run.maxHp}`;
        topMarkup = "";

    }


    container.addEventListener("gameopen", () => {

        if(stage.hidden)
            return;
        open = true;
        startFrames();

    });

    container.addEventListener("gameclose", () => {

        open = false;
        app.tips.hide();

    });

    document.addEventListener("visibilitychange", () => {

        if(document.hidden){

            saveProfile(profile);
            sound.suspend();

        }
        else{

            sound.resume();
            startFrames();

        }

    });

    document.addEventListener("keydown", onKey);

    // the first click or key in the game turns sound on
    stage.addEventListener("pointerdown", sound.unlock);
    document.addEventListener("keydown", () => open && sound.unlock());

    if(!profile.sound)
        sound.setVolume("master", 0);

    show();

    // one still frame for the closed card
    requestAnimationFrame(() => app.scene.frame(0));

    // with ?dev in the address the console can reach the running game
    if(new URLSearchParams(location.search).has("dev"))
        window.anetower = {app, profile, run: R};

}
