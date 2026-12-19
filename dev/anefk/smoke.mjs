// Run with node dev/anefk/smoke.mjs. Pacing assumes prompt purchases and no manual dashes.
import assert from "node:assert/strict";
import {ORBITS, UPGRADES, STAR_COST, buy, cost, openOrbit, prestigeGain, speed, yieldBonus, dashCooldown} from "../../games/anefk/orbits.js";
import {BLUEPRINTS, LAUNCH, commission, fillCommission, idleRate, launchStation, research, researchCost, sector, sectorAt, settleAway, voyage} from "../../games/anefk/expedition.js";
import {beginHunt, claimHunt, crossPulse, huntPhase, moveGuardian, strikeGuardian} from "../../games/anefk/guardians.js";
import {advance, createFlight, dash} from "../../games/anefk/seekers.js";
import {ascend, decodeSave, encodeSave, loadSave, newSave, writeSave} from "../../games/anefk/save.js";
import {spawnOrb} from "../../games/anefk/orbs.js";
import {encodeCode, loadStored, storeSave} from "../../lib/savecode.js";


function random(seed){

    return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

}


function fixture(){

    const save = newSave();
    const field = save.fields.white;
    const flight = createFlight(ORBITS[0], field, random(42));
    return {save, field, flight, lead: flight.seekers[0]};

}


function orb(x, y, hp = 1){

    return {x, y, hp, max: hp, r: 9, flash: 0, value: 1, tier: 0};

}


{

    const {lead, flight, field} = fixture();
    const hard = orb(lead.x + 12, lead.y, 3);
    lead.angle = 0;
    flight.orbs = [hard];
    advance(flight, 0.1);
    assert.equal(hard.hp, 2, "one layer lost per pass");
    assert.equal(field.balance, 0, "only breaks pay out");
    assert.ok(lead.x > hard.x - 8, "seeker flies onward through contact");

    for(let i = 0; i < 600 && !field.earned; i++)
        advance(flight, 1 / 60);

    assert.equal(field.earned, 1, "the seeker returns and breaks the remaining layers");
    flight.orbs = [];
    const x = lead.x;
    advance(flight, 0.25);
    assert.notEqual(lead.x, x, "no target still means continuous flight");

}


{

    const {save, lead, flight, field} = fixture();
    field.earned = field.balance = 1000;
    const originalSpeed = speed(field, 0);
    const price = cost(ORBITS[0], field, UPGRADES[0]);
    assert.ok(buy(save, 0, UPGRADES[0]));
    assert.equal(field.earned - field.balance, price);
    assert.ok(speed(field, 0) > originalSpeed);
    assert.ok(buy(save, 0, UPGRADES[1]));

    flight.orbs = [orb(lead.x + 10, lead.y, 2)];
    advance(flight, 0.05);
    assert.equal(field.earned, 1001, "pierce cuts through two layers");
    assert.ok(buy(save, 0, UPGRADES[2]));
    advance(flight, 1 / 60);
    assert.equal(flight.seekers.length, 2);
    field.drive = UPGRADES[0].max;
    assert.equal(buy(save, 0, UPGRADES[0]), false, "upgrade cap");
    assert.equal(buy(save, 1, UPGRADES[0]), false, "locked field");

    assert.ok(Array.from({length: 100}, () => spawnOrb(flight)).some(o => o.tier === 2 && o.hp === 5), "prisms spawn after discovery");

}


{

    const {lead, flight, field} = fixture();
    flight.orbs = [35, 80, 135].map(offset => orb(lead.x + offset, lead.y, 2));
    assert.ok(dash(flight, lead.x + 200, lead.y));
    assert.equal(dash(flight, 0, 0), false);
    advance(flight, 0.25);
    assert.ok(lead.hits >= 3);
    assert.ok(field.earned >= 6, "a lined-up dash breaks tougher orbs and rewards consecutive hits");
    advance(flight, 4);
    assert.ok(dash(flight, 0, 0), "dash recharges");

}


{

    const a = fixture();
    const b = fixture();

    for(let i = 0; i < 600; i++)
        advance(a.flight, 1 / 60, 0, null, true);

    advance(b.flight, 10);
    assert.equal(a.field.earned, b.field.earned);
    assert.ok(Math.abs(a.lead.x - b.lead.x) < 2, "background and visible motion agree to one step");

}


{

    const {save} = fixture();
    assert.equal(ascend(save), save);
    save.fields.white.earned = ORBITS[1].unlock;
    save.fields.green.earned = ORBITS[2].unlock;
    save.fields.violet.earned = 4 * STAR_COST;
    save.fields.white.drive = 3;
    save.active = "violet";
    assert.ok(openOrbit(save, 1) && openOrbit(save, 2));
    assert.deepEqual(await decodeSave(await encodeSave(save)), save);
    assert.equal(prestigeGain(save), 2);
    const reborn = ascend(save);
    assert.deepEqual(reborn, {...newSave(), stars: 2});
    assert.ok(speed(reborn.fields.white, reborn.stars) > speed(newSave().fields.white, 0));
    const legacy = {version: 4, runBlobs: 5e9, tree: ["root"], gold: 8};
    const converted = await decodeSave(await encodeCode("anefk", legacy));
    assert.equal(converted.stars, 1);
    assert.equal(converted.fields.white.balance, 12);

    const store = new Map();
    globalThis.localStorage = {
        getItem: key => store.get(key) ?? null,
        setItem: (key, value) => store.set(key, value),
        removeItem: key => store.delete(key)
    };
    storeSave("anefk-save", "anefk", legacy);
    assert.deepEqual(loadSave(), converted);
    assert.deepEqual(loadStored("anefk-save-backup-v4", "anefk"), legacy);
    writeSave(converted);
    assert.deepEqual(loadSave(), converted, "legacy credit applied once");

}


for(const seed of [11, 29, 53]){

    const save = newSave();
    const flights = [];
    const times = {};
    const rng = random(seed);

    for(let t = 0; t < 3600; t++){

        for(const [index, orbit] of ORBITS.entries()){

            if(!openOrbit(save, index))
                continue;

            if(!flights[index]){

                flights[index] = createFlight(orbit, save.fields[orbit.id], rng);
                times[orbit.id] = t;

            }

            advance(flights[index], 1);

            for(const upgrade of UPGRADES){

                if(buy(save, index, upgrade))
                    times.firstBuy ??= t;

            }

        }

        if(prestigeGain(save)){

            times.prestige = t;
            break;

        }

    }

    assert.ok(times.firstBuy >= 3 && times.firstBuy < 40);
    assert.ok(times.green > 180 && times.violet > times.green + 240);
    assert.ok(times.prestige > times.violet + 300 && times.prestige < 2400);
    console.log("Seed", seed, "milestones in seconds", times);

}

console.log("AneFK flight, upgrades, discoveries, prestige, saves and pacing passed.");


// A returning fleet settles a month in one pass, including orbits unlocked while away.
{

    const one = newSave();
    const daily = newSave();
    const day = 86400;
    const rate = idleRate(one, ORBITS[0]);
    settleAway(one, 28 * day);

    for(let i = 0; i < 28; i++)
        settleAway(daily, day);

    for(const orbit of ORBITS)
        assert.ok(Math.abs(one.fields[orbit.id].balance - daily.fields[orbit.id].balance) < 1e-6);

    assert.ok(one.fields.violet.earned > 0);
    assert.ok(Math.abs(one.station.travel - (28 * day - LAUNCH / rate)) < 1e-6);
    assert.ok(Math.abs(daily.station.alloy - one.station.alloy) < 1e-6);
    assert.equal(one.station.tickets, 8);
    assert.equal(sector(sectorAt(one.station.travel)).name, "Meridian Gate");
    settleAway(one, LAUNCH / rate + 1);
    assert.equal(sector(sectorAt(one.station.travel)).name, "Far Harbour");
    settleAway(one, 7 * day);
    assert.equal(sector(sectorAt(one.station.travel)).name, "Deep space 1");

    const slower = newSave();
    slower.station.launched = true;
    slower.station.order = "salvage";
    voyage(slower.station, 3600);
    const scout = newSave();
    scout.station.launched = true;
    voyage(scout.station, 3600);
    assert.equal(slower.station.travel, 2160);
    assert.ok(slower.station.alloy > scout.station.alloy);

    const s = one.station;
    const field = one.fields.white;
    const oldSpeed = speed(field, one.stars);
    field.drive = 8;
    assert.ok(buy(one, 0, UPGRADES[0]), "old maximum can still be upgraded");
    assert.ok(speed(field, one.stars) > oldSpeed);
    assert.ok(buy(one, 0, UPGRADES[3]) && buy(one, 0, UPGRADES[4]));
    assert.ok(dashCooldown(field, s) < 4 && yieldBonus(field, s) > 1);
    assert.equal(research(newSave().station, BLUEPRINTS[2]), false);
    const before = idleRate(one, ORBITS[0]);
    assert.ok(research(s, BLUEPRINTS[2]));
    assert.ok(idleRate(one, ORBITS[0]) > before);
    const beam = researchCost(s, BLUEPRINTS[2]);
    assert.ok(beam > BLUEPRINTS[2].base);

    const cargo = commission(s, ORBITS[0]);
    const balance = field.balance;
    assert.equal(fillCommission(one, ORBITS[0]), cargo.reward);
    assert.equal(field.balance, balance - cargo.price);
    for(let i = 1; i < cargo.chains; i++)
        assert.equal(fillCommission(one, ORBITS[0], true), 0);

    assert.equal(fillCommission(one, ORBITS[0], true), cargo.reward);
    assert.equal(s.tickets, 6);
    assert.deepEqual((await decodeSave(await encodeSave(one))).station, s);
    assert.deepEqual(ascend(one).station, s);
    console.log("A month settled in one step agrees with 28 daily check-ins. Far Harbour opens at 28 survey days.");

}


{

    const save = newSave();
    Object.assign(save.fields.white, {earned: 900, balance: 770, drive: 2, pierce: 1});
    const old = {version: 5, fields: save.fields, active: "white", stars: 0};
    const loaded = await decodeSave(await encodeCode("anefk", old));
    assert.equal(loaded.fields.white.drive, 2);
    assert.equal(loaded.fields.white.balance, 770);

    const s = save.station;
    const encounter = () => createFlight(ORBITS[0], save.fields.white, random(15), s);
    assert.equal(beginHunt(encounter(), s), false);
    assert.ok(launchStation(save));
    assert.equal(s.alloy, 8);
    assert.equal(launchStation(save), false);
    const f = encounter();
    assert.ok(beginHunt(f, s));
    while(!f.hunt.result){

        advance(f, 1 / 60);
        if(!f.cooldown)
            dash(f, f.hunt.core.x, f.hunt.core.y);

    }

    assert.equal(f.hunt.result, "won");
    assert.ok(claimHunt(s, f.hunt));
    assert.equal(claimHunt(s, f.hunt), false);
    const patrol = encounter();
    assert.ok(beginHunt(patrol, s) && patrol.hunt.patrol, "patrols fill the time until the next bounty");
    patrol.hunt.result = "won";
    assert.ok(claimHunt(s, patrol.hunt));
    assert.equal(s.patrols, 1);
    assert.equal(s.cleared, 1);
    assert.equal(claimHunt(s, patrol.hunt), false);
    assert.equal(save.fields.white.balance, 770, "combat cannot mint orb harvests");
    s.relic = "wake";
    assert.equal(dashCooldown(save.fields.white, s), 3);
    voyage(s, 900);
    const leech = encounter();
    assert.ok(beginHunt(leech, s));
    leech.hunt.time = 4.5;
    const health = leech.hunt.core.hp;
    strikeGuardian(leech, true);
    moveGuardian(leech.hunt, 1.6);
    assert.ok(leech.hunt.core.hp < health && leech.hunt.core.hp < leech.hunt.hp);
    assert.equal(huntPhase(leech.hunt), "Tracking");

    leech.hunt.time = 8;
    leech.hunt.pulse = {x: 0, y: 0, age: 1.2, radius: 60};
    const seeker = {x: 60, y: 0};
    assert.ok(crossPulse(leech, seeker, true) > 0);
    assert.equal(crossPulse(leech, seeker, true), 0);
    const other = {x: 60, y: 0};
    crossPulse(leech, other, false);
    assert.ok(other.through >= 1);
    moveGuardian(leech.hunt, 45);
    assert.equal(leech.hunt.result, "escaped");
    assert.equal(claimHunt(s, leech.hunt), false);

    s.cleared = 2;
    voyage(s, 7200);
    const comet = encounter();
    beginHunt(comet, s);
    comet.hunt.time = 4;
    assert.equal(strikeGuardian(comet, true), 3 * (1 + save.fields.white.pierce + 3));

    save.fields.white.earned = 1e6;
    const shells = encounter();
    const tiers = new Set(Array.from({length: 200}, () => spawnOrb(shells).tier));
    assert.ok(tiers.has(3) && tiers.has(4));
    console.log("Guardian phases, pulse counters, bounty claims, ship equipment and rare shells passed.");

}
