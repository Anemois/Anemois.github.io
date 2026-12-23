class_name Pennants
extends RefCounted
## Standing rules, one for each time the harbour rose, kept for ever. Each asks for another way to build.

const LIST := {
	"loose": {"name": "Loose anchors", "text": "Towers sail at once, even in the middle of a fight. They don't fire on the way.",
		"wants": "Chase the crowd: move a tower ahead of it, again and again.", "color": Color("7fd0c4")},
	"headwind": {"name": "Headwind", "text": "Balloons that fly against the wind are much slower.",
		"wants": "Build where the route runs against the wind.", "color": Color("9cc7ff")},
	"tail": {"name": "Tail shot", "text": "Darts and shells hit up to 80% harder downwind, and up to 30% weaker upwind.",
		"wants": "Stand upwind of the route.", "color": Color("ffb648")},
	"lone": {"name": "Lone watch", "text": "A tower with no other close by fires 70% faster.",
		"wants": "Spread out, wide apart.", "color": Color("c9a2ff")},
	"close": {"name": "Close ranks", "text": "Towers may stand much closer, and each neighbour makes them hit 9% harder.",
		"wants": "One dense crowd at the best spot.", "color": Color("f4694f")},
	"fresh": {"name": "Fresh sails", "text": "A tower that has just sailed far hits 60% harder for that wave.",
		"wants": "Move your best towers every wave.", "color": Color("fff0da")},
	"old": {"name": "Old anchors", "text": "A tower that stays put hits 7% harder with every wave won, up to 56%. Moving it starts over.",
		"wants": "Find places that are good in every wind.", "color": Color("b97b58")},
	"last": {"name": "Last light", "text": "Balloons popped on the last third of the route pay double.",
		"wants": "Let them come close. If you dare.", "color": Color("ffe07a")},
}

const HEADWIND := 0.55
const TAIL_MORE := 0.8
const TAIL_LESS := 0.3
const LONE_FAR := 150.0
const LONE_HASTE := 0.7
const CLOSE_GAP := 34.0
const CLOSE_FAR := 78.0
const CLOSE_MORE := 0.09
const CLOSE_MOST := 6
## A shorter trip than this doesn't make the sails fresh.
const FRESH_FAR := 120.0
const FRESH_MORE := 0.6
const OLD_MORE := 0.07
const OLD_MOST := 8
const LAST_PART := 2.0 / 3.0
const LAST_PAY := 2.0


## After any change to the towers and before every wave: what the rules give each tower where it stands.
static func apply(battle: Battle) -> void:
	if battle.pennants.is_empty():
		return
	for tower in battle.towers:
		tower.zeal = LONE_HASTE if battle.flies("lone") and around(battle, tower.pos, LONE_FAR, false, tower).is_empty() else 0.0
		tower.might = 1.0
		if battle.flies("close"):
			tower.might += CLOSE_MORE * mini(around(battle, tower.pos, CLOSE_FAR, false, tower).size(), CLOSE_MOST)
		if battle.flies("fresh") and tower.fresh == battle.wave:
			tower.might += FRESH_MORE
		if battle.flies("old"):
			tower.might += OLD_MORE * mini(tower.still, OLD_MOST)
		tower.refresh()


static func around(battle: Battle, spot: Vector2, far: float, planned: bool, but: Tower = null) -> Array[Tower]:
	return battle.towers.filter(func(other: Tower) -> bool:
		return other != but and spot.distance_to(other.plan if planned else other.pos) <= far)


## Tail shot: how much harder something hits that flies this way.
static func tail(battle: Battle, way: Vector2) -> float:
	if not battle.flies("tail"):
		return 1.0
	var along := way.normalized().dot(battle.wind)
	return 1.0 + along * (TAIL_MORE if along > 0.0 else TAIL_LESS)
