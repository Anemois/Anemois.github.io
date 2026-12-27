class_name TidePool
extends Place
## The first depth: a moonlit pool between wet stones. As light is earned the stones step back and the floor
## opens, until the next depth shows through the hole.

var floor_still := Still.new()
var floor_look := Textures.shaded(preload("res://scene/pool/floor.gdshader"))
var floor_paint := sheet(floor_look)
var ground_look := Textures.shaded(preload("res://scene/pool/ground.gdshader"))
var ground: TextureRect
var light := Still.new()
var light_paint := sheet(Textures.shaded(preload("res://scene/pool/light.gdshader")))
var tips := Fronds.new()
var flora := Flora.new()
var rocks := Rocks.new()
var rocks_still := Still.new()
var rocks_view: TextureRect
## how far the floor has opened, 0 to 1: shown, and last painted
var open := -1.0
var placed := -1.0
var called := 0.0
## the moon's light comes loose, 0 to 1 (scene/stir/)
var loosened := 0.0
## pearls that aren't planted lie down here
var pearls := Node2D.new()
var lying := -1


func _init() -> void:
	surface = Textures.shaded(preload("res://scene/pool/water.gdshader"))
	floor_still.add_child(floor_paint)
	light.add_child(light_paint)
	ground_look.set_shader_parameter("light", light.get_texture())
	ground = picture(floor_still, ground_look)
	rocks_still.transparent_bg = true
	rocks_still.add_child(rocks)
	rocks_view = picture(rocks_still)
	pearls.draw.connect(paint_pearls)
	for node: Node in [floor_still, light, ground, pearls, tips, flora]:
		below.add_child(node)
	for node: Node in [rocks_still, rocks_view]:
		above.add_child(node)


func fit(to: Vector2) -> void:
	super(to)
	hole = Rocks.hole(to)
	surface.set_shader_parameter("moon", Vector2(to.x * 0.665, to.y * 0.335))
	for part: Control in [ground, floor_paint, light_paint, rocks_view]:
		part.size = to
	for look: ShaderMaterial in [floor_look, ground_look, light_paint.material]:
		look.set_shader_parameter("size", to)
		look.set_shader_parameter("hole", hole)
	floor_still.fit(to)
	light.fit(to, 0.5)
	rocks_still.fit(to)
	rocks.fit(to)
	tips.clear()
	for i in 5:
		tips.grow(hole + Vector2(-118.0 + (i % 3) * 22.0, -52.0 + i * 25.0), 170.0 + 28.0 * (i % 3), 21.0, 0.05 - i * 0.04, 0.35 + 0.1 * (i % 2), 0.10)
	placed = -1.0
	keep_light()


func show(on: bool) -> void:
	super(on)
	keep_light()


func keep_light() -> void:
	light.render_target_update_mode = SubViewport.UPDATE_ALWAYS if below.visible else SubViewport.UPDATE_DISABLED


func advance(delta: float, pool: Pool) -> void:
	var goal := 1.0 if pool.low else pool.opening(1)
	open = goal if open < 0.0 else lerpf(open, goal, 1.0 - exp(-0.7 * delta))
	place()
	# the open floor glows, more so until someone has been down there
	called = move_toward(called, 0.0 if not pool.is_open(1) else (0.6 if pool.visited[1] else 1.0), delta * 0.5)
	var beat := 0.8 + 0.2 * sin(Time.get_ticks_msec() * 0.0022)
	ground_look.set_shader_parameter("glow", called * beat)
	# the moon swells as the tide comes near
	var moon := pool.moon() if pool.moon_known() else 0.0
	surface.set_shader_parameter("moon_radius", 62.0 + 17.0 * moon * moon)
	surface.set_shader_parameter("halo", maxf(moon * moon * (1.0 + 0.25 * beat if pool.tide_ready() else 0.7), loosened * (0.8 + 0.3 * beat)))
	if pool.spare() != lying:
		lying = pool.spare()
		pearls.queue_redraw()
	tips.visible = open > 0.76
	tips.modulate = Color(1, 1, 1, clampf((open - 0.76) * 4.2, 0.0, 1.0) * (0.65 + 0.35 * called))


## Everything that depends on how far the floor has opened.
func place() -> void:
	# in steps of about a pixel, because every step paints the floor and the rocks again
	if absf(open - placed) < 0.004:
		return
	placed = open
	area = Rocks.water(size, open).grow(-38.0)
	rocks.show_open(open)
	flora.show_open(open, area.grow(38.0))
	floor_look.set_shader_parameter("open", open)
	floor_still.refresh()
	rocks_still.refresh()


## In small heaps left of the hole, so that a glance counts them.
func paint_pearls() -> void:
	@warning_ignore_start("integer_division")
	for n in mini(lying, 40):
		var heap := n / 5
		var spot := Vector2(0.35 + 0.06 * (heap % 4), 0.66 - 0.36 * (heap / 4)) * size
		Pearl.draw(pearls, spot + Vector2.from_angle(n * 2.4 + heap) * 9.0 * sqrt(n % 5 + 0.2), 7.0, 0.95, 0.30)
