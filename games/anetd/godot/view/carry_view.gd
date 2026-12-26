extends Node2D
## Draws what flies through what: the lanterns' light, breath in the air, live and riding darts, smoke and thunderheads,
## the moment one of them is seen for the first time, and the dotted line that shows it before it happens.

const RIBBON := 270.0
const NAME_TIME := 2.6
const SMOKE := Color("4a3a63")
const DARK := Color("241a3c")

var battle: Battle
var atlas: Atlas
var _time := 0.0
## In real seconds: the name must not hang there for as long as the game stands still.
var _name := ""
var _name_at := Vector2.ZERO
var _name_left := 0.0
var _subject := {}
var _ahead: Array[Dictionary] = []
var _light := Node2D.new()
var _clouds := Node2D.new()
var _top := Node2D.new()


func _ready() -> void:
	material = Bake.premult()
	var add := CanvasItemMaterial.new()
	add.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	_light.material = add
	_light.draw.connect(_draw_light)
	add_child(_light)
	_clouds.material = Bake.premult()
	_clouds.draw.connect(_draw_clouds)
	add_child(_clouds)
	# over the sparks of the moment it names
	_top.z_index = 1
	_top.draw.connect(_draw_top)
	add_child(_top)


## subject: the tower that is held, placed or looked at, see Deeds.
func update(delta: float, real: float, subject: Dictionary) -> void:
	_time += delta
	_name_left = maxf(0.0, _name_left - real)
	_subject = subject
	_ahead.clear()
	if not subject.is_empty():
		_ahead = Carry.ahead(battle, subject.which, subject.kind, subject.stats, subject.spot, subject.mover)
	queue_redraw()
	_light.queue_redraw()
	_clouds.queue_redraw()
	_top.queue_redraw()


func celebrate(which: String, at: Vector2) -> void:
	_name = Carry.FINDS[which].name
	_name_at = at
	_name_left = NAME_TIME


# ---------------------------------------------------------------- under everything: light and breath

func _draw() -> void:
	for light in battle.lights():
		var wide: float = light.far
		if wide < 100.0:
			atlas.put(self, "glow", light.pos, Bake.glow(Look.STORM, 0.30 + 0.05 * sin(_time * 2.6 + light.pos.x)), Vector2.ONE * wide / 40.0)
	for breath in battle.breaths:
		_breath(breath)
	for dart in battle.darts:
		if not dart.charge.is_empty():
			var back := -dart.velocity.normalized()
			atlas.put(self, "glow", dart.pos + back * 16.0, Bake.glow(Color("6f97ff"), 0.8), Vector2(1.0, 0.22), dart.angle)
			atlas.put(self, "glow", dart.pos, Bake.glow(Color("cfe0ff"), 0.7), Vector2.ONE * 0.26)
	draw_set_transform(Vector2.ZERO)


## Streaks of air that hang where the Bellows blew, curl and fade.
func _breath(breath: Dictionary) -> void:
	var part: float = breath.left / breath.life
	var color := Look.ICE if breath.cold else Look.STORM if not breath.charge.is_empty() else Look.CREAM
	var around: bool = breath.cone >= PI
	var count := 12 if around else 7
	for i in count:
		var turn: float = TAU * i / count + _time * 1.5 if around else breath.aim + breath.cone * 0.8 * (2.0 * i / (count - 1.0) - 1.0)
		var out: float = breath.far * (0.45 + 0.42 * fposmod(i * 0.618 + (1.0 - part) * 0.35, 1.0))
		var at: Vector2 = breath.pos + Vector2.from_angle(turn) * out
		atlas.put(self, "air", at, Bake.fade(color, 0.62 * sin(PI * minf(1.0, part * 1.15)) * minf(1.0, part * 3.0)), Vector2(0.95, 0.8), turn + (PI / 2.0 if around else sin(_time * 3.0 + i) * 0.3))


# ---------------------------------------------------------------- light: ribbons and crackling

func _draw_light() -> void:
	if battle == null:
		return
	var beat := floorf(_time * 24.0)
	for dart in battle.darts:
		var live := not dart.charge.is_empty()
		if dart.rode and dart.riding > 0.0:
			_ribbon(dart, live)
		if live:
			var back := -dart.velocity.normalized()
			var side := back.orthogonal()
			var line := PackedVector2Array([dart.pos])
			for i in range(1, 6):
				line.append(dart.pos + back * i * 10.0 + side * (fposmod(sin(i * 91.7 + beat * 37.3 + dart.pos.x) * 4373.5, 1.0) - 0.5) * 17.0)
			_light.draw_polyline(line, Color(0.62, 0.76, 1.0, 0.9), 2.0, true)


## The way it came along the river, bright and thin at the end.
func _ribbon(dart: Dart, live: bool) -> void:
	var long := minf(RIBBON, dart.from_d - dart.d)
	if long < 12.0:
		return
	var count := clampi(int(long / 14.0), 2, 14)
	var color := Color("8fb2ff") if live else Color("8fe3f7") if dart.gifts & Bonds.CHILL else Color("ffc25c")
	var points := PackedVector2Array()
	var wide := PackedColorArray()
	var thin := PackedColorArray()
	for i in count + 1:
		var part := i / float(count)
		# it still swings in from where it was caught
		points.append(battle.route.at(dart.d + long * part) + dart.off * (1.0 + 1.6 * part))
		wide.append(Color(color, 0.26 * (1.0 - part)))
		thin.append(Color(color.lightened(0.25), 0.85 * (1.0 - part)))
	_light.draw_polyline_colors(points, wide, 15.0)
	_light.draw_polyline_colors(points, thin, 3.4, true)


# ---------------------------------------------------------------- smoke

func _draw_clouds() -> void:
	if battle == null:
		return
	for i in battle.clouds.size():
		_cloud(battle.clouds[i], i)
	_clouds.draw_set_transform(Vector2.ZERO)


## It hangs a little above the river, so that one sees whom it strikes.
func _cloud(cloud: Dictionary, salt: int) -> void:
	var awake: bool = not cloud.charge.is_empty()
	var seen := minf(1.0, minf(cloud.age * 4.0, cloud.left * 1.2)) * (0.74 if awake else 0.42)
	var size: float = cloud.size / 52.0 * (1.0 if awake else 0.74 + 0.04 * minf(cloud.age, 5.0))
	var at: Vector2 = cloud.pos + Vector2(0, -Carry.HIGH * (1.0 if awake else 0.3) + sin(_time * 1.7 + salt) * 2.0)
	if awake:
		# its shadow on the river
		atlas.put(_clouds, "glow", cloud.pos + Vector2(0, 16), Bake.fade(DARK, 0.45 * seen), Vector2(1.5, 0.7) * size)
	# lit from within with each strike, and a flicker in between
	var flash := pow(clampf(cloud.rest / Carry.STORM_BEAT, 0.0, 1.0), 1.6) if cloud.struck > 0 else 0.6
	flash = maxf(flash, 0.35 * maxf(0.0, sin(_time * 31.0 + salt) * sin(_time * 13.0)))
	for part in 3:
		# its dark edge, its body, and the light of the sky on its top
		for i in PUFFS.size():
			var puff := PUFFS[i]
			var spot := at + (Vector2(puff.x, puff.y) + Vector2(sin(_time * 0.9 + i * 1.9), cos(_time * 0.7 + i * 2.3)) * 1.8) * size
			match part:
				0:
					atlas.put(_clouds, "puff", spot, Bake.fade(Look.INK if awake else SMOKE, seen * (1.0 if awake else 0.8)), Vector2.ONE * (puff.z + 0.07) * size)
				1:
					atlas.put(_clouds, "puff", spot, Bake.fade(Color("473c74").lerp(Color("9db8ff"), 0.55 * flash) if awake else SMOKE.lightened(0.14), seen), Vector2.ONE * puff.z * size)
				2:
					atlas.put(_clouds, "puff", spot + Vector2(-3, -7) * size, Bake.fade(Color("8579b8") if awake else SMOKE.lightened(0.32), seen * 0.5), Vector2.ONE * puff.z * 0.62 * size)
	if awake:
		var heart := at + Vector2(sin(cloud.struck * 2.4) * 18.0, 6) * size
		atlas.put(_clouds, "glow", heart, Bake.glow(Color("8fb0ff"), 1.1 * flash * seen), Vector2(1.0, 0.62) * size)
		atlas.put(_clouds, "glow", heart, Bake.glow(Color.WHITE, 0.9 * flash * seen), Vector2(0.42, 0.28) * size)


## The puffs of a cloud, flat below and round on top: where, and how big.
const PUFFS: Array[Vector3] = [Vector3(-34, 7, 0.44), Vector3(35, 8, 0.42), Vector3(-17, 6, 0.56), Vector3(18, 6, 0.55), Vector3(-15, -9, 0.56), Vector3(11, -13, 0.62), Vector3(0, 2, 0.6)]


# ---------------------------------------------------------------- before it happens, and the first time

func _draw_top() -> void:
	if battle == null:
		return
	for each in _ahead:
		_way(each)
	if _name_left <= 0.0:
		return
	var since := NAME_TIME - _name_left
	var open := 1.0 - pow(1.0 - minf(1.0, since / 0.7), 3.0)
	var seen := minf(1.0, _name_left * 1.8)
	_top.draw_arc(_name_at, 26.0 + 74.0 * open, 0, TAU, 72, Color(Look.ACCENT, 0.95 * seen * (1.0 - 0.75 * open)), 5.0 - 3.0 * open, true)
	_top.draw_arc(_name_at, 16.0 + 44.0 * open, 0, TAU, 72, Color(Look.CREAM, 0.6 * seen * (1.0 - 0.8 * open)), 2.0, true)
	var font := ThemeDB.fallback_font
	var at := Vector2(clampf(_name_at.x - 200.0, 10.0, Tuning.FIELD.x - 410.0), (_name_at.y - 62.0 if _name_at.y > 220.0 else _name_at.y + 92.0) - 8.0 * open)
	_top.draw_string_outline(font, at, _name, HORIZONTAL_ALIGNMENT_CENTER, 400, 38, 12, Color(Look.INK, 0.9 * seen * open))
	_top.draw_string(font, at, _name, HORIZONTAL_ALIGNMENT_CENTER, 400, 38, Color(Look.ACCENT.lerp(Color.WHITE, 1.0 - open), seen * open))


## Dots that run the way the shot will take.
func _way(each: Dictionary) -> void:
	var line: PackedVector2Array = each.line
	if line.size() < 2:
		return
	var known: bool = each.find in battle.found
	var color: Color = Look.ACCENT if known else Look.NEXT
	var long := line[0].distance_to(line[1])
	var way := (line[1] - line[0]) / maxf(long, 1.0)
	var strength: float = _subject.get("strength", 1.0)
	for i in int(long / 11.0) + 1:
		var far := fposmod(i * 11.0 + _time * 30.0, maxf(long, 11.0))
		_top.draw_circle(line[0] + way * far, 2.1, Color(color, strength * (0.85 if known else 0.4 + 0.3 * sin(_time * 5.0 - far * 0.06))), true, -1.0, true)
	if not known:
		var at := line[0].lerp(line[1], 0.5) + way.orthogonal() * 16.0
		_top.draw_string_outline(ThemeDB.fallback_font, at + Vector2(-6, 8), "?", HORIZONTAL_ALIGNMENT_LEFT, -1, 24, 7, Color(Look.INK, 0.8 * strength))
		_top.draw_string(ThemeDB.fallback_font, at + Vector2(-6, 8), "?", HORIZONTAL_ALIGNMENT_LEFT, -1, 24, Color(color, strength * (0.75 + 0.25 * sin(_time * 5.0))))
