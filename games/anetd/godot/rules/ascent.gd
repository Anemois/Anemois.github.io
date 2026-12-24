class_name Ascent
extends RefCounted
## The harbour rises to a higher sky: towers and gold stay below, one more pennant is kept for ever.

const FIRST := 18
## Each further rise needs a wave this much better than the last one.
const FURTHER := 2
const OFFERS := 3
## The new run starts at this part of the wave reached.
const START_AT := 0.5
## The purse, as a part of all the gold the waves before that hold. More than all: a whole harbour bought at once.
const PURSE := 1.5
## Waves that an earlier run has seen come thicker and faster, so that nobody waits for what they know.
const KNOWN_SPAN := 0.6
const KNOWN_PACE := 1.25
## The lamp's light makes every hit harder by this much for each wave of the best run.
const LAMP := 0.015


## The wave from which the harbour may rise.
static func need(battle: Battle) -> int:
	return FIRST if battle.height == 0 else battle.summit + FURTHER


static func ready(battle: Battle) -> bool:
	return battle.wave >= need(battle) and not left(battle).is_empty()


## The pennants this harbour can still have: never one that asks for the opposite of what it has.
static func left(battle: Battle) -> Array:
	return Pennants.LIST.keys().filter(func(name: String) -> bool:
		return not battle.flies(name) and not battle.flies(Pennants.OPPOSITES.get(name, "")))


## The pennants to choose from: the same ones however often one looks.
static func offers(battle: Battle) -> Array:
	var random := RandomNumberGenerator.new()
	random.seed = hash([battle.luck, battle.height])
	return Courses._shuffled(left(battle), random).slice(0, OFFERS)


static func start_wave(battle: Battle) -> int:
	return maxi(1, int(battle.wave * START_AT))


## What it took to get to the first wave of the new run.
static func purse(battle: Battle) -> int:
	var sum := 0.0
	for wave in range(1, start_wave(battle)):
		sum += Away.worth(wave)
	return Tuning.START_GOLD + roundi(PURSE * sum / 10.0) * 10


## How much faster than at first balloons drift in this wave.
static func hurry(wave: int, summit: int) -> float:
	return Tuning.hurry(wave) * (KNOWN_PACE if wave < summit else 1.0)


static func lamp(summit: int) -> float:
	return 1.0 + LAMP * summit


static func rise(battle: Battle, pennant: String) -> void:
	var wave := start_wave(battle)
	var gold := purse(battle)
	battle.summit = battle.wave
	battle.height += 1
	battle.pennants.append(pennant)
	battle.begin_again(wave, gold)
	battle.events.append(["risen", pennant])
