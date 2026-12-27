class_name Flame
extends RefCounted
# The one living flame. It is held, flying, lying, circling its bearer or on its way back.

const HELD := 0
const FLYING := 1
const LYING := 2
const ORBIT := 3
const RETURNING := 4
# struck, and rolling over the floor
const ROLLING := 5
# from foe to foe, see Feeds.leap
const LEAPING := 6
# from the floor into a hand that was held out for it
const JUMPING := 7
# not yet down again
const AWAY := [FLYING, ROLLING, LEAPING]

# what water takes at once, and each second
const HISS := 18.0
const DROWN := 6.0
const ROLL_SPEED := 760.0
const ROLL_TIME := 0.95
const FULL := 100.0
const BURN := 1.25
# what a new brazier gives
const GIFT := 55.0
const SMALL := 125.0
const LARGE := 330.0
const REVIVE := 35.0
# seconds after it has come down until it can be taken: too hot, or one could throw it at one's feet again and again
const HOT := 0.35
# seconds it has to lie before the Homing Wick can call it: about as long as the blade stays warm
const RECALL := 1.6
const RANGE := 350.0
# what the Open Palm adds to the light that opens in a hand
const PALM_WOUND := 7

var state := HELD
var holder := 0
var pos := Vector2.ZERO
# height above the floor, only for show and for flying over things
var z := 0.0
var fuel := FULL
var burning := true
# 0..1, how much a gust makes it flare up
var flare := 0.0
# it lies in a bowl or on a plate of the rift, out of the wind and the water, and burns there as in a hand
var nest := false
# how far off it was thrown, 0 to 1 (cast.gd), and whether a hand threw it or only the dark
var far := 0.0
var cast := false
# the daw that carries it off, or -1. It counts as lying all the while.
var thief := -1
# what it has eaten, the older first (feeds.gd), and where pitch last dripped
var fed: Array[String] = []
var dripped := Vector2.INF
# the foes it still leaps to, the next one first, what it does to each, and how long it still rests on the one it has reached
var chain: Array[int] = []
var jolt := 0
var beat := 0.0
# whose hands it was in last, and how long it has been in them while there was fighting (bond.gd)
var keeper := 0
var yearn := 0.0
var from := Vector2.ZERO
var to := Vector2.ZERO
var t := 0.0
var flight := 1.0
# the friend it flies to, or -1, and whether it will burst in their hands
var lock := -1
var ripe := false
# and whether it is glad of the new hands
var gift := false
var spin := 0.0
# how far to the side it is held
var hand := 20.0
var burned: Array[int] = []
# In a mirror: my hero just did something to it, which the host doesn't know yet. Until it does, what I see is right.
var ahead := false
# in a mirror: it moves by the rules here and not as the host says, because it is with my hero or was just thrown
var led := true


# In a hand or a bowl it lights the room. On the floor it is an ember that lights almost nothing.
func radius() -> float:
	if not burning:
		return 0.0
	var reach := lerpf(SMALL, LARGE, sqrt(fuel / FULL))
	if state in [LYING, JUMPING] and not nest:
		reach = Cast.EMBER
	elif state in [FLYING, ROLLING, LEAPING]:
		reach = minf(reach, Cast.ALOFT)
	return reach * (1.0 + 0.4 * flare)


# It lies on the floor for whoever comes first.
func lies_open() -> bool:
	return state == LYING and not nest and thief < 0


func in_hand(hero: Hero) -> bool:
	return state == HELD and holder == hero.id


func lead() -> void:
	ahead = true
	led = true


func step(world: World, dt: float) -> void:
	if not led:
		return
	var hero := world.heroes[holder]
	if burning and not world.mirror and not world.quiet:
		fuel -= BURN * dt * (2.4 if state == ORBIT else 1.0) * (1.0 + 1.2 * flare) * (0.5 if world.oiled else 1.0)
		if state == LYING and not nest and thief < 0 and world.dungeon.soil_at(pos) == Dungeon.WATER:
			fuel -= DROWN * dt
		if fuel <= 0.0:
			fuel = 0.0
			burning = false
			world.emit("out", pos)
	t += dt
	if state in [HELD, ORBIT]:
		Bond.long_for(world, dt)
	match state:
		HELD:
			_carry(world, hero, dt)
			z = 24.0
		FLYING:
			_fly(world)
		LYING:
			z = 0.0
			if thief >= 0:
				_carried(world)
			else:
				_lie(world, dt)
		ROLLING:
			_roll(world, dt)
		LEAPING:
			Feeds.leap(world)
		ORBIT:
			spin += dt * 4.2
			pos = world.dungeon.slide(hero.pos, Vector2.from_angle(spin) * 62.0, 4.0)
			z = 18.0
			_scorch(world, 26.0, 3, 0.0)
			Blaze.light(world, pos, 0.0)
			if t > 0.7:
				t = 0.0
				burned.clear()
		JUMPING:
			_jump(world, hero)
		RETURNING:
			var way := hero.pos - pos
			var speed := (260.0 + 900.0 * t) * dt
			z = 20.0
			_scorch(world, 34.0, 4, 120.0)
			if hero.down:
				state = LYING
				t = 0.0
			elif way.length() < speed + 20.0:
				take(world, hero)
			else:
				pos += way.normalized() * speed


# In a daw's claws. It falls as soon as the daw is gone or does something else.
func _carried(world: World) -> void:
	var daw := world.foe_by(thief)
	if daw == null or daw.hp <= 0 or daw.state not in ["carry", "brood"]:
		fall(world)
		return
	pos = daw.pos
	z = Daw.HIGH * minf(1.0, daw.t * 4.0) if daw.state == "carry" else 6.0


# Out of the claws of a daw, to the floor under it.
func fall(world: World) -> void:
	thief = -1
	state = LYING
	cast = false
	t = 0.0
	z = 0.0
	pos = world.dungeon.slide(world.dungeon.ashore(pos), Vector2.ZERO, 6.0)
	_find_dry(world)
	world.emit("fall", pos)


# Beside the body, and closer to it along a wall: inside a wall it would light nothing.
func _carry(world: World, hero: Hero, dt: float) -> void:
	var side := 1.0 if cos(hero.aim) > 0.0 else -1.0
	var tight := world.dungeon.is_solid(hero.pos + Vector2(side * 27.0, 2.0))
	hand = move_toward(hand, side * (7.0 if tight else 20.0), 260.0 * dt)
	if world.dungeon.is_solid(hero.pos + Vector2(hand + 6.0 * signf(hand), 2.0)):
		hand = 7.0 * signf(hand)
	pos = hero.pos + Vector2(hand, 2.0)


# at: the friend it is meant for, see Bond.target
func throw(world: World, hero: Hero, aim: Vector2, at := -1, burst := false) -> void:
	if hero.relics.has(Relics.BANK) and burning:
		Blaze.lay(world, hero.pos, 6.0, 135.0, false, hero.id)
		world.emit("bank", hero.pos, {"id": hero.id})
	state = FLYING
	nest = false
	cast = true
	from = hero.pos
	lock = at
	ripe = burst
	gift = burst and lock >= 0 and yearn > Bond.RIPE - 0.4
	burned.clear()
	var way := (aim - hero.pos).limit_length(RANGE)
	if lock >= 0:
		way = world.heroes[lock].pos - hero.pos
	to = hero.pos + way
	flight = takes(way.length()) if lock < 0 else 0.2 + way.length() / 1150.0
	t = 0.0
	pos = from
	world.emit("throw", pos, {"angle": way.angle(), "id": hero.id, "lock": lock})


# How long a throw at the floor is in the air.
static func takes(distance: float) -> float:
	return 0.1 + distance / 900.0


# It sees the hand and comes the last bit by itself. Only where it arrives is it taken.
func jump(world: World, hero: Hero) -> void:
	state = JUMPING
	holder = hero.id
	from = pos
	flight = 0.08 + pos.distance_to(hero.pos) / 2000.0
	t = 0.0
	world.emit("jump", pos, {"id": hero.id})


func _jump(world: World, hero: Hero) -> void:
	var part := minf(t / flight, 1.0)
	pos = from.lerp(hero.pos, part)
	z = 24.0 * part + 26.0 * sin(part * PI)
	if hero.down:
		drop(world)
	elif part >= 1.0:
		hero.closes(world)


# The Homing Wick: the flame comes from anywhere, straight through whatever stands between.
func recall(world: World, hero: Hero) -> void:
	holder = hero.id
	state = RETURNING
	thief = -1
	t = 0.0
	burned.clear()
	world.emit("recall", pos, {"id": hero.id})


# The Long Swing: struck like a ball. It bounces off walls and burns all it crosses.
func putt(world: World, hero: Hero, angle: float) -> void:
	holder = hero.id
	state = ROLLING
	nest = false
	from = pos
	t = 0.0
	to = Vector2.from_angle(angle) * ROLL_SPEED
	burned.clear()
	world.emit("putt", pos, {"id": hero.id, "angle": angle})


func _roll(world: World, dt: float) -> void:
	z = 4.0 + 10.0 * absf(sin(t * 16.0)) * (1.0 - t / ROLL_TIME)
	var step := to * (1.0 - 0.75 * t / ROLL_TIME) * dt
	for axis: Vector2 in [Vector2(1, 0), Vector2(0, 1)]:
		var next := pos + step * axis
		if world.dungeon.is_wall(next + step.sign() * axis * 6.0):
			to *= Vector2.ONE - 2.0 * axis
			step *= Vector2.ONE - 2.0 * axis
		else:
			pos = next
	pos = world.dungeon.slide(pos, Vector2.ZERO, 6.0)
	_scorch(world, 30.0, 7, 320.0)
	if burning:
		Blaze.light(world, pos, 0.0)
	if t >= ROLL_TIME and world.dungeon.over_rift(pos):
		_hop(world)
	elif t >= ROLL_TIME:
		state = LYING
		far = Cast.force(from.distance_to(pos))
		t = 0.0
		z = 0.0
		if world.dungeon.soil_at(pos) == Dungeon.WATER:
			_drown(world)


# On the open floor the wind takes it, and brush catches. A bowl and a plate keep it.
func _lie(world: World, dt: float) -> void:
	if world.mirror:
		return
	var plate := Rift.cradled(world)
	nest = nest or plate
	z = 22.0 if nest and not plate else 0.0
	if not burning:
		return
	pos = pos.move_toward(Rift.settle(world, pos), Rift.ROLL * dt)
	if nest:
		return
	if Wind.blows(world):
		pos = world.dungeon.slide(pos, Wind.way(world) * Wind.PUSH * dt, 8.0)
		_scorch(world, 34.0, 5, 200.0, true)
	if world.tick % 12 == 0:
		Blaze.light(world, pos, 6.0)


func _drown(world: World) -> void:
	if world.quiet:
		return
	world.emit("hiss", pos, {"id": holder})
	hurt(world, HISS)


func circle(world: World, hero: Hero) -> void:
	state = ORBIT
	t = 0.0
	spin = hero.aim
	burned.clear()
	world.emit("orbit", pos, {"id": hero.id})


func take(world: World, hero: Hero, caught := false, bursts := false) -> void:
	var opens := not caught and burning and not nest and state in [LYING, RETURNING, JUMPING]
	state = HELD
	nest = false
	thief = -1
	holder = hero.id
	if keeper != holder:
		keeper = holder
		yearn = 0.0
	t = 0.0
	world.emit("take", hero.pos, {"id": hero.id, "caught": caught, "ripe": bursts, "far": far if opens else 0.0})
	if bursts:
		# for someone on another screen this is only the sight of it: what it wounds is decided there
		Bond.burst(world, hero)
	elif opens:
		Cast.opens(world, hero, far)
	far = 0.0
	cast = false


func drop(world: World) -> void:
	if state in [RETURNING, JUMPING]:
		state = LYING
		t = 0.0
	elif state == HELD or state == ORBIT:
		state = LYING
		t = 0.0
		far = 0.0
		pos = world.dungeon.slide(world.heroes[holder].pos, Vector2(14, 6), 6.0)
		_find_dry(world)


# Out of the hand into a bowl or onto a plate, which are the only places for it besides a hand.
func lay(world: World, hero: Hero) -> void:
	drop(world)
	nest = true
	world.emit("lay", pos, {"id": hero.id})


# A flame that slips from a falling hand does not have to drown.
func _find_dry(world: World) -> void:
	if world.dungeon.soil_at(pos) != Dungeon.WATER:
		return
	for ring: float in [48.0, 96.0, 144.0]:
		for i in 12:
			var p := pos + Vector2.from_angle(i * TAU / 12.0) * ring
			if not world.dungeon.is_solid(p) and world.dungeon.soil_at(p) != Dungeon.WATER and world.dungeon.clear_line(pos, p):
				pos = world.dungeon.slide(p, Vector2.ZERO, 6.0)
				return


func feed(world: World, amount: float, at: Vector2) -> void:
	if burning and not world.mirror:
		fuel = minf(FULL, fuel + amount)
		world.emit("feed", at, {"n": amount})


func hurt(world: World, amount: float) -> void:
	if not burning or world.mirror or world.quiet:
		return
	fuel -= amount
	if fuel <= 0.0:
		fuel = 0.0
		burning = false
		world.emit("out", pos)


func light(world: World, amount: float) -> void:
	burning = true
	fuel = maxf(fuel, minf(FULL, amount))
	world.emit("relight", pos)


func _fly(world: World) -> void:
	if lock >= 0:
		_home_in(world)
		return
	var part := minf(t / flight, 1.0)
	var next := from.lerp(to, part)
	var hit_wall := world.dungeon.is_wall(next)
	if not hit_wall:
		pos = next
	z = sin(part * PI) * (30.0 + from.distance_to(to) * 0.22) + 24.0 * (1.0 - part)
	var body := _struck(world) if not hit_wall else null
	if body != null:
		# right on it, and as hard as it was meant: the marker does not lie
		pos = body.pos
		from = pos - from.direction_to(to) * from.distance_to(to)
	if part >= 1.0 or hit_wall or body != null:
		land(world)


# On the last part of its way it is low enough to catch on whoever ran into it.
func _struck(world: World) -> Foe:
	if not cast or not burning:
		return null
	var gone := from.distance_to(pos)
	var whole := from.distance_to(to)
	if gone < minf(whole * Cast.LOW, whole - Cast.LAST):
		return null
	for foe in world.foes:
		if foe.hp > 0 and foe.kind in Cast.BODIES and foe.pos.distance_to(pos) < foe.radius + 9.0:
			return foe
	return null


# To a friend, wherever they run, through whatever stands between.
func _home_in(world: World) -> void:
	var friend := world.heroes[lock]
	if friend.gone or friend.down and not Bond.can_lift(world):
		# nobody there to catch it: it falls where it is
		lock = -1
		to = pos
		flight = maxf(t, 0.01)
		return
	to = friend.pos
	var part := minf(t / flight, 1.0)
	var next := from.lerp(to, part)
	if world.dungeon.is_wall(next):
		land(world)
		return
	pos = next
	z = sin(part * PI) * (16.0 + from.distance_to(to) * 0.1) + 24.0 * (1.0 - part)
	_scorch(world, 34.0, Bond.CROSS_WOUND if ripe else Bond.CROSS_WEAK, 200.0, false, true)
	Feeds.crosses(world)
	if part >= 1.0 or pos.distance_to(to) < 24.0:
		_caught(world, friend)


func land(world: World) -> void:
	lock = -1
	if world.dungeon.over_rift(pos):
		_hop(world)
		return
	state = LYING
	t = 0.0
	z = 0.0
	# not inside a pillar or a brazier
	pos = world.dungeon.slide(pos, Vector2.ZERO, 6.0)
	far = Cast.force(from.distance_to(pos))
	if burning and world.dungeon.soil_at(pos) == Dungeon.WATER and not Tasks.nested(world, world.dungeon.room_at(pos)):
		_drown(world)
	elif Daw.has_it(world, pos):
		pass
	elif burning and cast:
		if not Feeds.lands(world, far):
			Cast.burst(world, pos, far, holder)
		world.emit("land", pos, {"id": holder})
	else:
		world.emit("thud", pos, {"id": holder})


# After the last leap.
func rest(world: World) -> void:
	state = LYING
	t = 0.0
	z = 0.0
	chain.clear()
	pos = world.dungeon.slide(world.dungeon.ashore(pos) if world.dungeon.over_rift(pos) else pos, Vector2.ZERO, 6.0)
	if burning and world.dungeon.soil_at(pos) == Dungeon.WATER:
		_drown(world)
	world.emit("thud", pos, {"id": -1})


# The dark below has no use for it: it dips, spits, and leaps out onto the nearer bank.
func _hop(world: World) -> void:
	state = FLYING
	from = pos
	to = world.dungeon.ashore(pos)
	flight = Rift.HOP
	t = 0.0
	burned.clear()
	hurt(world, minf(Rift.DIP, fuel * 0.5))
	world.emit("hop", pos, {"id": holder, "angle": from.angle_to_point(to)})


# Thrown right at a friend, it never touches the floor. In a mirror this is only a good guess, so nothing is said.
func _caught(world: World, hero: Hero) -> void:
	if world.mirror:
		state = HELD
		holder = hero.id
		t = 0.0
		led = false
	else:
		var by := holder
		Bond.caught(world, hero, ripe)
		Feeds.caught(world, hero, by, from)
	lock = -1


# Burns what it touches, each thing once per pass.
# anyone: the host judges it, also when the flame was a guest's.
func _scorch(world: World, reach: float, damage: int, push: float, anyone := false, heavy := false) -> void:
	if not burning or world.heroes[holder].remote and not anyone:
		return
	world.by_fire = true
	for foe in world.foes:
		if not burned.has(foe.id) and foe.pos.distance_to(pos) < reach + foe.radius:
			burned.append(foe.id)
			foe.hurt(world, damage, pos.direction_to(foe.pos), push, holder, heavy)
	world.by_fire = false
