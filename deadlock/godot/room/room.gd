extends Node3D
## The office. What stands still is one scene made by dev/deadlock/office3d/ (still.scn) with its light painted on;
## what moves gets the few real lamps under Lamps, which shine on layer 2 only.

## what moves wears the room's skins too (held here, as the desk comes for its own later, main.gd, and a resource that nobody holds is gone)
var _loose: Array[ShaderMaterial] = [load("res://stations/cabinet/folder.tres"), load("res://stations/desk/case.tres")]


func _enter_tree() -> void:
	Look.dress(load("res://look/still.tres"), _loose)
	# (desk.gd takes the case apart, once someone opens a file)
	$Still/Case.hide()
