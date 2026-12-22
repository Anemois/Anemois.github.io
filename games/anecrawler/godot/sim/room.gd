class_name Room
extends RefCounted

var id := 0
var kind := "fight"
# floor tiles
var rect := Rect2i()
var brazier := Vector2.ZERO
var lit := false
# 0..1, how far its brazier has caught fire
var kindle := 0.0
var seen := false
# offers relics when lit
var gift := false
# the heroes who have taken theirs
var took: Array[int] = []
var parent := -1
# where the room is entered from
var entry := Vector2.ZERO


func center() -> Vector2:
	return (Vector2(rect.position) + Vector2(rect.size) * 0.5) * Dungeon.TILE


func area() -> Rect2:
	return Rect2(Vector2(rect.position) * Dungeon.TILE, Vector2(rect.size) * Dungeon.TILE)
