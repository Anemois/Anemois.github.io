class_name Hero
extends RefCounted

const RADIUS := 13.0
const SPEED := 212.0
# walking through water, for enemies too
const WADE := 0.6
# what the Last Oath takes from the flame
const OATH := 40.0
const DASH_TIME := 0.19
const DASH_SPEED := 640.0
const DASH_REST := 0.62
const BUFFER := 0.2
const GRAB := 120.0
# what a coal takes from the flame
const SPIT_COST := 1.5
# and a blow to who holds it
const HIT_COST := 4.0

# time to the hit, whole time, reach, half arc, damage, push
const LIGHT := [0.07, 0.27, 66.0, 1.0, 3, 190.0]
# one heavy blow fells a shade, two fell a husk: that is what putting the flame down buys
const HEAVY := [0.17, 0.46, 92.0, 1.5, 9, 430.0]
const SPIN := [0.22, 0.62, 100.0, 3.2, 12, 560.0]

var id := 0
var pos := Vector2.ZERO
var vel := Vector2.ZERO
var push := Vector2.ZERO
var aim := 0.0
var hp := 5
var max_hp := 5
var relics: Array[String] = []
# lives on another screen, which decides what it does and what hurts it
var remote := false
# where that screen last said it is, and how long ago
var told := Vector2.ZERO
var told_t := 0.0
# left the game
var gone := false

var dash_t := 0.0
var dash_dir := Vector2.RIGHT
var dash_rest := 0.0
var safe_t := 0.0
var hurt_t := 0.0

# 0 none, 1 light, 2 heavy, 3 the wide third one
var swing := 0
var swing_t := 0.0
var swing_dir := 0.0
var swing_side := 1
var swing_done := false
var combo := 0
var combo_t := 0.0

var edge_t := 0.0
# quick from a kill in the dark
var fleet_t := 0.0
# a friend's throw was caught: quick swings hit like heavy ones
var hot_t := 0.0
# calls for the flame: how long the sign still shows, and until the next call
var call_t := 0.0
var call_rest := 0.0
# the Last Oath still holds on this floor
var oath := true
# who struck last
var fell_to := ""
var down := false
var down_t := 0.0
# how far the flame has come in standing this hero up, 0..1
var rise := 0.0
# falls so far, and until the next grip from down there (fallen.gd)
var falls := 0
var grip_t := 0.0
# how the last lives were lost (lesson.gd)
var wounds: Array[Dictionary] = []
# how much of the ring around a fallen hero the dark has eaten, 0..1
var chill := 0.0

var held := 0
var want_strike := 0.0
var want_dash := 0.0
var want_throw := 0.0
var want_use := 0.0


# Remembers presses for a moment, also while the world stands still for a hit.
func listen(pad: Pad, dt: float) -> void:
	var fresh := pad.buttons & ~held
	held = pad.buttons
	want_strike = BUFFER if fresh & Pad.STRIKE else maxf(0.0, want_strike - dt)
	want_dash = BUFFER if fresh & Pad.DASH else maxf(0.0, want_dash - dt)
	want_throw = BUFFER if fresh & Pad.THROW else maxf(0.0, want_throw - dt)
	want_use = BUFFER if fresh & Pad.USE else maxf(0.0, want_use - dt)


# A hero from another screen: between two messages it goes on as it was.
func glide(world: World, dt: float) -> void:
	hurt_t = maxf(0.0, hurt_t - dt)
	safe_t = maxf(0.0, safe_t - dt)
	edge_t = maxf(0.0, edge_t - dt)
	hot_t = maxf(0.0, hot_t - dt)
	call_t = maxf(0.0, call_t - dt)
	dash_t = maxf(0.0, dash_t - dt)
	if down:
		down_t += dt
	if swing > 0:
		swing_t += dt
		if swing_t >= shape()[1]:
			swing = 0
	if world.mirror:
		return
	told_t += dt
	if told_t < 0.2 and not down:
		told = world.dungeon.slide(told, vel * dt, RADIUS)
	pos = pos.lerp(told, 0.4) if pos.distance_to(told) < 180.0 else told


func shape() -> Array:
	return LIGHT if swing == 1 else (SPIN if swing == 3 else HEAVY)


func step(world: World, pad: Pad, dt: float) -> void:
	safe_t = maxf(0.0, safe_t - dt)
	hurt_t = maxf(0.0, hurt_t - dt)
	dash_rest = maxf(0.0, dash_rest - dt)
	edge_t = maxf(0.0, edge_t - dt)
	hot_t = maxf(0.0, hot_t - dt)
	call_t = maxf(0.0, call_t - dt)
	call_rest = maxf(0.0, call_rest - dt)
	combo_t = maxf(0.0, combo_t - dt)
	fleet_t = maxf(0.0, fleet_t - dt)
	push = push.move_toward(Vector2.ZERO, 1500.0 * dt)
	if down:
		down_t += dt
		Fallen.act(world, self, pad, dt)
		pos = world.dungeon.slide(pos, (vel + push) * dt, RADIUS)
		return
	var flame := world.flame
	var holding := flame.in_hand(self)
	if swing == 0:
		aim = (pad.aim - pos).angle()

	if want_dash > 0.0 and dash_rest <= 0.0 and dash_t <= 0.0 and not (swing > 1 and swing_t < 0.1):
		_dash(world, pad)
	if want_throw > 0.0 and dash_t <= 0.0:
		_throw_or_take(world, pad, holding)
	if want_use > 0.0:
		_use(world, holding)
	if (want_strike > 0.0 or held & Pad.STRIKE) and swing == 0 and dash_t <= 0.0:
		_start_swing(world, holding)

	if swing > 0:
		_swing(world, holding, dt)
	if dash_t > 0.0:
		dash_t -= dt
		vel = dash_dir * DASH_SPEED
		if relics.has(Relics.EDGE) and flame.state == Flame.LYING and flame.burning and pos.distance_to(flame.pos) < 40.0 and edge_t < 5.5:
			edge_t = 6.0
			world.emit("edge", pos, {"id": id})
		if dash_t <= 0.0:
			vel *= 0.35
	else:
		var speed := SPEED
		if swing > 0:
			speed *= 0.75 if swing == 1 else 0.42
		if fleet_t > 0.0:
			speed *= 1.4
		if world.dungeon.soil_at(pos) == Dungeon.WATER:
			speed *= WADE
		vel = vel.move_toward(pad.move.limit_length(1.0) * speed, 2300.0 * dt)
	pos = world.dungeon.slide(pos, (vel + push) * dt, RADIUS)


func _dash(world: World, pad: Pad) -> void:
	want_dash = 0.0
	dash_dir = pad.move.normalized() if pad.move != Vector2.ZERO else Vector2.from_angle(aim)
	dash_t = DASH_TIME
	dash_rest = DASH_REST
	safe_t = maxf(safe_t, DASH_TIME + 0.07)
	swing = 0
	var heel := relics.has(Relics.TRAIL) and world.flame.burning and (world.flame.in_hand(self) or world.flame.state == Flame.ORBIT and world.flame.holder == id)
	world.emit("dash", pos, {"angle": dash_dir.angle(), "id": id, "heel": heel})
	if heel:
		Blaze.trail(world, pos, dash_dir.angle(), id)


func _throw_or_take(world: World, pad: Pad, holding: bool) -> void:
	var flame := world.flame
	if holding or (flame.state == Flame.ORBIT and flame.holder == id):
		want_throw = 0.0
		var friend := Bond.target(world, self, pad.aim)
		var lock := friend.id if friend != null else -1
		var ripe := Bond.ripe(world, self)
		if friend == null:
			Reach.throw(world, self, pad.aim)
		_tell(world, "throw", pad.aim, lock, ripe)
		flame.throw(world, self, pad.aim, lock, ripe)
	elif flame.state == Flame.LYING:
		if flame.thief < 0 and pos.distance_to(flame.pos) < GRAB:
			want_throw = 0.0
			_tell(world, "take")
			flame.take(world, self)
		elif relics.has(Relics.RETURN):
			want_throw = 0.0
			_tell(world, "recall")
			flame.recall(world, self)
		elif want_throw >= BUFFER:
			Reach.hand(world, self)
	elif flame.state in [Flame.HELD, Flame.ORBIT]:
		want_throw = 0.0
		Bond.beckon(world, self)


# Whatever this hero does to the flame, the host has to hear of it.
func _tell(world: World, what: String, at := Vector2.ZERO, lock := -1, ripe := false) -> void:
	if world.mirror:
		world.reports.append([what, pos, at, lock, ripe])
		world.flame.lead()


func _use(world: World, holding: bool) -> void:
	var gift := world.gift_near(self)
	if gift >= 0:
		want_use = 0.0
		world.take_gift(gift, self)
	elif world.flame.state == Flame.LYING and world.flame.thief < 0 and pos.distance_to(world.flame.pos) < GRAB:
		want_use = 0.0
		_tell(world, "take")
		world.flame.take(world, self)
	elif holding and world.flame.burning and not Feeds.dish_near(world, pos).is_empty():
		want_use = 0.0
		Feeds.eat(world, Feeds.dish_near(world, pos), id)
	elif holding and _bowl_near(world):
		want_use = 0.0
		_tell(world, "drop")
		world.flame.drop(world)
	elif holding and relics.has(Relics.ORBIT):
		want_use = 0.0
		_tell(world, "circle")
		world.flame.circle(world, self)
	elif holding:
		want_use = 0.0
		_tell(world, "set")
		world.flame.set_down(world, self)
	elif world.flame.state == Flame.ORBIT and world.flame.holder == id:
		want_use = 0.0
		_tell(world, "take")
		world.flame.take(world, self)
	elif world.flame.state == Flame.LYING and want_use >= BUFFER:
		Reach.hand(world, self)


# A bowl that waits for the flame to be laid in it.
func _bowl_near(world: World) -> bool:
	var room := world.dungeon.room_at(pos)
	return room != null and room.task == Tasks.VIGIL and not room.lit and pos.distance_to(room.brazier) < Tasks.NEST - 12.0


func _start_swing(world: World, holding: bool) -> void:
	want_strike = 0.0
	combo = combo + 1 if combo_t > 0.0 else 0
	if holding:
		swing = 1
	else:
		swing = 3 if combo % 3 == 2 else 2
	combo_t = 0.95
	swing_t = 0.0
	swing_done = false
	swing_dir = aim
	swing_side = -swing_side
	world.emit("swing", pos, {"id": id, "kind": swing})


func _swing(world: World, holding: bool, dt: float) -> void:
	swing_t += dt
	var now := shape()
	if not swing_done and swing_t >= now[0]:
		swing_done = true
		push += Vector2.from_angle(swing_dir) * (90.0 if swing == 1 else 230.0)
		_strike(world, now, holding)
		if swing == 1 and holding and relics.has(Relics.SPIT) and world.flame.burning:
			spit(world, swing_dir)
	if swing_t >= now[1]:
		swing = 0


func spit(world: World, angle: float) -> void:
	world.flame.hurt(world, SPIT_COST)
	world.bolts.append({"pos": pos, "vel": Vector2.from_angle(angle) * 560.0, "t": 0.0, "by": id})
	world.emit("spit", pos, {"id": id, "angle": angle})


func _strike(world: World, now: Array, holding := false) -> void:
	var damage: int = now[4]
	var reach: float = now[2]
	var shove: float = now[5]
	var heavy := swing > 1
	if hot_t > 0.0 and not heavy:
		damage = HEAVY[4]
		reach += 14.0
		shove = 330.0
		heavy = true
	if edge_t > 0.0:
		damage += 3
	var hidden := relics.has(Relics.SHROUD) and not world.is_lit(pos)
	# both hands are strong while the flame burns well. A guttering one leaves the blade cold.
	var cold := Loose.chill(world, self) if swing > 1 else 0.0
	var hits := 0
	var struck: Array[Foe] = []
	for foe in world.foes:
		var way := foe.pos - pos
		if way.length() > reach + foe.radius:
			continue
		if way.length() > foe.radius + 16.0 and absf(angle_difference(swing_dir, way.angle())) > now[3]:
			continue
		if not world.dungeon.clear_line(pos, foe.pos):
			continue
		var wound := damage
		var strong := heavy
		if hidden and foe.lit:
			wound *= 2
			world.emit("shroud", foe.pos)
		# stone does not mind
		if cold > 0.0 and foe.kind != "warden":
			wound = roundi(lerpf(wound, wound * Loose.COLD, cold))
			strong = strong and cold < 0.35
		if foe.hurt(world, wound, way.normalized(), shove if strong or not heavy else 160.0, id, strong):
			hits += 1
			struck.append(foe)
	if holding and swing == 1:
		Feeds.quick(world, self, struck)
	var flame := world.flame
	# only when it is really aimed at, and never out of a bowl it has to lie in
	if relics.has(Relics.GOLF) and flame.state == Flame.LYING and flame.thief < 0 and flame.burning and pos.distance_to(flame.pos) < 78.0 \
			and not Tasks.nested(world, world.dungeon.room_at(flame.pos)) \
			and (pos.distance_to(flame.pos) < 24.0 or absf(angle_difference(swing_dir, (flame.pos - pos).angle())) < 0.85):
		_tell(world, "putt", pos + Vector2.from_angle(swing_dir) * 100.0)
		flame.putt(world, self, swing_dir)
		hits += 1
	if hits > 0:
		world.stop(2 if swing == 1 else (6 if swing == 3 else 5), id)


func hurt(world: World, damage: int, dir: Vector2, by: String) -> bool:
	if remote or down or safe_t > 0.0 or world.over != "" or world.quiet:
		return false
	hp -= 0 if world.god else damage
	fell_to = by
	Lesson.note(world, self, by)
	safe_t = 0.9
	hurt_t = 0.3
	push = dir * 420.0
	swing = 0
	world.stop(5, id)
	world.emit("hurt", pos, {"id": id, "angle": dir.angle(), "by": by})
	if world.flame.in_hand(self):
		world.flame.hurt(world, HIT_COST)
	if hp <= 0 and relics.has(Relics.OATH) and oath and world.flame.burning and world.flame.fuel > OATH:
		oath = false
		hp = 1
		safe_t = 1.8
		world.flame.hurt(world, OATH)
		world.emit("oath", pos, {"id": id})
		world.burst(pos, World.RISE_REACH, World.RISE_WOUND, World.RISE_SHOVE, id)
	if hp <= 0:
		hp = 0
		down = true
		falls += 1
		down_t = 0.0
		rise = 0.0
		chill = 0.0
		hot_t = 0.0
		if world.flame.holder == id and world.flame.state != Flame.LYING and world.flame.state != Flame.FLYING:
			_tell(world, "drop")
			world.flame.drop(world)
		world.emit("down", pos, {"id": id})
	return true


# My blow felled something.
func killed(world: World) -> void:
	if relics.has(Relics.PROWL) and not remote and not world.is_lit(pos):
		fleet_t = 3.0
		dash_rest = 0.0
		world.emit("prowl", pos, {"id": id})


func stand(world: World) -> void:
	_order(world, "stand")
	down = false
	rise = 0.0
	chill = 0.0
	hp = 2
	safe_t = 1.6
	world.emit("stand", pos, {"id": id})


# Up at once, by a flame thrown to where they lay.
func leap(world: World) -> void:
	_order(world, "leap")
	down = false
	rise = 0.0
	chill = 0.0
	hp = mini(max_hp, 3)
	safe_t = 1.8


# The cold keeps one life for good.
func freeze(world: World) -> void:
	_order(world, "freeze")
	max_hp = maxi(Bond.LEAST, max_hp - 1)


func heal(world: World) -> void:
	_order(world, "heal")
	hp = mini(max_hp, hp + 1)


# A relic. One that this hero has already is worth a life instead.
func give(world: World, relic: String) -> void:
	_order(world, "give", relic)
	if relic == Relics.BLOOD or relics.has(relic):
		max_hp += 1
		hp = max_hp
	else:
		relics.append(relic)


# What the host does to a hero has to reach the screen where that hero lives.
func _order(world: World, what: String, value := "") -> void:
	if remote and not world.mirror:
		world.orders.append([id, what, value])
