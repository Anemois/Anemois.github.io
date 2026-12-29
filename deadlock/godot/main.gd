extends Node
## Hands what the page says to the room, and what the room does back to the page.

@onready var _bridge := $Bridge
@onready var _camera := $Room/Camera
@onready var _board := $Room/Board
@onready var _cabinet := $Room/Cabinet
@onready var _lineup := $Room/Lineup
@onready var _desk := $Room/Desk


func _ready() -> void:
	_bridge.told.connect(_on_told)
	_camera.arrived.connect(func(place: String) -> void:
		_lineup.arrived(place)
		_bridge.say("arrived", {"place": place}))
	_board.laid.connect(func(corners: Array) -> void: _bridge.say("board", {"at": corners}))
	_lineup.laid.connect(func(papers: Dictionary) -> void: _bridge.say("line", papers))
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
		"open":
			_desk.open(message)
		"shut":
			_desk.shut(message.get("back", false) == true, message.get("cut", false) == true, int(message.get("line", -1)))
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
			_lineup.dress()
		"jam":
			_cabinet.jam()
		"skip":
			_camera.skip()
			_desk.skip()
			_cabinet.skip()
			_lineup.skip()
