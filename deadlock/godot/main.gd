extends Node
## Hands what the page says to the room, and what the room does back to the page.

@onready var _bridge := $Bridge
@onready var _camera := $Room/Camera


func _ready() -> void:
	_bridge.told.connect(_on_told)
	_camera.arrived.connect(func(place: String) -> void: _bridge.say("arrived", {"place": place}))


func _on_told(message: Dictionary) -> void:
	match message.get("is"):
		"go":
			_camera.go(str(message.get("place", "")), message.get("cut", false) == true)
		"skip":
			_camera.skip()
