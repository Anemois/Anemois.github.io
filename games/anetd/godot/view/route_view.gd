extends Node2D
## Draws the route, wide where the air is slow, and the dotted ghost of where the next wind will push it.

## How far the ribbon goes on to the left: wide windows see further than the field.
const BEFORE := 900.0
const STEPS := 64

var battle: Battle
var atlas: Atlas
var _ribbon := Line2D.new()
var _dots := Node2D.new()
var _ghost := Route.new()
var _ghost_wave := -1
var _ghost_shown := 0.0
var _built := Vector2(9, 9)
var _time := 0.0


func _ready() -> void:
	var white := Image.create_empty(4, 4, false, Image.FORMAT_RGBA8)
	white.fill(Color.WHITE)
	_ribbon.texture = ImageTexture.create_from_image(white)
	_ribbon.texture_mode = Line2D.LINE_TEXTURE_STRETCH
	_ribbon.joint_mode = Line2D.LINE_JOINT_SHARP
	_ribbon.width = 84
	_ribbon.material = ShaderMaterial.new()
	_ribbon.material.shader = preload("res://view/air.gdshader")
	add_child(_ribbon)
	_dots.material = Bake.premult()
	_dots.draw.connect(_draw_ghost)
	add_child(_dots)


func update(delta: float) -> void:
	_time += delta
	if battle.wind != _built:
		_built = battle.wind
		var points := battle.route.points.duplicate()
		points.insert(0, points[0] + Vector2(-BEFORE, 40))
		_ribbon.points = points
		var long := battle.route.length + BEFORE
		var clock := PackedFloat32Array()
		for i in STEPS + 1:
			var d := long * i / STEPS - BEFORE
			clock.append(battle.route.trip(d) if d > 0.0 else d / battle.route.flow[0])
		_ribbon.material.set_shader_parameter("length", long)
		_ribbon.material.set_shader_parameter("clock", clock)
	# while the wind turns, the ghost still shows where it is turning to
	var show_wave := battle.wave if battle.phase == Battle.Phase.BREAK else battle.wave + 1
	if show_wave != _ghost_wave:
		_ghost_wave = show_wave
		_ghost_shown = 0.0
		_ghost.build(battle.wind_of(show_wave))
	_ghost_shown = move_toward(_ghost_shown, 1.0, delta * 0.8)
	_dots.queue_redraw()


func _draw_ghost() -> void:
	if battle.wind_of(_ghost_wave).distance_to(battle.wind) < 0.02:
		return
	var tint := Bake.fade(Look.NEXT, 0.72 * _ghost_shown)
	# the dots drift like balloons will: close together where it will be slow
	var air := fmod(_time * 16.0, 24.0)
	var whole := _ghost.trip(_ghost.length)
	while air < whole * _ghost_shown:
		atlas.put(_dots, "dot", _ghost.at(_ghost.after(air)), tint, Vector2.ONE * 0.36)
		air += 24.0
