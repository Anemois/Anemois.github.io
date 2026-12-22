class_name World
extends Node2D
## The pool as you see it, from the floor up to the light on the water.

signal took_drop(worth: float)

var pool: Pool
var sounds: Sounds
var ground := TextureRect.new()
var ground_still := Still.new()
var ground_paint := ColorRect.new()
var light := Still.new()
var light_paint := ColorRect.new()
var rocks_view := TextureRect.new()
var rocks_still := Still.new()
var placed := -1.0
var flora := Flora.new()
var creatures := Creatures.new()
var motes := Motes.new()
var water := Water.new()
var rocks := Rocks.new()
var drops := Drops.new()
var hand := Hand.new()
var fx := Fx.new()
var ground_look: ShaderMaterial
var size := Vector2(1280, 720)
## what is shown now: slides towards the pool's real stage
var stage := -1.0
## arrivals after being away, let in one by one
var arriving: Array[int] = []
var next_arrival := 0.0
## true while the away panel is open: nothing arrives yet
var quiet := false
var idle_ripple := 1.5
var rng := RandomNumberGenerator.new()


func _init(with: Pool, noise: Sounds) -> void:
	sounds = noise
	ground_look = Textures.shaded(preload("res://scene/floor.gdshader"))
	ground_paint.material = ground_look
	ground_still.add_child(ground_paint)
	ground.texture = ground_still.get_texture()
	light_paint.material = Textures.shaded(preload("res://scene/light.gdshader"))
	light.add_child(light_paint)
	ground.material = Textures.shaded(preload("res://scene/ground.gdshader"))
	ground.material.set_shader_parameter("light", light.get_texture())
	rocks_still.transparent_bg = true
	rocks_still.add_child(rocks)
	rocks_view.texture = rocks_still.get_texture()
	for view: TextureRect in [ground, rocks_view]:
		view.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		view.mouse_filter = Control.MOUSE_FILTER_IGNORE
	for node: Node in [ground_still, light, rocks_still, ground, flora, creatures, motes, water, rocks_view, drops, hand, fx]:
		add_child(node)
	hand.motes = motes
	hand.water = water
	hand.creatures = creatures
	hand.fx = fx
	hand.sounds = sounds
	creatures.ate.connect(func(at: Vector2, kind: int) -> void: fx.burst(at, 3, Looks.HUES[kind], 45.0, 8.0))
	drops.landed.connect(func(at: Vector2) -> void:
		water.ripple(at, 0.75)
		sounds.plip(-7))
	use(with)


func use(with: Pool) -> void:
	pool = with
	hand.pool = pool


func fit(area: Vector2) -> void:
	size = area
	for part: Control in [ground, ground_paint, light_paint, rocks_view]:
		part.size = area
	ground_look.set_shader_parameter("size", area)
	light_paint.material.set_shader_parameter("size", area)
	ground_still.fit(area)
	light.fit(area, 0.5)
	light.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	rocks_still.fit(area)
	water.fit(area)
	rocks.fit(area)
	if stage < 0.0:
		stage = pool.stage()
	placed = -1.0
	place()


## Everything that depends on how deep the pool is.
func place() -> void:
	# in steps of about a pixel, because every step paints the floor and the rocks again
	if absf(stage - placed) < 0.012:
		return
	placed = stage
	var open := Rocks.water(size, stage)
	motes.area = open.grow(-46.0)
	creatures.area = open.grow(-34.0)
	drops.area = open
	rocks.show_stage(stage)
	flora.show_stage(stage, open)
	ground_look.set_shader_parameter("stage", stage)
	ground_still.refresh()
	rocks_still.refresh()


func start() -> void:
	motes.fill(Balance.MOTE_START)
	creatures.match_to(pool, Vector2.INF, arriving)
	for one in creatures.all:
		one.born = 1.0
		one.flash = 0.0


func advance(delta: float) -> void:
	stage = lerpf(stage, pool.stage(), 1.0 - exp(-0.7 * delta))
	place()
	let_in(delta)
	hand.advance(delta)
	motes.advance(delta, hand.at, hand.pull())
	creatures.advance(delta, motes)
	drops.advance(delta)
	fx.advance(delta)
	# now and then something breaks the surface by itself
	idle_ripple -= delta
	if idle_ripple <= 0.0:
		idle_ripple = rng.randf_range(2.5, 6.0)
		if creatures.all:
			var one := creatures.all[rng.randi() % creatures.all.size()]
			water.ripple(one.at, 0.12)
	water.advance(delta)


## Moondrops and hatchlings that the rules know of and the screen doesn't yet.
func let_in(delta: float) -> void:
	next_arrival -= delta
	if next_arrival > 0.0 or quiet:
		return
	if drops.all.size() < pool.drops:
		drops.add()
		next_arrival = 0.8
	elif arriving:
		var kind: int = arriving.pop_front()
		var at := creatures.place()
		hatch_show(kind, at)
		if creatures.number(kind) < Looks.shown(kind, pool.count(kind)):
			creatures.hatch(kind, at)
		next_arrival = 0.55


func hatch_show(kind: int, at: Vector2) -> void:
	water.ripple(at, 0.45)
	fx.ring(at, 70.0, Looks.HUES[kind], 0.8)
	fx.burst(at, 14, Looks.HUES[kind], 130.0)
	sounds.pop(-12 + kind * 2)


## A buy: new ones hatch near the middle, a molt runs through the whole species.
func bought(kind: int, deal: Dictionary) -> void:
	if deal.molt:
		creatures.match_to(pool, Vector2.INF, arriving)
		creatures.molt_flash[kind] = 1.6
		sounds.swell()
		var shown := 0
		for one in creatures.all:
			if one.kind == kind and shown < 6:
				shown += 1
				water.ripple(one.at, 0.7)
				fx.ring(one.at, 110.0, Looks.ACCENTS[kind], 1.1)
				fx.burst(one.at, 12, Looks.ACCENTS[kind], 190.0, 14.0)
		return
	var at := creatures.place()
	hatch_show(kind, at)
	creatures.match_to(pool, at, arriving)


func press(at: Vector2) -> void:
	var found := drops.at(at)
	if found < 0:
		hand.press(at)
		return
	drops.all.remove_at(found)
	drops.queue_redraw()
	var worth := pool.take_drop()
	sounds.bell()
	water.ripple(at, 1.7)
	creatures.startle(at, 1.4)
	fx.burst(at, 46, Style.GOLD, 420.0, 17.0)
	fx.burst(at, 26, Style.IVORY, 170.0, 24.0)
	fx.ring(at, 210.0, Style.GOLD, 0.9)
	fx.ring(at, 120.0, Style.IVORY, 0.6)
	fx.note(at + Vector2(0.0, -46.0), "+" + Format.number(worth), Style.GOLD, 46, 2.2)
	took_drop.emit(worth)
	# a second, slower wave
	await get_tree().create_timer(0.22).timeout
	water.ripple(at, 1.1)
