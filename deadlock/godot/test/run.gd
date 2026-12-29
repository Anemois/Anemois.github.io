extends SceneTree
## The room without a page: what goes over the bridge, and that the room comes to rest.
##   python3 dev/deadlock/room.py check

var _said: Array[Dictionary] = []
var _failed := 0


func _initialize() -> void:
	var main: Node = load("res://main.tscn").instantiate()
	var bridge: Node = main.get_node("Bridge")
	var camera: Camera3D = main.get_node("Room/Camera")
	bridge.said.connect(func(m: Dictionary) -> void: _said.append(m))
	root.add_child(main)
	await _until("still", 120)
	var board := camera.global_transform

	bridge.hear('{"is":"go","place":"desk"}')
	expect(await _until("arrived", 90) and _said[-1].place == "desk", "a walk to the desk doesn't arrive: %s" % [_said])
	var desk := camera.global_transform
	expect(desk.origin.distance_to(board.origin) > 1.0, "the camera didn't go anywhere")
	expect(await _until("still", 60), "no rest after a walk")

	bridge.hear('{"is":"go","place":"board"}')
	await _frames(20)
	expect(camera.global_transform.origin.distance_to(board.origin) > 0.1, "a walk isn't a walk")
	bridge.hear('{"is":"skip"}')
	expect(await _until("arrived", 5) and camera.global_transform.is_equal_approx(board), "skip doesn't end the walk")

	bridge.hear('{"is":"go","place":"desk"}')
	await _frames(20)
	bridge.hear('{"is":"go","place":"board"}')
	expect(await _until("arrived", 90) and _said[-1].place == "board", "a walk turned round halfway doesn't arrive")

	bridge.hear('{"is":"go","place":"desk","cut":true}')
	expect(await _until("arrived", 5) and camera.global_transform.is_equal_approx(desk), "a cut takes time")
	bridge.hear('{"is":"go","place":"nowhere"}')
	expect(await _until("arrived", 90) and camera.global_transform.is_equal_approx(board), "an unknown place isn't the board")

	bridge.hear('{"is":"dance"}')
	expect(await _until("still", 60), "no rest after a word it doesn't know")
	print("the room: %d messages, %d failed" % [_said.size(), _failed])
	quit(1 if _failed else 0)


func expect(ok: bool, message: String) -> void:
	if not ok:
		_failed += 1
		push_error(message)


func _frames(n: int) -> void:
	for i in n:
		await process_frame


## Waits until the room says `what`, at most `n` loops.
func _until(what: String, n: int) -> bool:
	_said.clear()
	for i in n:
		await process_frame
		if not _said.is_empty() and _said[-1].is == what:
			return true
	return false
