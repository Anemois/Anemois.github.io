extends Node3D
## The office. What stands still is one scene made by dev/deadlock/office3d/ (still.scn) with its light painted on;
## what moves gets the few real lamps under Lamps, which shine on layer 2 only.

## what moves wears the room's skins too (held here, as the desk comes for its own later, main.gd, and a resource that nobody holds is gone)
var _loose: Array[ShaderMaterial] = [load("res://stations/cabinet/folder.tres"), load("res://stations/desk/case.tres")]


# a car in the street: how far off, how high its lights are, from where to where, for how long, how bright
const STREET := -9.0
const LIGHTS := 0.95
const FROM := 5.6
const TO := -2.2
const PASSES := 3.4
const BRIGHT := 1.7

var _car: Tween
var _light := Vector4.ZERO
var _still: ShaderMaterial = load("res://look/still.tres")


func _enter_tree() -> void:
	Look.dress(_still, _loose)
	# (desk.gd takes the case apart, once someone opens a file; cabinet.gd the folder and the drawer's box)
	for later: String in ["Case", "Folder", "Open/box"]:
		$Still.get_node(later).hide()


## A car passes: its light comes through the blinds and wanders along the wall, once
func pass_by() -> void:
	if _car:
		return
	_car = create_tween()
	_car.tween_method(_drive, 0.0, 1.0, PASSES)
	_car.tween_callback(func() -> void: _car = null)


## No more of it, quickly: someone goes somewhere
func gone_by() -> void:
	if not _car:
		return
	_car.kill()
	_car = create_tween()
	_car.tween_method(func(bright: float) -> void: _shine(Vector4(_light.x, _light.y, _light.z, bright)), _light.w, 0.0, 0.2)
	_car.tween_callback(func() -> void: _car = null)


func _drive(t: float) -> void:
	_shine(Vector4(STREET, LIGHTS, lerpf(FROM, TO, t), BRIGHT * smoothstep(0.0, 0.15, t) * (1.0 - smoothstep(0.75, 1.0, t))))


func _shine(light: Vector4) -> void:
	_light = light
	_still.set_shader_parameter("car", light)
