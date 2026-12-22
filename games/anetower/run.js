// The climb: three acts of branching floors, and every room that is not a
// battle (rewards, shops, reading rooms, treasure, "?" events). Rules only, no
// drawing. A run is plain JSON (it is the save) and all its luck comes from
// run.seed.
//
// run.screen says what the player is looking at: map, battle, reward,
// shop, rest, treasure, event, pick (choosing a card to upgrade or remove),
// over (lost) or won. run.room holds that room's state.

import {int, pick, weighted, chance, shuffle, newSeed} from "./rng.js";
import {HERO} from "./heroines.js";
import {CARDS, cardPool, canUpgrade} from "./cards.js";
import {createBattle, intentOf} from "./battle.js";
import {ACTS} from "./foes.js";
import {CHARMS, SWEETS, POCKETS} from "./items.js";
import {EVENTS} from "./events.js";

export const ROWS = 9;
export const COLS = 7;
export const TREASURE_ROW = 4;

const PATHS = 6;
const KINDS = [["fight", 45], ["event", 22], ["elite", 13], ["rest", 11], ["shop", 9]];

// card reward odds of [rare, uncommon]; the rest are common
const ODDS = {fight: [0.06, 0.34], elite: [0.16, 0.44], shop: [0.1, 0.4]};


export function newRun(hero, seed = Math.floor(Math.random() * 2 ** 31), difficulty = 1){

    const deck = HERO[hero].deck.map((id, i) => ({uid: i + 1, id, up: false}));
    const run = {
        v: 1, start: seed, seed, hero, difficulty,
        hp: HERO[hero].hp, maxHp: HERO[hero].hp, gold: 99,
        deck, nextUid: deck.length + 1,
        charms: [], sweets: Array(POCKETS).fill(null),
        act: 0, floor: 0, fights: 0, last: null,
        map: null, pos: null, path: [],
        screen: "map", room: null,
        removeCost: 75, seenEvents: [],
        stats: {kills: 0, elites: 0, bosses: 0, dealt: 0, gold: 0}
    };

    run.map = makeMap(run);

    return run;

}


export const has = (run, charm) => run.charms.includes(charm);


/* ---------------- The map ---------------- */

// a few paths climb the grid one row at a time, never crossing; the rooms
// they pass through become nodes
function makeMap(run){

    const grid = Array.from({length: ROWS}, () => new Map());
    const node = (row, col) => {

        if(!grid[row].has(col))
            grid[row].set(col, {row, col, kind: null, next: [], dx: int(run, -30, 30) / 100, dy: int(run, -30, 30) / 100});

        return grid[row].get(col);

    };

    let first = -1;

    for(let p = 0; p < PATHS; p++){

        let col = int(run, 0, COLS - 1);

        // the first two paths start apart, so there is always a choice
        while(p === 1 && col === first)
            col = int(run, 0, COLS - 1);

        if(p === 0)
            first = col;

        for(let row = 0; row < ROWS - 1; row++){

            const here = node(row, col);
            const options = [col - 1, col, col + 1].filter(c => c >= 0 && c < COLS && !crosses(grid[row], col, c));
            const next = options.length ? pick(run, options) : col;

            if(!here.next.includes(next))
                here.next.push(next);

            col = next;

        }

        node(ROWS - 1, col);

    }

    const rows = grid.map(row => [...row.values()].sort((a, b) => a.col - b.col));

    rows.forEach((row, r) => row.forEach(n => n.kind = kindFor(run, rows, r, n)));

    return {rows, boss: pick(run, ACTS[run.act].boss)};

}


// would a step from `from` to `to` cross a step already made the other way?
function crosses(row, from, to){

    return to !== from && Boolean(row.get(to)?.next.includes(from));

}


function kindFor(run, rows, r, n){

    if(r === 0)
        return "fight";

    if(r === TREASURE_ROW)
        return "treasure";

    if(r === ROWS - 1)
        return "rest";

    const banned = new Set();

    if(r < 3)
        banned.add("elite").add("rest");

    if(r < 2)
        banned.add("shop");

    if(r === ROWS - 2)
        banned.add("rest");

    // no two elites, shops or reading rooms in a row on a path
    for(const parent of rows[r - 1].filter(p => p.next.includes(n.col)))
        if(["elite", "rest", "shop"].includes(parent.kind))
            banned.add(parent.kind);

    return weighted(run, KINDS.filter(([kind]) => !banned.has(kind)));

}


export const nodeAt = (run, row, col) => run.map.rows[row]?.find(n => n.col === col) ?? null;


// the rooms the player can walk to next
export function choices(run){

    if(run.screen !== "map")
        return [];

    if(!run.pos)
        return run.map.rows[0];

    if(run.pos.row === ROWS - 1)
        return [{row: ROWS, col: 3, kind: "boss"}];

    const here = nodeAt(run, run.pos.row, run.pos.col);

    return here.next.map(col => nodeAt(run, run.pos.row + 1, col));

}


export function go(run, row, col){

    const node = choices(run).find(n => n.row === row && n.col === col);

    if(!node)
        return false;

    run.pos = {row, col};
    run.path.push({row, col});
    run.floor++;
    enter(run, node.kind);

    return true;

}


function enter(run, kind){

    const act = ACTS[run.act];

    if(kind === "fight"){

        const pool = (run.fights < 2 ? act.weak : act.strong).filter(foes => foes.join() !== run.last);
        const foes = pick(run, pool);

        run.fights++;
        run.last = foes.join();
        battle(run, "fight", foes);

    }
    else if(kind === "elite")
        battle(run, "elite", pick(run, act.elite));
    else if(kind === "boss")
        battle(run, "boss", [run.map.boss]);
    else if(kind === "event"){

        const fresh = Object.keys(EVENTS).filter(id => !run.seenEvents.includes(id));
        const id = pick(run, fresh.length ? fresh : Object.keys(EVENTS));

        run.seenEvents.push(id);
        run.room = {kind, event: id, result: null, done: false};
        run.screen = "event";

    }
    else if(kind === "shop"){

        run.room = {kind, stock: makeStock(run), removed: false};
        run.screen = "shop";

    }
    else if(kind === "rest"){

        run.room = {kind, done: false};
        run.screen = "rest";

    }
    else if(kind === "treasure"){

        run.room = {kind, charm: rollCharm(run, ["common", "uncommon"]), gold: int(run, 25, 45), opened: false};
        run.screen = "treasure";

    }

}


function battle(run, kind, foes){

    run.room = {kind, foes, seed: newSeed(run)};
    run.screen = "battle";

}


// what createBattle needs for this room
export function battleSetup(run){

    return {
        hero: run.hero, hp: run.hp, maxHp: run.maxHp, deck: run.deck,
        charms: run.charms, foes: run.room.foes, seed: run.room.seed, difficulty: run.difficulty
    };

}


/* ---------------- After a battle ---------------- */

export function winBattle(run, b){

    if(run.screen !== "battle" || b.phase !== "won" || b.hero.hp <= 0)
        return;

    const kind = run.room.kind;
    const reward = {gold: 0, cards: null, sweet: null, charm: null, charms: null};

    run.hp = Math.min(run.maxHp, b.hero.hp + (has(run, "tooth") ? 4 : 0));
    run.stats.kills += b.foes.filter(f => f.hp <= 0 && !f.minion).length;
    run.stats.dealt += b.stats.dealt;

    if(kind === "boss"){

        run.stats.bosses++;
        reward.gold = int(run, 80, 95);
        reward.cards = rollCards(run, "boss");
        reward.charms = bossCharms(run);

    }
    else if(kind === "elite"){

        run.stats.elites++;
        reward.gold = int(run, 28, 38);
        reward.cards = rollCards(run, "elite");
        reward.charm = rollCharm(run, ["common", "uncommon"]);
        reward.sweet = chance(run, 0.5) ? rollSweet(run) : null;

    }
    else{

        reward.gold = int(run, 12, 20);
        reward.cards = rollCards(run, "fight");
        reward.sweet = chance(run, 0.4) ? rollSweet(run) : null;

    }

    if(has(run, "maneki"))
        reward.gold = Math.round(reward.gold * 1.3);

    run.room = {kind, reward};
    run.screen = "reward";

}


export function loseBattle(run){

    run.hp = 0;
    run.screen = "over";

}


function rollCards(run, kind, count = has(run, "crown") ? 2 : 3){

    const list = [];

    for(let tries = 0; list.length < count && tries < 50; tries++){

        const [rare, uncommon] = ODDS[kind] ?? [1, 0];
        const roll = int(run, 0, 999) / 1000;
        const rarity = roll < rare ? "rare" : roll < rare + uncommon ? "uncommon" : "common";
        const neutral = cardPool(null, rarity);
        const pool = chance(run, 0.12) && neutral.length ? neutral : cardPool(run.hero, rarity);
        const id = pick(run, pool);

        if(!list.some(card => card.id === id))
            list.push({id, up: CARDS[id].rarity !== "rare" && chance(run, run.act * 0.15)});

    }

    return list;

}


function rollCharm(run, tiers){

    const pool = Object.keys(CHARMS).filter(id =>
        tiers.includes(CHARMS[id].tier) && !has(run, id) && (!CHARMS[id].hero || CHARMS[id].hero === run.hero));

    return pool.length ? pick(run, pool) : null;

}


function bossCharms(run){

    const pool = Object.keys(CHARMS).filter(id => CHARMS[id].tier === "boss" && !has(run, id));

    return shuffle(run, pool).slice(0, 3);

}


const rollSweet = run => pick(run, Object.keys(SWEETS));


export function addCharm(run, id){

    if(!id || has(run, id))
        return;

    run.charms.push(id);

    if(id === "daifuku"){

        run.maxHp += 8;
        run.hp += 8;

    }

}


export function addCard(run, id, up = false){

    run.deck.push({uid: run.nextUid++, id, up});

}


// puts a sweet in a free pocket; false when they are all full
export function addSweet(run, id){

    const slot = run.sweets.indexOf(null);

    if(slot < 0)
        return false;

    run.sweets[slot] = id;

    return true;

}


// Rose Ink (milk) can be used on the map too; the rest wait for a battle
export function drinkMilk(run, slot){

    if(run.sweets[slot] !== "milk")
        return false;

    heal(run, Math.floor(run.maxHp * 0.2));
    run.sweets[slot] = null;

    return true;

}


export function heal(run, amount){

    run.hp = Math.min(run.maxHp, run.hp + amount);

}


/* ---------------- Rewards ---------------- */

export function takeGold(run){

    const reward = run.room.reward;

    run.gold += reward.gold;
    run.stats.gold += reward.gold;
    reward.gold = 0;

}


export function takeCard(run, index){

    const reward = run.room.reward;
    const card = reward.cards?.[index];

    if(card)
        addCard(run, card.id, card.up);

    reward.cards = null;

}


export const skipCards = run => run.room.reward.cards = null;


export function takeSweet(run){

    const reward = run.room.reward;

    if(reward.sweet && addSweet(run, reward.sweet))
        reward.sweet = null;

}


export function takeCharm(run, id){

    const reward = run.room.reward;

    if(reward.charm === id)
        reward.charm = null;
    else if(reward.charms?.includes(id))
        reward.charms = null;
    else
        return;

    addCharm(run, id);

}


// Only the last page after a full climb earns a clear. Reaching 30F
// (even with a previous best of 30F) is not evidence of a victory.
export function isClear(run){

    return run.screen === "won" && !run.abandoned && run.hp > 0
        && run.act === ACTS.length - 1 && run.stats?.bosses === ACTS.length
        && run.floor === ACTS.length * (ROWS + 1) && run.pos?.row === ROWS
        && run.room?.kind === "boss" && Boolean(run.room.reward);

}


// back to the map, or up to the next act after a boss
export function leave(run){

    if(run.room?.kind === "boss"){

        if(run.screen !== "reward")
            return;

        if(run.act === ACTS.length - 1){

            run.screen = "won";

            return;

        }

        run.act++;
        run.fights = 0;
        run.pos = null;
        run.path = [];
        run.hp = run.maxHp;
        run.map = makeMap(run);

    }

    run.room = null;
    run.screen = "map";

}


/* ---------------- Reading room, treasure ---------------- */

// Only the last bonfire has a guaranteed encounter. Deal on a copy so
// opening Study or cancelling it never advances the climb's seed.
export function wardenOpening(run){

    if(run.room?.kind !== "rest" || run.room.done || run.pos?.row !== ROWS - 1)
        return null;

    const next = structuredClone(run);

    leave(next);
    const [boss] = choices(next);
    go(next, boss.row, boss.col);

    const b = createBattle(battleSetup(next));
    const foe = b.foes[0];

    return {
        name: foe.name, floor: next.floor, intent: intentOf(b, foe),
        hand: b.hand.map(card => card.uid), last: run.act === ACTS.length - 1
    };

}


export const restHeal = run => Math.floor(run.maxHp * 0.3) + (has(run, "teaset") ? 15 : 0);

export const canRest = run => !has(run, "hourglass");


export function rest(run){

    if(run.room.done || !canRest(run))
        return;

    heal(run, restHeal(run));
    run.room.done = true;

}


export function openTreasure(run){

    const room = run.room;

    if(room.opened)
        return;

    room.opened = true;
    run.gold += room.gold;
    run.stats.gold += room.gold;
    addCharm(run, room.charm);

}


/* ---------------- Choosing a card ---------------- */

// upgrade or remove: shows the deck; `from` is the screen to go back to
export function startPick(run, purpose, from = run.screen){

    run.room.pick = {purpose, from};
    run.screen = "pick";

}


export function pickable(run){

    const purpose = run.room.pick.purpose;

    return run.deck.filter(card => purpose === "upgrade" ? canUpgrade(card) : true);

}


export function pickCard(run, uid){

    const {purpose, from} = run.room.pick;
    const card = run.deck.find(c => c.uid === uid);

    if(!card || (purpose === "upgrade" && !canUpgrade(card)))
        return false;

    if(purpose === "upgrade")
        card.up = true;
    else{

        run.deck = run.deck.filter(c => c !== card);

        if(from === "shop"){

            run.gold -= run.removeCost;
            run.removeCost += 25;
            run.room.removed = true;

        }

    }

    if(from === "rest")
        run.room.done = true;

    run.room.pick = null;
    run.screen = from;

    return true;

}


export function cancelPick(run){

    run.screen = run.room.pick.from;
    run.room.pick = null;

}


/* ---------------- Shop ---------------- */

function makeStock(run){

    const price = (low, high) => int(run, low, high);
    const cards = ["common", "common", "uncommon", "uncommon", "rare"].map(rarity => ({
        id: pick(run, cardPool(run.hero, rarity)),
        price: rarity === "rare" ? price(135, 165) : rarity === "uncommon" ? price(68, 82) : price(45, 55),
        sold: false
    }));
    const sale = int(run, 0, cards.length - 1);

    cards[sale].price = Math.floor(cards[sale].price / 2);
    cards[sale].sale = true;

    const charms = [];

    for(let i = 0; i < 2; i++){

        const id = rollCharm(run, ["common", "uncommon"]);

        if(id && !charms.some(c => c.id === id))
            charms.push({id, price: CHARMS[id].tier === "common" ? price(140, 160) : price(200, 235), sold: false});

    }

    const sweets = [0, 1, 2].map(() => ({id: rollSweet(run), price: price(45, 60), sold: false}));

    return {cards, charms, sweets};

}


// kind: cards, charms or sweets
export function buy(run, kind, index){

    const item = run.room.stock[kind][index];

    if(!item || item.sold || run.gold < item.price)
        return false;

    if(kind === "sweets" && !addSweet(run, item.id))
        return false;

    if(kind === "cards")
        addCard(run, item.id);

    if(kind === "charms")
        addCharm(run, item.id);

    run.gold -= item.price;
    item.sold = true;

    return true;

}


export const canRemove = run => !run.room.removed && run.gold >= run.removeCost;


/* ---------------- Events ---------------- */

export function choose(run, index){

    const room = run.room;
    const option = EVENTS[room.event].options[index];

    if(!option || room.done || run.gold < (option.gold ?? 0))
        return false;

    run.gold -= option.gold ?? 0;
    room.result = [];

    if(!option.stay)
        room.done = true;

    for(const op of option.do)
        outcome(run, op, room.result);

    if(!room.result.length)
        room.result.push(option.do.length ? "Done." : "You move on.");

    return true;

}


function outcome(run, op, said){

    if(op.gold !== undefined){

        run.gold += op.gold;
        said.push(`You gain ${op.gold} gold.`);

    }
    else if(op.loseHp !== undefined){

        // events can sting, but never end a run
        run.hp = Math.max(1, run.hp - op.loseHp);
        said.push(`You lose ${op.loseHp} HP.`);

    }
    else if(op.heal !== undefined){

        heal(run, op.heal);
        said.push(`You heal ${op.heal} HP.`);

    }
    else if(op.healPct !== undefined){

        const amount = Math.floor(run.maxHp * op.healPct / 100);

        heal(run, amount);
        said.push(`You heal ${amount} HP.`);

    }
    else if(op.maxHp !== undefined){

        run.maxHp += op.maxHp;
        run.hp += op.maxHp;
        said.push(`Your Max HP rises by ${op.maxHp}.`);

    }
    else if(op.charm !== undefined){

        const id = rollCharm(run, ["common", "uncommon"]);

        addCharm(run, id);
        said.push(id ? `You found the ${CHARMS[id].name}!` : "...but there was nothing left to find.");

    }
    else if(op.sweet !== undefined){

        const id = rollSweet(run);

        said.push(addSweet(run, id) ? `You got a ${SWEETS[id].name}!` : "Your pockets are full.");

    }
    else if(op.rare !== undefined){

        const id = pick(run, cardPool(run.hero, "rare"));

        addCard(run, id);
        said.push(`${CARDS[id].name} joins your deck.`);

    }
    else if(op.curse !== undefined){

        addCard(run, op.curse);
        said.push(`A ${CARDS[op.curse].name} creeps into your deck.`);

    }
    else if(op.upgradeRandom !== undefined){

        const cards = shuffle(run, run.deck.filter(canUpgrade)).slice(0, op.upgradeRandom);

        cards.forEach(card => card.up = true);
        said.push(cards.length ? `Upgraded: ${cards.map(c => CARDS[c.id].name).join(", ")}.` : "Nothing to upgrade.");

    }
    else if(op.cards !== undefined)
        run.room.reward = {gold: 0, cards: rollCards(run, "fight"), sweet: null, charm: null, charms: null};
    else if(op.pick !== undefined){

        if(op.pick === "remove" || run.deck.some(canUpgrade))
            startPick(run, op.pick, "event");

    }
    else if(op.fight !== undefined){

        battle(run, "elite", pick(run, ACTS[run.act].elite));

    }
    else if(op.gacha !== undefined)
        gacha(run, said);

}


// the fortune machine: mostly inks, sometimes a card, rarely a charm
function gacha(run, said){

    const stars = weighted(run, [[3, 55], [4, 35], [5, 10]]);

    run.room.stars = stars;

    if(stars === 5){

        const id = rollCharm(run, ["common", "uncommon"]);

        if(id){

            addCharm(run, id);
            said.push(`★★★★★ A golden fortune! The ${CHARMS[id].name}!`);

            return;

        }

    }

    if(stars >= 4){

        const id = pick(run, cardPool(run.hero, "uncommon"));

        addCard(run, id);
        said.push(`★★★★ A silver fortune: ${CARDS[id].name} joins your deck.`);

        return;

    }

    const id = rollSweet(run);

    if(addSweet(run, id))
        said.push(`★★★ A bottle of ${SWEETS[id].name}.`);
    else{

        run.gold += 20;
        said.push(`★★★ A bottle of ${SWEETS[id].name}, but your pockets are full. The machine buys it back for 20 gold.`);

    }

}


// after an event's card choice the reward screen takes over
export function eventCards(run){

    return run.screen === "event" && run.room.reward?.cards ? run.room.reward : null;

}
