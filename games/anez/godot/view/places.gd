class_name Places
extends RefCounted
## Room on the screen. Panels stand where they are; every note and pointer asks here for the nearest free place,
## so that nothing ever lies on top of anything else.

const GAP := 5.0

var taken: Array[Rect2] = []


func clear(box: Rect2) -> bool:
	for t in taken:
		if t.intersects(box):
			return false
	return true


## Where this box may go, as near as possible to where it wants to be, and it is taken from then on.
func settle(box: Rect2, within: Rect2) -> Rect2:
	var spot := _nearest(box, within)
	taken.append(spot.grow(GAP))
	return spot


func _nearest(box: Rect2, within: Rect2) -> Rect2:
	var least := within.position
	var most := (within.end - box.size).max(least)
	var from := box.position.clamp(least, most)
	var best := Rect2(from, box.size)
	if clear(best):
		return best
	# right next to something: above, below, left or right of it, or in a corner between two
	var xs := PackedFloat32Array([from.x])
	var ys := PackedFloat32Array([from.y])
	for t in taken:
		xs.append_array([t.position.x - box.size.x - 0.1, t.end.x + 0.1])
		ys.append_array([t.position.y - box.size.y - 0.1, t.end.y + 0.1])
	var near := INF
	for x in xs:
		for y in ys:
			var at := Vector2(x, y)
			var far := at.distance_squared_to(from)
			if far < near and at == at.clamp(least, most) and clear(Rect2(at, box.size)):
				near = far
				best = Rect2(at, box.size)
	return best
