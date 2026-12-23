class_name Gesture
extends RefCounted
## What golden light does after it was touched, without any drawing. The lantern plays it: every piece it
## catches is told by got. It always ends by itself.

## the nth piece (from 1) was caught
signal got(n: int, at: Vector2)
## something touched the water: how hard
signal splashed(at: Vector2, strength: float)

## where its pieces may be, and how far the lantern reaches
var room: Rect2
var reach := Balance.REACH
var total := 1
var caught := 0
var age := 0.0
var over := false
var rng := RandomNumberGenerator.new()


## Clear of the shelf, the ladder and the text at the top left.
static func room_in(size: Vector2, area: Rect2) -> Rect2:
	return area.intersection(Rect2(110.0, 120.0, size.x - 250.0, size.y - 315.0))


func all() -> bool:
	return caught >= total


func advance(delta: float, _lantern: Vector2, _held: bool) -> void:
	age += delta


func let_go(_lantern: Vector2) -> void:
	pass


## It is cut short. What the lantern already had still counts.
func stop() -> void:
	over = true


## 1 on the edge of the round room, less inside.
func edge(at: Vector2) -> float:
	return ((at - room.get_center()) / (room.size * 0.5)).length()


func kept_in(at: Vector2) -> Vector2:
	var out := edge(at)
	return at if out <= 1.0 else room.get_center() + (at - room.get_center()) / out


func take(at: Vector2) -> void:
	caught += 1
	got.emit(caught, at)
