class_name Eye
extends RefCounted
## Where the camera stands and what it sees. Plain sums, so that tests can count what is really in the picture.

const PITCH := deg_to_rad(-59.0)
const FOV := 36.0
const NEAR := 30.0  # metres from the point looked at, in a quiet street
const FAR := 50.0  # with the whole horde around
const FEW := 30.0  # up to so many bodies around it stays near
const MANY := 120.0  # and from so many it is as far as it goes
const AROUND := 25.0
const ALL := 60.0  # the whole block, for a moment each morning
const MIDDLE := Vector3(30, 0, 18.5)
const OPENING := 3.0
const PACE := 1.1  # how quickly it draws back


## How many bodies are around that place: every second one is counted.
static func around(horde: Horde, at: Vector2) -> int:
	var n := 0
	for i in range(0, horde.count, 2):
		var dx := horde.x[i] - at.x
		var dz := horde.z[i] - at.y
		n += int(dx * dx + dz * dz < AROUND * AROUND)
	return n * 2


static func distance(bodies: int) -> float:
	return lerpf(NEAR, FAR, smoothstep(FEW, MANY, bodies))


## The point to look at: a little ahead of the player, and never far over the edge of the block.
static func goal(pos: Vector2, lead: Vector2) -> Vector3:
	var ahead := lead.limit_length(12.0) * 0.24
	return Vector3(clampf(pos.x + ahead.x, 13.0, Block.W - 13.0), 0, clampf(pos.y + ahead.y, 9.0, Block.H - 7.0))


## Is that spot in the picture?
static func sees(look: Vector3, far: float, at: Vector3, wide := 16.0 / 9.0) -> bool:
	var turned := Basis(Vector3.RIGHT, PITCH)
	var seen := (at - look - turned.z * far) * turned
	var high := -seen.z * tan(deg_to_rad(FOV * 0.5))
	return seen.z < 0.0 and absf(seen.y) < high and absf(seen.x) < high * wide
