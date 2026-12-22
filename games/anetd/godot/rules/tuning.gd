class_name Tuning
extends RefCounted
## Every number of the game. A new tower, balloon or level is an entry here,
## plus (when it does something new) one function in battle.gd.

const FIELD := Vector2(1280, 720)
const STEP := 1.0 / 60.0
const LIVES := 20
const START_GOLD := 110
## The breath before a wave: the wind turns and the towers sail. After a lost one there is time to think.
const BREAK_TIME := 4.4
const LOST_TIME := 10.0
const SAIL_TIME := 2.3
const SELL_BACK := 0.7

## Where a tower may stand: inside this, and this far from the next one.
const BUILD_AREA := Rect2(34, 104, 1040, 500)
const TOWER_GAP := 50.0

const HIT_RADIUS := 19.0

## Each tower of a kind makes the next of that kind dearer by this part of its price.
const DEARER := 0.25

## From this wave on every layer gets tougher by this factor per wave.
const HARDER_FROM := 4
const HARDER_BY := 1.115
## Balloons drift a little faster every wave from the third on, up to a limit.
const FASTER := 0.032
const FASTEST := 1.5
const LEAST_GOLD := 0.45

## Towers. The base stats, then what each level of a path changes in them.
## range and drift: the reach is a circle moved downwind by drift * wind.
## Keep the ranges short: with longer ones any spot near the route is as good as a well chosen one
## (placement() in test/run.gd measures it).
const TOWER_ORDER: Array[String] = ["needler", "bellows", "lantern", "mortar"]
const TOWERS := {
	"needler": {
		"name": "Needler", "cost": 60,
		"about": "Fires a dart straight through several balloons. Best looking down a straight stretch.",
		"pair": "Bellows line them up, a Beacon electrifies its darts.",
		"base": {
			"range": 140.0, "drift": 25.0, "cooldown": 0.85, "damage": 1.0, "pierce": 3, "speed": 640.0,
			"darts": 1, "fan": 0.0, "breaks": false, "drag": 0.0,
		},
		"paths": [
			{"name": "Long lance", "levels": [
				{"cost": 80, "text": "A slow, heavy lance that breaks armour and pierces 8.",
					"set": {"cooldown": 1.5, "damage": 2.0, "pierce": 8, "range": 172.0, "breaks": true, "speed": 760.0}},
				{"cost": 210, "text": "Pierces everything in line, and flies much further.",
					"set": {"damage": 4.0, "pierce": 999, "range": 228.0, "drift": 40.0, "speed": 900.0}},
				{"cost": 520, "text": "A harpoon: tears whole balloons apart and drags the rest back.",
					"set": {"damage": 10.0, "cooldown": 1.3, "drag": 45.0, "range": 254.0}},
			]},
			{"name": "Flurry", "levels": [
				{"cost": 75, "text": "Three quick darts in a fan.",
					"set": {"cooldown": 0.62, "darts": 3, "fan": 0.3, "pierce": 2}},
				{"cost": 190, "text": "Five darts, and faster still.",
					"set": {"cooldown": 0.46, "darts": 5, "fan": 0.42}},
				{"cost": 480, "text": "A ring of darts in every direction, without pause.",
					"set": {"cooldown": 0.36, "darts": 12, "fan": TAU, "damage": 2.0, "pierce": 3}},
			]},
		],
	},
	"bellows": {
		"name": "Bellows", "cost": 80,
		"about": "No damage. Puffs balloons back along the route.",
		"pair": "Its clumps feed lightning, its cold makes every pop spread.",
		"base": {
			"range": 98.0, "drift": 20.0, "cooldown": 1.9, "push": 85.0, "cone": 0.7, "chill": 0.0, "slow": 1.0,
			"freeze": 0.0, "crack": 0.0, "crack_count": 0, "whirl": 0.0, "whirl_time": 0.0, "tear": 0.0,
		},
		"paths": [
			{"name": "Cold front", "levels": [
				{"cost": 90, "text": "The puff chills: slower, and brittle. A brittle pop also hits its neighbours.",
					"set": {"chill": 2.6, "slow": 0.6, "crack": 52.0, "crack_count": 2}},
				{"cost": 200, "text": "Deeper cold. Brittle pops shatter over a wider circle.",
					"set": {"chill": 3.6, "slow": 0.45, "crack": 74.0, "crack_count": 5, "range": 110.0}},
				{"cost": 460, "text": "A blizzard in every direction that first freezes balloons solid.",
					"set": {"cone": 4.0, "freeze": 0.9, "crack": 88.0, "crack_count": 8, "range": 120.0}},
			]},
			{"name": "Whirl", "levels": [
				{"cost": 85, "text": "Throws a whirl that pulls balloons into a clump and holds them.",
					"set": {"whirl": 85.0, "whirl_time": 1.3, "cooldown": 4.2}},
				{"cost": 190, "text": "A wider whirl that holds for longer.",
					"set": {"whirl": 130.0, "whirl_time": 2.0, "range": 114.0}},
				{"cost": 430, "text": "When it lets go, it tears three layers off all it held.",
					"set": {"whirl": 170.0, "whirl_time": 2.3, "tear": 3.0, "range": 126.0}},
			]},
		],
	},
	"lantern": {
		"name": "Storm lantern", "cost": 105,
		"about": "Lightning that jumps between balloons close together. No wind can move it.",
		"pair": "Loves the clumps a Whirl makes, and chilled balloons.",
		"base": {
			"range": 108.0, "drift": 0.0, "cooldown": 1.35, "damage": 1.0, "jumps": 3, "jump": 72.0, "bolts": 1,
			"cold_bonus": 1.0, "aura": 0.0, "haste": 0.0, "spark": 0, "lift": 0.0,
		},
		"paths": [
			{"name": "Chain", "levels": [
				{"cost": 95, "text": "Jumps through 7 balloons, and hits chilled ones twice as hard.",
					"set": {"jumps": 7, "cold_bonus": 2.0, "jump": 84.0}},
				{"cost": 220, "text": "12 jumps, longer ones, each tearing two layers.",
					"set": {"jumps": 12, "damage": 2.0, "jump": 100.0}},
				{"cost": 500, "text": "Two bolts at once, 16 jumps each. Chilled balloons take triple.",
					"set": {"jumps": 16, "bolts": 2, "damage": 3.0, "cold_bonus": 3.0, "cooldown": 1.1}},
			]},
			{"name": "Beacon", "levels": [
				{"cost": 90, "text": "Rarely strikes. Towers in its light fire 25% faster, and darts carry a spark.",
					"set": {"cooldown": 4.0, "aura": 150.0, "haste": 0.25, "spark": 1}},
				{"cost": 210, "text": "A wider light: 45% faster.",
					"set": {"aura": 195.0, "haste": 0.45}},
				{"cost": 480, "text": "70% faster, every hit in its light is stronger, sparks jump three times.",
					"set": {"aura": 230.0, "haste": 0.7, "spark": 3, "lift": 1.0}},
			]},
		],
	},
	"mortar": {
		"name": "Mortar", "cost": 130,
		"about": "Lobs a slow firework that bursts among the balloons. The wind carries it a long way.",
		"pair": "Drop it on whatever a Whirl or the cold holds still.",
		"base": {
			"range": 152.0, "drift": 150.0, "cooldown": 2.5, "damage": 1.0, "flight": 1.05, "blast": 56.0,
			"breaks": false, "pieces": 0, "ember": 0.0, "ember_time": 0.0,
		},
		"paths": [
			{"name": "Grand finale", "levels": [
				{"cost": 110, "text": "A bigger burst that tears two layers and cracks armour open.",
					"set": {"damage": 2.0, "blast": 72.0, "breaks": true}},
				{"cost": 240, "text": "The burst throws out three more, which go off a moment later.",
					"set": {"pieces": 3, "range": 168.0}},
				{"cost": 540, "text": "Seven more bursts, and all of them tear four layers.",
					"set": {"pieces": 7, "damage": 4.0, "blast": 84.0}},
			]},
			{"name": "Ember rain", "levels": [
				{"cost": 100, "text": "Embers stay in the air for 3 seconds and singe whatever drifts through.",
					"set": {"ember": 58.0, "ember_time": 3.0}},
				{"cost": 220, "text": "A wider rain that lasts for 5 seconds.",
					"set": {"ember": 82.0, "ember_time": 5.0}},
				{"cost": 500, "text": "The embers burn twice as deep, and shells come much faster.",
					"set": {"damage": 2.0, "cooldown": 1.5, "ember": 92.0}},
			]},
		],
	},
}

## Plain balloons by layers left (index 1 to 5): how fast, how big, which colour.
const LAYER_SPEED: Array[float] = [0.0, 66.0, 74.0, 84.0, 78.0, 92.0]
const LAYER_SIZE: Array[float] = [0.0, 0.84, 0.9, 0.97, 1.04, 1.12]
const LAYER_COLOR: Array[Color] = [
	Color("ffffff"), Color("ffe7bd"), Color("ffb648"), Color("f4694f"), Color("2fa7a0"), Color("7447a8"),
]

const KINDS := {
	"plain": {"speed": 1.0, "size": 1.0, "weight": 1.0, "leak": 0},
	"swift": {"speed": 1.85, "size": 0.8, "weight": 0.8, "leak": 0},
	"plated": {"speed": 0.8, "size": 1.12, "weight": 1.8, "leak": 1},
	"airship": {"speed": 0.42, "size": 1.0, "weight": 8.0, "leak": 20},
}

## Light hits do this much of their damage to armour.
const CHIP := 0.3


## The stats of a tower with this many levels of a path bought (path -1: none).
static func stats(kind: String, path: int, level: int) -> Dictionary:
	var result: Dictionary = TOWERS[kind].base.duplicate()
	if path >= 0:
		for i in level:
			result.merge(TOWERS[kind].paths[path].levels[i].set, true)
	return result


## Health of one layer: 1 for a good while, then it slowly hardens.
static func layer_health(wave: int) -> float:
	return 1.0 if wave <= HARDER_FROM else pow(HARDER_BY, wave - HARDER_FROM)


## Gold for one layer. Later layers are many, so each pays a little less.
static func layer_gold(wave: int) -> float:
	return clampf(1.0 - 0.04 * (wave - 5), LEAST_GOLD, 1.0)


## What the harbour lends after a wave is lost: more each time, so that nobody stays stuck.
static func comfort(wave: int, tries: int) -> int:
	return clear_bonus(wave) * mini(tries + 2, 6) / 2


## Later waves drift faster.
static func hurry(wave: int) -> float:
	return clampf(1.0 + FASTER * (wave - 2), 1.0, FASTEST)


static func armour(wave: int) -> float:
	return 1.0 + wave * 0.08


static func airship_health(wave: int) -> float:
	return 40.0 * pow(wave / 10.0, 1.9) + 10.0


static func clear_bonus(wave: int) -> int:
	return 18 + wave * 4
