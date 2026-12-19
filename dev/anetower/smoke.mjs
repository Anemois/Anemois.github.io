// AneTower without a browser: the rules, the map, and whole climbs played
// by a simple bot (no errors, and a rough feel for the difficulty).
//
//   node dev/anetower/smoke.mjs            (a few seconds)
//   node dev/anetower/smoke.mjs climbs     only the bot climbs, with a table
//   node dev/anetower/smoke.mjs hand       optional browser check (Playwright)
//   node dev/anetower/smoke.mjs motion     skeleton and action transitions

import assert from "node:assert/strict";
import {readFileSync, readdirSync} from "node:fs";
import {HEROINES, HERO} from "../../games/anetower/heroines.js";
import {fighterPose, STEP_HOME, STRIKE_HOLD, FOLLOW, UNIT} from "../../games/anetower/fighter-motion.js";
import {battleSheet} from "../../games/anetower/battle-cels.js";
import {CARDS, POWERS, cardDef, cardText, needsTarget} from "../../games/anetower/cards.js";
import {FOES, ACTS, actFoes} from "../../games/anetower/foes.js";
import {CHARMS} from "../../games/anetower/items.js";
import {EVENTS} from "../../games/anetower/events.js";
import * as B from "../../games/anetower/battle.js";
import * as R from "../../games/anetower/run.js";

const only = process.argv[2];

// bot climbs per heroine: fewer than ~40 is too noisy to compare them
const CLIMBS = 40;


// a battle with a chosen hand: cards are ids, foes are ids
function fight(hero, {hand = [], foes = ["puff"], seed = 7, charms = []} = {}){

    const deck = HERO[hero].deck.map((id, i) => ({uid: i + 1, id, up: false}));
    const b = B.createBattle({hero, hp: 50, maxHp: 50, deck, charms, foes, seed});

    b.hand = hand.map((id, i) => ({uid: 100 + i, id, up: false}));
    b.hero.energy = 9;

    for(const foe of b.foes){

        foe.hp = foe.maxHp = 200;

    }

    return b;

}


function rules(){

    // tables point at things that exist
    for(const h of HEROINES){

        for(const id of h.deck)
            assert.ok(CARDS[id], `${h.id} deck: ${id}`);

    }

    for(const [id, card] of Object.entries(CARDS)){

        for(const up of [false, true]){

            const text = cardText(cardDef({id, up}));

            assert.ok(!/undefined|NaN/.test(text), `${id} text: ${text}`);
            assert.ok(text.length || card.unplayable, `${id} has words`);

        }

        for(const op of card.do)
            if(op.power)
                assert.ok(POWERS[op.power], `${id} power ${op.power}`);

    }

    for(const act of ACTS)
        for(const group of [...act.weak, ...act.strong, ...act.elite, act.boss])
            for(const id of group)
                assert.ok(FOES[id], `encounter foe ${id}`);

    for(const [id, foe] of Object.entries(FOES)){

        const ai = foe.ai;
        const moves = [ai.first, ai.half, ...(ai.cycle ?? []), ...(ai.pick ?? []).map(([m]) => m)].filter(Boolean);

        assert.ok(ai.cycle || ai.pick, `${id} has a plan`);

        for(const m of moves)
            assert.ok(foe.moves[m], `${id} move ${m}`);

        for(const move of Object.values(foe.moves))
            for(const s of move.summon ?? [])
                assert.ok(FOES[s], `${id} summons ${s}`);

    }

    // Toxic Bloom: 3x poison, poison halved
    {

        const b = fight("veria", {hand: ["kiss", "kiss"]});
        const foe = b.foes[0];

        assert.equal(B.skillState(b).ready, false);
        B.play(b, 100, foe.key);
        B.play(b, 101, foe.key);
        assert.equal(foe.st.poison, 10);
        assert.equal(B.skillState(b).ready, true);
        assert.equal(B.useSkill(b, foe.key), true);
        assert.equal(foe.hp, 200 - 30);
        assert.equal(foe.st.poison, 5);
        assert.equal(B.useSkill(b, foe.key), false, "once a turn");

    }

    // Iaido: 3 attacks, then 4 per combo to everyone; each Flash adds 2 per combo
    {

        const b = fight("akane", {hand: ["swift", "swift", "swift"], foes: ["puff", "puff"]});
        const [a, c] = b.foes;

        for(const uid of [100, 101, 102])
            B.play(b, uid, a.key);

        assert.equal(b.hero.combo, 3);
        assert.equal(B.useSkill(b), true);
        assert.equal(a.hp, 200 - 9 - 12);
        assert.equal(c.hp, 200 - 12);
        assert.equal(b.hero.combo, 0);
        assert.equal(B.skillState(b).note, "Now 6 damage per Combo");

        // as if a later turn with three more attacks
        b.hero.combo = 3;
        b.hero.skillLeft = 1;
        assert.equal(B.useSkill(b), true);
        assert.equal(c.hp, 200 - 12 - 18);

    }

    // Glacier Crash: 2x block as damage, block halved
    {

        const b = fight("shiro", {hand: ["wall"]});
        const foe = b.foes[0];

        B.play(b, 100);
        assert.equal(b.hero.block, 12);
        assert.equal(B.useSkill(b, foe.key), true);
        assert.equal(foe.hp, 200 - 24);
        assert.equal(b.hero.block, 6);

    }

    // Glacier Crash waits for 12 Block; Fan Guard warms Homura up
    {

        const b = fight("shiro", {hand: ["frost", "frost"]});

        B.play(b, 100);
        B.play(b, 101);
        assert.equal(b.hero.block, 10);
        assert.equal(B.skillState(b).ready, false);

        const c = fight("homura", {hand: ["fan"]});

        B.play(c, 100);
        assert.equal(c.hero.heat, 1);

    }

    // Supernova: 5x heat to everyone; Spark adds heat; overheating burns
    {

        const b = fight("homura", {hand: ["fireball", "fireball", "spark"], foes: ["puff", "sprite"]});
        const [a, c] = b.foes;

        B.play(b, 100, a.key);
        B.play(b, 101, a.key);
        B.play(b, 102, a.key);
        assert.equal(b.hero.heat, 7);
        assert.equal(B.useSkill(b), true);
        assert.equal(c.hp, 200 - 35);
        assert.equal(b.hero.heat, 0);

        b.hero.heat = 12;
        const hp = b.hero.hp;
        B.endPlayerTurn(b);
        assert.equal(b.hero.hp, hp - 3);

    }

    // poison ticks on the foe's turn, through block
    {

        const b = fight("veria", {hand: ["kiss"]});
        const foe = b.foes[0];

        B.play(b, 100, foe.key);
        foe.block = 50;
        B.endTurn(b);
        assert.equal(foe.hp, 195);
        assert.equal(foe.st.poison, 4);

    }

    // a boss below half HP switches to its half move at once
    {

        const b = fight("veria", {foes: ["kitsune"]});
        const boss = b.foes[0];

        boss.hp = 101;
        b.hand = [{uid: 100, id: "thorn", up: true}];
        B.play(b, 100, boss.key);
        assert.equal(boss.intent, "awaken");
        B.endTurn(b);
        assert.equal(B.alive(b).length, 3, "the kitsune called two wisps");

    }

    // the same seed and the same plays give the same battle
    {

        const once = () => {

            const b = B.createBattle({hero: "akane", hp: 70, maxHp: 70, deck: HERO.akane.deck.map((id, i) => ({uid: i + 1, id, up: false})), foes: ["puff", "sprite"], seed: 99});

            for(let t = 0; t < 4; t++){

                for(const card of [...b.hand])
                    B.play(b, card.uid, B.alive(b)[0]?.key);

                B.endTurn(b);

            }

            return JSON.stringify([b.hero, b.foes, b.hand]);

        };

        assert.equal(once(), once());

    }

    // the map: paths never cross, every room leads up, kinds follow the rules
    for(let seed = 1; seed < 40; seed++){

        const run = R.newRun("veria", seed);
        const rows = run.map.rows;

        assert.ok(rows[0].length >= 2, "a choice at the start");

        for(let r = 0; r < R.ROWS - 1; r++){

            for(const n of rows[r]){

                assert.ok(n.next.length, `room ${r}:${n.col} leads on`);

                for(const col of n.next){

                    assert.ok(R.nodeAt(run, r + 1, col), "next room exists");

                    const other = rows[r].find(o => o.col === col);

                    assert.ok(col === n.col || !other?.next.includes(n.col), "paths cross");

                }

            }

        }

        rows[0].forEach(n => assert.equal(n.kind, "fight"));
        rows[R.TREASURE_ROW].forEach(n => assert.equal(n.kind, "treasure"));
        rows[R.ROWS - 1].forEach(n => assert.equal(n.kind, "rest"));
        rows.slice(0, 3).flat().forEach(n => assert.notEqual(n.kind, "elite"));

    }

    assert.ok(Object.keys(EVENTS).length >= 6);
    assert.ok(Object.values(CHARMS).filter(c => c.tier === "boss").length >= 3);
    pictures();

    console.log("rules ok");

}


// every picture is there, at the size the scene draws it: heroines 4:5
// with a square face and a square sheet of poses, foes square (feet at
// 306/320 of the height), backdrops 1600 x 900; and every foe is in some
// wing, so its map fetches the picture early
function pictures(){

    for(const h of HEROINES){

        const [w, hgt] = cutout(h.image);
        const [fw, fh] = cutout(h.face);
        const [pw, ph] = cutout(h.poses);

        assert.equal(w * 5, hgt * 4, `${h.id} portrait is 4:5`);
        assert.equal(fw, fh, `${h.id} face is square`);
        assert.equal(pw, ph, `${h.id} poses are square`);

    }

    const shown = new Set(ACTS.flatMap((act, i) => actFoes(i)));

    for(const [id, foe] of Object.entries(FOES)){

        const [w, hgt] = cutout(foe.image);

        assert.equal(w, hgt, `${id} picture is square`);
        assert.ok(shown.has(id), `${id} is in a wing`);
        assert.match(foe.colour, /^#[0-9a-f]{6}$/i, `${id} has an ink colour`);

    }

    const folder = new URL("../../games/anetower/art/backdrops/", import.meta.url);
    const files = readdirSync(folder);

    for(const name of ["atrium", "stacks", "archive", "vault"])
        assert.ok(files.includes(`${name}.webp`), `backdrop ${name}`);

    for(const file of files){

        const {w, h} = webp(`art/backdrops/${file}`);

        assert.deepEqual([w, h], [1600, 900], `${file} is 1600 x 900`);

    }

}


// a picture of a figure: a WebP that is see-through around it; its size
function cutout(path){

    const {w, h, alpha} = webp(path);

    assert.ok(alpha, `${path} has a transparent background`);

    return [w, h];

}


// a WebP's size and whether it has alpha, read from its first chunk
function webp(path){

    const bytes = readFileSync(new URL("../../games/anetower/" + path, import.meta.url));
    const chunk = bytes.toString("latin1", 12, 16);

    // extended: flags (0x10 is alpha), then width-1 and height-1 in 3 bytes each
    if(chunk === "VP8X")
        return {w: bytes.readUIntLE(24, 3) + 1, h: bytes.readUIntLE(27, 3) + 1, alpha: Boolean(bytes[20] & 0x10)};

    // lossy: 14-bit width and height after the frame start code
    if(chunk === "VP8 ")
        return {w: bytes.readUInt16LE(26) & 0x3fff, h: bytes.readUInt16LE(28) & 0x3fff, alpha: false};

    // lossless: 14 bits of width-1, 14 of height-1, then the alpha bit
    assert.equal(chunk, "VP8L", `${path} is a WebP`);

    const bits = bytes.readUInt32LE(21);

    return {w: (bits & 0x3fff) + 1, h: ((bits >>> 14) & 0x3fff) + 1, alpha: Boolean((bits >>> 28) & 1)};

}


/* ---------------- A bot that climbs ---------------- */

function lowest(b){

    return B.alive(b).sort((x, y) => x.hp - y.hp)[0];

}


function playBattle(b){

    for(let turns = 0; turns < 80 && (b.phase === "player"); turns++){

        for(let tries = 0; tries < 20 && b.phase === "player"; tries++){

            const skill = B.skillState(b);

            if(skill.ready){

                const target = skill.target ? B.alive(b).find(skill.valid) : null;

                if(B.useSkill(b, target?.key))
                    continue;

            }

            // powers and free cards first; then block while hits are coming, else attack
            const incoming = B.alive(b).reduce((sum, f) => {

                const intent = B.intentOf(b, f);

                return sum + (intent?.dmg ?? 0) * (intent?.times ?? 0);

            }, 0);
            const guards = def => def.do.some(op => op.block !== undefined || op.blockCombo !== undefined || op.doubleBlock !== undefined);
            const score = c => {

                const def = cardDef(c);

                return (def.type === "power" ? 30 : 0) + (def.cost === 0 ? 20 : 0)
                    + (guards(def) === (incoming > b.hero.block) ? 10 : 0) + def.cost;

            };
            const card = [...b.hand]
                .filter(c => !B.blocked(b, c))
                .sort((x, y) => score(y) - score(x))[0];

            if(!card)
                break;

            const def = cardDef(card);

            B.play(b, card.uid, needsTarget(def) ? lowest(b)?.key : null);

        }

        if(b.phase === "player")
            B.endTurn(b);

        B.takeEvents(b);

    }

    return b.phase;

}


function climb(hero, seed){

    const run = R.newRun(hero, seed);
    const pick = list => list[seed++ % list.length];

    for(let steps = 0; steps < 400; steps++){

        if(run.screen === "over" || run.screen === "won")
            break;

        if(run.screen === "map"){

            const next = pick(R.choices(run));

            R.go(run, next.row, next.col);

        }
        else if(run.screen === "battle"){

            const b = B.createBattle(R.battleSetup(run));

            if(playBattle(b) === "won")
                R.winBattle(run, b);
            else
                R.loseBattle(run);

        }
        else if(run.screen === "reward"){

            R.takeGold(run);
            R.takeCard(run, 0);
            R.takeSweet(run);
            R.takeCharm(run, run.room.reward.charm ?? run.room.reward.charms?.[0]);
            R.leave(run);

        }
        else if(run.screen === "shop"){

            R.buy(run, "cards", 0);
            R.buy(run, "charms", 0);
            R.leave(run);

        }
        else if(run.screen === "rest"){

            if(run.hp < run.maxHp * 0.6 && R.canRest(run))
                R.rest(run);
            else
                R.startPick(run, "upgrade");

            if(run.screen === "pick"){

                const card = R.pickable(run)[0];

                card ? R.pickCard(run, card.uid) : R.cancelPick(run);

            }

            R.leave(run);

        }
        else if(run.screen === "treasure"){

            R.openTreasure(run);
            R.leave(run);

        }
        else if(run.screen === "event"){

            const options = EVENTS[run.room.event].options;

            if(!run.room.done && !R.choose(run, 0))
                R.choose(run, options.length - 1);

            if(run.screen === "event" && run.room.reward?.cards)
                R.takeCard(run, 0);

            if(run.screen === "event" && run.room.event === "gacha")
                run.room.done = true;

            if(run.screen === "event")
                R.leave(run);

        }
        else if(run.screen === "pick"){

            const card = R.pickable(run)[0];

            card ? R.pickCard(run, card.uid) : R.cancelPick(run);

        }

        // the save must stay plain JSON
        JSON.parse(JSON.stringify(run));

    }

    return run;

}


function climbs(){

    const rows = [];

    for(const h of HEROINES){

        const floors = [];
        let wins = 0;

        for(let seed = 1; seed <= CLIMBS; seed++){

            const run = climb(h.id, seed * 7919);

            assert.ok(run.screen === "over" || run.screen === "won", `${h.id} climb ${seed} finished (${run.screen})`);
            floors.push(run.floor);
            wins += run.screen === "won";

        }

        rows.push(`${h.name.padEnd(8)} average floor ${(floors.reduce((a, b) => a + b) / floors.length).toFixed(1).padStart(5)}  wins ${wins}/${CLIMBS}  ended on ${floors.sort((a, b) => a - b).join(" ")}`);

    }

    console.log("bot climbs ok\n  " + rows.join("\n  "));

}


function motion(){

    for(const {id, melee} of HEROINES){

        assert.deepEqual(cutout(battleSheet(id)), [UNIT, UNIT]);
        const idle = fighterPose(null, 0, id);
        for(let frame = 1; frame <= 540; frame++){

            const {body} = fighterPose(null, frame / 60, id);
            assert.deepEqual(body.front.ankle, idle.body.front.ankle);
            assert.deepEqual(body.back.ankle, idle.body.back.ankle);

        }

        const duration = melee ? .215 : .30;
        const prep = {kind: "prepare", start: 0, duration, melee, from: idle};
        const from = fighterPose(prep, duration, id);
        const flight = melee ? .34 : .215;
        const first = {kind: "attack", start: duration, flight, melee, reach: melee ? 525 : 0, last: false, from};
        assert.deepEqual(fighterPose(first, duration, id).body, from.body);

        const start = duration + flight + .14;
        const next = {...first, start, last: true, flight: .155, from: fighterPose(first, start, id)};
        assert.equal(next.from.dx, first.reach);
        assert.ok(Math.abs(next.from.dy) < 1e-6, `${id} stays grounded between hits`);
        if(id === "akane"){

            // Dash sheathed, cut upward through impact, then reverse the edge.
            const dash = fighterPose(first, duration + flight * .35, id);
            const low = fighterPose(first, duration + flight * .78, id);
            const high = next.from;
            const reverse = fighterPose(next, start + next.flight + STRIKE_HOLD, id);
            assert.equal(dash.body.sword.length, 16);
            assert.equal(low.dx, first.reach);
            assert.ok(low.body.tip[1] - high.body.tip[1] > 240);
            assert.ok(reverse.body.tip[1] - high.body.tip[1] > 240);

        }
        const end = start + next.flight + (melee ? STRIKE_HOLD + STEP_HOME : FOLLOW) + 1e-6;
        assert.deepEqual(fighterPose(next, end, id), fighterPose(null, end, id));

    }
    console.log("motion ok");

}


if(!only || only === "motion")
    motion();


// Hovering the bottom of a card must still hit that card after its face lifts.
async function hand(){

    const {launch, serve} = await import("../anecrawler/browser.mjs");
    const browser = await launch();
    let server;

    try {

        server = await serve();
        const page = await browser.newPage({viewport: {width: 960, height: 720}});
        const site = process.env.SITE ?? "http://localhost:8765";
        await page.goto(site + "/games/anetower/anetower.html");
        await page.addStyleTag({url: "./anetower.css"});

        const {x, y, top} = await page.evaluate(async battle => {

            const {createHand} = await import(new URL("hand.js", document.baseURI));
            const stage = document.querySelector(".at-stage");
            const root = document.createElement("div");
            root.className = "at-hand";
            stage.querySelector(".at-screen").append(root);
            createHand(root, null, battle, () => {}).render(false);
            await Promise.all(root.getAnimations({subtree: true}).map(a => a.finished));

            const rect = stage.getBoundingClientRect();
            const face = root.children[2].querySelector(".at-card");
            return {x: rect.left + rect.width / 2, y: rect.bottom - 3, top: face.getBoundingClientRect().top};

        }, fight("shiro", {hand: Array(5).fill("shard")}));

        await page.mouse.move(x, y);
        await page.waitForTimeout(300);
        await page.mouse.move(x + 1, y);
        const card = page.locator(".at-hand button").nth(2);
        const hit = await card.evaluate((el, p) => el.contains(document.elementFromPoint(p.x, p.y)), {x: x + 1, y});
        assert.ok(hit, "lifted card lost its lower edge");
        assert.ok((await card.locator(".at-card").boundingBox()).y < top - 20, "card should stay raised");
        console.log("card hover ok");

    }
    finally {

        await browser.close();
        server?.kill();

    }

}


if(only === "hand")
    await hand();

if(!only || only === "rules")
    rules();

if(!only || only === "climbs")
    climbs();
