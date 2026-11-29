import {sector, sectorAt} from "./expedition.js";


const GUARDIANS = [
    {name: "Glass Warden", hint: "Dash through its shield, or strike when the gold ring opens.", colour: "#ffc67f"},
    {name: "Tide Leech", hint: "Dash during its green pulse to interrupt the repair.", colour: "#8af5ce"},
    {name: "Red Comet", hint: "Lead its sweeping turns. A dash during its flare deals triple damage.", colour: "#ff9da5"}
];


export function contract(rank){

    const type = rank % GUARDIANS.length;
    return {...GUARDIANS[type], type, rank, sector: sector(rank).name,
        hp: Math.round(18 * (1 + rank * 1.15) ** 2.05), bounty: 12 + rank * 9};

}


export function nextHunt(station){

    if(station.cleared <= sectorAt(station.travel))
        return {...contract(station.cleared), patrol: false};

    const rank = station.patrols;
    const job = contract(rank);
    return {...job, patrol: true, sector: "Patrol " + (rank + 1),
        hp: Math.ceil(job.hp * 1.35), bounty: 3 + Math.floor(Math.sqrt(rank))};

}


export function beginHunt(flight, station){

    if(!station.launched)
        return false;

    const job = nextHunt(station);
    const core = {x: 354, y: 178, hp: job.hp, max: job.hp, r: 18, flash: 0};
    flight.hunt = {...job, core, time: 0, pulse: null, disrupted: false, result: ""};
    flight.orbs = [core];
    return true;

}


export function huntPhase(hunt){

    const beat = hunt.time % 6;

    if(hunt.type === 0)
        return beat < 3 ? "Shielded" : "Exposed";

    if(hunt.type === 1)
        return hunt.disrupted ? "Interrupted" : beat >= 4 ? "Repairing" : "Tracking";

    return beat >= 3.5 ? "Flaring" : "Cruising";

}


export function moveGuardian(hunt, dt){

    const before = hunt.time;
    hunt.time += dt;
    const core = hunt.core;

    if(Math.floor(hunt.time / 6) > Math.floor(before / 6)){

        if(hunt.type === 1 && !hunt.disrupted)
            core.hp = Math.min(core.max, core.hp + Math.ceil(core.max * 0.09));

        hunt.disrupted = false;

    }

    const rate = [0.34, 0.48, 0.95][hunt.type];
    core.x = 320 + Math.sin(hunt.time * rate) * (hunt.type === 2 ? 145 : 80);
    core.y = 176 + Math.cos(hunt.time * rate * 1.6) * 55;

    // The pulse starts at the guardian's position and expands from there.
    if(Math.floor(hunt.time / 8) > Math.floor(before / 8))
        hunt.pulse = {x: core.x, y: core.y, age: 0, radius: 0};

    if(hunt.pulse){

        hunt.pulse.age += dt;
        hunt.pulse.radius = Math.max(0, hunt.pulse.age - 0.8) * 150;

        if(hunt.pulse.age >= 3)
            hunt.pulse = null;

    }

    if(hunt.time >= 45)
        hunt.result = "escaped";

}


export function strikeGuardian(flight, rushing){

    const {hunt, field, station} = flight;
    const phase = huntPhase(hunt);
    let damage = 1 + field.pierce + 3 * station.forge;

    if(rushing){

        damage += 3 + field.coil + 4 * station.battery;

        if(phase === "Repairing")
            hunt.disrupted = true;

        if(phase === "Flaring")
            damage *= 3;

    }
    else if(phase === "Shielded")
        damage = Math.max(1, Math.floor(damage / 4));

    hunt.core.hp = Math.max(0, hunt.core.hp - damage);

    if(!hunt.core.hp)
        hunt.result = "won";

    return damage;

}


export function claimHunt(station, hunt){

    const record = hunt.patrol ? "patrols" : "cleared";

    if(hunt.result !== "won" || station[record] !== hunt.rank)
        return false;

    station[record]++;
    station.alloy += hunt.bounty;
    return true;

}

export function crossPulse(flight, seeker, rushing){

    const {hunt} = flight;
    const wave = hunt.pulse;

    if(!wave || wave === seeker.lastPulse || wave.age < 0.8)
        return 0;

    if(Math.abs(Math.hypot(seeker.x - wave.x, seeker.y - wave.y) - wave.radius) > 9)
        return 0;

    seeker.lastPulse = wave;

    if(!rushing){

        seeker.through = 1.1;
        seeker.target = null;
        return 0;

    }

    const damage = Math.ceil(hunt.hp * 0.08) + flight.field.coil;
    hunt.core.hp = Math.max(0, hunt.core.hp - damage);

    if(!hunt.core.hp)
        hunt.result = "won";

    return damage;

}
