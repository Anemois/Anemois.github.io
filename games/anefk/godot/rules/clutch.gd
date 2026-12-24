class_name Clutch
extends RefCounted
## What the leader of the place in view lays while nobody is there: it lies in the water and asks one thing. Catch
## it (light at once), or let it hatch (young ones that stay for this tide). Until then it waits, and it grows on
## whenever you are away again. The numbers are in balance.gd, the drawing in scene/clutch/.
##
## Its light grows steadily with the time. Its young don't: eggs ripen, each species at its own pace, and unripe ones
## are worth more as light. So ripe ones mostly want to hatch, and who leads says when they are; but light in hand is
## worth more where a molt is near.

## the place it lies in
var where := 0
## who laid it, or -1 when nobody led: then both species of the place did
var kind := -1
## how long it has grown
var seconds := 0.0
var light := 0.0
## in parts of an egg. Only whole ones hatch.
var eggs := 0.0


func _init(place := 0) -> void:
	where = place


## So much longer, in a pool that gives this much light a second.
func grow(longer: float, rate: float) -> void:
	var before := seconds
	seconds = minf(seconds + longer, 1e9)
	light += rate * (light_in(seconds) - light_in(before))
	eggs = young_in(kind, seconds) / egg_worth()


## What one of its young adds to all light; in a mixed one the mean of both species.
func egg_worth() -> float:
	if kind >= 0:
		return Balance.YOUNG_WORTH[kind]
	var both := Pool.kinds_in(where)
	return (Balance.YOUNG_WORTH[both[0]] + Balance.YOUNG_WORTH[both[1]]) * 0.5


func is_empty() -> bool:
	return seconds <= 0.0


## How many would hatch now.
func young() -> int:
	return int(eggs + 1e-6)


func ripeness() -> float:
	return ripe(kind, seconds)


## How ripe the eggs of a species are after so long, 0 to 1. From one half on they move.
static func ripe(of: int, after: float) -> float:
	var t := pow(after / Balance.CLUTCH_RIPE[of], 3.0)
	return t / (1.0 + t)


## The seconds of the whole pool's light in a clutch that grew for so long.
static func light_in(after: float) -> float:
	return Balance.CLUTCH_LIGHT * after * (1.0 + minf(after, Balance.CLUTCH_THICK) / Balance.CLUTCH_THICKER)


## What its young add to the whole pool's light, as a share of it.
static func young_in(of: int, after: float) -> float:
	return Balance.CLUTCH_YOUNG * pow(after / 3600.0, Balance.CLUTCH_BEND) * ripe(of, after)
