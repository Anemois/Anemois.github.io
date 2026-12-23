class_name Room
extends RefCounted

var id := 0
# start, fight, side or boss
var kind := "fight"
# what lights its brazier: see tasks.gd
var task := "fight"
var shape := "box"
# floor tiles
var rect := Rect2i()
var brazier := Vector2.ZERO
var lit := false
# 0..1, how far its brazier has caught fire
var kindle := 0.0
var seen := false
# offers relics when lit
var gift := false
# the group of enemies in it, see packs.gd
var pack := ""
# what a side room holds: relic, heart or oil
var prize := ""
# the heroes who have taken theirs
var took: Array[int] = []
var parent := -1
# where the room is entered from
var entry := Vector2.ZERO
# how much in enemies its waves are worth, how many have come, and whether the ambush has
var budget := 0.0
var wave := 0
var sprung := false


func center() -> Vector2:
	return (Vector2(rect.position) + Vector2(rect.size) * 0.5) * Dungeon.TILE


func area() -> Rect2:
	return Rect2(Vector2(rect.position) * Dungeon.TILE, Vector2(rect.size) * Dungeon.TILE)
