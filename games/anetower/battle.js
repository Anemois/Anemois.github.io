// One battle: the rules only, no drawing. Everything is decided with the
// battle's own seeded generator (b.seed), so the same seed and the same
// plays give the same fight. Actions push events to b.events (hits, blocks,
// draws...), which the view takes to animate.
//
//   const b = createBattle({hero, hp, maxHp, deck, charms, foes, seed});
//   play(b, uid, foeKey); useSkill(b, foeKey); useSweet(b, id, foeKey);
//   endTurn(b)             (or step it: endPlayerTurn, foeTurn per key, foesDone)
//   b.phase: "player", "foes", "won" or "lost"

import {cardDef, needsTarget} from "./cards.js";
import {REPRISE} from "./difficulty.js";
import {FOES} from "./foes.js";
import {HERO} from "./heroines.js";
import {int, pick, weighted, shuffle} from "./rng.js";

export const HAND_MAX = 10;
export const MAX_FOES = 5;
export const OVERHEAT = 10;

const DRAW = 5;
const ENERGY = 3;
const BURN = 3;
const DEBUFFS = ["weak", "vuln", "frail"];


export function createBattle({hero, hp, maxHp, deck, charms = [], foes, seed, difficulty = 1}){

    const b = {
        seed, difficulty,
        turn: 0,
        phase: "player",
        events: [],
        charms,
        hero: {
            key: "hero", id: hero, hp, maxHp, block: 0, energy: 0,
            maxEnergy: ENERGY + ["crown", "hourglass", "mic"].filter(id => charms.includes(id)).length,
            st: {}, powers: {}, combo: 0, heat: 0, skillLeft: 0, echo: 0,
            sharp: 0,       // Iaido's extra damage per Combo, grown by each Flash
            focusDone: false, ribbon: charms.includes("ribbon")
        },
        foes: [],
        draw: deck.map(card => ({...card})),
        hand: [],
        held: null,
        discard: [],
        exhaust: [],
        nextKey: 1,
        nextUid: 1 + Math.max(0, ...deck.map(card => card.uid)),
        stats: {dealt: 0, taken: 0}
    };

    shuffle(b, b.draw);

    // innate cards go on top (the end of the list is the top)
    b.draw.sort((x, y) => Boolean(cardDef(x).innate) - Boolean(cardDef(y).innate));

    for(const id of foes)
        addFoe(b, id);

    startCharms(b);
    pickIntents(b);
    startTurn(b);

    return b;

}


const has = (b, charm) => b.charms.includes(charm);

const emit = (b, type, data = {}) => b.events.push({type, ...data});

export const alive = b => b.foes.filter(f => f.hp > 0);

export const foeByKey = (b, key) => b.foes.find(f => f.key === key && f.hp > 0) ?? null;


function addFoe(b, id, minion = false){

    const data = FOES[id];
    const hp = int(b, data.hp[0], data.hp[1]);
    const foe = {
        key: b.nextKey++, id, name: data.name, hp, maxHp: hp, block: 0, st: {},
        intent: null, reprise: null, attacks: 0, history: [], turns: 0, halved: false, minion,
        boss: Boolean(data.boss), elite: Boolean(data.elite)
    };

    b.foes.push(foe);

    return foe;

}


// at the start of a fight: what the charms do
function startCharms(b){

    const h = b.hero;

    if(has(b, "scarf"))
        gainBlock(b, h, 8);

    if(has(b, "globe"))
        gainBlock(b, h, 12);

    if(has(b, "hairpin"))
        addStatus(b, h, "strength", 1);

    if(has(b, "slippers"))
        addStatus(b, h, "dexterity", 1);

    if(has(b, "lighter"))
        addHeat(b, 4);

    if(has(b, "vial"))
        for(const foe of alive(b))
            applyPoison(b, foe, 3);

    if(has(b, "mic")){

        for(let i = 0; i < 2; i++)
            b.draw.splice(int(b, 0, b.draw.length), 0, {uid: b.nextUid++, id: "dizzy", up: false});

    }

}


/* ---------------- Numbers ---------------- */

// attack damage before block: Strength, then Weak on the attacker and
// Vulnerable on the defender
export function attackDamage(from, to, base){

    let damage = base + (from.st.strength ?? 0);

    if(from.st.weak)
        damage *= 0.75;

    if(to?.st.vuln)
        damage *= 1.5;

    return Math.max(0, Math.floor(damage));

}


function blockFrom(h, base){

    let block = base + (h.st.dexterity ?? 0);

    if(h.st.frail)
        block *= 0.75;

    return Math.max(0, Math.floor(block));

}


// the card text's live numbers (cards.js cardText)
export function preview(b){

    const h = b.hero;

    return {
        attack: base => attackDamage(h, null, base),
        block: base => blockFrom(h, base),
        value: {block: h.block, heat: h.heat, combo: h.combo}
    };

}


/* ---------------- Changes ---------------- */

function gainBlock(b, who, amount){

    if(amount <= 0)
        return;

    who.block += amount;
    emit(b, "block", {who: who.key, amount});

}


function addStatus(b, who, status, amount){

    who.st[status] = (who.st[status] ?? 0) + amount;
    emit(b, "status", {who: who.key, status, amount, value: who.st[status]});

}


function applyPoison(b, foe, amount){

    addStatus(b, foe, "poison", amount + (b.hero.powers.pollen ?? 0));

}


function addHeat(b, amount){

    const h = b.hero;
    const before = h.heat;

    h.heat = Math.max(0, h.heat + amount);

    if(h.heat !== before)
        emit(b, "heat", {amount: h.heat - before});

}


function addCombo(b, amount){

    const h = b.hero;

    h.combo += amount;
    emit(b, "combo", {amount});

    if(h.powers.focus && !h.focusDone && h.combo >= 4){

        h.focusDone = true;
        h.energy += h.powers.focus;
        emit(b, "energy", {amount: h.powers.focus});

    }

}


function heal(b, who, amount){

    const healed = Math.min(amount, who.maxHp - who.hp);

    if(healed > 0){

        who.hp += healed;
        emit(b, "heal", {who: who.key, amount: healed});

    }

}


// Record what this hit stopped before another action can change the intent.
// Poison has its own cue when it ticks. A phase change speaks for itself.
function stoppedByHit(b, foe, lost){

    if(!lost || b.phase !== "player" || !(foe.elite || foe.boss) || pendingMove(foe)?.dmg === undefined)
        return;

    if(lost === foe.hp)
        return "attack";

    if(repriseAfterPoison(foe) > 0 && lost >= foe.reprise &&
        pendingMove(foe, lost + (foe.st.poison ?? 0))?.dmg !== undefined)
        return "reprise";

}


// damage that goes through block
function hurt(b, who, amount, kind = "hit"){

    if(who.hp <= 0)
        return 0;

    const blocked = Math.min(who.block, amount);
    const lost = Math.min(who.hp, amount - blocked);
    let stopped = stoppedByHit(b, who, lost);

    who.block -= blocked;
    who.hp -= lost;

    // Only a hit that spends the last Block can vent the hammer. Simply
    // letting the shield expire at the start of the foe's turn won't do it.
    if(who.intent === "hammer" && blocked && !who.block && who.hp > 0 && b.phase === "player"){

        who.intent = "vented";
        if(pendingMove(who))
            stopped = "pressure";

    }

    emit(b, "hit", {who: who.key, amount: lost, blocked, kind, stopped});
    countDamage(b, who, lost);
    afterHit(b, who);

    return lost;

}


// HP lost straight away: poison, overheating, curses
function loseHp(b, who, amount, kind){

    if(who.hp <= 0 || amount <= 0)
        return;

    const lost = Math.min(who.hp, amount);

    who.hp -= lost;
    emit(b, "hit", {who: who.key, amount: lost, blocked: 0, kind});
    countDamage(b, who, lost);
    afterHit(b, who);

}


function countDamage(b, who, lost){

    if(who === b.hero)
        b.stats.taken += lost;
    else{

        b.stats.dealt += lost;

        // Count direct damage now. Poison only counts when it ticks before
        // the move, since Bloom can still spend it. Mirror hits are too late.
        if(b.phase === "player" && who.reprise > 0)
            who.reprise = Math.max(0, who.reprise - lost);

    }

}


function halfMove(foe, hp){

    if(!foe.halved && hp < foe.maxHp / 2)
        return FOES[foe.id].ai.half;

}


function afterHit(b, who){

    if(who === b.hero){

        if(who.hp <= 0)
            finish(b, "lost");

        return;

    }

    if(who.hp <= 0){

        who.block = 0;
        emit(b, "death", {who: who.key, boss: who.boss});

        // a boss's helpers flee with it
        if(who.boss){

            for(const foe of alive(b).filter(f => f.minion)){

                foe.hp = 0;
                emit(b, "death", {who: foe.key, fled: true});

            }

        }

        if(!alive(b).length)
            finish(b, "won");

        return;

    }

    const half = halfMove(who, who.hp);

    if(half){

        who.halved = true;
        who.intent = half;
        emit(b, "enrage", {who: who.key});

    }

}


function finish(b, outcome){

    if(b.phase === "won" || b.phase === "lost")
        return;

    b.phase = outcome;
    emit(b, outcome);

}


const over = b => b.phase === "won" || b.phase === "lost";


// the heroine's attack on one foe (Strength, Weak, Vulnerable, Thorns)
function strike(b, foe, base){

    if(foe.hp <= 0)
        return;

    hurt(b, foe, attackDamage(b.hero, foe, base));

    if(foe.st.thorns && b.hero.hp > 0)
        hurt(b, b.hero, foe.st.thorns, "thorns");

}


// damage that is not an attack (Skills, Thousand Cuts, Ice Mirror, sweets):
// only Vulnerable changes it
const zapDamage = (foe, amount) => Math.floor(amount * (foe.st.vuln ? 1.5 : 1));


function zap(b, foe, amount, kind = "skill"){

    if(foe.hp <= 0)
        return;

    hurt(b, foe, zapDamage(foe, amount), kind);

    // Only the heroine's own Skill counts. A killing blow or a phase
    // change from this hit has priority over interrupting Silence.
    if(foe.hp > 0 && foe.intent === "silence" && kind === HERO[b.hero.id].skill.id)
        foe.intent = "hush";

}


/* ---------------- Cards ---------------- */

function drawCards(b, count){

    for(let i = 0; i < count; i++){

        if(b.hand.length >= HAND_MAX)
            return;

        if(!b.draw.length){

            if(!b.discard.length)
                return;

            b.draw = shuffle(b, b.discard);
            b.discard = [];
            emit(b, "shuffle");

        }

        const card = b.draw.pop();

        b.hand.push(card);
        emit(b, "draw", {uid: card.uid});

    }

}


function addToHand(b, id){

    const card = {uid: b.nextUid++, id, up: false};

    if(b.hand.length < HAND_MAX){

        b.hand.push(card);
        emit(b, "draw", {uid: card.uid, made: true});

    }
    else
        b.discard.push(card);

}


export const costOf = (b, def) => def.cost;


// why a card can't be played now, or null when it can
export function blocked(b, card){

    const def = cardDef(card);

    if(b.phase !== "player")
        return "Wait for your turn";

    if(def.unplayable)
        return "This card can't be played";

    if(costOf(b, def) > b.hero.energy)
        return "Not enough energy";

    return null;

}


// While the Colossus builds pressure, one unplayed Attack can stay in
// hand for the hammer. Picking it costs no Energy and reveals no draws.
export function holdOptions(b){

    if(b.phase !== "player" || !b.foes.some(foe => foe.intent && pendingMove(foe)?.pressure))
        return [];

    return b.hand.filter(card => {

        const def = cardDef(card);

        return def.type === "attack" && !def.ethereal;

    });

}


export function cycleHold(b){

    const options = holdOptions(b);

    if(!options.length)
        return false;

    const index = options.findIndex(card => card.uid === b.held);

    b.held = options[index + 1]?.uid ?? null;
    return true;

}


// plays the card with this uid at a foe (when it needs one); false if it can't
export function play(b, uid, foeKey = null){

    const index = b.hand.findIndex(card => card.uid === uid);

    if(index < 0 || blocked(b, b.hand[index]))
        return false;

    const card = b.hand[index];
    const def = cardDef(card);
    let target = null;

    if(needsTarget(def)){

        target = foeByKey(b, foeKey) ?? (alive(b).length === 1 ? alive(b)[0] : null);

        if(!target)
            return false;

    }

    b.hero.energy -= costOf(b, def);
    b.hand.splice(index, 1);
    if(b.held === uid)
        b.held = null;
    emit(b, "play", {uid, id: card.id, kind: def.type, target: target?.key ?? null});

    // an Encore waiting from before this card: it goes off twice
    const twice = b.hero.echo > 0;

    if(twice)
        b.hero.echo--;

    resolveCard(b, def, target);

    if(twice && !over(b)){

        const repeatTarget = target?.hp > 0 ? target : needsTarget(def) ? alive(b)[0] : null;
        emit(b, "echo", {id: card.id, target: repeatTarget?.key ?? null});
        resolveCard(b, def, repeatTarget);

    }

    if(def.type !== "power")
        (def.exhaust ? b.exhaust : b.discard).push(card);

    if(def.exhaust)
        emit(b, "exhaust", {uid});

    return true;

}


function resolveCard(b, def, target){

    const h = b.hero;
    const bonus = def.type === "attack" && h.ribbon ? 8 : 0;

    if(def.type === "attack"){

        h.ribbon = false;
        addCombo(b, 1);

        if(h.powers.cuts)
            for(const foe of alive(b))
                zap(b, foe, h.powers.cuts, "cuts");

    }

    runOps(b, def.do, target, bonus);

}


function runOps(b, ops, target, bonus = 0){

    for(const op of ops){

        if(over(b))
            return;

        runOp(b, op, target, bonus);

    }

}


function runOp(b, op, target, bonus){

    const h = b.hero;
    const targets = () => op.all ? alive(b) : target?.hp > 0 ? [target] : [];

    if(op.dmg !== undefined){

        for(let i = 0; i < (op.times ?? 1) && !over(b); i++){

            const hit = op.random ? [pick(b, alive(b))] : targets();

            for(const foe of hit){

                strike(b, foe, op.dmg + bonus);

                if(op.hitPoison && foe.hp > 0)
                    applyPoison(b, foe, op.hitPoison);

            }

        }

    }
    else if(op.block !== undefined)
        gainBlock(b, h, blockFrom(h, op.block));
    else if(op.poison !== undefined)
        targets().forEach(foe => applyPoison(b, foe, op.poison));
    else if(op.weak !== undefined)
        targets().forEach(foe => addStatus(b, foe, "weak", op.weak));
    else if(op.vuln !== undefined)
        targets().forEach(foe => addStatus(b, foe, "vuln", op.vuln));
    else if(op.draw !== undefined)
        drawCards(b, op.draw);
    else if(op.energy !== undefined){

        h.energy += op.energy;
        emit(b, "energy", {amount: op.energy});

    }
    else if(op.heal !== undefined)
        heal(b, h, op.heal);
    else if(op.loseHp !== undefined)
        loseHp(b, h, op.loseHp, "self");
    else if(op.str !== undefined)
        addStatus(b, h, "strength", op.str);
    else if(op.dex !== undefined)
        addStatus(b, h, "dexterity", op.dex);
    else if(op.heat !== undefined)
        addHeat(b, op.heat);
    else if(op.combo !== undefined)
        addCombo(b, op.combo);
    else if(op.dmgBlock !== undefined)
        targets().forEach(foe => strike(b, foe, h.block * op.dmgBlock));
    else if(op.dmgHeat !== undefined)
        targets().forEach(foe => strike(b, foe, h.heat * op.dmgHeat));
    else if(op.dmgCombo !== undefined)
        targets().forEach(foe => strike(b, foe, h.combo * op.dmgCombo));
    else if(op.blockCombo !== undefined)
        gainBlock(b, h, blockFrom(h, h.combo * op.blockCombo));
    else if(op.blockPoison !== undefined)
        gainBlock(b, h, blockFrom(h, (target?.st.poison ?? 0) * op.blockPoison));
    else if(op.multPoison !== undefined){

        for(const foe of targets())
            if(foe.st.poison)
                addStatus(b, foe, "poison", foe.st.poison * (op.multPoison - 1));

    }
    else if(op.doubleBlock !== undefined)
        gainBlock(b, h, h.block);
    else if(op.add !== undefined){

        for(let i = 0; i < op.n; i++)
            addToHand(b, op.add);

    }
    else if(op.power !== undefined){

        h.powers[op.power] = (h.powers[op.power] ?? 0) + op.n;
        emit(b, "power", {id: op.power});

    }
    else if(op.skill !== undefined){

        h.skillLeft += op.skill;
        emit(b, "skillReady");

    }
    else if(op.echo !== undefined)
        h.echo += op.echo;
    else if(op.ifHeat !== undefined){

        if(h.heat >= op.ifHeat)
            runOps(b, op.do, target, bonus);

    }
    else if(op.ifCombo !== undefined){

        if(h.combo >= op.ifCombo)
            runOps(b, op.do, target, bonus);

    }
    else if(op.ifBlock !== undefined){

        if(h.block >= op.ifBlock)
            runOps(b, op.do, target, bonus);

    }
    else if(op.ifPoisoned !== undefined){

        if(target?.st.poison)
            runOps(b, op.do, target, bonus);

    }

}


/* ---------------- Skill ---------------- */

const bloomCost = poison => Math.ceil(poison / 2);


// Both the live battle and the plates during playback use the strongest
// living stack. A summon may not have appeared on screen yet.
export function bloomGauge(foes){

    let value = 0;

    for(const foe of foes)
        if(foe?.hp > 0 && foe.st.poison > value)
            value = foe.st.poison;

    return value;

}


// where the heroine's Skill stands: its gauge, and whether it can go now
export function skillState(b){

    const h = b.hero;
    const skill = HERO[h.id].skill;
    let value = 0;
    let target = false;
    let valid = () => true;
    let note = "";

    if(skill.id === "bloom"){

        value = bloomGauge(b.foes);
        note = "The gauge shows the highest Poison among living enemies.";
        target = !h.powers.overgrowth;
        valid = foe => (foe.st.poison ?? 0) >= skill.need;

    }
    else if(skill.id === "iaido"){

        value = h.combo;
        note = `Now ${iaidoPer(h, skill)} damage per Combo`;

    }
    else if(skill.id === "crash"){

        value = h.block;
        target = !h.powers.dust;

    }
    else if(skill.id === "nova")
        value = h.heat;

    const ready = b.phase === "player" && h.skillLeft > 0 && value >= skill.need;
    const targets = ready ? alive(b).filter(valid) : [];

    // Bloom may have just one valid target even with several foes alive.
    // The preview and the Q key must agree on whether to start aiming.
    return {
        ...skill, value, target, valid, note, left: h.skillLeft, ready,
        aim: target && targets.length > 1, key: targets[0]?.key
    };

}


// Measure the cast before Poison, enemy attacks and the next turn change
// the gauge again. Don't guess a target when the player needs to aim.
export function skillOutlook(b, skill = skillState(b), key = skill.aim ? null : skill.key){

    if(!skill.ready || (skill.target && key == null))
        return null;

    let damage, gauge, finisher, poison, crash;
    const result = turnOutlook(b, next => {

        if(!useSkill(next, key))
            return false;

        damage = next.stats.dealt - b.stats.dealt;
        gauge = skillState(next).value;
        finisher = next.phase === "won";

        // Another foe can supply the gauge after Bloom spends this stack.
        if(skill.aim && skill.id === "bloom")
            poison = foeByKey(next, key)?.st.poison ?? null;

        // Capture the target's Block on contact. The turn forecast counts
        // Shiro's own Block, and the foe sheds its shield before acting.
        if(skill.aim && skill.id === "crash"){

            const hit = next.events.find(e => e.kind === "crash" && e.who === key);

            crash = {blocked: hit.blocked, defeated: !foeByKey(next, key), stopsReprise: hit.stopped === "reprise"};

        }

        return true;

    });

    if(poison !== undefined)
        result.poison = poison;
    if(crash)
        result.crash = crash;

    return result && {...result, damage, gauge, finisher};

}


// A card can both charge Iaido and refund the Energy that dims Full Moon.
// Play the pair on a copy. Never guess a target or reveal a random hit.
export function iaidoOutlook(b, card){

    if(b.hero.id !== "akane" || blocked(b, card))
        return null;

    const def = cardDef(card);

    if(!b.hero.skillLeft && !def.do.some(op => op.skill))
        return null;
    if(def.type !== "attack" && !def.do.some(op => op.combo || op.skill || op.power === "mastery"))
        return null;
    if((needsTarget(def) || def.do.some(op => op.random)) && alive(b).length > 1)
        return null;

    const next = structuredClone({...b, events: []});

    if(!play(next, card.uid))
        return null;

    const {combo, energy, focusDone} = next.hero;
    const focus = focusDone && !b.hero.focusDone ? next.hero.powers.focus : 0;
    const dealt = next.stats.dealt;

    if(!useSkill(next))
        return null;

    const damage = next.stats.dealt - dealt;
    const result = {combo, energy, focus, damage, won: next.phase === "won"};
    const boss = next.foes[0];

    if(!result.won && boss.id === "empress")
        result.next = intentOf(next, boss)?.next;

    return result;

}


// Iaido's damage per Combo: the base, Iai Mastery, and what earlier Flashes added
function iaidoPer(h, skill){

    return skill.per + (h.powers.mastery ?? 0) + h.sharp;

}


export function useSkill(b, foeKey = null){

    const h = b.hero;
    const skill = skillState(b);

    if(!skill.ready)
        return false;

    const target = foeByKey(b, foeKey);

    if(skill.target && !(target && skill.valid(target)))
        return false;

    h.skillLeft--;
    emit(b, "skill", {id: skill.id, target: target?.key ?? null});

    if(skill.id === "bloom"){

        const victims = skill.target ? [target] : alive(b).filter(skill.valid);

        for(const foe of victims){

            const poison = foe.st.poison;

            zap(b, foe, poison * skill.mult, "bloom");

            if(!h.powers.lotus && foe.hp > 0)
                addStatus(b, foe, "poison", -bloomCost(poison));

        }

    }
    else if(skill.id === "iaido"){

        const damage = h.combo * iaidoPer(h, skill);

        for(const foe of alive(b))
            zap(b, foe, damage, "iaido");

        h.combo = 0;
        h.sharp += skill.sharpen;

    }
    else if(skill.id === "crash"){

        const damage = Math.floor(h.block * skill.mult);

        for(const foe of skill.target ? [target] : alive(b))
            zap(b, foe, damage, "crash");

        if(!h.powers.zero){

            h.block = Math.floor(h.block / 2);
            emit(b, "unblock", {who: h.key, remaining: h.block});

        }

    }
    else if(skill.id === "nova"){

        const damage = h.heat * skill.mult;

        for(const foe of alive(b))
            zap(b, foe, damage, "nova");

        h.heat = h.powers.sun ? Math.floor(h.heat / 2) : 0;

    }

    if(!over(b)){

        drawCards(b, (has(b, "locket") ? 1 : 0) + (h.powers.crowd ?? 0));

    }

    return true;

}


/* ---------------- Sweets ---------------- */

// one sweet; the run takes it out of its pocket when this says true
export function useSweet(b, id, foeKey = null){

    const h = b.hero;
    const foe = foeByKey(b, foeKey);

    if(b.phase !== "player")
        return false;

    if((id === "soda" || id === "macaron") && !foe)
        return false;

    emit(b, "sweet", {id});

    if(id === "milk")
        heal(b, h, Math.floor(h.maxHp * 0.2));
    else if(id === "soda")
        zap(b, foe, 20, "soda");
    else if(id === "parfait")
        gainBlock(b, h, 12);
    else if(id === "boba"){

        h.energy += 2;
        emit(b, "energy", {amount: 2});

    }
    else if(id === "candy")
        drawCards(b, 3);
    else if(id === "macaron")
        applyPoison(b, foe, 7);
    else if(id === "matcha"){

        for(const f of alive(b)){

            addStatus(b, f, "weak", 2);
            addStatus(b, f, "vuln", 2);

        }

    }
    else if(id === "choco")
        addStatus(b, h, "strength", 2);

    return true;

}


/* ---------------- Turns ---------------- */

// Deal normally first. Removing the held card before a reshuffle would
// change the seed and the rest of the hand. If we drew it, refill its slot.
function dealHand(b){

    drawCards(b, DRAW + (has(b, "wings") ? 1 : 0) + (b.turn === 1 && has(b, "bell") ? 2 : 0));

    if(b.held === null)
        return;

    for(const pile of [b.hand, b.draw, b.discard]){

        const index = pile.findIndex(card => card.uid === b.held);
        if(index < 0)
            continue;

        const [card] = pile.splice(index, 1);

        b.hand.unshift(card);
        if(pile === b.hand)
            drawCards(b, 1);
        return;

    }

}


function startTurn(b){

    const h = b.hero;

    b.turn++;
    b.phase = "player";

    if(b.turn > 1 && !h.powers.permafrost)
        h.block = 0;

    h.energy = h.maxEnergy + (has(b, "compass") && b.turn % 3 === 0 ? 1 : 0);
    h.skillLeft = has(b, "moonmirror") ? 2 : 1;
    h.focusDone = false;
    emit(b, "turn", {turn: b.turn});

    if(h.powers.garden)
        for(const foe of alive(b))
            applyPoison(b, foe, h.powers.garden);

    if(h.powers.lights)
        addHeat(b, h.powers.lights);

    if(has(b, "sheath"))
        addCombo(b, 1);

    dealHand(b);

}


// the heroine's turn ends: returns the keys of the foes that act now
export function endPlayerTurn(b){

    const h = b.hero;

    if(b.phase !== "player")
        return [];

    if(b.held !== null && !holdOptions(b).some(card => card.uid === b.held))
        b.held = null;

    b.phase = "foes";
    emit(b, "endTurn");

    if(h.powers.armor)
        gainBlock(b, h, h.powers.armor);

    for(const card of b.hand.filter(c => c.id === "heartache"))
        loseHp(b, h, 1, "curse");

    // ethereal cards burn away, the rest go to the discard pile
    for(const card of b.hand){

        if(cardDef(card).ethereal){

            b.exhaust.push(card);
            emit(b, "exhaust", {uid: card.uid, id: card.id});

        }
        else
            b.discard.push(card);

    }

    b.hand = [];
    h.combo = h.powers.zanshin ? Math.floor(h.combo / 2) : 0;
    h.echo = 0;

    if(h.heat >= OVERHEAT){

        emit(b, "overheat");

        if(h.powers.phoenix)
            addStatus(b, h, "strength", 1);
        else
            loseHp(b, h, BURN, "burn");

    }

    for(const status of DEBUFFS)
        tick(h, status);

    return over(b) ? [] : alive(b).map(f => f.key);

}


const tick = (who, status) => who.st[status] && who.st[status]--;


const repriseAfterPoison = foe => Math.max(0, foe.reprise - (foe.st.poison ?? 0));


// one foe's turn: poison, then its move
export function foeTurn(b, key){

    const foe = foeByKey(b, key);

    if(!foe || over(b))
        return;

    if(foe.block){

        foe.block = 0;
        emit(b, "unblock", {who: foe.key});

    }

    if(foe.st.poison){

        const charged = foe.reprise > 0;
        if(charged)
            foe.reprise = repriseAfterPoison(foe);

        loseHp(b, foe, foe.st.poison, "poison");

        if(foe.hp <= 0)
            return;

        addStatus(b, foe, "poison", -1);
        if(charged && !foe.reprise && FOES[foe.id].moves[foe.intent].dmg !== undefined)
            emit(b, "interrupt", {who: foe.key});

    }

    doMove(b, foe, foe.intent);

    if(foe.hp > 0){

        tick(foe, "weak");
        tick(foe, "vuln");

        if(foe.st.ritual)
            addStatus(b, foe, "strength", foe.st.ritual);

    }

}


// every foe has acted: new intents, and the heroine's next turn
export function foesDone(b){

    if(over(b))
        return;

    pickIntents(b);
    startTurn(b);

}


export function endTurn(b){

    for(const key of endPlayerTurn(b))
        foeTurn(b, key);

    foesDone(b);

}


// Compare ending after the aimed action with casting Flash first.
// Branch after the hit so both lines share its target, recoil and draws.
export function aimOutlook(b, act){

    let flash;
    const result = turnOutlook(b, next => {

        if(!act(next))
            return false;

        if(next.hero.id === "akane")
            flash = skillOutlook(next);

        return true;

    });

    if(flash)
        result.flash = flash;

    return result;

}


// Resolve just the actions the player can see. Use the real turn order on
// a separate battle so aiming can't spend cards, advance the seed or queue FX.
export function turnOutlook(b, act = null){

    if(b.phase !== "player")
        return null;

    const next = structuredClone({...b, events: []});

    if(act && !act(next))
        return null;

    for(const key of endPlayerTurn(next))
        foeTurn(next, key);

    let blocked = 0;

    for(const e of next.events)
        if(e.type === "hit" && e.who === "hero")
            blocked += e.blocked;

    const result = {hp: next.hero.hp, blocked, won: next.phase === "won"};

    // Only promise the counter when it survives the pre-move Poison tick.
    if(act && b.foes.some(f => f.intent === "silence") && next.events.some(e => e.silence === "hush"))
        result.stoppedFrail = true;

    // Aiming can spend Block, free a slot or push the Archivist into
    // Revised Edition. Count the Pages that actually arrived in the copy.
    const archivist = act && b.foes.find(f => f.hp > 0 && f.intent === "index");

    if(archivist){

        result.pages = next.foes.length - b.foes.length;
        result.pageChange = result.pages - (intentOf(b, archivist).index?.count ?? 0);

    }

    return result;

}


// Frozen Armor lands before Index or Hex checks Block. Neither spends it.
const blockAtEnd = b => b.hero.block + (b.phase === "player" ? b.hero.powers.armor ?? 0 : 0);


function indexPlan(b, move){

    const slots = Math.min(move.summon.length, MAX_FOES - alive(b).length);
    const block = blockAtEnd(b);
    const sealed = slots > 0 && block >= move.seal;

    return {count: slots - (sealed ? 1 : 0), sealed, block, need: move.seal};

}


function wardPlan(b, move){

    const block = blockAtEnd(b);

    return {block, need: move.ward, guarded: block >= move.ward};

}


const debuffsOf = (move, ward) => DEBUFFS.filter(id => move[id] && !(id === "vuln" && ward?.guarded));


function doMove(b, foe, id){

    const move = FOES[foe.id].moves[id];
    const h = b.hero;
    const index = move.seal ? indexPlan(b, move) : null;
    const ward = move.ward ? wardPlan(b, move) : null;
    const hits = move.dmg !== undefined ? move.times ?? 1 : 0;
    const total = hits && foe.reprise > 0 ? hits + 1 : hits;

    foe.history.push(id);
    foe.turns++;

    // One unspent Energy during Gather replaces just the next strike.
    // The cycle and Reprise still advance on the usual turns.
    foe.intent = move.reserve && h.energy > 0 ? move.reserve : null;
    emit(b, "act", {who: foe.key, foeId: foe.id, move: move.name, index, silence: move.silence ? id : null,
        pressure: move.pressure, ward,
        gather: move.reserve ? {dimmed: Boolean(foe.intent)} : null,
        attack: hits > 0, hits, total, boss: foe.boss && hits ? foe.id : null});

    if(hits){

        foe.attacks++;

        for(let i = 0; i < total && foe.hp > 0 && !over(b); i++){

            // Reprise is a separate, blockable hit with a fixed ceiling.
            const damage = i === hits ? REPRISE.damage : attackDamage(foe, h, move.dmg);

            hurt(b, h, damage, "attack");

            if(h.powers.mirror && h.hp > 0)
                zap(b, foe, h.powers.mirror, "mirror");

        }

    }

    if(foe.hp <= 0 || over(b))
        return;

    if(move.block)
        gainBlock(b, foe, move.block);

    if(move.str)
        addStatus(b, foe, "strength", move.str);

    if(move.strAll)
        for(const ally of alive(b))
            addStatus(b, ally, "strength", move.strAll);

    if(move.heal)
        heal(b, foe, move.heal);

    if(move.thorns)
        addStatus(b, foe, "thorns", move.thorns);

    if(move.ritual)
        addStatus(b, foe, "ritual", move.ritual);

    for(const status of debuffsOf(move, ward))
        addStatus(b, h, status, move[status]);
    if(ward?.guarded)
        emit(b, "ward", {who: h.key});

    if(move.add){

        for(let i = 0; i < move.n; i++)
            b.discard.push({uid: b.nextUid++, id: move.add, up: false});

        emit(b, "gift", {who: foe.key, id: move.add, n: move.n});

    }

    const summons = index ? move.summon.slice(0, index.count) : move.summon;

    for(const id of summons ?? []){

        if(alive(b).length < MAX_FOES){

            const minion = addFoe(b, id, true);

            minion.intent = chooseMove(b, minion);
            emit(b, "summon", {who: minion.key});

        }

    }

}


function pickIntents(b){

    for(const foe of alive(b)){

        foe.intent ??= chooseMove(b, foe);
        foe.reprise = null;

        // Count attacks, not turns. A buff or a phase change delays the
        // next Reprise without consuming it or drawing another random roll.
        if(foe.attacks % 2 === 0 && FOES[foe.id].moves[foe.intent].dmg !== undefined){

            if(foe.elite && b.difficulty >= 2)
                foe.reprise = REPRISE.elite;
            if(foe.boss && b.difficulty >= 3)
                foe.reprise = REPRISE.boss;

        }

    }

}


function chooseMove(b, foe){

    const {ai, moves} = FOES[foe.id];
    const done = foe.turns;

    if(done === 0 && ai.first)
        return ai.first;

    if(ai.cycle)
        return ai.cycle[(done - (ai.first ? 1 : 0)) % ai.cycle.length];

    const [last, before] = [foe.history.at(-1), foe.history.at(-2)];
    const options = ai.pick.filter(([id]) =>
        !(last === id && (moves[id].twice === false || before === id)));

    return weighted(b, options.length ? options : ai.pick);

}


function pendingMove(foe, loss = foe.st.poison ?? 0){

    const hp = foe.hp - loss;

    if(hp > 0)
        return FOES[foe.id].moves[halfMove(foe, hp) ?? foe.intent];

}


// Vulnerable ticks before the first foe acts. Earlier foes can then
// increase Strength or apply Vulnerable before this attack lands.
function forecast(b, foe, base){

    let vuln = Math.max(0, (b.hero.st.vuln ?? 0) - 1);
    let boost = 0;

    for(const other of b.foes){

        if(other === foe)
            break;

        const move = pendingMove(other);

        boost += move?.strAll ?? 0;
        vuln += move?.vuln ?? 0;

    }

    const strength = (foe.st.strength ?? 0) + boost;
    const dmg = attackDamage({st: {strength, weak: foe.st.weak}}, {st: {vuln}}, base);

    return {dmg, boost};

}


function attackIntent(b, foe, move){

    const info = {name: move.name, times: move.times ?? 1, ...forecast(b, foe, move.dmg)};

    if(foe.intent === "hammer" && foe.block)
        info.vent = {block: foe.block, dmg: forecast(b, foe, FOES[foe.id].moves.vented.dmg).dmg};
    if(foe.intent === "vented")
        info.vented = true;

    if(foe.reprise !== null){

        info.remaining = repriseAfterPoison(foe);
        info.extra = info.remaining > 0 ? REPRISE.damage : 0;
        if(foe.reprise > 0)
            info.poison = foe.st.poison;

    }

    return info;

}


// Resolve Weak, Poison, phase changes and Reprise on a copy. The Witch
// also rolls her next move here, without advancing the real battle seed.
function followup(b, foe, move){

    const next = structuredClone({...b, events: []});

    endTurn(next);
    if(next.phase !== "player")
        return;

    const attacker = foeByKey(next, foe.key);
    const upcoming = attacker && pendingMove(attacker);

    if(!upcoming)
        return;
    if(upcoming.dmg === undefined)
        return move.ward ? {name: upcoming.name} : undefined;

    const info = attackIntent(next, attacker, upcoming);

    if(move.reserve){

        const moves = FOES[foe.id].moves;

        info.dimmed = attacker.intent === move.reserve;
        info.full = forecast(next, attacker, moves.full.dmg).dmg;
        info.dim = forecast(next, attacker, moves[move.reserve].dmg).dmg;

    }

    return info;

}


// Against heavy Block, bursting Poison can let an attack through again.
// Warn on the affected foe before the player commits the skill.
function bloomWarning(b, foe, move){

    const h = b.hero;
    const skill = HERO[h.id].skill;
    const poison = foe.st.poison ?? 0;

    if(skill.id !== "bloom" || !h.skillLeft || h.powers.lotus || !foe.block || poison < skill.need)
        return;

    const hit = Math.max(0, zapDamage(foe, poison * skill.mult) - foe.block);
    const loss = hit + poison - bloomCost(poison);

    if(loss >= poison || pendingMove(foe, loss)?.dmg === undefined)
        return;
    if(move?.dmg === undefined)
        return "attack";
    if(foe.reprise > loss && foe.reprise <= poison)
        return "reprise";

}


// what a foe's intent shows: kinds (attack, defend, buff, debuff) and damage
export function intentOf(b, foe){

    if(!foe.intent || (foe.minion && b.foes.some(f => f.boss && f.hp <= (f.st.poison ?? 0))))
        return null;

    const move = pendingMove(foe);
    const warning = bloomWarning(b, foe, move);
    const kinds = [];

    if(!move)
        return {name: "Lethal Poison", kinds, lethal: true, warning};

    const info = {name: move.name, kinds, warning, block: move.block, strAll: move.strAll};

    if(move.seal)
        info.index = indexPlan(b, move);

    if(move.dmg !== undefined){

        Object.assign(info, attackIntent(b, foe, move));
        kinds.push("attack");

    }

    if(move.block)
        kinds.push("defend");

    if(move.str || move.strAll || move.heal || move.ritual || move.thorns || move.summon){

        kinds.push("buff");
        info.str = move.str;
        info.heal = move.heal;
        info.ritual = move.ritual;
        if(move.summon && !move.seal)
            info.summon = move.summon.length;

    }

    if(move.ward)
        info.ward = wardPlan(b, move);

    if((foe.id === "empress" || move.pressure || move.ward) && move.dmg === undefined && b.phase === "player")
        info.next = followup(b, foe, move);

    const debuffs = debuffsOf(move, info.ward).map(id => ({id, turns: move[id]}));

    if(debuffs.length || move.add){

        kinds.push("debuff");
        info.debuffs = debuffs;
        if(move.add)
            info.gift = {id: move.add, count: move.n};
        if(move.silence)
            info.silence = foe.intent;

    }

    return info;

}


// the events since last time, for the view to animate
export const takeEvents = b => b.events.splice(0);
