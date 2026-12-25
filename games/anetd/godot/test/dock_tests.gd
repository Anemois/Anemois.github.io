extends RefCounted
## Tests of the dock: what it says about every level is what the rules do, it covers no tower, and a click buys
## only what is under the mouse. Called by run.gd; `-- only dock` runs just these.

const Hud := preload("res://ui/hud.gd")
const Cell := preload("res://ui/level_cell.gd")
## A tower on the field: its picture with the lowest tip of its rock, and the circle in which it can be grabbed.
const ART := Rect2(-36, -62, 72, 110)
const GRAB := 27.0
## What the hud gets of windows of 1280x720, 1600x720, 1280x960, 1024x768, 1920x1080, 900x506 and 720x900 (stretch "expand").
const WINDOWS: Array[Vector2] = [Vector2(1280, 720), Vector2(1600, 720), Vector2(1280, 960), Vector2(1024, 768),
	Vector2(1920, 1080), Vector2(900, 506), Vector2(720, 900)]

## Set by run.gd: its own expect, arena and run, and the root of the scene.
var expect: Callable
var arena: Callable
var run: Callable
var root: Window

var _hud: Hud
var _battle: Battle
var _holder: Control


func all() -> void:
	numbers()
	_open_hud()
	cells()
	in_sight()
	buying()
	_holder.free()


# ---------------------------------------------------------------- the numbers

## What each level's number is when it is measured in a battle.
func numbers() -> void:
	var said := 0
	for kind in Tuning.TOWER_ORDER:
		for path in 2:
			for level: int in [1, 2, 3]:
				var worth := Plain.number(kind, path, level)
				var real := _measured(kind, path, level)
				# along the river a balloon's own pace changes, so those are as good as a watch
				var slack := 0.25 if Tuning.TOWERS[kind].paths[path].levels[level - 1].count in ["drag", "fling"] else 0.03
				expect.call(absf(worth - real) <= slack * real, "%s %s %d says %.2f, the battle %.2f" % [kind, Tuning.TOWERS[kind].paths[path].name, level, worth, real])
				said += 1
	print("dock: %d of 24 levels measured in a battle" % said)


func _measured(kind: String, path: int, level: int) -> float:
	var battle: Battle = arena.call()
	var route := battle.route
	var at := route.at(500)
	var tower := battle.add_tower(kind, at + Vector2(0, 60), path, level)
	var row: Array[Balloon] = []
	for i in 14:
		row.append(battle._spawn("plain", 5, 460 + 6 * i))
		row[i].lane = 0.0
		row[i].hp = 1e6
	battle._fill_grid()
	match "%s%d%d" % [kind, path, level]:
		"needler01", "needler02":
			# all in one line before the lance
			for i in row.size():
				row[i].pos = tower.pos + Vector2(40 + 8 * i, 0)
			battle._fill_grid()
			Arms._shoot(battle, tower, row)
			battle.darts[0].velocity = Vector2(tower.stats.speed, 0)
			for i in 30:
				Arms.move_darts(battle, Tuning.STEP)
			var hits := row.map(func(b: Balloon) -> float: return 1e6 - b.hp).filter(func(hurt: float) -> bool: return hurt > 0.0)
			return hits.size() if level == 1 else hits.max() / hits.min()
		"needler03":
			return _way_back(battle, row[0], func(b: Balloon) -> void: b.blow(tower.stats.drag))
		"needler11", "needler13":
			Arms._shoot(battle, tower, row)
			return battle.darts.size()
		"needler12":
			var shots: Array[int] = []
			for heat: float in [0.0, 1.0]:
				battle.events.clear()
				for i in 1200:
					tower.crowd = int(Tuning.SPIN_CROWD) if heat > 0.0 else 0
					tower.busy = battle.time
					tower.heat = heat
					for b in row:
						b.d = 500.0
						b.push = 0.0
					battle.step()
				shots.append(battle.events.filter(func(event: Array) -> bool: return event[0] == "fire").size())
			# it fires on whole steps, so a little less than five times
			return 5.0 if absf(shots[1] / float(shots[0]) - 5.0) < 0.5 else shots[1] / float(shots[0])
		"bellows01", "bellows02", "bellows03":
			tower.stats.push = 0.0
			tower.stats.cone = 4.0
			Arms._puff(battle, tower, row)
			tower.wait = 1e6
			var b := row[0]
			if level > 1:
				return b.chill if level == 2 else _seconds(battle, func() -> bool: return b.d > 460.0)
			var free := battle._spawn("plain", 5, b.d)
			battle.step()
			return 1.0 - (b.d - b.was) / (free.d - free.was) if b.was != b.d else 1.0 - b.slow
		"bellows11":
			Arms._throw_whirl(battle, tower, row)
			tower.wait = 1e6
			return _seconds(battle, func() -> bool: return battle.whirls.is_empty())
		"bellows12":
			run.call(battle, 0.3)
			row[0].hp = 1e6
			row[5].hp = 1e6
			battle.hurt(row[0], 10.0, false)
			battle.step()
			return (1e6 - row[5].hp) / 10.0
		"bellows13":
			var b := row[7]
			Arms._throw_whirl(battle, tower, [b] as Array[Balloon])
			tower.wait = 1e6
			_seconds(battle, func() -> bool: return battle.whirls.is_empty())
			return _way_back(battle, b, func(_b: Balloon) -> void: pass)
		"lantern01":
			Arms._strike(battle, tower, row[0])
			return row.filter(func(b: Balloon) -> bool: return b.hp < 1e6).size()
		"lantern02", "lantern03":
			battle.add_tower("lantern", at + Vector2(0, -60))
			var fence: Dictionary = battle.fences()[0]
			Arms._shock(battle, fence, row[0])
			if level == 3:
				return row.filter(func(b: Balloon) -> bool: return b.hp < 1e6).size() - 1
			row[1].hp = 1e6
			var arc := 1e6 - row[0].hp
			Arms._strike(battle, tower, row[1])
			return arc / (1e6 - row[1].hp)
		"lantern11", "lantern12":
			return battle.add_tower("needler", tower.pos + Vector2(60, 0)).haste
		"lantern13":
			battle.hurt(row[0], 5.0, false)
			row[1].lit = 1.0
			battle.hurt(row[1], 5.0, false)
			return (1e6 - row[1].hp) / (1e6 - row[0].hp)
		"mortar01":
			Arms._burst(battle, row[0].pos, tower.stats, 0, 0, Carry.NOTHING)
			var hard := 1e6 - row[0].hp
			row[0].hp = 1e6
			Arms._burst(battle, row[0].pos, Tuning.stats(kind, -1, 0), 0, 0, Carry.NOTHING)
			return hard / (1e6 - row[0].hp)
		"mortar02", "mortar03":
			Arms._lob(battle, tower, [row[13]] as Array[Balloon])
			tower.wait = 1e6
			run.call(battle, 4.0)
			return battle.events.filter(func(event: Array) -> bool: return event[0] == "blast" and event[3] > 0).size()
		"mortar11", "mortar12", "mortar13":
			Arms._lob(battle, tower, row)
			tower.wait = 1e6
			_seconds(battle, func() -> bool: return not battle.embers.is_empty())
			for i in Arms.FED_MOST if level == 3 else 0:
				Arms.feed(battle, battle.embers[0].pos)
			battle.embers[0].d = 0.0
			return _seconds(battle, func() -> bool: return battle.embers.is_empty())
	return 0.0


func _seconds(battle: Battle, over: Callable) -> float:
	for i in 1800:
		if over.call():
			return i * Tuning.STEP
		battle.step()
	return -1.0


## How much later a plain balloon comes than one that is not blown.
func _way_back(battle: Battle, b: Balloon, blow: Callable) -> float:
	for tower in battle.towers:
		tower.wait = 1e6
	b.layers = 2
	b.refresh_pace()
	var free := battle._spawn("plain", 2, b.d)
	free.hp = 1e6
	blow.call(b)
	while b.push > 1.0:
		battle.step()
	return (free.d - b.d) / b.pace


# ---------------------------------------------------------------- the dock itself

func _open_hud() -> void:
	_battle = arena.call(14)
	_battle.gold = 5000
	_hud = Hud.new()
	_hud.atlas = Atlas.new(ImageTexture.create_from_image(Image.create(4, 4, false, Image.FORMAT_RGBA8)))
	_hud.battle = _battle
	_holder = Control.new()
	_holder.size = Tuning.FIELD
	root.add_child(_holder)
	_holder.add_child(_hud)


## Every level has a cell, which says one number, and all words fit.
func cells() -> void:
	var digits := RegEx.create_from_string("\\d+(\\.\\d+)?")
	var told := 0
	for kind in Tuning.TOWER_ORDER:
		for entry: Array in [[-1, 0], [0, 1], [0, 2], [0, 3], [1, 1], [1, 2], [1, 3]]:
			var tower := _battle.add_tower(kind, Vector2(300, 300), entry[0], entry[1])
			_hud.panel.open(tower)
			_hud.update(0.1)
			var shown := _hud.panel.cells.filter(func(cell: Cell) -> bool: return cell.is_visible_in_tree())
			expect.call(shown.size() == (6 if entry[0] < 0 else 3), "%s %s shows %d levels" % [kind, entry, shown.size()])
			for cell: Cell in shown:
				var name := "%s %s %d" % [kind, Tuning.TOWERS[kind].paths[cell.path].name, cell.level]
				var all := cell.number + " " + cell.unit + " " + cell.words.text
				expect.call(digits.search_all(all).size() == 1 and digits.search(cell.number) != null, "%s says \"%s\"" % [name, all])
				expect.call(cell.price == str(Tuning.TOWERS[kind].paths[cell.path].levels[cell.level - 1].cost), "%s has another price" % name)
				expect.call(cell.number_width() <= Cell.SIZE.x - 2 * Cell.MARGIN + 3.0, "%s: \"%s %s\" is too wide" % [name, cell.number, cell.unit])
				expect.call(cell.words.get_line_count() <= 2 and cell.words.size.y <= 38.0, "%s: \"%s\" has %d lines, %.0f high" % [name, cell.words.text, cell.words.get_line_count(), cell.words.size.y])
				if entry[0] < 0:
					told += 1
			_pointing_fits(tower, shown)
			_battle.sell(tower)
	print("dock: %d of 24 levels explained before anything is paid" % told)
	expect.call(told == 24, "only %d levels explained" % told)


## Pointing at each of them: its place, and the longer words when the path is taken, stay in their box.
func _pointing_fits(tower: Tower, shown: Array) -> void:
	var panel := _hud.panel
	for cell: Cell in shown:
		cell.mouse_entered.emit()
		expect.call(panel.pointed == cell.path and panel.pointed_level == cell.level, "pointing at %d %d shows %d %d" % [cell.path, cell.level, panel.pointed, panel.pointed_level])
		var place: String = Tuning.TOWERS[tower.kind].paths[cell.path].levels[cell.level - 1].place
		if tower.path < 0:
			var label := panel._places[cell.path]
			var end := panel._left(cell.path) + panel._half()
			expect.call(label.text == place, "the place of another level")
			expect.call(label.position.x + label.get_minimum_size().x <= end + 4.0, "\"%s\" is %.0f too long" % [place, label.position.x + label.get_minimum_size().x - end])
		else:
			expect.call(panel._more_place.text == place and panel._more_place.get_minimum_size().x < panel._half() - 40.0, "no room for \"%s\"" % place)
			expect.call(panel._more.get_line_count() <= 2, "\"%s\" has %d lines" % [panel._more.text, panel._more.get_line_count()])
		cell.mouse_exited.emit()
	expect.call(panel.pointed == -1, "still pointing")
	expect.call(panel._name.position.x + panel._name.get_minimum_size().x <= panel._left(0) - 2.0, "%s is too long a name" % panel._name.text)


## No tower stands behind the dock, wherever it is and whatever the window's shape, and Start keeps its place.
func in_sight() -> void:
	var area := Tuning.BUILD_AREA
	var hidden := 0
	var tried := 0
	for window in WINDOWS:
		var part := maxf(Tuning.FIELD.x / window.x, Tuning.FIELD.y / window.y)
		_holder.size = (window * part).round()
		var world := ((_holder.size - Tuning.FIELD) / 2.0).round()
		var spots: Array[Vector2] = []
		for x: float in [0.0, 0.25, 0.5, 0.75, 1.0]:
			for y: float in [0.0, 0.25, 0.5, 0.75, 1.0]:
				spots.append(area.position + area.size * Vector2(x, y))
		for chosen in spots:
			var tower := _battle.add_tower("lantern", chosen)
			_hud.panel.open(tower)
			_hud.update(0.1)
			var dock := Rect2(_hud.panel.position, _hud.panel.size)
			for spot in spots:
				tried += 1
				var circle := Rect2(spot - Vector2.ONE * GRAB, Vector2.ONE * GRAB * 2.0)
				if dock.intersects(Rect2(ART.position + spot + world, ART.size)) or dock.intersects(Rect2(circle.position + world, circle.size)):
					hidden += 1
			expect.call(not dock.intersects(Rect2(_hud._start.position, _hud._start.size)), "Start lies under the dock at %s" % window)
			expect.call(Rect2(Vector2.ZERO, _holder.size).encloses(dock), "the dock leaves the window at %s: %s" % [window, dock])
			expect.call(not _hud.bar.visible and _hud.panel.visible, "cards and dock at once")
			_battle.sell(tower)
			_hud.panel.open(null)
	print("dock: hides %d of %d towers in %d windows" % [hidden, tried, WINDOWS.size()])
	expect.call(hidden == 0, "the dock hides %d of %d towers" % [hidden, tried])
	_holder.size = Tuning.FIELD
	_hud.update(0.1)
	expect.call(_hud.bar.visible, "the cards don't come back")


## Real clicks: each cell buys itself or nothing, and stays where it is.
func buying() -> void:
	var panel := _hud.panel
	var asked: Array = []
	var tower: Tower
	panel.wants_upgrade.connect(func(path: int) -> void:
		asked.append(path)
		_battle.upgrade(panel.tower, path)
		panel.refresh())
	for path in 2:
		for level: int in [1, 2, 3]:
			_battle.gold = 5000
			tower = _battle.add_tower("bellows", Vector2(300, 300), path if level > 1 else -1, level - 1)
			panel.open(tower)
			_hud.update(0.1)
			# every other level first
			for cell in panel.cells:
				if cell.is_visible_in_tree() and cell.level != level:
					_click(cell)
			expect.call(asked.is_empty() and tower.level == level - 1, "a level was bought out of turn: %s" % [asked])
			var next: Cell = panel.cells.filter(func(cell: Cell) -> bool: return cell.path == path and cell.level == level)[0]
			var before := panel.cells.map(func(cell: Cell) -> Vector2: return cell.global_position)
			# as fast as a hand can
			_click(next)
			_click(next)
			_hud.update(0.1)
			expect.call(asked == [path] and tower.path == path and tower.level == level, "a double click on level %d bought %s" % [level, asked])
			expect.call(before == panel.cells.map(func(cell: Cell) -> Vector2: return cell.global_position), "the levels moved")
			asked.clear()
			_battle.sell(tower)
	tower = _battle.add_tower("bellows", Vector2(300, 300))
	_battle.gold = 10
	panel.open(tower)
	for cell in panel.cells:
		_click(cell)
	expect.call(asked.is_empty(), "bought without gold")
	_battle.sell(tower)
	panel.open(null)


func _click(cell: Cell) -> void:
	var at := cell.get_global_transform_with_canvas() * (cell.size / 2.0)
	var move := InputEventMouseMotion.new()
	move.position = at
	move.global_position = at
	root.push_input(move, true)
	for down: bool in [true, false]:
		var event := InputEventMouseButton.new()
		event.button_index = MOUSE_BUTTON_LEFT
		event.pressed = down
		event.position = at
		event.global_position = at
		root.push_input(event, true)
