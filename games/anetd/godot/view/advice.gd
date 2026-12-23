class_name Advice
extends RefCounted
## Which one or two towers matter most for the wave that moves are for now, by Outlook's judgement. Looks at one tower
## a frame, so that a big fleet costs no hitch.

const MOST := 2
## The second is only shown when it is worth nearly as much as the first.
const NEARLY := 0.55

## {tower: how much better all do with it in its best place}
var towers := {}
var _found := {}
var _next := 0
var _asked := []


func update(battle: Battle) -> void:
	var asked := [battle.changes, battle.moves_for(), battle.wave, battle.towers.size()]
	if asked != _asked:
		_asked = asked
		_found.clear()
		_next = 0
	if _next > battle.towers.size():
		return
	if _next == battle.towers.size():
		_next += 1
		_choose()
		return
	var tower := battle.towers[_next]
	_next += 1
	if tower.stats.get("aura", 0.0) <= 0.0:
		_found[tower] = battle.outlook.best_place(battle.moves_for(), battle.towers, tower, battle.can_place)[0]


func _choose() -> void:
	towers.clear()
	var order := _found.keys()
	order.sort_custom(func(a: Tower, b: Tower) -> bool: return _found[a] > _found[b])
	for tower: Tower in order.slice(0, MOST):
		var gain: float = _found[tower]
		if gain >= Outlook.WORTH and gain - 1.0 >= NEARLY * (float(_found[order[0]]) - 1.0):
			towers[tower] = gain
