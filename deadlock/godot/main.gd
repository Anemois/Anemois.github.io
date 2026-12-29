extends Node
## Hands what the page says to the room, and what the room does back to the page.

@onready var _bridge := $Bridge
@onready var _camera := $Room/Camera
@onready var _board := $Room/Board
@onready var _cabinet := $Room/Cabinet
@onready var _lineup := $Room/Lineup
@onready var _projector := $Room/Projector
@onready var _table := $Room/Table
@onready var _shelf := $Room/Shelf
@onready var _wanted := $Room/Wanted
@onready var _report := $Room/Report
@onready var _notes := $Room/Notes
@onready var _desk := $Room/Desk


func _ready() -> void:
	_bridge.told.connect(_on_told)
	_camera.arrived.connect(func(place: String) -> void:
		_lineup.arrived(place)
		_projector.arrived(place)
		_table.arrived(place)
		_shelf.arrived(place)
		_wanted.arrived(place)
		_report.arrived(place)
		_notes.arrived(place)
		_bridge.say("arrived", {"place": place}))
	_board.laid.connect(func(corners: Array) -> void: _bridge.say("board", {"at": corners}))
	_lineup.laid.connect(func(papers: Dictionary) -> void: _bridge.say("line", papers))
	_projector.laid.connect(func(papers: Dictionary) -> void: _bridge.say("film", papers))
	_table.laid.connect(func(papers: Dictionary) -> void: _bridge.say("map", papers))
	_shelf.laid.connect(func(papers: Dictionary) -> void: _bridge.say("rack", papers))
	_wanted.laid.connect(func(papers: Dictionary) -> void: _bridge.say("wall", papers))
	_report.laid.connect(func(papers: Dictionary) -> void: _bridge.say("report", papers))
	_notes.laid.connect(func(papers: Dictionary) -> void: _bridge.say("notes", papers))
	_cabinet.laid.connect(func(papers: Dictionary) -> void: _bridge.say("papers", papers))
	_desk.laid.connect(func(papers: Dictionary) -> void: _bridge.say("case", papers))


func _on_told(message: Dictionary) -> void:
	match message.get("is"):
		"go":
			var place := str(message.get("place", ""))
			var cut: bool = message.get("cut", false) == true
			_cabinet.visit(place, cut)
			_lineup.visit(place)
			_camera.go(place, cut, float(message.get("wait", 0.0)))
			_projector.visit(place, cut)
			_table.visit(place, cut)
			_shelf.visit(place)
			_wanted.visit(place)
			_report.visit(place)
			_notes.visit(place)
		"open":
			_desk.open(message)
		"shut":
			_desk.shut(message)
		"spots":
			_desk.lie_under(message)
		"file":
			_cabinet.file(int(message.get("n", 0)), message.get("none", false) == true)
			_desk.stood(int(message.get("picked", -1)))
		"touch":
			_cabinet.touch(int(message.get("i", -1)))
		"line":
			_lineup.line_up(message.get("who", []), message.get("tiers", []), message.get("walk", false) == true)
		"slide":
			_lineup.slide(float(message.get("to", 0.0)), float(message.get("s", 0.0)))
		"lean":
			_lineup.lean(message.get("ids", []))
		"dress":
			(_projector if message.get("what") == "projector" else _lineup).dress()
		"screen":
			_projector.screen(message)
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
			_projector.thread(message)
		"jam":
			_cabinet.jam()
		"skip":
			_camera.skip()
			_desk.skip()
			_cabinet.skip()
			_lineup.skip()
			_projector.skip()
			_table.skip()
