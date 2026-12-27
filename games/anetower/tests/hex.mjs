// node --test games/anetower/tests/*.mjs
import assert from "node:assert/strict";
import {test} from "node:test";
import * as B from "../battle.js";
import * as R from "../run.js";
import {createPlayback} from "../combat-cues.js";


function witch(seed = 1, level = 2){

    const run = R.newRun("homura", 7919, level);

    run.room = {foes: ["witch"], seed};

    return B.createBattle(R.battleSetup(run));

}


const intent = b => B.intentOf(b, b.foes[0]);


test("Fan Guard prevents Vulnerable but leaves Weak, both hits and the usual Reprise", () => {

    for(const level of [1, 2, 3]){

        const b = witch(1, level);
        const extra = level === 1 ? undefined : 5;
        const hp = b.hero.hp;

        assert.equal(intent(b).next.dmg, 13);
        assert.ok(B.play(b, b.hand.find(c => c.id === "fan").uid));
        const {ward, debuffs, next} = intent(b);

        assert.deepEqual(ward, {block: 5, need: 5, guarded: true});
        assert.deepEqual(debuffs, [{id: "weak", turns: 2}]);
        assert.equal(next.name, "Oven Fire");
        assert.equal(next.dmg, 9);
        assert.equal(next.times, 2);
        assert.equal(next.extra, extra);
        B.endTurn(b);
        assert.equal(b.hero.st.weak, 2);
        assert.equal(b.hero.st.vuln, undefined);
        assert.equal(intent(b).dmg, next.dmg);
        assert.equal(intent(b).extra, extra);
        B.endTurn(b);
        assert.equal(hp - b.hero.hp, 18 + (extra ?? 0));

    }

});


test("Frozen Armor counts once and Hex neither spends Block nor cleanses existing Vulnerable", () => {

    for(const block of [0, 1]){

        const b = witch();

        b.hero.block = block;
        b.hero.powers.armor = 4;
        b.hero.st.vuln = 3;
        assert.equal(intent(b).ward.block, block + 4);
        assert.equal(intent(b).next.dmg, 13);
        const [key] = B.endPlayerTurn(b);

        B.foeTurn(b, key);
        assert.equal(b.hero.block, block + 4);
        assert.equal(b.hero.st.vuln, block ? 2 : 4);

    }

});


test("the next roll includes repeat Hex and brewing, and updates after Lucky Star without consuming RNG", () => {

    const brew = witch(2);

    assert.deepEqual(intent(brew).next, {name: "Bubbling Cauldron"});
    B.endTurn(brew);
    assert.equal(intent(brew).str, 2);

    const b = witch(8);

    b.hand[0].id = "star";
    const before = structuredClone(b);

    assert.deepEqual(intent(b).next, {name: "Hex"});
    assert.deepEqual(b, before);
    assert.ok(B.play(b, b.hand[0].uid));
    assert.equal(intent(b).next.name, "Oven Fire");
    B.endTurn(b);
    assert.equal(intent(b).name, "Oven Fire");

});


test("Weak and Poison affect the forecast, including a cancelled Reprise or no next move", () => {

    const b = witch();
    const foe = b.foes[0];

    B.useSweet(b, "matcha");
    B.useSweet(b, "macaron", foe.key);
    foe.hp = 13;
    assert.equal(intent(b).next, undefined);
    foe.hp++;
    assert.equal(intent(b).next.dmg, 10);
    assert.equal(intent(b).next.extra, 0);
    B.endTurn(b);
    const hp = b.hero.hp;

    B.endTurn(b);
    assert.equal(hp - b.hero.hp, 20);
    assert.equal(foe.hp, 1);

});


test("the ward lands with Weak after the Witch winds up, without a projectile", () => {

    const b = witch();
    const events = [];
    const playback = createPlayback(e => events.push(e));

    b.hero.block = 5;
    B.takeEvents(b);
    B.endTurn(b);
    playback.enqueue(B.takeEvents(b));
    playback.advance(.36);
    const act = events.at(-1);

    assert.ok(act.ward.guarded && act.windup > .3);
    playback.advance(act.windup - .02);
    assert.equal(events.at(-1), act);
    playback.advance(.02);
    assert.deepEqual(events.slice(-2).map(e => e.status ?? e.type), ["weak", "ward"]);
    assert.ok(!events.some(e => e.type === "release" || e.type === "turn"));

});
