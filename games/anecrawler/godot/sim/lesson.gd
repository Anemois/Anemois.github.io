class_name Lesson
extends RefCounted
# What would have saved a hero: read from how they lost their last lives. The next run says it again when the same danger
# first shows itself.

const KEPT := 12
# a life lost longer before the end than this belongs to another fight
const FIGHT := 30.0
const NEAR := 150.0

# id -> [on the last screen, when it shows itself again]
const SAID := {
	"crowd": ["%s husks at once.  Step back into a lit room to breathe: they follow nobody in there.", "Many husks.  They follow nobody into a lit room."],
	"dark": ["Husks run in the dark and shuffle in the light.  After a throw, go and get the flame at once.", "Husks run in the dark.  Get the flame back at once."],
	"dash": ["A husk leans back before it strikes.  Press Space then, and you dash through the blow.", "It leans back, then strikes.  Space  dash through the blow."],
	"back": ["A husk leans back before it strikes.  One step away, then hit it.", "It leans back, then strikes.  One step away, then hit it."],
	"leap": ["A shade's eyes flare before it leaps.  Step aside, then strike while it lies there.", "Its eyes flare, then it leaps.  Step aside, then strike."],
	"stone": ["The circle on the floor shows where the stone arm falls.  Walk out of it.", "Walk out of the circle before the stone arm falls."],
	"ring": ["The ring of cold runs outward.  Dash through it when it reaches you.", "Space  dash through the ring of cold."],
	"cold": ["The flame was out, and the cold bites in the dark.  Any burning brazier lights it again.", "The flame is weak.  Kills feed it, before it goes out."],
	"fire": ["Fire burns you too.  Let the brush burn down before you walk there.", "Brush burns you too.  Keep the flame out of it."],
	"drinker": ["It strikes less while it drinks.  Leave the flame lying, and hit the open heart.", "Leave the flame lying, then strike its open heart."],
	"dusk": ["Dusk bleeds only in the light.  Fight it beside the flame, and step out of its lane.", "Fight Dusk beside the flame.  Step out of its lane."],
	"glare": ["Glare bleeds only in the dark.  Throw the flame away from it, then strike.", "Throw the flame away from Glare, then strike."],
	"bell": ["Only fire opens the Bell.  Run from candle to candle, and never stand still.", "Candle to candle.  Never stand still under the Bell."],
	"far": ["The flame lay too far away.  Throw it only as far as you can run.", "Throw the flame only as far as you can run."],
	"rift": ["The Rift's fire waits for you.  When they come, step off the plate and fight.", "Step off the plate and fight.  The fire waits."],
	"embers": ["In the Rift only kills feed the flame.  Shove them into the chasm: that counts too.", "Only kills feed the flame here.  The chasm counts."],
	"weak": ["The flame was too weak to lift you.  Kill with it in your hand, and it grows.", "The flame grows weak.  Kill with it in your hand."],
}
const COUNTS := ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"]


# Called when a hero loses a life, on the screen where they live.
static func note(world: World, hero: Hero, by: String) -> void:
	var flame := world.flame
	var husks := 0
	for foe in world.foes:
		husks += int(foe.kind == "husk" and foe.hp > 0 and foe.awake and foe.pos.distance_to(hero.pos) < NEAR)
	hero.wounds.append({"by": by, "t": world.time, "depth": world.depth, "lit": world.is_lit(hero.pos), "husks": husks, "dash": hero.dash_rest <= 0.0, "held": flame.in_hand(hero),
		"rift": _in_rift(world, hero.pos), "far": not flame.in_hand(hero) and flame.pos.distance_to(hero.pos) > Fallen.reach(flame), "weak": not flame.burning or flame.fuel < Flame.REVIVE})
	if hero.wounds.size() > KEPT:
		hero.wounds.remove_at(0)


static func _in_rift(world: World, p: Vector2) -> bool:
	var room := world.dungeon.room_at(p)
	return room != null and room.task == Tasks.RIFT and not room.lit


# What one lost life teaches. In the Rift nobody can keep the flame beside them, or step back into the light.
static func of(wound: Dictionary) -> String:
	match wound.by:
		"cold":
			return "embers" if wound.rift else "cold"
		"husk":
			if wound.rift and (wound.husks >= 3 or not wound.lit):
				return "rift"
			if wound.husks >= 3:
				return "crowd"
			if not wound.lit:
				return "dark"
			return "dash" if wound.dash else "back"
		"shade":
			return "leap"
		"warden":
			return "stone"
	return wound.by if SAID.has(wound.by) else ""


# The one lesson of the last fight: what cost the most lives there, the last one counting double.
static func choose(hero: Hero) -> String:
	if hero.wounds.is_empty():
		return ""
	var last := hero.wounds[-1]
	var votes := {}
	for wound in hero.wounds:
		var id := of(wound)
		if id != "" and wound.depth == last.depth and last.t - wound.t < FIGHT:
			votes[id] = votes.get(id, 0.0) + (2.0 if wound == last else 1.0)
	# down for good only because of the flame, after blows of many kinds
	if (last.weak or last.far) and not last.rift:
		votes["weak" if last.weak else "far"] = 1.5
	var best := ""
	for id: String in votes:
		if best == "" or votes[id] > votes[best]:
			best = id
	return best


static func say(hero: Hero) -> String:
	var id := choose(hero)
	if id == "":
		return ""
	var text: String = SAID[id][0]
	if not text.contains("%s"):
		return text
	var most := 3
	for wound in hero.wounds.slice(-4):
		most = maxi(most, wound.husks)
	return text % COUNTS[mini(most, COUNTS.size() - 1)]


# Does the danger of this lesson show itself in this part of the world?
static func looms(id: String, world: World, view: Rect2) -> bool:
	var there := {}
	for foe in world.foes:
		if foe.awake and foe.hp > 0 and view.has_point(foe.pos):
			there[foe.kind] = there.get(foe.kind, 0) + 1
	match id:
		"rift":
			return _in_rift(world, view.get_center()) and not there.is_empty()
		"embers":
			return _in_rift(world, view.get_center())
		"crowd":
			return there.get("husk", 0) >= 3
		"dark", "dash", "back":
			return there.has("husk")
		"leap":
			return there.has("shade")
		"stone":
			return there.has("warden")
		"ring":
			return not world.rings.is_empty()
		"cold", "weak":
			return world.flame.burning and world.flame.fuel < 45.0
		"fire":
			return not world.hot.is_empty()
		"far":
			return world.flame.state == Flame.LYING and not there.is_empty() and not world.flame.nest
	return there.has(id)
