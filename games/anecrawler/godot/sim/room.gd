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
# what lies beside its bowl for the flame to eat (feeds.gd): nothing, one thing, or a choice of two
var feeds: Array[String] = []
# the group of enemies in it, see packs.gd
var pack := ""
# what a side room holds: relic, heart or oil
var prize := ""
# the heroes who have taken theirs
var took: Array[int] = []
var parent := -1
# where the room is entered from, and all its ways in: behind a fork there are two
var entry := Vector2.ZERO
var entries := PackedVector2Array()
# a fork (forks.gd): the room behind the other door, or -1, and whether the flame went that way
var twin := -1
var shunned := false
# how far down the way it lies: the same for both rooms of a fork
var step := 0
# how much in enemies its waves are worth, how many have come, and whether the ambush has
var budget := 0.0
var wave := 0
var sprung := false
# a room with a rift (rift.gd): the plates on its left and right bank, which of them is the sun now, how often they have
# changed places, and seconds until they do so again
var plates := PackedVector2Array()
var sun := 0
var turns := 0
var turning := 0.0
# on this screen: how the plates were a moment ago, seconds since they turned, what somebody does wrong with them, where, and
# for how long
var warmed := false
var watched := false
var since := 99.0
var wrong := ""
var wrong_at := Vector2.ZERO
var wrong_t := 0.0


func center() -> Vector2:
	return (Vector2(rect.position) + Vector2(rect.size) * 0.5) * Dungeon.TILE


func area() -> Rect2:
	return Rect2(Vector2(rect.position) * Dungeon.TILE, Vector2(rect.size) * Dungeon.TILE)


func from_entry(p: Vector2) -> float:
	var gap := p.distance_to(entry)
	for one in entries:
		gap = minf(gap, p.distance_to(one))
	return gap


# 0 left of the rift, 1 right of it.
func bank(p: Vector2) -> int:
	return int(p.x > center().x)
