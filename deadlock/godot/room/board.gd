extends Node3D
## The cork board that is the menu: which of its two shapes hangs on the wall (Still/Wide or Still/Tall, made by
## dev/deadlock/office3d/ from deadlock/next/boardplan.js), and the lead the pointer or the keyboard is on. That lead
## swings out from its pin into a pool of light. The page says which one: its links lie over the leads.

const UP := 0.16
const DOWN := 0.24
## a lead held all the way out: how far it swings and grows, and how far the light round it reaches (how strong it is, and
## how dark the rest gets: look/still.gdshader)
const SWING := -0.3
const GROWN := 0.15
const REACH := 0.60

## how far each lead of the shape that hangs is out: 0 to 1
var _out := {}
var _lead := ""
var _move: Tween
var _paint: ShaderMaterial = load("res://look/still.tres")

@onready var _shapes: Array[Node3D] = [$"../Still/Wide", $"../Still/Tall"]


func _ready() -> void:
	get_viewport().size_changed.connect(_hang)
	_hang()


## Holds one lead out; "" lets it go.
func point(lead: String) -> void:
	if lead == _lead or not (lead == "" or _shape().has_node(lead)):
		return
	_lead = lead
	if _move:
		_move.kill()
	_move = create_tween().set_parallel()
	if lead and not _out.has(lead):
		_out[lead] = 0.0
	for name: String in _out:
		var goal := 1.0 if name == lead else 0.0
		var move := _move.tween_method(_hold.bind(name), float(_out[name]), goal, UP if goal else DOWN)
		move.set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_QUAD)
	_move.chain().tween_callback(_rest)


# tall windows get the standing board, as Place.view does
func _shape() -> Node3D:
	var screen := get_viewport().get_visible_rect().size
	return _shapes[1 if screen.x < screen.y else 0]


func _hang() -> void:
	var now := _shape()
	if now.visible and _shapes.any(func(s: Node3D) -> bool: return not s.visible):
		return
	if _move:
		_move.kill()
	for name: String in _out:
		for shape in _shapes:
			_pose(shape.get_node(name), 0.0)
	_out.clear()
	_lead = ""
	_paint.set_shader_parameter("glint", Vector4.ZERO)
	for shape in _shapes:
		shape.visible = shape == now
	# what lies this near to the wall gets the lead's shadow: the cork, not the papers on it
	_paint.set_shader_parameter("glint_floor", (now.get_node("players") as Node3D).position.z - 0.001)


func _hold(k: float, name: String) -> void:
	_out[name] = k
	var thing: MeshInstance3D = _shape().get_node(name)
	_pose(thing, k)
	# one pool of light: it is on the lead that is furthest out
	if _out.values().max() > k:
		return
	var box := thing.get_aabb()
	var middle := thing.position + box.get_center()
	_paint.set_shader_parameter("glint", Vector4(middle.x, middle.y, REACH, k))
	_paint.set_shader_parameter("lifted", Vector4(middle.x, middle.y, box.size.x / 2, box.size.y / 2) * Vector4(1, 1, k, k))


func _pose(thing: Node3D, k: float) -> void:
	# it hangs a little tilted, and straightens as it comes out
	var turn := Basis(Vector3.RIGHT, SWING * k) * Basis(Vector3.BACK, -float(thing.get_meta("tilt")) * k)
	thing.basis = turn.scaled(Vector3.ONE * (1.0 + GROWN * k))


func _rest() -> void:
	_move = null
	for name: String in _out.keys():
		if name != _lead:
			_out.erase(name)
	if not _lead:
		_paint.set_shader_parameter("glint", Vector4.ZERO)
