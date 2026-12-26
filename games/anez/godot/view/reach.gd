class_name Reach
extends Node3D
## What a shove would do, seen before it is done: how far the water of a hydrant gets, where a lamp falls, and all the water that
## would be live with it. Shown to whoever stands beside one or points at it.

const NEAR := 2.6  # metres from me: then I need not point at it
const MOUSE := 1.2  # metres from the mouse to its foot

var word := ""  # for Deeds
var live := false
var on := Vector2.ZERO  # the thing itself

var _sheet: MeshInstance3D
var _paint := Shapes.paint("reach")
var _picture: ImageTexture
var _strong := 0.0
var _shown: Array = []
var _look := 0.0


func _init() -> void:
	_picture = ImageTexture.create_from_image(Image.create_empty(Block.W, Block.H, false, Image.FORMAT_R8))
	_paint.set_shader_parameter("cells", _picture)
	_paint.render_priority = 1  # over the chevrons
	_sheet = MeshInstance3D.new()
	_sheet.mesh = Shapes.ground_quad(_paint)
	_sheet.scale = Vector3(Block.W, 1, Block.H)
	_sheet.position = Vector3(Block.W * 0.5, 0.09, Block.H * 0.5)
	add_child(_sheet)


## ["hydrant" or "lamp", its place], or nothing: the one under the mouse, else the one beside me.
static func thing(world: World, me: Fighter, mouse: Vector2) -> Array:
	if not me or not me.standing() or me.carrying or me.crowding > 1 or world.phase > World.NIGHT:
		return []
	var g := world.ground
	var out := []
	var best := INF
	for what: String in ["hydrant", "lamp"]:
		var all: Array[Vector2] = Block.HYDRANTS if what == "hydrant" else Block.LAMPS
		for id in all.size():
			if g.lamps.has(id) if what == "lamp" else (id in g.open and not id in g.cracked):
				continue
			var far := mouse.distance_to(all[id])
			if far > MOUSE:
				far = me.pos.distance_to(all[id]) + 10.0
				if far > NEAR + 10.0:
					continue
				if what == "lamp" and not Reach.of(world, me, [what, id]).live:
					continue  # there are many lamps: only where it is worth it
			if far < best:
				best = far
				out = [what, id]
	return out


## What comes of it: the cells, whether they would be live tonight, and the word for it.
static func of(world: World, me: Fighter, it: Array) -> Dictionary:
	var g := world.ground
	var cells := PackedInt32Array()
	if it[0] == "hydrant":
		for f in Ground.flood(Block.HYDRANTS[it[1]]):
			cells.append(int(f.y))
		if g.wires(cells):
			return {"cells": cells, "live": true, "word": "IT GOES LIVE"}
		var storm := world.kind == Kinds.STORM
		return {"cells": cells, "live": storm, "word": "LIVE AT EACH LIGHTNING" if storm else "IT FLOODS"}
	var way := me.pos.direction_to(Block.LAMPS[it[1]])
	cells = Ground.lamp_cells(it[1] as int, way)
	var pool := g.pool_of(cells)
	return {"cells": pool if pool else cells, "live": not pool.is_empty(), "word": "LIVE WATER KILLS THEM AND DRINKS LIGHT" if pool else "IT FALLS"}


func draw(dt: float, world: World, me: Fighter, mouse: Vector2, awake: bool) -> void:
	_look -= dt
	if _look <= 0.0 or not awake:
		_look = 0.1
		var it := thing(world, me, mouse) if awake else []
		word = ""
		if it:
			var what := of(world, me, it)
			word = what.word
			live = what.live
			on = Block.HYDRANTS[it[1]] if it[0] == "hydrant" else Block.LAMPS[it[1]]
			if _shown != [it, what.cells]:
				_shown = [it, what.cells]
				var bytes := PackedByteArray()
				bytes.resize(Block.W * Block.H)
				for cell: int in what.cells:
					bytes[cell] = 255
				_picture.update(Image.create_from_data(Block.W, Block.H, false, Image.FORMAT_R8, bytes))
			_paint.set_shader_parameter("live", float(live))
	_strong = move_toward(_strong, float(word != ""), dt * 6.0)
	_sheet.visible = _strong > 0.0
	_paint.set_shader_parameter("strong", _strong)
