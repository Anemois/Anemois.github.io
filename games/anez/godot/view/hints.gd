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
