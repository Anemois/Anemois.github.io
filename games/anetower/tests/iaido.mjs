// node --test games/anetower/tests/*.mjs
import assert from "node:assert/strict";
import {test} from "node:test";
import * as B from "../battle.js";
import * as R from "../run.js";
import {createPlayback} from "../combat-cues.js";
import {HERO} from "../heroines.js";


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


function twins(){

    const b = fight(["twinA", "twinB"]);

    B.endTurn(b);
    B.endTurn(b);
    B.takeEvents(b);

    // D3 climb 39595, 28F. Lumi has one Block left after Twin Blessing.
    Object.assign(b.hero, {hp: 17, combo: 2, sharp: 4, powers: {cuts: 1}});
    Object.assign(b.foes[0], {hp: 31, block: 1});
    Object.assign(b.foes[1], {hp: 60, reprise: 5});
    b.hand = [{id: "twin", uid: b.nextUid++}];

    return b;

}


test("on the Twins, the smaller Flash can save Akane when both card-only lines are lethal", () => {

    const b = twins();
    const uid = b.hand[0].uid;
    const before = structuredClone(b);

    for(const [i, target] of b.foes.entries()){

        const play = next => B.play(next, uid, target.key);
        const plan = B.aimOutlook(b, play);

        assert.deepEqual(b, before);
        assert.equal(plan.hp, 0);
        assert.equal(plan.flash.damage, i ? 48 : 45);
        assert.equal(plan.flash.hp, i ? 0 : 9);

        const actual = structuredClone(b);

        assert.ok(play(actual));
        assert.deepEqual(plan.flash, B.skillOutlook(actual));
        assert.ok(B.useSkill(actual));
        B.endTurn(actual);
        assert.equal(actual.hero.hp, plan.flash.hp);

    }

});


test("a queued Flash shows both stops on contact, before Nyx's surviving attack", () => {

    for(const dt of [1 / 60, .1]){

        const b = twins();
        const [lumi, nyx] = b.foes;
        const hits = [];
        let frame = 0;
        const playback = createPlayback(e => {

            if(e.type === "hit")
                hits.push({...e, frame});

        }, HERO.akane);

        assert.ok(B.play(b, b.hand[0].uid, lumi.key));
        assert.ok(B.useSkill(b));
        B.endTurn(b);
        playback.enqueue(B.takeEvents(b));
        while(!playback.advance(dt))
            frame++;

        const blades = hits.filter(e => e.kind === "hit");
        const flash = hits.filter(e => e.kind === "iaido");

        assert.deepEqual(blades.map(e => e.side), [-1, 1]);
        assert.ok(blades[0].frame < blades[1].frame && blades[1].frame < flash[0].frame);
        assert.equal(flash[0].frame, flash[1].frame);
        assert.deepEqual(hits.filter(e => e.stopped), flash);
        assert.deepEqual(flash.map(e => [e.who, e.amount, e.stopped]), [[lumi.key, 21, "attack"], [nyx.key, 24, "reprise"]]);
        assert.deepEqual(hits.filter(e => e.who === "hero").map(e => e.amount), [8]);
        assert.ok(hits.at(-1).frame > flash[0].frame);

    }

});


test("only the hit that breaks Reprise earns its cue, never Block, Poison or a phase change", () => {

    const b = twins();
    const nyx = b.foes[1];

    nyx.block = 6;
    assert.ok(B.play(b, b.hand[0].uid, nyx.key));
    assert.ok(B.useSkill(b));
    const stops = B.takeEvents(b).filter(e => e.stopped);

    assert.deepEqual(stops.map(e => [e.who, e.kind, e.stopped]), [[nyx.key, "hit", "reprise"]]);

    for(const target of [{hp: 80}, {hp: 120, st: {poison: 10}}, {hp: 120, block: 3}]){

        const boss = fight(["kitsune"]);

        boss.hero.combo = 3;
        Object.assign(boss.foes[0], target);
        assert.ok(B.useSkill(boss));
        assert.ok(!B.takeEvents(boss).some(e => e.stopped));

    }

});


test("an invalid aim, a spent Flash or lethal recoil cannot offer a follow-up", () => {

    const b = fight(["doll", "hound"]);
    const uid = b.nextUid++;

    b.hand = [{id: "slash", uid}];
    b.hero.combo = 2;
    const play = next => B.play(next, uid, b.foes[0].key);

    assert.equal(B.aimOutlook(b, next => B.play(next, uid)), null);
    b.hero.skillLeft = 0;
    assert.deepEqual(B.aimOutlook(b, play), B.turnOutlook(b, play));
    b.hero.skillLeft = 1;
    b.foes[0].st.thorns = b.hero.hp;
    const plan = B.aimOutlook(b, play);

    assert.equal(plan.hp, 0);
    assert.equal(plan.flash, undefined);

});


test("the Flash line counts the replacement Page only if the cast frees its slot", () => {

    const b = fight(["archivist", "page", "page", "page", "page"]);
    const uid = b.nextUid++;

    b.hand = [{id: "flurry", up: true, uid}];
    b.hero.combo = 1;
    const plan = B.aimOutlook(b, next => B.play(next, uid, b.foes[1].key));

    assert.equal(plan.pages, 0);
    assert.equal(plan.flash.pages, 1);
    assert.equal(plan.flash.pageChange, 1);
    assert.equal(plan.flash.hp, plan.hp + 6);

});


test("aiming ink distinguishes an immediate Flash victory from one needing a Poison tick", () => {

    const b = fight(["doll", "hound"]);

    b.hero.combo = 3;
    b.foes[0].hp = 19;
    b.foes[1].hp = 12;
    const before = structuredClone(b);
    const poison = B.aimOutlook(b, next => B.useSweet(next, "macaron", b.foes[0].key));
    const hit = B.aimOutlook(b, next => B.useSweet(next, "soda", b.foes[0].key));

    assert.deepEqual(b, before);
    assert.ok(poison.flash.won);
    assert.equal(poison.flash.finisher, false);
    assert.equal(poison.flash.damage, 24);
    assert.ok(hit.flash.finisher);
    assert.equal(hit.flash.damage, 12);

});
