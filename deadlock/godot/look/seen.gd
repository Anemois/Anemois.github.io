class_name Seen
## Where something flat in the room lies on the screen, for a piece of the page that is laid on it (deadlock/next/lay.js).


## Four corners of `box` (its own x right, y up) at depth `z` of `where`, as shares of the screen, clockwise from the top left. None
## when one of them is behind the eye, or when nothing of it is on the screen
static func corners(camera: Camera3D, where: Transform3D, box: Rect2, z := 0.0) -> Array:
	var screen := camera.get_viewport().get_visible_rect().size
	var all := []
	var left := true
	var right := true
	for at: Vector2 in [Vector2(box.position.x, box.end.y), box.end, Vector2(box.end.x, box.position.y), box.position]:
		var point := where * Vector3(at.x, at.y, z)
		if camera.is_position_behind(point):
			return []
		var seen := camera.unproject_position(point) / screen
		left = left and seen.x < 0.0
		right = right and seen.x > 1.0
		all.append_array([snappedf(seen.x, 0.00001), snappedf(seen.y, 0.00001)])
	return [] if left or right else all
