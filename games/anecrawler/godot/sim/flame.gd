class_name Flame
extends RefCounted
# The one living flame. It is held, flying, lying, circling its bearer or on its way back.

const HELD := 0
const FLYING := 1
const LYING := 2
const ORBIT := 3
const RETURNING := 4

const FULL := 100.0
const BURN := 1.25
# what a new brazier gives
const GIFT := 45.0
const SMALL := 125.0
const LARGE := 330.0
const REVIVE := 35.0
const RANGE := 350.0

var state := HELD
var holder := 0
var pos := Vector2.ZERO
# height above the floor, only for show and for flying over things
var z := 0.0
var fuel := FULL
var burning := true
var from := Vector2.ZERO
var to := Vector2.ZERO
var t := 0.0
var flight := 1.0
var spin := 0.0
# how far to the side it is held
var hand := 20.0
var burned: Array[int] = []


func radius() -> float:
	return lerpf(SMALL, LARGE, sqrt(fuel / FULL)) if burning else 0.0


func in_hand(hero: Hero) -> bool:
	return state == HELD and holder == hero.id


func step(world: World, dt: float) -> void:
	var hero := world.heroes[holder]
	if burning:
		fuel -= BURN * dt * (2.4 if state == ORBIT else 1.0)
		if fuel <= 0.0:
			fuel = 0.0
			burning = false
			world.emit("out", pos)
	t += dt
	match state:
		HELD:
			_carry(world, hero, dt)
			z = 24.0
		FLYING:
			_fly(world)
		LYING:
			z = 0.0
		ORBIT:
			spin += dt * 4.2
			pos = world.dungeon.slide(hero.pos, Vector2.from_angle(spin) * 62.0, 4.0)
			z = 18.0
			_scorch(world, 26.0, 3, 0.0)
			if t > 0.7:
				t = 0.0
				burned.clear()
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


# Beside the body, and closer to it along a wall: inside a wall it would light nothing.
func _carry(world: World, hero: Hero, dt: float) -> void:
	var side := 1.0 if cos(hero.aim) > 0.0 else -1.0
	var tight := world.dungeon.is_solid(hero.pos + Vector2(side * 27.0, 2.0))
	hand = move_toward(hand, side * (7.0 if tight else 20.0), 260.0 * dt)
	if world.dungeon.is_solid(hero.pos + Vector2(hand + 6.0 * signf(hand), 2.0)):
		hand = 7.0 * signf(hand)
	pos = hero.pos + Vector2(hand, 2.0)


func throw(world: World, hero: Hero, aim: Vector2) -> void:
	state = FLYING
	from = hero.pos
	var way := (aim - hero.pos).limit_length(RANGE)
	to = hero.pos + way
	flight = 0.26 + way.length() / 1000.0
	t = 0.0
	pos = from
	world.emit("throw", pos, {"angle": way.angle(), "id": hero.id})


# The Homing Wick: the flame comes from anywhere, straight through whatever stands between.
func recall(world: World, hero: Hero) -> void:
	holder = hero.id
	state = RETURNING
	t = 0.0
	burned.clear()
	world.emit("recall", pos)


func take(world: World, hero: Hero) -> void:
	state = HELD
	holder = hero.id
	t = 0.0
	world.emit("take", hero.pos, {"id": hero.id})
	if hero.relics.has(Relics.CATCH) and burning:
		world.burst(hero.pos, 120.0, 5, 420.0, hero.id)


func drop(world: World) -> void:
	if state == HELD or state == ORBIT:
		state = LYING
		t = 0.0
		pos = world.dungeon.slide(world.heroes[holder].pos, Vector2(14, 6), 6.0)


func feed(world: World, amount: float, at: Vector2) -> void:
	if burning:
		fuel = minf(FULL, fuel + amount)
		world.emit("feed", at, {"n": amount})


func hurt(world: World, amount: float) -> void:
	if not burning:
		return
	fuel -= amount
	if fuel <= 0.0:
		fuel = 0.0
		burning = false
		world.emit("out", pos)


func light(world: World, amount: float) -> void:
	burning = true
	fuel = maxf(fuel, amount)
	world.emit("relight", pos)


func _fly(world: World) -> void:
	var part := minf(t / flight, 1.0)
	var next := from.lerp(to, part)
	var hit_wall := world.dungeon.is_solid(next)
	if not hit_wall:
		pos = next
	z = sin(part * PI) * (30.0 + from.distance_to(to) * 0.22) + 24.0 * (1.0 - part)
	if part >= 1.0 or hit_wall:
		state = LYING
		t = 0.0
		z = 0.0
		# not inside a pillar or a brazier
		pos = world.dungeon.slide(pos, Vector2.ZERO, 6.0)
		if burning:
			world.burst(pos, 92.0, 4, 380.0, holder)
			world.emit("land", pos)
		else:
			world.emit("thud", pos)


# Burns what it touches, each thing once per pass.
func _scorch(world: World, reach: float, damage: int, push: float) -> void:
	if not burning:
		return
	for foe in world.foes:
		if not burned.has(foe.id) and foe.pos.distance_to(pos) < reach + foe.radius:
			burned.append(foe.id)
			foe.hurt(world, damage, pos.direction_to(foe.pos), push, holder)
