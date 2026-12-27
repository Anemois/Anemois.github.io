class_name Embers
extends Node2D
# What glows by itself in the dark, added on top of it: the ember that waits on the floor, the blades that cool, the heart of
# the Drinker, and the rings of fire that run out from a landing and from a hand that has the flame back.

const WAVE := 0.42
# iron that cools: white hot, orange, red
const HEATS: Array[Color] = [Color(0.45, 0.07, 0.02), Color(0.95, 0.32, 0.06), Color(1.0, 0.72, 0.34)]

var stage: Stage
# {pos, r, t, opens}
var waves: Array[Dictionary] = []
# stone that has just been broken: {pos, t}
var breaks: Array[Dictionary] = []


func _init(owner_stage: Stage) -> void:
	stage = owner_stage
	material = Art.add


# The colour of a blade that still has this much of its warmth, 0 to 1.
static func iron(part: float) -> Color:
	return HEATS[0].lerp(HEATS[1], minf(1.0, part * 2.0)).lerp(HEATS[2], maxf(0.0, part * 2.0 - 1.0))


func hear(e: Dictionary) -> void:
	if e.name in ["burst", "opens"]:
		waves.append({"pos": Vector2(e.x, e.y), "r": e.r, "t": 0.0, "opens": e.name == "opens"})


func advance(dt: float) -> void:
	for wave in waves:
		wave.t += dt
	waves = waves.filter(func(wave: Dictionary) -> bool: return wave.t < WAVE)
	for one in breaks:
		one.t += dt
	breaks = breaks.filter(func(one: Dictionary) -> bool: return one.t < 0.9)
	queue_redraw()


func _draw() -> void:
	var world := stage.world
	if world == null:
		return
	_ember(world)
	for wave in waves:
		var u: float = wave.t / WAVE
		var tint := Hues.glow(Color(1.0, 0.55, 0.2)) * (1.0 - u)
		var r: float = wave.r * (1.0 - pow(1.0 - u, 3.0))
		Art.disc(self, wave.pos, r * 1.25, tint * (0.55 if wave.opens else 0.4))
		draw_arc(wave.pos, r, 0.0, TAU, 56, tint, 2.0 + 13.0 * (1.0 - u))
	for one in breaks:
		var left: float = 1.0 - one.t / 0.9
		var cold := Color(0.55, 0.8, 1.0)
		var up: Vector2 = one.pos + Vector2(0, -34)
		Art.disc(self, up, 210.0, cold * (0.75 * left * left))
		Art.disc(self, up, 70.0, Color.WHITE * (0.9 * left * left))
		for i in 7:
			var ray := Vector2.from_angle(i * TAU / 7.0 + 0.3)
			draw_line(up + ray * 14.0, up + ray * (60.0 + 150.0 * (1.0 - left)), cold * (0.8 * left * left), 7.0 * left)
	for foe in world.bosses:
		if foe.shines() > 0.0:
			Art.disc(self, stage.place(foe.id, foe.pos) + Vector2(0, -30), foe.shines() * 1.25, Color(0.42, 0.14, 0.03))
	for hero in world.here:
		if hero.reach_t > 0.0 and not hero.down and world.flame.burning and world.flame.state == Flame.LYING:
			_answers(hero)
		if not hero.down and not hero.lit and hero.warm > 0.0:
			_cooling(hero, world.time)


# It breathes, and calls with a ring, so that the eye finds it from anywhere.
func _ember(world: World) -> void:
	var flame := world.flame
	if not flame.burning or not flame.lies_open():
		return
	var p := stage.flame_place()
	var beat := 0.5 + 0.5 * sin(stage.time * 3.6)
	Art.disc(self, p, 118.0 + 22.0 * beat, Hues.glow(Color(1.0, 0.36, 0.09)) * (0.42 + 0.16 * beat))
	Art.disc(self, p + Vector2(0, -5), 34.0, Hues.glow(Color(1.0, 0.6, 0.25), 1.0) * 0.8)
	var ping := fmod(flame.t, 1.25) / 1.25
	draw_arc(p, 14.0 + 74.0 * ping, 0.0, TAU, 40, Hues.glow(Color(1.0, 0.48, 0.16)) * (0.55 * (1.0 - ping)), 2.5)


# The flame feels the hand that is out for it: sparks run over to it, the nearer the more.
func _answers(hero: Hero) -> void:
	var from := stage.flame_place() - Vector2(0, 8)
	var to := stage.place(-1 - hero.id, hero.pos) + Vector2(0, -25)
	to += to.direction_to(from) * 32.0
	var close := 1.0 - clampf(from.distance_to(to) / Hero.REACHES, 0.0, 1.0)
	var tint := Hues.glow(Color(1.0, 0.6, 0.24))
	draw_line(from, to, tint * (0.16 + 0.3 * close), 2.0 + 3.0 * close)
	for i in 6:
		var u := fmod(stage.time * (1.6 + 1.2 * close) + i / 6.0, 1.0)
		var p := from.lerp(to, u) - Vector2(0, 14.0 * sin(u * PI))
		Art.disc(self, p, 9.0 + 6.0 * close, tint * (0.5 + 0.5 * close))
	Art.disc(self, to, 26.0, tint * (0.35 + 0.3 * close))


# The edge glows along its length, and a little of it falls on whoever holds it.
func _cooling(hero: Hero, time: float) -> void:
	var part := hero.warm / Hero.WARM
	var tint := iron(part)
	var p := stage.place(-1 - hero.id, hero.pos)
	var edge := Figures.edge(p, hero, time)
	Art.disc(self, p + Vector2(0, -20), 62.0, tint * (0.30 * part + 0.05))
	for i in 5:
		Art.disc(self, edge[0].lerp(edge[1], i / 4.0), 9.0 + 9.0 * part, tint * (0.25 + 0.5 * part))
	draw_line(edge[0], edge[1], tint * (0.4 + 0.6 * part), 2.0 + 2.0 * part)
