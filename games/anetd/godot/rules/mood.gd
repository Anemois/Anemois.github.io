class_name Mood
extends RefCounted
## The state each kind is in on each stretch of the river, and what a hit does to it then. The battle, the bot's
## judgement and the words on the screen all ask here.
## Plain ones are strung out and sway aside, but crowd shoulder to shoulder in the lull. Swift ones race and are only
## grazed, but hang still in the lull. Plates are shut until a hit in the rapids (Battle.hurt), and bare after that.
## Whoever is chilled or held by a whirl is caught anywhere, and whoever tumbles. An airship is too big for the cold, but
## sags in the lull. In calm air nobody has a state.

## What is left of a hit on one that is free.
const GLANCE := {"plain": 0.2, "swift": 0.12, "airship": 0.35}
## What a hit does in the lull.
const FULL := {"plain": 1.8, "swift": 2.0, "airship": 1.5}
## And to one that is chilled or held by a whirl anywhere else.
const HELD := 0.55
## The rapids shake bare ones about: hits do this much more there.
const SHAKEN := 4.0
## In the lull a hit on a plain one also knocks into so many that touch it, with this part of its force.
const KNOCK := 0.5
const KNOCK_MOST := 2
const KNOCK_FAR := 34.0
## A place counts as the right one when it sees this part of the time they spend there, and as a poor one below the other.
const GOOD := 0.4
const EDGE := 0.12
## Armour counts as off when the towers before leave less than this of it shut.
const OFF := 0.4
## Words for the right place, and for all others: there they say what becomes of the hits instead of counting seconds.
## Up to the comma it is the state they are in, which is said again after the wave (Tally).
const WORDS := {
	"plain": ["packed close", "spread out, hits glance off"], "swift": ["hanging still", "racing by, hits glance off"],
	"plated": ["armour opens", "armour shut, hits glance off"],
}


## Where this kind is weak in that river, or (-1, -1) in calm air.
static func stretch(route: Route, kind: String) -> Vector2:
	return route.rapids if kind == "plated" else route.lull


static func caught(battle: Battle, b: Balloon) -> bool:
	if b.kind == "plated":
		return b.armour <= 0.0 or b.tumbling or Route.inside(battle.route.rapids, b.d)
	if battle.route.is_calm() or b.tumbling or Route.inside(battle.route.lull, b.d):
		return true
	return b.kind != "airship" and (b.bound > 0 or b.chill > 0.0 or b.frozen > 0.0)


## What part of a hit one feels there. Plates have rules of their own.
static func grip(battle: Battle, b: Balloon) -> float:
	if battle.route.is_calm() or b.kind == "plated":
		return 1.0
	if b.tumbling or Route.inside(battle.route.lull, b.d):
		return FULL[b.kind]
	return HELD if caught(battle, b) else GLANCE[b.kind]
