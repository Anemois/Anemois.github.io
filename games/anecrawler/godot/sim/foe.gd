class_name Foe
extends RefCounted
# What all enemies share. Each kind has its own file in foes/ with its mind().

# how near one has to come to be noticed from another room
const NOTICE := 200.0
# seconds between open eyes and the first step, and how much longer for one that stands right at the door
const PEER := 1.0
const PEER_NEAR := 0.5

var id := 0
var kind := ""
var pos := Vector2.ZERO
var vel := Vector2.ZERO
var push := Vector2.ZERO
var face := 0.0
var hp := 1
var max_hp := 1
var radius := 14.0
var room := 0
var awake := false
var lit := false
var state := "idle"
var t := 0.0
var flash := 0.0
# the direction an attack was aimed in
var strike := 0.0
var flies := false
# how strongly it can be shoved
var weight := 1.0
var ember := 6.5
# until fire on the floor burns it again
var scald := 0.0
var way_t := 0.0
var way_to := Vector2.ZERO
# seconds a boss is still slowed by ice, until ice can go over to it again, and until the rope strikes it again (feeds.gd)
var numb := 0.0
var thawed := 0.0
var shock := 0.0
# who struck it last
var struck := -1
# seconds it only looks before it comes
var peers := 0.0


func go(next: String) -> void:
	state = next
	t = 0.0


func step(world: World, dt: float) -> void:
	var pace := Feeds.pace(world, self)
	t += dt * pace
	numb = maxf(0.0, numb - dt)
	thawed = maxf(0.0, thawed - dt)
	shock = maxf(0.0, shock - dt)
	flash = maxf(0.0, flash - dt)
	push = push.move_toward(Vector2.ZERO, 1700.0 * dt)
	if (world.tick + id) % 3 == 0:
		lit = world.is_lit(pos)
	if not awake:
		_sleep(world)
		return
	vel = Vector2.ZERO
	if state == "peer":
		if t >= 0.0:
			_rise(world)
	elif state == "held":
		if t > Fallen.HOLD:
			go("chase")
	elif state == "frozen":
		Feeds.thaw(world, self)
	else:
		mind(world, dt * pace)
		vel *= pace
	if not flies and world.dungeon.soil_at(pos) == Dungeon.WATER:
		vel *= Hero.WADE
	if Rift.swallows(world, self):
		Rift.plunge(world, self)
		return
	pos = world.dungeon.slide(pos, (vel + push) * dt, radius, flies)


# On a guest's screen the host moves it. Only light and blows are judged here, by what the guest sees.
func reflect(world: World, dt: float) -> void:
	flash = maxf(0.0, flash - dt)
	numb = maxf(0.0, numb - dt)
	if (world.tick + id) % 3 == 0:
		lit = world.is_lit(pos)
	if state == "peer":
		peers = maxf(peers, -t)
	blow(world)


# A boss on a deeper floor.
func scale_to(_depth: int) -> void:
	pass


# Its weak moment, for the bar at the top.
func open() -> bool:
	return false


# How far around it something of its own gives light.
func shines() -> float:
	return 0.0


# Does a blade that has gone cold do little to it? Not to what can only be struck in the dark.
func minds_cold() -> bool:
	return true


func mind(_world: World, _dt: float) -> void:
	pass


# Hurts whoever its attack touches at this moment.
func blow(_world: World) -> void:
	pass


# What else a guest needs to draw it.
func extra() -> Array:
	return []


func set_extra(_row: Array) -> void:
	pass


# The guest's screen becomes the world: whatever it was doing, it starts anew.
func wake_alone(_world: World) -> void:
	vel = Vector2.ZERO
	push = Vector2.ZERO
	if awake and state != "stone":
		go("chase")


# It wakes for whoever steps into its room, or comes near where it can see them, and wakes everybody there.
func _sleep(world: World) -> void:
	for hero in world.here:
		var here := world.dungeon.room_at(hero.pos)
		if (here != null and here.id == room) or hero.pos.distance_to(pos) < NOTICE and world.dungeon.clear_line(hero.pos, pos):
			for foe in world.foes:
				if foe.room == room and not foe.awake and foe.hp > 0:
					foe.peer(world, hero.pos)
			return


# Its eyes open, and it stands there for a breath before it comes. Whoever is near the door comes last.
func peer(world: World, from: Vector2) -> void:
	awake = true
	world.emit("wake", pos, {"kind": kind, "foe": id})
	if world.bosses.has(self):
		go("chase")
		t = -world.rng.randf_range(0.0, 0.5)
		return
	go("peer")
	peers = PEER + PEER_NEAR * clampf(1.0 - pos.distance_to(from) / 420.0, 0.0, 1.0) + world.rng.randf_range(0.0, 0.25)
	t = -peers


func _rise(world: World) -> void:
	go("chase")
	t = -world.rng.randf_range(0.0, 0.3)
	world.emit("comes", pos, {"kind": kind})


# Walks to a point, around walls when it can't see it.
func walk(world: World, goal: Vector2, speed: float, dt: float) -> void:
	way_t -= dt
	if way_t <= 0.0:
		way_t = 0.25
		way_to = goal if flies or world.dungeon.clear_way(pos, goal) else world.dungeon.toward(pos, goal)
	if world.dungeon.clear_line(pos, goal) and (flies or world.dungeon.clear_way(pos, goal)):
		way_to = goal
	var dir := pos.direction_to(way_to)
	vel = dir * speed
	if speed > 0.0:
		face = rotate_toward(face, dir.angle(), 9.0 * dt)
	for other in world.foes:
		if other != self and other.pos.distance_to(pos) < radius + other.radius:
			vel += other.pos.direction_to(pos) * 60.0


# A boss never leaves its room. Returns the nearest point inside.
func home(world: World, p: Vector2) -> Vector2:
	var area := world.dungeon.rooms[room].area().grow(-radius - 4.0)
	return p.clamp(area.position, area.end)


# Every eighth of a boss's life that is struck off feeds the flame, so that a long fight does not starve it.
func bleed(world: World, before: int, amount: float) -> void:
	if hp > 0 and hp * 8 / max_hp < before * 8 / max_hp:
		world.flame.feed(world, amount, pos)


# Asks whether a blow does something, and returns true when it does.
func hurt(world: World, damage: int, dir: Vector2, shove: float, by: int, heavy := false) -> bool:
	if hp <= 0:
		return false
	wound(world, damage, dir, shove * Rift.throws(world, self, heavy), by, heavy)
	return true


# A blow that counts. A guest's blows were judged on the guest's screen and come straight here.
func wound(world: World, damage: int, dir: Vector2, shove: float, by: int, heavy: bool) -> void:
	flash = 0.12
	world.emit("hit", pos, {"angle": dir.angle(), "heavy": heavy, "kind": kind, "n": damage, "by": by, "foe": id})
	if world.mirror:
		world.reports.append(["hit", id, damage, dir.angle(), shove, heavy, world.by_fire])
		return
	awake = true
	if state in ["idle", "peer"]:
		go("chase")
	struck = by
	var bursts := state == "frozen" and (t > Feeds.FRESH if world.by_fire else heavy)
	if bursts:
		damage += Feeds.MELT if world.by_fire else Feeds.SHATTER
		go("reel")
		Feeds.shatter(world, self, by)
	hp -= roundi(damage * (Fallen.EASY if state == "held" and by >= 0 and not world.heroes[by].down else 1.0))
	push = dir * shove * weight * (0.2 if state == "held" else 1.0)
	if hp <= 0:
		world.kill(self, dir, by)
	elif by >= 0 and world.heroes[by].down:
		Fallen.hold(world, self)
	elif heavy and state not in ["held", "frozen"]:
		stagger()
		if state == "reel" and world.by_fire and shove > Cast.DAZES and not world.bosses.has(self):
			t = -Cast.DAZE


func can_stagger() -> bool:
	return true


func stagger() -> void:
	if can_stagger():
		go("reel")
