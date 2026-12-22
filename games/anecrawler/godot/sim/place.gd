class_name Place
extends RefCounted
# The kinds of floors. Each has one law about light, its own stone and its own mix of enemies.

const HALLS := "halls"
const CISTERN := "cistern"
const BELLOWS := "bellows"
const TINDER := "tinder"
const ALL: Array[String] = [HALLS, CISTERN, BELLOWS, TINDER]

const NAMES := {HALLS: "The Old Halls", CISTERN: "The Cistern", BELLOWS: "The Bellows", TINDER: "The Tinder Halls"}
const LAWS := {
	HALLS: "Only stone, and the dark",
	CISTERN: "Black water puts the flame out",
	BELLOWS: "The wind rolls a lying flame",
	TINDER: "Dry brush burns, and burns you",
}
const IN := {HALLS: "in the Old Halls", CISTERN: "in the Cistern", BELLOWS: "in the Bellows", TINDER: "in the Tinder Halls"}

# what an enemy counts against a room's budget
const PRICE := {"husk": 1.0, "shade": 1.25, "warden": 1.9, "snuffer": 0.6}
# how often each is drawn there
const MIX := {
	HALLS: {"husk": 4, "shade": 3, "warden": 2, "snuffer": 2},
	CISTERN: {"husk": 3, "shade": 4, "warden": 1, "snuffer": 4},
	BELLOWS: {"husk": 7, "shade": 1, "warden": 2, "snuffer": 1},
	TINDER: {"husk": 5, "shade": 4, "warden": 1, "snuffer": 2},
}


# Enemies worth this much, at most two wardens and three moths among them.
static func draw(rng: RandomNumberGenerator, place: String, budget: float) -> Array[String]:
	var out: Array[String] = []
	var bag: Array[String] = []
	for kind: String in MIX[place]:
		for i in MIX[place][kind]:
			bag.append(kind)
	while budget > 0.45 and out.size() < 14:
		var kind := bag[rng.randi_range(0, bag.size() - 1)]
		if out.count(kind) >= (2 if kind == "warden" else (3 if kind == "snuffer" else 9)) or PRICE[kind] > budget + 0.5:
			kind = "husk"
		out.append(kind)
		budget -= PRICE[kind]
	return out
