// node --test games/anetower/tests/*.mjs
import assert from "node:assert/strict";
import {test} from "node:test";
import * as B from "../battle.js";
import * as R from "../run.js";
import {createPlayback} from "../combat-cues.js";


function colossus(level = 2, hero = "shiro"){

    const run = R.newRun(hero, 7919, level);

    run.room = {foes: ["automaton"], seed: 4};
    if(hero === "akane")
        Object.assign(run.deck[0], {id: "twin", up: true});

    return B.createBattle(R.battleSetup(run));

}


const intent = b => B.intentOf(b, b.foes[0]);


function play(b, id){

    const card = b.hand.find(c => c.id === id);

    assert.ok(B.play(b, card.uid, b.foes[0].key));

}


test("Build Pressure previews full and vented damage after Weak ticks without consuming the next deal", () => {

    for(const early of [true, false]){

        const b = colossus();

        if(early)
            B.useSweet(b, "matcha");
        B.endTurn(b);
        if(!early)
            B.useSweet(b, "matcha");

        const before = structuredClone(b);
        const {next} = intent(b);

        assert.deepEqual(b, before);
        assert.equal(next.name, "Steam Hammer");
        assert.equal(next.dmg, early ? 28 : 21);
        assert.deepEqual(next.vent, {block: 14, dmg: early ? 20 : 15});
        B.endTurn(b);
        assert.equal(intent(b).dmg, next.dmg);
        assert.deepEqual(intent(b).vent, next.vent);
        B.useSweet(b, "soda", b.foes[0].key);
        const hp = b.hero.hp;

        B.endTurn(b);
        assert.equal(hp - b.hero.hp, next.vent.dmg);

    }

});


test("Crash can save Shiro at 1 HP without delaying the next Rivet Rain or its Reprise", () => {

    for(const level of [1, 2, 3]){

        const b = colossus(level);
        const foe = b.foes[0];

        b.hero.hp = 30;
        play(b, "shard");
        B.endTurn(b);
        B.endTurn(b);
        play(b, "wall");
        play(b, "shard");
        assert.equal(intent(b).vent.block, 8);
        assert.equal(B.turnOutlook(b).hp, 0);
        assert.equal(B.skillOutlook(b).hp, 1);
        assert.equal(foe.intent, "hammer");
        assert.ok(B.useSkill(b, foe.key));
        assert.ok(intent(b).vented);
        B.endTurn(b);
        assert.equal(b.hero.hp, 1);
        assert.equal(intent(b).name, "Rivet Rain");
        assert.equal(intent(b).extra, level === 1 ? undefined : 5);

    }

});


test("Twin Slash+ breaks exactly 14 Block and vents once on the second contact", () => {

    const b = colossus(3, "akane");

    B.endTurn(b);
    B.endTurn(b);
    B.takeEvents(b);
    play(b, "twin");
    const hits = B.takeEvents(b).filter(e => e.type === "hit");

    assert.deepEqual(hits.map(e => [e.blocked, e.amount, e.stopped]), [[7, 0, undefined], [7, 0, "pressure"]]);
    play(b, "slash");
    assert.ok(!B.takeEvents(b).some(e => e.stopped));
    assert.equal(intent(b).dmg, 20);
    B.endTurn(b);
    B.endTurn(b);
    assert.equal(intent(b).next.dmg, 28);

});


test("neither Poison nor expiring Block vents pressure, and lethal Poison hides the follow-up", () => {

    const b = colossus();
    const foe = b.foes[0];

    B.endTurn(b);
    B.useSweet(b, "macaron", foe.key);
    foe.hp = 13;
    assert.equal(intent(b).next, undefined);
    foe.hp++;
    assert.equal(intent(b).next.dmg, 28);
    B.endTurn(b);
    play(b, "shard");
    const hp = b.hero.hp;

    B.endTurn(b);
    assert.equal(foe.hp, 1);
    assert.equal(hp - b.hero.hp, 28 - 2);

});


test("pressure builds through a heavy windup before Block lands, with no projectile", () => {

    const b = colossus();
    const events = [];
    const playback = createPlayback(e => events.push(e));

    B.endTurn(b);
    B.takeEvents(b);
    B.endTurn(b);
    playback.enqueue(B.takeEvents(b));
    playback.advance(.36);
    const act = events.at(-1);

    assert.ok(act.pressure && act.windup > .3);
    playback.advance(act.windup - .02);
    assert.equal(events.at(-1), act);
    playback.advance(.02);
    assert.equal(events.at(-1).type, "block");
    assert.ok(!events.some(e => e.type === "release" || e.type === "turn"));

});


test("holding is optional, and cycling back to none leaves the battle untouched", () => {

    const b = colossus(2, "akane");

    assert.equal(B.cycleHold(b), false);
    B.endTurn(b);
    const before = structuredClone(b);

    assert.deepEqual(B.holdOptions(b).map(c => c.uid), [5, 4]);
    for(const uid of [5, 4, null]){

        assert.ok(B.cycleHold(b));
        assert.equal(b.held, uid);

    }
    assert.deepEqual(b, before);
    B.cycleHold(b);
    assert.ok(B.play(b, 5));
    assert.equal(b.held, null);
    assert.ok(B.play(before, 5));
    B.endTurn(b);
    B.endTurn(before);
    assert.deepEqual(b, before);

});


test("hold preserves a seeded reshuffle whether the chosen Slash was due to be drawn or not", () => {

    for(const uid of [5, 4]){

        const b = colossus(3, "akane");

        B.endTurn(b);
        const normal = structuredClone(b);
        const card = b.hand.find(c => c.uid === uid);

        B.cycleHold(b);
        if(uid === 4)
            B.cycleHold(b);
        assert.equal(intent(b).next.vent.block, 14);
        assert.equal(b.held, uid);
        B.endTurn(normal);
        B.endTurn(b);
        assert.equal(b.seed, normal.seed);
        assert.equal(b.hand[0], card);
        assert.equal(b.hand.length, 6);
        assert.ok(normal.hand.every(c => b.hand.some(d => d.uid === c.uid)));
        assert.equal(new Set([...b.hand, ...b.draw].map(c => c.uid)).size, 10);
        assert.equal(b.draw.length, 4);
        assert.equal(B.cycleHold(b), false);
        B.endTurn(b);
        assert.equal(b.held, null);
        assert.equal(b.hand.length, 5);

    }

});


test("an unplayed upgraded Attack survives the discard at zero Energy and can break the shield", () => {

    const b = colossus(1, "akane");

    B.endTurn(b);
    const [card] = B.holdOptions(b);

    card.up = true;
    b.draw.push(...b.discard);
    b.discard = [];
    for(let i = 0; i < 3; i++)
        play(b, "parry");

    assert.equal(b.hero.energy, 0);
    assert.ok(B.cycleHold(b));
    B.endTurn(b);
    assert.equal(b.hand[0], card);
    assert.ok(!b.discard.includes(card));
    assert.ok(B.play(b, card.uid));
    assert.equal(b.hero.energy, 2);
    assert.equal(intent(b).vent.block, 5);
    play(b, "slash");
    assert.ok(intent(b).vented);

});
