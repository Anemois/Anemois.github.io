class_name Kelp
extends Place
## The second depth: over a kelp forest that streams with a slow current, pale sand far below.
## Big dark strands out of focus frame it.

var floor_still := Still.new()
var floor_look := Textures.shaded(preload("res://scene/kelp/floor.gdshader"))
var floor_paint := sheet(floor_look)
var ground_look := Textures.shaded(preload("res://scene/kelp/ground.gdshader"))
var ground: TextureRect
var far := Fronds.new()
var middle := Fronds.new()
var near := Fronds.new()
## the near ones are out of focus anyway: painted once at half size, and the picture sways
var near_still := Still.new()
var near_view: TextureRect
var specks := Specks.new(preload("res://scene/kelp/specks.gdshader"), 46, 5.0, Color(0.93, 0.95, 0.62, 0.55))
var open := -1.0
var called := 0.0


func _init() -> void:
	tint = Color(1.0, 0.87, 0.42)
	glow = 0.9
	current = Vector2(24.0, 5.0)
	surface = Textures.shaded(preload("res://scene/kelp/water.gdshader"))
	floor_still.add_child(floor_paint)
	floor_still.add_child(far)
	ground = picture(floor_still, ground_look)
	for node: Node in [floor_still, ground, middle, specks]:
		below.add_child(node)
	near_still.transparent_bg = true
	near_still.add_child(near)
	near_view = picture(near_still, Textures.shaded(preload("res://scene/kelp/near.gdshader")))
	above.add_child(near_still)
	above.add_child(near_view)


func fit(to: Vector2) -> void:
	super(to)
	hole = to * Vector2(0.56, 0.45)
	area = Rect2(to.x * 0.055, 62.0, to.x * 0.89, to.y - 250.0)
	for part: Control in [ground, floor_paint, near_view]:
		part.size = to
	floor_look.set_shader_parameter("size", to)
	ground_look.set_shader_parameter("size", to)
	ground_look.set_shader_parameter("hole", hole)
	specks.fit(to)
	plant()
	floor_still.fit(to)
	near_still.fit(to, 0.5)


func plant() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 12
	for part: Fronds in [far, middle, near]:
		part.clear()
	# far below: small and hazy, painted into the floor
	for i in 15:
		var y := size.y * (0.03 + 0.92 * i / 14.0) + rng.randf_range(-22.0, 22.0)
		var x := size.x * rng.randf_range(-0.12, 0.72)
		far.grow(Vector2(x, y), rng.randf_range(260.0, 430.0), rng.randf_range(24.0, 36.0), rng.randf_range(0.02, 0.24), rng.randf_range(0.30, 0.55), 0.16)
	# the ones you look at: long, in the light, leaving the middle free
	for one: Array in [[-0.06, 0.13, 0.62, 48.0, 0.05], [0.30, 0.05, 0.56, 42.0, 0.09], [-0.10, 0.66, 0.60, 54.0, 0.02],
			[0.42, 0.74, 0.62, 50.0, 0.0], [0.70, 0.27, 0.40, 40.0, 0.12], [-0.08, 0.41, 0.33, 40.0, 0.10]]:
		middle.grow(size * Vector2(one[0], one[1]), size.x * one[2], one[3], one[4], 0.95)
	# close to the eye: dark, soft, cut off by the edges
	for one: Array in [[-0.10, -0.03, 0.80, 118.0, 0.03], [0.45, -0.06, 0.78, 104.0, 0.05], [-0.14, 0.93, 0.76, 128.0, 0.0],
			[0.36, 1.0, 0.85, 122.0, -0.03], [-0.17, 0.24, 0.26, 92.0, 0.20]]:
		near.grow(size * Vector2(one[0], one[1]), size.x * one[2], one[3], one[4], 0.10, 0.62)


func advance(delta: float, pool: Pool) -> void:
	# the sand gives way on the second half of the way to the next depth
	var goal := clampf((pool.opening(2) - 0.4) / 0.6, 0.0, 1.0)
	open = goal if open < 0.0 else lerpf(open, goal, 1.0 - exp(-0.7 * delta))
	called = move_toward(called, 0.0 if not pool.is_open(2) else (0.6 if pool.visited[2] else 1.0), delta * 0.5)
	ground_look.set_shader_parameter("open", smoothstep(0.0, 1.0, open))
	ground_look.set_shader_parameter("glow", called * (0.8 + 0.2 * sin(Time.get_ticks_msec() * 0.0022)))
