class_name Jobs
extends Control
## With friends: who does what. The list under tonight's card, the one line both read at night (how long a car still
## calls them, or that it is time to go), the marks over cars, and the notes of a job. Nobody is ever forced: whoever
## picks up a can is PETROL from then on, whoever wires a car or makes one howl is NOISE.

const NAMES: Array[String] = ["PETROL", "NOISE"]
const LIST := Vector2(24, 212)
const ROW := 27.0
const SHORT := 22.0  # seconds of light left: somebody has to go
const NEAREST := 3  # cars marked at the edge of the screen

var world: World
var hud: Hud
var me := 0

var _pulse := 0.0  # 1 when a car goes off, or petrol arrives in the night
var _color := Hud.AMBER
var _age := 0.0


func _init() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func _process(dt: float) -> void:
	_age += dt
	_pulse = maxf(0.0, _pulse - dt * 1.4)
	queue_redraw()


func take(events: Array[Dictionary]) -> void:
	if not world or world.players.size() < 2 or world.phase != World.NIGHT:
		return
	for e in events:
		if e.what == "alarm" or e.what == "poured":
			_pulse = 1.0
			_color = Hud.RED if e.what == "alarm" else Hud.AMBER


# --- who does what ---

static func friend(world: World, me: int) -> Fighter:
	var best: Fighter = null
	for p in world.players:
		if p.id != me and (not best or (p.standing() and not best.standing())):
			best = p
	return best


## Is this mine to do? Also when nobody else does it.
static func mine(world: World, me: int, job: int) -> bool:
	var i := world.player(me)
	if world.players.size() < 2 or not i or i.job == job:
		return true
	return not world.players.any(func(p: Fighter) -> bool: return p.id != me and p.standing() and p.job == job)


## What is told when a day begins or a friend comes: my job, and the friend's once it has been seen.
static func told(world: World, me: int) -> String:
	var i := world.player(me)
	var other := friend(world, me)
	if not i or not other:
		return ""
	var night := world.phase == World.NIGHT
	var text := "FILL THE TANK" if i.job == Fighter.PETROL else ("CALL THEM OFF WITH A CAR" if night else "WIRE THE DEAD CARS")
	if other.shown:
		text += ". %s %s" % [Team.called(other.id), "FETCHES PETROL" if other.job == Fighter.PETROL else ("CALLS THEM" if night else "WIRES CARS")]
	return text


## The one line at night. Empty when there is nothing to say.
static func line(world: World, me: int) -> String:
	var i := world.player(me)
	var other := friend(world, me)
	if world.phase != World.NIGHT or not i or not other or not i.standing():
		return ""
	var ends := world.fuel >= World.NIGHT_TIME - world.time - 0.5
	var short := world.fuel < SHORT and not ends
	if not world.lit():
		return "NO LIGHT: THE BLOCK FALLS IN %d" % maxi(0, ceili(world.dark_left()))
	if world.quiet > 0:
		var who := "YOU CALL THEM" if world.caller == me else ("%s CALLS THEM" % Team.called(world.caller) if world.caller >= 0 else "A CAR CALLS THEM")
		return "%s: %d%s" % [who, world.quiet, "  GO NOW" if short and world.caller != me and not i.carrying else ""]
	if i.carrying:
		return ""
	for p in world.players:
		if p != i and p.carrying:
			return "%s HAS PETROL: CALL THEM AWAY" % Team.called(p.id)
	if short:
		return "TANK LOW: %s" % ("FETCH PETROL" if i.job == Fighter.PETROL or world.kind == Kinds.STORM else "CALL THEM AWAY")
	return ""


## The same as it is drawn: the voice may be saying already that petrol is wanted.
static func heading(world: World, me: int, told: bool) -> String:
	var text := line(world, me)
	return "" if told and text.begins_with("TANK LOW") else text


## Marks over cars: place, is it ready to howl, and is it mine to see to.
static func marks(world: World, me: int) -> Array[Array]:
	var out: Array[Array] = []
	var i := world.player(me)
	if world.players.size() < 2 or not i or not i.standing() or world.phase > World.NIGHT:
		return out
	var ours := mine(world, me, Fighter.NOISE) and not i.carrying
	var cars: Array[Array] = []
	var ready := world.noises.cars.size() if world.phase == World.NIGHT else 0
	for car in Block.CARS.size():
		var at := Noises.car_middle(car)
		if car == world.strays.car or world.noises.howling(car) or at.distance_to(Block.GENERATOR) < 11.0:
			continue
		# by day the dead ones, at night those that are ready
		if (car in world.noises.cars) == (ready > 0):
			cars.append([at.distance_to(i.pos), at])
	cars.sort()
	for k in cars.size():
		out.append([cars[k][1], ready > 0, ours and k < NEAREST])
	return out


## Notes in the street, as main.gd's _hints makes them.
static func notes(world: World, i: Fighter, tips: Dictionary, over: Callable) -> Array[Array]:
	var out: Array[Array] = []
	var car := world.dead_car(i.pos)
	if car >= 0 and not i.carrying and (i.using > 0.1 or not tips.has("wired")):
		out.append(["HOLD E: WIRE ITS ALARM", over.call(Noises.car_middle(car), 2.6) + Vector2(0, -36), i.using / World.WIRE])
	if world.players.size() < 2:
		return out
	if i.carrying and world.swarmed() and i.pos.distance_to(Block.GENERATOR) < 7.0:
		out.append(["TOO MANY AROUND IT TO POUR", over.call(Block.GENERATOR, 3.0)])
	elif i.carrying and world.phase == World.NIGHT and world.fuel >= world.tank() - 1.0 and i.pos.distance_to(Block.GENERATOR) < 4.0:
		out.append(["TANK FULL: WAIT, OR SPILL IT IN THEIR WAY", over.call(Block.GENERATOR, 3.0)])
	if world.phase == World.DAY and world.fuel >= world.tank() - 1.0:
		for c in world.cans:
			if i.pos.distance_to(Vector2(c.x, c.y)) < 2.6:
				out.append(["TANK FULL: LEAVE IT FOR THE NIGHT", over.call(Vector2(c.x, c.y), 0.0) + Vector2(0, 52)])
				break
	return out


# --- drawing ---

func panels() -> Array[Rect2]:
	var out: Array[Rect2] = []
	if not world or world.players.size() < 2:
		return out
	if world.phase == World.DAY:
		out.append(Rect2(LIST, Vector2(268, 8 + ROW * world.players.size())))
	var text := heading(world, me, hud.one_thing != Vector2.ZERO)
	if text:
		out.append(_line_box(text))
	return out


func _line_box(text: String) -> Rect2:
	var wide := hud.width(text, 28) + 36
	return Rect2(size.x * 0.5 - wide * 0.5, 106, wide, 40)


func _draw() -> void:
	if not world or hud.screen in ["title", "join", "end", "fork"] or world.players.size() < 2:
		return
	if world.phase == World.DAY:
		_list()
	if _pulse > 0.0:
		for k in 4:
			draw_rect(Rect2(Vector2.ONE * (k * 8.0 + 4.0), size - Vector2.ONE * (k * 16.0 + 8.0)), Color(_color, _pulse * (0.5 - k * 0.12)), false, 8.0)
	var text := heading(world, me, hud.one_thing != Vector2.ZERO)
	if text:
		var box := _line_box(text)
		var calls := world.quiet > 0 and world.lit()
		draw_rect(box, Hud.INK.lerp(_color, _pulse * 0.6))
		if calls:
			draw_rect(Rect2(box.position + Vector2(0, 36), Vector2(box.size.x * clampf(world.quiet / Noises.LASTS[Noises.ALARM], 0.0, 1.0), 4)), Hud.RED)
		var beat := 0.75 + 0.25 * sin(_age * 9.0)
		hud.write(text, Vector2(size.x * 0.5, 135), 28, Hud.PAPER if calls else Color(Hud.AMBER if world.lit() else Hud.RED.lightened(0.25), beat), 0.5, true, self)


## Everybody's job, and by a filled square who is ready for the night.
func _list() -> void:
	draw_rect(Rect2(LIST, Vector2(268, 8 + ROW * world.players.size())), Hud.INK)
	var rows := world.players.duplicate()
	rows.sort_custom(func(a: Fighter, b: Fighter) -> bool: return a.id == me or (b.id != me and a.id < b.id))
	for k in rows.size():
		var p: Fighter = rows[k]
		var at := LIST + Vector2(12, 25 + k * ROW)
		var coat := Team.coat(p.id)
		draw_rect(Rect2(at + Vector2(0, -15), Vector2(16, 16)), Color(coat, 1.0 if p.ready else 0.25))
		draw_rect(Rect2(at + Vector2(0, -15), Vector2(16, 16)), coat, false, 2.0)
		hud.write("YOU: %s" % NAMES[p.job] if p.id == me else Team.called(p.id) + (": %s" % NAMES[p.job] if p.shown else ""), at + Vector2(26, 0), 22, coat if p.id == me else Hud.PAPER, 0.0, true, self)
		hud.write("READY" if p.ready else "NOT READY", at + Vector2(246, -1), 16, Hud.PAPER if p.ready else Color(Hud.PAPER, 0.45), 1.0, true, self)
