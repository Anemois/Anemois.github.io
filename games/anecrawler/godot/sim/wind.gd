class_name Wind
extends RefCounted
# The gusts of the Bellows. They follow from the clock and the floor's seed alone, so every screen has the same.

const EVERY := 9.0
const WARN := 1.7
const BLOW := 1.5
const PUSH := 300.0


# Below 0 calm, 0 to 1 it draws breath, 1 to 2 it blows.
static func phase(world: World) -> float:
	if world.place != Place.BELLOWS or world.quiet:
		return -1.0
	var t := fmod(world.time, EVERY) - (EVERY - WARN - BLOW)
	if t < 0.0:
		return -1.0
	return t / WARN if t < WARN else 1.0 + (t - WARN) / BLOW


static func blows(world: World) -> bool:
	return phase(world) >= 1.0


static func way(world: World) -> Vector2:
	var n := int(world.time / EVERY) + world.seed_id * 31
	return [Vector2.RIGHT, Vector2.DOWN, Vector2.LEFT, Vector2.UP][posmod(hash(n), 4)]


static func step(world: World) -> void:
	var now := floori(phase(world))
	if now != world.wind_was:
		world.wind_was = now
		if now == 0:
			world.emit("breath", world.flame.pos)
		elif now == 1:
			world.emit("gust", world.flame.pos, {"angle": way(world).angle()})
			world.flame.burned.clear()
	world.flame.flare = move_toward(world.flame.flare, 1.0 if now == 1 else 0.0, World.DT * 4.0)
