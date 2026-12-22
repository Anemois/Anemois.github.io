class_name Tower
extends RefCounted

var kind := "needler"
var pos := Vector2.ZERO
var path := -1
var level := 0
var spent := 0
var stats := {}
var wait := 0.0
var aim := 0.0
## From Beacons nearby.
var haste := 0.0
var spark := 0
var lift := 0.0
## For drawing only: 1 when it fires, fading.
var kick := 0.0
var shown_aim := 0.0
var born := 0.0


func refresh() -> void:
	stats = Tuning.stats(kind, path, level)


## Middle of the true reach in this wind.
func reach_center(wind: Vector2) -> Vector2:
	return pos + wind * float(stats.drift)


## What the next level of a path costs, or -1 when it can't be bought.
func price(which: int) -> int:
	if path >= 0 and path != which or level >= 3 and path == which:
		return -1
	return Tuning.TOWERS[kind].paths[which].levels[level if path == which else 0].cost


func sell_value() -> int:
	return int(spent * Tuning.SELL_BACK)
