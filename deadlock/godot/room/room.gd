extends Node3D
## The office. What stands still is one scene made by dev/deadlock/office3d/ (still.scn) with its light painted on;
## what moves gets the few real lamps under Lamps, which shine on layer 2 only.


func _enter_tree() -> void:
	Look.dress(load("res://look/still.tres"), [load("res://stations/cabinet/folder.tres"), load("res://stations/desk/case.tres"), load("res://stations/lineup/suspect.tres")])
