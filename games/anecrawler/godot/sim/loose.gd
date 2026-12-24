class_name Loose
extends RefCounted
# A flame that nobody holds. Husks run to stamp it out, it gutters on the bare floor, and whoever takes it from
# under them makes it flare. A bowl, a lit room and a boss's room keep it safe.

# seconds it lies until heads turn, until it begins to gutter, and until that is at its worst
const CALM := 0.7
const ALONE := 2.0
const SINK := 1.6
# what guttering takes each second at its worst, on top of what it burns anyway
const WASTE := 14.0
# how fast a hand gives it back its strength, in seconds each second
const MEND := 1.6
# a flame as tired as this bursts only weakly
const TIRED := 1.2
# what is left of a two-handed blow when it is at its worst
const COLD := 0.33
const WHIMPER := 1.3
# a stamp: how near the foot has to be, what it takes and how fast the flame skids away
const FOOT := 46.0
const BITE := 11.0
const SKID := 430.0
const SCENT := 330.0
# what it eats of an ember in a hand, and once it gutters
const IN_HAND := 1.15
const SPILT := 0.2
const FLARE_REACH := 122.0
const FLARE_WOUND := 2
const FLARE_SHOVE := 470.0


# Does it lie where nothing keeps it, with somebody up who could fetch it?
static func open(world: World) -> bool:
	var flame := world.flame
	if world.quiet or flame.state != Flame.LYING or not flame.burning or flame.nest or flame.thief >= 0:
		return false
	var room := world.dungeon.room_at(flame.pos)
	return (room == null or not room.lit and room.kind != "boss" and room.kind != "start") and world.nearest(flame.pos) != null


# 0 it still stands, 1 it is at its worst.
static func gutter(flame: Flame) -> float:
	return clampf((flame.loose - ALONE) / SINK, 0.0, 1.0) if flame.state == Flame.LYING else 0.0


# How much of an ember the flame can still eat: more in a hand, little once it gutters.
static func hunger(world: World) -> float:
	var flame := world.flame
	if flame.state in [Flame.HELD, Flame.ORBIT]:
		return IN_HAND
	return SPILT if open(world) and flame.loose > ALONE else 1.0


# How cold the blade of someone with both hands free has grown, 0 to 1.
static func chill(world: World, hero: Hero) -> float:
	return gutter(world.flame) if hero.hot_t <= 0.0 and open(world) else 0.0


static func step(world: World, dt: float) -> void:
	var flame := world.flame
	if flame.skid != Vector2.ZERO:
		flame.pos = world.dungeon.slide(flame.pos, flame.skid * dt, 6.0)
		flame.skid = flame.skid.move_toward(Vector2.ZERO, 950.0 * dt)
	if not open(world):
		flame.loose = 0.0
		return
	var was := flame.loose
	flame.loose += dt
	if Rift.cradled(world):
		flame.loose = minf(flame.loose, maxf(was, ALONE - 0.1))
		return
	if floori((flame.loose - ALONE) / WHIMPER) > floori((was - ALONE) / WHIMPER) and flame.loose >= ALONE:
		world.emit("gutter", flame.pos, {"n": gutter(flame)})
	flame.hurt(world, WASTE * gutter(flame) * dt)
	Wick.smoulder(world, was)


# Does this foe go for the flame now, and not for a hero?
static func tempts(world: World, foe: Foe) -> bool:
	var flame := world.flame
	if flame.loose < CALM or not open(world):
		return false
	# to them it is out of reach over there
	if not foe.flies and Rift.between(world, foe.pos, flame.pos) != null:
		return false
	var room := world.dungeon.room_at(flame.pos)
	return room != null and room.id == foe.room or foe.pos.distance_to(flame.pos) < SCENT and world.dungeon.clear_line(foe.pos, flame.pos)


# The foot comes down. The flame flies from under it, away from whoever could fetch it.
static func stamp(world: World, foe: Foe) -> void:
	var flame := world.flame
	if foe.pos.distance_to(flame.pos) > FOOT + 12.0:
		return
	var hero := world.nearest(flame.pos)
	var way := Vector2.from_angle(foe.strike)
	if hero != null:
		way = (way * 0.6 + hero.pos.direction_to(flame.pos)).normalized()
	flame.poise = -1
	flame.skid = way * SKID
	world.emit("stamp", flame.pos, {"foe": foe.id, "angle": way.angle()})
	flame.hurt(world, BITE)
	if flame.loose > ALONE:
		Wick.blacken(world, Wick.PIECE)


# Is something about to stamp on it, to steal it, or drinking it?
static func in_danger(world: World) -> bool:
	var flame := world.flame
	if flame.state != Flame.LYING or not flame.burning or flame.nest or flame.thief >= 0:
		return false
	for foe in world.foes:
		if foe.hp <= 0:
			continue
		var gap := foe.pos.distance_to(flame.pos)
		if foe.state == "lift" and gap < FOOT + 14.0 or foe.kind == "snuffer" and foe.state == "drink" and gap < 60.0 and not Snuffer.too_hot(flame) or foe.kind == "daw" and foe.state == "dive" and gap < 130.0:
			return true
	return false


# Snatched away at the last moment. No great wound, but they are thrown back.
static func flare(world: World, hero: Hero) -> void:
	hero.safe_t = maxf(hero.safe_t, 0.3)
	world.emit("flare", hero.pos, {"id": hero.id})
	world.burst(hero.pos, FLARE_REACH, FLARE_WOUND, FLARE_SHOVE, hero.id, true)
