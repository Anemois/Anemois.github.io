extends SceneTree
## The room without a page: what goes over the bridge, the walks between all places, and that the room comes to rest.
##   python3 dev/deadlock/room.py check

const PLACES: Array[String] = ["board", "cabinet", "desk", "lineup", "projector", "table", "shelf", "wanted", "wire", "typewriter"]
## a walk may lean over these, never go through them
const SOLID: Array[String] = ["Desk", "Lamp", "Things", "Chair", "Client", "Cabinet", "Stand", "Books", "Boxes", "Hanging", "Fan"]

var _said: Array[Dictionary] = []
var _failed := 0
var _room: Node3D
var _bridge: Node
var _camera: Camera3D


func _initialize() -> void:
	var main: Node = load("res://main.tscn").instantiate()
	_room = main.get_node("Room")
	_bridge = main.get_node("Bridge")
	_camera = main.get_node("Room/Camera")
	_bridge.said.connect(func(m: Dictionary) -> void: _said.append(m))
	root.add_child(main)
	await _until("still", 120)
	await _words()
	await _walks()
	await _windows()
	_cost()
	print("the room: %d failed" % _failed)
	quit(1 if _failed else 0)


func _words() -> void:
	var board := _camera.global_transform
	go("desk")
	expect(await _until("arrived", 90) and _said[-1].place == "desk", "a walk to the desk doesn't arrive: %s" % [_said])
	var desk := _camera.global_transform
	expect(desk.origin.distance_to(board.origin) > 1.0, "the camera didn't go anywhere")
	expect(await _until("still", 60), "no rest after a walk")

	go("board")
	await _frames(20)
	expect(_camera.global_position.distance_to(board.origin) > 0.1, "a walk isn't a walk")
	_bridge.hear('{"is":"skip"}')
	expect(await _until("arrived", 5) and _camera.global_transform.is_equal_approx(board), "skip doesn't end the walk")

	go("desk", true)
	expect(await _until("arrived", 5) and _camera.global_transform.is_equal_approx(desk), "a cut takes time")
	go("nowhere")
	expect(await _until("arrived", 90) and _camera.global_transform.is_equal_approx(board), "an unknown place isn't the board")
	_bridge.hear('{"is":"dance"}')
	expect(await _until("still", 60), "no rest after a word it doesn't know")


## Every place from every place, and turned round halfway to a third: no jump, nothing walked through, no more than 1.2 s.
func _walks() -> void:
	var solid := {}
	for thing in SOLID:
		var part: MeshInstance3D = _room.get_node("Still/" + thing)
		solid[thing] = part.get_aabb().grow(0.06)
	var inside := AABB(Vector3(-3.95, 0.05, -2.95), Vector3(7.9, 3.1, 8.9))
	var rest := {}
	var walks := 0
	for place in PLACES:
		expect(_room.has_node("Places/" + place), "%s has no place" % place)
		go(place, true)
		await _until("arrived", 5)
		rest[place] = _camera.global_transform
	for from in PLACES:
		for to in PLACES:
			if from == to:
				continue
			for turned: String in ["", PLACES[(PLACES.find(from) + PLACES.find(to) + 3) % PLACES.size()]]:
				go(from, true)
				await _until("arrived", 5)
				var goal := to
				walks += 1
				var way := "%s to %s" % [from, to] + (", turned round to %s" % turned if turned else "")
				var last := _camera.global_transform
				var frames := 0
				var through := {}
				_said.clear()
				go(to)
				while frames < 200 and not (frames > 3 and _said.any(func(m: Dictionary) -> bool: return m.is == "arrived" and m.place == goal)):
					await process_frame
					frames += 1
					if turned and frames == 25:
						_said.clear()
						goal = turned
						go(turned)
					var now := _camera.global_transform
					expect(now.origin.distance_to(last.origin) < 0.45 and now.basis.z.angle_to(last.basis.z) < 0.35, "%s: a jump at frame %d" % [way, frames])
					last = now
					for thing: String in solid:
						if solid[thing].has_point(now.origin):
							through[thing] = true
					if not inside.has_point(now.origin):
						through["the walls"] = true
				expect(frames <= (78 if turned == "" else 104), "%s took %d frames" % [way, frames])
				expect(through.is_empty(), "%s goes through %s" % [way, through.keys()])
				expect(last.is_equal_approx(rest[goal]), "%s ends somewhere else" % way)
	print("%d walks" % walks)


## What a place is for fits on a wide screen, a square one and a phone's.
func _windows() -> void:
	for place in PLACES:
		var at: Place = _room.get_node("Places/" + place)
		for aspect: float in [16.0 / 9, 1.6, 1.0, 0.46]:
			var view := at.view(aspect)
			var half: float = tan(deg_to_rad(view.lens) / 2) * view.eye.distance_to(view.look)
			var size := at.tall_hold if aspect < 1.0 and at.tall_hold != Vector2.ZERO else at.hold
			expect(half * 2 >= size.y - 0.001 and half * 2 * aspect >= size.x - 0.001, "%s doesn't fit at %.2f" % [place, aspect])
			expect(absf(view.eye.x) < 3.95 and view.eye.z > -2.95 and view.eye.z < 5.95 and view.eye.y < 3.15, "%s at %.2f is seen from outside: %s" % [place, aspect, view.eye])


## The budget of PLAN.md: draw calls, and one picture of light for all of it.
func _cost() -> void:
	var drawn := _room.find_children("*", "MeshInstance3D", true, false)
	var triangles := 0
	for thing: MeshInstance3D in drawn:
		for i in thing.mesh.get_surface_count():
			var arrays := thing.mesh.surface_get_arrays(i)
			triangles += (arrays[Mesh.ARRAY_INDEX].size() if arrays[Mesh.ARRAY_INDEX] else arrays[Mesh.ARRAY_VERTEX].size()) / 3
	expect(drawn.size() < 60, "%d things to draw" % drawn.size())
	expect(triangles < 60000, "%d triangles" % triangles)
	print("%d things, %d triangles" % [drawn.size(), triangles])


func go(place: String, cut := false) -> void:
	_bridge.hear(JSON.stringify({"is": "go", "place": place, "cut": cut}))


func expect(ok: bool, message: String) -> void:
	if not ok:
		_failed += 1
		push_error(message)


func _frames(n: int) -> void:
	for i in n:
		await process_frame


## Waits until the room says `what`, at most `n` loops.
func _until(what: String, n: int) -> bool:
	_said.clear()
	for i in n:
		await process_frame
		if not _said.is_empty() and _said[-1].is == what:
			return true
	return false
