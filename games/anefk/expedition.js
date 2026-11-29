import {ORBITS, speed, yieldBonus} from "./orbits.js";


export const LAUNCH = 155;
const HOUR = 3600;

// Cumulative survey hours. The last named destination is four weeks out.
const ROUTE = [
    [0, "Nearside Anchorage"], [0.25, "Glass Shoal"], [2, "Copper Wake"],
    [8, "Lantern Reef"], [24, "The Narrows"], [48, "Hollow Crown"],
    [84, "Viridian Belt"], [132, "Echo Sound"], [192, "Cinder Passage"],
    [264, "Night Orchard"], [360, "Pale Reach"], [504, "Meridian Gate"],
    [672, "Far Harbour"]
];

export const BLUEPRINTS = [
    {id: "forge", name: "Impact forge", effect: "+3 damage per guardian hit", sector: 0, base: 8},
    {id: "mill", name: "Orb refinery", effect: "+25% orb yield in every field", sector: 0, base: 8},
    {id: "hold", name: "Cargo hold", effect: "+40% unattended orb income", sector: 2, base: 18},
    {id: "battery", name: "Pulse battery", effect: "+4 guardian dash damage per level", sector: 4, base: 32},
    {id: "dredge", name: "Gravity dredge", effect: "+20% alloy from both orders", sector: 8, base: 160},
    {id: "prism", name: "Prism array", effect: "+50% yield from Geodes and Novas", sector: 10, base: 350}
];


export const RELICS = [
    {id: "wake", name: "Slipstream", kills: 1, effect: "25% shorter dash recharge"},
    {id: "echo", name: "Echo lens", kills: 3, effect: "Double orb rewards on dashes"},
    {id: "escort", name: "Escort", kills: 5, effect: "One extra ship on hunts"}
];


export function newStation(){

    return {launched: false, tickets: 1, chains: 0, travel: 0, alloy: 0, cleared: 0, patrols: 0, order: "survey", forge: 0, mill: 0, hold: 0, battery: 0, dredge: 0, prism: 0, relic: "none"};

}


export function sectorAt(seconds){

    const last = ROUTE.length - 1;
    const hours = seconds / HOUR;

    if(hours >= ROUTE[last][0])
        return last + Math.floor((hours - ROUTE[last][0]) / 168);

    return ROUTE.findIndex(([start]) => start > hours) - 1;

}


export function sector(index){

    if(index < ROUTE.length)
        return {name: ROUTE[index][1], start: ROUTE[index][0] * HOUR};

    const beyond = index - ROUTE.length + 1;
    return {name: "Deep space " + beyond, start: (672 + 168 * beyond) * HOUR};

}


export function researchCost(station, plan){

    return Math.ceil(plan.base * 1.65 ** station[plan.id]);

}


export function research(station, plan){

    const price = researchCost(station, plan);

    if(!station.launched || sectorAt(station.travel) < plan.sector || station.alloy < price)
        return false;

    station.alloy -= price;
    station[plan.id]++;
    return true;

}


export function launchStation(save){

    if(!save.station.launched && (save.fields.white.earned >= LAUNCH || save.stars > 0)){

        save.station.launched = true;
        save.station.alloy += 8;
        return true;

    }

    return false;

}


export function surveyRate(station){

    return station.order === "survey" ? 1 : 0.6;

}


export function alloyRate(station, index = sectorAt(station.travel)){

    return (4 + index * 1.5) * (1 + station.dredge * 0.2) * (station.order === "salvage" ? 2.5 : 1);

}


// Split at sector boundaries so a week away pays the same as many short trips.
export function voyage(station, seconds){

    if(!station.launched)
        return;

    station.tickets = Math.min(8, station.tickets + seconds / 10800);
    const rate = surveyRate(station);

    while(seconds > 0){

        const index = sectorAt(station.travel);
        const next = sector(index + 1).start;
        const until = (next - station.travel) / rate;
        const span = Math.min(seconds, until);
        station.alloy += span * alloyRate(station, index) / HOUR;
        station.travel = span >= until ? next : station.travel + span * rate;
        seconds -= span;

    }

}


export function idleRate(save, orbit){

    const field = save.fields[orbit.id];
    return 0.18 * (speed(field, save.stars) / 65) * (1 + field.wing) *
        (1 + field.pierce * 0.45) * orbit.shell * yieldBonus(field, save.station) * (1 + 0.4 * save.station.hold);

}


// New fields earn only for the part of the absence after their discovery.
export function settleAway(save, seconds){

    let available = seconds;
    let total = 0;
    const white = save.fields.white;
    const launchDelay = save.station.launched || save.stars ? 0 : Math.max(0, LAUNCH - white.earned) / idleRate(save, ORBITS[0]);

    for(const [i, orbit] of ORBITS.entries()){

        const field = save.fields[orbit.id];
        const rate = idleRate(save, orbit);
        const next = ORBITS[i + 1];
        const delay = next ? Math.max(0, next.unlock - field.earned) / rate : 0;
        const amount = rate * available;
        field.balance += amount;
        field.earned += amount;
        total += amount;
        available = Math.max(0, available - delay);

    }

    launchStation(save);
    voyage(save.station, Math.max(0, seconds - launchDelay));
    return total;

}


export function duration(seconds){

    if(seconds < 60)
        return Math.ceil(seconds) + "s";

    if(seconds < HOUR)
        return Math.ceil(seconds / 60) + "m";

    if(seconds < 24 * HOUR)
        return Math.round(seconds / HOUR * 10) / 10 + "h";

    return Math.round(seconds / (24 * HOUR) * 10) / 10 + "d";

}

export function commission(station, orbit){

    const index = sectorAt(station.travel);
    return {price: Math.ceil(650 * orbit.scale * (index + 1) ** 2), chains: Math.min(6, 2 + index), reward: 4 + 2 * index};

}


// Pay in cargo or demonstrate the requested number of multi-hit dashes.
export function fillCommission(save, orbit, byDash = false){

    const station = save.station;

    if(!station.launched || station.tickets < 1)
        return 0;

    const job = commission(station, orbit);
    const field = save.fields[orbit.id];

    if(byDash){

        station.chains++;

        if(station.chains < job.chains)
            return 0;

    }
    else{

        if(field.balance < job.price)
            return 0;

        field.balance -= job.price;

    }

    station.tickets--;
    station.chains = 0;
    station.alloy += job.reward;
    return job.reward;

}
