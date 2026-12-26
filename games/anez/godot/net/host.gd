class_name Host
extends RefCounted
## The host's side of a shared game: collects the guests' orders and tells everybody what happened. It knows
## nothing about sockets: texts come in through take(), and wait in `out` for whoever sends them.


class Guest:
	var key := ""  # the relay's name for the line
	var id := -1  # which player, -1 until the versions are compared
	var orders: Array[Order] = []
	var ack := 0
	var least := 0  # orders that lay around unused all the time lately
	var events := StreamPeerBuffer.new()  # not sent yet
	var many := 0
	var scene := PackedByteArray()  # as last sent
	var ground: Array = []  # what of the street was sent, see Wire.ground_key


var world: World
var guests: Dictionary[String, Guest] = {}
var out: Array[Array] = []  # key, text
var kick: Array[String] = []
var again := false  # a guest wants the next run
var back := false  # or to go back to the last dawn
var step := 0
var bytes := 0  # sent so far
var _due := 0


func _init(world_: World) -> void:
	world = world_


func arrive(key: String) -> void:
	var g := Guest.new()
	g.key = key
	guests[key] = g


func leave(key: String) -> void:
	var g: Guest = guests.get(key)
	if g and g.id >= 0:
		world.remove_player(g.id)
	guests.erase(key)


func friends() -> int:
	return guests.values().filter(func(g: Guest) -> bool: return g.id >= 0).size()


## The next run, with everybody who is here.
func restart(world_: World) -> void:
	world = world_
	again = false
	back = false
	for g: Guest in guests.values():
		if g.id >= 0:
			world.add_player(g.id)
			g.scene = PackedByteArray()
			g.ground = []
	world.waiting = friends() == 0
	world.events.clear()
	world._begin_day()  # now that it knows how many we are


func take(key: String, text: String) -> void:
	var g: Guest = guests.get(key)
	if not g:
		return
	if text.begins_with("{"):
		var said := Wire.to_json(text)
		if said.has("hello") and g.id < 0:
			_welcome(g, said.hello)
		elif world.phase == World.LOST and world.time > 1.0:
			again = again or said.has("again")
			back = back or said.has("back")
		return
	var data := Wire.to_bytes(text)
	if g.id < 0 or data.size() < 4 + Wire.ORDER_SIZE or (data.size() - 4) % Wire.ORDER_SIZE:
		return
	var from := StreamPeerBuffer.new()
	from.data_array = data
	var number := from.get_u32()
	for i in mini((data.size() - 4) / Wire.ORDER_SIZE, 60):
		var o := Wire.get_order(from)
		if number + i == g.ack + g.orders.size() + 1 and g.orders.size() < 90:
			g.orders.append(o)


func _welcome(g: Guest, version: Variant) -> void:
	if not (version is float) or int(version as float) != Wire.VERSION:
		out.append([g.key, JSON.stringify({"no": "ONE OF YOU HAS AN OLDER VERSION: RELOAD THE PAGE"})])
		kick.append(g.key)
		return
	for id in range(1, 4):
		if not world.player(id):
			g.id = id
			world.add_player(id)
			out.append([g.key, JSON.stringify({"welcome": id})])
			return


## What the guests want in the coming step. Nobody moves without an order, and who has too many waiting gets
## two at once, so a guest's own reckoning always comes out the same.
func orders() -> Dictionary:
	var all := {}
	for g: Guest in guests.values():
		if g.id < 0:
			continue
		var take_ := mini(g.orders.size(), 1)
		g.least = mini(g.least, g.orders.size() - take_)
		if g.orders.size() > 12:
			take_ = 3
		elif step % 30 == 0:
			take_ += 1 if g.least > 0 else 0
			g.least = 99
		all[g.id] = g.orders.slice(0, take_)
		g.orders = g.orders.slice(take_)
		g.ack += take_
	return all


## After every step of the world, before anybody clears its events.
func stepped() -> void:
	step += 1
	var urgent := false
	var new := StreamPeerBuffer.new()
	var many := 0
	for e in world.events:
		many += int(Wire.put_event(new, step, e))
		urgent = urgent or e.what in ["day", "night", "dawn", "bus", "won", "lost", "joined", "left"]
	for g: Guest in guests.values():
		if g.id >= 0 and many:
			g.events.put_data(new.data_array)
			g.many += many
	_due -= 1
	if urgent:
		_due = 0


## Sends the guests a new picture when it is time. While the line is backed up nothing is added, and the
## events wait.
func send(line_free := true) -> void:
	if _due > 0 or not line_free or friends() == 0:
		return
	_due = 2 if world.horde.count < 150 else (3 if world.horde.count < 300 else 4)
	var picture := StreamPeerBuffer.new()
	Wire.put_world(picture, step, world)
	var scene := Wire.scene_of(world)
	for g: Guest in guests.values():
		var p := world.player(g.id)
		if not p:
			continue
		var to := StreamPeerBuffer.new()
		to.put_u32(g.ack)
		for f: float in [p.pos.x, p.pos.y, p.velocity.x, p.velocity.y, p.gun_wait, p.reload_wait, p.shove_wait]:
			to.put_float(f)
		to.put_u8(p.shells)
		to.put_u8(p.nails)
		to.put_u16(p.reserve)
		to.put_u8(p.crackers)
		to.put_u16(g.many)
		to.put_data(g.events.data_array)
		to.put_data(picture.data_array)
		var street := Wire.ground_key(world.ground)
		to.put_u8(int(scene != g.scene) | int(street != g.ground) << 1)
		if scene != g.scene:
			g.scene = scene
			to.put_u16(scene.size())
			to.put_data(scene)
		if street != g.ground:
			var part := Wire.put_ground(world.ground, g.ground[1] as int if g.ground and g.ground[0] == street[0] else -1)
			g.ground = street
			to.put_u16(part.size())
			to.put_data(part)
		g.events = StreamPeerBuffer.new()
		g.many = 0
		var text := Wire.to_text(to.data_array)
		bytes += text.length()
		out.append([g.key, text])
