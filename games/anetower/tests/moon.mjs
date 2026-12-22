// node --test games/anetower/tests/*.mjs
import assert from "node:assert/strict";
import {test} from "node:test";
import * as B from "../battle.js";
import * as R from "../run.js";
import {createPlayback} from "../combat-cues.js";


function gather(level = 3){

    const run = R.newRun("shiro", 7919, level);

    run.room = {foes: ["empress"], seed: 8};
    const b = B.createBattle(R.battleSetup(run));

    B.endTurn(b);
    B.endTurn(b);
    assert.equal(b.foes[0].intent, "gather");

    return b;

}


function preview(b){

    const before = structuredClone(b);
    const info = B.intentOf(b, b.foes[0]);

    assert.deepEqual(b, before);

    return info;

}


test("Eclipse warns of three amplified hits and counts D3 Reprise separately", () => {

    const run = R.newRun("veria", 7919, 3);

    run.room = {foes: ["empress"], seed: 8};
    const b = B.createBattle(R.battleSetup(run));
    const {next} = preview(b);

    assert.equal(next.dmg, 15);
    assert.equal(next.times, 3);
    assert.equal(next.extra, 5);
    assert.ok(B.useSweet(b, "matcha"));
    assert.equal(preview(b).next.dmg, 11);
    B.endTurn(b);
    assert.equal(B.turnOutlook(b).hp, 70 - 11 * 3 - 5);

});


test("the last Energy can save Shiro at 1 HP without changing the boss's Block or Strength", () => {

    for(const spend of [false, true]){

        const b = gather();
        const boss = b.foes[0];

        assert.equal(b.hero.hp, 32);
        for(let i = 0; i < 2; i++)
            assert.ok(B.play(b, b.hand[1].uid, boss.key));
        assert.equal(b.hero.energy, 1);
        const {next} = preview(b);

        assert.equal(next.full, 39);
        assert.equal(next.dim, 31);
        assert.equal(next.dmg, 31);
        if(spend)
            assert.ok(B.play(b, b.hand[1].uid, boss.key));

        const plan = preview(b).next;

        assert.equal(plan.dimmed, !spend);
        B.endTurn(b);
        assert.equal(b.hero.energy, 3);
        assert.equal(boss.block, 10);
        assert.equal(boss.st.strength, 1);
        assert.equal(preview(b).dmg, plan.dmg);
        assert.equal(plan.dmg, spend ? 39 : 31);
        assert.equal(B.turnOutlook(b).hp, spend ? 0 : 1);
        B.endTurn(b);
        assert.equal(b.hero.hp, spend ? 0 : 1);
        assert.equal(b.phase, spend ? "lost" : "player");

    }

});


test("recovered Energy restores the dim and only remaining Weak affects the strike", () => {

    const b = gather();
    const boss = b.foes[0];

    b.hero.energy = 0;
    boss.st.weak = 1;
    assert.equal(preview(b).next.dmg, 39);
    boss.st.weak = 0;
    assert.ok(B.useSweet(b, "matcha"));
    assert.equal(preview(b).next.dmg, 29);
    assert.ok(B.useSweet(b, "boba"));
    assert.equal(preview(b).next.dmg, 23);
    B.endTurn(b);
    assert.equal(preview(b).dmg, 23);
    B.endTurn(b);
    assert.equal(b.hero.hp, 9);

});


test("Barrier and later moons keep the original cycle and alternating D3 Reprise", () => {

    for(const level of [1, 2, 3]){

        const b = gather(level);
        const boss = b.foes[0];

        b.hero.hp = b.hero.maxHp = 300;
        B.endTurn(b);
        B.endTurn(b);
        const barrier = preview(b);

        assert.equal(barrier.str, 2);
        assert.equal(barrier.next.dmg, 13);
        assert.equal(barrier.next.times, 3);
        assert.equal(barrier.next.extra, level === 3 ? 5 : undefined);
        B.endTurn(b);
        assert.equal(preview(b).extra, barrier.next.extra);
        B.endTurn(b);
        assert.equal(b.hero.hp, level === 3 ? 225 : 230);

        B.endTurn(b);
        B.endTurn(b);
        assert.equal(boss.intent, "gather");
        assert.equal(preview(b).next.dmg, 34);
        b.hero.energy = 0;
        assert.equal(preview(b).next.dmg, 42);
        B.endTurn(b);
        assert.equal(preview(b).dmg, 42);
        assert.equal(preview(b).extra, level === 3 ? 5 : undefined);

    }

});


test("Poison can replace either Gather or the following strike with Crescent Fury", () => {

    const b = gather();
    const boss = b.foes[0];

    boss.hp = 202;
    boss.st.poison = 2;
    assert.equal(preview(b).next, undefined);
    boss.st.poison++;
    const fury = preview(b);

    assert.equal(fury.str, 3);
    assert.equal(fury.heal, 20);
    assert.equal(fury.next.dimmed, undefined);
    assert.equal(fury.next.dmg, 41);
    B.endTurn(b);
    assert.equal(boss.hp, 219);
    assert.equal(preview(b).dmg, 41);

    const delayed = gather();

    delayed.foes[0].hp = 202;
    delayed.foes[0].st.poison = 2;
    B.endTurn(delayed);
    assert.equal(preview(delayed).name, "Crescent Fury");
    assert.equal(B.turnOutlook(delayed).hp, 32);

});


test("Gather signals the reserve before granting Strength and never fires a projectile", () => {

    const b = gather();
    const events = [];
    const playback = createPlayback(e => events.push(e));

    B.takeEvents(b);
    B.endTurn(b);
    playback.enqueue(B.takeEvents(b));
    playback.advance(.36);
    const act = events.at(-1);

    assert.ok(act.gather.dimmed);
    assert.ok(act.windup > .3);
    playback.advance(act.windup - .02);
    assert.ok(!events.some(e => e.type === "block" || e.type === "status"));
    playback.advance(.02);
    assert.equal(events.at(-1).status, "strength");
    assert.ok(!events.some(e => e.type === "release" || e.type === "turn"));

});
