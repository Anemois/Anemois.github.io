class_name Bot
extends RefCounted
# Plays badly but tirelessly: for the tests, and for looking at the game from the page's address (?bot=1).

var hero: Hero
var _presses := 0


func _init(who: Hero) -> void:
	hero = who


func think(world: World) -> Pad:
	var pad := Pad.new()
	var flame := world.flame
	var mine := flame.in_hand(hero) or (flame.state == Flame.ORBIT and flame.holder == hero.id)
	_presses += 1
	var beat := _presses % 24 < 3
	pad.aim = hero.pos + Vector2.RIGHT * 50.0
	if hero.down:
		return pad
	var goal := _goal(world)
	if hero.id == flame.holder or not _up(world.heroes[flame.holder]):
		if not mine and flame.state == Flame.LYING and not _fight_near(world, flame.pos):
			goal = flame.pos
			if hero.pos.distance_to(flame.pos) < 90.0 and beat:
				pad.buttons |= Pad.THROW
	if world.gift_near(hero) >= 0 and beat:
		pad.buttons |= Pad.USE
	var foe := _target(world)
	if foe != null:
		var gap := hero.pos.distance_to(foe.pos)
		pad.aim = foe.pos
		if gap < 82.0 + foe.radius:
			goal = foe.pos + foe.pos.direction_to(hero.pos) * 60.0
			if beat:
				pad.buttons |= Pad.STRIKE
		elif gap < 300.0 or foe == world.boss:
			goal = foe.pos
		if mine and foe == world.boss and gap < 240.0 and beat and flame.burning:
			pad.buttons |= Pad.THROW
	pad.move = _way(world, goal)
	if _presses % 97 == 0:
		pad.buttons |= Pad.DASH
	return pad


func _goal(world: World) -> Vector2:
	var gift: Variant = world.gift_for(hero)
	if gift != null and hero.pos.distance_to(gift.pos) < 700.0:
		return gift.pos
	var bearer := world.heroes[world.flame.holder]
	if bearer != hero and _up(bearer):
		return bearer.pos + Vector2(40, 0)
	if not world.flame.burning:
		var best := world.dungeon.rooms[0]
		for room in world.dungeon.rooms:
			if room.lit and room.brazier.distance_to(hero.pos) < best.brazier.distance_to(hero.pos):
				best = room
		return best.brazier
	if world.stairs_open:
		return world.dungeon.stairs
	for room in world.dungeon.rooms:
		if not room.lit and room.kind != "boss" and (room.parent < 0 or world.dungeon.rooms[room.parent].lit):
			return room.brazier
	return world.boss.pos


func _up(who: Hero) -> bool:
	return not who.down and not who.gone


func _fight_near(world: World, p: Vector2) -> bool:
	return world.boss != null and world.boss.hp > 0 and world.boss.awake and world.boss.pos.distance_to(p) < 320.0 and world.flame.burning


func _target(world: World) -> Foe:
	var best: Foe = null
	for foe in world.foes:
		if foe.hp > 0 and foe.awake and foe.kind != "warden" and hero.pos.distance_to(foe.pos) < 420.0:
			if (foe.kind != "shade" or foe.lit) and world.dungeon.clear_line(hero.pos, foe.pos):
				if best == null or hero.pos.distance_to(foe.pos) < hero.pos.distance_to(best.pos):
					best = foe
	return best if world.flame.burning else null


func _way(world: World, goal: Vector2) -> Vector2:
	if hero.pos.distance_to(goal) < 12.0:
		return Vector2.ZERO
	if world.dungeon.clear_line(hero.pos, goal) and hero.pos.distance_to(goal) < 90.0:
		return hero.pos.direction_to(goal)
	return hero.pos.direction_to(world.dungeon.toward(hero.pos, goal))
