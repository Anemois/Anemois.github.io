// node --test games/anetower/tests/*.mjs
import assert from "node:assert/strict";
import {test} from "node:test";
import * as B from "../battle.js";
import * as R from "../run.js";
import {createPlayback} from "../combat-cues.js";


function fight(hero = "shiro", foe = "archivist"){

    const run = R.newRun(hero, 7919, 3);

    run.room = {foes: [foe], seed: 8};

    return B.createBattle(R.battleSetup(run));

}


test("countering Silence preserves enough Block for Overdue and the next seal", () => {

    for(const counter of [false, true]){

        const b = fight();
        const boss = b.foes[0];
        const play = slot => assert.ok(B.play(b, b.hand[slot - 1].uid, boss.key));

        // Seal one Page on Index and spend Crash on the other during Chapter's End.
        for(const slot of [1, 1, 2])
            play(slot);
        B.endTurn(b);
        play(2);
        assert.ok(B.useSkill(b, b.foes[1].key));
        B.endTurn(b);
        assert.equal(b.hero.hp, 62);
        assert.deepEqual(B.intentOf(b, boss).debuffs, [{id: "weak", turns: 2}, {id: "frail", turns: 2}]);

        play(1);
        const before = structuredClone(b);

        assert.ok(B.skillOutlook(b).stoppedFrail);
        assert.deepEqual(b, before);
        if(counter)
            assert.ok(B.useSkill(b, boss.key));

        B.endTurn(b);
        assert.equal(boss.block, 15);
        assert.equal(B.intentOf(b, boss).dmg, 22);
        assert.equal(b.hero.st.weak, 2);
        assert.equal(b.hero.st.frail, counter ? undefined : 2);
        for(const slot of [2, 4, 1])
            play(slot);
        assert.equal(B.turnOutlook(b).hp, counter ? 52 : 47);
        B.endTurn(b);
        assert.equal(b.hero.hp, counter ? 52 : 47);
        assert.equal(b.hero.st.weak, 1);
        play(4);
        assert.equal(B.intentOf(b, boss).index.sealed, counter);
        B.endTurn(b);
        assert.ok(!b.hero.st.weak && !b.hero.st.frail);
        assert.equal(B.alive(b).length, counter ? 2 : 3);

    }

});


test("the target matters and a card or bottle cannot break Silence", () => {

    const b = fight();

    B.endTurn(b);
    B.endTurn(b);
    const [boss, page] = b.foes;
    const crash = foe => next => B.useSkill(next, foe.key);

    assert.ok(B.play(b, b.hand[1].uid, boss.key));
    assert.ok(B.useSweet(b, "soda", boss.key));
    assert.ok(B.play(b, b.hand[0].uid));
    assert.equal(boss.intent, "silence");
    assert.ok(B.turnOutlook(b, crash(boss)).stoppedFrail);
    assert.ok(!B.turnOutlook(b, crash(page)).stoppedFrail);
    assert.ok(crash(page)(b));
    B.endTurn(b);
    assert.equal(b.hero.st.frail, 2);

});


test("each heroine can prevent new Frail for one cast without curing old stacks", () => {

    for(const hero of ["shiro", "akane", "homura", "veria"]){

        const b = fight(hero);
        const boss = b.foes[0];

        b.hero.hp = b.hero.maxHp = 300;
        B.endTurn(b);
        B.endTurn(b);
        b.hero.st.frail = 2;
        if(hero === "shiro") b.hero.block = 12;
        if(hero === "akane") b.hero.combo = 3;
        if(hero === "homura") b.hero.heat = 6;
        if(hero === "veria") boss.st.poison = 5;

        assert.ok(B.useSkill(b, boss.key));
        assert.deepEqual(B.intentOf(b, boss).debuffs, [{id: "weak", turns: 2}]);
        B.endTurn(b);
        assert.equal(b.hero.st.frail, 1);
        assert.equal(boss.intent, "overdue");

        for(let turn = 0; turn < 3; turn++)
            B.endTurn(b);
        assert.equal(boss.intent, "silence");
        B.endTurn(b);
        assert.equal(b.hero.st.frail, 2);

    }

});


test("a phase change from Crash or the next Poison tick takes precedence", () => {

    for(const hp of [153, 154]){

        const b = fight();
        const boss = b.foes[0];

        B.endTurn(b);
        B.endTurn(b);
        b.hero.block = 12;
        boss.hp = hp;
        boss.st.poison = 1;
        const crash = next => B.useSkill(next, boss.key);

        assert.ok(!B.turnOutlook(b, crash).stoppedFrail);
        assert.ok(crash(b));
        assert.equal(B.intentOf(b, boss).name, "Revised Edition");
        B.endTurn(b);
        assert.equal(boss.history.at(-1), "revise");
        assert.ok(!b.hero.st.weak && !b.hero.st.frail);

    }

});


test("Eclipse shows the actual status durations and number of discarded Dizzy cards", () => {

    const b = fight("shiro", "empress");
    const info = B.intentOf(b, b.foes[0]);

    assert.deepEqual(info.debuffs, [{id: "weak", turns: 2}, {id: "vuln", turns: 2}]);
    assert.deepEqual(info.gift, {id: "dizzy", count: 3});
    B.endTurn(b);
    for(const {id, turns} of info.debuffs)
        assert.equal(b.hero.st[id], turns);
    assert.equal(b.discard.filter(card => card.id === info.gift.id).length, info.gift.count);

});


test("Silence lands after the windup without an attack projectile", () => {

    const b = fight();
    const events = [];
    const playback = createPlayback(e => events.push(e));

    B.endTurn(b);
    B.endTurn(b);
    B.takeEvents(b);
    const [key] = B.endPlayerTurn(b);

    B.foeTurn(b, key);
    playback.enqueue(B.takeEvents(b));
    playback.advance(.36);
    const act = events.at(-1);

    assert.equal(act.silence, "silence");
    assert.ok(act.windup > .3);
    playback.advance(act.windup - .02);
    assert.ok(!events.some(e => e.type === "status"));
    playback.advance(.02);
    assert.deepEqual(events.filter(e => e.type === "status").map(e => e.status), ["weak", "frail"]);
    assert.ok(!events.some(e => e.type === "release"));

});
