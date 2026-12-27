extends RefCounted
## The hand on the river: a press that is held aims the gust, letting go blows it. A short click is only a click.

## So long a press must last, and so slow the game runs meanwhile.
const HOLD := 0.15
const SLOW := 0.2
## Once it aims, the pointer may stray this far from the river.
const STRAY := 95.0

var battle: Battle
## Where the gust would gather them, as a distance along the river, or -1.
var aim := -1.0
## The game's speed, eased: 1 as usual.
var slow := 1.0
var _held := -1.0


func busy() -> bool:
	return _held >= 0.0


func aims() -> bool:
	return _held >= HOLD


func press(spot: Vector2, by_key := false) -> void:
	if battle.phase == Battle.Phase.FIGHT and battle.breath and (by_key or Gust.grip(battle.route, spot) >= 0.0):
		_held = HOLD if by_key else 0.0


func cancel() -> void:
	_held = -1.0
	aim = -1.0


## Blows, unless it was only a click or the pointer has left the river.
func release() -> void:
	if aim >= 0.0:
		Gust.blow(battle, aim)
	cancel()


func update(delta: float, spot: Vector2) -> void:
	if busy():
		_held += delta
		if battle.phase != Battle.Phase.FIGHT:
			cancel()
	aim = Gust.grip(battle.route, spot, STRAY) if aims() else -1.0
	slow = move_toward(slow, SLOW if aims() else 1.0, delta * 6.0)
