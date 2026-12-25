class_name Hints
extends RefCounted
## The notes in the street that teach by the moment, and the marks at its edges. What matters most is the voice's
## (Advice): these are what is good to know when it has nothing to say.


## Short notes next to what they are about, until the player has done it once. `said` is what the voice is saying.
static func collect(hud: Hud, world: World, me: int, tips: Dictionary, clock: float, camera: Camera3D, said := {}) -> void:
	hud.hints = []
	hud.arrows = []
	hud.alarms = []
	hud.target = said.get("at", Vector2.ZERO)
	hud.one_thing = hud.target if said.get("urgent", false) and said.what in ["can", "pour", "fix"] else Vector2.ZERO
	if hud.screen != "":
		return
	for car in world.noises.cars if not hud.one_thing else []:
		var on_car := Noises.car_middle(car)
		hud.alarms.append(camera.unproject_position(Vector3(on_car.x, 2.6, on_car.y)))
	if world.pouring():
		for g: int in world.gates():
			var gate := Block.GATES[g].get_center()
			hud.arrows.append(camera.unproject_position(Vector3(gate.x, 0, gate.y)))
	var mine := world.player(me)
	hud.body = Rect2()
	if not mine or not mine.standing():
		return
	var on := camera.unproject_position(Vector3(mine.pos.x, 0.8, mine.pos.y))
	hud.body = Rect2(on - Vector2(26, 34), Vector2(52, 68))
	var over := func(p: Vector2, high: float) -> Vector2: return camera.unproject_position(Vector3(p.x, high, p.y))
	hud.hints.append_array(Jobs.notes(world, mine, tips, over))
	if not said.get("urgent", false):
		hud.hints.append_array(_street(world, mine, tips, over))
	if said:
		if said.urgent:
			hud.hints = hud.hints.filter(func(h: Array) -> bool: return h.size() > 2 and h[2] > 0.0)
		elif world.phase == World.DAY and said.what != "car":
			hud.hints.append_array(Tonight.notes(world, mine, over))
			if said.what == "build":
				hud.hints.append(["R: TURN   RIGHT CLICK: TAKE BACK", hud.get_local_mouse_position() + Vector2(0, 74)])
		hud.hints = hud.hints.slice(0, 1)
		return
	hud.hints.append_array(Tonight.notes(world, mine, over))
	if world.phase == World.DAY:
		if not mine.ready and mine.pos.distance_to(Block.BELL) < 2.2:
			hud.hints.append(["HOLD E: %s" % ("READY FOR THE NIGHT" if world.players.size() > 1 else "START THE NIGHT"), over.call(Block.BELL, 2.6), mine.using])
		var parked := world.noises.car_at(mine.pos, 4.0)
		if parked >= 0 and parked != world.strays.car and not tips.has("alarm") and not tips.has("wired"):
			hud.hints.append(["ITS ALARM STILL WORKS: IT WILL CALL THEM AT NIGHT", over.call(Noises.car_middle(parked), 2.6) + Vector2(0, -36)])
		if not tips.has("crate") and tips.has("pour"):
			for c in world.crates:
				if mine.pos.distance_to(c[0]) < 9.0:
					hud.hints.append(["WALK OVER IT", over.call(c[0], 1.4)])
					break
	elif world.phase == World.NIGHT:
		var calm := Jobs.line(world, me) == ""  # with friends the line on top is enough to read
		if calm and not tips.has("swap") and clock < tips.get_or_add("swap_until", clock + 12.0):
			hud.hints.append(["THE SHOTGUN CALLS THEM. THE NAIL GUN DOESN'T: F", over.call(mine.pos + Vector2(0, 3.4), 0.0)])
		elif not tips.has("throw") and world.time > 30.0:
			hud.hints.append(["Q: THROW A FIRECRACKER, THEY FOLLOW THE NOISE", over.call(mine.pos + Vector2(0, 3.4), 0.0)])
		elif not tips.has("barrel"):
			for b in world.barrels:
				if b.distance_to(mine.pos) < 9.0 and world.horde.crowd[Block.cell_of(b + Vector2(1, 0))] > 0:
					hud.hints.append(["SHOOT IT", over.call(b, 1.6)])
					break
		if calm and world.lit() and world.time > 1.5 and clock < tips.get_or_add("hum_until", clock + 8.0):
			hud.hints.append(["ITS HUM HIDES YOUR STEPS WHILE IT RUNS", over.call(Block.GENERATOR, 3.0)])
		var parked := world.noises.car_at(mine.pos, 8.0)
		if parked >= 0 and not tips.has("alarm"):
			hud.hints.append(["RIGHT CLICK IT: ITS ALARM CALLS THEM AWAY" if parked in world.noises.wired else "SHOOT OR SHOVE IT: THE ALARM CALLS THEM AWAY", over.call(Noises.car_middle(parked), 2.6) + Vector2(0, -36)])
	elif world.phase == World.BUS:
		var text := ("THE BUS COMES HERE IN %d" % ceili(World.BUS_COMES - world.time) if world.bus_in < 1.0 else "THE BUS: GET IN") if world.bus_wait <= 0.0 else "THE BUS LEAVES IN %d" % ceili(World.BUS_WAIT - world.bus_wait)
		hud.hints.append([text, over.call(Block.BUS, 2.5)])


## What the street itself can do, next to whoever stands beside it, until it was done twice.
static func _street(world: World, mine: Fighter, tips: Dictionary, over: Callable) -> Array[Array]:
	var out: Array[Array] = []
	if world.phase > World.NIGHT or mine.crowding > 1:
		return out
	var g := world.ground
	if mine.carrying:
		# not where it belongs into the tank
		if tips.get("spill", 0) < 12 and mine.task != "spill" and mine.pos.distance_to(Block.GENERATOR) > 5.0:
			out.append(["HOLD E: SPILL IT. PETROL BURNS", over.call(mine.pos + Vector2(0, 2.6), 0.0)])
		return out
	for i in Block.LAMPS.size() if tips.get("lamp", 0) < 2 and g.open else 0:
		var foot := Block.LAMPS[i]
		if not g.lamps.has(i) and mine.pos.distance_to(foot) < 4.0 and _wet_near(g, foot):
			out.append(["RIGHT CLICK: INTO THE WATER", over.call(foot, 4.7)])
			return out
	for i in Block.HYDRANTS.size() if tips.get("hydrant", 0) < 2 else 0:
		if not i in g.open and mine.pos.distance_to(Block.HYDRANTS[i]) < 4.5:
			out.append(["RIGHT CLICK: OPEN IT", over.call(Block.HYDRANTS[i], 1.7)])
			return out
	return out


## Could a lamp that stands here reach water, and none has yet?
static func _wet_near(g: Ground, foot: Vector2) -> bool:
	for k in 8:
		for far: float in [1.0, 2.5, Ground.LAMP_LONG]:
			var cell := Block.cell_of(foot + Vector2.from_angle(k * TAU / 8.0) * far)
			if g.water[cell] and not g.live[cell]:
				return true
	return false
