class_name ClutchShow
extends Node2D
## The clutch of the place in view on its floor, and what the two answers look like. The rules have paid already when
## a run begins, so nothing is lost when it is cut short. Its picture is made once and then lies still: one draw for
## all eggs, and the threads.

enum Act {NONE, CATCH, HATCH}

## the most steps of a run: every step is a note
const STEPS := 34

var pool: Pool
var fx: Fx
var sounds: Sounds
var water: Water
var creatures: Creatures
var nest: Nest
var area := Rect2(100, 100, 1000, 500)
var hole := Vector2.ZERO
var act := Act.NONE
## the pointer is over one of the answers
var bright := 0.0
var eggs := MultiMeshInstance2D.new()
var threads := Node2D.new()
var look := ShaderMaterial.new()
var shown := 0.0
var age := 0.0
var long := 1.0
var step := 0
var steps := 1
var note: Fx.Note
var worth := 0.0
var words := ""
## what the picture shows now: where, seconds, room
var drawn := []


func _init() -> void:
	look.shader = preload("res://scene/clutch/egg.gdshader")
	threads.material = Textures.additive()
	threads.draw.connect(paint_threads)
	add_child(threads)
	eggs.material = look
	add_child(eggs)


func here() -> bool:
	return nest != null and act == Act.NONE and shown > 0.3


## Where the answers belong: under the first piece.
func anchor() -> Vector2:
	return Vector2(nest.pieces[0].x, nest.pieces[0].y + nest.pieces[0].z)


func hue() -> Color:
	return Color("d8ecc0") if nest.kind < 0 else Looks.HUES[nest.kind]


func clear() -> void:
	act = Act.NONE
	nest = null
	shown = 0.0
	drawn = []
	visible = false


## Its number is still up, in the middle of the picture.
func speaks() -> bool:
	return act != Act.NONE or note != null and note.age < note.life


## Shows what lies in this place now.
func match_to(where: int, room: Rect2, way_down: Vector2) -> void:
	if act != Act.NONE:
		return
	var clutch := pool.clutches[where]
	if clutch.is_empty():
		if nest:
			clear()
		return
	# the rocks open and close with the depth: a few pixels don't matter
	var now := [where, clutch.kind, clutch.seconds, Vector2i(room.size / 60.0)]
	if now == drawn:
		return
	if drawn.is_empty() or drawn[0] != where:
		shown = 0.0
	drawn = now
	area = room
	hole = way_down
	build(clutch)


func build(clutch: Clutch) -> void:
	nest = Nest.new(clutch.kind, clutch.seconds, area, hole)
	var mesh := MultiMesh.new()
	mesh.use_custom_data = true
	var quad := QuadMesh.new()
	quad.size = Vector2(2.0, 2.0)
	mesh.mesh = quad
	mesh.instance_count = nest.eggs.size()
	# as many move as would hatch
	var most := nest.eggs.size()
	var ripe := mini(clutch.young(), most)
	for i in most:
		var one := nest.eggs[i]
		mesh.set_instance_transform_2d(i, Transform2D(one.turn, Vector2.ONE * one.wide * 1.5, 0.0, one.at))
		@warning_ignore("integer_division")
		var moves := (i + 1) * ripe / most > i * ripe / most
		mesh.set_instance_custom_data(i, Color(fposmod(i * 0.618, 1.0), 0.96 * i / most, one.mix, float(moves)))
	eggs.multimesh = mesh
	look.set_shader_parameter("shape", nest.shape)
	look.set_shader_parameter("hue", hue() if nest.kind >= 0 else Looks.HUES[Pool.kinds_in(drawn[0])[0]])
	look.set_shader_parameter("accent", Looks.ACCENTS[nest.kind] if nest.kind >= 0 else Looks.HUES[Pool.kinds_in(drawn[0])[1]])
	look.set_shader_parameter("taken", 0.0)
	visible = true
	threads.queue_redraw()


func paint_threads() -> void:
	if nest == null:
		return
	for one in nest.strands:
		threads.draw_polyline(one.line, Color(hue(), one.strength), one.wide, true)


## The whole of it goes up as light, in one run of notes.
func caught(light: float) -> void:
	worth = light
	words = "%d in one clutch" % nest.eggs.size()
	begin(Act.CATCH)
	fx.sweep(Style.GOLD)
	sounds.swell()


## Every egg opens, and the young pour out.
func hatched(young: Array[int]) -> void:
	worth = young.size()
	begin(Act.HATCH)
	fx.sweep(hue())
	sounds.brood()
	# the ripe ones let somebody out when the run gets to them
	var from := PackedVector2Array()
	for n in young.size():
		from.append(nest.eggs[int((n + 0.5) / young.size() * nest.eggs.size())].at)
	creatures.young.pour(pool, young, from, long)
	words = "stay for this tide" if young.size() > 1 else "stays for this tide"


## Where the number grows: clear of the line in the corner.
func middle() -> Vector2:
	return area.get_center() - Vector2(0.0, area.size.y * 0.16)


func begin(what: Act) -> void:
	act = what
	age = 0.0
	step = 0
	steps = clampi(nest.eggs.size(), 6, STEPS)
	# the longer you were away the longer it goes on
	long = 0.9 + 2.9 * minf(Nest.spread(drawn[2]), 1.0)
	note = fx.note(middle(), "", Style.GOLD if what == Act.CATCH else hue().lerp(Color.WHITE, 0.4), 28, 2.4)
	water.ripple(anchor(), 1.0)


func advance(delta: float) -> void:
	if nest == null:
		return
	shown = move_toward(shown, 1.0, delta * 0.8)
	bright = move_toward(bright, 0.0, delta * 3.0)
	look.set_shader_parameter("shown", shown)
	look.set_shader_parameter("bright", bright)
	threads.modulate.a = shown * (0.86 + 0.14 * sin(Time.get_ticks_msec() * 0.0011) + 0.4 * bright)
	if act == Act.NONE:
		return
	age += delta / long
	look.set_shader_parameter("taken", minf(age, 1.0))
	threads.modulate.a *= maxf(0.0, 1.0 - age)
	while step < steps and age >= float(step) / steps:
		pop(step)
		step += 1
	if age >= 1.1:
		finish()


func pop(n: int) -> void:
	var i := int((n + 0.5) / steps * nest.eggs.size())
	var one := nest.eggs[i]
	var t := (n + 1.0) / steps
	var tone := hue().lerp(Style.GOLD, 0.5 * t) if act == Act.CATCH else hue().lerp(Color.WHITE, 0.25)
	fx.burst(one.at, 8, tone, 170.0 + 150.0 * t, 13.0)
	fx.ring(one.at, 40.0 + 44.0 * t, tone, 0.6)
	if n % 5 == 4:
		water.ripple(one.at, 0.55)
	if act == Act.CATCH:
		sounds.gold(1 + int(19.0 * t))
		note.text = "+" + Format.number(worth * t * t)
	else:
		sounds.chirp(n, t)
		note.text = "+%d young" % ceili(worth * t)
	note.big = int(lerpf(28.0, 40.0 + 24.0 * minf(Nest.spread(drawn[2]), 1.0), t))
	note.at = middle()
	note.punch = 0.7
	note.age = minf(note.age, 0.3)


func finish() -> void:
	var at := area.get_center()
	var big := minf(Nest.spread(drawn[2]), 1.0)
	note.small = words
	note.age = minf(note.age, 0.3)
	note.life = 3.0
	if act == Act.CATCH:
		sounds.triumph()
		fx.flash = 0.35 + 0.55 * big
	else:
		sounds.bell()
		creatures.startle(at, 0.8)
	for i in 1 + int(3.0 * big):
		fx.ring(at, 160.0 + 170.0 * i, Style.GOLD if act == Act.CATCH else hue(), 0.9 + 0.3 * i)
	water.ripple(at, 0.8 + big)
	clear()
