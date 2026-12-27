class_name Radio
extends Control
## The one voice on the screen: a strong line under the petrol bar, an arrow beside my body and a ring around the place
## it is about. It draws Voice.said and nothing else.

const TALL := 44.0
const LETTERS := 31

var world: World
var camera: Camera3D
var hud: Hud
var me := 0
var voice: Voice

var _age := 0.0


func _init() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func _process(dt: float) -> void:
	_age += dt
	queue_redraw()


## Its room under the bar, and under the friends' line when there is one.
func panels() -> Array[Rect2]:
	if not world or not voice or voice.said.is_empty():
		return []
	return [box_for(voice.said.text as String)]


func box_for(text: String) -> Rect2:
	var wide := minf(hud.width(text, LETTERS) + 40.0, 636.0)
	return Rect2(size.x * 0.5 - wide * 0.5, 152.0 if Jobs.heading(world, me, hud.one_thing != Vector2.ZERO) else 106.0, wide, TALL)


func _draw() -> void:
	if not world or not voice or voice.said.is_empty() or hud.screen != "":
		return
	var said := voice.said
	var at: Vector2 = said.at
	if said.what != "shoot":  # that one is about no place
		_place(at, said.urgent as bool)
	var box := box_for(said.text as String)
	var beat := 0.5 + 0.5 * sin(_age * 10.0)
	# it jumps in, so that one sees it change
	var jump := maxf(0.0, 1.0 - voice.age * 5.0) * 8.0
	if said.urgent:
		draw_rect(box.grow(4.0 + jump), Hud.RED.lerp(Hud.AMBER, beat))
		draw_rect(box, Hud.DARK)
	else:
		draw_rect(box.grow(jump), Hud.AMBER)
	var letters := int(minf(LETTERS, LETTERS * (box.size.x - 24.0) / hud.width(said.text as String, LETTERS)))
	hud.write(said.text as String, Vector2(size.x * 0.5, box.position.y + 33), letters, Hud.AMBER.lerp(Color.WHITE, beat * 0.5) if said.urgent else Hud.DARK, 0.5, false, self)
	var i := world.player(me)
	if i and i.using > 0.0 and said.key == "E":
		draw_rect(Rect2(box.position + Vector2(0, TALL - 6), Vector2(box.size.x * clampf(i.using / (world.restart_time() if said.what == "fix" else World.WIRE), 0.0, 1.0), 6)), Hud.PAPER)


## Where it is, and which way that lies from where I stand.
func _place(at: Vector2, urgent: bool) -> void:
	var i := world.player(me)
	if not i or not camera or at.distance_to(i.pos) < 1.0:
		return
	var color := Hud.AMBER.lerp(Color.WHITE, (0.5 + 0.5 * sin(_age * 10.0)) * 0.6) if urgent else Hud.AMBER
	var ring := PackedVector2Array()
	var wide := 1.1 + 0.25 * sin(_age * 6.0) + maxf(0.0, 1.0 - voice.age * 1.5) * 5.0
	for k in 33:
		var spot := at + Vector2.from_angle(k * TAU / 32.0) * wide
		ring.append(camera.unproject_position(Vector3(spot.x, 0.1, spot.y)))
	# out there or under a panel the pointer at the edge does it (petrol.gd)
	var middle := camera.unproject_position(Vector3(at.x, 0.1, at.y))
	if Rect2(30, 170, size.x - 60, size.y - 290).has_point(middle):
		draw_polyline(ring, Color(color, 0.9), 5.0 if urgent else 3.5, true)
	var far := at.distance_to(i.pos)
	if far < 6.0:
		return  # the ring is in plain sight, and an arrow would lie on what it points at
	var way := i.pos.direction_to(at)
	var from := camera.unproject_position(Vector3(i.pos.x + way.x * 1.7, 0.3, i.pos.y + way.y * 1.7))
	var to := camera.unproject_position(Vector3(i.pos.x + way.x * 2.7, 0.3, i.pos.y + way.y * 2.7))
	var line := (to - from).normalized()
	var push := line * (6.0 * sin(_age * 9.0))
	var side := line.orthogonal() * (17.0 if urgent else 13.0)
	for k in 2 if urgent else 1:
		var tip := to + push + line * (20.0 * k)
		draw_polyline(PackedVector2Array([tip - line * 16.0 + side, tip, tip - line * 16.0 - side]), Color(Hud.DARK, 0.7), 13.0)
		draw_polyline(PackedVector2Array([tip - line * 16.0 + side, tip, tip - line * 16.0 - side]), color, 8.0)
