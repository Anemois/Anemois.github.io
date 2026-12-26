class_name Bubbles
extends Shower
## Big bubbles that swell where they will burst, so that the hand can be there in time.

const SWELL := 1.0

## where the next one swells, and those that have burst: [at, age]
var next_at := Vector2.INF
var shown: Array[Array] = []


func advance(delta: float, hand: Vector2, holding: bool) -> void:
	if next_at == Vector2.INF:
		next_at = pick(hand)
	for one in shown:
		one[1] += delta
	super(delta, hand, holding)


## How far the next one has swollen, 0 to 1.
func swollen() -> float:
	return clampf(1.0 - next_drop / SWELL, 0.0, 1.0) if fallen < rings() else 0.0


func drop(hand: Vector2) -> void:
	land(next_at)
	shown.append([next_at, 0.0])
	next_at = pick(hand)
