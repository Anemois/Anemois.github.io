extends Node
## Hands what the page says to the room, and what the room does back to the page.
##
## The four largest scripts of the room (a sixth of the engine's start) aren't read before its first picture, unless it is theirs: `_late`.

## what each tells the page, under the bridge's name for it
const LATE := {"Cabinet": "papers", "Lineup": "line", "Projector": "film", "Desk": "case"}

@onready var _bridge := $Bridge
@onready var _camera := $Room/Camera
@onready var _board := $Room/Board
@onready var _table := $Room/Table
@onready var _shelf := $Room/Shelf
@onready var _wanted := $Room/Wanted
@onready var _report := $Room/Report
@onready var _notes := $Room/Notes


func _ready() -> void:
	_bridge.told.connect(_on_told)
	_camera.arrived.connect(func(place: String) -> void:
		for one in _awake(["Lineup", "Projector"]):
			one.arrived(place)
		_table.arrived(place)
		_shelf.arrived(place)
		_wanted.arrived(place)
		_report.arrived(place)
		_notes.arrived(place)
		_bridge.say("arrived", {"place": place}))
	_board.laid.connect(func(corners: Array) -> void: _bridge.say("board", {"at": corners}))
	_table.laid.connect(func(papers: Dictionary) -> void: _bridge.say("map", papers))
	_shelf.laid.connect(func(papers: Dictionary) -> void: _bridge.say("rack", papers))
	_wanted.laid.connect(func(papers: Dictionary) -> void: _bridge.say("wall", papers))
	_report.laid.connect(func(papers: Dictionary) -> void: _bridge.say("report", papers))
	_notes.laid.connect(func(papers: Dictionary) -> void: _bridge.say("notes", papers))
	await _bridge.open()
	# whoever goes there next doesn't wait for them; one a picture, so none holds a walk up for long
	for name_: String in LATE:
		await get_tree().process_frame
		_late(name_)


## One of the four, read now if it wasn't yet. The desk looks at the other three: they come with it.
func _late(name_: String) -> Node3D:
	var it: Node3D = $Room.get_node(name_)
	if it.get_script():
		return it
	if name_ == "Desk":
		for other: String in ["Cabinet", "Lineup", "Projector"]:
			_late(other)
	it.set_script(load("res://stations/%s/%s.gd" % [name_.to_lower(), name_.to_lower()]))
	# it is made ready by coming into the room anew
	var at := it.get_index()
	it.request_ready()
	$Room.remove_child(it)
	$Room.add_child(it)
	$Room.move_child(it, at)
	it.laid.connect(func(papers: Dictionary) -> void: _bridge.say(LATE[name_], papers))
	return it


func _awake(names: Array) -> Array:
	return names.map(func(name_: String) -> Node: return $Room.get_node(name_)).filter(func(it: Node) -> bool: return it.get_script() != null)


func _on_told(message: Dictionary) -> void:
	match message.get("is"):
		"car":
			$Room.pass_by()
		"go":
			$Room.gone_by()
			var place := str(message.get("place", ""))
			var cut: bool = message.get("cut", false) == true
			for name_: String in LATE:
				if name_.to_lower() == ("cabinet" if place == "drawer" else place):
					_late(name_)
			for one in _awake(["Cabinet"]):
				one.visit(place, cut)
			for one in _awake(["Lineup"]):
				one.visit(place)
			_camera.go(place, cut, float(message.get("wait", 0.0)))
			for one in _awake(["Projector"]):
				one.visit(place, cut)
			_table.visit(place, cut)
			_shelf.visit(place)
			_wanted.visit(place)
			_report.visit(place)
			_notes.visit(place)
		"open":
			_late("Desk").open(message)
		"shut":
			_late("Desk").shut(message)
		"spots":
			_late("Desk").lie_under(message)
		"file":
			_late("Cabinet").file(int(message.get("n", 0)), message.get("none", false) == true)
			_late("Desk").stood(int(message.get("picked", -1)))
		"touch":
			_late("Cabinet").touch(int(message.get("i", -1)))
		"line":
			_late("Lineup").line_up(message.get("who", []), message.get("tiers", []), message.get("walk", false) == true)
		"slide":
			_late("Lineup").slide(float(message.get("to", 0.0)), float(message.get("s", 0.0)))
		"lean":
			_late("Lineup").lean(message.get("ids", []))
		"dress":
			_late("Projector" if message.get("what") == "projector" else "Lineup").dress()
		"screen":
			_late("Projector").screen(message)
		"map":
			_table.spread(message)
		"rack":
			_shelf.spread(message)
		"wall":
			_wanted.spread(message)
		"report":
			_report.spread(message)
		"notes":
			_notes.spread(message)
		"thread":
			_late("Projector").thread(message)
		"jam":
			_late("Cabinet").jam()
		"skip":
			_camera.skip()
			for one in _awake(["Cabinet", "Desk", "Lineup", "Projector"]):
				one.skip()
			_table.skip()
