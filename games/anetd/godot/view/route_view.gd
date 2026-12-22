extends Node2D
## Draws the route, and the dotted ghost of where the next wind will push it.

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
	_ribbon.width = 58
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
		# wide windows see further left than the field
		points.insert(0, points[0] + Vector2(-900, 40))
		_ribbon.points = points
		_ribbon.material.set_shader_parameter("length", battle.route.length + 900.0)
	# while the wind turns, the ghost still shows where it is turning to
	var show_wave := battle.wave if battle.phase == Battle.Phase.BREAK else battle.wave + 1
	if show_wave != _ghost_wave:
		_ghost_wave = show_wave
		_ghost_shown = 0.0
		_ghost.build(Wind.vector(show_wave))
	_ghost_shown = move_toward(_ghost_shown, 1.0, delta * 0.8)
	_dots.queue_redraw()


func _draw_ghost() -> void:
	if Wind.vector(_ghost_wave).distance_to(battle.wind) < 0.02:
		return
	var tint := Bake.fade(Color("bfe6ff"), 0.72 * _ghost_shown)
	var d := fmod(_time * 14.0, 22.0)
	while d < _ghost.length * _ghost_shown:
		atlas.put(_dots, "dot", _ghost.at(d), tint, Vector2.ONE * 0.36)
		d += 22.0
