class_name Tower
extends RefCounted

var kind := "needler"
var pos := Vector2.ZERO
## Where it will stand in the next wind. Its own place: it stays.
var plan := Vector2.ZERO
## The way to the plan while it sails there: 0 to 1, and 1 when it stands. Below 0 it waits its turn.
var sail := 1.0
var sail_from := Vector2.ZERO
var path := -1
var level := 0
var spent := 0
var stats := {}
var wait := 0.0
var aim := 0.0
## From Beacons nearby.
var haste := 0.0
var gifts := 0
## From the pennants: how much faster it fires and how much harder it hits.
var zeal := 0.0
var might := 1.0
## The wave it last sailed far for, and the waves it has won without moving.
var fresh := 0
var still := 0
## When it last had balloons in reach, how many, and how far a Flurry is wound up (0 to 1).
var busy := -9.0
var crowd := 0
var heat := 0.0
## What it does in each wave that flies now, by its number, and what became of it in the last one that is over: see Tally.
var tallies := {}
var told := {}
## Grows with each hit that glances off and shrinks with each good one, and by itself: above LATELY it is useless here.
var glancing := 0.0
var useless := false
## For drawing only: 1 when it fires, fading.
var kick := 0.0
var shown_aim := 0.0
var turned := 0.0
var born := 0.0
var dull := 0.0
## How visible the mark is that says it hardly reaches the route.
var mark := 0.0


func refresh() -> void:
	stats = Tuning.stats(kind, path, level)
	if might != 1.0:
		for hit: String in ["damage", "grow", "fence_damage"]:
			if stats.has(hit):
				stats[hit] *= might


## So many hits glanced off lately, or it hits well again.
const LATELY := 6.0
const WELL := 2.0
const FORGETS := 0.6


func glanced(count: float) -> void:
	glancing = clampf(glancing + count, 0.0, LATELY + 3.0)
	useless = glancing > (WELL if useless else LATELY - 0.5)


func tally(wave: int) -> Tally:
	if not tallies.has(wave):
		tallies[wave] = Tally.new()
	return tallies[wave]


## Middle of the true reach in this wind.
func reach_center(wind: Vector2) -> Vector2:
	return pos + wind * float(stats.drift)


## Pixels per second the wind moves its shots.
func drift_speed(wind: Vector2) -> Vector2:
	return wind * float(stats.drift) * float(stats.speed) / float(stats.range)


## Has somewhere to go when the wind turns.
func waiting() -> bool:
	return sail >= 1.0 and plan != pos


## Has not left yet for the place it is going to (also in a paused game).
func leaving() -> bool:
	return plan != pos and (sail >= 1.0 or sail <= 0.0)


## What the next level of a path costs, or -1 when it can't be bought.
func price(which: int) -> int:
	if path >= 0 and path != which or level >= 3 and path == which:
		return -1
	return Tuning.TOWERS[kind].paths[which].levels[level if path == which else 0].cost


func sell_value() -> int:
	return int(spent * Tuning.SELL_BACK)
