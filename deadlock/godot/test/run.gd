extends SceneTree
## The room without a page: what goes over the bridge, the walks between all places, and that the room comes to rest.
##   python3 dev/deadlock/room.py check

const PLACES: Array[String] = ["board", "cabinet", "drawer", "desk", "lineup", "projector", "table", "shelf", "wanted", "wire", "typewriter"]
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
	await _walks(PLACES, PLACES)
	# a phone stands nearer to its board
	root.size = Vector2i(390, 844)
	await _walks(["board"], PLACES)
	await _walks(PLACES, ["board"])
	root.size = Vector2i(1440, 900)
	await _windows()
	await _board()
	await _cabinet()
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
func _walks(starts: Array[String], goals: Array[String]) -> void:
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
	for from in starts:
		for to in goals:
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


## The board: looked at as the page believes (next/boardplan.js), eight leads on either shape, one of them out at a time.
func _board() -> void:
	var text := FileAccess.get_file_as_string(ProjectSettings.globalize_path("res://").path_join("../next/boardplan.js"))
	var plan: Dictionary = JSON.parse_string(text.get_slice("export const BOARD = ", 1).strip_edges().trim_suffix(";"))
	var place: Place = _room.get_node("Places/board")
	for shape: String in ["wide", "tall"]:
		var view: Dictionary = plan[shape].view
		var ours: Array = [place.middle, place.hold, place.stay] if shape == "wide" else [place.tall_middle, place.tall_hold, place.tall_stay]
		expect(ours[0].is_equal_approx(Vector3(view.middle[0], view.middle[1], 0)) and ours[1].is_equal_approx(Vector2(view.hold[0], view.hold[1])) and is_equal_approx(ours[2], view.stay), "%s: the page and the room look at the board differently" % shape)
		root.size = Vector2i(1440, 900) if shape == "wide" else Vector2i(390, 844)
		go("board", true)
		await _until("still", 60)
		var hung: Node3D = _room.get_node("Still/" + shape.capitalize())
		expect(hung.visible and not _room.get_node("Still/" + ("Tall" if shape == "wide" else "Wide")).visible, "%s: the wrong board hangs" % shape)
		var rest := {}
		for lead: String in plan[shape].leads:
			expect(hung.has_node(lead), "%s: no lead %s" % [shape, lead])
			rest[lead] = (hung.get_node(lead) as Node3D).transform
			var spot: Array = plan[shape].leads[lead]
			var at: Vector3 = (hung.get_node(lead) as MeshInstance3D).get_aabb().get_center() + rest[lead].origin
			var there: Vector2 = Vector2(plan[shape].board[0] + spot[0], plan[shape].board[1] + spot[1] - spot[3] / 2)
			expect(Vector2(at.x, at.y).distance_to(there) < 0.03, "%s: %s hangs elsewhere, the light is older than the plan" % [shape, lead])
		var out := func() -> Array: return rest.keys().filter(func(l: String) -> bool: return not (hung.get_node(l) as Node3D).transform.is_equal_approx(rest[l]))
		for lead: String in ["players", "items"]:
			_bridge.hear(JSON.stringify({"is": "lead", "id": lead}))
			expect(await _until("still", 90) and out.call() == [lead], "%s: %s asked for, out are %s" % [shape, lead, out.call()])
		_bridge.hear('{"is":"lead","id":"nobody"}')
		_bridge.hear('{"is":"lead","id":""}')
		expect(await _until("still", 90) and out.call().is_empty(), "%s: let go, and still out are %s" % [shape, out.call()])
		# another shape of window in the middle of it
		_bridge.hear('{"is":"lead","id":"pro"}')
		await _frames(6)
		root.size = Vector2i(390, 844) if shape == "wide" else Vector2i(1440, 900)
		await _until("still", 90)
		expect(out.call().is_empty(), "%s: a lead stays out when the other board is hung" % shape)


## The drawer: out and in with its folders, turned round halfway, names told only while they can be read, and the same
## measures as the model it was lit as.
func _cabinet() -> void:
	var cabinet: Node3D = _room.get_node("Cabinet")
	# nothing is drawn without a screen, so nothing says that a picture comes
	process_frame.connect(cabinet._lay)
	var told := func() -> Dictionary: return _said.filter(func(m: Dictionary) -> bool: return m.is == "papers").back()
	var read := func(m: Dictionary) -> int: return m.files.filter(func(f: Array) -> bool: return f.size() == 8).size()
	var model := FileAccess.get_file_as_string(ProjectSettings.globalize_path("res://").path_join("../../dev/deadlock/office3d/things.py"))
	expect(model.contains("SEARCH_Y, OUT, DEEP = %s, %.2f," % [cabinet.MIDDLE, cabinet.OUT]) and model.contains("FOLDER = dict(wide=%.2f, high=%.2f, tab=%s, lean=%s)" % [cabinet.WIDE, cabinet.HIGH, cabinet.TAB, cabinet.LEAN]), "the drawer moves by other measures than it was modelled with")
	for shape: Vector2i in [Vector2i(1440, 900), Vector2i(390, 844)]:
		root.size = shape
		go("cabinet", true)
		await _until("still", 60)
		var front: Node3D = cabinet.find_child("Front", true, false)
		var box: Node3D = cabinet.find_child("box", true, false)
		var shut := front.global_position
		expect(not box.visible and told.call().card.size() == 8, "%s: the shut drawer shows its inside, or no card" % shape)
		_say('{"is":"file","n":12}')
		go("drawer")
		expect(await _until("still", 120) and read.call(told.call()) == 12, "%s: %d of 12 names" % [shape, read.call(told.call())])
		expect(absf(front.global_position.distance_to(shut) - cabinet.OUT) < 0.001 and box.visible, "%s: the drawer isn't out" % shape)
		_say('{"is":"touch","i":3}')
		_say('{"is":"touch","i":99}')
		expect(await _until("still", 60) and read.call(told.call()) == 12, "%s: a folder held up hides another's name: %s" % [shape, told.call().files.map(func(f: Array) -> int: return f.size())])
		_say('{"is":"file","none":true}')
		expect(await _until("still", 60) and told.call().slip.size() == 8 and read.call(told.call()) == 0, "%s: no card for nobody" % shape)
		_say('{"is":"file","n":1}')
		await _frames(8)
		_say('{"is":"file","n":5}')
		await _frames(8)
		_say('{"is":"skip"}')
		expect(await _until("still", 60) and read.call(told.call()) == 5, "%s: the last of three searches isn't what stands there" % shape)
		go("cabinet")
		await _frames(12)
		_say('{"is":"jam"}')
		expect(await _until("still", 120) and front.global_position.is_equal_approx(shut) and not box.visible, "%s: a stuck drawer isn't shut" % shape)
		go("drawer")
		await _frames(10)
		go("board")
		expect(await _until("still", 150) and front.global_position.is_equal_approx(shut) and _room.get_node("Cabinet").find_children("*", "MeshInstance3D", true, false).size() == 2, "%s: left halfway, the drawer stays open" % shape)
	process_frame.disconnect(cabinet._lay)
	root.size = Vector2i(1440, 900)


func _say(line: String) -> void:
	_bridge.hear(line)


## The budget of PLAN.md: draw calls, and one picture of light for all of it.
func _cost() -> void:
	var drawn := _room.find_children("*", "MeshInstance3D", true, false)
	var triangles := 0
	for thing: MeshInstance3D in drawn:
		for i in thing.mesh.get_surface_count():
			var arrays := thing.mesh.surface_get_arrays(i)
			triangles += (arrays[Mesh.ARRAY_INDEX].size() if arrays[Mesh.ARRAY_INDEX] else arrays[Mesh.ARRAY_VERTEX].size()) / 3
	expect(drawn.size() < 60, "%d things to draw" % drawn.size())
	expect(triangles < 70000, "%d triangles" % triangles)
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
		if _said.any(func(m: Dictionary) -> bool: return m.is == what):
			return true
	return false
