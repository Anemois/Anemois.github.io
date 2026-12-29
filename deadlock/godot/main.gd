extends Node
## Hands what the page says to the room, and what the room does back to the page.

@onready var _bridge := $Bridge
@onready var _camera := $Room/Camera
@onready var _board := $Room/Board
@onready var _cabinet := $Room/Cabinet


func _ready() -> void:
	_bridge.told.connect(_on_told)
	_camera.arrived.connect(func(place: String) -> void: _bridge.say("arrived", {"place": place}))
	_cabinet.laid.connect(func(papers: Dictionary) -> void: _bridge.say("papers", papers))


func _on_told(message: Dictionary) -> void:
	match message.get("is"):
		"go":
			var place := str(message.get("place", ""))
			var cut: bool = message.get("cut", false) == true
			_board.point("")
			_cabinet.visit(place, cut)
			_camera.go(place, cut)
		"lead":
			_board.point(str(message.get("id", "")))
		"file":
			_cabinet.file(int(message.get("n", 0)), message.get("none", false) == true)
		"touch":
			_cabinet.touch(int(message.get("i", -1)))
		"jam":
			_cabinet.jam()
		"skip":
			_camera.skip()
			_cabinet.skip()
