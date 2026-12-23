class_name Husk
extends Foe
# Runs in the dark. In the light it covers its eyes and shuffles, unless others push it on. A flame that lies loose it
# stamps on, and forgets everybody for that.

# with two more at its shoulders it dares the light
const DARING := 134.0
const SHOULDER := 84.0
# to the loose flame, light or not, and how long the foot hangs over it
const LURED := 172.0
const LIFT := 0.48
# who stands this near when the foot comes down is hurt too
const QUAKE := 44.0
# a blow turns it back to who struck, for so long
const GRUDGE := 0.9

var grudge := 0.0


func _init() -> void:
	kind = "husk"
	hp = 14
	max_hp = 14


func mind(world: World, dt: float) -> void:
	grudge = maxf(0.0, grudge - dt)
	if _stamps(world, dt):
		return
	var prey := Bond.prey(world, pos)
	if prey == null:
		return
	var gap := pos.distance_to(prey.pos)
	match state:
		"chase":
			walk(world, prey.pos, _shuffle(world, prey) if lit else 158.0, dt)
			if gap < 56.0 and t > 0.0:
				strike = (prey.pos - pos).angle()
				face = strike
				go("windup")
				world.emit("telegraph", pos, {"kind": kind})
		"windup":
			if t > (0.52 if lit and not daring(world) else 0.38):
				push = Vector2.from_angle(strike) * 260.0
				go("strike")
				world.emit("claw", pos, {"angle": strike})
		"strike":
			blow(world)
			if t > 0.5:
				go("chase")
		"reel":
			if t > 0.38:
				go("chase")


# True while it is busy with the flame.
func _stamps(world: World, dt: float) -> bool:
	var flame := world.flame
	match state:
		"chase":
			if t <= 0.0 or grudge > 0.0 or not Loose.tempts(world, self):
				return false
			go("lure")
			world.emit("lure", pos, {"foe": id})
		"lure":
			if grudge > 0.0 or not Loose.tempts(world, self):
				go("chase")
				return false
			walk(world, flame.pos, LURED, dt)
			if pos.distance_to(flame.pos) < Loose.FOOT - 8.0 and flame.skid.length() < 120.0:
				strike = (flame.pos - pos).angle()
				face = strike
				go("lift")
				world.emit("telegraph", pos, {"kind": kind})
		"lift":
			if not Loose.open(world):
				go("chase")
			elif t > LIFT:
				go("stamp")
				Loose.stamp(world, self)
		"stamp":
			blow(world)
			if t > 0.45:
				go("chase")
		_:
			return false
	return true


# In a party they push through the light to get at whoever carries it.
func _shuffle(world: World, prey: Hero) -> float:
	if Bond.party(world) and Bond.bearer(world) == prey:
		return Bond.EAGER
	return DARING if daring(world) else 62.0


func daring(world: World) -> bool:
	var beside := 0
	for other in world.foes:
		beside += int(other != self and other.kind == kind and other.hp > 0 and other.pos.distance_squared_to(pos) < SHOULDER * SHOULDER)
	return beside >= 2


# They hold each other up: a quick blow hardly moves one, a heavy one or a burst throws them apart.
func wound(world: World, damage: int, dir: Vector2, shove: float, by: int, heavy: bool) -> void:
	super(world, damage, dir, shove * (0.25 if not heavy and daring(world) else 1.0), by, heavy)
	if not world.mirror:
		grudge = GRUDGE
		if hp > 0 and state in ["lure", "lift"]:
			go("chase")


func blow(world: World) -> void:
	if state == "strike" and t < 0.12:
		world.claw(self, 62.0, 1.0, 1)
	elif state == "stamp" and t < 0.1:
		world.claw(self, QUAKE, 3.2, 1)
