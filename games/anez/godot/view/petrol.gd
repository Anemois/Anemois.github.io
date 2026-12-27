class_name Petrol
extends Control
## Petrol and light on the screen: the one bar that shows how far the light will last, a mark over every can, and
## the way to the generator for whoever has one in their arms.

const WIDE := 620.0
const THIRSTY := 0.2  # seconds of light a second: from here on the water is worth a word
const HALF := 42.0  # of a pointer at the edge, with its arrow
const CAR := -1  # instead of what a can is worth
const DEAD_CAR := -2
const BOARDS := -3
const PALE := Color(0.72, 0.92, 1.0)
const DEEP_BLUE := Color(0.13, 0.17, 0.42)

var world: World
var camera: Camera3D
var hud: Hud
var me := 0
var outlines: Outlines  # which car and which can matter
var glow := 0.0  # 1 when a can has just been poured in

var _shown := 0.0  # the fuel as drawn, running after the real one
var _age := 0.0


func _init() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func _process(dt: float) -> void:
	_age += dt
	glow = maxf(0.0, glow - dt * 1.2)
	if world:
		var gap := world.fuel - _shown
		_shown = world.fuel if absf(gap) < 0.3 or gap < 0.0 else _shown + maxf(gap * 4.0, 6.0) * dt
	queue_redraw()


func _draw() -> void:
	if not world or hud.screen in ["title", "join", "end", "fork"]:
		return
	if world.phase == World.DAY or world.phase == World.NIGHT:
		if hud.screen != "pause":
			_marks()
		_bar()


## The whole night from left to right: amber as far as the petrol goes, dark blue after it, the sun at the end.
func _bar() -> void:
	var night := world.phase == World.NIGHT
	var now := clampf(world.time / World.NIGHT_TIME, 0.0, 1.0) if night else 0.0
	var box := Rect2(size.x * 0.5 - WIDE * 0.5, 20, WIDE, 70)
	draw_rect(box, Hud.INK)
	var bar := Rect2(box.position.x + 12, 54, WIDE - 58, 26)
	draw_rect(bar, DEEP_BLUE)
	for i in 23:
		var x := bar.position.x + (i + 0.5) * bar.size.x / 23.0
		draw_line(Vector2(x - 6, bar.end.y), Vector2(x + 6, bar.position.y), Color(0.03, 0.04, 0.12), 3.0)
	var per := bar.size.x / World.NIGHT_TIME
	var from := bar.position.x + now * bar.size.x
	var on := world.lit() or not night
	var to := minf(from + _shown * per, bar.end.x)
	var low := night and world.fuel < World.LOW and to < bar.end.x - 1.0
	var amber := Hud.AMBER.lerp(Color.WHITE, glow * 0.7)
	if low or not on:
		amber = amber.lerp(Hud.RED, 0.5 + 0.5 * sin(_age * 12.0))
	draw_rect(Rect2(from, bar.position.y, to - from, bar.size.y), amber if on else Color(amber, 0.45))
	var drunk := Ground.DRAINS * world.ground.shocked if night and world.lit() else 0.0
	if drunk > THIRSTY:
		# what the current takes in the next ten seconds, on top of the time that passes
		var bite := minf(drunk * 10.0 * per, to - from)
		draw_rect(Rect2(to - bite, bar.position.y, bite, bar.size.y), Deeds.BLUE.lerp(Color.WHITE, 0.5 + 0.5 * sin(_age * 31.0) * sin(_age * 17.0)))
	var mine := world.player(me)
	if mine and mine.carrying:
		# what the can in my arms would add
		var more := minf(minf(to + mine.carrying * per, from + world.tank() * per), bar.end.x)
		draw_rect(Rect2(to, bar.position.y, more - to, bar.size.y), Color(Hud.AMBER, 0.30 + 0.25 * sin(_age * 7.0)))
	var full := from + world.tank() * per
	if full < bar.end.x - 1.0:
		# with friends the tank ends here
		draw_rect(Rect2(full - 2, bar.position.y - 4, 4, bar.size.y + 8), Hud.PAPER)
		if not night:
			hud.write("TANK", Vector2(full + 8, bar.end.y - 7), 17, Color(Hud.PAPER, 0.8), 0.0, true, self)
	if night:
		draw_rect(Rect2(bar.position.x, bar.position.y, from - bar.position.x, bar.size.y), Color(0.02, 0.02, 0.04, 0.92))
		draw_rect(Rect2(from - 2, bar.position.y - 5, 4, bar.size.y + 10), Hud.PAPER)
		if world.generator < World.GENERATOR_HEALTH - 1.0:
			draw_rect(Rect2(box.position.x, box.end.y + 2, WIDE * world.generator / World.GENERATOR_HEALTH, 6), Hud.RED if world.generator < 45.0 else Hud.PAPER)
	# dawn
	var sun := Vector2(box.end.x - 24, bar.get_center().y)
	draw_circle(sun, 9.0, Hud.AMBER)
	for k in 8:
		var way := Vector2.from_angle(k * TAU / 8.0)
		draw_line(sun + way * 12.0, sun + way * 17.0, Hud.AMBER, 3.0)
	var bad := night and (low or not world.lit())
	if drunk > THIRSTY and not low:
		hud.write("THE WATER DRINKS YOUR LIGHT", Vector2(size.x * 0.5, 47), 25, Deeds.BLUE.lightened(0.3), 0.5, true, self)
	else:
		hud.write(Words.light(world), Vector2(size.x * 0.5, 47), 25, Hud.RED.lightened(0.25) if bad else Hud.PAPER, 0.5, true, self)


## A can over every can, at the edge for those outside the picture, and the generator for whoever carries.
func _marks() -> void:
	var mine := world.player(me)
	if not mine or not mine.alive:
		return
	var room := Rect2(Vector2(44, 132), size - Vector2(88, 226))
	if mine.carrying:
		_point(Block.GENERATOR, 2.0, room, 0, true)
	var enough := world.fuel >= (World.NIGHT_TIME - world.time if world.phase == World.NIGHT else world.tank() - 1.0) or not Jobs.mine(world, me, Fighter.PETROL)
	var alone := world.phase == World.DAY and world.players.size() < 2
	for c in world.cans:
		var at := Vector2(c.x, c.y)
		if alone and not hud.one_thing:
			# one of them is worth the walk now
			_point(at, 1.7, room, int(c.z), not mine.carrying and at == outlines.can)
			continue
		# while the voice is urgent, there is one thing to do and not five
		_point(at, 1.7, room, int(c.z), not mine.carrying and not enough and (not hud.one_thing or at.distance_to(hud.one_thing) < 0.5))
	if not hud.one_thing:
		_plan_marks(mine, room)
	for m in Jobs.marks(world, me) if not hud.one_thing else []:
		_point(m[0], 2.2, room, CAR if m[1] else DEAD_CAR, m[2])


## What tonight hangs on, when it is out of the picture: by day walls with gaps, at night those that give way, and the car.
func _plan_marks(mine: Fighter, room: Rect2) -> void:
	if world.phase == World.DAY:
		for wall in Plan.walls(world) if world.planks > 0 else []:
			var open := Plan.gaps(world, wall)
			if open:
				_point(open[open.size() / 2][0] as Vector2, 0.8, room, BOARDS, true)
	else:
		var told := {}
		for b in world.boards:
			if b.wall and not told.has(b.wall) and b.health < World.BOARDS_HEALTH * 0.5:
				told[b.wall] = true
				_point(b.at, 1.6, room, BOARDS, b.health < World.BOARDS_HEALTH * 0.3 or mine.pos.distance_to(b.at) < 25.0)
	if outlines.car >= 0 and (outlines.now or world.phase == World.DAY):
		_point(Noises.car_middle(outlines.car), 2.4, room, CAR, true)


func _point(at: Vector2, high: float, room: Rect2, worth: int, wanted: bool) -> void:
	var spot := camera.unproject_position(Vector3(at.x, high, at.y))
	var strong := 1.0 if wanted else 0.45
	var beat := absf(sin(_age * 4.0)) * 6.0 if wanted else 0.0
	if room.has_point(spot):
		if worth == BOARDS and world.phase == World.DAY:
			return  # the outline itself is there to see
		spot = spot_for(spot, false, worth > 0 or worth == DEAD_CAR or (worth < 0 and world.phase == World.NIGHT))
		var tip := spot - Vector2(0, beat)
		draw_colored_polygon(PackedVector2Array([tip, tip + Vector2(-13, -16), tip + Vector2(13, -16)]), Color(Hud.AMBER, strong))
		if worth > 0:
			_can(tip + Vector2(-20, -32), strong)
			hud.write("+%d" % worth, tip + Vector2(-8, -23), 24, Color(Hud.PAPER, strong), 0.0, true, self)
		elif worth == DEAD_CAR:
			_bolt(tip + Vector2(0, -34), strong)
		elif worth == BOARDS and world.phase == World.NIGHT:
			_boards(tip + Vector2(0, -30), Hud.RED)
		elif worth == CAR and world.phase == World.NIGHT:
			_horn(tip + Vector2(0, -34))
		return
	if not wanted:
		return
	var middle := room.get_center()
	var way := (spot - middle).normalized()
	var reach := minf(room.size.x * 0.5 / maxf(absf(way.x), 0.001), room.size.y * 0.5 / maxf(absf(way.y), 0.001))
	var edge := spot_for(middle + way * reach, true, true)
	draw_circle(edge, 25.0, Hud.INK)
	if at.distance_to(hud.target) < 0.5:
		draw_arc(edge, 28.0 + absf(sin(_age * 4.0)) * 4.0, 0, TAU, 32, Hud.AMBER, 5.0, true)
	var side := way.orthogonal() * 13.0
	var tip := edge + way * (40.0 + beat * 0.6)
	draw_colored_polygon(PackedVector2Array([tip, tip - way * 14.0 + side, tip - way * 14.0 - side]), Hud.AMBER)
	if worth > 0:
		_can(edge, 1.0, 1.2 if world.big(worth) else 0.9)
	elif worth == DEAD_CAR:
		_bolt(edge, 1.0)
	elif worth == CAR:
		_horn(edge)
	elif worth == BOARDS:
		_boards(edge, PALE if world.phase == World.DAY else Hud.RED)
	else:
		hud.write("GEN", edge + Vector2(0, 7), 19, Hud.AMBER, 0.5, true, self)


## A car without a battery wants wiring.
func _bolt(at: Vector2, strong: float) -> void:
	for half: float in [-1.0, 1.0]:
		draw_colored_polygon(PackedVector2Array([at + Vector2(5, -17) * half, at + Vector2(-9, 3) * half, at + Vector2(1, 3) * half]), Color(Hud.STEEL, strong))


## A small barricade: pale as the outlines, red when it gives way.
func _boards(at: Vector2, color: Color) -> void:
	for x: float in [-10.0, 7.0]:
		draw_rect(Rect2(at + Vector2(x, -13), Vector2(4, 26)), color.darkened(0.35))
	for k in 3:
		draw_rect(Rect2(at + Vector2(-16, -11 + k * 8), Vector2(32, 5)), color)


## And one that can howl looks as it does in the street.
func _horn(at: Vector2) -> void:
	draw_circle(at, 5.0, Hud.RED)
	for k in 2:
		draw_arc(at, 10.0 + k * 5.0, -0.7, 0.7, 6, Hud.RED, 3.0)
		draw_arc(at, 10.0 + k * 5.0, PI - 0.7, PI + 0.7, 6, Hud.RED, 3.0)


## The nearest place for a mark that nothing else has taken: aside when a panel or a note is there already.
func spot_for(at: Vector2, edge: bool, worth: bool) -> Vector2:
	var box := Rect2(at - Vector2(HALF, HALF), Vector2(HALF, HALF) * 2.0) if edge else (
		Rect2(at - Vector2(34, 52), Vector2(78, 54)) if worth else Rect2(at - Vector2(15, 24), Vector2(30, 26)))
	return at + hud.places.settle(box, Rect2(Vector2.ZERO, size)).position - box.position


func _can(at: Vector2, strong: float, big := 1.0) -> void:
	var red := Color(0.95, 0.20, 0.12, strong)
	draw_rect(Rect2(at + Vector2(-9, -8) * big, Vector2(18, 20) * big), red)
	draw_rect(Rect2(at + Vector2(-9, -13) * big, Vector2(10, 4) * big), red)
	draw_rect(Rect2(at + Vector2(4, -14) * big, Vector2(6, 6) * big), Color(Hud.AMBER, strong))
	draw_rect(Rect2(at + Vector2(-9, 0) * big, Vector2(18, 4) * big), Color(Hud.AMBER, strong))
