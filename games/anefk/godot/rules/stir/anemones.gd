class_name Anemones
extends Stir
## Three on the rim that swallow a mote now and then. A full one waits: a lantern over it for a moment, and it opens.

const SPOTS: Array[Vector2] = [Vector2(0.86, 0.80), Vector2(0.17, 0.74), Vector2(0.60, 0.05)]
const NEAR := 88.0
const HOLD := 0.75

## they took a mote from here
signal gulped(which: int, from: Vector2)

## how far each one has opened under the lantern, and how much it still shows of the last time
var warm: Array[float] = [0.0, 0.0, 0.0]
var spent: Array[float] = [0.0, 0.0, 0.0]
var next_gulp := 1.0


func spot(n: int) -> Vector2:
	return area.position + area.size * SPOTS[n]


func full(n: int) -> bool:
	return pool.fed[n] >= 1.0


func advance(delta: float, hand: Vector2, holding: bool) -> void:
	super(delta, hand, holding)
	next_gulp -= delta
	for n in SPOTS.size():
		spent[n] = maxf(0.0, spent[n] - delta * 0.5)
		if holding and full(n) and hand.distance_to(spot(n)) < NEAR:
			warm[n] += delta / HOLD
			if warm[n] >= 1.0:
				open(n)
		else:
			warm[n] = maxf(0.0, warm[n] - delta)
	if next_gulp <= 0.0:
		next_gulp = rng.randf_range(1.4, 2.6)
		var n := rng.randi() % SPOTS.size()
		var i := motes.loose_near(spot(n), 210.0)
		if not full(n) and i >= 0:
			gulped.emit(n, motes.places[i])
			motes.nibble(i)


## Everything it swallowed comes out at once.
func open(n: int) -> void:
	var at := spot(n)
	pool.fed[n] = 0.0
	warm[n] = 0.0
	spent[n] = 1.0
	answered = true
	for i in Stirs.MOTES[Stirs.ANEMONES]:
		var way := Vector2.from_angle(TAU * i / Stirs.MOTES[Stirs.ANEMONES] + rng.randf_range(-0.2, 0.2))
		motes.rouse(at + way * 24.0, 30.0, way * rng.randf_range(260.0, 420.0))
	splashed.emit(at, 1.4)
	burst.emit(at)
