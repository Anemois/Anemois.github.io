class_name FriendsTest
extends RefCounted
# Two to four players in one process, joined by cables with the delay of a far relay.

const LATENCY := 0.075
const JITTER := 0.02


# One player's screen without a picture: what main.gd does each frame.
class Seat:
	var party := Party.new()
	var world: World
	var bot: Bot
	var pad := Pad.new()
	# steps in each frame: 1 is 60 frames a second, 7 a slow screen
	var stride := 1
	var heard: Array[Dictionary] = []
	var said := ""
	var _wait := 0


	func _init() -> void:
		party.arrived.connect(func() -> void:
			world = party.guest.world
			_new_bot())
		party.alone.connect(func(why: String) -> void: said = why)


	func _new_bot() -> void:
		if bot != null:
			bot = Bot.new(world.heroes[world.mine])


	func me() -> Hero:
		return world.heroes[world.mine]


	func frame() -> void:
		_wait += 1
		if _wait < stride:
			return
		_wait = 0
		party.poll(stride * World.DT)
		for left in range(stride, 0, -1) if world != null else []:
			party.before_step(left)
			var pads: Array[Pad] = []
			for hero in world.heroes:
				pads.append(null)
			pads[world.mine] = bot.think(world) if bot != null else pad
			world.step(pads)
		party.tell(stride * World.DT)
		if world != null:
			heard.append_array(world.events)
			world.events.clear()


	func hears(name: String) -> int:
		return heard.filter(func(e: Dictionary) -> bool: return e.name == name).size()


var seats: Array[Seat] = []
var cable: Cable
var _check: Callable


func _init(check: Callable) -> void:
	_check = check


func check(ok: bool, what: String) -> void:
	_check.call(ok, "friends: " + what)


# A host and guests who have all arrived.
func table(world_seed: int, guests: int, bots := false, bare := true, place := Place.HALLS) -> void:
	seats.clear()
	cable = Cable.new()
	var host := Seat.new()
	host.world = World.new(world_seed, 1, 1, place)
	if bare:
		host.world.foes.clear()
		for room in host.world.dungeon.rooms:
			room.seen = true
	host.party._line = cable
	host.party.host = Host.new(cable)
	host.party.host.share(host.world)
	if bots:
		host.bot = Bot.new(host.world.heroes[0])
	seats.append(host)
	for i in guests:
		sit("g%d" % (i + 1), bots)
	run(0.8)
	for seat in seats:
		check(seat.world != null, "a guest did not arrive")


func sit(name: String, bots := false) -> Seat:
	var guest := Seat.new()
	guest.party._line = Cable.plug(cable, name, LATENCY, JITTER)
	if bots:
		guest.bot = Bot.new(null)
	seats.append(guest)
	return guest


func run(seconds: float) -> void:
	for i in int(seconds * 60.0):
		for seat in seats:
			seat.frame()


func all() -> void:
	_same_floor()
	_same_dangers()
	_own_body()
	_blows()
	_dashes()
	_flame()
	_thief()
	_plucked()
	_relics()
	_passes()
	_casts()
	_saves()
	_cold()
	_calls()
	_grips()
	_leaves_lying()
	_rift()
	_gifts()
	_fork()
	_next_floor()
	_slow_stairs()
	_guest_leaves()
	_host_leaves()
	_slow_screens()
	_refused()
	for players: int in [2, 3, 4]:
		_whole_run(players)


func _same_floor() -> void:
	table(11, 1, false, false)
	var a := seats[0].world
	var b := seats[1].world
	check(a.dungeon.grid == b.dungeon.grid and a.dungeon.stairs == b.dungeon.stairs, "the floors differ")
	check(a.foes.size() == b.foes.size() and b.foes.size() > 5, "%d foes against %d" % [a.foes.size(), b.foes.size()])
	for foe in b.foes:
		check(a.foe_by(foe.id) != null and a.foe_by(foe.id).kind == foe.kind and a.foe_by(foe.id).pos.distance_to(foe.pos) < 1.0, "foe %d stands elsewhere" % foe.id)
	check(a.here.size() == 2 and b.here.size() == 2 and b.mine == 1, "not two heroes")
	check(b.heroes[1].pos.distance_to(b.flame.pos) < 120.0, "the guest does not stand by the flame")
	# foes that move: the mirror is late, but never further off than that explains
	a.heroes[0].pos = a.dungeon.rooms[1].entry
	var worst := 0.0
	var trail := {}
	a.god = true
	b.god = true
	for i in 240:
		for seat in seats:
			seat.frame()
		for foe in a.foes:
			if foe.awake:
				if not trail.has(foe.id):
					trail[foe.id] = []
				trail[foe.id].append(foe.pos)
		for foe in b.foes:
			if trail.has(foe.id) and i > 60:
				var off := INF
				for p: Vector2 in trail[foe.id].slice(-45):
					off = minf(off, p.distance_to(foe.pos))
				worst = maxf(worst, off)
	check(not trail.is_empty() and worst < 14.0, "a mirrored foe is %d px off its path" % worst)
	print("friends: delay behind the host %.0f ms, longest message %d bytes" % [seats[1].party.guest.clock.delay * 1000.0, cable.longest])


# What is new in the world reaches a guest's screen, and hurts the guest there.
func _same_dangers() -> void:
	for boss: String in ["pair", "bell"]:
		seats.clear()
		cable = Cable.new()
		var host := Seat.new()
		host.world = World.new(12, 1, 1, Place.TINDER, boss)
		host.party._line = cable
		host.party.host = Host.new(cable)
		host.party.host.share(host.world)
		seats.append(host)
		var guest := sit("g1")
		run(0.8)
		var a := host.world
		var b := guest.world
		check(a.dungeon.soil == b.dungeon.soil and a.place == b.place and a.ways == b.ways and b.boss_kind() == boss, "a floor differs in its brush or its boss")
		a.god = true
		var room := a.dungeon.rooms[a.boss.room]
		# fire
		var tile := a.dungeon.patches[0][a.dungeon.patches[0].size() / 2]
		guest.me().pos = Dungeon.middle(tile)
		run(0.5)
		Blaze.light(a, Dungeon.middle(tile), 0.0)
		run(1.2)
		check(b.blazes.size() == a.blazes.size() and guest.me().hp < 5 and guest.me().fell_to == "fire", "fire does not hurt a guest: %d" % guest.me().hp)
		run(5.0)
		check(a.dungeon.soil == b.dungeon.soil and a.dungeon.soil[tile] == Dungeon.ASH, "brush burns down differently")
		# candles
		for foe in a.bosses:
			foe.awake = true
			foe.go("chase")
		if boss == "bell":
			var candle := a.candles.filter(func(one: Dictionary) -> bool: return one.room == room.id)[0] as Dictionary
			a.heroes[0].pos = candle.pos + Vector2(20, 0)
			run(0.6)
			check(Tasks.burning(b, room.id) == 1, "a guest does not see a candle burn")
		# the boss's blow: the guest stands where it falls
		a.heroes[0].pos = a.dungeon.rooms[0].center()
		var foe := a.bosses[-1]
		guest.heard.clear()
		for i in 60 * 14:
			guest.me().hp = 5
			guest.me().pos = b.foe_by(foe.id).pos + Vector2(0, 70)
			b.flame.burning = true
			for seat in seats:
				seat.frame()
			if guest.hears("hurt") > 0:
				break
		check(guest.hears("hurt") > 0, "the %s never hurts a guest" % boss)
		if boss == "pair":
			var first := a.bosses[0]
			first.hp = 0
			a.kill(first, Vector2.UP)
			run(0.6)
			check(b.boss != null and b.boss.id == a.boss.id and b.boss.hp > 0, "a guest does not see who is left of the pair")


func _own_body() -> void:
	table(7, 1)
	var guest := seats[1]
	var before := guest.me().pos
	guest.pad.move = Vector2.RIGHT
	run(0.1)
	check(guest.me().pos.x > before.x + 8.0, "my own hero waits for the line")
	run(0.6)
	guest.pad.move = Vector2.ZERO
	run(0.6)
	check(seats[0].world.heroes[1].pos.distance_to(guest.me().pos) < 3.0, "the host sees the guest elsewhere")
	seats[0].pad.move = Vector2.LEFT
	run(0.5)
	seats[0].pad.move = Vector2.ZERO
	run(0.6)
	check(guest.world.heroes[0].pos.distance_to(seats[0].me().pos) < 3.0, "the guest sees the host elsewhere")


# Both screens agree on the plates, on a throw into the chasm, and on who fell into it.
func _rift() -> void:
	table(11, 1)
	var a := seats[0].world
	var b := seats[1].world
	var room := RiftsTest.room_of(a)
	var mirror := b.dungeon.rooms[room.id]
	# both know that nothing can happen yet, and both know when that is over
	a.heroes[0].pos = Rift.sun(room) + Vector2(0, 90)
	run(0.2)
	a.flame.fuel = 70.0
	run(1.0)
	check(a.quiet and b.quiet and a.flame.fuel == 70.0 and not seats[1].me().hurt(b, 1, Vector2.LEFT, "husk"), "the rift is not quiet for both: %s %s" % [a.quiet, b.quiet])
	room.wave = 99
	run(0.5)
	check(not a.quiet and not b.quiet and mirror.wave == 99 and a.flame.fuel < 70.0, "a guest does not know that the dark is awake")
	check(mirror.task == Tasks.RIFT and mirror.plates == room.plates and mirror.brazier == room.brazier, "the plates lie elsewhere for a guest")
	a.heroes[0].pos = Rift.sun(room)
	seats[1].me().pos = Rift.moon(mirror)
	run(2.0)
	check(room.kindle > 0.15 and absf(mirror.kindle - room.kindle) < 0.06, "a guest on a plate does not count, or sees another fire: %.2f, %.2f" % [room.kindle, mirror.kindle])
	check(Rift.warmth(b, mirror) == 1.0 and Rift.watcher(b, mirror) == seats[1].me(), "a guest sees the plates empty")
	run(Rift.PART - 1.2)
	check(room.turning > 0.0 and mirror.turning > 0.0 and seats[1].hears("turning") == 1, "a guest does not see the plates turn: %.2f, %.2f" % [room.turning, mirror.turning])
	run(1.8)
	check(room.sun == mirror.sun and seats[1].hears("turned") == 1, "a guest sees the other plate as the sun")
	# over it goes, and the guest throws it down there
	_click(seats[0], seats[1].me().pos)
	run(1.0)
	check(b.flame.in_hand(seats[1].me()) and a.flame.in_hand(a.heroes[1]), "the flame does not come over the rift")
	a.heroes[0].pos = a.dungeon.rooms[0].center()
	run(0.5)
	_click(seats[1], Vector2(room.center().x, seats[1].me().pos.y))
	run(1.6)
	check(seats[0].hears("hop") == 1 and seats[1].hears("hop") == 1 and a.flame.burning and a.flame.state == Flame.LYING and a.flame.pos.distance_to(b.flame.pos) < 4.0,
		"a guest's throw into the chasm is lost: %d %d, %s, %s" % [seats[0].hears("hop"), seats[1].hears("hop"), a.flame.pos, b.flame.pos])
	var husk := a.spawn("husk", Vector2(room.center().x - 145.0, room.plates[0].y), room.id)
	husk.awake = true
	husk.go("reel")
	husk.t = -9.0
	run(0.4)
	check(b.foe_by(husk.id) != null, "a guest does not see the husk")
	husk.wound(a, 1, Vector2.RIGHT, 520.0, 0, true)
	run(0.7)
	check(a.foe_by(husk.id) == null and b.foe_by(husk.id) == null and seats[1].hears("plunge") == 1, "a guest does not see the husk fall")


# A husk between the two, which never strikes by itself.
func _dummy(kind: String, at: Vector2) -> Foe:
	var foe := seats[0].world.spawn(kind, at, 0)
	foe.awake = true
	foe.go("spent" if kind == "shade" else "reel")
	foe.t = -100.0
	return foe


func _face(seat: Seat, p: Vector2) -> void:
	seat.pad.aim = p


func _blows() -> void:
	table(7, 1)
	var guest := seats[1]
	var husk := _dummy("husk", guest.me().pos + Vector2(50, 0))
	run(0.5)
	var seen := guest.world.foe_by(husk.id)
	check(seen != null and seen.pos.distance_to(husk.pos) < 2.0, "the guest does not see the husk")
	_face(guest, husk.pos)
	guest.heard.clear()
	seats[0].heard.clear()
	var at := seen.pos
	guest.pad.buttons = Pad.STRIKE
	run(0.05)
	guest.pad.buttons = 0
	run(0.32)
	check(guest.hears("hit") == 1, "my blow shows %d times at once" % guest.hears("hit"))
	check(seen.pos.x > at.x + 15.0, "my blow does not shove at once")
	run(0.8)
	check(guest.hears("hit") == 1, "my blow shows %d times in all" % guest.hears("hit"))
	check(seats[0].hears("hit") == 1 and husk.hp < husk.max_hp and husk.hp > 0, "the blow does not wound at the host's")
	husk.go("reel")
	husk.t = -100.0
	run(0.6)
	check(seen.hp == husk.hp and seen.pos.distance_to(husk.pos) < 2.0, "the husk ends in two places, %s and %s" % [seen.pos, husk.pos])
	for i in 6:
		_face(guest, seen.pos)
		seats[0].world.heroes[1].told = guest.me().pos
		guest.me().pos = seen.pos + Vector2(-50, 0)
		guest.pad.buttons = Pad.STRIKE
		run(0.05)
		guest.pad.buttons = 0
		run(0.8)
	check(husk.hp <= 0 and guest.world.foe_by(husk.id) == null, "the guest can't kill")
	check(guest.hears("kill") == 1 and seats[0].world.kills == 1 and guest.world.kills == 1, "a kill is not seen once")


func _dashes() -> void:
	for dodges: bool in [true, false]:
		table(7, 1)
		var guest := seats[1]
		var husk := _dummy("husk", guest.me().pos + Vector2(40, 0))
		seats[0].me().pos = seats[0].world.dungeon.rooms[0].center() + Vector2(-200, -100)
		run(0.4)
		husk.t = 1.0
		var seen := guest.world.foe_by(husk.id)
		var hp := guest.me().hp
		guest.me().safe_t = 0.0
		for i in 150:
			if dodges and seen.state == "windup" and seen.t > 0.3:
				guest.pad.move = Vector2.LEFT
				guest.pad.buttons = Pad.DASH
			for seat in seats:
				seat.frame()
			if guest.hears("claw") > 0:
				guest.pad.move = Vector2.ZERO
			if guest.hears("claw") > 0 and seen.t > 0.4:
				break
		run(0.3)
		check(guest.hears("claw") == 1, "the husk did not strike")
		check((guest.me().hp == hp) == dodges, "dodged: %s, life %d of %d" % [dodges, guest.me().hp, hp])
		check(seats[0].world.heroes[1].hp == guest.me().hp, "the host counts another life")
	# falling, and standing up in the light
	table(7, 1)
	var guest := seats[1]
	guest.me().safe_t = 0.0
	guest.me().hurt(guest.world, 9, Vector2.RIGHT, "test")
	run(0.5)
	check(guest.me().down and seats[0].world.heroes[1].down, "the host does not see the guest fall")
	guest.me().pos = guest.world.flame.pos + Vector2(30, 0)
	run(2.0)
	check(not guest.me().down and guest.me().hp == 2 and not seats[0].world.heroes[1].down and guest.hears("stand") == 1, "the guest does not stand up again")


func _flame() -> void:
	table(7, 1)
	var host := seats[0]
	var guest := seats[1]
	# not near where the throw goes, or it would be a pass
	guest.me().pos = host.me().pos + Vector2(120, 0)
	run(0.4)
	host.pad.aim = host.me().pos + Vector2(-90, 40)
	host.pad.buttons = Pad.THROW
	run(0.05)
	host.pad.buttons = 0
	run(0.9)
	check(guest.world.flame.state == Flame.LYING and guest.world.flame.pos.distance_to(host.world.flame.pos) < 1.0, "the guest sees the flame land elsewhere")
	guest.me().pos = guest.world.flame.pos + Vector2(30, 0)
	guest.heard.clear()
	guest.pad.buttons = Pad.THROW
	run(0.04)
	guest.pad.buttons = 0
	run(0.1)
	check(guest.world.flame.in_hand(guest.me()), "taking the flame waits for the line")
	guest.pad.buttons = 0
	for i in 60:
		for seat in seats:
			seat.frame()
		check(guest.world.flame.in_hand(guest.me()), "the flame leaves my hand again")
	check(host.world.flame.holder == 1 and host.world.flame.state == Flame.HELD, "the host does not know who has the flame")
	check(guest.hears("take") == 1, "taking shows %d times" % guest.hears("take"))
	guest.pad.aim = guest.me().pos + Vector2(-180, 10)
	guest.pad.buttons = Pad.THROW
	run(0.04)
	guest.pad.buttons = 0
	var back := false
	for i in 80:
		for seat in seats:
			seat.frame()
		back = back or guest.world.flame.state == Flame.HELD
	check(not back, "a thrown flame jumps back into the hand")
	check(guest.world.flame.state == Flame.LYING and guest.world.flame.pos.distance_to(host.world.flame.pos) < 2.0,
		"the flame lies in two places, %s and %s" % [guest.world.flame.pos, host.world.flame.pos])
	check(guest.hears("land") == 1 and host.hears("land") == 2, "a landing is not heard once")
	# both grab at once: one of them has it, and both screens agree
	host.me().pos = host.world.flame.pos + Vector2(40, 0)
	guest.me().pos = host.world.flame.pos + Vector2(-40, 0)
	run(0.6)
	host.pad.buttons = Pad.THROW
	guest.pad.buttons = Pad.THROW
	run(0.04)
	host.pad.buttons = 0
	guest.pad.buttons = 0
	run(0.8)
	check(host.world.flame.state == Flame.HELD and host.world.flame.holder == guest.world.flame.holder and guest.world.flame.state == Flame.HELD, "two hands, two flames")
	# thrown at a friend, both ways
	for from: int in [host.world.flame.holder, 1 - host.world.flame.holder]:
		var thrower := seats[from]
		var other := seats[1 - from]
		var middle := host.world.dungeon.rooms[0].center()
		thrower.me().pos = middle + Vector2(-60, 60)
		other.me().pos = middle + Vector2(50, 60)
		run(0.7)
		other.heard.clear()
		thrower.pad.aim = thrower.world.heroes[1 - from].pos
		thrower.pad.buttons = Pad.THROW
		run(0.04)
		thrower.pad.buttons = 0
		run(1.0)
		for seat in seats:
			check(seat.world.flame.state == Flame.HELD and seat.world.flame.holder == 1 - from, "a flame thrown by %d is not caught" % from)
		check(other.hears("take") == 1, "the catch is heard %d times" % other.hears("take"))


# Seats two players this far apart in the first room, the flame with one of them, long enough for it to be ripe.
# A guest sees the daw fly off with the flame, and can strike it free.
func _thief() -> void:
	table(7, 1)
	var host := seats[0]
	var guest := seats[1]
	var a := host.world
	a.god = true
	guest.world.god = true
	var home := a.dungeon.rooms[0].center()
	a.flame.take(a, a.heroes[1])
	run(0.5)
	a.flame.drop(a)
	run(0.2)
	guest.me().pos = home + Vector2(-150, 60)
	host.me().pos = home + Vector2(-190, 60)
	var daw := a.spawn("daw", home + Vector2(160, -60), 0)
	daw.awake = true
	daw.go("chase")
	var worst := 0.0
	var before := guest.world.flame.pos
	var steps := 0
	while steps < 60 * 8 and not (guest.world.flame.thief >= 0 and daw.state == "brood"):
		steps += 1
		run(1.0 / 60.0)
		worst = maxf(worst, guest.world.flame.pos.distance_to(before))
		before = guest.world.flame.pos
	var seen := guest.world.foe_by(daw.id)
	check(daw.state == "brood" and seen != null and guest.world.flame.pos.distance_to(seen.pos) < 8.0 and guest.hears("cry") == 1 and guest.hears("steal") == 1, "a guest does not see the theft: %s" % daw.state)
	check(worst < 14.0, "the carried flame jumps by %.0f px on the guest's screen" % worst)
	guest.me().pos = seen.pos + Vector2(-50, 0)
	run(0.3)
	guest.pad.buttons = Pad.THROW
	run(0.1)
	guest.pad.buttons = 0
	run(0.4)
	check(a.flame.thief == daw.id and guest.world.flame.thief == daw.id, "a guest takes the flame out of its claws by hand")
	_face(guest, seen.pos)
	guest.pad.buttons = Pad.STRIKE
	run(0.05)
	guest.pad.buttons = 0
	run(0.7)
	check(a.flame.thief < 0 and guest.world.flame.thief < 0 and a.flame.state == Flame.LYING and guest.world.flame.pos.distance_to(a.flame.pos) < 2.0, "a guest's blow does not free the flame")


# A guest throws the flame beside a daw: it is plucked out of the air on both screens, and bursts on neither.
func _plucked() -> void:
	table(7, 1)
	var a := seats[0].world
	var guest := seats[1]
	a.god = true
	guest.world.god = true
	a.flame.take(a, a.heroes[1])
	var home := a.dungeon.rooms[0].center()
	guest.me().pos = home + Vector2(-150, 60)
	seats[0].me().pos = home + Vector2(-190, 160)
	run(0.5)
	var to := guest.me().pos + Vector2(260, 0)
	var daw := a.spawn("daw", to + Vector2(60, -50), 0)
	daw.awake = true
	daw.go("chase")
	run(0.3)
	_click(guest, to)
	run(1.2)
	check(a.flame.thief == daw.id and guest.world.flame.thief == daw.id and guest.hears("pluck") == 1, "a guest's throw is not plucked: %d, %d" % [a.flame.thief, guest.world.flame.thief])
	check(guest.hears("burst") == 0 and seats[0].hears("burst") == 0, "a plucked flame bursts all the same")


func _pair(gap: float, bearer: int) -> void:
	table(7, 1)
	var world := seats[0].world
	var middle := world.dungeon.rooms[0].center() + Vector2(0, 60)
	seats[0].me().pos = middle + Vector2(-gap * 0.5, 0)
	seats[1].me().pos = middle + Vector2(gap * 0.5, 0)
	world.flame.take(world, world.heroes[bearer])
	world.flame.yearn = Bond.RIPE
	run(2.0)
	for seat in seats:
		seat.heard.clear()


func _click(seat: Seat, at: Vector2) -> void:
	seat.pad.aim = at
	seat.pad.buttons = Pad.THROW
	run(0.04)
	seat.pad.buttons = 0


# A pass from each to the other, who runs: caught on both screens, and it bursts once, where the catcher is.
func _passes() -> void:
	for from: int in [0, 1]:
		_pair(260.0, from)
		var thrower := seats[from]
		var other := seats[1 - from]
		var world := seats[0].world
		var between := _dummy("husk", thrower.me().pos.lerp(other.me().pos, 0.5))
		var beside := _dummy("husk", other.me().pos + Vector2(0, -90))
		run(0.4)
		other.pad.move = Vector2.UP * 0.5
		_click(thrower, thrower.world.heroes[1 - from].pos + Vector2(10, 50))
		check(thrower.world.flame.state == Flame.FLYING and thrower.world.flame.lock == 1 - from, "%d's throw does not lock at once" % from)
		var seen := false
		var worst := 0.0
		for i in 80:
			for seat in seats:
				seat.frame()
			seen = seen or other.world.flame.state == Flame.FLYING and other.world.flame.lock == 1 - from
			if thrower.world.flame.state == Flame.HELD:
				worst = maxf(worst, float(thrower.world.flame.holder == from))
		other.pad.move = Vector2.ZERO
		check(seen, "%d does not see the flame come" % (1 - from))
		check(worst == 0.0, "the flame jumps back to %d" % from)
		run(0.5)
		for seat in seats:
			check(seat.world.flame.state == Flame.HELD and seat.world.flame.holder == 1 - from, "a pass by %d is not caught on every screen" % from)
		check(other.me().hot_t > 0.0 and thrower.world.heroes[1 - from].hot_t > 0.0, "the blade of %d is not hot on both screens" % (1 - from))
		check(other.hears("take") == 1 and other.hears("burst") == 1 and thrower.hears("burst") == 1, "a catch by %d bursts %d and %d times" % [1 - from, other.hears("burst"), thrower.hears("burst")])
		check(between.hp < between.max_hp and beside.hp < beside.max_hp, "a pass by %d burns %d and %d" % [from, between.max_hp - between.hp, beside.max_hp - beside.hp])
		check(world.heroes[1].pos.distance_to(seats[1].me().pos) < 4.0, "the guest stands in two places")


# A guest's throw lands as hard as the host's, both see the same ember, and who fetches it throws the husks back on both.
func _casts() -> void:
	for from: int in [0, 1]:
		table(7, 1)
		var host := seats[0]
		var me := seats[from]
		var world := host.world
		var middle := world.dungeon.rooms[0].center() + Vector2(0, 60)
		world.flame.take(world, world.heroes[from])
		me.me().pos = middle + Vector2(-170, 0)
		seats[1 - from].me().pos = middle + Vector2(-170, -150)
		run(0.8)
		var to := me.me().pos + Vector2(330, 0)
		var struck := _dummy("husk", to + Vector2(0, 40))
		run(0.3)
		_click(me, to)
		run(1.2)
		check(struck.hp <= 0, "the furthest throw by %d leaves a husk %d lives" % [from, struck.hp])
		for seat in seats:
			check(seat.world.flame.state == Flame.LYING and is_equal_approx(seat.world.flame.radius(), Cast.EMBER) and is_equal_approx(seat.world.flame.far, world.flame.far),
				"screen %d sees a light of %.0f, %.2f far" % [seat.world.mine, seat.world.flame.radius(), seat.world.flame.far])
			check(not seat.world.heroes[from].lit and seat.world.heroes[from].warm < Hero.WARM - 0.5, "on screen %d the thrower's blade stays warm" % seat.world.mine)
		run(1.6)
		check(host.world.heroes[from].warm == 0.0 and seats[1].world.heroes[from].warm == 0.0 and me.heard.filter(func(e: Dictionary) -> bool: return e.name == "cooled" and e.id == from).size() == 1,
			"the blade of %d is not cold on both screens" % from)
		me.me().pos = me.world.flame.pos + Vector2(-40, 0)
		var close := _dummy("husk", world.flame.pos + Vector2(-40, -80))
		var was := close.pos
		run(0.3)
		_click(me, me.world.flame.pos)
		var most := 0.0
		for i in 60:
			run(1.0 / 60.0)
			most = maxf(most, close.pos.distance_to(was))
		check(world.flame.in_hand(world.heroes[from]) and most > 50.0, "%d fetches it, and a husk goes %.0f px" % [from, most])
		for seat in seats:
			check(seat.hears("opens") == 1, "screen %d hears the light open %d times" % [seat.world.mine, seat.hears("opens")])


# The flame thrown to a fallen friend, both ways. And by hand, by the guest.
func _saves() -> void:
	for from: int in [0, 1]:
		_pair(300.0, from)
		var other := seats[1 - from]
		other.me().safe_t = 0.0
		other.me().hurt(other.world, 9, Vector2.RIGHT, "test")
		run(0.7)
		check(seats[from].world.heroes[1 - from].down, "%d does not see the friend lie there" % from)
		var fuel := seats[0].world.flame.fuel
		_click(seats[from], seats[from].world.heroes[1 - from].pos)
		run(2.0)
		for seat in seats:
			var risen := seat.world.heroes[1 - from]
			check(not risen.down and risen.hp == 3 and seat.world.flame.in_hand(risen), "saved by %d, seen by %d: down %s, life %d, flame %d with %d" % [
				from, seat.world.mine, risen.down, risen.hp, seat.world.flame.state, seat.world.flame.holder])
			check(seat.hears("saved") == 1, "%d hears of it %d times" % [seat.world.mine, seat.hears("saved")])
		check(seats[0].world.flame.fuel < fuel - Flame.REVIVE, "it costs nothing")
		# and on it goes
		_click(other, other.world.heroes[from].pos)
		run(1.2)
		check(seats[0].world.flame.holder == from and seats[1].world.flame.holder == from, "who was saved can't throw it back")
	# the guest falls just when the host sees them catch it: they still have it, and stand
	_pair(300.0, 0)
	_click(seats[0], seats[0].world.heroes[1].pos)
	for i in 60:
		if seats[0].world.flame.in_hand(seats[0].world.heroes[1]):
			break
		for seat in seats:
			seat.frame()
	seats[1].me().safe_t = 0.0
	seats[1].me().hurt(seats[1].world, 9, Vector2.RIGHT, "test")
	run(1.5)
	check(not seats[1].me().down and not seats[0].world.heroes[1].down and seats[1].world.flame.in_hand(seats[1].me()), "someone lies there with the flame in the hand")
	_pair(60.0, 1)
	seats[0].me().safe_t = 0.0
	seats[0].me().hurt(seats[0].world, 9, Vector2.RIGHT, "test")
	seats[0].me().push = Vector2.ZERO
	run(0.7)
	check(seats[0].me().down and seats[1].world.heroes[0].rise > 0.0, "the guest does not see the lift")
	run(1.5)
	check(not seats[0].me().down and not seats[1].world.heroes[0].down, "a guest can't lift the host")


# A guest who lies in the dark crawls at once, and loses the same life on both screens.
func _cold() -> void:
	_pair(100.0, 0)
	var guest := seats[1]
	guest.me().pos = guest.world.dungeon.rooms[1].center()
	run(0.4)
	guest.me().safe_t = 0.0
	guest.me().hurt(guest.world, 9, Vector2.RIGHT, "test")
	run(1.2)
	var from := guest.me().pos
	guest.pad.move = Vector2.LEFT
	run(1.0)
	guest.pad.move = Vector2.ZERO
	check(absf(from.x - guest.me().pos.x - Bond.CRAWL) < 8.0, "a guest crawls %.0f px" % (from.x - guest.me().pos.x))
	run(0.5)
	check(seats[0].world.heroes[1].pos.distance_to(guest.me().pos) < 3.0, "the host sees the guest crawl elsewhere")
	run(10.0)
	check(absf(guest.me().chill - seats[0].world.heroes[1].chill) < 0.05 and guest.me().chill > 0.5, "the guest does not see the ring")
	run(8.0)
	check(guest.me().max_hp == 4 and seats[0].world.heroes[1].max_hp == 4 and guest.hears("frost") == 1, "the cold takes %d and %d" % [5 - guest.me().max_hp, 5 - seats[0].world.heroes[1].max_hp])


# A guest sees the eyes of a husk that only looks yet, holds its ankle from the floor, and learns from their own wounds.
func _grips() -> void:
	table(7, 1)
	var host := seats[0].world
	var guest := seats[1]
	guest.me().pos = host.dungeon.rooms[0].center() + Vector2(120, 60)
	run(0.4)
	var husk := host.spawn("husk", guest.me().pos + Vector2(60, 0), 0)
	husk.peer(host, Vector2.INF)
	run(0.35)
	var seen := guest.world.foe_by(husk.id)
	check(seen != null and seen.state == "peer" and Eyes.open(guest.world, seen, guest.me()) and Eyes.lids(seen, 1.0) > 0.0, "a guest does not see the eyes open")
	check(guest.hears("wake") == 1, "a guest hears it wake %d times" % guest.hears("wake"))
	guest.me().safe_t = 0.0
	guest.me().hurt(guest.world, 9, Vector2.ZERO, "husk")
	run(0.9)
	husk.pos = guest.me().pos + Vector2(50, 0)
	husk.go("chase")
	run(0.25)
	guest.pad.aim = husk.pos
	guest.pad.buttons = Pad.STRIKE
	run(0.1)
	guest.pad.buttons = 0
	run(0.3)
	check(husk.state == "held" and husk.hp == husk.max_hp - Fallen.WOUND, "a guest on the floor holds nobody: %s, %d" % [husk.state, husk.hp])
	check(guest.hears("held") == 1 and seats[0].hears("held") == 1 and guest.world.foe_by(husk.id).state == "held", "not everybody sees who is held")
	check(host.heroes[1].chill > 0.0, "a grip costs nothing")
	check(guest.me().wounds.size() == 1 and seats[0].me().wounds.is_empty() and Lesson.choose(guest.me()) != "" and Lesson.choose(seats[0].me()) == "", "the guest's lesson is not their own")


# Two call at once, and each is heard once by everyone.
func _calls() -> void:
	table(7, 2)
	seats[0].world.flame.take(seats[0].world, seats[0].me())
	run(0.5)
	for seat in seats:
		seat.heard.clear()
	seats[1].pad.buttons = Pad.THROW
	seats[2].pad.buttons = Pad.THROW
	run(0.05)
	check(seats[1].me().call_t > 0.0, "my own call waits for the line")
	seats[1].pad.buttons = 0
	seats[2].pad.buttons = 0
	run(0.5)
	for seat in seats:
		check(seat.hears("beckon") == 2 and seat.world.heroes[1].call_t > 0.0 and seat.world.heroes[2].call_t > 0.0, "%d hears %d calls" % [seat.world.mine, seat.hears("beckon")])
	check(seats[0].world.flame.in_hand(seats[0].me()), "a call takes the flame")


func _leaves_lying() -> void:
	# a guest who leaves while the flame flies to them
	_pair(300.0, 0)
	_click(seats[0], seats[0].world.heroes[1].pos)
	run(0.1)
	seats[1].party.part()
	seats.remove_at(1)
	run(1.5)
	check(seats[0].world.flame.state == Flame.LYING and seats[0].world.here.size() == 1, "the flame hangs in the air after a friend left")
	# the host goes while the guest lies far away in the dark
	_pair(100.0, 0)
	var guest := seats[1]
	guest.me().pos = guest.world.dungeon.rooms[1].center()
	guest.me().safe_t = 0.0
	guest.me().hurt(guest.world, 9, Vector2.RIGHT, "test")
	run(1.0)
	cable.close()
	seats.remove_at(0)
	run(3.0)
	check(not guest.world.mirror and guest.world.over == "" and not guest.me().down, "a guest whose host left lies there for ever")


# A guest's relics do to the host's flame what they do on the guest's screen.
func _relics() -> void:
	table(7, 1)
	var world := seats[0].world
	var guest := seats[1]
	for relic: String in [Relics.GOLF, Relics.TRAIL, Relics.OATH, Relics.BANK]:
		world.heroes[1].give(world, relic)
	run(0.5)
	check(guest.me().relics.size() == 4, "relics do not reach the guest: %s" % [guest.me().relics])
	guest.me().pos = world.dungeon.rooms[0].center() + Vector2(-150, 80)
	world.flame.drop(world)
	world.flame.pos = guest.me().pos + Vector2(40, 0)
	run(0.6)
	var husk := _dummy("husk", guest.me().pos + Vector2(200, 0))
	run(0.4)
	guest.pad.aim = guest.me().pos + Vector2(100, 0)
	guest.pad.buttons = Pad.STRIKE
	run(0.24)
	guest.pad.buttons = 0
	check(guest.world.flame.state == Flame.ROLLING, "the guest can't strike the flame")
	run(2.0)
	check(husk.hp < husk.max_hp, "the guest's struck flame burns nobody")
	check(world.flame.state == Flame.LYING and guest.world.flame.state == Flame.LYING and world.flame.pos.distance_to(guest.world.flame.pos) < 2.0
		and world.flame.pos.distance_to(guest.me().pos) > 90.0, "the struck flame lies in two places, %s and %s" % [world.flame.pos, guest.world.flame.pos])
	guest.me().pos = world.flame.pos + Vector2(30, 0)
	world.flame.fuel = 90.0
	run(0.6)
	guest.pad.buttons = Pad.THROW
	run(0.05)
	guest.pad.buttons = 0
	run(0.4)
	guest.pad.move = Vector2.LEFT
	guest.pad.buttons = Pad.DASH
	run(0.05)
	guest.pad.buttons = 0
	guest.pad.move = Vector2.ZERO
	run(0.4)
	check(world.coals.size() >= 3 and guest.world.coals.size() >= 3, "the guest's heel burns on %d and %d tiles" % [world.coals.size(), guest.world.coals.size()])
	guest.pad.aim = guest.me().pos + Vector2(-120, 0)
	guest.pad.buttons = Pad.THROW
	run(0.05)
	guest.pad.buttons = 0
	run(0.6)
	check(world.coals.any(func(coal: Dictionary) -> bool: return not coal.burn), "the host does not see the guest's banked coal")
	var fuel := world.flame.fuel
	guest.me().safe_t = 0.0
	guest.me().hurt(guest.world, 9, Vector2.RIGHT, "test")
	run(0.6)
	check(not guest.me().down and world.heroes[1].hp == 1 and world.flame.fuel < fuel - 30.0, "the guest's oath does not hold: life %d, fuel %.0f of %.0f" % [world.heroes[1].hp, world.flame.fuel, fuel])


func _gifts() -> void:
	table(7, 2)
	var world := seats[0].world
	var gives: int = world.dungeon.rooms.filter(func(room: Room) -> bool: return room.gift)[0].id
	world.light_room(world.dungeon.rooms[gives])
	check(world.gifts.size() == 5, "%d relics for three" % world.gifts.size())
	run(0.5)
	for seat in seats:
		var room := seat.world.dungeon.rooms[gives]
		check(room.lit and seat.world.gifts.size() == 5 - seat.world.mine, "the guest does not see the offer")
		for again in 2:
			var gift: Variant = seat.world.gift_for(seat.me())
			if gift != null:
				seat.me().pos = gift.pos
			seat.pad.buttons = Pad.USE
			run(0.05)
			seat.pad.buttons = 0
			run(0.6)
		check(seat.me().relics.size() == 1 and world.heroes[seat.world.mine].relics == seat.me().relics, "hero %d has %s" % [seat.world.mine, seat.me().relics])
	check(world.gifts.is_empty() and seats[2].world.gifts.is_empty(), "the offer stays")


# The guest stands in one room of a fork, the host takes the flame into the other.
func _fork() -> void:
	table(7, 1)
	var world := seats[0].world
	var there := seats[1].world
	world.god = true
	world.foes.clear()
	world.light_room(world.dungeon.rooms[0])
	run(0.5)
	var fork := world.dungeon.forks[0]
	var way := world.dungeon.rooms[fork.ways[0]]
	var other := world.dungeon.rooms[fork.ways[1]]
	seats[1].me().pos = other.center() + Vector2(0, 80)
	seats[0].me().pos = world.dungeon.rooms[0].center() + Vector2(0, 60)
	run(0.5)
	seats[0].me().pos = way.brazier + Vector2(0, 50)
	run(0.6)
	check(there.dungeon.forks[0].state == Forks.WAITS and there.dungeon.rooms[other.id].shunned and there.dungeon.doors[fork.into[1]].open, "the door does not wait for a guest")
	seats[1].me().pos = there.dungeon.rooms[0].center() + Vector2(0, 60)
	run(0.6)
	check(there.dungeon.forks[0].state == Forks.SHUT and not there.dungeon.doors[fork.into[1]].open and there.dungeon.is_solid(Dungeon.gate(there.dungeon.doors[fork.into[1]])), "the guest's door does not fall")
	check(there.dungeon.doors[fork.into[0]].open, "the guest's way is shut")


func _next_floor() -> void:
	table(7, 1)
	var world := seats[0].world
	world.stairs_open = true
	seats[1].me().pos = world.dungeon.stairs + Vector2(50, 0)
	world.flame.take(world, seats[0].me())
	seats[0].me().pos = world.dungeon.stairs
	seats[1].me().hp = 2
	run(2.0)
	check(world.depth == 2 and seats[1].world.depth == 2, "not on the next floor together")
	check(world.dungeon.grid == seats[1].world.dungeon.grid and world.foes.size() == seats[1].world.foes.size(), "the second floors differ")
	check(seats[1].me().pos.distance_to(world.heroes[1].pos) < 4.0 and seats[1].me().hp == 4, "the guest arrives elsewhere, or hurt")
	# starting over takes everyone along
	seats[0].world = World.new(8, 2)
	seats[0].party.host.share(seats[0].world)
	run(0.6)
	check(seats[1].world.dungeon.grid == seats[0].world.dungeon.grid and seats[1].me().hp == 5, "the guest does not follow into a new run")


# The floor may change in the middle of a slow frame. The guest must not be pulled back to where they stood before.
func _slow_stairs() -> void:
	for stride: int in [2, 3, 5, 7]:
		table(7, 1)
		var world := seats[0].world
		seats[0].stride = stride
		world.stairs_open = true
		seats[0].me().pos = world.dungeon.stairs
		run(2.0)
		var place := seats[1].me().pos
		check(world.depth == 2 and place.distance_to(seats[0].me().pos) < 120.0 and not world.dungeon.is_solid(place),
			"at %d steps a frame the guest arrives at %s, the host at %s" % [stride, place, seats[0].me().pos])


func _guest_leaves() -> void:
	table(7, 2)
	var host := seats[0]
	var guest := seats[1]
	host.world.flame.take(host.world, host.world.heroes[1])
	run(0.5)
	check(guest.world.flame.in_hand(guest.me()), "the flame is not in the guest's hand")
	guest.party.part()
	seats.remove_at(1)
	run(0.5)
	check(host.world.here.size() == 2 and host.world.flame.state == Flame.LYING and host.world.flame.burning, "the flame does not fall where a friend left")
	check(seats[1].world.here.size() == 2 and seats[1].world.flame.state == Flame.LYING and seats[1].hears("left") == 1, "the other guest does not see it")
	check(guest.world.flame.in_hand(guest.me()) and not guest.world.mirror, "who walks off keeps their flame")
	# and back again, into the same place
	var back := sit("g7")
	run(0.8)
	check(back.world != null and back.world.mine == 1 and host.world.here.size() == 3 and host.world.heroes.size() == 3, "no way back in")


func _host_leaves() -> void:
	table(102, 1, true, false, Place.TINDER)
	seats[0].world.god = true
	run(0.5)
	seats[1].world.god = true
	run(20.0)
	var guest := seats[1]
	cable.close()
	seats.remove_at(0)
	run(0.5)
	check(not guest.world.mirror and guest.said != "" and guest.world.here.size() == 1, "the guest does not play on")
	check(guest.world.flame.state != Flame.HELD or guest.world.flame.holder == 1, "a ghost holds the flame")
	for i in 60 * 60 * 24:
		if guest.world.over != "":
			break
		guest.frame()
	check(guest.world.over == "won", "a run taken over can't be won: floor %d, %s" % [guest.world.depth, guest.world.over])


# Seven frames a second on both sides, as in the browser tests.
func _slow_screens() -> void:
	table(7, 1)
	seats[0].stride = 7
	seats[1].stride = 8
	var husk := _dummy("husk", seats[1].me().pos + Vector2(50, 0))
	run(1.5)
	var seen := seats[1].world.foe_by(husk.id)
	check(seen != null and seen.pos.distance_to(husk.pos) < 2.0, "slow screens lose the husk")
	husk.t = 1.0
	run(4.0)
	check(seats[1].me().hp < 5 or seats[0].me().hp < 5, "on slow screens a husk never hits")
	print("friends: delay at 8 frames a second %.0f ms" % (seats[1].party.guest.clock.delay * 1000.0))


# Another version of the game is told so, and gets nothing else.
func _refused() -> void:
	table(7, 0)
	var stranger := sit("g1")
	var why: Array[String] = []
	stranger.party.failed.connect(func(text: String) -> void: why.append(text))
	stranger.party._tries = "join"
	cable._arrive(["text", "g1", JSON.stringify({"hi": Wire.VERSION + 1})], 0.0, 0.0)
	cable._arrive(["text", "g1", "nonsense"], 0.0, 0.0)
	stranger.party._line.cut = true
	run(0.1)
	stranger.party._line.cut = false
	seats[0].party.host._read("g1", {"hi": Wire.VERSION + 1})
	run(0.5)
	check(why == [Party.REASONS["version"]] and seats[0].world.here.size() == 1, "another version is not refused: %s" % [why])


func _whole_run(players: int) -> void:
	table(200 + players, players - 1, true, false, "")
	var world := seats[0].world
	world.god = true
	for seat in seats:
		seat.world.god = true
	var steps := 0
	while world.over == "" and steps < 60 * 60 * 24:
		steps += 1
		for seat in seats:
			seat.world.god = true
			seat.frame()
			seat.heard.clear()
	run(1.0)
	print("friends: a run with %d, %s on floor %d after %d s, longest message %d bytes" % [players, world.over, world.depth, steps / 60, cable.longest])
	check(world.over == "won", "a run with %d players ends as '%s' on floor %d" % [players, world.over, world.depth])
	for seat in seats:
		check(seat.world.over == world.over and seat.world.kills == world.kills, "the end is not the same for all")
