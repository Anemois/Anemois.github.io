class_name BotWay
extends RefCounted
# What a bot does with the flame in a fight: it looks at who is there, like a player should.

const HOLD := "hold"
const THROW := "throw"
const SET := "set"
# far from everything made of stone, and let go
const AWAY := "away"
const NEAR := 300.0


# style: always this one, whoever is there. gives_in: even then a stone guard is met in the dark, or the way would end.
static func now(world: World, hero: Hero, style := "", gives_in := true) -> String:
	var room := world.dungeon.room_at(hero.pos)
	if room == null or room.lit or room.kind == "boss" or room.task == Tasks.VIGIL:
		return HOLD
	var n := {"husk": 0, "shade": 0, "warden": 0, "snuffer": 0, "daw": 0}
	for foe in world.foes:
		if foe.hp > 0 and foe.room == room.id and n.has(foe.kind) and foe.state != "flee":
			n[foe.kind] += 1
	var others: int = n.husk + n.shade + n.snuffer
	if style != "":
		return AWAY if (gives_in or style == THROW) and n.warden > 0 and others == 0 and room.task != Tasks.CANDLES else style
	if room.task == Tasks.CANDLES or n.snuffer > 1:
		return HOLD
	if n.warden > 0:
		return SET if n.shade > 0 else AWAY
	if n.daw > 0:
		return HOLD
	# what a fed flame does where it comes down is worth more than its light
	if others > 1 and not world.flame.fed.is_empty():
		return THROW
	if n.shade > 0:
		return SET
	return THROW if n.husk > 1 else HOLD


# Presses what the way asks for while the flame is in the hand.
# lazy: puts it down again at once, however tired it is.
static func act(world: World, hero: Hero, way: String, pad: Pad, beat: bool, lazy := false) -> void:
	var flame := world.flame
	if not flame.burning or not beat or flame.loose > 0.5 and not lazy:
		return
	match way:
		SET:
			if _near(world, hero.pos, NEAR) > 0:
				if hero.relics.has(Relics.ORBIT):
					# there E does something else: throw it at the own feet
					pad.aim = hero.pos + Vector2(6, 0)
					pad.buttons |= Pad.THROW
				else:
					pad.buttons |= Pad.USE
		THROW:
			var at := _crowd(world, hero)
			if at != Vector2.INF:
				pad.aim = at
				pad.buttons |= Pad.THROW
		AWAY:
			var spot := dark_side(world, hero)
			if spot != Vector2.INF:
				pad.aim = spot
				pad.buttons |= Pad.THROW


# Is the lying flame where the way wants it? lazy: for as long as anybody fights. Otherwise only until it begins to
# gutter or a foot hangs over it.
static func leaves(world: World, hero: Hero, way: String, lazy := false) -> bool:
	var flame := world.flame
	if flame.fuel < 14.0:
		return false
	if way == AWAY:
		return world.foes.any(func(foe: Foe) -> bool: return foe.kind == "warden" and foe.hp > 0 and not foe.lit and foe.pos.distance_to(hero.pos) < 520.0)
	if not lazy and (flame.loose > Loose.ALONE or Loose.in_danger(world)):
		return false
	return way != HOLD and _near(world, flame.pos, NEAR + 60.0) > 0


static func _near(world: World, p: Vector2, reach: float) -> int:
	var n := 0
	for foe in world.foes:
		n += int(foe.hp > 0 and foe.awake and foe.kind != "warden" and foe.pos.distance_to(p) < reach and world.dungeon.room_at(foe.pos) == world.dungeon.room_at(p))
	return n


# Where a throw burns the most of them.
static func _crowd(world: World, hero: Hero) -> Vector2:
	var best := Vector2.INF
	var most := 0
	for foe in world.foes:
		if foe.hp <= 0 or not foe.awake or foe.kind in ["warden", "daw"] or foe.pos.distance_to(hero.pos) > 230.0 or not world.dungeon.clear_line(hero.pos, foe.pos):
			continue
		var n := 0
		for other in world.foes:
			n += int(other.hp > 0 and other.pos.distance_to(foe.pos) < 80.0)
		if n > most:
			most = n
			best = foe.pos
	return best


# The nearest place for the flame from where no stone is lit. Vector2.INF: none from here.
static func dark_side(world: World, hero: Hero) -> Vector2:
	var reach := lerpf(Flame.SMALL, Flame.LARGE, sqrt(world.flame.fuel / Flame.FULL)) * Flame.LOW
	var best := Vector2.INF
	var least := INF
	for i in 16:
		var way := Vector2.from_angle(i * TAU / 16.0)
		var far := 0.0
		while far < Flame.RANGE and not world.dungeon.is_solid(hero.pos + way * (far + 24.0)):
			far += 24.0
		if far < 72.0:
			continue
		var p := hero.pos + way * minf(far, Flame.RANGE)
		var cost := 200.0 if world.dungeon.soil_at(p) == Dungeon.WATER else 0.0
		for foe in world.foes:
			if foe.kind != "warden" or foe.hp <= 0 or foe.pos.distance_to(hero.pos) > 520.0:
				continue
			var gap := foe.pos.distance_to(p)
			if gap < reach + 20.0 and world.dungeon.clear_line(p, foe.pos):
				cost += 1000.0
			cost -= gap * 0.2
		if cost < least:
			least = cost
			best = p
	return best if least < 900.0 else Vector2.INF


# When no throw from here leaves the stones in the dark: the corner to walk to first.
static func far_corner(world: World, room: Room) -> Vector2:
	var best := room.entry
	var most := -1.0
	for corner: Vector2 in [Vector2(0, 0), Vector2(1, 0), Vector2(0, 1), Vector2(1, 1), Vector2(0.5, 0), Vector2(0.5, 1), Vector2(0, 0.5), Vector2(1, 0.5)]:
		var area := room.area().grow(-40.0)
		var p := area.position + area.size * corner
		if world.dungeon.is_solid(p):
			continue
		var gap := INF
		for foe in world.foes:
			if foe.kind == "warden" and foe.hp > 0 and foe.room == room.id:
				gap = minf(gap, foe.pos.distance_to(p))
		if gap > most:
			most = gap
			best = p
	return best
