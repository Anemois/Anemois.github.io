class_name Stage
extends Node2D
# Shows one world. Reads its fields and events, never changes it.

const ZOOM := 1.36
# how long a foe shows that it has turned to someone else
const TURNED := 0.8

var world: World
var my_id := 0
# runs on while the world stands still for a hit
var time := 0.0
var alpha := 1.0
var aim_at := Vector2.ZERO
# false while nobody aims: on the title and at the end
var aims := false
var noise: Texture2D
var ground: Ground
var actors: Actors
var sparks: Sparks
var eyes: Eyes
var lamp: Lamp
var feasts: Feasts
var embers: Embers
var floor_view: FloorView
var camera := Camera2D.new()
# extra camera offset, used by the title
var frame := Vector2.ZERO
# the friend my throw would go to right now, or -1, and for how long already
var lock := -1
var lock_t := 0.0
# the thief that would pluck my throw out of the air, or -1, and where
var thief := -1
var thief_at := Vector2.ZERO
# where my throw would come down right now and how hard (cast.gd), or {}
var landing := {}
# foes that just turned to a new bearer: id -> [time left, colour]
var turned := {}
# what was out of my reach just now: {to, why, left}
var short := {}
# the hand of the dark round a brazier: {pos, t}, and gone once it has the flame
var grip := {}
# foes on their way down into a chasm (rifts.gd)
var falling: Array[Dictionary] = []
var _before := {}
var _shake := 0.0
var _felt := 1.0
var _punch := 0.0
var _blown := 0.0


func _init() -> void:
	Art.prepare()
	noise = FloorView.make_noise()
	floor_view = FloorView.new()
	ground = Ground.new(self)
	actors = Actors.new(self)
	lamp = Lamp.new(self)
	sparks = Sparks.new()
	eyes = Eyes.new(self)
	feasts = Feasts.new(self)
	embers = Embers.new(self)
	for node: Node in [floor_view, ground, actors, lamp, embers, feasts, eyes, sparks, camera]:
		add_child(node)
	camera.zoom = Vector2(ZOOM, ZOOM)


func me() -> Hero:
	return world.heroes[my_id]


func show_world(next: World) -> void:
	world = next
	_new_floor()


func _new_floor() -> void:
	floor_view.build(world.dungeon, noise, world.place)
	ground.marks.clear()
	actors.looks.clear()
	turned.clear()
	falling.clear()
	short = {}
	grip = {}
	embers.waves.clear()
	embers.breaks.clear()
	lock = -1
	_before.clear()
	Hues.jump(world.flame)
	camera.position = me().pos + frame


# Called before each step, so that drawing can glide between two of them.
func remember() -> void:
	for foe in world.foes:
		_before[foe.id] = foe.pos
	for hero in world.here:
		_before[-1 - hero.id] = hero.pos
	_before["flame"] = world.flame.pos


func place(id: int, now: Vector2) -> Vector2:
	return (_before[id] as Vector2).lerp(now, alpha) if _before.has(id) else now


func flame_place() -> Vector2:
	var now := world.flame.pos
	return (_before["flame"] as Vector2).lerp(now, alpha) if _before.has("flame") else now


func cam_near(p: Vector2) -> bool:
	return absf(p.x - camera.position.x) < 720.0 and absf(p.y - camera.position.y) < 520.0


func shake(amount: float) -> void:
	_shake = minf(13.0, maxf(_shake, amount * _felt))


func advance(dt: float, part: float, aim: Vector2) -> void:
	time += dt
	alpha = part
	aim_at = aim
	if world.dungeon != floor_view.dungeon:
		_new_floor()
	var hero := me()
	var p := place(-1 - hero.id, hero.pos)
	var ahead := (aim - p).limit_length(420.0) * 0.17
	camera.position = camera.position.lerp(p + ahead + Rifts.lean(world, p) + frame + Vector2(0, -14), 1.0 - exp(-7.0 * dt))
	_shake = move_toward(_shake, 0.0, dt * 38.0)
	_punch = move_toward(_punch, 0.0, dt * 0.35)
	camera.offset = Vector2(sin(time * 71.0), cos(time * 83.0)) * _shake
	camera.zoom = Vector2.ONE * ZOOM * (1.0 + _punch)
	_see_lock(dt)
	if not short.is_empty():
		short.left -= dt
		if short.left <= 0.0:
			short = {}
	if not grip.is_empty():
		grip.t += dt
		if grip.t > 1.2:
			grip = {}
	for id: int in turned.keys():
		turned[id][0] -= dt
		if turned[id][0] <= 0.0:
			turned.erase(id)
	floor_view.advance(world, dt)
	feasts.advance(dt)
	embers.advance(dt)
	lamp.advance(dt)
	actors.advance(dt)
	eyes.queue_redraw()
	sparks.advance(dt)
	for one in world.here:
		if one.dash_t > 0.0:
			sparks.add(Sparks.SMOKE, place(-1 - one.id, one.pos) + Vector2(randf_range(-8, 8), -10), Vector2.ZERO, 0.35, 13.0, Color(0.7, 0.66, 0.6, 0.25))
	for foe in world.foes:
		if foe.kind == "drinker" and foe.awake and not foe.lit and randf() < 0.5:
			sparks.add(Sparks.SMOKE, foe.pos + Vector2(randf_range(-32, 32), randf_range(-90, 0)), Vector2(0, -20), 0.9, 26.0, Color(0.12, 0.15, 0.2, 0.5))
	_weather(dt)
	Rifts.advance(self, dt)
	for bolt in world.bolts:
		sparks.add(Sparks.EMBER, bolt.pos - Vector2(0, 16), Vector2.ZERO, 0.25, 9.0, Art.GOLD)


func _see_lock(dt: float) -> void:
	var hero := me()
	var friend := Bond.target(world, hero, aim_at) if aims and not hero.down and world.flame.in_hand(hero) else null
	var now := friend.id if friend != null else -1
	lock_t = lock_t + dt if now == lock else 0.0
	lock = now
	landing = {}
	if aims and friend == null and not hero.down and world.flame.in_hand(hero) and world.flame.burning:
		var p := Cast.falls(world, hero.pos, aim_at)
		if hero.pos.distance_to(p) > 40.0:
			landing = {"pos": p, "power": Cast.force(hero.pos.distance_to(p))}
	thief_at = hero.pos + (aim_at - hero.pos).limit_length(Flame.RANGE)
	var daw := Daw.catcher(world, thief_at, hero.pos) if aims and friend == null and not hero.down and world.flame.burning and world.flame.in_hand(hero) else null
	thief = daw.id if daw != null else -1


# Streaks in the wind, sparks over burning brush.
func _weather(dt: float) -> void:
	var wind := Wind.phase(world)
	if wind >= 0.0:
		var way := Wind.way(world)
		var blows := wind >= 1.0
		_blown += dt * (190.0 if blows else 20.0 + 60.0 * wind)
		while _blown > 1.0:
			_blown -= 1.0
			var p := camera.position + Vector2(randf_range(-560, 560), randf_range(-330, 330)) - way * 90.0
			if not world.dungeon.is_solid(p):
				sparks.add(Sparks.STREAK, p, way * randf_range(0.7, 1.2) * (1050.0 if blows else 420.0), 0.42, 2.2, Color(0.86, 0.80, 0.74, 0.75 if blows else 0.5))
	for tile: int in world.hot:
		if randf() < dt * 5.0:
			var p := Dungeon.middle(tile) + Vector2(randf_range(-22, 22), randf_range(-22, 22))
			sparks.add(Sparks.EMBER, p, Vector2(randf_range(-20, 20), randf_range(-150, -50)), randf_range(0.4, 1.0), randf_range(3.0, 6.5), Art.EMBER)


# Turns one thing that happened into something to see.
func show_event(e: Dictionary) -> void:
	var p := Vector2(e.x, e.y)
	var up := p + Vector2(0, -20)
	# what my own hero does and suffers shakes the screen, a friend's blows only a little
	_felt = 1.0 if e.get("id", e.get("by", my_id)) == my_id or world.here.size() == 1 else 0.4
	feasts.hear(e)
	embers.hear(e)
	match e.name:
		"hit":
			var n := 12 if e.heavy else 6
			sparks.spray(Sparks.SHARD, up, n, e.angle, 0.8, 520.0, 0.32, 3.5, Art.BONE)
			sparks.spray(Sparks.EMBER, up, n / 2, e.angle, 0.6, 330.0, 0.5, 4.0, Art.HOT)
			shake(5.0 if e.heavy else 2.0)
		"clang":
			sparks.spray(Sparks.SHARD, up, 7, e.angle + PI, 0.9, 380.0, 0.25, 2.5, Art.COLD)
			shake(2.0)
		"smoke":
			sparks.spray(Sparks.SMOKE, up, 6, e.angle, 1.0, 130.0, 0.6, 18.0, Color(0.3, 0.36, 0.45, 0.5))
		"stir":
			grip = {"pos": p, "t": 0.0}
			shake(3.0)
			sparks.spray(Sparks.SMOKE, p, 14, -PI * 0.5, PI, 150.0, 0.9, 20.0, Color(0.02, 0.02, 0.035, 0.9))
		"kill" when e.kind == "warden":
			# stone that breaks: the light in its cracks gets out, and it falls to pieces
			_felt = 1.0
			shake(12.0)
			_punch = 0.05
			embers.breaks.append({"pos": p, "t": 0.0})
			sparks.spray(Sparks.SHARD, up, 34, e.angle, PI, 430.0, 1.0, 11.0, Color(0.62, 0.56, 0.5))
			sparks.spray(Sparks.SHARD, up, 22, -PI * 0.5, PI, 620.0, 0.7, 5.0, Art.COLD.lerp(Color.WHITE, 0.4))
			sparks.spray(Sparks.SMOKE, p, 14, 0.0, PI, 170.0, 1.2, 28.0, Color(0.5, 0.47, 0.44, 0.45))
			ground.mark(p, 50.0, Color(0.3, 0.27, 0.24, 0.9))
			ground.mark(p + Vector2(18, 9), 30.0, Color(0.02, 0.015, 0.02, 0.85))
		"kill":
			var big := 3 if e.kind == "drinker" else 1
			sparks.spray(Sparks.SHARD, up, 16 * big, e.angle, 1.3, 560.0 + 160 * big, 0.55, 5.0, Art.BONE)
			sparks.spray(Sparks.SMOKE, up, 6 * big, e.angle, PI, 130.0, 0.8, 26.0 * big, Color(0.02, 0.015, 0.02, 0.9))
			ground.mark(p, 30.0 + 22.0 * (big - 1), Color(0.015, 0.01, 0.015, 0.92))
			shake(6.0 * big)
			_punch = 0.02 * big
		"plunge":
			Rifts.fall(self, e)
			shake(5.0)
			_punch = 0.02
			sparks.spray(Sparks.SHARD, up, 12, e.angle, 0.7, 420.0, 0.5, 4.0, Color(0.6, 0.55, 0.5))
			sparks.spray(Sparks.SMOKE, p, 7, e.angle, 0.9, 160.0, 0.8, 18.0, Color(0.5, 0.45, 0.4, 0.35))
		"hop":
			lamp.kick(0.5)
			sparks.spray(Sparks.SMOKE, p, 14, -PI * 0.5, 1.4, 200.0, 0.9, 20.0, Color(0.5, 0.62, 0.72, 0.4))
			sparks.spray(Sparks.EMBER, p, 18, e.angle, 0.8, 330.0, 0.7, 4.5, Art.HOT)
		"warmed":
			lamp.kick(0.35)
			sparks.spray(Sparks.EMBER, p, 18, -PI * 0.5, 1.5, 230.0, 0.7, 4.0, Art.HOT)
		"watched":
			sparks.spray(Sparks.SHARD, p, 14, -PI * 0.5, 1.5, 210.0, 0.7, 4.0, Art.COLD)
		"rift":
			_felt = 1.0
			shake(8.0)
			lamp.kick(1.3)
			_punch = 0.04
			_rift_dust(int(world.dungeon.room_at(p).id))
			var split := world.dungeon.room_at(p)
			for i in 2:
				var inward := 0.0 if i == 0 else PI
				sparks.spray(Sparks.EMBER if i == split.sun else Sparks.SHARD, split.plates[i], 34, inward, 0.35, 620.0, 0.9, 5.0, Art.HOT if i == split.sun else Art.COLD)
		"woken":
			_felt = 1.0
			shake(9.0)
			sparks.spray(Sparks.SMOKE, Vector2(p.x, world.dungeon.room_at(p).plates[0].y), 26, -PI * 0.5, 1.4, 260.0, 1.5, 26.0, Color(0.03, 0.02, 0.03, 0.9))
		"hushed":
			sparks.spray(Sparks.SMOKE, up, 10, 0.0, PI, 120.0, 0.9, 20.0, Color(0.03, 0.02, 0.03, 0.9))
		"turning":
			_felt = 1.0
			shake(6.0)
			_rift_dust(int(e.room))
		"turned":
			_felt = 1.0
			shake(8.0)
			lamp.kick(0.3)
			for i in 2:
				var room := world.dungeon.rooms[int(e.room)]
				sparks.spray(Sparks.EMBER if i == room.sun else Sparks.SHARD, room.plates[i], 26, 0.0, PI, 300.0, 0.7, 4.5, Art.HOT if i == room.sun else Art.COLD)
		"feed":
			for i in clampi(int(e.n * 0.7), 3, 16):
				sparks.add(Sparks.MOTE, up, Vector2.from_angle(randf() * TAU) * randf_range(90, 260), 2.0, randf_range(3.0, 5.5), Hues.spark(Art.EMBER))
		"burst":
			# a puff at my feet, or a blow that lights up all it has reached
			var power := clampf((e.r - 50.0) / 80.0, 0.15, 1.3)
			lamp.flash(e.r * 2.3)
			lamp.kick(1.1 * power)
			shake(3.0 + 6.0 * power)
			_punch = 0.035 * power
			sparks.spray(Sparks.EMBER, p, 14 + int(34 * power), 0.0, PI, e.r * 7.0, 0.7, 4.6, Hues.spark())
			sparks.spray(Sparks.SMOKE, p, 8, 0.0, PI, e.r * 2.6, 0.6, 22.0, Color(0.55, 0.4, 0.3, 0.3))
			ground.mark(p, e.r * 0.62, Color(0.02, 0.012, 0.01, 0.75), 1.0)
		"throw":
			sparks.spray(Sparks.EMBER, up, 10, e.angle, 0.5, 260.0, 0.4, 4.0, Hues.spark(Art.GOLD))
		"cry":
			sparks.spray(Sparks.SHARD, up, 8, -PI * 0.5, 1.6, 200.0, 0.5, 3.0, Birds.EYE)
			sparks.spray(Sparks.SMOKE, up, 5, 0.0, PI, 110.0, 0.8, 13.0, Color(0.03, 0.02, 0.03, 0.9))
		"steal":
			lamp.kick(0.9)
			shake(9.0)
			sparks.spray(Sparks.EMBER, p, 30, -PI * 0.5, 1.3, 420.0, 0.8, 5.0, Art.HOT)
			sparks.spray(Sparks.SMOKE, up, 12, 0.0, PI, 240.0, 0.9, 16.0, Color(0.03, 0.02, 0.03, 0.95))
		"pluck":
			_felt = 1.0
			_punch = 0.03
			sparks.spray(Sparks.SHARD, up, 18, 0.0, PI, 420.0, 0.5, 4.0, Birds.EYE)
		"fall":
			lamp.kick(0.6)
			shake(4.0)
			sparks.spray(Sparks.EMBER, p, 22, -PI * 0.5, 1.5, 280.0, 0.7, 4.5, Art.GOLD)
		"lay":
			sparks.spray(Sparks.EMBER, p, 9, -PI * 0.5, 0.5, 130.0, 0.6, 3.5, Art.GOLD)
		"flee":
			sparks.spray(Sparks.SMOKE, up, 8, -PI * 0.5, PI, 130.0, 0.9, 14.0, Color(0.03, 0.02, 0.03, 0.9))
		"take":
			lamp.kick(0.35)
			sparks.spray(Sparks.EMBER, up, 10, 0.0, PI, 150.0, 0.4, 4.0, Hues.spark(Art.GOLD))
			if e.get("ripe", false):
				lamp.kick(1.3)
				_punch = 0.035
				sparks.spray(Sparks.SHARD, up, 16, 0.0, PI, 620.0, 0.4, 4.5, Figures.SCARVES[int(e.id) % 4][1])
		"saved":
			_felt = 1.0
			lamp.kick(2.4)
			shake(13.0)
			_punch = 0.09
			for i in 2:
				sparks.spray(Sparks.EMBER, up, 40, -PI * 0.5, 1.0 + i * 2.0, 640.0, 1.3, 7.0, Art.GOLD if i == 0 else Art.HOT)
			sparks.spray(Sparks.SHARD, up, 30, 0.0, PI, 820.0, 0.6, 5.0, Figures.SCARVES[int(e.id) % 4][1])
			ground.mark(p, 130.0, Color(0.02, 0.012, 0.01, 0.8), 1.0)
		"lifted":
			sparks.spray(Sparks.EMBER, up, 26, -PI * 0.5, 0.9, 360.0, 1.0, 5.0, Figures.SCARVES[int(e.id) % 4][1])
		"frost":
			shake(8.0)
			sparks.spray(Sparks.SHARD, p, 26, 0.0, PI, 380.0, 0.7, 5.0, Art.COLD)
			sparks.spray(Sparks.SMOKE, p, 8, 0.0, PI, 80.0, 1.0, 24.0, Color(0.5, 0.62, 0.72, 0.45))
		"beckon":
			sparks.spray(Sparks.EMBER, p + Vector2(0, -56), 8, -PI * 0.5, 1.2, 170.0, 0.5, 4.0, Figures.SCARVES[int(e.id) % 4][1])
		"turn":
			for id: float in e.foes:
				turned[int(id)] = [TURNED, Figures.SCARVES[int(e.id) % 4][1]]
		"joined":
			lamp.kick(0.6)
			sparks.spray(Sparks.EMBER, up, 30, -PI * 0.5, 1.4, 300.0, 0.9, 5.0, Figures.SCARVES[e.id % 4][1])
		"left":
			sparks.spray(Sparks.SMOKE, up, 16, -PI * 0.5, PI, 120.0, 1.1, 24.0, Color(0.5, 0.48, 0.5, 0.45))
			sparks.spray(Sparks.EMBER, up, 14, -PI * 0.5, 1.2, 180.0, 1.0, 4.0, Figures.SCARVES[e.id % 4][1])
		"thud":
			sparks.spray(Sparks.SMOKE, p, 5, 0.0, PI, 90.0, 0.5, 14.0, Color(0.5, 0.45, 0.4, 0.3))
		"hurt":
			shake(9.0)
			sparks.spray(Sparks.SHARD, up, 14, e.angle, 0.9, 480.0, 0.4, 4.0, Art.RUST)
		"down":
			shake(11.0)
		"stand":
			lamp.kick(1.0)
		"out":
			sparks.spray(Sparks.SMOKE, up, 14, -PI * 0.5, 0.7, 130.0, 1.4, 20.0, Color(0.5, 0.5, 0.5, 0.4))
		"relight", "orbit", "recall":
			lamp.kick(0.6)
		"lit":
			lamp.kick(0.8)
			shake(6.0)
			_punch = 0.03
			sparks.spray(Sparks.EMBER, p + Vector2(0, -24), 50, -PI * 0.5, 1.5, 420.0, 1.3, 4.6, Art.HOT)
		"door":
			floor_view.open_door(e.door)
			shake(4.0)
			sparks.spray(Sparks.SMOKE, p, 12, 0.0, PI, 110.0, 0.9, 20.0, Color(0.5, 0.45, 0.4, 0.3))
		"shut":
			floor_view.close_door(e.door)
			shake(9.0)
			sparks.spray(Sparks.SMOKE, p, 22, 0.0, PI, 190.0, 1.1, 26.0, Color(0.5, 0.45, 0.4, 0.45))
			sparks.spray(Sparks.SHARD, p, 14, 0.0, PI, 320.0, 0.45, 4.0, Color(0.6, 0.55, 0.5))
		"slam", "crash":
			shake(10.0)
			sparks.spray(Sparks.SHARD, p, 20, 0.0, PI, 420.0, 0.45, 4.0, Color(0.6, 0.55, 0.5))
			sparks.spray(Sparks.SMOKE, p, 12, 0.0, PI, 190.0, 0.7, 24.0, Color(0.5, 0.45, 0.4, 0.4))
			ground.mark(p, 46.0, Color(0.02, 0.015, 0.02, 0.6))
		"petrify", "unstone":
			sparks.spray(Sparks.SMOKE, up, 6, -PI * 0.5, 1.6, 90.0, 0.6, 16.0, Color(0.6, 0.57, 0.5, 0.35))
		"crumble":
			shake(5.0)
			sparks.spray(Sparks.SHARD, up, 24, -PI * 0.5, 1.7, 260.0, 0.8, 7.0, Color(0.6, 0.52, 0.44))
			ground.mark(p, 38.0, Color(0.3, 0.26, 0.22, 0.8))
		"break":
			shake(12.0)
			sparks.spray(Sparks.EMBER, up + Vector2(0, -40), 40, 0.0, PI, 520.0, 0.9, 7.0, Art.GOLD)
		"ring", "call":
			shake(6.0)
			sparks.spray(Sparks.SHARD, p, 18, 0.0, PI, 400.0, 0.5, 3.0, Art.COLD)
		"candle":
			lamp.kick(0.25)
			sparks.spray(Sparks.EMBER, p + Vector2(0, -34), 22, -PI * 0.5, 1.6, 260.0, 0.8, 5.0, Art.GOLD)
		"snuffed", "mend":
			sparks.spray(Sparks.SMOKE, p + Vector2(0, -34), 8, -PI * 0.5, 0.6, 90.0, 1.0, 13.0, Color(0.55, 0.62, 0.7, 0.5))
		"chill":
			shake(5.0)
			for i in 22:
				sparks.add(Sparks.STREAK, p + Vector2.from_angle(e.angle) * e.r * i / 22.0 + Vector2(randf_range(-9, 9), randf_range(-9, 9)), Vector2.from_angle(e.angle) * 700.0, 0.35, 3.0, Art.COLD)
		"hiss":
			shake(4.0)
			sparks.spray(Sparks.SMOKE, p, 20, -PI * 0.5, 1.2, 230.0, 1.2, 26.0, Color(0.75, 0.8, 0.82, 0.5))
			sparks.spray(Sparks.SHARD, p, 16, -PI * 0.5, 1.0, 330.0, 0.4, 3.0, Art.COLD)
		"ignite":
			lamp.kick(0.4)
			shake(3.0)
			sparks.spray(Sparks.EMBER, p, 24, -PI * 0.5, 1.6, 300.0, 0.9, 5.5, Art.HOT)
		"gust":
			shake(6.0)
		"snatch":
			grip = {"pos": p, "t": 0.0, "gone": true}
			shake(12.0)
			sparks.spray(Sparks.SMOKE, p, 26, 0.0, PI, 420.0, 0.9, 34.0, Color(0.05, 0.07, 0.1, 0.9))
			sparks.spray(Sparks.SHARD, up, 26, 0.0, PI, 560.0, 0.5, 4.0, Art.COLD)
		"rise", "swap":
			sparks.spray(Sparks.SMOKE, up, 9, -PI * 0.5, PI, 130.0, 0.9, 26.0, Color(0.10, 0.13, 0.18, 0.85))
			sparks.spray(Sparks.SHARD, up, 7, -PI * 0.5, 1.4, 260.0, 0.4, 2.5, Art.COLD)
		"heart", "oil", "oath":
			lamp.kick(1.0)
			sparks.spray(Sparks.EMBER, up, 46, -PI * 0.5, PI, 380.0, 1.1, 6.0, Art.GOLD)
		"putt":
			lamp.kick(0.7)
			shake(6.0)
			sparks.spray(Sparks.EMBER, p, 26, e.angle, 0.6, 520.0, 0.5, 5.0, Art.HOT)
		"prowl":
			sparks.spray(Sparks.SHARD, up, 12, 0.0, PI, 300.0, 0.4, 3.0, Art.COLD)
		"edge":
			lamp.kick(0.6)
			sparks.spray(Sparks.EMBER, up, 24, 0.0, PI, 300.0, 0.6, 6.0, Art.GOLD)
		"shroud":
			sparks.spray(Sparks.SHARD, up, 14, 0.0, PI, 640.0, 0.3, 4.0, Color.WHITE)
		"relic":
			lamp.kick(0.7)
			sparks.spray(Sparks.EMBER, up, 40, 0.0, PI, 360.0, 0.9, 6.0, Art.GOLD)
		"far":
			if e.id == my_id:
				short = {"to": Vector2(e.tx, e.ty), "why": e.why, "left": Alarm.SHORT}
		"wake":
			sparks.spray(Sparks.SHARD, up + Vector2(0, -20), 4, -PI * 0.5, 1.6, 120.0, 0.4, 2.5, Eyes.TINTS.get(e.kind, Art.COLD))
		"comes":
			sparks.spray(Sparks.SMOKE, p, 5, 0.0, PI, 90.0, 0.5, 14.0, Color(0.5, 0.45, 0.4, 0.3))
		"held":
			shake(3.0)
			sparks.spray(Sparks.SMOKE, p, 7, 0.0, PI, 120.0, 0.5, 12.0, Color(0.6, 0.55, 0.5, 0.4))
		"spark":
			lamp.kick(1.2)
			_punch = 0.04
			for i in 16:
				sparks.add(Sparks.MOTE, up, Vector2.from_angle(randf() * TAU) * randf_range(140, 330), 2.0, randf_range(3.5, 6.0), Art.GOLD)
		"opens":
			# the light is back, and wider than it will stay
			var power := clampf(e.r / 150.0, 0.5, 1.3)
			lamp.kick(1.5 * power)
			shake(9.0 * power)
			_punch = 0.055 * power
			sparks.spray(Sparks.EMBER, up, int(44 * power), 0.0, PI, e.r * 5.5, 0.6, 5.5, Hues.spark(Art.GOLD))
			sparks.spray(Sparks.SMOKE, p, 7, 0.0, PI, e.r * 2.2, 0.6, 18.0, Color(0.55, 0.4, 0.3, 0.25))
		"cooled":
			var tip := Figures.edge(p, world.heroes[e.id], world.time)[1]
			sparks.spray(Sparks.SMOKE, tip, 5, -PI * 0.5, 0.7, 70.0, 0.9, 11.0, Color(0.6, 0.62, 0.66, 0.45))
			sparks.spray(Sparks.SHARD, tip, 4, -PI * 0.5, 1.4, 120.0, 0.35, 2.0, Art.COLD)
		"heated":
			var hilt := Figures.edge(p, world.heroes[e.id], world.time)
			for i in 6:
				sparks.add(Sparks.EMBER, hilt[0].lerp(hilt[1], i / 5.0), Vector2(randf_range(-20, 20), randf_range(-70, -20)), 0.4, 3.0, Hues.spark(Art.GOLD))
		"yearn":
			lamp.kick(0.4)
			sparks.spray(Sparks.EMBER, up, 16, -PI * 0.5, 1.0, 200.0, 0.9, 4.0, Art.GOLD)
		"glad":
			lamp.kick(1.6)
			sparks.spray(Sparks.SHARD, up, 12, -PI * 0.5, 1.2, 260.0, 0.8, 5.0, Art.RUST)
			for i in 14:
				sparks.add(Sparks.MOTE, up, Vector2.from_angle(randf() * TAU) * randf_range(120, 300), 2.0, randf_range(3.5, 6.0), Art.GOLD)
		"spit", "gift":
			sparks.spray(Sparks.EMBER, up, 8, 0.0, PI, 160.0, 0.5, 4.0, Art.EMBER)


# Stone grinds on stone: dust from both plates and out of the chasm.
func _rift_dust(id: int) -> void:
	var room := world.dungeon.rooms[id]
	for p: Vector2 in [room.plates[0], room.plates[1], Vector2(room.center().x, room.plates[0].y)]:
		sparks.spray(Sparks.SMOKE, p, 9, 0.0, PI, 150.0, 1.0, 20.0, Color(0.5, 0.45, 0.4, 0.3))
