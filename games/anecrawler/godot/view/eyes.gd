class_name Eyes
extends Node2D
# The dark looks back: the eyes of every foe that is awake where no light falls on it, over the darkness, and a glint at
# the edge of the screen for those beyond it. Each kind can be told by its eyes alone.

# how far away one still glints at the edge
const FAR := 900.0

const TINTS := {"husk": Color(1.0, 0.42, 0.16), "shade": Color(0.66, 0.88, 1.0), "warden": Color(0.55, 0.78, 0.95), "snuffer": Color(0.8, 0.86, 0.82), "daw": Birds.EYE}

var stage: Stage


func _init(owner_stage: Stage) -> void:
	stage = owner_stage
	material = Art.flat


# Can this player see its eyes, in the picture or as a glint at the edge? A wall hides those of other rooms.
static func open(world: World, foe: Foe, hero: Hero) -> bool:
	if not foe.awake or foe.hp <= 0 or not TINTS.has(foe.kind):
		return false
	var here := world.dungeon.room_at(hero.pos)
	return here != null and here.id == foe.room or foe.pos.distance_to(hero.pos) < FAR and world.dungeon.clear_line(hero.pos, foe.pos)


# 0 shut, 1 open: they open one after the other, and blink.
static func lids(foe: Foe, time: float) -> float:
	var wide := 1.0
	if foe.state == "peer":
		wide = clampf((foe.t + foe.peers) * 5.0, 0.0, 1.0)
	return wide * (0.1 if fmod(time + foe.id * 1.37, 3.7) < 0.1 and foe.state != "windup" else 1.0)


func _draw() -> void:
	var world := stage.world
	if world == null:
		return
	Signs.draw(self)
	for foe in world.foes:
		if not stage.cam_near(foe.pos) or not open(world, foe, stage.me()):
			continue
		var p := stage.place(foe.id, foe.pos)
		var dark := 1.0 - stage.actors.look(foe.id).level
		if foe.state == "peer":
			_wake(p, foe)
			dark = 1.0
		if (dark > 0.6 or foe.state == "peer") and foe.state not in ["stone", "spent"]:
			pair(self, p + Vector2(0, height(foe)), foe, lids(foe, stage.time), dark, 1.0)


static func height(foe: Foe) -> float:
	return {"husk": -43.0, "shade": -40.0, "warden": -65.0, "snuffer": -33.0, "daw": -38.0}.get(foe.kind, -40.0)


# A thin ring that closes round its feet while it only looks: when it is shut, it comes.
func _wake(p: Vector2, foe: Foe) -> void:
	var left := clampf(-foe.t / maxf(0.1, foe.peers), 0.0, 1.0)
	var tint: Color = TINTS[foe.kind]
	draw_set_transform(p, 0.0, Vector2(1.0, 0.5))
	draw_arc(Vector2.ZERO, foe.radius + 2.0 + 12.0 * left, 0.0, TAU, 30, Color(tint, 0.08 + 0.42 * (1.0 - left)), 2.0)
	draw_set_transform(Vector2.ZERO)


# husk: two slanted coals.  shade: two tall slits.  warden: one long crack.  moth: many small dots.  daw: one round eye.
static func pair(on: CanvasItem, p: Vector2, foe: Foe, lid: float, a: float, size: float) -> void:
	var tint: Color = TINTS[foe.kind]
	var angry := foe.state in ["windup", "strike", "lift", "dive", "cry"]
	if angry:
		tint = tint.lerp(Color.WHITE, 0.6)
	if lid < 0.05:
		return
	size *= 1.25 if angry or foe.state == "peer" else 1.0
	Art.disc(on, p, 34.0 * size, Color(tint, 0.5 * a * lid))
	tint.a = a
	match foe.kind:
		"husk":
			for flip: float in [-1.0, 1.0]:
				on.draw_colored_polygon(PackedVector2Array([p + Vector2(flip * 2.0, 2.2 * lid) * size, p + Vector2(flip * 9.5, -4.6 * lid) * size, p + Vector2(flip * 8.5, 2.6 * lid) * size]), tint)
		"shade":
			for flip: float in [-1.0, 1.0]:
				var at := p + Vector2(flip * 5.0, 0) * size
				on.draw_colored_polygon(PackedVector2Array([at + Vector2(0, -8.0 * lid) * size, at + Vector2(2.2, 0) * size, at + Vector2(0, 8.0 * lid) * size, at + Vector2(-2.2, 0) * size]), tint)
		"warden":
			on.draw_rect(Rect2(p - Vector2(12.0, 2.2 * lid) * size, Vector2(24.0, 4.4 * lid) * size), tint)
			on.draw_line(p + Vector2(3, 0) * size, p + Vector2(-2, 13.0 * lid) * size, tint, 2.0 * size)
		"snuffer":
			for i in 4:
				on.draw_circle(p + Vector2((i - 1.5) * 4.6, -absf(i - 1.5) * 1.6) * size, 1.7 * size * lid, tint)
		"daw":
			on.draw_circle(p, 6.0 * size, tint)
			on.draw_circle(p, 6.0 * size * (1.0 - 0.75 * lid) + 1.6 * size, Color(Art.INK, a))


# Those beyond the edge of the screen: their eyes there, and a tooth that points to them.
static func edge(on: Hud) -> void:
	var stage := on.stage
	var world := stage.world
	var frame := Rect2(Vector2.ZERO, on.size)
	var view := stage.get_viewport_transform()
	var used: Array[Vector2] = []
	for foe in world.foes:
		if not open(world, foe, stage.me()) or foe.state == "stone":
			continue
		var at := view * (stage.place(foe.id, foe.pos) + Vector2(0, height(foe) * 0.5))
		if frame.grow(-6.0).has_point(at):
			continue
		var p := at.clamp(Vector2(34, 118), on.size - Vector2(34, 118))
		if p.y < 230.0 and (p.x < 290.0 or p.x > on.size.x - 230.0):
			p.y = 230.0
		# a crowd in one corner is one glint with a few teeth
		if used.any(func(other: Vector2) -> bool: return other.distance_to(p) < 26.0):
			continue
		used.append(p)
		var way := p.direction_to(at)
		var side := way.orthogonal()
		var tint: Color = TINTS[foe.kind]
		Art.disc(on, p, 40.0, Color(Art.INK, 0.9))
		on.draw_colored_polygon(PackedVector2Array([p + way * 27.0, p + way * 16.0 + side * 7.0, p + way * 16.0 - side * 7.0]), tint)
		pair(on, p, foe, lids(foe, stage.time), 1.0, 1.15)
