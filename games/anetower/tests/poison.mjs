// node games/anetower/tests/poison.mjs
import assert from "node:assert/strict";
import {test} from "node:test";
import * as B from "../battle.js";
import * as R from "../run.js";
import {createPlayback} from "../combat-cues.js";


function fight(id, difficulty = 2){

    const run = R.newRun("veria", 7919, difficulty);

    run.room = {foes: [id], seed: 8};
    run.deck.find(c => c.id === "kiss").up = true;

    return B.createBattle(R.battleSetup(run));

}


function guardedKnight(){

    const b = fight("knight");
    const foe = b.foes[0];

    B.endTurn(b);
    assert.equal(foe.block, 20);
    assert.ok(B.play(b, b.hand.find(c => c.id === "kiss").uid, foe.key));
    B.takeEvents(b);

    return b;

}


test("Bloom auto-casts on the only eligible foe, then waits for aim unless Overgrowth is active", () => {

    const run = R.newRun("veria", 7919, 2);

    run.room = {foes: ["twinA", "twinB"], seed: 8};
    const b = B.createBattle(R.battleSetup(run));
    const [lumi, nyx] = b.foes;

    assert.ok(B.useSweet(b, "macaron", nyx.key));
    assert.equal(B.skillState(b).key, nyx.key);
    assert.equal(B.skillOutlook(b).damage, 21);
    assert.ok(B.useSweet(b, "macaron", lumi.key));
    assert.ok(B.skillState(b).aim);
    assert.equal(B.skillOutlook(b), null);

    b.hero.powers.overgrowth = b.hero.powers.lotus = 1;
    assert.equal(B.skillOutlook(b).damage, 42);
    assert.equal(B.skillOutlook(b).gauge, 7);

});


test("a Poison win after Bloom still needs an end turn", () => {

    const b = fight("oni");
    const foe = b.foes[0];

    foe.hp = 24;
    assert.ok(B.useSweet(b, "macaron", foe.key));
    const result = B.skillOutlook(b);

    assert.ok(result.won);
    assert.equal(result.finisher, false);
    assert.ok(B.useSkill(b, foe.key));
    assert.equal(b.phase, "player");
    B.endTurn(b);
    assert.equal(b.phase, "won");

});


test("Poison interrupts through Block once, before the first swing", () => {

    const b = guardedKnight();
    const foe = b.foes[0];
    const before = JSON.stringify(b);

    for(let i = 0; i < 3; i++){

        const info = B.intentOf(b, foe);

        assert.equal(info.remaining, 0);
        assert.equal(info.extra, 0);
        assert.equal(info.warning, "reprise");

    }

    assert.equal(JSON.stringify(b), before);
    B.endTurn(b);
    assert.equal(b.stats.dealt, 7);
    assert.equal(foe.st.poison, 6);
    assert.equal(b.stats.taken, 8 * 4);

    const shown = [];
    const playback = createPlayback(e => shown.push(e.type));

    playback.enqueue(B.takeEvents(b));
    playback.advance(.46);
    assert.deepEqual(shown.slice(-3), ["hit", "status", "interrupt"]);
    playback.advance(.2);
    assert.ok(!shown.includes("act"));
    playback.advance(10);
    assert.equal(shown.filter(type => type === "release").length, 4);

});


test("Bloom spends Poison and can rearm Reprise, unless enough damage gets through", () => {

    const b = guardedKnight();
    const foe = b.foes[0];

    assert.equal(B.turnOutlook(b).hp, 38);
    assert.deepEqual(B.skillOutlook(b), {hp: 33, blocked: 0, won: false, damage: 1, gauge: 3, finisher: false});
    assert.ok(B.useSkill(b, foe.key));
    assert.equal(foe.st.poison, 3);
    assert.equal(b.stats.dealt, 1);
    assert.equal(B.intentOf(b, foe).remaining, 2);
    assert.equal(B.intentOf(b, foe).warning, undefined);
    B.endTurn(b);
    assert.equal(b.stats.taken, 8 * 4 + 5);
    assert.equal(b.stats.dealt, 4);
    assert.ok(!B.takeEvents(b).some(e => e.type === "interrupt"));

    for(const effect of ["lotus", "vuln"]){

        const safe = guardedKnight();
        const target = safe.foes[0];

        if(effect === "lotus")
            safe.hero.powers.lotus = 1;
        else
            target.st.vuln = 1;

        assert.equal(B.intentOf(safe, target).warning, undefined);
        assert.ok(B.useSkill(safe, target.key));
        assert.equal(B.intentOf(safe, target).extra, 0);
        B.endTurn(safe);
        assert.equal(safe.stats.taken, 8 * 4);

    }

});


test("a burst and its remaining Poison can meet the threshold together", () => {

    const b = guardedKnight();
    const foe = b.foes[0];

    foe.block = 18;
    assert.equal(B.intentOf(b, foe).warning, undefined);
    assert.ok(B.useSkill(b, foe.key));
    assert.equal(b.stats.dealt, 3);
    assert.equal(B.intentOf(b, foe).remaining, 0);
    B.endTurn(b);
    assert.equal(b.stats.dealt, 6);
    assert.equal(b.stats.taken, 8 * 4);

});


test("Bloom can spare a guarded foe that Poison alone would defeat", () => {

    const b = guardedKnight();
    const foe = b.foes[0];

    foe.hp = 7;
    assert.ok(B.intentOf(b, foe).lethal);
    assert.equal(B.intentOf(b, foe).warning, "attack");
    assert.ok(B.useSkill(b, foe.key));
    assert.equal(B.intentOf(b, foe).extra, 5);
    B.endTurn(b);
    assert.equal(foe.hp, 3);
    assert.equal(b.stats.taken, 8 * 4 + 5);

});


test("the warden threshold includes Poison, but retaliation comes too late", () => {

    for(const amount of [9, 10]){

        const b = fight("kitsune", 3);
        const foe = b.foes[0];

        b.hero.powers.mirror = 3;
        foe.st.poison = amount;
        assert.equal(B.intentOf(b, foe).remaining, 10 - amount);
        B.endTurn(b);
        assert.equal(b.stats.taken, amount === 9 ? 17 : 12);

    }

});


test("Poison previews the strict half-HP switch and the helpers fleeing a fallen warden", () => {

    const b = fight("kitsune", 3);
    const foe = b.foes[0];

    foe.hp = 85;
    foe.st.poison = 10;
    assert.equal(B.intentOf(b, foe).dmg, 4);
    foe.st.poison++;
    assert.equal(B.intentOf(b, foe).name, "Awaken");
    B.endTurn(b);
    assert.equal(b.stats.taken, 0);
    assert.equal(b.foes.length, 3);
    assert.ok(!B.takeEvents(b).some(e => e.type === "interrupt"));

    foe.hp = foe.st.poison;
    assert.ok(B.intentOf(b, foe).lethal);
    assert.equal(B.intentOf(b, b.foes[1]), null);
    B.endTurn(b);
    assert.equal(b.phase, "won");
    assert.equal(b.stats.taken, 0);

});
