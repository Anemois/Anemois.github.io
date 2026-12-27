class_name FeedTips
extends RefCounted
# The one thing that makes each feed work, said at the moment it can be done.

# seconds a line about something that has just happened stays
const STAYS := 5.0

var _leapt := 0.0
var _drips := 0.0


func hear(e: Dictionary, tips: Tips, my_id: int) -> void:
	match e.name:
		"fed":
			tips.learn("fed")
		"shatter":
			if e.by == my_id:
				tips.learn("shatter")
		"leap":
			_leapt = STAYS
		"take":
			if e.id == my_id and _leapt > 0.0:
				tips.learn("leap")


func choose(world: World, hero: Hero, tips: Tips) -> String:
	_leapt -= World.DT
	var flame := world.flame
	if not tips.known.has("shatter") and world.foes.any(func(foe: Foe) -> bool: return foe.state == "frozen" and foe.pos.distance_to(hero.pos) < 420.0):
		return "Frozen!  Strike before it thaws." if not flame.in_hand(hero) else "Frozen!  A blow with both hands breaks them."
	if _leapt > 0.0 and flame.state == Flame.LYING and not tips.known.has("leap"):
		return "The flame leapt away.  Go and get it."
	if flame.in_hand(hero) and Feeds.depth(world, Feeds.PITCH) > 0 and not tips.known.has("drip") \
			and world.foes.any(func(foe: Foe) -> bool: return foe.awake and foe.hp > 0 and foe.pos.distance_to(hero.pos) < 330.0):
		_drips += World.DT
		if _drips > STAYS:
			tips.learn("drip")
		return "It drips fire.  Let them follow you through."
	if not tips.known.has("fed") and flame.burning and world.dishes.any(func(dish: Dictionary) -> bool: return dish.pos.distance_to(hero.pos) < 420.0):
		return "The flame can eat this.  Bring it there."
	return ""
