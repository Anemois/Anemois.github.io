class_name Reach
extends RefCounted
# Says why the flame or a friend can't be reached from here. Only the screen of whoever asked hears of it.


# Empty when nothing is in the way.
static func why(world: World, hero: Hero, at: Vector2, most: float) -> String:
	if hero.pos.distance_to(at) > most:
		return "too far"
	if world.dungeon.clear_line(hero.pos, at):
		return ""
	var room := world.dungeon.room_at(at)
	return "a pillar is in the way" if room != null and room == world.dungeon.room_at(hero.pos) else "a wall is in the way"


static func tell(world: World, hero: Hero, at: Vector2, what: String) -> void:
	if what != "":
		world.emit("far", hero.pos, {"id": hero.id, "why": what, "tx": at.x, "ty": at.y})


# A hand stretched out for a flame that lies elsewhere.
static func hand(world: World, hero: Hero) -> void:
	tell(world, hero, world.flame.pos, "the thief has it" if world.flame.thief >= 0 else "too far")


# A call that the bearer can't answer with a throw from where they stand.
static func call_out(world: World, hero: Hero) -> void:
	var friend := Bond.bearer(world)
	if friend != null and friend != hero:
		tell(world, hero, friend.pos, why(world, hero, friend.pos, Bond.REACH))


# A throw that was aimed at a friend and still goes to the floor.
static func throw(world: World, hero: Hero, aim: Vector2) -> void:
	for friend in world.here:
		if friend == hero or friend.pos.distance_to(aim) > (Bond.NEAR_FALLEN if friend.down else Bond.NEAR):
			continue
		var what := why(world, hero, friend.pos, Bond.REACH)
		if what == "" and friend.down and not Bond.can_lift(world):
			what = "the flame is too weak"
		tell(world, hero, friend.pos, what)
		return
