class_name Weather
extends RefCounted
## The light over everything: the sky from day to night, the lamps as they fail, the weather each start has.

# usual, boarded up (dusty), petrol (a hot haze), live cars (cold rain), late (the sun is low already)
const TINTS: Array[Color] = [Color.WHITE, Color(0.98, 1.0, 0.62), Color(1.18, 0.80, 0.55), Color(0.55, 0.86, 1.12), Color(1.12, 0.84, 0.80)]
const MOST_DAY: Array[float] = [1.0, 0.92, 1.0, 0.80, 0.52]

var day := 0.0  # how light it is
var lamps := 1.0


func paint(dt: float, world: World, mine: Fighter, behind: float, clock: float, omens: Omens, effects: Effects, rain: MultiMeshInstance3D) -> void:
	var want := 0.0
	match world.phase:
		World.DAY: want = clampf((world.day_time - world.time) / 14.0, 0.12, MOST_DAY[world.start])
		World.DAWN: want = 0.55 if world.night < World.NIGHTS else 0.22
		World.BUS: want = 0.12
		World.WON: want = 0.5
	want *= 1.0 - 0.55 * omens.gloom
	day = move_toward(day, want, dt * 0.22)
	var low := 4.0 * day * (1.0 - day)  # dusk and dawn
	# after the last night they go off one after the other, from the north end towards the bus
	effects.sweep = floorf(world.time / 1.3) * 6.0 if world.phase == World.BUS else (48.0 if world.phase >= World.WON and world.last_run else -9.0)
	var on := 1.0 if world.lit() or world.phase == World.BUS else 0.0
	# the lamps flicker as they fail and as they come back
	lamps = move_toward(lamps, on, dt * 2.5)
	var shown := lamps if lamps == on or randf() > 0.35 else 0.15
	if world.phase == World.NIGHT and world.lit() and world.fuel < World.LOW and world.fuel < World.NIGHT_TIME - world.time:
		# the generator coughs, more and more often
		if sin(clock * 9.0) + sin(clock * 23.0) > lerpf(0.4, 1.5, world.fuel / World.LOW):
			shown *= 0.25
	shown *= omens.dim
	var night := 1.0 - day
	var ambient := (Color(0.20, 0.23, 0.58) * lerpf(0.55, 1.0, shown)).lerp(Color(2.35, 2.25, 1.95), day * day) + Color(0.55, 0.20, 0.16) * low
	ambient += Color(2.6, 2.9, 3.6) * omens.flash * omens.flash
	var sun := Color(0, 0, 0).lerp(Color(3.3, 2.8, 1.9), day * day) + Color(1.5, 0.62, 0.22) * low
	var fog := Color(0.008, 0.009, 0.030).lerp(Color(0.62, 0.60, 0.52), day * day) + Color(0.09, 0.03, 0.03) * low
	# every start has its own weather, so that the same crossing looks like another place
	var tint := Color.WHITE.lerp(TINTS[world.start], 0.35 + 0.65 * day)
	ambient *= tint
	sun *= tint
	fog *= tint
	var v := func(c: Color) -> Vector4: return Vector4(c.r, c.g, c.b, 0)
	var at := mine.seen(clampf(behind / World.STEP, 0, 1))
	var values := {
		"clock": clock, "ambient": v.call(ambient), "sun": v.call(sun), "fog": v.call(fog),
		"night": clampf(night * 1.6 - 0.3, 0.0, 1.0), "lamp_power": shown * clampf(night * 1.5 - 0.15, 0.0, 1.0),
		"lamp_sweep": effects.sweep, "flash": effects.flash, "boom": effects.boom,
		"torch": Vector4(at.x, 1.2, at.y, (0.45 if mine.alive else 0.0) * night * (1.0 + 1.6 * (1.0 - lamps))),
		"torch_way": Vector4(mine.aim.x, -0.07, mine.aim.y, 0), "hero": Vector4(at.x, 0, at.y, 0),
		"bus": Vector4(Block.BUS.x, 0, Effects.bus_at(world).z - 3.8, 1.3 * float(world.bus_in > 0.0)),
	}
	for k: String in values:
		RenderingServer.global_shader_parameter_set(k, values[k])
	rain.multimesh.visible_instance_count = int(420 * clampf(1.0 - day * 0.9 + omens.gloom + (0.45 if world.start == Roads.CARS else 0.0), 0.0, 1.0))
	RenderingServer.set_default_clear_color(fog.linear_to_srgb())
