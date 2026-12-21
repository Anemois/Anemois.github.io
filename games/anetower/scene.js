// The canvas behind the screens: the painted backdrop of each wing of the
// library, drifting pages, dust, ash or letters, the heroine's portrait or
// poses, and in battle the foes with their hits, lunges and deaths and the
// card effects (card-fx.js). A second canvas on top carries lib/fx
// (sparks, rings, floating numbers). Both draw in a 1600 x 900 design space.

import {createFx, mix} from "../../lib/fx.js";
import {loadedArt, cachedArt, artFailed, ART_W, ART_H, BOX, FOOT} from "./art.js";
import {FOES} from "./foes.js";
import {createCardFX, isSelfCast, IMPACT_SHEET} from "./card-fx.js";
import {battleSheet, bladeTrail, drawBattleCel} from "./battle-cels.js";
import {fighterPose, STRIKE_HOLD, UNIT} from "./fighter-motion.js";
import {enemyPose, foeTiming, foeFrame, foeSheet, FOE_COLS} from "./foe-motion.js";
import {drawFirelight} from "./bonfire.js";
import {drawCutIn, drawFinisher, skillImage, AFTERGLOW} from "./skill-fx.js";
import {CARDS} from "./cards.js";

export const DW = 1600;
export const DH = 900;
export const GROUND = 545;
export const HERO_SPOT = {x: 330, y: GROUND, h: 420};

const FONT = 'Georgia,"Times New Roman","Hiragino Mincho ProN",serif';
const BACKDROP_ART = {title: "atrium", select: "atrium", 0: "stacks", 1: "archive", 2: "vault"};
const AMBIENCE = {title: "page", select: "page", 0: "dust", 1: "ash", 2: "glyph"};
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZあいうえおΩΣΨФЖ";
const roomArt = (hero, kind) => kind === "rest" ? hero.poses : hero.travelPose ?? hero.poses;
const PLACES = new Set(["shop", "rest", "treasure", "event"]);


export function createScene(canvas, top){

    const ctx = canvas.getContext("2d");
    const fxCtx = top.getContext("2d");
    const fx = createFx({font: FONT, max: 600});
    const cardFX = createCardFX();
    const faded = new WeakMap();
    const anims = new Map();
    const motes = [];
    let layout = null;

    let view = {kind: "title", act: "title", hero: null, battle: null, side: null, hidden: null};
    let scale = 1;
    let time = 0;
    let idleClock = 0;
    let readySince = 0;
    let realPerBeat = 1;
    let action = null;
    let signature = null;
    const redraw = () => frame(0);


    // Each screen supplies its own view. Drop the old battle and its actors
    // as soon as the player leaves, including while browsing other rooms.
    function set(next){

        if(next.kind !== view.kind || next.battle !== view.battle){

            action = null;
            signature = null;
            cardFX.clear();
            anims.clear();
            readySince = idleClock;

        }

        layout = null;
        view = next;
        preload(next);

    }


    // Fetch only the current encounter and the selected heroine.
    function preload(next){

        if(next.kind === "battle"){
            for(const foe of next.battle.foes){
                const art = FOES[foe.id];
                loadedArt(foeSheet(art), redraw);
                if(art.cutIn) loadedArt(art.cutIn);
            }
            loadedArt(battleSheet(next.hero.id), redraw);
            loadedArt(skillImage(next.hero.skill.id));
            loadedArt(IMPACT_SHEET);
        }
        if(next.kind === "map"){
            loadedArt(roomArt(next.hero, next.kind));
            // Decode the selected heroine while the player chooses a route.
            loadedArt(battleSheet(next.hero.id));
        }
        if(next.side && PLACES.has(next.kind))
            loadedArt(roomArt(next.side, next.kind));

    }


    function resize(){

        const ratio = Math.min(2, window.devicePixelRatio || 1);
        const width = Math.round(canvas.clientWidth * ratio);
        const height = Math.round(canvas.clientHeight * ratio);

        if(!width || !height) return;

        scale = width / DW;
        if(canvas.width === width && canvas.height === height) return;
        canvas.width = top.width = width;
        canvas.height = top.height = height;

    }


    /* ---- where the foes stand ---- */

    // each living (or dying) foe's box in design space: x is its middle,
    // y its feet, w and h the drawing's size
    function spots(){

        const all = view.battle?.foes ?? [];
        // Keep targets in place through deaths and aiming. When the next
        // wave appears, let it reclaim the gaps left by earlier summons.
        const revealed = all.length - (view.hidden?.size ?? 0);
        if(layout && layout.revealed === revealed)
            return layout.spots;

        const foes = all.filter(f => !view.hidden?.has(f.key) && !anims.get(f.key)?.dead);
        const sizes = foes.map(f => FOES[f.id].size * 0.95);
        const widths = sizes.map(s => s * BOX * 0.72);
        const room = 700;
        const total = widths.reduce((a, b) => a + b, 0) + 24 * Math.max(0, foes.length - 1);
        const k = Math.min(1, room / total);
        let x = 1190 - total * k / 2;

        const positions = foes.map((foe, i) => {

            const w = widths[i] * k;
            const spot = {foe, key: foe.key, x: x + w / 2, y: GROUND, w, h: BOX * sizes[i] * k * 0.92, size: sizes[i] * k};

            x += w + 24 * k;

            return spot;

        });

        layout = {revealed, spots: positions};
        return positions;

    }


    /* ---- reactions ---- */

    const anim = key => {

        if(!anims.has(key))
            anims.set(key, {shake: 0, flash: 0, motion: null, dead: 0, born: 0});

        return anims.get(key);

    };

    function stanceAt(now){
        // Recover into the current breath, including between queued cards.
        const rest = idleClock - readySince + (now - time) * realPerBeat;
        return fighterPose(action, now, view.hero.id, rest);
    }

    function hit(key, late, incomingAttack){
        Object.assign(anim(key), {shake: Math.max(0, .22 - late), flash: Math.max(0, .12 - late)});
        if(key === "hero" && incomingAttack){
            const start = time - late;
            action = {kind: "hurt", start, from: stanceAt(start)};
        }
    }
    const die = key => anim(key).dead ||= 0.001;
    const born = key => anim(key).born = 0.001;

    // Start from the pose actually on screen, even on an interrupted reaction.
    function prepare(id, duration, late){
        const start = time - late;
        const melee = view.hero.melee && (!id || CARDS[id]?.hero === view.hero.id);
        action = {kind: "prepare", start, duration, guard: isSelfCast(id), melee, from: stanceAt(start)};
    }


    function brace(late){
        const start = time - late;
        action = {kind: "brace", start, from: stanceAt(start)};
    }


    function beginSkill(duration, windup, late){
        prepare(null, windup, late - duration);
        const hero = view.hero;
        signature = {intro: duration, start: time - late, image: skillImage(hero.skill.id),
            tint: hero.glow, title: hero.skill.name};
    }


    function tipAt(when){

        const pose = stanceAt(when);
        const [x, y] = pose.body.tip;
        const [wx, wy] = pose.body.lead.wrist;
        const scale = HERO_SPOT.h / UNIT;
        const left = HERO_SPOT.x + pose.dx - HERO_SPOT.h / 2;
        const top = GROUND + pose.dy - 345 * scale;
        return {x: left + x * scale, y: top + y * scale, wristX: left + wx * scale, wristY: top + wy * scale};

    }


    function playCard(cue, targets, late){
        const {id, flight, melee, last, skill} = cue;
        const start = time - late;
        const stance = stanceAt(start);
        const offensive = !isSelfCast(id) && targets.length > 0;
        const target = melee && spots().find(s => s.key === cue.targets[0]);
        const edge = target ? Math.min(78, target.w * .25) : 0;
        const reach = melee ? Math.max(0, targets[0].x - HERO_SPOT.x - 225 - edge) : 0;
        action = {kind: offensive ? "attack" : "cast", start, flight, reach, from: stance, melee, last};

        const centre = {x: HERO_SPOT.x, y: GROUND - HERO_SPOT.h * .55};
        if(melee){

            const wind = flight * (cue.repeat ? .81 : .27);
            const cut = start + flight - wind;
            const duration = wind + STRIKE_HOLD;
            const points = Array.from({length: 33}, (_, i) => tipAt(cut + duration * i / 32));
            action.stroke = {points, start: cut, duration};
            // A sweep can also hit enemies beyond the physical reach of the sword.
            if(targets.length > 1)
                cardFX.cast(id, points[0], centre, targets.slice(1), wind, cut);

        }
        else
            cardFX.cast(id, tipAt(start), centre, targets, flight, start);

        if(skill) signature = {id: skill, targets, flight, start};
    }

    function foePose(spot, motion, now){
        return enemyPose(spot.foe.id, spot.key, motion, now, idleClock + (now - time) * realPerBeat);
    }

    function foeWindup(e, late){
        const a = anim(e.who);
        const start = time - late;
        const spot = spots().find(s => s.key === e.who);
        if(spot)
            a.motion = {from: foePose(spot, a.motion, start), start: start + (e.intro ?? 0),
                flight: e.windup, windup: true, boss: e.boss};
        if(e.boss){
            const boss = FOES[e.boss];
            signature = {intro: e.intro, start, image: boss.cutIn, tint: boss.cutTint, title: e.move};
        }
    }


    function foeRelease(cue, from, to, late){
        const {enemy: key, flight, boss, last} = cue;
        const a = anim(key);
        const start = time - late;
        const spot = spots().find(s => s.key === key);
        if(spot){
            a.motion = {from: foePose(spot, a.motion, start), start, flight, boss, last};
            const pose = foePose(spot, a.motion, start);
            const hand = FOES[spot.foe.id].releasePoint;
            if(hand){
                const size = BOX * spot.size;
                from = {x: spot.x + size * (hand.x + hand.y * pose.lean), y: GROUND - size * hand.y};
            }
            from = {x: from.x + pose.dx, y: from.y - pose.lift};
        }
        const tint = spot ? mix(FOES[spot.foe.id].colour, "#ffdccb", .32) : "#c36599";
        cardFX.incoming(from, to, flight, start, boss, tint);
    }


    function cardImpact(id, point, late){
        cardFX.impact(id, point, time - late);
    }


    /* ---- each frame ---- */

    function frame(dt, playback, realDt = dt){

        resize();
        time += dt;
        idleClock += realDt;
        if(dt > 0) realPerBeat = realDt / dt;
        fx.update(dt);
        tickMotes(realDt);

        for(const a of anims.values()){

            a.shake = Math.max(0, a.shake - dt);
            a.flash = Math.max(0, a.flash - dt);
            if(a.dead)
                a.dead += dt;

            if(a.born && a.born < 1)
                a.born = Math.min(1, a.born + dt * 2.5);

        }

        playback?.(dt);
        const [sx, sy] = fx.offset();

        drawBackdrop();
        ctx.setTransform(scale, 0, 0, scale, sx * scale, sy * scale);

        drawMotes(false);

        if(view.kind === "battle")
            drawBattle();
        else if(view.kind === "title")
            drawPortrait(view.hero, 1010, DH + 40, 860, 1);
        else if(view.kind === "select")
            drawPortrait(view.hero, 380, DH + 50, 880, 1);
        else if(view.kind === "room" && view.side)
            drawPortrait(view.side, 260, DH + 30, 720, 0.95);

        drawMotes(true);

        if(view.kind !== "battle" && view.kind !== "title" && view.kind !== "select"){

            // dim the backdrop behind panels and the map
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.fillStyle = PLACES.has(view.kind) ? "rgba(4, 2, 8, .08)" : "rgba(4, 2, 8, .5)";
            ctx.fillRect(0, 0, canvas.width, canvas.height);

        }

        // Ground the idle pose beside the bonfire or the shop counter.
        if(view.kind === "map" || PLACES.has(view.kind)){

            const shop = view.kind === "shop";
            const map = view.kind === "map";
            const x = map ? 175 : shop ? 232 : view.kind === "treasure" ? 415 : 250;
            const ground = map ? 824 : 770;

            ctx.setTransform(scale, 0, 0, scale, 0, 0);
            if(view.kind === "rest") drawFirelight(ctx, time);
            ctx.fillStyle = "rgba(6, 4, 12, 0.4)";
            ctx.beginPath();
            ctx.ellipse(x, ground, map ? 88 : 118, 12, 0, 0, Math.PI * 2);
            ctx.fill();
            drawPose(map ? view.hero : view.side, 3, x, ground, map ? 400 : shop ? 530 : 585);

        }

        if(view.kind === "battle")
            cardFX.draw(ctx, time);

        fxCtx.setTransform(1, 0, 0, 1, 0, 0);
        fxCtx.clearRect(0, 0, top.width, top.height);
        fxCtx.setTransform(scale, 0, 0, scale, sx * scale, sy * scale);
        fx.draw(fxCtx);
        if(signature){
            const age = time - signature.start;
            if(signature.intro){
                if(age < signature.intro) drawCutIn(fxCtx, signature, age / signature.intro);
                else signature = null;
            }
            else if(age < signature.flight + AFTERGLOW)
                drawFinisher(fxCtx, signature, age);
            else
                signature = null;
        }
        fxCtx.setTransform(scale, 0, 0, scale, 0, 0);
        fx.drawText(fxCtx);

    }


    // the painting of the wing (or the atrium), plain dark until it arrives
    function drawBackdrop(){

        const name = view.kind === "rest" ? "bonfire" : view.kind === "shop" ? "shop" : BACKDROP_ART[view.act] ?? "stacks";
        const painting = loadedArt(`art/backdrops/${name}.webp`, redraw);

        ctx.setTransform(1, 0, 0, 1, 0, 0);

        if(painting)
            ctx.drawImage(painting, 0, 0, canvas.width, canvas.height);
        else{

            ctx.fillStyle = "#07050b";
            ctx.fillRect(0, 0, canvas.width, canvas.height);

        }

    }


    // the portrait with its bottom melting away, or null until it arrives
    function fadedPortrait(hero){

        const art = loadedArt(hero.image, redraw);

        if(!art)
            return null;

        if(!faded.has(art)){

            const off = document.createElement("canvas");

            off.width = art.width;
            off.height = art.height;

            const c = off.getContext("2d");
            const fade = c.createLinearGradient(0, off.height * 0.72, 0, off.height);

            c.drawImage(art, 0, 0);
            fade.addColorStop(0, "rgba(0, 0, 0, 1)");
            fade.addColorStop(1, "rgba(0, 0, 0, 0)");
            c.globalCompositeOperation = "destination-in";
            c.fillStyle = fade;
            c.fillRect(0, 0, off.width, off.height);

            // soften the sides and top too, so a picture cropped there
            // melts away instead of ending in a straight line
            const sides = c.createLinearGradient(0, 0, off.width, 0);
            const top = c.createLinearGradient(0, 0, 0, off.height * 0.05);

            sides.addColorStop(0, "rgba(0, 0, 0, 0)");
            sides.addColorStop(0.08, "rgba(0, 0, 0, 1)");
            sides.addColorStop(0.92, "rgba(0, 0, 0, 1)");
            sides.addColorStop(1, "rgba(0, 0, 0, 0)");
            top.addColorStop(0, "rgba(0, 0, 0, 0)");
            top.addColorStop(1, "rgba(0, 0, 0, 1)");
            c.fillStyle = sides;
            c.fillRect(0, 0, off.width, off.height);
            c.fillStyle = top;
            c.fillRect(0, 0, off.width, off.height);
            faded.set(art, off);

        }

        return faded.get(art);

    }


    // the heroine's portrait in her glow, standing on (x, bottom)
    function drawPortrait(hero, x, bottom, height, alpha){

        const art = hero && fadedPortrait(hero);

        if(!art)
            return;

        const width = height * ART_W / ART_H;
        const breathe = 1 + Math.sin(time * 1.8) * 0.006;
        const h = height * breathe;

        ctx.save();
        ctx.globalAlpha = alpha;

        const halo = ctx.createRadialGradient(x, bottom - height * 0.55, 10, x, bottom - height * 0.55, height * 0.6);

        halo.addColorStop(0, hero.glow + "88");
        halo.addColorStop(1, hero.glow + "00");
        ctx.fillStyle = halo;
        ctx.fillRect(x - height, bottom - height * 1.2, height * 2, height * 1.4);
        ctx.drawImage(art, x - width / 2, bottom - h, width, h);
        ctx.restore();

    }


    // One pose from the heroine's 2 x 2 sheet (0 ready, 1 attack, 2 cast,
    // 3 in a room), standing on (x, ground). The cells share one scale and
    // have their feet at 502/512. Until the sheet arrives, her portrait
    // stands in.
    function drawPose(hero, pose, x, ground, size){

        const path = pose === 3 ? roomArt(hero, view.kind) : hero.poses;
        const sheet = loadedArt(path, redraw);

        if(!sheet){

            if(cachedArt(hero.image))
                drawPortrait(hero, x, ground + 24, size, 1);

            return;

        }

        const single = path === hero.travelPose;
        const cell = single ? sheet.naturalWidth : sheet.naturalWidth / 2;
        const tile = single ? 0 : pose;
        const h = size * (1 + 0.006 * Math.sin(time * (pose === 3 ? 1.45 : 2.2)));

        ctx.drawImage(sheet, tile % 2 * cell, Math.floor(tile / 2) * cell, cell, cell, x - size / 2, ground - h * 502 / 512, size, h);

    }


    function drawBattle(){

        const hero = view.hero;
        const stance = stanceAt(time);
        const sheet = loadedArt(battleSheet(hero.id), redraw);
        if(stance.settled && action && time >= action.start)
            action = null;

        // The circle marks the home position. The shadow follows her feet.
        magicCircle(HERO_SPOT.x, GROUND - 6, 150, hero.colour);
        const foot = HERO_SPOT.x + stance.dx;
        const airborne = Math.min(1, Math.max(0, -stance.dy / 55));
        ctx.fillStyle = `rgba(13, 7, 18, ${.42 - airborne * .20})`;
        ctx.beginPath();
        ctx.ellipse(foot, GROUND + 3, (hero.melee ? 120 : 72) * (1 - airborne * .28), 10 - airborne * 3, 0, 0, Math.PI * 2);
        ctx.fill();

        // Keep the striker on the near side of large paws, tails and cloaks.
        for(const spot of spots()){
            const foe = spot.foe;
            const f = anim(foe.key);
            if(f.dead < .9) drawFoe(foe, spot, f);
        }
        if(action?.stroke)
            bladeTrail(ctx, action.stroke, time);
        if(sheet)
            drawBattleCel(ctx, sheet, hero, stance, foot, GROUND + stance.dy, HERO_SPOT.h, idleClock);
        else if(artFailed(battleSheet(hero.id)))
            drawPose(hero, 0, foot, GROUND + stance.dy, HERO_SPOT.h);

    }


    function drawFoe(foe, spot, a){

        if(a.motion?.last && time >= a.motion.start + a.motion.flight + foeTiming(foe.id).recovery)
            a.motion = null;

        const data = FOES[foe.id];
        const path = foeSheet(data);
        const sheet = loadedArt(path, redraw);
        const art = sheet || cachedArt(data.image) || (artFailed(path) && loadedArt(data.image, redraw));

        if(!art)
            return;

        const pose = foePose(spot, a.motion, time);
        const offset = pose.dx;
        const cell = sheet ? sheet.naturalWidth / FOE_COLS : art.naturalWidth;
        const sx = sheet ? pose.cel % FOE_COLS * cell : 0;
        const sy = sheet ? Math.floor(pose.cel / FOE_COLS) * cell : 0;
        const fade = a.dead ? Math.max(0, 1 - a.dead / 0.9) : 1;
        const grow = a.born && a.born < 1 ? a.born : 1;
        const size = BOX * spot.size * grow * (a.dead ? 1 - a.dead * 0.3 : 1);
        const frame = foeFrame(foe.id);
        const margin = sheet ? size * frame.margin : 0;
        const extent = size + 2 * margin;
        const left = -size * (.5 + (sheet ? frame.lead : 0));
        const top = -size * FOOT / BOX - margin;

        ctx.save();
        ctx.globalAlpha = fade;
        ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
        ctx.beginPath();
        ctx.ellipse(spot.x + offset, GROUND + 4, spot.w * .42 * (1 - pose.lift / 210), 14, 0, 0, Math.PI * 2);
        ctx.fill();

        const age = 1 - a.shake / .22;
        const recoil = Math.sin(Math.PI * age) * (1 - age) ** 2;
        ctx.translate(spot.x + offset, GROUND - pose.lift);
        ctx.transform(1, 0, -pose.lean - .14 * recoil, 1, 0, 0);
        ctx.drawImage(art, sx, sy, cell, cell, left, top, extent, extent);

        if(a.flash){

            ctx.globalCompositeOperation = "lighter";
            ctx.globalAlpha = Math.min(1, a.flash * 3) * 0.55 * fade;
            ctx.drawImage(art, sx, sy, cell, cell, left, top, extent, extent);

        }

        ctx.restore();

    }


    function magicCircle(x, y, r, colour){

        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, 0.28);

        const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);

        glow.addColorStop(0, colour + "66");
        glow.addColorStop(1, colour + "00");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = mix(colour, "#ffffff", 0.5) + "cc";
        ctx.lineWidth = 4;
        ctx.setLineDash([18, 12]);
        ctx.rotate(idleClock * 0.4);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.rotate(-idleClock * 0.9);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

    }


    /* ---- pages, dust, ash, letters ---- */

    function tickMotes(dt){

        const kind = AMBIENCE[view.act] ?? "dust";

        while(motes.length < 34)
            motes.push(newMote(kind, true));

        for(let i = 0; i < motes.length; i++){

            const m = motes[i];

            if(m.kind !== kind){

                motes[i] = newMote(kind, true);
                continue;

            }

            m.x += m.vx * dt;
            m.y += m.vy * dt;
            m.spin += m.turn * dt;

            if(m.y > DH + 30 || m.x < -40 || m.x > DW + 40 || m.y < -60)
                motes[i] = newMote(kind, false);

        }

    }


    function newMote(kind, anywhere){

        const m = {kind, x: Math.random() * DW, y: anywhere ? Math.random() * DH : -20, spin: Math.random() * 6, turn: (Math.random() - 0.5) * 3, front: Math.random() < 0.3, size: 0.6 + Math.random() * 0.8, life: Math.random() * 6};

        if(kind === "page"){

            // torn pages tumbling slowly down
            m.vx = 10 + Math.random() * 24;
            m.vy = 22 + Math.random() * 26;

        }
        else if(kind === "ash"){

            m.vx = (Math.random() - 0.5) * 20;
            m.vy = 10 + Math.random() * 18;

        }
        else{

            // dust and letters rise from the floor
            m.vx = (Math.random() - 0.5) * 14;
            m.vy = -8 - Math.random() * 14;
            m.y = anywhere ? m.y : DH + 10;
            m.turn *= 0.15;
            m.ch = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];

        }

        return m;

    }


    function drawMotes(front){

        for(const m of motes){

            if(m.front !== front)
                continue;

            const twinkle = 0.5 + Math.sin(idleClock * 1.6 + m.life * 3) * 0.5;

            ctx.save();
            ctx.translate(m.x, m.y);
            ctx.rotate(m.spin);
            ctx.scale(m.size, m.size);

            if(m.kind === "page"){

                ctx.fillStyle = "rgba(225, 212, 186, 0.75)";
                ctx.fillRect(-8, -10, 16, 20);
                ctx.fillStyle = "rgba(60, 40, 30, 0.45)";

                for(let y = -6; y < 8; y += 4)
                    ctx.fillRect(-5, y, 10, 1);

            }
            else if(m.kind === "dust"){

                ctx.fillStyle = `rgba(255, 206, 130, ${0.25 + twinkle * 0.5})`;
                ctx.beginPath();
                ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
                ctx.fill();

            }
            else if(m.kind === "ash"){

                ctx.fillStyle = `rgba(170, 220, 205, ${0.2 + twinkle * 0.35})`;
                ctx.fillRect(-2.5, -1.5, 5, 3);

            }
            else{

                ctx.fillStyle = `rgba(255, 150, 170, ${0.15 + twinkle * 0.6})`;
                ctx.font = "600 22px " + FONT;
                ctx.textAlign = "center";
                ctx.fillText(m.ch, 0, 0);

            }

            ctx.restore();

        }

    }


    return {
        set, frame, spots, fx, hit, die, born, prepare, brace, beginSkill, foeWindup, foeRelease, playCard, cardImpact,
        get view(){ return view; },

        // design space -> % of the stage, for placing DOM over the canvas
        toStage: (x, y) => ({left: x / DW * 100, top: y / DH * 100})
    };

}
