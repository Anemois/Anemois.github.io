class_name Keep
extends RefCounted
## What is kept at every dawn: all it takes to begin the next day again, as a plain Dictionary. The day itself follows
## from the luck and the way. `at` says what begins: a day, the run for the bus, or the choice of a road.

enum {DAY, BUS, FORK}


static func of(w: World, at: int, night: int) -> Dictionary:
	var boards: Array[Array] = []
	for b in w.boards:
		boards.append([b.turn, snappedf(b.health, 0.01), Block.cell_of(b.at), Array(b.cells), b.wall])
	var people: Array[Dictionary] = []
	for p in w.players:
		people.append({"id": p.id, "health": snappedf(p.health if p.standing() else 60.0, 0.001), "reserve": p.reserve, "shells": p.shells, "crackers": p.crackers, "kills": p.kills})
	return {"luck": w.luck_, "way": w.way, "at": at, "night": night, "fuel": snappedf(w.fuel, 0.0001), "planks": w.planks, "boards": boards,
		"players": people, "killed": w.all_killed, "led": w.all_led, "back": w.back}


## A number out of a file that anybody could have written into.
static func number(data: Dictionary, what: String, least: float, most: float, otherwise := 0.0) -> float:
	var n: Variant = data.get(what)
	if not (n is float or n is int) or not is_finite(float(n)):
		return clampf(otherwise, least, most)
	return clampf(float(n), least, most)


static func fine(data: Variant) -> bool:
	return data is Dictionary and number(data, "luck", 0, 0xffffffff) >= 1.0 and number(data, "way", 0, Roads.LONGEST) >= 1.0


## Puts a World there and begins it. The players it has already are those who go on; whoever was not there when it was
## kept comes as new. False when that is no save.
static func restore(w: World, data: Variant) -> bool:
	if not fine(data):
		return false
	var kept: Dictionary = data
	w.luck_ = int(number(kept, "luck", 1, 0xffffffff))
	w.way = int(number(kept, "way", 1, Roads.LONGEST))
	w.night = int(number(kept, "night", 1, World.NIGHTS, 1))
	var at := int(number(kept, "at", DAY, FORK))
	if at != DAY:
		w.night = World.NIGHTS
		w._begin_day()  # the street as it was; what this gives is overwritten below
	w.back = int(number(kept, "back", 0, 200))
	w.all_killed = int(number(kept, "killed", 0, 65535))
	w.all_led = int(number(kept, "led", 0, 65535))
	w.planks = int(number(kept, "planks", 0, 200))
	w.fuel = number(kept, "fuel", 0, World.TANK)
	w.clear_boards()
	var boards: Variant = kept.get("boards")
	for b: Variant in (boards if boards is Array else []):
		_stand(w, b)
	var people: Variant = kept.get("players")
	for one: Variant in (people if people is Array else []):
		var p := w.player(int(number(one, "id", 0, 3))) if one is Dictionary else null
		if p:
			p.health = number(one, "health", 1, Fighter.HEALTH, 60)
			p.reserve = int(number(one, "reserve", 0, 999))
			p.shells = int(number(one, "shells", 0, Fighter.SHELLS, Fighter.SHELLS))
			p.crackers = int(number(one, "crackers", 0, 2))
			p.kills = int(number(one, "kills", 0, 65535))
	w.events.clear()
	match at:
		BUS: w._begin_bus()
		FORK:
			w._get_in(w.players)
			w.time = 6.0  # the bus has left
		_: w._begin_day()
	return true


static func _stand(w: World, b: Variant) -> void:
	if not (b is Array) or (b as Array).size() < 4 or not (b[3] is Array):
		return
	var it := {"turn": b[0], "health": b[1], "at": b[2]}
	var cells := PackedInt32Array()
	for c: Variant in (b[3] as Array).slice(0, 3):
		var cell := int(number({"cell": c}, "cell", 0, Block.W * Block.H - 1))
		if w.grid[cell] == Block.OPEN:
			cells.append(cell)
	if not cells.is_empty():
		var one := w.stand(Block.centre(int(number(it, "at", 0, Block.W * Block.H - 1))), int(number(it, "turn", 0, 1)), cells, number(it, "health", 1, World.BOARDS_HEALTH))
		one.wall = int(number({"wall": b[4]}, "wall", 0, 30000)) if (b as Array).size() > 4 else 0  # saves from before walls have none
		w._made = maxi(w._made, one.wall)


## Where a kept run goes on, for a button.
static func place(kept: Dictionary) -> String:
	var stop := "STOP %d" % Roads.stop(int(number(kept, "way", 1, Roads.LONGEST)))
	match int(number(kept, "at", DAY, FORK)):
		BUS: return stop + ", THE BUS"
		FORK: return "THE ROAD AFTER " + stop
	return "%s, DAY %d" % [stop, int(number(kept, "night", 1, World.NIGHTS, 1))]


## What the last dawn of a lost run was. A guest has nothing kept, but can tell all the same.
static func back_to(w: World) -> String:
	return "THE BUS" if w.held() >= World.NIGHTS else "DAY %d" % (w.held() + 1)
