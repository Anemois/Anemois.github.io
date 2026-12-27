import {CARDS} from "./cards.js";
import {isSelfCast} from "./card-fx.js";
import {STEP_HOME, FOLLOW, STRIKE_HOLD} from "./fighter-motion.js";
import {foeTiming} from "./foe-motion.js";

// Convert one already-resolved action into presentation beats. Events inside a
// beat keep rules order. Damage, recoil and sound all run on the contact beat.
const SKILL_ART = {bloom: "thousand", iaido: "moon", crash: "avalanche", nova: "finale"};
const START = new Set(["play", "echo", "skill", "act"]);
const STOP = new Set(["turn", "endTurn", "won", "lost", "pause"]);
const HERO_BEAT = {windup: .30, flight: .215, repeatFlight: .155};
const HOLD = {hit: .10, death: .16, summon: .20, pause: .12, turn: .10, endTurn: .35,
    overheat: .2, enrage: .5, interrupt: .22, gift: .08, sweet: .08, won: 1.3, lost: 1.6};

function isContact(e, opener){
    if(opener.type === "act")
        return e.type === "hit" && e.who === "hero" && e.kind === "attack";
    if(e.who === "hero")
        return false;
    return e.type === "status" || (e.type === "hit" && (e.kind === "hit" || e.kind === opener.id));
}

function actionBeats(opener, outcomes, push, hero){
    const enemy = opener.type === "act";
    const skill = opener.type === "skill";
    const id = skill ? SKILL_ART[opener.id] : opener.id;
    const windsUp = !enemy || opener.attack;
    const timing = enemy ? foeTiming(opener.foeId ?? opener.boss) : HERO_BEAT;
    // Give interruptible spells the same anticipation and recovery as
    // attacks, without sending a projectile at the heroine.
    const fullBeat = windsUp || opener.index || opener.silence || opener.gather || opener.pressure || opener.ward;
    let windup = fullBeat ? timing.windup : .10;
    if(!enemy && hero?.melee && CARDS[id]?.hero === hero.id) windup = .215;
    if(!enemy && isSelfCast(id)) windup = .19;
    opener.windup = windup;
    if(skill) opener.intro = .72;
    if(opener.boss) opener.intro = .70;
    push([opener], windup + (opener.intro ?? 0));

    let stroke = 0;
    let hits = new Set();
    let targets = new Set();
    let group = [];
    function flush(last = false){
        const repeat = stroke > 0;
        if(!repeat && opener.target != null && !targets.size)
            targets.add(opener.target);
        const melee = !enemy && hero?.melee && CARDS[id]?.hero === hero.id && targets.size > 0 && !isSelfCast(id);
        const firstFlight = melee ? .34 : skill ? .28 : timing.flight;
        const flight = repeat ? timing.repeatFlight : firstFlight;
        if(windsUp){

            // The first dash begins with the sword sheathed. The slice starts
            // with the draw, on the same clock as contact and the speed toggle.
            const draw = melee && !repeat ? flight * .42 : 0;
            push([{type: "release", id, boss: opener.boss, skill: skill ? opener.id : null, enemy: enemy ? opener.who : null, targets: [...targets], flight, repeat, last, melee}], draw || flight);
            if(draw)
                push([{type: "unsheathe", id, flight: flight - draw}], flight - draw);

        }
        let hold = last ? FOLLOW : .14;
        if(enemy)
            hold = fullBeat ? (last ? timing.recovery : .11) : .08;
        else if(!last || repeat){

            // Alternate the numbers on repeated strikes. Leave passive
            // damage and simultaneous hits on different foes centred.
            for(const e of group)
                if(e.type === "hit" && e.card)
                    e.side = stroke % 2 ? 1 : -1;

        }
        push(group, melee && last ? STRIKE_HOLD + STEP_HOME : hold);
        stroke++;
        hits.clear();
        targets.clear();
        group = [];
    }

    for(const e of outcomes){
        if(isContact(e, opener)){
            // A sweep lands on several foes together. A repeated hit, or a
            // new random star, gets a fresh stroke and a fresh release.
            if(e.type === "hit" && (hits.has(e.who) || (id === "star" && hits.size)))
                flush();
            // Space the contacts by the announced attack. A lethal hit or
            // Ice Mirror can end it before the extra strike ever lands.
            if(enemy && opener.total > 1)
                e.volley = {index: stroke, total: opener.total, reprise: stroke === opener.hits};
            if(!enemy && (e.type === "hit" || !targets.has(e.who)))
                e.card = id;
            if(e.type === "hit")
                hits.add(e.who);
            targets.add(e.who);
        }
        group.push(e);
    }
    flush(true);
}

export function createPlayback(show, hero){
    const beats = [];
    let index = 0;
    let left = 0;
    function push(events, hold){
        beats.push({events, hold});
    }
    function enqueue(events){
        let i = 0;
        while(i < events.length){
            const first = events[i++];
            if(START.has(first.type)){
                const start = i;
                while(i < events.length && !START.has(events[i].type) && !STOP.has(events[i].type))
                    i++;
                actionBeats(first, events.slice(start, i), push, hero);
            }
            else
                push([first], HOLD[first.type] ?? 0);
        }
    }
    function advance(dt){
        left -= dt;
        while(index < beats.length && left <= 0){
            const beat = beats[index++];
            for(const e of beat.events)
                show(e, -left);
            left += beat.hold;
        }
        if(index === beats.length){
            index = beats.length = 0;
            left = Math.max(0, left);
            return left === 0;
        }
        return false;
    }
    return {enqueue, advance};
}
