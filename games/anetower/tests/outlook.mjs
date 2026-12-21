// node --test games/anetower/tests/*.mjs
import assert from "node:assert/strict";
import {test} from "node:test";
import * as B from "../battle.js";
import * as R from "../run.js";
import {createPlayback} from "../combat-cues.js";


function fight(...foes){

    const run = R.newRun("shiro", 7919, 2);

    run.room = {foes, seed: 2030886929};

    return B.createBattle(R.battleSetup(run));

}


test("the twins make spending Block a separate choice from cancelling Reprise", () => {

    const b = fight("twinA", "twinB");
    const [lumi, nyx] = b.foes;
    const shard = b.hand.find(c => c.id === "shard");
    const wall = b.hand.find(c => c.id === "wall");
    const play = next => B.play(next, shard.uid, lumi.key);

    assert.equal(B.turnOutlook(b).hp, 52);
    assert.equal(B.turnOutlook(b, play).hp, 59);
    assert.ok(play(b));
    assert.ok(B.play(b, wall.uid));

    const before = structuredClone(b);
    const aim = target => B.turnOutlook(b, next => B.useSkill(next, target.key));

    assert.deepEqual(B.turnOutlook(b), {hp: 71, blocked: 14, won: false});
    assert.deepEqual(aim(lumi), {hp: 64, blocked: 7, won: false});
    assert.deepEqual(aim(nyx), {hp: 69, blocked: 7, won: false});
    assert.equal(B.turnOutlook(b, next => B.useSweet(next, "soda", nyx.key)).hp, 76);
    assert.deepEqual(b, before);

    b.hero.hp = 17;
    assert.equal(aim(lumi).hp, 0);
    assert.equal(aim(nyx).hp, 4);
    assert.ok(B.useSkill(b, nyx.key));
    B.endTurn(b);
    assert.equal(b.hero.hp, 4);

});


test("Glacier Crash spends Block on contact even if End Turn is already queued", () => {

    const b = fight("twinA", "twinB");
    const shown = [];
    const playback = createPlayback(e => shown.push(e));

    b.hero.block = 15;
    B.takeEvents(b);
    assert.ok(B.useSkill(b, b.foes[0].key));
    playback.enqueue(B.takeEvents(b));
    B.endTurn(b);
    playback.enqueue(B.takeEvents(b));

    while(!shown.some(e => e.type === "hit") && !playback.advance(.01)){

        assert.ok(!shown.some(e => e.type === "endTurn"));

    }

    assert.equal(shown.at(-2).kind, "crash");
    assert.deepEqual(shown.at(-1), {type: "unblock", who: "hero", remaining: 7});

});


test("Twin Blessing boosts the next foe only if Lumi survives to act", () => {

    const b = fight("twinA", "twinB");
    const [lumi, nyx] = b.foes;

    B.endTurn(b);
    assert.equal(B.intentOf(b, lumi).strAll, 2);
    assert.equal(B.intentOf(b, lumi).block, 10);
    assert.equal(B.intentOf(b, nyx).boost, 2);
    assert.equal(B.turnOutlook(b).hp, 52 - 9 * 2);

    lumi.st.poison = lumi.hp;
    assert.equal(B.intentOf(b, nyx).boost, 0);
    assert.equal(B.turnOutlook(b).hp, 52 - 7 * 2);
    B.endTurn(b);
    assert.equal(b.hero.hp, 38);

});


test("the outlook respects damage through Block, retaliation and lethal Poison", () => {

    const b = fight("oni");

    b.hero.powers.armor = 20;
    b.hero.heat = B.OVERHEAT;
    b.hand.push({uid: b.nextUid++, id: "heartache"});
    assert.deepEqual(B.turnOutlook(b), {hp: 78, blocked: 16, won: false});

    b.hero.powers.mirror = 3;
    b.foes[0].hp = 3;
    assert.deepEqual(B.turnOutlook(b), {hp: 78, blocked: 11, won: true});
    b.foes[0].st.poison = 3;
    assert.deepEqual(B.turnOutlook(b), {hp: 78, blocked: 0, won: true});
    b.hero.hp = 4;
    assert.deepEqual(B.turnOutlook(b), {hp: 0, blocked: 0, won: false});
    B.endTurn(b);
    assert.equal(b.phase, "lost");
    assert.equal(B.turnOutlook(b), null);

});


test("repeated previews of summons leave the random stream and event queue intact", () => {

    const b = fight("archivist");
    const control = fight("archivist");

    for(let i = 0; i < 5; i++)
        assert.equal(B.turnOutlook(b).hp, 82);

    assert.deepEqual(b, control);
    B.endTurn(b);
    B.endTurn(control);
    assert.equal(b.foes.length, 3);
    assert.deepEqual(b, control);

});
