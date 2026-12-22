// node --test games/anetower/tests/*.mjs
import assert from "node:assert/strict";
import {test} from "node:test";
import * as B from "../battle.js";
import * as R from "../run.js";
import {createPlayback} from "../combat-cues.js";


function fight(level = 3, seed = 8){

    const run = R.newRun("shiro", 7919, level);

    run.room = {foes: ["archivist"], seed};

    return B.createBattle(R.battleSetup(run));

}


function index(b){

    return B.intentOf(b, b.foes[0]).index;

}


test("Index trades immediate damage for one fewer Page on the next turn", () => {

    for(const level of [1, 2, 3]){

        const guard = fight(level);
        const attack = fight(level);

        for(const b of [guard, attack]){

            assert.deepEqual(index(b), {count: 2, sealed: false, block: 0, need: 10});
            for(const slot of b === guard ? [0, 0, 1] : [0, 1, 2])
                assert.ok(B.play(b, b.hand[slot].uid, b.foes[0].key));

            const count = b === guard ? 1 : 2;
            const before = structuredClone(b);

            assert.equal(index(b).count, count);
            assert.equal(B.turnOutlook(b).hp, 82);
            assert.deepEqual(b, before);
            B.endTurn(b);
            assert.equal(b.foes.length, count + 1);
            assert.equal(b.hero.hp, 82);
            assert.equal(b.foes[0].block, 10);
            assert.equal(b.foes[0].intent, "chapter");
            assert.equal(B.turnOutlook(b).hp, 82 - 7 * 3 - count * 6 - (level === 3 ? 5 : 0));

        }

        assert.equal(guard.foes[0].hp, 254);
        assert.equal(attack.foes[0].hp, 242);

    }

});


test("Frozen Armor counts once at the threshold and the seal leaves Block intact", () => {

    for(const block of [5, 6, 30]){

        const b = fight();
        const boss = b.foes[0];

        b.hero.block = block;
        b.hero.powers.armor = 4;
        const plan = index(b);

        assert.equal(plan.block, block + 4);
        assert.equal(plan.sealed, block >= 6);
        assert.deepEqual(B.endPlayerTurn(b), [boss.key]);
        B.foeTurn(b, boss.key);
        assert.equal(b.hero.block, block + 4);
        assert.equal(b.foes.length, block >= 6 ? 2 : 3);
        assert.deepEqual(B.takeEvents(b).find(e => e.type === "act").index, plan);

    }

});


test("Crash can reopen a sealed Page, unless Absolute Zero preserves Block", () => {

    const b = fight();

    assert.ok(B.useSweet(b, "parfait"));
    assert.equal(index(b).count, 1);
    const before = structuredClone(b);

    assert.equal(B.skillOutlook(b).pages, 2);
    assert.equal(B.skillOutlook(b).pageChange, 1);
    assert.deepEqual(b, before);
    b.hero.powers.zero = 1;
    assert.equal(B.skillOutlook(b).pages, 1);
    assert.equal(B.skillOutlook(b).pageChange, 0);

    assert.ok(B.useSkill(b, b.foes[0].key));
    B.endTurn(b);
    assert.equal(b.foes.length, 2);

});


test("Crash distinguishes a guarded warden from a folding Page at the same final HP", () => {

    const b = fight(1, 4);

    B.endTurn(b);
    assert.ok(B.play(b, b.hand.find(c => c.id === "wall").uid));
    const [boss, cut, fold] = b.foes;
    const skill = B.skillState(b);
    const before = structuredClone(b);

    assert.equal(B.skillOutlook(b), null);
    for(const [target, damage, blocked, hp] of [[boss, 14, 10, 61], [cut, 16, 0, 67], [fold, 16, 0, 61]]){

        const plan = B.skillOutlook(b, skill, target.key);
        const actual = structuredClone(b);

        assert.deepEqual(plan.crash, {blocked, defeated: target !== boss, stopsReprise: false});
        assert.deepEqual([plan.damage, plan.gauge, plan.hp], [damage, 6, hp]);
        assert.ok(B.useSkill(actual, target.key));
        assert.equal(actual.hero.block, plan.gauge);
        assert.equal(actual.stats.dealt - b.stats.dealt, plan.damage);
        B.endTurn(actual);
        assert.equal(actual.hero.hp, plan.hp);

    }
    assert.deepEqual(b, before);

});


test("stopping Reprise can still lose where defeating the attacking Page leaves 1 HP", () => {

    const b = fight(3, 4);

    b.hero.hp = 21;
    B.endTurn(b);
    assert.ok(B.play(b, b.hand.find(c => c.id === "wall").uid));
    const plans = b.foes.map(f => B.skillOutlook(b, B.skillState(b), f.key));

    assert.deepEqual(plans.map(p => p.hp), [0, 1, 0]);
    assert.deepEqual(plans.map(p => p.crash.stopsReprise), [true, false, false]);
    assert.ok(B.useSkill(b, b.foes[1].key));
    B.endTurn(b);
    assert.equal(b.hero.hp, 1);

});


test("Crash separates the foe's shield from odd Block costs and Absolute Zero", () => {

    const b = fight();
    const boss = b.foes[0];
    const aim = () => B.skillOutlook(b, B.skillState(b), boss.key);

    B.endTurn(b);
    b.hero.block = 13;
    boss.block = 28;
    const guarded = aim();

    assert.equal(guarded.gauge, 6);
    assert.equal(guarded.damage, 0);
    assert.deepEqual(guarded.crash, {blocked: 26, defeated: false, stopsReprise: false});

    b.hero.powers.zero = 1;
    boss.st.vuln = 1;
    const exposed = aim();

    assert.equal(exposed.gauge, 13);
    assert.equal(exposed.damage, 11);
    assert.deepEqual(exposed.crash, {blocked: 28, defeated: false, stopsReprise: true});
    assert.ok(B.useSkill(b, boss.key));
    assert.equal(b.hero.block, 13);
    assert.equal(B.intentOf(b, boss).extra, 0);

});


test("a crowded shelf can refill only open slots, including one freed by an aimed ink", () => {

    const b = fight();

    b.hero.hp = b.hero.maxHp = 300;
    for(let turn = 0; turn < 8; turn++)
        B.endTurn(b);

    assert.equal(B.alive(b).length, B.MAX_FOES);
    assert.equal(index(b).count, 0);
    const ink = next => B.useSweet(next, "soda", b.foes[1].key);

    assert.equal(B.turnOutlook(b, ink).pages, 1);
    assert.equal(B.turnOutlook(b, ink).pageChange, 1);
    assert.ok(ink(b));
    assert.equal(index(b).count, 1);
    assert.ok(B.useSweet(b, "parfait"));
    assert.equal(index(b).count, 0);
    assert.equal(index(b).sealed, true);
    B.endTurn(b);
    assert.equal(B.alive(b).length, B.MAX_FOES - 1);

});


test("Poison can replace Index before the summon, including while the seal is ready", () => {

    const b = fight();
    const boss = b.foes[0];

    b.hero.block = 10;
    boss.st.poison = 130;
    assert.equal(index(b).sealed, true);
    boss.st.poison++;
    assert.equal(index(b), undefined);
    B.endTurn(b);
    assert.deepEqual(boss.history, ["revise"]);
    assert.equal(b.foes.length, 1);

});


test("Index shows its seal before the Page appears and gives it time to settle", () => {

    const b = fight();
    const events = [];
    const playback = createPlayback(e => events.push(e));

    b.hero.block = 10;
    B.takeEvents(b);
    const [key] = B.endPlayerTurn(b);

    // The battle screen queues a pause after each foe, before dealing.
    B.foeTurn(b, key);
    playback.enqueue([...B.takeEvents(b), {type: "pause"}]);
    B.foesDone(b);
    playback.enqueue(B.takeEvents(b));
    playback.advance(.36);
    const act = events.at(-1);

    assert.equal(act.type, "act");
    assert.ok(act.index.sealed);
    playback.advance(act.windup - .02);
    assert.ok(!events.some(e => e.type === "summon"));
    playback.advance(.02);
    assert.equal(events.at(-1).type, "summon");
    playback.advance(.3);
    assert.ok(!events.some(e => e.type === "turn"));
    playback.advance(1);
    assert.ok(events.some(e => e.type === "turn"));

});
