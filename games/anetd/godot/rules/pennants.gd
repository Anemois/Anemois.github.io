class_name Pennants
extends RefCounted
## Standing rules, one for each time the harbour rose, kept for ever. Each gives and takes, so that
## each asks for another way to build. What they do to a tower is in standing.gd, to the river in route.gd.

const LIST := {
	"loose": {"name": "Loose anchors", "text": "Towers sail at once, even in a fight.",
		"takes": "Close to the river the current tugs at them: they fire 60% slower.",
		"wants": "Stand back from the river, and chase the crowd.", "color": Color("7fd0c4")},
	"headwind": {"name": "Headwind", "text": "Balloons that fly against the wind are much slower.",
		"takes": "Everywhere else hits are 20% weaker.",
		"wants": "Build where the river runs against the wind.", "color": Color("9cc7ff")},
	"tail": {"name": "Tail shot", "text": "Darts and shells hit up to 100% harder downwind.",
		"takes": "Upwind they hit up to 90% weaker.",
		"wants": "Stand upwind of the river.", "color": Color("ffb648")},
	"lone": {"name": "Lone watch", "text": "A tower with no other close by fires 70% faster.",
		"takes": "In company it fires half as fast.",
		"wants": "Spread out, wide apart.", "color": Color("c9a2ff")},
	"close": {"name": "Close ranks", "text": "Towers may stand much closer. Each neighbour makes them hit 12% harder.",
		"takes": "With less than 2 neighbours they hit 40% weaker.",
		"wants": "One dense crowd at the best spot.", "color": Color("f4694f")},
	"fresh": {"name": "Fresh sails", "text": "A tower that has just sailed far hits 60% harder for that wave.",
		"takes": "All others hit 30% weaker.",
		"wants": "Move your best towers every wave.", "color": Color("fff0da")},
	"old": {"name": "Old anchors", "text": "Every wave won without moving a tower adds 12% to all hits, up to 60%.",
		"takes": "One tower that sails, and all begin again, 36% weaker.",
		"wants": "Find places that are good in every wind, and stay.", "color": Color("b97b58")},
	"last": {"name": "Last light", "text": "On the last part of the river pops pay double and hits are twice as hard.",
		"takes": "Before it, hits are half as hard.",
		"wants": "Let them come close. If you dare.", "color": Color("ffe07a")},
}
## Two that ask for the opposite: a harbour with one is never offered the other. Older saves may have both.
const OPPOSITES := {"lone": "close", "close": "lone", "fresh": "old", "old": "fresh"}

const HEADWIND := 0.55
const HEADWIND_LESS := 0.8
const TAIL_MORE := 1.0
const TAIL_LESS := 0.9
const TUG_FAR := 70.0
const TUG_SLOW := 0.6
const LONE_FAR := 150.0
const LONE_HASTE := 0.7
const LONE_SLOW := 0.5
const CLOSE_GAP := 34.0
const CLOSE_FAR := 78.0
const CLOSE_MORE := 0.12
const CLOSE_MOST := 6
const CLOSE_LEAST := 2
const CLOSE_LESS := 0.4
## A shorter trip than this doesn't make the sails fresh.
const FRESH_FAR := 120.0
const FRESH_MORE := 0.6
const FRESH_LESS := 0.3
const OLD_MORE := 0.12
const OLD_MOST := 8
const OLD_LESS := 0.36
const LAST_PART := 0.6
const LAST_PAY := 2.0
const LAST_MORE := 2.0
const LAST_LESS := 0.5


## After any change to the towers and before every wave: what the rules give each tower where it stands.
static func apply(battle: Battle) -> void:
	var rules := battle.outlook.standings[0]
	for tower in battle.towers:
		var others := places(battle.towers, tower)
		tower.zeal = 0.0 if rules.is_plain() else rules.haste(tower.stats, tower.pos, others)
		var might := 1.0 if rules.is_plain() else rules.might(tower.kind, tower.pos, others, tower.still, tower.fresh == battle.wave)
		if might != tower.might:
			tower.might = might
			tower.refresh()


static func places(towers: Array[Tower], but: Tower) -> PackedVector2Array:
	var spots := PackedVector2Array()
	for tower in towers:
		if tower != but:
			spots.append(tower.pos)
	return spots


static func around(battle: Battle, spot: Vector2, far: float, planned: bool, but: Tower = null) -> Array[Tower]:
	return battle.towers.filter(func(other: Tower) -> bool:
		return other != but and spot.distance_to(other.plan if planned else other.pos) <= far)


## Tail shot: how much harder something hits that flies this way.
static func tail(battle: Battle, way: Vector2) -> float:
	return Standing.tail(battle.wind, way) if battle.flies("tail") else 1.0
