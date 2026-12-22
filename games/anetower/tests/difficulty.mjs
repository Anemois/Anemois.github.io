// node games/anetower/tests/difficulty.mjs
import assert from "node:assert/strict";
import {test} from "node:test";
import * as R from "../run.js";
import * as B from "../battle.js";
import {clears, unlocked, difficultyFor} from "../difficulty.js";
import {loadProfile, saveProfile, endRun} from "../save.js";
import {createPlayback} from "../combat-cues.js";

const storage = new Map();
Object.defineProperty(globalThis, "localStorage", {value: {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key)
}});


function fight(difficulty, ...foes){

    const run = R.newRun("shiro", 7919, difficulty);

    run.room = {foes, seed: 2030886929};

    return B.createBattle(R.battleSetup(run));

}


function shard(b, target = b.foes[0]){

    const card = b.hand.find(c => c.id === "shard");

    assert.ok(B.play(b, card.uid, target.key));

}


test("old wins are shared, old climbs stay on 1, invalid selections fall back", () => {

    storage.clear();
    const profile = loadProfile();

    assert.equal(unlocked(profile), 1);
    assert.equal(difficultyFor(profile, 2), 1);
    profile.best.veria = 30;
    assert.equal(unlocked(profile), 1);

    profile.wins = {veria: 1, shiro: 1};
    profile.run = R.newRun("akane", 73);
    delete profile.run.difficulty;
    delete profile.difficulty;
    profile.battleSpeed = 2;
    saveProfile(profile);

    const old = loadProfile();

    assert.equal(old.run.seed, profile.run.seed);
    assert.equal(old.run.difficulty, 1);
    assert.equal(old.battleSpeed, 2);
    assert.equal(unlocked(old), 3);
    assert.equal(difficultyFor(old, 2), 2);
    for(const value of [0, -1, 1.5, "3", 4, null])
        assert.equal(difficultyFor(old, value), 1);
    assert.equal(clears({wins: {veria: -1, akane: 0.5, shiro: "2", unknown: 3}}), 0);

});


test("only leaving a won final reward counts, once per climb, including replays", () => {

    storage.clear();
    const profile = loadProfile();

    for(let n = 1; n <= 3; n++){

        const run = profile.run = R.newRun("shiro", 7919, 1);

        // At the last bonfire, with two wardens already defeated.
        run.act = 2;
        run.stats.bosses = 2;
        run.floor = 29;
        run.pos = {row: R.ROWS - 1, col: 3};
        run.map.boss = "empress";
        assert.ok(R.go(run, R.ROWS, 3));
        R.leave(run);
        assert.equal(run.screen, "battle");

        run.room.seed = 2030886929;
        const b = B.createBattle(R.battleSetup(run));

        R.winBattle(run, b);
        assert.equal(run.screen, "battle");
        b.foes[0].hp = 6;
        shard(b);
        R.winBattle(run, b);
        R.winBattle(run, b);
        assert.equal(run.stats.bosses, 3);
        assert.equal(R.isClear(run), false);
        saveProfile(profile);
        assert.equal(clears(loadProfile()), n - 1);

        R.leave(run);
        assert.equal(R.isClear(run), true);
        for(const invalid of [{abandoned: true}, {hp: 0}, {screen: "over"}, {stats: {bosses: 2}}, {floor: 29}, {room: null}])
            assert.equal(R.isClear({...run, ...invalid}), false);

        endRun(profile);
        endRun(profile);
        saveProfile(profile);
        const saved = loadProfile();

        assert.equal(saved.run, null);
        assert.equal(clears(saved), n);
        assert.equal(unlocked(saved), Math.min(n + 1, 3));

    }

    profile.run = R.newRun("shiro", 7919, 3);
    saveProfile(profile);
    assert.equal(loadProfile().run.difficulty, 3);
    R.loseBattle(profile.run);
    endRun(profile);
    assert.equal(clears(profile), 3);

});


test("Reprise counts attacks, skips buff turns and never changes the draw", () => {

    const normal = fight(1, "oni");
    const b = fight(2, "oni");
    const intent = () => B.intentOf(b, b.foes[0]);

    assert.deepEqual(normal.hand, b.hand);
    assert.equal(normal.seed, b.seed);
    assert.equal(B.intentOf(normal, normal.foes[0]).extra, undefined);
    assert.equal(intent().extra, 5);
    B.endTurn(b);
    assert.equal(b.stats.taken, 16);
    assert.equal(intent().extra, undefined);
    B.endTurn(b);
    assert.equal(intent().extra, undefined);
    B.endTurn(b);
    assert.equal(intent().remaining, 6);

});


test("only HP lost by the marked foe interrupts, and the extra hit respects Block", () => {

    const b = fight(2, "twinA", "twinB");
    const [a, other] = b.foes;

    a.block = 1;
    shard(b);
    assert.equal(B.intentOf(b, a).remaining, 1);
    assert.equal(B.intentOf(b, other).remaining, 6);
    shard(b);
    assert.equal(B.intentOf(b, a).extra, 0);
    assert.equal(B.intentOf(b, other).extra, 5);
    B.endTurn(b);
    assert.equal(b.stats.taken, 14 + 6 + 5 - 4);

    const guarded = fight(2, "oni");

    guarded.hero.block = 16;
    B.endTurn(guarded);
    assert.equal(guarded.stats.taken, 0);

});


test("warden flurries gain just one blockable contact at 3, cancelled at 10 HP", () => {

    const original = fight(2, "kitsune");
    const b = fight(3, "kitsune");
    const blocked = fight(3, "kitsune");

    B.endTurn(original);
    assert.equal(original.stats.taken, 12);
    assert.equal(B.intentOf(b, b.foes[0]).remaining, 10);
    B.takeEvents(b);
    B.endTurn(b);
    assert.equal(b.stats.taken, 17);

    const shown = [];
    const playback = createPlayback(e => shown.push(e));

    playback.enqueue(B.takeEvents(b));
    playback.advance(10);
    assert.equal(shown.filter(e => e.type === "release").length, 4);
    assert.deepEqual(shown.filter(e => e.type === "hit").map(e => e.amount), [4, 4, 4, 5]);

    shard(blocked);
    assert.equal(B.intentOf(blocked, blocked.foes[0]).remaining, 4);
    shard(blocked);
    assert.equal(B.intentOf(blocked, blocked.foes[0]).extra, 0);
    B.endTurn(blocked);
    assert.equal(blocked.stats.taken, 8);

});


function incoming(b, dt = .1){

    const hits = [];
    let frame = 0;
    const playback = createPlayback(e => {

        if(e.type === "hit")
            hits.push({...e, frame});

    });

    playback.enqueue(B.takeEvents(b));
    B.endTurn(b);
    playback.enqueue(B.takeEvents(b));
    while(!playback.advance(dt))
        frame++;

    return hits;

}


test("Foxfire shows each block and labels only the extra contact as Reprise", () => {

    for(const dt of [1 / 60, .1]){

        const b = fight(3, "kitsune");

        assert.ok(B.play(b, b.hand.find(c => c.id === "wall").uid));
        const hits = incoming(b, dt);

        assert.deepEqual(hits.map(e => [e.blocked, e.amount]), [[4, 0], [4, 0], [4, 0], [0, 5]]);
        for(const [index, hit] of hits.entries()){

            assert.deepEqual(hit.volley, {index, total: 4, reprise: index === 3});
            if(index)
                assert.ok(hit.frame > hits[index - 1].frame);

        }
        assert.equal(b.hero.hp, 77);

    }

});


test("Crash leaves a partial block, and its cancelled Reprise has no slot", () => {

    const b = fight(3, "kitsune");

    assert.ok(B.play(b, b.hand.find(c => c.id === "wall").uid));
    assert.ok(B.useSkill(b, b.foes[0].key));
    const hits = incoming(b).filter(e => e.who === "hero");

    assert.deepEqual(hits.map(e => [e.blocked, e.amount]), [[4, 0], [2, 2], [0, 4]]);
    assert.ok(hits.every(e => e.volley.total === 3 && !e.volley.reprise));
    assert.equal(b.hero.hp, 76);

});


test("a lethal blow or Ice Mirror can end a volley early without a phantom Reprise", () => {

    const lethal = fight(3, "kitsune");
    const mirror = fight(2, "oni");

    lethal.hero.hp = 9;
    assert.deepEqual(incoming(lethal).map(e => [e.amount, e.volley.reprise]), [[4, false], [4, false], [1, false]]);
    assert.equal(lethal.phase, "lost");

    mirror.hero.powers.mirror = mirror.foes[0].hp;
    const hits = incoming(mirror);

    assert.deepEqual(hits.map(e => e.kind), ["attack", "mirror"]);
    assert.deepEqual(hits[0].volley, {index: 0, total: 2, reprise: false});
    assert.equal(hits[1].volley, undefined);
    assert.equal(mirror.phase, "won");

});


test("damage previews account for expiring Vulnerable and earlier allies", () => {

    const b = fight(1, "shroom");

    B.endTurn(b);
    assert.equal(b.hero.st.vuln, 1);
    assert.equal(B.intentOf(b, b.foes[0]).dmg, 7);
    B.endTurn(b);
    assert.equal(b.stats.taken, 7);

    const twins = fight(2, "twinA", "twinB");

    B.endTurn(twins);
    assert.equal(B.intentOf(twins, twins.foes[1]).dmg, 9);
    B.endTurn(twins);
    assert.equal(twins.stats.taken, 14 + 5 + 6 + 5 + 9 * 2);

});
