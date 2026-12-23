class_name Dark
extends Place
## The third depth: no floor and no moon. Snow sinks away towards the middle, and now and then something
## huge passes far below.

var abyss := sheet(Textures.shaded(preload("res://scene/dark/abyss.gdshader")))
var far_snow := Specks.new(preload("res://scene/dark/snow.gdshader"), 190, 6.5, Color(0.62, 0.76, 1.0, 0.95))
var giant := sheet(null)
var giant_look := ShaderMaterial.new()
## seconds until the next passage, and how far the present one is (0 to 1, below 0: nobody there)
var wait := 5.0
var passing := -1.0
var from := Vector2.ZERO
var to := Vector2.ZERO
var rng := RandomNumberGenerator.new()


func _init() -> void:
	tint = Color(0.50, 0.90, 1.0)
	glow = 1.9
	surface = ShaderMaterial.new()
	surface.shader = preload("res://scene/dark/water.gdshader")
	giant_look.shader = preload("res://scene/dark/giant.gdshader")
	giant.material = giant_look
	giant.visible = false
	for node: Node in [abyss, giant, far_snow]:
		below.add_child(node)


func fit(room: Vector2) -> void:
	super(room)
	hole = room * Vector2(0.5, 0.45)
	area = Rect2(room.x * 0.06, 58.0, room.x * 0.88, room.y - 240.0)
	abyss.size = room
	abyss.material.set_shader_parameter("size", room)
	giant.size = Vector2(1.0, 0.56) * room.x * 0.62
	giant.pivot_offset = giant.size * 0.5
	far_snow.fit(room)


func advance(delta: float, _pool: Pool) -> void:
	if passing < 0.0:
		wait -= delta
		if wait <= 0.0:
			set_out()
		return
	passing += delta / 34.0
	var way := to - from
	# a wide bow, always looking where it goes
	var bow := way.orthogonal() * 0.16
	giant.position = from + way * passing + bow * sin(passing * PI) - giant.pivot_offset
	giant.rotation = (way + bow * PI * cos(passing * PI)).angle()
	giant_look.set_shader_parameter("seen", smoothstep(0.0, 0.2, passing) * smoothstep(1.0, 0.8, passing))
	if passing >= 1.0:
		passing = -1.0
		wait = rng.randf_range(35.0, 80.0)
		giant.visible = false


func set_out() -> void:
	passing = 0.0
	var turn := rng.randf_range(-0.45, 0.45) + (PI if rng.randf() < 0.5 else 0.0)
	var way := Vector2.from_angle(turn) * size.x * 0.72
	var middle := size * Vector2(0.5, 0.42) + Vector2(0.0, rng.randf_range(-60.0, 60.0))
	from = middle - way
	to = middle + way
	giant.visible = true
