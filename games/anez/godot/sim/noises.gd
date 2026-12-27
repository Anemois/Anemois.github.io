class_name Noises
extends RefCounted
## What is loud in the street. A noise has a place and a reach; its ring runs outwards, and every body it passes stops,
## looks, and goes there. All of them share one flow field (World.echo). Also the parked cars that can still howl.

enum {SHOT, CRACKER, ALARM, BOOM}

const REACH: Array[float] = [17.0, 20.0, 28.0, 20.0]
const LASTS: Array[float] = [0.0, 4.9, 14.0, 0.0]  # how long it goes on, ring after ring
const LATER: Array[int] = [200, 0, 0, 60]  # in tenths of a metre: how much nearer it must be to win over a louder one
const SPEED := 30.0  # of a ring
const BEAT := 1.0  # between two rings of the same noise
const KEEP := 11.0  # how long they remember a place
const STAY := 3.5  # how long they mill about there
const BEATEN := 0.03  # each blow of a body shortens an alarm by this
const BATTERIES := 4  # cars a day that can howl
const BATTERIES_SHARED := 0  # with friends every car is dead, and one of them wires
const WIRED_LASTS := 8.0  # a wired one is silent sooner: somebody has to go on to the next


class Heard:
	var id := 0
	var kind := SHOT
	var who := -1
	var at := Vector2.ZERO
	var reach := 0.0
	var ring := -1.0  # how far the ring has come, -1 while there is none
	var next := 0.0  # until the next ring
	var loud := 0.0  # seconds it still goes on
	var quiet := 0.0  # seconds since
	var heard := 0  # bodies that turned
	var told := false
	var wear := 1.0  # how fast the loud seconds go: faster while they beat it
	var before := 0.0

	## The seconds of quiet it will still buy.
	func left() -> int:
		return ceili(loud / maxf(wear, 1.0))


var list: Array[Heard] = []
var cars: Array[int] = []  # places in Block.CARS: those that can howl
var wired: Array[int] = []  # of these the ones without a battery: a nail doesn't set them off, only a shove
var fresh := false  # there is a new place to go to
var drowned := 1.0  # under thunder noise carries only this part of its reach
var _made := 0


static func car_middle(car: int) -> Vector2:
	var c := Block.CARS[car]
	return Vector2(c[0] + c[2] * 0.5, c[1] + c[3] * 0.5)


## How far a spot is from a car's side.
static func car_away(car: int, from: Vector2) -> float:
	var c := Block.CARS[car]
	return from.distance_to(from.clamp(Vector2(c[0], c[1]), Vector2(c[0] + c[2], c[1] + c[3])))


## Two of them have a barrel close by: a trap for whoever sees it.
func charge(fate: RandomNumberGenerator, more := 0, shared := false, live := 0) -> void:
	cars = []
	var traps: Array[int] = []
	var others: Array[int] = []
	for car in Block.CARS.size():
		var by_barrel := Block.BARRELS.any(func(b: Vector2) -> bool: return car_away(car, b) < 2.6)
		(traps if by_barrel else others).append(car)
	for i in (live if live else (BATTERIES_SHARED if shared else BATTERIES) + more):
		var from := traps if i < 2 else others
		cars.append(from.pop_at(fate.randi() % from.size()))


## The car there that can howl, or -1. From afar only one with a battery.
func car_at(at: Vector2, near: float, afar := false) -> int:
	for car in cars:
		if car_away(car, at) < near and not (afar and car in wired):
			return car
	return -1


func make(kind: int, at: Vector2, who := -1) -> Heard:
	var n: Heard = null
	for old in list:
		if kind == SHOT and old.kind == SHOT and old.who == who:
			n = old  # only the last place somebody shot from counts
	if not n:
		_made += 1
		n = Heard.new()
		n.id = _made
		list.append(n)
	n.kind = kind
	n.who = who
	n.at = at
	n.reach = REACH[kind] * (drowned if kind != SHOT else 1.0)
	n.loud = LASTS[kind]
	n.before = n.loud
	n.wear = 1.0
	n.ring = -1.0
	n.next = 0.0
	n.quiet = 0.0
	n.heard = 0
	n.told = false
	fresh = true
	return n


func howl(car: int, world: World, who := -1) -> void:
	var n := make(ALARM, car_middle(car), who)
	if car in wired:
		n.loud = WIRED_LASTS
		n.before = WIRED_LASTS
	cars.erase(car)
	wired.erase(car)
	world.events.append({"what": "alarm", "who": who, "at": car_middle(car)})


## It has gone up: silent for good.
func wreck(car: int) -> void:
	cars.erase(car)
	wired.erase(car)
	for n in list:
		if n.kind == ALARM and n.at == car_middle(car):
			n.loud = minf(n.loud, 0.01)


func howling(car: int) -> bool:
	return list.any(func(n: Heard) -> bool: return n.kind == ALARM and n.loud > 0.0 and n.at == car_middle(car))


## The alarm that will hold them longest, or null.
func calling() -> Heard:
	var best: Heard = null
	for n in list:
		if n.kind == ALARM and n.loud > 0.0 and (not best or n.loud > best.loud):
			best = n
	return best


func step(world: World) -> void:
	for k in range(list.size() - 1, -1, -1):
		var n := list[k]
		n.next -= World.STEP
		if n.next <= 0.0 and (n.loud > 0.0 or n.quiet == 0.0):
			n.next = BEAT if n.loud > 0.0 else 99.0
			n.ring = 0.0
			if not world.mirror:
				world.events.append({"what": "ring", "at": n.at, "kind": n.kind})
		if n.ring >= 0.0:
			var to := minf(n.ring + SPEED * World.STEP, n.reach)
			if not world.mirror:
				n.heard += world.horde.hear(n, n.ring, to)
			n.ring = to if to < n.reach else -1.0
			if n.ring < 0.0 and not n.told and not world.mirror:
				n.told = true
				world.events.append({"what": "heard", "at": n.at, "kind": n.kind, "count": n.heard})
		if n.loud > 0.0:
			n.loud -= World.STEP
			n.wear = lerpf(n.wear, (n.before - n.loud) / World.STEP, 0.05)
			n.before = n.loud
			if n.loud <= 0.0:
				world.horde.forget(n)
				if n.kind == ALARM and not world.mirror:
					world.events.append({"what": "silent", "at": n.at})
		else:
			n.quiet += World.STEP
			if n.quiet > KEEP:
				list.remove_at(k)


## Pairs of cell and head start, for the flow field.
func targets(grid: PackedByteArray) -> PackedInt32Array:
	var out := PackedInt32Array()
	for n in list:
		var middle := Block.cell_of(n.at)
		if grid[middle] != Block.LOW:
			out.append_array([middle, LATER[n.kind]])
			continue
		# a car: all around it
		for z in range(-3, 4):
			for x in range(-3, 4):
				var at := n.at + Vector2(x, z)
				if grid[Block.cell_of(at)] == Block.OPEN and at.distance_to(n.at) < 3.4:
					out.append_array([Block.cell_of(at), LATER[n.kind] + int(at.distance_to(n.at) * 10.0)])
	return out


## The nearest noise within a few steps.
func near(at: Vector2) -> Heard:
	var best: Heard = null
	var far := 25.0
	for n in list:
		var d := n.at.distance_squared_to(at)
		if d < far:
			far = d
			best = n
	return best


## A guest hears of a ring from the host.
func shown(kind: int, at: Vector2) -> void:
	var n: Heard = null
	for old in list:
		if old.kind == kind and old.at.distance_squared_to(at) < 1.0:
			n = old
	if not n:
		n = make(kind, at)
	n.at = at
	n.ring = 0.0
	n.next = 99.0
	n.quiet = 0.0
	n.loud = BEAT + 0.3 if LASTS[kind] > 0.0 else 0.0
