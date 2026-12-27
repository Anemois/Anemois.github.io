class_name BotWay
extends RefCounted
# What a bot does with the flame in a fight: it looks at who is there, like a player should.

const HOLD := "hold"
const THROW := "throw"
# far from everything made of stone, and let go
const AWAY := "away"
# a throw has to be worth the way through the dark: so far at least, so many at once, and nobody this near to me
const WORTH := 165.0
const CLUMP := 2
const PRESSED := 125.0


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
	if n.warden > 0 and others == 0 and room.task != Tasks.CANDLES and (style == "" or gives_in or style == THROW):
		return AWAY
	if style != "":
		return style
	# a shade can only be struck in the light, and a thief waits for a throw
	if n.shade > 0 or n.daw > 0:
		return HOLD
	return THROW if n.husk + n.snuffer >= CLUMP else HOLD


# Presses what the way asks for while the flame is in the hand. lazy: throws at whoever is there, whatever it costs.
static func act(world: World, hero: Hero, way: String, pad: Pad, beat: bool, lazy := false) -> void:
	if not world.flame.burning or not beat:
		return
	match way:
		THROW:
			var at := _crowd(world, hero, lazy)
			if at != Vector2.INF:
				pad.aim = at
				pad.buttons |= Pad.THROW
		AWAY:
			var spot := dark_side(world, hero)
			if spot != Vector2.INF:
				pad.aim = spot
				pad.buttons |= Pad.THROW


# May the flame lie where it is? Only while there is stone to be broken in the dark. Else it is fetched at once.
static func leaves(world: World, hero: Hero, way: String) -> bool:
	return way == AWAY and world.flame.fuel >= 14.0 \
		and world.foes.any(func(foe: Foe) -> bool: return foe.kind == "warden" and foe.hp > 0 and not foe.lit and foe.pos.distance_to(hero.pos) < 520.0)


# Where a throw burns the most of them, and burns them best.
static func _crowd(world: World, hero: Hero, lazy: bool) -> Vector2:
	var best := Vector2.INF
	var most := 0.0
	for foe in world.foes:
		if foe.hp <= 0 or not foe.awake:
			continue
		var gap := foe.pos.distance_to(hero.pos)
		if not lazy and gap < PRESSED:
			return Vector2.INF
		if foe.kind in ["warden", "daw"] or gap > Flame.RANGE - 10.0 or not world.dungeon.clear_line(hero.pos, foe.pos):
			continue
		if not lazy and (gap < WORTH or not world.dungeon.clear_way(hero.pos, foe.pos) or world.dungeon.soil_at(foe.pos) == Dungeon.WATER):
			continue
		var power := Cast.force(gap)
		var n := 0
		for other in world.foes:
			n += int(other.hp > 0 and other.pos.distance_to(foe.pos) < Cast.reach(power))
		if (lazy or n >= CLUMP) and n * (0.3 + power) > most:
			most = n * (0.3 + power)
			best = foe.pos
	return best


# The nearest place for the flame from where no stone is lit. Vector2.INF: none from here.
static func dark_side(world: World, hero: Hero) -> Vector2:
	var reach := Cast.EMBER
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
