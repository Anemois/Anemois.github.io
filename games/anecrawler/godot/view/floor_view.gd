class_name FloorView
extends Node2D
# The floor and walls, drawn by one shader from a small picture of the grid, and what casts the walls' shadows.

const SHADER := preload("res://view/floor.gdshader")
# walls block light a little behind their edge, so that the edge itself catches it
const INSET := 5.0

# each place's stone in the light, and its dark
const STONES := {
	Place.HALLS: [Vector3(0.80, 0.74, 0.66), Vector3(0.20, 0.27, 0.36)],
	Place.CISTERN: [Vector3(0.62, 0.78, 0.74), Vector3(0.13, 0.31, 0.34)],
	Place.BELLOWS: [Vector3(0.92, 0.62, 0.52), Vector3(0.33, 0.22, 0.26)],
	Place.TINDER: [Vector3(0.86, 0.80, 0.52), Vector3(0.27, 0.26, 0.24)],
}

var dungeon: Dungeon
var _image: Image
var _texture: ImageTexture
# what lies on the floor: r water, g brush, b fire, a ash
var _cover: Image
var _cover_texture: ImageTexture
var _burnt := {}
var _seen: Array[float] = []
var _wave: Array[float] = []
var _halls: Array[float] = []
var _door_shades: Array[Node] = []


static func make_noise() -> ImageTexture:
	var noise := FastNoiseLite.new()
	noise.seed = 4
	noise.frequency = 0.03
	noise.fractal_octaves = 3
	return ImageTexture.create_from_image(noise.get_seamless_image(192, 192))


func build(next: Dungeon, noise: Texture2D, place := Place.HALLS) -> void:
	dungeon = next
	for child in get_children():
		child.queue_free()
	_door_shades.clear()
	_seen.assign(dungeon.rooms.map(func(_room: Room) -> float: return 0.0))
	_wave.assign(_seen)
	_halls.assign(dungeon.doors.map(func(_door: Dictionary) -> float: return 0.0))
	_image = Image.create(Dungeon.W, Dungeon.H, false, Image.FORMAT_RGBA8)
	for y in Dungeon.H:
		for x in Dungeon.W:
			_image.set_pixel(x, y, Color(_kind(x, y) / 8.0, 0, 0))
	_texture = ImageTexture.create_from_image(_image)
	_burnt.clear()
	_cover = Image.create(Dungeon.W, Dungeon.H, false, Image.FORMAT_RGBA8)
	for i in Dungeon.W * Dungeon.H:
		var soil := dungeon.soil[i]
		_cover.set_pixel(i % Dungeon.W, i / Dungeon.W, Color(float(soil == Dungeon.WATER), float(soil == Dungeon.BRUSH), 0.0, float(soil == Dungeon.ASH)))
	_cover_texture = ImageTexture.create_from_image(_cover)
	var paint := ShaderMaterial.new()
	paint.shader = SHADER
	paint.set_shader_parameter("grid", _texture)
	paint.set_shader_parameter("soft", _texture)
	paint.set_shader_parameter("noise", noise)
	paint.set_shader_parameter("size", Vector2(Dungeon.W, Dungeon.H))
	paint.set_shader_parameter("cover", _cover_texture)
	paint.set_shader_parameter("rock", STONES[place][0])
	paint.set_shader_parameter("gloom", STONES[place][1])
	material = paint
	_shade_walls()
	_shade_rest()
	for i in dungeon.doors.size():
		if dungeon.doors[i].open:
			open_door(i)
	queue_redraw()


func _draw() -> void:
	draw_rect(Rect2(0, 0, Dungeon.W * Dungeon.TILE, Dungeon.H * Dungeon.TILE), Color.WHITE)


func _kind(x: int, y: int) -> int:
	var kind := dungeon.grid[y * Dungeon.W + x]
	if kind == Dungeon.ROCK and y + 1 < Dungeon.H and dungeon.grid[(y + 1) * Dungeon.W + x] != Dungeon.ROCK:
		return 3
	return kind


# Fades rooms in as they are seen and spreads the light of a new brazier.
func advance(world: World, dt: float) -> void:
	var changed := false
	for room in dungeon.rooms:
		var i := room.id
		if (room.seen and _seen[i] < 1.0) or (room.lit and _wave[i] < 18.0):
			_seen[i] = minf(1.0, _seen[i] + dt * 2.0) if room.seen or room.lit else 0.0
			if room.lit:
				_wave[i] += dt * 15.0
			_paint(room.rect, _seen[i], _wave[i], room.brazier / Dungeon.TILE)
			changed = true
	for i in dungeon.doors.size():
		if dungeon.doors[i].open and _halls[i] < 1.0:
			_halls[i] = minf(1.0, _halls[i] + dt * 2.0)
			_paint(dungeon.doors[i].hall, _halls[i] * 0.8, 0.0, Vector2.ZERO)
			changed = true
	if changed:
		_texture.update(_image)
	_burn(world)


# Only tiles that burn or have just burned down change.
func _burn(world: World) -> void:
	if world.hot.is_empty() and _burnt.is_empty():
		return
	for tile: int in world.hot:
		_burnt[tile] = true
		var age: float = world.hot[tile]
		var heat := minf(1.0, age / Blaze.GRACE) * minf(1.0, (Blaze.BURNS - age) * 2.0)
		_cover.set_pixel(tile % Dungeon.W, tile / Dungeon.W, Color(0.0, 1.0 - age / Blaze.BURNS, heat, age / Blaze.BURNS))
	for tile: int in _burnt.keys():
		if not world.hot.has(tile):
			_cover.set_pixel(tile % Dungeon.W, tile / Dungeon.W, Color(0, 0, 0, 1))
			_burnt.erase(tile)
	_cover_texture.update(_cover)


func _paint(rect: Rect2i, seen: float, wave: float, from: Vector2) -> void:
	for y in range(maxi(0, rect.position.y - 2), mini(Dungeon.H, rect.end.y + 1)):
		for x in range(maxi(0, rect.position.x - 1), mini(Dungeon.W, rect.end.x + 1)):
			var now := _image.get_pixel(x, y)
			now.g = maxf(now.g, seen)
			now.b = maxf(now.b, clampf((wave - from.distance_to(Vector2(x + 0.5, y + 0.5))) / 2.5, 0.0, 1.0) if wave > 0.0 else 0.0)
			_image.set_pixel(x, y, now)


func open_door(i: int) -> void:
	if _door_shades[i] == null:
		return
	var rect: Rect2i = dungeon.doors[i].rect
	for y in range(rect.position.y, rect.end.y):
		for x in range(rect.position.x, rect.end.x):
			var now := _image.get_pixel(x, y)
			now.r = 4.0 / 8.0
			_image.set_pixel(x, y, now)
	_texture.update(_image)
	_door_shades[i].queue_free()
	_door_shades[i] = null


func close_door(i: int) -> void:
	if _door_shades[i] != null:
		return
	var rect: Rect2i = dungeon.doors[i].rect
	for y in range(rect.position.y, rect.end.y):
		for x in range(rect.position.x, rect.end.x):
			var now := _image.get_pixel(x, y)
			now.r = _kind(x, y) / 8.0
			_image.set_pixel(x, y, now)
	_texture.update(_image)
	_door_shades[i] = _shade_door(dungeon.doors[i])


func _dark(x: int, y: int) -> bool:
	return x < 0 or y < 0 or x >= Dungeon.W or y >= Dungeon.H or dungeon.opaque[y * Dungeon.W + x] == 1


# A wall tile next to something light can reach.
func _border(x: int, y: int) -> bool:
	if not _dark(x, y) or dungeon.grid[y * Dungeon.W + x] == Dungeon.DOOR:
		return false
	for dy in [-1, 0, 1]:
		for dx in [-1, 0, 1]:
			if not _dark(x + dx, y + dy):
				return true
	return false


func _shade_walls() -> void:
	# rows of wall tiles, joined with the row above when they line up
	var growing := {}
	for y in Dungeon.H + 1:
		var next := {}
		var x := 0
		while x < Dungeon.W and y < Dungeon.H:
			if not _border(x, y):
				x += 1
				continue
			var from := x
			var up := _dark(x, y - 1)
			var under := _dark(x, y + 1)
			while x < Dungeon.W and _border(x, y) and _dark(x, y - 1) == up and _dark(x, y + 1) == under:
				x += 1
			var left := 0.0 if _dark(from - 1, y) else INSET
			var right := 0.0 if _dark(x, y) else INSET
			var key := Vector4(from * Dungeon.TILE + left, x * Dungeon.TILE - right, left, right)
			var top := y * Dungeon.TILE + (0.0 if up else INSET)
			if up and growing.has(key) and growing[key][2]:
				top = growing[key][0]
				growing.erase(key)
			next[key] = [top, (y + 1) * Dungeon.TILE - (0.0 if under else INSET), under]
		for key: Vector4 in growing:
			_shade(Rect2(key.x, growing[key][0], key.y - key.x, growing[key][1] - growing[key][0]))
		growing = next


func _shade_rest() -> void:
	for door in dungeon.doors:
		_door_shades.append(_shade_door(door))
	for pillar in dungeon.pillars:
		var points := PackedVector2Array()
		for i in 10:
			points.append(pillar + Vector2.from_angle(TAU * i / 10.0) * 12.0)
		_shade_shape(points)


func _shade_door(door: Dictionary) -> LightOccluder2D:
	var rect: Rect2i = door.rect
	var area := Rect2(Vector2(rect.position) * Dungeon.TILE, Vector2(rect.size) * Dungeon.TILE)
	var dir: Vector2i = door.dir
	# a thin sheet at the far side, so that the bars show their lit face
	if dir.x != 0:
		area = Rect2(area.position.x + (38.0 if dir.x > 0 else 0.0), area.position.y - 48.0, 10.0, area.size.y + 48.0)
	else:
		area = Rect2(area.position.x, area.position.y + (38.0 if dir.y > 0 else 0.0), area.size.x, 10.0)
	return _shade(area)


func _shade(rect: Rect2) -> LightOccluder2D:
	return _shade_shape(PackedVector2Array([rect.position, Vector2(rect.end.x, rect.position.y), rect.end, Vector2(rect.position.x, rect.end.y)]))


func _shade_shape(points: PackedVector2Array) -> LightOccluder2D:
	var shape := OccluderPolygon2D.new()
	shape.polygon = points
	var node := LightOccluder2D.new()
	node.occluder = shape
	add_child(node)
	return node
