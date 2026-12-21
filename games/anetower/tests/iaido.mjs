// node --test games/anetower/tests/*.mjs
import assert from "node:assert/strict";
import {test} from "node:test";
import * as B from "../battle.js";
import * as R from "../run.js";


function fight(foes = ["empress"]){

    const run = R.newRun("akane", 7919, 3);

    run.room = {foes, seed: 8};
    return B.createBattle(R.battleSetup(run));

}


function preview(b, id, up = false){

    const card = {id, up, uid: b.nextUid++};

    b.hand = [card];
    const before = structuredClone(b);
    const result = B.iaidoOutlook(b, card);

    assert.deepEqual(b, before);
    return result;

}


test("two 10 HP attacks on Gather lead to different Flashes and different moons", () => {

    for(const id of ["twin", "flurry"]){

        const b = fight();
        const boss = b.foes[0];

        B.endTurn(b);
        B.endTurn(b);
        boss.hp = 276;
        Object.assign(b.hero, {combo: 2, energy: 1, sharp: 6, powers: {focus: 1, cuts: 2}});
        b.hero.st.strength = 1;

        const plan = preview(b, id);
        const refund = id === "flurry" ? 1 : 0;

        assert.equal(plan.focus, refund);
        assert.equal(plan.energy, refund);
        assert.equal(plan.combo, 3 + refund);
        assert.equal(plan.damage, refund ? 40 : 30);
        assert.equal(plan.next.dmg, refund ? 31 : 39);

        assert.ok(B.play(b, b.hand[0].uid));
        assert.equal(boss.hp, 266);
        assert.equal(b.hero.energy, plan.energy);
        assert.ok(B.useSkill(b));
        assert.equal(boss.hp, 266 - plan.damage);
        B.endTurn(b);
        assert.equal(B.intentOf(b, boss).dmg, plan.next.dmg);

    }

});


test("a forecast needs both a playable card and a remaining Flash", () => {

    const b = fight();

    assert.equal(preview(b, "twin"), null);
    b.hero.combo = 2;
    b.hero.energy = 0;
    assert.equal(preview(b, "flurry"), null);
    assert.equal(preview(b, "swift").damage, 12);
    b.hero.skillLeft = 0;
    assert.equal(preview(b, "swift"), null);
    b.hero.combo = 0;
    assert.equal(preview(b, "edge", true).damage, 12);

});


test("Flash counts HP after Block and skips battles already decided by the card", () => {

    const b = fight();
    const boss = b.foes[0];

    b.hero.combo = 2;
    boss.block = 10;
    assert.equal(preview(b, "slash").damage, 8);
    boss.block = 0;
    boss.hp = 9;
    const finish = preview(b, "slash");

    assert.equal(finish.damage, 3);
    assert.ok(finish.won);
    boss.hp = 6;
    assert.equal(preview(b, "slash"), null);
    boss.hp = 80;
    boss.st.thorns = b.hero.hp;
    assert.equal(preview(b, "slash"), null);

});


test("never guess an aimed or random target, but count every hit of a group Flash", () => {

    const b = fight(["doll", "hound"]);

    b.hero.combo = 2;
    assert.equal(preview(b, "slash"), null);
    assert.equal(preview(b, "star"), null);
    assert.equal(preview(b, "crescent").damage, 24);

});


test("a reshuffle, Echo and spent Battle Focus leave the real draw and refund alone", () => {

    const b = fight();

    b.discard = b.draw.splice(0);
    Object.assign(b.hero, {combo: 2, echo: 1, focusDone: true, powers: {focus: 1}});
    const plan = preview(b, "feint");

    assert.equal(plan.focus, 0);
    assert.equal(plan.energy, 3);
    assert.equal(plan.combo, 4);
    b.hero.combo = 3;
    assert.equal(preview(b, "mastery", true).damage, 30);

});
