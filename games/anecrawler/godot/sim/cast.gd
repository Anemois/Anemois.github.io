class_name Cast
extends RefCounted
# A throw has one number: how far it went. It says how hard the flame comes down, how many it leaps to, and how wide the
# light opens again around whoever goes out there and picks it up.

# this near it is only a puff, and from this far on it lands with all it has. That fells a husk who was not hurt before.
const NEAR := 70.0
const FAR := 320.0
const REACH := [56.0, 138.0]
const WOUND := 14.0
# the fire is shared out: whoever is nearest to the middle gets all of it, and each next one this part of the one before
const SHARE := 0.7
const SHOVE := [340.0, 460.0]
# they are thrown away from the flame, and more yet away from whoever threw it: nobody in front of it is thrown at me
const ONWARD := 1.35
# from this force on it staggers: all but what comes down right at my feet
const STUNS := 0.1
# it flies over whoever stands near me, and catches on the first of these on the last third of its way or the last few steps
const LOW := 0.66
const LAST := 70.0
const BODIES := ["husk", "snuffer", "daw", "drinker"]
# the light of a flame in the air, and of one that lies there: an ember, to be found and not to be lived in
const ALOFT := 150.0
const EMBER := 70.0
# back in a hand: how wide the light opens and how hard it throws back, from the nearest worth it to the furthest
const OPENS := 0.25
const OPEN_REACH := [84.0, 150.0]
const OPEN_SHOVE := [480.0, 600.0]
# nothing else throws as hard as this, and whoever is thrown so by light is dazed for so much longer
const DAZES := 470.0
const DAZE := 0.4
const OPEN_WOUND := 1


# 0 at my feet, 1 as far as counts.
static func force(distance: float) -> float:
	return clampf((distance - NEAR) / (FAR - NEAR), 0.0, 1.0)


static func reach(power: float) -> float:
	return lerpf(REACH[0], REACH[1], power)


static func wound(power: float) -> int:
	return roundi(WOUND * pow(power, 1.4))


# What the nth to be reached gets of a wound, the nearest first: it fells one or two and stirs up the rest.
static func share(damage: int, nth: int) -> int:
	return roundi(damage * pow(SHARE, nth))


# Where a throw at this point comes down: a wall ends it, and a chasm has no use for it.
static func falls(world: World, from: Vector2, aim: Vector2) -> Vector2:
	var way := (aim - from).limit_length(Flame.RANGE)
	var n := maxi(1, ceili(way.length() / 9.0))
	var p := from
	for i in n:
		var next := from + way * float(i + 1) / n
		if world.dungeon.is_wall(next):
			break
		p = next
	return world.dungeon.slide(world.dungeon.ashore(p), Vector2.ZERO, 6.0)


static func burst(world: World, p: Vector2, power: float, by: int) -> void:
	world.burst(p, reach(power), wound(power), lerpf(SHOVE[0], SHOVE[1], power), by, power > STUNS, true)


# The light comes back to a hand, and whoever stands there is thrown back.
static func opens(world: World, hero: Hero, power: float) -> void:
	if power < OPENS:
		return
	var palm := hero.relics.has(Relics.CATCH)
	world.stop(3 + int(4.0 * power), hero.id)
	hero.safe_t = maxf(hero.safe_t, 0.25)
	world.burst(hero.pos, lerpf(OPEN_REACH[0], OPEN_REACH[1], power) * (1.25 if palm else 1.0), OPEN_WOUND + (roundi(Flame.PALM_WOUND * power) if palm else 0),
		lerpf(OPEN_SHOVE[0], OPEN_SHOVE[1], power), hero.id, true, false, "opens")
