class_name Clutch
extends RefCounted
## What the leader of the place in view lays while nobody is there: it lies in the water and asks one thing. Catch
## it (light at once, and light spills), or let it hatch (young that swim here for this tide, and dance). Each answer calls its own
## visitor (rules/visits.gd). Until then it waits, and it grows on whenever you are away again: more light, more young.
## The numbers are in balance.gd, the drawing in scene/clutch/.

## the place it lies in
var where := 0
## who laid it, or -1 when nobody led: then both species of the place did
var kind := -1
## how long it has grown
var seconds := 0.0
var light := 0.0


func _init(place := 0) -> void:
	where = place


## So much longer, in a pool that gives this much light a second.
func grow(longer: float, rate: float) -> void:
	var before := seconds
	seconds = minf(seconds + longer, 1e9)
	light += rate * (light_in(seconds) - light_in(before))


func is_empty() -> bool:
	return seconds <= 0.0


## How many would hatch now: at least one, however short it was.
func young() -> int:
	return 0 if is_empty() else mini(1 + int(Balance.CLUTCH_BROOD * pow(seconds / 3600.0, Balance.CLUTCH_BEND)), Balance.CLUTCH_YOUNG)


## The seconds of the whole pool's light in a clutch that grew for so long.
static func light_in(after: float) -> float:
	return Balance.CLUTCH_LIGHT * after * (1.0 + minf(after, Balance.CLUTCH_THICK) / Balance.CLUTCH_THICKER)
