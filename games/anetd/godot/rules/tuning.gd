class_name Tuning
extends RefCounted
## Every number of the game. A new tower, balloon or level is an entry here,
## plus (when it does something new) one function in arms.gd.

const FIELD := Vector2(1280, 720)
const STEP := 1.0 / 60.0
const LIVES := 20
const START_GOLD := 110
## The breath before a wave: the wind turns and the towers sail. After a lost one there is time to think.
const BREAK_TIME := 6.0
const LOST_TIME := 10.0
## A called wave comes this much faster. Skipped seconds are paid as if a wave's gold came evenly in so many.
const CALL_PACE := 3.0
const WAVE_SECONDS := 60.0
## Calling the next wave while this one flies pays this part of what is still in the sky.
const CALL_PART := 0.5
## After a ship's course is taken, and in a new sky (as good as for ever).
const SHIP_TIME := 25.0
const REST := 1e6
const SAIL_TIME := 2.3
## So long after a wave has begun a moved tower still sails at once, for this wave: the balloons are only just coming.
const LATE_START := 5.0
const SELL_BACK := 0.7

## Where a tower may stand: inside this, and this far from the next one.
## It ends well before the harbour: every river passes there, so a tower there would never have to move.
## Below it lie the hints and the cards.
const BUILD_AREA := Rect2(34, 104, 900, 452)
const TOWER_GAP := 50.0

const HIT_RADIUS := 19.0
## A dart that leaves this is gone.
const SKY := Rect2(-60, 20, 1360, 680)

## A brittle pop hits its neighbours with this part of a layer. It bursts a moment later, and sets off at most this many more one after another.
const FROST_HIT := 0.3
const FROST_BEAT := 0.07
const FROST_CHAIN := 4
## A Flurry is fully wound up with this many balloons in reach, and takes this many seconds for it.
const SPIN_CROWD := 12.0
const SPIN_UP := 2.5
## A Beacon's beam: seconds for a turn, half its width (as an angle), how long it lights a balloon and what that does.
const BEAM_TURN := 6.0
const BEAM_WIDE := 0.19
const LIT_TIME := 3.0
const LIT_MORE := 2.0
## What a shared gift does to whatever is hit.
const GIFT_CHILL := 1.6
const GIFT_SLOW := 0.7
const GIFT_BURN := 2.0
const GIFT_BURN_HIT := 0.3

## Each tower of a kind makes the next of that kind dearer by this part of its price.
const DEARER := 0.25

## From this wave on every layer gets tougher by this factor per wave.
const HARDER_FROM := 4
const HARDER_BY := 1.17
## Balloons drift a little faster every wave from the third on, up to a limit.
const FASTER := 0.032
const FASTEST := 1.5
const LEAST_GOLD := 0.45

## Towers. The base stats, then what each level of a path changes in them, what it does and where it wants to be.
## A level's cell in the dock says "count" (its one plain number, see plain.gd), "unit" and "words"; "text" is the longer way.
## Every level brings a rule of its own (in arms.gd or bonds.gd), never only bigger numbers.
## range and drift: the reach is a circle moved downwind by drift * wind.
## Keep the ranges short: with longer ones any spot near the route is as good as a well chosen one
## (placement() in test/run.gd measures it).
const TOWER_ORDER: Array[String] = ["needler", "bellows", "lantern", "mortar"]
const TOWERS := {
	"needler": {
		"name": "Needler", "cost": 60,
		"about": "Fires a dart straight through three balloons. The longer they stay in its circle, the more it hits.",
		"base": {
			"range": 140.0, "drift": 25.0, "cooldown": 0.85, "damage": 1.0, "pierce": 3, "speed": 640.0,
			"darts": 1, "fan": 0.0, "breaks": false, "drag": 0.0, "grow": 0.0, "far": false, "spin": 0.0,
		},
		"paths": [
			{"name": "Long lance", "levels": [
				{"cost": 80, "count": "pierce", "unit": "balloons", "words": "pierced at once. Breaks armour.",
					"text": "A heavy lance that breaks armour. It hits harder with each balloon it has gone through.",
					"place": "Looking down a line of balloons.",
					"set": {"cooldown": 1.5, "damage": 2.0, "pierce": 8, "range": 172.0, "breaks": true, "speed": 760.0, "grow": 0.5}},
				{"cost": 210, "count": "grow", "unit": "as hard", "words": "on the last in line. Any range.",
					"text": "It aims and flies across the whole sky, through every bend in its line, and is hardest at the end.",
					"place": "Far out, with many bends in one line.",
					"set": {"pierce": 999, "far": true, "range": 200.0, "damage": 1.3, "grow": 0.8, "speed": 900.0}},
				{"cost": 520, "count": "drag", "unit": "lost", "words": "by all a harpoon pulls back.",
					"text": "A harpoon: it pulls whatever it goes through towards itself, back up the route.",
					"place": "Looking down the route, at their backs.",
					"set": {"damage": 2.5, "drag": 130.0}},
			]},
			{"name": "Flurry", "levels": [
				{"cost": 75, "count": "darts", "unit": "darts", "words": "at once, in a fan. Fires faster.",
					"text": "Quick darts that fly out in a fan, and less time between them.",
					"place": "Close to the route, so that all of them hit.",
					"set": {"cooldown": 0.62, "darts": 3, "fan": 0.3, "pierce": 2}},
				{"cost": 190, "count": "spin", "unit": "as fast", "words": "when a crowd is in reach.",
					"text": "Winds up: the more balloons are in reach, the faster it fires.",
					"place": "Where slow air makes them crowd.",
					"set": {"spin": 4.0}},
				{"cost": 480, "count": "darts", "unit": "darts", "words": "in a ring, to every side.",
					"text": "A ring of darts in every direction. It still winds up when they crowd.",
					"place": "Inside a bend, with the route all around.",
					"set": {"cooldown": 0.7, "darts": 12, "fan": TAU, "damage": 1.5, "pierce": 3, "spin": 2.0}},
			]},
		],
	},
	"bellows": {
		"name": "Bellows", "cost": 80,
		"about": "No damage. Puffs balloons back along the route.",
		"base": {
			"range": 98.0, "drift": 20.0, "cooldown": 1.9, "push": 85.0, "cone": 0.7, "chill": 0.0, "slow": 1.0,
			"freeze": 0.0, "crack": 0.0, "crack_count": 0, "catching": false, "whirl": 0.0, "whirl_time": 0.0,
			"share": 0.0, "tear": 0.0, "fling": 0.0,
		},
		"paths": [
			{"name": "Cold front", "levels": [
				{"cost": 90, "count": "slow", "unit": "slower", "words": "and brittle: pops hurt others.",
					"text": "The puff chills: they fly slower and turn brittle. A brittle pop also hits its neighbours.",
					"place": "Just ahead of your other towers.",
					"set": {"chill": 2.6, "slow": 0.6, "crack": 52.0, "crack_count": 2}},
				{"cost": 200, "count": "chill", "unit": "of cold", "words": "that spreads with each pop.",
					"text": "The cold is catching: a brittle pop chills all it hits, so frost runs through a crowd.",
					"place": "Beside quick towers: each pop passes it on.",
					"set": {"catching": true, "chill": 5.0, "crack": 66.0, "crack_count": 4}},
				{"cost": 460, "count": "freeze", "unit": "frozen", "words": "by each puff, on every side.",
					"text": "A blizzard on every side that first freezes balloons solid, then slows them.",
					"place": "Amid your towers, inside a bend.",
					"set": {"cone": 4.0, "freeze": 0.9, "slow": 0.5, "range": 120.0}},
			]},
			{"name": "Whirl", "levels": [
				{"cost": 85, "count": "whirl_time", "unit": "held", "words": "and pulled into a tight clump.",
					"text": "Throws a whirl that pulls balloons into a clump and holds them there.",
					"place": "By a Storm lantern: it loves a clump.",
					"set": {"whirl": 85.0, "whirl_time": 1.3, "cooldown": 4.2}},
				{"cost": 190, "count": "share", "unit": "of a hit", "words": "on one also hurts all it holds.",
					"text": "What it holds shares its wounds: all of them feel a part of the heaviest hit on one.",
					"place": "In reach of a Long lance.",
					"set": {"share": 0.5, "whirl": 105.0, "whirl_time": 1.7}},
				{"cost": 430, "count": "fling", "unit": "lost", "words": "by all it throws back. Hurts, too.",
					"text": "Letting go, it tears at them all and throws them far back up the route.",
					"place": "Amid towers of every kind.",
					"set": {"tear": 0.6, "fling": 760.0, "cooldown": 5.2}},
			]},
		],
	},
	"lantern": {
		"name": "Storm lantern", "cost": 105,
		"about": "Lightning that jumps between balloons close together. No wind can move it.",
		"base": {
			"range": 108.0, "drift": 0.0, "cooldown": 1.35, "damage": 1.0, "jumps": 3, "jump": 72.0,
			"cold_bonus": 1.0, "fence": 0.0, "fence_damage": 0.0, "fork": 0,
			"aura": 0.0, "haste": 0.0, "gathers": false, "beam": 0.0,
		},
		"paths": [
			{"name": "Chain", "levels": [
				{"cost": 95, "count": "jumps", "unit": "balloons", "words": "a strike. Harder on chilled ones.",
					"text": "Lightning jumps on from one to the next, and hits chilled ones twice as hard.",
					"place": "Where a Cold front blows.",
					"set": {"jumps": 7, "cold_bonus": 2.0, "jump": 84.0}},
				{"cost": 220, "count": "fence_damage", "unit": "as hard", "words": "on all that pass between lanterns.",
					"text": "An arc to every other lantern nearby strikes whatever crosses it.",
					"place": "Across from a lantern, amid Needlers and Mortars.",
					"set": {"fence": 240.0, "fence_damage": 6.0}},
				{"cost": 500, "count": "fork", "unit": "more hit", "words": "each time an arc strikes.",
					"text": "Every strike of an arc leaps on into the crowd.",
					"place": "Arcs through slow air, amid Needlers and Mortars.",
					"set": {"fork": 4, "fence_damage": 8.0, "damage": 2.0}},
			]},
			{"name": "Beacon", "levels": [
				{"cost": 90, "count": "haste", "unit": "faster", "words": "fire for all towers in its light.",
					"text": "It rarely strikes itself. Towers in its wide light fire faster, and every dart takes lightning along from it.",
					"place": "Amid many towers, Needlers above all.",
					"set": {"cooldown": 4.0, "aura": 150.0, "haste": 0.25}},
				{"cost": 210, "count": "haste", "unit": "faster", "words": "Lit towers share cold and fire.",
					"text": "Towers in its light share their gifts: cold, embers and armour breaking go into every hit.",
					"place": "By a Cold front, Ember rain and Long lance.",
					"set": {"gathers": true, "aura": 170.0, "haste": 0.35}},
				{"cost": 480, "count": "beam", "unit": "the harm", "words": "to all its beam has swept over.",
					"text": "A beam turns slowly. Whatever it sweeps over takes far more from every hit for a while.",
					"place": "Where the beam looks along the route.",
					"set": {"beam": 330.0, "haste": 0.5}},
			]},
		],
	},
	"mortar": {
		"name": "Mortar", "cost": 130,
		"about": "Lobs a slow firework that bursts among the balloons. The wind carries it a little.",
		"base": {
			"range": 146.0, "drift": 40.0, "cooldown": 2.5, "damage": 1.0, "flight": 1.05, "blast": 56.0,
			"breaks": false, "walk": 0, "roll": 0, "stride": 0.0, "ember": 0.0, "ember_time": 0.0, "rides": false, "feeds": false,
		},
		"paths": [
			{"name": "Grand finale", "levels": [
				{"cost": 110, "count": "damage", "unit": "as hard", "words": "a bigger burst. Breaks armour.",
					"text": "A bigger and harder burst that cracks armour open.",
					"place": "Where armour flies in a crowd.",
					"set": {"damage": 2.0, "blast": 72.0, "breaks": true}},
				{"cost": 240, "count": "walk", "unit": "more bursts", "words": "that walk on with the wind.",
					"text": "The burst walks on with the wind, each one further downwind.",
					"place": "Where the route runs against the wind.",
					"set": {"walk": 3, "stride": 58.0, "damage": 3.5}},
				{"cost": 540, "count": "roll", "unit": "more bursts", "words": "back up the queue of balloons.",
					"text": "More bursts roll up the air current, against the balloons.",
					"place": "Beside towers that hold the crowd.",
					"set": {"walk": 0, "roll": 8, "stride": 66.0, "damage": 3.5}},
			]},
			{"name": "Ember rain", "levels": [
				{"cost": 100, "count": "ember_time", "unit": "of fire", "words": "stays there and singes them.",
					"text": "Embers stay in the air and singe whatever drifts through.",
					"place": "Over slow air, or where a Whirl holds them.",
					"set": {"ember": 58.0, "ember_time": 3.0}},
				{"cost": 220, "count": "ember_time", "unit": "of fire", "words": "that follows the crowd.",
					"text": "The embers ride the current along with the balloons.",
					"place": "Early on the route, in the whole crowd.",
					"set": {"ember_time": 6.0, "rides": true, "damage": 1.3}},
				{"cost": 500, "count": "feeds", "unit": "of fire", "words": "if pops feed it. It grows, too.",
					"text": "Every pop inside feeds the fire: it grows, and burns longer.",
					"place": "Early, with quick towers along its way.",
					"set": {"feeds": true, "damage": 2.2, "cooldown": 2.0}},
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
	"plain": {"speed": 1.0, "size": 1.0, "weight": 1.0, "leak": 0, "them": "crowd",
		"about": "A crowd of plain ones. Spread out, they dodge most shots. In the lull, wide and slow, they pack close and a hit bumps the next."},
	"swift": {"speed": 2.15, "size": 0.8, "weight": 0.8, "leak": 0, "them": "swift ones",
		"about": "Swift ones. Racing by, they dodge most shots. In the lull, where the river is wide and slow, they hang still."},
	"plated": {"speed": 0.8, "size": 1.12, "weight": 1.8, "leak": 1, "them": "plates",
		"about": "Armour. Any hit opens it in the rapids, where long streaks race down the river. Elsewhere only a Long lance or a Grand finale does."},
	"airship": {"speed": 0.42, "size": 1.0, "weight": 8.0, "leak": 20, "them": "airship",
		"about": "An airship: slow and huge, and weakest where it sags in the lull. It bursts into a swarm."},
}

## Light hits do this much of their damage to armour.
const CHIP := 0.15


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


## What the harbour lends after a wave is lost: less each time, and in the end nothing. By then the wave has wearied.
static func comfort(wave: int, tries: int) -> int:
	return clear_bonus(wave) * maxi(0, LOANS - tries)


## A wave that has won twice in a row comes back half as strong: nobody meets the same wall for long.
static func weary(tries: int) -> float:
	return pow(0.5, maxi(0, tries - 1))


## The first loan is one less than this, in clear bonuses.
const LOANS := 4


## Later waves drift faster.
static func hurry(wave: int) -> float:
	return clampf(1.0 + FASTER * (wave - 2), 1.0, FASTEST)


## In the rapids one hit opens all plates this close to it.
const CLATTER := 95.0


## Shut plates are worth this many layers, and light hits only chip them: open them first (Battle.hurt).
static func armour(wave: int) -> float:
	return 7.0 * layer_health(wave)


static func airship_health(wave: int) -> float:
	return 40.0 * pow(wave / 10.0, 1.9) + 10.0


static func clear_bonus(wave: int) -> int:
	return 18 + wave * 4
