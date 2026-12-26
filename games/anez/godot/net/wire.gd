class_name Wire
extends RefCounted
## How the game is written into bytes and read back. The relay only takes text, so the bytes travel as base64;
## a text that starts with "{" is JSON instead (hello, welcome, no, again).

const VERSION := 10  # raise it whenever anything in here or in the rules changes

enum {SPOT, ANGLE, SMALL, BIG, TENTH, FLAG}

const FIELDS := {
	"at": SPOT, "to": SPOT, "way": ANGLE, "who": SMALL, "by": SMALL, "kills": SMALL, "hits": SMALL, "kind": SMALL,
	"number": SMALL, "turn": SMALL, "uid": BIG, "id": BIG, "power": TENTH, "on": FLAG, "full": FLAG, "long": TENTH, "count": BIG,
	"how": SMALL, "car": SMALL, "big": FLAG,
}

const EVENTS: Array[Array] = [
	["shot", "who", "at", "way", "kills"], ["empty", "who", "at"], ["shell", "who", "at", "full"],
	["shove", "who", "at", "way", "hits"], ["throw", "who", "at", "to"], ["hit", "at", "way", "by"],
	["kill", "at", "way", "power", "uid", "kind", "how"], ["burn", "at", "uid"], ["boom", "at", "big"], ["boomed", "at", "kills"],
	["crack", "at", "id", "way"], ["broken", "at", "way", "turn"], ["built", "at"], ["taken", "at"], ["no", "who", "at"],
	["clang", "at"], ["power", "on"], ["crate", "who", "at", "kind"], ["hurt", "who", "at", "way"], ["fall", "who", "at"],
	["down", "who", "at"], ["up", "who", "at", "by"], ["died", "who", "at"], ["joined", "who"], ["left", "who"],
	["ready", "who", "on"], ["surge", "number"], ["day"], ["night"], ["dawn"], ["bus"], ["won"], ["lost"],
	["can", "who", "at"], ["poured", "who", "at", "kind"], ["low"], ["dry"], ["dusk"], ["hammer", "who", "at"],
	["swap", "who", "at"], ["nail", "who", "at", "way", "long", "on"], ["ring", "at", "kind"], ["heard", "at", "kind", "count"],
	["alarm", "who", "at"], ["silent", "at"], ["plough", "at", "kills"],
	["dropped", "who", "at"], ["omen"], ["flare", "at"], ["strike", "on"], ["wired", "who", "at"], ["braced", "at", "id"],
	["spill", "who", "at"], ["fire", "at"], ["hydrant", "at", "id"], ["lamp", "at", "id", "way"], ["shock", "at", "count"], ["hot", "at", "car"], ["doused", "at"],
]

const ORDER_SIZE := 7
const BODY_SIZE := 6
const ACROSS := 4095.0 / Block.W  # 12 bits: steps of 1.5 cm
const DEEP := 4095.0 / Block.H


## One moment of the host's world, as a guest gets it.
class Snap:
	var step := 0
	var time := 0.0
	var fuel := 0.0
	var ack := 0  # the last of this guest's orders the host has used
	var mine := PackedFloat32Array()  # exact: x, z, vx, vz, gun, reload, shove
	var shells := 0
	var nails := 0
	var reserve := 0
	var crackers := 0
	var events: Array[Dictionary] = []  # each with the "step" it belongs to
	var players: Array[Dictionary] = []
	var quiet := 0  # seconds the howling car will still hold them, and who made it howl
	var caller := 255
	var uids := PackedInt32Array()
	var x := PackedFloat32Array()
	var z := PackedFloat32Array()
	var marks := PackedByteArray()  # kind, +4 just hurt, +8 stunned, +16 looks where a noise was, +32 goes there, +64 lies on the ground, +128 led away
	var burns := PackedByteArray()  # a bit for each body that burns, empty when none does
	var scene := PackedByteArray()  # empty when nothing in it changed
	var ground := PackedByteArray()  # the same, see put_ground


# --- text ---

static func to_text(bytes: PackedByteArray) -> String:
	return Marshalls.raw_to_base64(bytes)


## Empty when it is not base64: Marshalls would complain loudly.
static func to_bytes(text: String) -> PackedByteArray:
	if text.is_empty() or text.length() % 4 or not _base64().search(text):
		return PackedByteArray()
	return Marshalls.base64_to_raw(text)


static var _pattern: RegEx

static func _base64() -> RegEx:
	if not _pattern:
		_pattern = RegEx.create_from_string("^[A-Za-z0-9+/]+={0,2}$")
	return _pattern


static func to_json(text: String) -> Dictionary:
	var json := JSON.new()
	if text.begins_with("{") and json.parse(text) == OK and json.data is Dictionary:
		return json.data
	return {}


# --- a guest's orders ---

static func put_order(to: StreamPeerBuffer, o: Order) -> void:
	to.put_8(roundi(clampf(o.move.x, -1, 1) * 127.0))
	to.put_8(roundi(clampf(o.move.y, -1, 1) * 127.0))
	to.put_u16(clampi(roundi((o.aim.x + 32.0) * 512.0), 0, 65535))
	to.put_u16(clampi(roundi((o.aim.y + 32.0) * 512.0), 0, 65535))
	to.put_u8(int(o.fire) | int(o.shove) << 1 | int(o.use) << 2 | int(o.throw) << 3 | int(o.ready) << 4 | (o.turn & 1) << 5 | (o.gun & 1) << 6)


static func get_order(from: StreamPeerBuffer) -> Order:
	var o := Order.new()
	o.move = Vector2(from.get_8() / 127.0, from.get_8() / 127.0).limit_length(1.0)
	o.aim = Vector2(from.get_u16() / 512.0 - 32.0, from.get_u16() / 512.0 - 32.0)
	var keys := from.get_u8()
	o.fire = keys & 1
	o.shove = keys & 2
	o.use = keys & 4
	o.throw = keys & 8
	o.ready = keys & 16
	o.turn = keys >> 5 & 1
	o.gun = keys >> 6 & 1
	return o


# --- events ---

static func put_event(to: StreamPeerBuffer, step: int, e: Dictionary) -> bool:
	for i in EVENTS.size():
		if EVENTS[i][0] != e.what:
			continue
		to.put_u8(i)
		to.put_u16(step & 0xffff)
		for k in range(1, EVENTS[i].size()):
			var field: String = EVENTS[i][k]
			match FIELDS[field]:
				SPOT: _put_spot(to, e[field] as Vector2)
				ANGLE: to.put_u8(_angle(e[field] as Vector2))
				SMALL: to.put_u8(e[field] as int & 255)
				BIG: to.put_u16(e[field] as int & 0xffff)
				TENTH: to.put_u8(clampi(roundi(e[field] * 10.0), 0, 255))
				FLAG: to.put_u8(int(e[field] as bool))
		return true
	return false


static func get_event(from: StreamPeerBuffer) -> Dictionary:
	var i := from.get_u8()
	if i >= EVENTS.size():
		return {}
	var e := {"what": EVENTS[i][0], "step": from.get_u16()}
	for k in range(1, EVENTS[i].size()):
		var field: String = EVENTS[i][k]
		match FIELDS[field]:
			SPOT: e[field] = _get_spot(from)
			ANGLE: e[field] = Vector2.from_angle(from.get_u8() * TAU / 256.0)
			SMALL: e[field] = from.get_u8()
			BIG: e[field] = from.get_u16()
			TENTH: e[field] = from.get_u8() / 10.0
			FLAG: e[field] = from.get_u8() != 0
	return e


static func _angle(way: Vector2) -> int:
	return roundi(way.angle() * 256.0 / TAU) & 255


static func _put_spot(to: StreamPeerBuffer, at: Vector2) -> void:
	var x := clampi(roundi(at.x * ACROSS), 0, 4095)
	var z := clampi(roundi(at.y * DEEP), 0, 4095)
	to.put_u16(x | (z & 15) << 12)
	to.put_u8(z >> 4)


static func _get_spot(from: StreamPeerBuffer) -> Vector2:
	var low := from.get_u16()
	return Vector2((low & 4095) / ACROSS, (low >> 12 | from.get_u8() << 4) / DEEP)


# --- the horde and the players ---

static func put_world(to: StreamPeerBuffer, step: int, world: World) -> void:
	to.put_u32(step)
	to.put_float(world.time)
	to.put_u16(roundi(world.fuel * 256.0))
	to.put_u8(world.players.size())
	for p in world.players:
		to.put_u8(p.id)
		_put_spot(to, p.pos)
		to.put_u8(_angle(p.aim))
		to.put_u8(ceili(p.health))
		to.put_u8(int(p.alive) | int(p.down) << 1 | int(p.ready) << 2 | int(p.out) << 3 | p.gun << 4 | p.job << 5 | int(p.shown) << 6 | int(p.task == "spill") << 7)
		to.put_u8(p.downs)
		to.put_u8(clampi(roundi(p.bleed * 8.0), 0, 255))
		to.put_u8(roundi(clampf(p.saving, 0, 1) * 255.0))
		to.put_u8(clampi(roundi(p.using * 50.0), 0, 255))
		to.put_u16(p.kills)
		to.put_u8(p.carrying)
	var call := world.noises.calling()
	to.put_u8(call.left() if call else 0)
	to.put_u8(call.who & 255 if call else 255)
	to.put_u16(world.horde.count)
	to.put_data(_bodies(world.horde))
	to.put_u8(int(world.ground.burning > 0))
	if world.ground.burning > 0:
		var burns := PackedByteArray()
		burns.resize(ceili(world.horde.count / 8.0))
		for i in world.horde.count:
			if world.horde.burn[i] > 0.0:
				burns[i >> 3] |= 1 << (i & 7)
		to.put_data(burns)


static func _bodies(h: Horde) -> PackedByteArray:
	var out := PackedByteArray()
	out.resize(h.count * BODY_SIZE)
	for i in h.count:
		var o := i * BODY_SIZE
		var x := int(h.x[i] * ACROSS + 0.5)
		var z := int(h.z[i] * DEEP + 0.5)
		out.encode_u16(o, h.uid[i])
		out.encode_u16(o + 2, x | (z & 15) << 12)
		out[o + 4] = z >> 4
		out[o + 5] = h.kind[i] | (4 if h.flash[i] > 0.6 else 0) | (8 if h.stun[i] > 0.0 else 0) | (16 if h.blink[i] > 0.0 else 0) | (32 if h.heard[i] > 0.0 else 0) | (64 if h.down[i] > Horde.RISE else 0) | (128 if h.led[i] else 0)
	return out


static func get_world(from: StreamPeerBuffer, s: Snap) -> bool:
	s.step = from.get_u32()
	s.time = from.get_float()
	s.fuel = minf(from.get_u16() / 256.0, World.TANK)
	for i in mini(from.get_u8(), 4):
		var p := {"id": from.get_u8(), "pos": _get_spot(from), "aim": Vector2.from_angle(from.get_u8() * TAU / 256.0), "health": from.get_u8()}
		var is_ := from.get_u8()
		p.merge({"alive": is_ & 1 != 0, "down": is_ & 2 != 0, "ready": is_ & 4 != 0, "out": is_ & 8 != 0, "gun": is_ >> 4 & 1, "job": is_ >> 5 & 1, "shown": is_ & 64 != 0, "spills": is_ & 128 != 0})
		p.merge({"downs": from.get_u8(), "bleed": from.get_u8() / 8.0, "saving": from.get_u8() / 255.0, "using": from.get_u8() / 50.0, "kills": from.get_u16(), "carrying": from.get_u8()})
		s.players.append(p)
	s.quiet = from.get_u8()
	s.caller = from.get_u8()
	var n := from.get_u16()
	if not is_finite(s.time) or from.get_available_bytes() < n * BODY_SIZE:
		return false
	var data: PackedByteArray = from.get_data(n * BODY_SIZE)[1] if n else PackedByteArray()
	s.uids.resize(n)
	s.x.resize(n)
	s.z.resize(n)
	s.marks.resize(n)
	for i in n:
		var o := i * BODY_SIZE
		var low := data.decode_u16(o + 2)
		s.uids[i] = data.decode_u16(o)
		s.x[i] = (low & 4095) / ACROSS
		s.z[i] = (low >> 12 | data[o + 4] << 4) / DEEP
		s.marks[i] = data[o + 5]
	if from.get_u8() and n:
		if from.get_available_bytes() < ceili(n / 8.0):
			return false
		s.burns = from.get_data(ceili(n / 8.0))[1]
	return true


# --- the street ---

## What of the street's state is not in the diary, for noticing that it changed. Fire, water and current follow by themselves.
static func ground_key(g: Ground) -> Array:
	return [g.era, g.diary.size(), g.open.size(), g.cracked.size(), g.lamps.size(), g.hot.size(), g.wrecks.size(), g.bolt > 0.0]


## What was spilled and lit since `from` in the street's diary; from -1 on: all there is, for somebody who knows nothing.
static func put_ground(g: Ground, from: int) -> PackedByteArray:
	var to := StreamPeerBuffer.new()
	to.put_u8(int(from < 0) | int(g.bolt > 0.0) << 1 | int(g.rain) << 2)
	to.put_u8(g.open.size())
	for id in g.open:
		to.put_u8(id | int(id in g.cracked) << 7)
		to.put_u8(mini(int(g.ages[id] * 10.0), 255))
	to.put_u8(g.lamps.size())
	for id: int in g.lamps:
		to.put_u8(id)
		to.put_u8(_angle(g.lamps[id] as Vector2))
	to.put_u8(g.hot.size())
	for car: int in g.hot:
		to.put_u8(car)
		to.put_u8(clampi(int(g.hot[car] * 10.0), 0, 255))
	to.put_u8(g.wrecks.size())
	for car in g.wrecks:
		to.put_u8(car)
	if from >= 0:
		for i in range(from, g.diary.size()):
			to.put_u16(g.diary[i])
		return to.data_array
	for cell in g.petrol.size():
		if g.petrol[cell]:
			to.put_u16(cell | Ground.PUT << 12)
		elif g.fire[cell] > 0.0:
			to.put_u16(cell | Ground.LIT << 12)
			to.put_u8(clampi(int(g.fire[cell] * 10.0), 1, 255))
	return to.data_array


static func set_ground(data: PackedByteArray, g: Ground) -> void:
	var from := StreamPeerBuffer.new()
	from.data_array = data
	var is_ := from.get_u8()
	var all := is_ & 1 != 0
	if all:
		g.clear()
	g.rain = is_ & 4 != 0
	g.bolt = 0.0 if not is_ & 2 else (g.bolt if g.bolt > 0.0 else Ground.BOLT)
	for i in mini(from.get_u8(), Block.HYDRANTS.size()):
		var id := from.get_u8()
		var age := from.get_u8() / 10.0
		if g.open_hydrant(id & 127, id < 128):
			g.ages[id & 127] = age
	for i in mini(from.get_u8(), Block.LAMPS.size()):
		g.fell(from.get_u8(), Vector2.from_angle(from.get_u8() * TAU / 256.0))
	g.hot.clear()
	for i in mini(from.get_u8(), Block.CARS.size()):
		var car := mini(from.get_u8(), Block.CARS.size() - 1)
		g.hot[car] = from.get_u8() / 10.0
	g.wrecks.clear()
	for i in mini(from.get_u8(), Block.CARS.size()):
		g.wrecks.append(mini(from.get_u8(), Block.CARS.size() - 1))
	while from.get_available_bytes() >= 2:
		var what := from.get_u16()
		var cell := mini(what & 4095, Block.W * Block.H - 1)
		g.catch_up(cell, what >> 12, from.get_u8() / 10.0 if all and what >> 12 == Ground.LIT else 0.0)


# --- what changes rarely ---

static func scene_of(w: World) -> PackedByteArray:
	var to := StreamPeerBuffer.new()
	for n: int in [w.phase, w.night, ceili(w.generator), mini(w.planks, 255), int(w.power) | int(w.waiting) << 1, ceili(w.bus_wait), 255 if w.out_at < 0.0 else mini(int(w.out_at), 254), mini(int(w.lost_at), 254), mini(w.broken, 255), mini(int(w.dark), 255), int(w.last_run), w.kind, w.road, w.struck, w.strays.car + 1]:
		to.put_u8(n)
	for n: int in [w.total, w.spawned, w.killed, w.all_killed, w.led, w.all_led, w.deeds.gun, w.deeds.fire, w.deeds.current, w.deeds.blast]:
		to.put_u16(n)
	to.put_u32(w.luck_ & 0xffffffff)  # the lightnings follow from it
	to.put_u64(w.way)
	to.put_u8(w.start)
	to.put_u8(mini(w.back, 255))
	_put_spot(to, w.strays.can)
	for n in Block.BARRELS.size():
		var at := Block.BARRELS[n]
		to.put_u8(0 if not at in w.barrels else (2 if w.fuses.has(at) else 1))
	var charged := 0
	for car in w.noises.cars:
		charged |= 1 << car
	to.put_u16(charged)
	var wired := 0
	for car in w.noises.wired:
		wired |= 1 << car
	to.put_u16(wired)
	to.put_u8(w.crates.size())
	for c in w.crates:
		to.put_u8(Block.CRATES.find(c[0]))
		to.put_u8(c[1] as int)
	to.put_u8(mini(w.cans.size(), 32))
	for c in w.cans.slice(0, 32):
		_put_spot(to, Vector2(c.x, c.y))
		to.put_u8(int(c.z))
	to.put_u8(w.boards.size())
	for b in w.boards:
		to.put_u16(b.id)
		to.put_u16(b.wall)
		to.put_u8(b.turn)
		to.put_u8(clampi(ceili(b.health / World.BOARDS_HEALTH * 255.0), 0, 255))
		to.put_u8(b.cells.size())
		for c in b.cells:
			to.put_u16(c)
		to.put_u16(Block.cell_of(b.at))
	return to.data_array


static func set_scene(data: PackedByteArray, w: World) -> void:
	var from := StreamPeerBuffer.new()
	from.data_array = data
	w.phase = clampi(from.get_u8(), World.DAY, World.LOST)
	w.night = clampi(from.get_u8(), 1, World.NIGHTS)
	w.generator = from.get_u8()
	w.planks = from.get_u8()
	var is_ := from.get_u8()
	w.power = is_ & 1
	w.waiting = is_ & 2
	w.bus_wait = from.get_u8()
	var out := from.get_u8()
	w.out_at = -1.0 if out == 255 else float(out)
	w.lost_at = from.get_u8()
	w.broken = from.get_u8()
	w.dark = from.get_u8()
	w.last_run = from.get_u8() != 0
	w.kind = clampi(from.get_u8(), 0, Kinds.HERD)
	w.road = clampi(from.get_u8(), 0, 2)
	w.struck = from.get_u8()
	w.strays.car = mini(from.get_u8(), Block.CARS.size()) - 1
	w.total = from.get_u16()
	w.spawned = from.get_u16()
	w.killed = from.get_u16()
	w.all_killed = from.get_u16()
	w.led = from.get_u16()
	w.all_led = from.get_u16()
	for how in World.DEEDS:
		w.deeds[how] = from.get_u16()
	w.luck_ = from.get_u32()
	w.way = clampi(from.get_u64(), 1, Roads.LONGEST * 2)
	w.start = clampi(from.get_u8(), 0, Roads.DUSK)
	w.day_time = Roads.day_time(w.start)
	w.back = from.get_u8()
	w.strays.can = _get_spot(from)
	w.barrels = []
	w.fuses = {}
	for at in Block.BARRELS:
		var there := from.get_u8()
		if there:
			w.barrels.append(at)
		if there == 2:
			w.fuses[at] = 1.0
	w.noises.cars = []
	w.noises.wired = []
	var charged := from.get_u16()
	var wired := from.get_u16()
	for car in Block.CARS.size():
		if charged >> car & 1:
			w.noises.cars.append(car)
		if wired >> car & 1:
			w.noises.wired.append(car)
	w.crates = []
	for i in mini(from.get_u8(), 16):
		var at := Block.CRATES[mini(from.get_u8(), Block.CRATES.size() - 1)]
		w.crates.append([at, mini(from.get_u8(), 2)])
	w.cans = []
	for i in mini(from.get_u8(), 32):
		var at := _get_spot(from)
		w.cans.append(Vector3(at.x, at.y, from.get_u8()))
	var old := {}
	for b in w.boards:
		old[b.id] = b
	w.boards = []
	var changed := false
	for i in from.get_u8():
		var b := World.Boards.new()
		b.id = from.get_u16()
		b.wall = from.get_u16()
		b.turn = from.get_u8() & 1
		b.health = from.get_u8() / 255.0 * World.BOARDS_HEALTH
		for k in mini(from.get_u8(), 3):
			b.cells.append(mini(from.get_u16(), Block.W * Block.H - 1))
		b.at = Block.centre(from.get_u16())
		w.boards.append(b)
		if b.cells.is_empty():
			w.boards.pop_back()
		elif not old.erase(b.id):
			changed = true
	for b: World.Boards in old.values():
		changed = true
		for c in b.cells:
			w.grid[c] = Block.OPEN
	for b in w.boards:
		for c in b.cells:
			w.grid[c] = Block.BOARDS
	if changed and w.phase == World.DAY:
		w._plan()
