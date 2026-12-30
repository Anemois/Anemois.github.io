extends SceneTree
## The room without a page: what goes over the bridge, the walks between all places, and that the room comes to rest.
##   python3 dev/deadlock/room.py check

const PLACES: Array[String] = ["board", "cabinet", "drawer", "desk", "lineup", "projector", "table", "shelf", "wanted", "wire", "typewriter"]
## a walk may lean over these, never go through them
const SOLID: Array[String] = ["Desk", "Lamp", "Things", "Chair", "Cabinet", "Table"]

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
	await _desk()
	await _lineup()
	await _projector()
	await _table()
	await _on_wall("Shelf", "shelf", "rack", "item")
	await _on_wall("Wanted", "wanted", "wall", "wanted")
	await _on_wall("Report", "wire", "report", "")
	await _on_wall("Notes", "typewriter", "notes", "")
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
	# a car: its light comes, is gone after its time, and at once when someone walks off
	var paint: ShaderMaterial = load("res://look/still.tres")
	_said.clear()
	_bridge.hear('{"is":"car"}')
	await _frames(90)
	expect((paint.get_shader_parameter("car") as Vector4).w > 0.5, "a car has no light")
	expect(await _until("still", 200) and (paint.get_shader_parameter("car") as Vector4).w == 0.0, "a car's light stays")
	_bridge.hear('{"is":"car"}')
	await _frames(60)
	go("desk")
	expect(await _until("arrived", 90) and (paint.get_shader_parameter("car") as Vector4).w == 0.0, "a car's light goes along to the desk")
	go("board", true)
	await _until("still", 60)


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


## The board: looked at as the page believes (next/boardplan.js), and as large as it says, on either shape of window; the page is
## told where it lies, and that it is out of sight.
func _board() -> void:
	var text := FileAccess.get_file_as_string(ProjectSettings.globalize_path("res://").path_join("../next/boardplan.js"))
	var plan: Dictionary = JSON.parse_string(text.get_slice("export const BOARD = ", 1).strip_edges().trim_suffix(";"))
	var place: Place = _room.get_node("Places/board")
	# (nothing is drawn here, so nothing asks it to)
	var lay: Callable = _room.get_node("Board")._lay
	process_frame.connect(lay)
	for shape: String in ["wide", "tall"]:
		var view: Dictionary = plan[shape].view
		var ours: Array = [place.middle, place.hold, place.stay] if shape == "wide" else [place.tall_middle, place.tall_hold, place.tall_stay]
		expect(ours[0].is_equal_approx(Vector3(view.middle[0], view.middle[1], 0)) and ours[1].is_equal_approx(Vector2(view.hold[0], view.hold[1])) and is_equal_approx(ours[2], view.stay), "%s: the page and the room look at the board differently" % shape)
		root.size = Vector2i(1440, 900) if shape == "wide" else Vector2i(390, 844)
		go("desk", true)
		await _until("still", 60)
		go("board", true)
		await _until("still", 60)
		var hung: Node3D = _room.get_node("Still/" + shape.capitalize())
		expect(hung.visible and not _room.get_node("Still/" + ("Tall" if shape == "wide" else "Wide")).visible, "%s: the wrong board hangs" % shape)
		var size: Array = plan[shape].board
		var box: AABB = (hung.get_node("wall") as MeshInstance3D).get_aabb()
		expect(Vector2(box.size.x, box.size.y).distance_to(Vector2(size[2], size[3])) < 0.03 and Vector2(box.get_center().x, box.get_center().y).distance_to(Vector2(size[0], size[1])) < 0.02,
			"%s: another board than the plan's hangs there, the light is older than the plan" % shape)
		# where the page would put it by itself
		var screen := Vector2(root.size)
		var metre := minf(screen.y / view.hold[1], screen.x / view.hold[0])
		var left: float = 0.5 + (size[0] - size[2] / 2 - view.middle[0]) * metre / screen.x
		var top: float = 0.5 - (size[1] + size[3] / 2 - view.middle[1]) * metre / screen.y
		var told: Array = _said.filter(func(m: Dictionary) -> bool: return m.is == "board").back().at
		expect(told.size() == 8 and absf(told[0] - left) < 0.02 and absf(told[1] - top) < 0.02 and is_equal_approx(told[1], told[3]), "%s: the board lies at %s, not at %.3f, %.3f" % [shape, told, left, top])
		go("desk", true)
		await _until("still", 90)
		expect(_said.filter(func(m: Dictionary) -> bool: return m.is == "board").back().at != told, "%s: the page isn't told that the board has moved" % shape)
	process_frame.disconnect(lay)


## The drawer: out and in with its folders, turned round halfway, names told only while they can be read, and the same
## measures as the model it was lit as.
func _cabinet() -> void:
	var cabinet: Node3D = _room.get_node("Cabinet")
	# nothing is drawn without a screen, so nothing says that a picture comes
	process_frame.connect(cabinet._lay)
	var told := func() -> Dictionary: return _said.filter(func(m: Dictionary) -> bool: return m.is == "papers").back()
	var read := func(m: Dictionary) -> int: return m.files.filter(func(f: Array) -> bool: return f.size() == 8).size()
	var model := FileAccess.get_file_as_string(ProjectSettings.globalize_path("res://").path_join("../../dev/deadlock/office3d/things.py"))
	var desk := FileAccess.get_file_as_string("res://stations/desk/desk.gd")
	expect(model.contains("SEARCH_Y, OUT, DEEP = %s, %.2f," % [cabinet.MIDDLE, cabinet.OUT]) and model.contains("FOLDER = dict(wide=%s, high=%s, tab=%s, lean=%s)" % [cabinet.WIDE, cabinet.HIGH, cabinet.TAB, cabinet.LEAN]) and model.contains("CARD = (%.3f, %.3f, %.3f)" % [cabinet.CARD.x, cabinet.CARD.y, cabinet.CARD.z]) and desk.contains("const WIDE := %s\nconst HIGH := %s\nconst TAB := %s\n" % [cabinet.WIDE, cabinet.HIGH, cabinet.TAB]), "the drawer moves by other measures than it was modelled with")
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


## The folder: out of the drawer, open on the desk right under the page's papers, and back into its place; turned round on
## the way, another one laid in its place, and one that never was in the drawer.
func _desk() -> void:
	var desk: Node3D = _room.get_node("Desk")
	var cabinet: Node3D = _room.get_node("Cabinet")
	process_frame.connect(desk._lay)
	var told := func() -> Dictionary: return _said.filter(func(m: Dictionary) -> bool: return m.is == "case").back()
	expect(desk._paint.get_shader_parameter("skins") != null, "the folder's leather is gone")
	for shape: Vector2i in [Vector2i(1440, 900), Vector2i(390, 844), Vector2i(844, 390)]:
		root.size = shape
		var sheet := [0.512, 0.06, 0.46, 0.92] if shape.x == 1440 else [0.02, 0.065, 0.96, 0.925]
		var cover: Variant = [0.1, 0.06, 0.3, 0.92] if shape.x == 1440 else null
		var spots := JSON.stringify({"sheet": sheet, "cover": cover}).trim_prefix("{").trim_suffix("}")
		go("drawer", true)
		_say('{"is":"file","n":6}')
		await _until("still", 60)
		var kept: Transform3D = cabinet._files[2].global_transform
		# taken: the first picture has it where it stood
		_said.clear()
		_say('{"is":"open","from":2,%s}' % spots)
		go("desk")
		await _frames(3)
		expect(desk._case.visible and desk._case.global_position.distance_to(kept.origin) < 0.05 and not (cabinet._files.size() > 2 and cabinet._files[2].visible), "%s: the folder doesn't come out of the drawer" % shape)
		var read := 0
		var frames := 3
		while frames < 120 and not (_said.any(func(m: Dictionary) -> bool: return m.is == "case" and m.rest)):
			await process_frame
			frames += 1
			if not read and _said.any(func(m: Dictionary) -> bool: return m.is == "case" and m.sheet.size() == 8):
				read = frames
		expect(read > 3 and read < frames and frames <= 78, "%s: to be read after %d frames, open after %d" % [shape, read, frames])
		var last: Dictionary = told.call()
		var want := func(r: Array) -> Array: return [r[0], r[1], r[0] + r[2], r[1], r[0] + r[2], r[1] + r[3], r[0], r[1] + r[3]]
		var off := func(a: Array, b: Array) -> float: return range(8).map(func(i: int) -> float: return absf(a[i] - b[i]) * (shape.x if i % 2 == 0 else shape.y)).max() if a.size() == 8 else INF
		expect(off.call(last.sheet, want.call(sheet)) < 2.5, "%s: the sheet lies %.1f px beside the page's" % [shape, off.call(last.sheet, want.call(sheet))])
		if cover:
			expect(off.call(last.cover, want.call(cover)) < 4.0, "%s: the card lies %.1f px beside the page's" % [shape, off.call(last.cover, want.call(cover))])
		expect(await _until("still", 60), "%s: no rest with a file open" % shape)
		# another file in its place
		_say('{"is":"open","from":-1,%s}' % spots)
		await _frames(8)
		expect(told.call().sheet.is_empty(), "%s: the old file can be read while it is shut" % shape)
		await _until("still", 90)
		expect(told.call().rest, "%s: another file doesn't open" % shape)
		# put away, and the drawer has its folders a little later
		_say('{"is":"shut","back":true}')
		go("drawer")
		await _frames(6)
		_say('{"is":"file","n":6,"picked":2}')
		await _frames(12)
		expect(desk._case.visible and not cabinet._files[2].visible, "%s: the folder is in the drawer before it was carried there" % shape)
		await _until("still", 120)
		expect(not desk._case.visible and cabinet._files[2].visible and cabinet._files[2].global_transform.is_equal_approx(kept), "%s: the folder isn't back in its place" % shape)
		# turned round on the way, twice, and to a place that has no drawer; then at once
		_say('{"is":"open","from":2,%s}' % spots)
		go("desk")
		await _frames(20)
		_say('{"is":"shut","back":true}')
		go("drawer")
		await _frames(10)
		_say('{"is":"open","from":-1,%s}' % spots)
		go("desk")
		await _frames(15)
		_say('{"is":"skip"}')
		await _until("still", 60)
		expect(told.call().rest and desk._case.visible, "%s: skipped, and not open" % shape)
		_say('{"is":"shut"}')
		go("board")
		await _until("still", 120)
		expect(not desk._case.visible, "%s: a folder left on the desk" % shape)
		_say('{"is":"open","from":-1,"cut":true,%s}' % spots)
		go("desk", true)
		await _until("still", 60)
		expect(told.call().rest and off.call(told.call().sheet, want.call(sheet)) < 2.5, "%s: a cut doesn't open it, or elsewhere" % shape)
		_say('{"is":"shut","cut":true}')
		go("board", true)
		await _until("still", 60)
		expect(not desk._case.visible, "%s: a cut leaves it there" % shape)
	process_frame.disconnect(desk._lay)
	root.size = Vector2i(1440, 900)


## The line-up: whoever the page names stands where it says, walks into another order in 0.6 s, and brings the file to the desk.
func _lineup() -> void:
	var wall: Node3D = _room.get_node("Lineup")
	var desk: Node3D = _room.get_node("Desk")
	process_frame.connect(wall._lay)
	var model := FileAccess.get_file_as_string(ProjectSettings.globalize_path("res://").path_join("../../dev/deadlock/office3d/lineup.py"))
	expect(model.contains("FACE = %.2f" % wall.FACE) and model.contains("WALL = (%.2f, %.2f, %.2f, %.2f)" % wall.WALL) and model.contains("BULB = (%.2f, %.2f)" % wall.BULB) and model.contains("SHEET = (%d, %d)" % [wall.SHEET.x, wall.SHEET.y]) and model.contains("%.2f, 1.0)" % wall.FRONT), "the line-up goes by other measures than it was photographed with")
	wall.dress()
	expect(wall.transform.is_equal_approx((_room.get_node("Places/lineup") as Node3D).transform), "the line-up isn't at its place")
	var told := func() -> Dictionary: return _said.filter(func(m: Dictionary) -> bool: return m.is == "line" and m.has("who")).back()
	# how large a label is on the screen
	var across := func(c: Array) -> float: return c[2] - c[0]
	# 44 of them in four tiers, tallest first
	var line := func(turned: bool) -> String:
		var who := []
		var tiers := []
		for i in 44:
			who.append([100 + (43 - i if turned else i), 0.14 + 0.2 + i * 0.4 + (i / 11) * 0.12, 1.64 - i * 0.012])
		for i in 4:
			tiers.append([0.14 + i * 4.52, 0.14 + i * 4.52 + 4.4])
		return JSON.stringify({"is": "line", "who": who, "tiers": tiers, "walk": turned})
	for shape: Vector2i in [Vector2i(1440, 900), Vector2i(390, 844), Vector2i(2560, 1080)]:
		root.size = shape
		_say(line.call(false))
		_say('{"is":"slide","to":0}')
		go("lineup", true)
		expect(await _until("still", 60), "%s: no rest at the line-up" % shape)
		var m: Dictionary = told.call()
		expect(m.who.size() == (7 if shape.x == 1440 else 3 if shape.x == 390 else 10) and m.rest and is_equal_approx(m.at, m.half), "%s: %d stand in view, the line begins at %s of %s" % [shape, m.who.size(), m.at, m.half])
		# as high on the screen as the lines behind them say
		var tops: Array = m.who.map(func(w: Array) -> float: return w[1][5])
		expect(range(1, tops.size()).all(func(i: int) -> bool: return tops[i] > tops[i - 1] and m.who[i][1][0] > m.who[i - 1][1][0]), "%s: they don't stand in order" % shape)
		expect(m.ruler.size() == 8 and m.who.all(func(w: Array) -> bool: return w[1][2] > 1 or (w[2].size() == 8 and w[3].size() == 8)), "%s: no scale, or a hero without a picture, a label or a shadow: %s" % [shape, m])
		# nothing of the page lies over a hero, and their label is on their own plinth
		expect(m.who.all(func(w: Array) -> bool: return w[2].size() < 8 or w[2][1] > w[1][5]), "%s: a label lies over a hero" % shape)
		var up := (m.ruler[7] as float) - (m.ruler[1] as float)
		var even: Vector3 = wall.to_global(Vector3(0, wall.EVEN, wall.FRONT))
		expect(absf(_camera.unproject_position(even).y / shape.y - (m.ruler[1] + up * 8 / 14)) < 0.003, "%s: a plinth at 50%% isn't at its line" % shape)
		# along the line, as far as it goes
		_say('{"is":"slide","to":999,"s":0.3}')
		expect(await _until("still", 90) and int(told.call().who[-1][0]) == 143, "%s: the line's end doesn't come into view" % shape)
		_say('{"is":"slide","to":-5,"s":0}')
		await _until("still", 60)
		# into another order
		_say(line.call(true))
		var frames := 0
		_said.clear()
		while frames < 90 and not (frames > 3 and told.call() and told.call().rest):
			await process_frame
			frames += 1
		expect(frames <= 40 and int(told.call().who[0][0]) == 143, "%s: another order took %d frames, the first is %s" % [shape, frames, told.call().who[0][0]])
		# leaning out, and called back
		var second: int = int(told.call().who[1][0])
		var before: float = across.call(told.call().who[1][2])
		_say(JSON.stringify({"is": "lean", "ids": [second, 9999]}))
		expect(await _until("still", 60) and across.call(told.call().who[1][2]) > before, "%s: nobody leans out" % shape)
		_say('{"is":"lean","ids":[]}')
		expect(await _until("still", 60) and is_equal_approx(across.call(told.call().who[1][2]), before), "%s: they don't lean back" % shape)
		# picked: their file is in their hands before the camera goes, and nobody's name lies over it on the way
		var spots := '"sheet":[0.02,0.065,0.96,0.925],"cover":null'
		var eye := _camera.global_transform
		_said.clear()
		_say(JSON.stringify({"is": "open", "from": -1, "line": second}).trim_suffix("}") + "," + spots + "}")
		_bridge.hear('{"is":"go","place":"desk","wait":0.22}')
		await _frames(12)
		expect(_camera.global_transform.is_equal_approx(eye) and wall._ahead and wall._ahead.id == second and desk._case.visible and desk._case.global_position.distance_to(wall._hands.global_position) < 0.01, "%s: the file isn't in the hands of the one picked" % shape)
		await _frames(18)
		expect(told.call().who.is_empty(), "%s: names lie over the file on its way" % shape)
		expect(await _until("still", 150), "%s: no rest at the desk" % shape)
		expect(desk._way == 1.0 and desk._open == 1.0 and wall._step == 1.0, "%s: the file isn't open, or they went back without it" % shape)
		# and back into their hands, then into the line
		_say(JSON.stringify({"is": "shut", "back": false, "line": second}))
		go("lineup")
		await _until("arrived", 100)
		expect(await _until("still", 90) and not desk._case.visible and wall._ahead == null and wall._step == 0.0 and told.call().who.size() > 1 and told.call().rest, "%s: back at the line-up, the file or its bearer isn't back in place" % shape)
		# turned round on the way, and left for the board
		_say(JSON.stringify({"is": "open", "from": -1, "line": second}).trim_suffix("}") + "," + spots + "}")
		_bridge.hear('{"is":"go","place":"desk","wait":0.22}')
		await _frames(30)
		_say(JSON.stringify({"is": "shut", "line": second}))
		go("lineup")
		await _frames(20)
		_said.clear()
		go("board")
		var gone := false
		for i in 150:
			await process_frame
			gone = gone or _said.any(func(s: Dictionary) -> bool: return s.is == "line" and not s.has("who"))
		expect(gone and not desk._case.visible and wall._ahead == null, "%s: left on the way, something of the line-up stays" % shape)
		# somebody whose file was opened by its address, out of view: Back has them in the middle of it
		_say(JSON.stringify({"is": "shut", "line": 100, "cut": true}))
		_say('{"is":"open","from":-1,"line":-1,"cut":true,%s}' % spots)
		go("desk", true)
		await _until("still", 60)
		_say('{"is":"shut","line":100,"cut":true}')
		go("lineup", true)
		await _until("still", 90)
		expect(told.call().who.any(func(w: Array) -> bool: return int(w[0]) == 100), "%s: whose file is brought back isn't in view" % shape)
	process_frame.disconnect(wall._lay)
	root.size = Vector2i(1440, 900)


## The match projector: its picture lies where the page has it, the machine beside it; a match picked keeps the light, its file comes from there, and
## Back opens the light again.
func _projector() -> void:
	var it: Node3D = _room.get_node("Projector")
	var desk: Node3D = _room.get_node("Desk")
	process_frame.connect(it._lay)
	var model := FileAccess.get_file_as_string(ProjectSettings.globalize_path("res://").path_join("../../dev/deadlock/office3d/projector.py"))
	expect(model.contains("AT, TURN, SIZE = (%.2f, " % it.STANDS) and model.contains("%.2f), 0.50, " % it.DEEP) and model.contains("SHEET = (%d, %d)" % [it.SHEET.x, it.SHEET.y]), "the projector goes by other measures than it was modelled with")
	it.dress()
	expect(it.transform.is_equal_approx((_room.get_node("Places/projector") as Node3D).transform), "the projector isn't at its place")
	var films: Array[Dictionary] = []
	it.laid.connect(func(m: Dictionary) -> void: films.append(m))
	var told := func() -> Dictionary: return films.filter(func(m: Dictionary) -> bool: return m.has("at")).back()
	for shape: Vector2i in [Vector2i(1440, 900), Vector2i(390, 844), Vector2i(2560, 1080)]:
		root.size = shape
		var wide := shape.x > 1000
		var at := [0.014, 0.076, 0.8, 0.9] if wide else [0.02, 0.13, 0.96, 0.86]
		films.clear()
		_say(JSON.stringify({"is": "screen", "at": at, "side": wide}))
		go("projector")
		await _until("arrived", 100)
		expect(await _until("still", 90), "%s: no rest at the projector" % shape)
		var m: Dictionary = told.call()
		var there := [at[0], at[1], at[0] + at[2], at[1], at[0] + at[2], at[1] + at[3], at[0], at[1] + at[3]]
		expect(m.rest and m.at.size() == 8 and range(8).all(func(i: int) -> bool: return absf(m.at[i] - there[i]) < 0.002), "%s: the picture lies at %s, the page has it at %s" % [shape, m.at, there])
		expect(it._on == 1.0 and it._machine.visible == wide and it._beam.visible == wide, "%s: no light, or the machine where there is no space for it" % shape)
		if wide:
			var left := _camera.unproject_position(it.to_global(Vector3(it.STANDS + it._machine.position.x - it.HALF, 1.1, it.DEEP))).x / shape.x
			var right := _camera.unproject_position(it.to_global(Vector3(it.STANDS + it._machine.position.x + it.HALF, 1.1, it.DEEP))).x / shape.x
			expect(left > 0.79 and right < 1.0, "%s: the machine stands from %.2f to %.2f" % [shape, left, right])
		# picked: the light closes in before the camera goes, and nothing of the page lies over the file on its way
		var all: Rect2 = it._all
		var eye := _camera.global_transform
		_say(JSON.stringify({"is": "thread", "at": [at[0], 0.3, at[2], 0.17]}))
		_say('{"is":"open","from":-1,"line":-1,"reel":true,"sheet":[0.02,0.065,0.96,0.925],"cover":null}')
		_bridge.hear('{"is":"go","place":"desk","wait":0.28}')
		await _frames(16)
		expect(_camera.global_transform.is_equal_approx(eye) and it._lit.size.y < all.size.y * 0.4 and desk._case.visible and desk._case.global_position.distance_to(it._hands.global_position) < 0.01, "%s: the light doesn't close in, or the file comes from elsewhere" % shape)
		await _frames(20)
		expect(told.call().at.is_empty(), "%s: the matches lie over the file on its way" % shape)
		expect(await _until("still", 150) and desk._way == 1.0 and desk._open == 1.0 and it._on == 0.0, "%s: no file on the desk, or the light is still on" % shape)
		expect(films.any(func(m: Dictionary) -> bool: return not m.has("at")), "%s: the page isn't told that the picture is out of sight" % shape)
		_say('{"is":"shut","back":false,"line":-1,"reel":true}')
		go("projector")
		await _until("arrived", 100)
		expect(await _until("still", 90) and not desk._case.visible and it._lit.is_equal_approx(all) and it._on == 1.0 and told.call().rest, "%s: back at the projector the picture isn't whole again" % shape)
		# turned round on the way, and a cut
		_say('{"is":"thread"}')
		_say('{"is":"open","from":-1,"line":-1,"reel":true,"sheet":[0.02,0.065,0.96,0.925],"cover":null}')
		go("desk")
		await _frames(25)
		_say('{"is":"shut","line":-1,"reel":true}')
		go("projector")
		expect(await _until("still", 150) and it._lit.is_equal_approx(all) and it._on == 1.0 and not desk._case.visible, "%s: turned round on the way, the picture isn't back" % shape)
		go("board", true)
		expect(await _until("still", 90) and it._on == 0.0 and not it._beam.visible, "%s: the light is on at the board" % shape)
	process_frame.disconnect(it._lay)
	root.size = Vector2i(1440, 900)


## The map table: straight down, the map where the page has it and on the table's wood, told on the whole way there, and forgotten once one has left.
func _table() -> void:
	var it: Node3D = _room.get_node("Table")
	process_frame.connect(it._lay)
	expect(it.transform.is_equal_approx((_room.get_node("Places/table") as Node3D).transform), "the map table isn't at its place")
	var wood: AABB = (_room.get_node("Still/Table") as MeshInstance3D).get_aabb()
	expect(absf(wood.end.y - it.TOP) < 0.004, "the table is %.3f high, the map lies at %.3f" % [wood.end.y, it.TOP])
	var maps: Array[Dictionary] = []
	it.laid.connect(func(m: Dictionary) -> void: maps.append(m))
	for shape: Vector2i in [Vector2i(1440, 900), Vector2i(390, 844), Vector2i(844, 390)]:
		root.size = shape
		var at := [0.0, 0.17, 1.0, 0.514] if shape.y > shape.x else [0.22, 0.018, 0.54, 0.964]
		maps.clear()
		go("table")
		_say(JSON.stringify({"is": "map", "at": at}))
		await _until("arrived", 100)
		expect(await _until("still", 90), "%s: no rest at the table" % shape)
		var there := [at[0], at[1], at[0] + at[2], at[1], at[0] + at[2], at[1] + at[3], at[0], at[1] + at[3]]
		var m: Dictionary = maps.back()
		expect(m.rest and m.at.size() == 8 and range(8).all(func(i: int) -> bool: return absf(m.at[i] - there[i]) < 0.002), "%s: the map lies at %s, the page has it at %s" % [shape, m.at, there])
		expect(maps.filter(func(x: Dictionary) -> bool: return x.has("at") and x.at.size() == 8 and not x.rest).size() > 15, "%s: the map isn't seen on the way" % shape)
		var middle: Vector3 = it._top * Vector3(it._sheet.position.x, it._sheet.end.y, 0)
		expect(middle.x > wood.position.x and middle.z > wood.position.z and it._on == 1.0, "%s: the map hangs over the table's edge, or the lamp is wide" % shape)
		go("board")
		await _until("arrived", 100)
		expect(await _until("still", 90) and not maps.back().has("at") and it._on == 0.0, "%s: the map is still told at the board" % shape)
	process_frame.disconnect(it._lay)
	root.size = Vector2i(1440, 900)


## The item shelf (and the wanted wall, the pros' report, the patch notes): the shelves are told right where the page has them, on every window; an item's folder comes from where the item stands,
## and goes back there. `word`: how they are told, `flag`: what a file from there is told with (none: it comes from under the arm).
func _on_wall(thing: String, place: String, word: String, flag: String) -> void:
	var it: Node3D = _room.get_node(thing)
	var desk: Node3D = _room.get_node("Desk")
	process_frame.connect(it._lay)
	expect(it.transform.is_equal_approx((_room.get_node("Places/" + place) as Node3D).transform), "the %s isn't at its place" % place)
	var racks: Array[Dictionary] = []
	it.laid.connect(func(m: Dictionary) -> void: racks.append(m))
	var told := func() -> Dictionary: return racks.filter(func(m: Dictionary) -> bool: return m.has("at")).back()
	for shape: Vector2i in [Vector2i(1440, 900), Vector2i(390, 844), Vector2i(844, 390)]:
		root.size = shape
		var at := [0.0, 0.126, 1.0, 0.826] if shape.y > shape.x else [0.0, 0.076, 1.0, 0.88]
		racks.clear()
		go(place)
		_say(JSON.stringify({"is": word, "at": at}))
		await _until("arrived", 100)
		expect(await _until("still", 90), "%s %s: no rest at the shelf" % [place, shape])
		var there := [at[0], at[1], at[0] + at[2], at[1], at[0] + at[2], at[1] + at[3], at[0], at[1] + at[3]]
		var m: Dictionary = racks.back()
		expect(m.rest and m.at.size() == 8 and range(8).all(func(i: int) -> bool: return absf(m.at[i] - there[i]) < 0.002), "%s %s: the shelves lie at %s, the page has them at %s" % [place, shape, m.at, there])
		expect(racks.filter(func(x: Dictionary) -> bool: return x.has("at") and x.at.size() == 8 and not x.rest).size() > 10, "%s %s: the shelves aren't seen on the way" % [place, shape])
		var stood := [0.3, 0.42, 0.07, 0.11]
		var file := {"from": -1, "line": -1, flag if flag else "none": true, "stood": stood, "sheet": [0.02, 0.065, 0.96, 0.925], "cover": null}
		_say(JSON.stringify(file.merged({"is": "open"})))
		_bridge.hear('{"is":"go","place":"desk","wait":0.28}')
		await _frames(8)
		var seen := _camera.unproject_position(it._hands.global_position) / Vector2(root.size)
		expect(desk._case.visible and (not flag or desk._case.global_position.distance_to(it._hands.global_position) < 0.01 and absf(seen.x - 0.335) < 0.02 and absf(seen.y - 0.475) < 0.08), "%s %s: the file comes from %s, not from the item" % [place, shape, seen])
		await _frames(28)
		expect(told.call().at.is_empty(), "%s %s: the items lie over the file on its way" % [place, shape])
		expect(await _until("still", 150) and desk._way == 1.0 and desk._open == 1.0 and not racks.back().has("at"), "%s %s: no file on the desk, or the shelves are still told" % [place, shape])
		_say(JSON.stringify({"is": "shut", "back": false, "line": -1, flag if flag else "none": true, "stood": stood}))
		go(place)
		await _until("arrived", 100)
		expect(await _until("still", 90) and not desk._case.visible and told.call().rest and told.call().at.size() == 8, "%s %s: back at the shelf the items can't be seen" % [place, shape])
		# turned round on the way, and one whose place nobody knows
		_say(JSON.stringify(file.merged({"is": "open", "stood": null}, true)))
		go("desk")
		await _frames(25)
		_say(JSON.stringify({"is": "shut", "line": -1, flag if flag else "none": true}))
		go(place)
		await _until("arrived", 100)
		expect(await _until("still", 90) and not desk._case.visible and told.call().at.size() == 8, "%s %s: turned round halfway, the file or the shelves are somewhere else" % [place, shape])
		go("board", true)
		await _until("still", 90)
	process_frame.disconnect(it._lay)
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
