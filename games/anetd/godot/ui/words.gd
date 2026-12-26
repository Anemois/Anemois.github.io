class_name Words
extends RefCounted
## The game's hints, and what it says after a lost wave: short, for somebody who has never seen it. A line longer than
## about 110 letters is wider than the picture.

const HINTS := {
	"gust": "They slip away! Hold the mouse on the river by your towers, then let go: once a wave you blow them back.",
	"place": "Pick a tower below and put it beside the river of air.",
	"ghost": "The pale river is where the wind takes it next wave. Its dots drift the way the next balloons will.",
	"move": "Drag a tower to the pale river. The words beside it say what its shots will do there. Moving is free.",
	"plain": "A crowd comes next. Spread out, they dodge most shots.\nIn the lull, where the river is wide and slow, they pack close and one hit bumps the next.",
	"swift": "Swift ones come next. Racing by, they dodge most shots.\nIn the lull, where the river is wide and slow, they hang still.",
	"plated": "Armour comes next, and shots glance off it.\nIn the rapids, where the arrows race, any hit knocks it open.",
	"flow": "Balloons race where the river is narrow, and crawl where it is wide.",
	"rise": "You have come far enough to rise to a higher sky. There is no hurry.",
	"start": "Build a whole harbour at once: nothing comes before you press Start.",
	"ships": "Three ships wait at the pier. Each brings a cargo, and the winds of the next 5 waves.",
	"upgrade": "Click a tower to upgrade it. It takes one of its two paths, for good: point at a level to see it first.",
}

## Where each kind can be hurt. That the river is wide or the arrows race there, one sees.
const WEAK := {
	"plain": "They pack close in the lull, where the river is wide and slow.",
	"swift": "They hang still in the lull, where the river is wide and slow.",
	"plated": "Any hit opens it in the rapids, where the arrows race.",
	"airship": "It sags in the lull, where the river is wide and slow.",
}
## What the hits of one tower met there: its name, how many hits, how many glanced off.
const MET := {
	"plain": "%s hit the crowd %d times, and %s glanced off: too spread out there.",
	"swift": "%s hit swift ones %d times, and %s glanced off: they raced by.",
	"plated": "%s hit armour %d times, and %s glanced off: it was shut.",
	"airship": "%s hit the airship %d times, and %s glanced off.",
}
const GOT_THROUGH := {
	"plain": "the crowd was too much for them.", "swift": "the swift ones were too much for them.",
	"plated": "the armour was too much for them.", "airship": "the airship was too much for them.",
}


## The same for a big harbour, where no single tower is the reason: how many hit that kind in its weak place.
const TOO_FEW := {
	"plain": "The crowd got through: %s hit it in the lull,\nwhere the river is wide and slow.",
	"swift": "The swift ones got through: %s hit them in the lull,\nwhere the river is wide and slow.",
	"plated": "Armour got through: %s hit it in the rapids,\nwhere the arrows race.",
	"airship": "The airship got through: %s hit it in the lull,\nwhere the river is wide and slow.",
}
const ENOUGH := {"plain": "the crowd", "swift": "the swift ones", "plated": "the armour", "airship": "the airship"}
## A tower with less than this part of the harbour's worth did not lose the wave alone.
const ALONE := 0.2


## Why a wave was lost, from what its towers really did. blame: see Tally.blame.
static func lost(battle: Battle, worst: String, blame: Dictionary) -> String:
	if blame.is_empty():
		var alone := battle.towers.size() == 1
		return "No tower stood wrong, but %s\nBuild or upgrade one more." % (GOT_THROUGH[worst].replace("them", "it") if alone else GOT_THROUGH[worst])
	if is_shortfall(blame):
		# Bellows and Beacons don't shoot, and the bar at the top counts them too
		var all := "your %d towers" % blame.guns if blame.guns == battle.towers.size() else "the %d towers that shoot" % blame.guns
		if blame.right == blame.guns:
			return "All of %s hit %s in the right place, but not hard enough.\nUpgrade them, or build one more." % [all, ENOUGH[worst]]
		if blame.right * 2 > blame.guns:
			return "%d of %s hit %s in the right place, but not hard enough.\nUpgrade those, or bring the others there." % [blame.right, all, ENOUGH[worst]]
		return TOO_FEW[worst] % ("none of " + all if blame.right == 0 else "only %d of %s" % [blame.right, all])
	var name_of := tower(battle, blame.tower)
	if blame.has("helper"):
		var told: Dictionary = blame.tower.told
		return "%s did not help: %s.\n%s" % [name_of, Tally.line(told), "Drag it to other towers." if blame.tower.kind == "lantern" \
			else "Drag it to the river." if told.m == 0 else "Cold takes hold where the armour is open already."]
	if blame.idle > 0:
		return "%s hit nothing: in this wind the river flows out of its reach.\n%s" % [name_of,
			"Drag it to the river." if blame.idle == 1 else "%d towers are left behind like that. Drag them to the river." % blame.idle]
	if blame.kind == "plated" and blame.opened == 0:
		return "%s hit armour %d times and opened none.\n%s" % [name_of, blame.all, WEAK.plated]
	return "%s\n%s" % [MET[blame.kind] % [name_of, blame.all, "all" if blame.glanced == blame.all else str(blame.glanced)], WEAK[blame.kind]]


static func is_shortfall(blame: Dictionary) -> bool:
	return blame.get("part", 1.0) < ALONE


## "Your Needler on the left": where only when there are others.
static func tower(battle: Battle, which: Tower) -> String:
	var name_of: String = "Your " + Tuning.TOWERS[which.kind].name
	return name_of if battle.towers.size() == 1 else "%s %s" % [name_of, side(which.pos)]


## Where that is in the picture.
static func side(spot: Vector2) -> String:
	var part := spot / Tuning.FIELD
	var across := "left" if part.x < 0.36 else "right" if part.x > 0.64 else ""
	var down := "top" if part.y < 0.36 else "bottom" if part.y > 0.64 else ""
	if down == "":
		return "in the middle" if across == "" else "on the " + across
	return "at the %s" % " ".join(PackedStringArray([down, across])).strip_edges()
