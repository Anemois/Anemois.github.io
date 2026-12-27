class_name Tonight
extends Control
## The card that shows all day what comes tonight and how much of its plan stands already, all drawn, and at night how many have
## been led away. Also the short notes that belong to a kind of night or to the strays of the first day.

const CARD := Rect2(24, 90, 268, 116)
const STEP := 21.0  # from one drawn barricade to the next

var world: World
var hud: Hud

var _age := 0.0


func _init() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func _process(dt: float) -> void:
	_age += dt
	queue_redraw()


## What it takes of the screen, for the others.
func panels() -> Array[Rect2]:
	if not world:
		return []
	if world.phase == World.DAY:
		return [CARD]
	if world.phase == World.NIGHT and world.kind == Kinds.HERD:
		return [_led_box()]
	return []


func _led_box() -> Rect2:
	return Rect2(size.x - 274, 88, 250, 44)


func _draw() -> void:
	if not world or hud.screen in ["title", "join", "end", "fork"]:
		return
	if world.phase == World.DAY:
		draw_rect(CARD, Hud.INK)
		draw_rect(Rect2(CARD.position, Vector2(5, CARD.size.y)), Hud.AMBER)
		draw_sign(self, world.kind, CARD.position + Vector2(38, 34), _age, 1.0)
		hud.write("TONIGHT", CARD.position + Vector2(74, 21), 16, Color(Hud.PAPER, 0.7), 0.0, true, self)
		hud.write(Roads.NAMES[world.start], CARD.position + Vector2(CARD.size.x - 10, 21), 16, Hud.AMBER, 1.0, true, self)
		hud.write(Words.kind(world), CARD.position + Vector2(74, 53), 34, Hud.AMBER, 0.0, true, self)
		_plan(CARD.position + Vector2(18, 76))
	elif world.phase == World.NIGHT and world.kind == Kinds.HERD:
		var box := _led_box()
		draw_rect(box, Hud.INK)
		var wide := hud.write("%d" % world.led, box.position + Vector2(12, 34), 32, Hud.AMBER, 0.0, true, self)
		hud.write("LED AWAY", box.position + Vector2(24 + wide, 32), 22, Color(Hud.PAPER, 0.7), 0.0, true, self)


## One small barricade for each outline, full once it stands; a line under those that belong to one wall, bright when it
## is finished. For a night that hangs on cars, those that can howl.
func _plan(at: Vector2) -> void:
	if Plan.by_car(world):
		for k in mini(world.noises.cars.size() - int(world.strays.car >= 0), 8):
			_car(at + Vector2(k * 30.0, 6))
		return
	for wall in Plan.walls(world):
		var open := Plan.gaps(world, wall)
		var wide: float = wall.size() * STEP - 5.0
		var beat := 0.55 + 0.45 * sin(_age * 3.2)
		for k in wall.size():
			var full: bool = not wall[k] in open
			for row in 3:
				var bar := Rect2(at + Vector2(k * STEP, row * 7.0), Vector2(STEP - 5.0, 5.0))
				draw_rect(bar, Hud.AMBER if full else Color(Petrol.PALE, 0.35 + 0.45 * beat), full, -1.0 if full else 1.5)
		draw_rect(Rect2(at + Vector2(0, 24), Vector2(wide, 4)), Hud.PAPER if open.is_empty() else Color(Hud.PAPER, 0.18))
		at.x += wide + 13.0


func _car(at: Vector2) -> void:
	draw_rect(Rect2(at + Vector2(0, 2), Vector2(24, 8)), Hud.AMBER)
	draw_rect(Rect2(at + Vector2(5, -4), Vector2(12, 7)), Hud.AMBER)
	draw_circle(at + Vector2(11, -7), 3.0 + absf(sin(_age * 3.0)), Hud.RED)
	for x: float in [5.0, 19.0]:
		draw_circle(at + Vector2(x, 10), 3.5, Hud.DARK)


## One sign for each kind, in a square of 48.
static func draw_sign(on: Control, kind: int, at: Vector2, age: float, strong: float) -> void:
	var c := Color(Hud.AMBER, strong)
	match kind:
		Kinds.ROAD:  # everything into one lane
			for k in 3:
				var y := 14.0 - k * 14.0 + 3.0 * sin(age * 4.0 + k)
				on.draw_polyline(PackedVector2Array([at + Vector2(-13, y - 9), at + Vector2(0, y + 2), at + Vector2(13, y - 9)]), c, 7.0)
			for side: float in [-20.0, 20.0]:
				on.draw_line(at + Vector2(side, -22), at + Vector2(side, 22), Color(Hud.PAPER, 0.8), 4.0)
		Kinds.RUNNERS:  # one leaning forwards at full stretch
			var lean := at + Vector2(3.0 * sin(age * 9.0), 0)
			on.draw_circle(lean + Vector2(9, -15), 6.0, c)
			on.draw_line(lean + Vector2(5, -8), lean + Vector2(-3, 5), c, 8.0)
			on.draw_polyline(PackedVector2Array([lean + Vector2(-3, 5), lean + Vector2(9, 9), lean + Vector2(7, 21)]), c, 5.0)
			on.draw_polyline(PackedVector2Array([lean + Vector2(-3, 5), lean + Vector2(-9, 14), lean + Vector2(-20, 13)]), c, 5.0)
			on.draw_line(lean + Vector2(5, -7), lean + Vector2(19, -3), c, 4.0)
			for k in 3:
				on.draw_line(at + Vector2(-23, -14 + k * 8), at + Vector2(-12 - k * 2, -14 + k * 8), Color(Hud.PAPER, 0.8), 3.0)
		Kinds.STORM:
			var lit := c.lerp(Color.WHITE, float(fmod(age, 2.3) < 0.12))
			on.draw_colored_polygon(PackedVector2Array([at + Vector2(6, -24), at + Vector2(-14, 4), at + Vector2(-1, 4)]), lit)
			on.draw_colored_polygon(PackedVector2Array([at + Vector2(-6, 24), at + Vector2(14, -4), at + Vector2(1, -4)]), lit)
		Kinds.HERD:  # heads behind heads
			for k in 14:
				var row := k / 5
				var spot := at + Vector2(-20 + (k % 5) * 10 + (row % 2) * 5, -14 + row * 13 + 1.5 * sin(age * 3.0 + k))
				on.draw_circle(spot, 6.0, Hud.DARK)
				on.draw_circle(spot, 4.8, c)
		_:  # a can
			on.draw_rect(Rect2(at + Vector2(-13, -10), Vector2(26, 30)), Color(0.95, 0.20, 0.12, strong))
			on.draw_rect(Rect2(at + Vector2(-13, -18), Vector2(14, 5)), Color(0.95, 0.20, 0.12, strong))
			on.draw_rect(Rect2(at + Vector2(5, -19), Vector2(8, 9)), c)
			on.draw_rect(Rect2(at + Vector2(-13, 1), Vector2(26, 6)), c)


## Notes in the street, as main.gd's _hints makes them: text, place on the screen. The most urgent goes first.
static func notes(world: World, mine: Fighter, over: Callable) -> Array[Array]:
	var out: Array[Array] = []
	if world.phase == World.DAY:
		var car := Plan.car(world)
		if car >= 0 and mine.pos.distance_to(Noises.car_middle(car)) < 5.0:
			out.append(["TONIGHT: RIGHT CLICK IT, AND THEY LEAVE TOWN", over.call(Noises.car_middle(car), 2.6) + Vector2(0, -36)])
	if world.phase == World.DAY and world.strays.car >= 0 and world.strays.can and world.horde.count > 0:
		if mine.pos.distance_to(world.strays.can) < 12.0:
			out.append(["RIGHT CLICK THE CAR: THEY FOLLOW ITS ALARM", over.call(Noises.car_middle(world.strays.car), 2.6) + Vector2(0, -36)])
	return out
