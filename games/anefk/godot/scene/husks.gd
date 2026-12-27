class_name Husks
extends Node2D
## The old skins after a molt: torn along their seams, the halves drift apart, turn, rise a little and fade.

const LIFE := 4.2
const MOST := 24


class Husk:
	var kind := 0
	var at := Vector2.ZERO
	var turn := 0.0
	var drift := Vector2.ZERO
	var spin := 0.0
	var wide := 20.0
	var molts := 0
	var beat := 0.0
	var age := 0.0
	var chain := PackedVector2Array()


var all: Array[Husk] = []
## one for each species, made with its first husk
var layers: Array[Node2D] = [null, null, null, null, null, null]
var rng := RandomNumberGenerator.new()


func clear() -> void:
	all.clear()
	redraw()


func add(from: Creatures.Creature, wide: float, molts: int) -> void:
	if all.size() >= MOST:
		all.pop_front()
	var one := Husk.new()
	one.kind = from.kind
	one.at = from.at
	one.turn = from.heading if from.kind != 3 else from.wander
	one.drift = Vector2(rng.randf_range(-9.0, 9.0), -13.0) - Vector2.from_angle(from.heading) * 15.0
	one.spin = rng.randf_range(-0.16, 0.16)
	one.wide = wide
	one.molts = molts
	one.beat = from.beat
	one.chain = from.chain.duplicate()
	all.append(one)
	if layers[one.kind] == null:
		var layer := Node2D.new()
		layer.material = Looks.husk(one.kind)
		layer.draw.connect(paint.bind(layer, one.kind))
		layers[one.kind] = layer
		add_child(layer)


func advance(delta: float) -> void:
	if all.is_empty():
		return
	for i in range(all.size() - 1, -1, -1):
		all[i].age += delta / LIFE
		if all[i].age >= 1.0:
			all.remove_at(i)
	redraw()


func redraw() -> void:
	for layer in layers:
		if layer:
			layer.queue_redraw()


func paint(layer: Node2D, kind: int) -> void:
	for one in all:
		if one.kind != kind:
			continue
		var info := Looks.info(one.beat, one.molts, one.age, minf(1.0, (1.0 - one.age) * 2.0))
		var way := 1.0 - pow(1.0 - one.age, 2.0)
		var at := one.at + one.drift * one.age * LIFE
		for side: float in [-1.0, 1.0]:
			var turn := one.turn + one.spin * one.age * LIFE + side * 0.55 * way
			var apart := Vector2.from_angle(one.turn).orthogonal() * -side * one.wide * 0.62 * way
			if kind == 4:
				# the eel's skin comes off in two long ribbons
				layer.draw_set_transform(at - one.at - Vector2.from_angle(one.turn).orthogonal() * side * 30.0 * way)
				Eel.paint(layer.get_canvas_item(), one.chain, one.wide * (1.0 + 0.3 * way), info, int(side))
				continue
			layer.draw_set_transform(at + apart, turn)
			var wide := one.wide * (1.12 + 0.30 * way)
			var half := Rect2(-wide, 0.0 if side < 0.0 else -wide, wide * 2.0, wide)
			layer.draw_texture_rect_region(Textures.glow, half, Rect2(0.0, 64.0 if side < 0.0 else 0.0, 128.0, 64.0), info)
	layer.draw_set_transform(Vector2.ZERO)
