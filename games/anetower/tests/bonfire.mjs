// node --test games/anetower/tests/*.mjs
import assert from "node:assert/strict";
import {test} from "node:test";
import * as R from "../run.js";
import * as B from "../battle.js";
import {ACTS} from "../foes.js";


function bonfire(act = 0, difficulty = 3){

    const run = R.newRun("akane", 7919, difficulty);

    run.act = act;
    run.map.boss = ACTS[act].boss[0];
    run.pos = {row: R.ROWS - 1, col: 3};
    run.floor = (act + 1) * (R.ROWS + 1) - 1;
    run.screen = "rest";
    run.room = {kind: "rest", done: false};

    return run;

}


function enterBoss(run){

    R.leave(run);
    assert.ok(R.go(run, R.ROWS, 3));

    return B.createBattle(R.battleSetup(run));

}


test("Study, reload and cancel preserve the warden's deal and intent across all tiers", () => {

    for(const act of ACTS.keys())
        for(const difficulty of [1, 2, 3]){

            const run = bonfire(act, difficulty);

            run.charms = ["bell", "wings", "mic", "vial", "scarf"];
            const before = structuredClone(run);
            const opening = R.wardenOpening(run);

            assert.deepEqual(run, before);
            assert.equal(opening.floor, run.floor + 1);
            assert.equal(opening.last, act === ACTS.length - 1);
            assert.equal(opening.hand.length, 8);
            R.startPick(run, "upgrade");
            const loaded = JSON.parse(JSON.stringify(run));

            assert.deepEqual(R.wardenOpening(loaded), opening);
            R.cancelPick(loaded);
            assert.deepEqual(R.wardenOpening(loaded), opening);
            const b = enterBoss(loaded);

            assert.deepEqual(b, enterBoss(before));
            assert.deepEqual(opening.hand, b.hand.map(card => card.uid));
            assert.deepEqual(opening.intent, B.intentOf(b, b.foes[0]));

        }

});


test("only upgrading the opening copy of Slash stops Foxfire's Reprise on the first hit", () => {

    for(const opening of [true, false]){

        const run = bonfire();

        run.charms = ["hairpin"];
        R.startPick(run, "upgrade");
        const {hand} = R.wardenOpening(run);
        const copies = R.pickable(run).filter(card => card.id === "slash");
        const first = copies.find(card => hand.includes(card.uid));
        const later = copies.find(card => !hand.includes(card.uid));

        assert.ok(R.pickCard(run, opening ? first.uid : later.uid));
        assert.equal(R.wardenOpening(run), null);
        const b = enterBoss(run);

        assert.deepEqual(b.hand.map(c => c.uid), hand);
        assert.ok(B.play(b, first.uid, b.foes[0].key));
        assert.equal(B.intentOf(b, b.foes[0]).extra, opening ? 0 : 5);

    }

});


test("earlier bonfires and other upgrade rooms never reveal the warden's hand", () => {

    const run = bonfire();

    run.pos.row--;
    assert.equal(R.wardenOpening(run), null);
    R.startPick(run, "upgrade");
    assert.equal(R.wardenOpening(run), null);
    run.pos.row++;
    run.room.kind = "event";
    assert.equal(R.wardenOpening(run), null);

});
