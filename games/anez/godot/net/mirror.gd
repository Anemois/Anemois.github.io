class_name Mirror
extends RefCounted
## A guest's side of a shared game: a World that the host's snapshots fill in, a moment behind the host, so the
## view can draw it like any other. Only the guest's own fighter is ahead: it is worked out here from the same
## rules, and put right whenever the host reports. It knows nothing about sockets.

const FAR_BEHIND := 45  # steps: more than that is skipped through
const MOST_WAITING := 45  # orders the host has not used yet

var world := World.new(0)
var me := -1
var out: Array[String] = []  # texts for the host
var refused := ""
var shown := 0  # the host's step that is on the screen
var newest := 0
var started := false
var bytes := 0  # received so far
var now := 0.0  # seconds, moved on by whoever runs this

var _snaps: Array[Wire.Snap] = []  # not reached yet, oldest first
var _events: Array[Dictionary] = []
var _gone := PackedInt32Array()  # bodies missing in the next snapshot
var _slot := PackedInt32Array()  # uid -> place in the horde's arrays, true only if the uid there agrees
var _waiting: Array[Order] = []  # used here, not yet by the host
var _crowding := PackedInt32Array()  # as it was for each of those
var _made := 0  # orders so far
var _sent := 0
var _arrivals: Array[Vector2] = []  # when, which step
var _margins := PackedInt32Array()  # steps in hand each time a snapshot came


func _init() -> void:
	world.mirror = true
	world.events = []
	world.crates = []
	world.kept = {}
	world.horde = Horde.new()  # the strays of its own first day
	world.strays = Strays.new()
	_slot.resize(65536)


func hello() -> void:
	out.append(JSON.stringify({"hello": Wire.VERSION}))


func ready() -> bool:
	return started and me >= 0 and world.player(me) != null


func take(text: String) -> void:
	bytes += text.length()
	if text.begins_with("{"):
		var said := Wire.to_json(text)
		if said.get("welcome") is float:
			me = clampi(int(said.welcome as float), 0, 3)
		elif said.get("no") is String:
			refused = (said.no as String).left(80)
		return
	var data := Wire.to_bytes(text)
	if data.size() < 50 or me < 0:
		return
	var s := _read(data)
	if not s or (started and s.step <= newest):
		return
	var first := not started
	if first:
		started = true
		shown = s.step - 1
	_margins.append(newest - shown if newest else 1)
	if _margins.size() > 10:
		_margins = _margins.slice(1)
	newest = s.step
	_arrivals.append(Vector2(now, s.step))
	while _arrivals.size() > 2 and _arrivals[0].x < now - 2.0:
		_arrivals.pop_front()
	_events.append_array(s.events)
	_snaps.append(s)
	if _snaps.size() == 1:
		_head_for(s)
	if first:  # at once: the game looks at the phase as soon as this is ready()
		_advance()
	_correct(s)


func _read(data: PackedByteArray) -> Wire.Snap:
	var s := Wire.Snap.new()
	var from := StreamPeerBuffer.new()
	from.data_array = data
	s.ack = from.get_u32()
	for i in 7:
		s.mine.append(from.get_float())
		if not is_finite(s.mine[i]):
			return null
	s.shells = from.get_u8()
	s.nails = from.get_u8()
	s.reserve = from.get_u16()
	s.crackers = from.get_u8()
	for i in from.get_u16():
		var e := Wire.get_event(from)
		if e.is_empty():
			return null
		s.events.append(e)
	if not Wire.get_world(from, s):
		return null
	var more := from.get_u8()
	for what in 2:
		if not more >> what & 1:
			continue
		var size := from.get_u16()
		if from.get_available_bytes() < size or size < 5:
			return null
		var part: PackedByteArray = from.get_data(size)[1]
		if what == 0:
			s.scene = part
		else:
			s.ground = part
	for e in s.events:
		e.step = s.step - ((s.step - int(e.step)) & 0xffff)
	return s


## How fast to play: as fast as the host really runs, a little faster or slower to keep about one step in hand.
func pace() -> float:
	var speed := 1.0
	if _arrivals.size() > 3:
		var first := _arrivals[0]
		var last := _arrivals[-1]
		if last.x - first.x > 0.4:
			speed = clampf((last.y - first.y) / (last.x - first.x) * World.STEP, 0.05, 1.3)
	var least := 1
	if _margins.size() > 3:
		least = 99
		for m in _margins:
			least = mini(least, m)
	return speed * clampf(1.0 + (least - 1) * 0.08, 0.8, 1.6)


## One step: my own body with this order, and everything else one step further along what the host has told.
func tick(order: Order) -> void:
	var p := world.player(me)
	for other in world.players:
		other.before = other.pos
	if p and p.alive and _waiting.size() < MOST_WAITING and world.phase < World.WON:
		_move_me(p, order)
	if _snaps.is_empty():
		for i in world.horde.count:
			world.horde.ox[i] = world.horde.x[i]
			world.horde.oz[i] = world.horde.z[i]
		return
	_advance()
	while newest - shown > FAR_BEHIND:
		_advance()


func _move_me(p: Fighter, order: Order) -> void:
	# through the same rounding the host will see
	var buffer := StreamPeerBuffer.new()
	Wire.put_order(buffer, order)
	buffer.seek(0)
	var o := Wire.get_order(buffer)
	_made += 1
	p.crowding = world.crowding(p.pos)
	_waiting.append(o)
	_crowding.append(p.crowding)
	p.off *= 0.82
	world.show_hands(p, world.move_player(p, o))
	p.last = o


## All orders since the last call, as one text.
func send() -> void:
	var n := _made - _sent
	if n <= 0:
		return
	var to := StreamPeerBuffer.new()
	to.put_u32(_sent + 1)
	for o in _waiting.slice(maxi(0, _waiting.size() - n)):
		Wire.put_order(to, o)
	_sent = _made
	out.append(Wire.to_text(to.data_array))


## Starts again from where the host has me and repeats the orders it had not used yet.
func _correct(s: Wire.Snap) -> void:
	var p := world.player(me)
	if not p:
		return
	var done := clampi(_waiting.size() - (_made - s.ack), 0, _waiting.size())
	_waiting = _waiting.slice(done)
	_crowding = _crowding.slice(done)
	var was := p.pos
	p.pos = Vector2(clampf(s.mine[0], 1, Block.W - 1), clampf(s.mine[1], 1, Block.H - 1))
	p.velocity = Vector2(s.mine[2], s.mine[3]).limit_length(40.0)
	p.gun_wait = s.mine[4]
	p.reload_wait = s.mine[5]
	p.shove_wait = s.mine[6]
	p.shells = s.shells
	p.nails = s.nails
	p.reserve = s.reserve
	p.crackers = s.crackers
	for one in s.players:
		if one.id == me:
			_know(p, one)
	var last := p.last
	var aim := p.aim
	for i in _waiting.size():
		p.crowding = _crowding[i]
		world.move_player(p, _waiting[i])
		p.last = _waiting[i]
	p.last = last
	p.aim = aim
	var wrong := was - p.pos
	p.before -= wrong
	p.off = p.off + wrong if wrong.length() < 2.0 else Vector2.ZERO


func _know(p: Fighter, one: Dictionary) -> void:
	for what: String in ["alive", "down", "downs", "bleed", "saving", "using", "ready", "out", "kills", "carrying", "gun", "job", "shown"]:
		p.set(what, one[what])
	p.health = one.health
	if one.spills or p.task == "spill":
		p.task = "spill" if one.spills else ""


# --- everybody else ---

func _advance() -> void:
	if _snaps.is_empty():
		return
	shown += 1
	if world.phase != World.DAY or not world.waiting:
		world.time += World.STEP
	_glide()
	world._lures()
	world.noises.step(world)
	world.ground.step(world)
	if world.phase == World.DAY:
		world._routes()
	if _snaps[0].step <= shown:
		_reach(_snaps.pop_front() as Wire.Snap)
		if not _snaps.is_empty():
			_head_for(_snaps[0])
	while not _events.is_empty() and _events[0].step <= shown:
		_happen(_events.pop_front() as Dictionary)
	world.note_light()


func _glide() -> void:
	var h := world.horde
	h.crowd.fill(0)
	for i in h.count:
		h.ox[i] = h.x[i]
		h.oz[i] = h.z[i]
		h.x[i] += (h.vx[i] + h.kx[i]) * World.STEP
		h.z[i] += (h.vz[i] + h.kz[i]) * World.STEP
		h.flash[i] *= 0.8
		h.blink[i] -= World.STEP
		h.down[i] -= World.STEP
		h.crowd[clampi(int(h.z[i]), 0, Block.H - 1) * Block.W + clampi(int(h.x[i]), 0, Block.W - 1)] += 1
	for p in world.players:
		if p.id != me:
			p.pos += p.velocity * World.STEP
			p.gun_wait -= World.STEP
			p.shove_wait -= World.STEP


## Sets everybody's speed so that they arrive where the snapshot has them just when it is reached.
func _head_for(s: Wire.Snap) -> void:
	var h := world.horde
	var per := 1.0 / (maxi(1, s.step - shown) * World.STEP)
	for i in h.count:
		_slot[h.uid[i]] = i
	var seen := PackedByteArray()
	seen.resize(h.count)
	world.ground.burning = 0
	for n in s.uids.size():
		var u := s.uids[n]
		var i := _slot[u]
		if i >= h.count or h.uid[i] != u:
			i = h.count
			h.add(Vector2(s.x[n], s.z[n]), mini(s.marks[n] & 3, Horde.BIG), 2.0)
			h.uid[i] = u
			_slot[u] = i
			seen.append(0)
		seen[i] = 1
		h.burn[i] = 0.5 if s.burns and s.burns[n >> 3] >> (n & 7) & 1 else 0.0
		world.ground.burning += int(h.burn[i] > 0.0)
		var vx := (s.x[n] - h.x[i]) * per
		var vz := (s.z[n] - h.z[i]) * per
		if s.marks[n] & 4:
			h.flash[i] = maxf(h.flash[i], 0.8)
		h.heard[i] = 0.5 if s.marks[n] & 32 else 0.0
		h.led[i] = s.marks[n] >> 7
		if s.marks[n] & 64:
			h.down[i] = maxf(h.down[i], Horde.RISE + 0.15)
		if s.marks[n] & 16:
			if h.blink[i] <= 0.0:
				h.blink[i] = 0.3
			_look(i)
		if s.marks[n] & 8:  # thrown back: still facing us
			h.kx[i] = vx
			h.kz[i] = vz
			h.vx[i] = 0.0
			h.vz[i] = 0.0
			continue
		h.kx[i] = 0.0
		h.kz[i] = 0.0
		h.vx[i] = vx
		h.vz[i] = vz
		var fast := sqrt(vx * vx + vz * vz)
		if fast > 0.5:
			h.wx[i] = vx / fast
			h.wz[i] = vz / fast
	_gone = PackedInt32Array()
	for i in h.count:
		if not seen[i]:
			_gone.append(h.uid[i])
			h.vx[i] = 0.0
			h.vz[i] = 0.0

	var here := {}
	for one in s.players:
		here[one.id] = true
		var p := world.player(one.id as int)
		if not p:
			p = Fighter.new()
			p.id = one.id
			p.pos = one.pos
			p.before = p.pos
			world.players.append(p)
			_know(p, one)
		if p.id == me:
			continue
		if p.pos.distance_to(one.pos as Vector2) > 4.0:
			p.pos = one.pos
			p.before = p.pos
		p.velocity = (one.pos - p.pos) * per
		p.aim = one.aim
	for p: Fighter in world.players.duplicate():
		if not here.has(p.id):
			world.players.erase(p)


## A body that has just heard something turns towards the last ring that reached it.
func _look(i: int) -> void:
	var h := world.horde
	var at := Vector2(h.x[i], h.z[i])
	var last := 99.0
	for n in world.noises.list:
		if n.quiet < last and n.at.distance_to(at) < n.reach + 1.0:
			last = n.quiet
			var way := at.direction_to(n.at)
			h.wx[i] = way.x
			h.wz[i] = way.y


func _reach(s: Wire.Snap) -> void:
	var h := world.horde
	for i in range(h.count - 1, -1, -1):
		if h.uid[i] in _gone:
			h.remove(i)
	world.time = s.time
	world.fuel = s.fuel
	world.quiet = s.quiet
	world.caller = s.caller if s.caller < 4 else -1
	if not s.scene.is_empty():
		var day := world.phase == World.DAY
		var night := world.night
		Wire.set_scene(s.scene, world)
		if world.phase == World.DAY and (not day or night != world.night or world.routes.is_empty()):
			world._plan()
	if not s.ground.is_empty():
		Wire.set_ground(s.ground, world.ground)
	world.bus_in = 0.0
	if world.phase == World.BUS:
		world.bus_in = World.bus_near(world.time)
	elif world.phase == World.WON:
		world.bus_in = clampf(1.0 - (world.time - 0.8) / 4.0, 0.001, 1.0)
	for one in s.players:
		var p := world.player(one.id as int)
		if p and p.id != me:
			_know(p, one)


func _happen(e: Dictionary) -> void:
	var mine: bool = e.get("who", -1) == me or e.get("by", -1) == me
	match e.what:
		"shot", "shove", "empty", "shell", "hit", "swap", "nail":
			if mine:
				return  # shown already, when the button was pressed
			var p := world.player(e.get("who", -1) as int)
			if e.what == "shot":
				e.ends = world.spread(e.at as Vector2, e.way as Vector2)
				if p:
					p.gun_wait = 0.65
			elif e.what == "nail" and p:
				p.gun_wait = World.NAIL_WAIT
			elif e.what == "shove" and p:
				p.shove_wait = 1.5
		"ring":
			world.noises.shown(clampi(e.kind as int, 0, Noises.BOOM), e.at as Vector2)
		"kill", "burn":
			var h := world.horde
			var i := _slot[e.uid]
			if i >= h.count or h.uid[i] != e.uid:
				i = h.uid.find(e.uid)
			if i >= 0:
				h.remove(i)
		"throw":
			var l := World.Lure.new()
			l.from = e.at
			l.at = e.to
			world.lures.append(l)
		"night":
			world.blackouts = []
	world.events.append(e)


# --- the host is gone ---

## Plays what is still in hand, then makes a world of its own out of the copy, with me alone in it.
func carry_on() -> World:
	while not _snaps.is_empty():
		_advance()
	var w := world
	w.mirror = false
	w.waiting = false
	var p := w.player(me)
	var share := 1.0 + World.MORE[w.night - 1] * maxi(0, w.players.size() - 1)
	w.players = [p]
	w.total = w.spawned + roundi(maxi(0, w.total - w.spawned) / share)
	p.off = Vector2.ZERO
	p.task = ""
	p.ready = false
	if w.phase < World.WON and not p.standing():
		w._get_up(p, 40.0)
	if w.phase == World.NIGHT:
		w._surge = maxi(0, World.surge_at(w.time))
	for b: Vector2 in w.fuses:
		w.fuses[b] = 0.2
	var h := w.horde
	for i in h.count:
		var paces: Array[float] = [randf_range(1.8, 2.8), randf_range(3.6, 4.2), 1.5]
		h.speed[i] = paces[h.kind[i]]
		h.health[i] = Horde.HEALTH[h.kind[i]] * randf_range(0.6, 1.0)
		h.kx[i] = 0.0
		h.kz[i] = 0.0
		h._made = maxi(h._made, h.uid[i] + 1)
	w._made = 1000
	w.wish = -1
	w.wish_start = -1
	# the host had the last dawn: from here on what there is now stands for it
	w.kept = Keep.of(w, Keep.FORK if w.phase == World.WON else (Keep.BUS if w.last_run else Keep.DAY), w.night)
	if w.phase == World.NIGHT:
		w.noises.drowned = Kinds.DROWNED if w.kind == Kinds.STORM else 1.0
		if w.kind == Kinds.HERD:
			w.leaving.begin(w)
	w.flow.busy = false
	w.ground.carry_on()
	if w.phase == World.DAY:
		w._plan()
	return w
