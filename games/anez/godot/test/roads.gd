extends RefCounted
## The run that goes on: the two roads after the bus, the starts, what is kept at every dawn, the record, and the
## link that gives a friend the same luck. Run by run.gd; how hard the stops are: roads_table.gd.

var expect: Callable


static func all(expect_: Callable) -> void:
	var t: RefCounted = load("res://test/roads.gd").new()
	t.expect = expect_
	t._offered()
	t._starts()
	t._goes_on()
	t._kept()
	t._book()
	t._link()
	t._guest()


func _offered() -> void:
	var same := 0
	var again := 0
	var alike := 0
	var bare := 0
	var unsteady := 0
	var starts := {}
	for luck in range(1, 301):
		var way := 1
		for stop in 4:
			var two := Roads.offered(luck, way)
			var twice := Roads.offered(luck, way)
			var now := Roads.here(luck, way).start
			unsteady += int(two[0].start != twice[0].start or two[1].kinds != twice[1].kinds)
			same += int(two[0].start == two[1].start)
			again += int(two[0].start == now or two[1].start == now)
			for road in two:
				starts[road.start] = starts.get(road.start, 0) + 1
				bare += int(Kinds.PLAIN in road.kinds or road.kinds.size() != World.NIGHTS or road.kinds[0] == road.kinds[1] or road.kinds[1] == road.kinds[2] or road.kinds[0] == road.kinds[2])
			var sets: Array = two.map(func(r: Roads.Road) -> Array: var k := r.kinds.duplicate(); k.sort(); return k)
			alike += int(sets[0] == sets[1] or range(3).any(func(n: int) -> bool: return two[0].kinds[n] == two[1].kinds[n]))
			way = Roads.on(way, (luck + stop) % 2)
	expect.call(unsteady == 0, "the same luck gives the same two roads")
	expect.call(same == 0 and again == 0, "two roads never share a start, and none is the one just had (%d, %d)" % [same, again])
	expect.call(alike == 0 and bare == 0, "each road has three different kinds of night, and the two miss different ones (%d, %d)" % [alike, bare])
	expect.call(starts.size() == 4 and starts.values().min() > 400, "every start comes up (%s)" % [starts])


## Each start gives something and takes something, and stop 1 stays what it was.
func _starts() -> void:
	var usual := World.new(1, 77)
	expect.call(usual.stop() == 1 and usual.start == Roads.USUAL and usual.cans.size() == 5 and usual.planks == 5 and usual.day_time == World.DAY_TIME and usual.boards.is_empty(), "the first stop is the usual one")
	var seen: Array[World] = [null]
	for start in range(1, Roads.NAMES.size()):
		var w := at(77, start)
		seen.append(w)
		expect.call(w.stop() == 2 and w.night == 1 and w.phase == World.DAY and w.kind != Kinds.PLAIN and w.horde.count == 0, "stop 2 begins by day, and its first night has a kind (%s)" % Roads.NAMES[start])
	var near := func(w: World) -> int: return w.cans.filter(func(c: Vector3) -> bool: return not w.big(int(c.z))).size()
	expect.call(seen[Roads.BOARDED].boards.size() == Roads.STANDING and near.call(seen[Roads.BOARDED]) == 0, "boarded up: %d barricades stand, and no can lies near" % seen[Roads.BOARDED].boards.size())
	var depot := seen[Roads.DEPOT]
	expect.call(depot.cans.size() >= 8 and depot.planks == 0 and not depot.crates.any(func(c: Array) -> bool: return c[1] != 2), "petrol: %d cans, but no planks and no shells" % depot.cans.size())
	var live := seen[Roads.CARS]
	var sum := live.fuel
	for c in live.cans:
		sum += c.z
	expect.call(live.noises.cars.size() == Roads.LIVE and sum < World.NIGHT_TIME * 0.75, "live cars: %d can howl, but all the petrol lasts only %d seconds" % [live.noises.cars.size(), sum])
	expect.call(seen[Roads.DUSK].fuel == Roads.LATE_TANK and seen[Roads.DUSK].day_time < 30.0, "late: much in the tank, but %d seconds of day" % seen[Roads.DUSK].day_time)


## A World at a stop with this start.
static func at(luck: int, start: int, wish := -1) -> World:
	var w := World.new(1, luck)
	w.way = Roads.on(1, 0)
	w.wish_start = start
	w.wish = wish
	w.arrive()
	return w


## In the bus, then down one road: the same World goes on, wounds and all.
func _goes_on() -> void:
	var w := World.new(2, 78)
	w._begin_bus()
	w.players[0].health = 12.0
	w.players[0].reserve = 3
	w.players[1].alive = false
	w.all_killed = 500
	w._get_in([w.players[0]])
	expect.call(w.phase == World.WON, "in the bus the roads are open")
	var two := Roads.offered(w.luck_, w.way)
	w.take_road(1)
	expect.call(w.stop() == 2 and w.start == two[1].start and w.kind == two[1].kinds[0] and w.phase == World.DAY and w.night == 1, "the road taken is the one on the sign")
	expect.call(w.all_killed == 500 and w.players[1].standing() and w.players[0].health >= Roads.LEAST_HEALTH and w.players[0].health < 100.0 and w.players[0].reserve >= Roads.LEAST_SHELLS, "wounds and shells come along, but nobody arrives dead or empty (%d health, %d shells)" % [w.players[0].health, w.players[0].reserve])
	expect.call(w.bus_in == 0.0 and w.bus_wait == 0.0 and not w.last_run and w.horde.count == 0, "and nothing of the last run is left")
	var before := w.way
	w.take_road(0)
	expect.call(w.way == before, "a road can only be taken from the bus")


## What a day is, for comparing.
static func told(w: World) -> String:
	var out := [w.phase, w.stop(), w.start, w.night, w.kind, w.road, w.total, snappedf(w.fuel, 0.001), w.planks, w.cans, w.crates, w.noises.cars, w.all_killed, w.back, w.day_time, w.gates()]
	for b in w.boards:
		out.append([b.at, b.turn, b.cells, roundi(b.health)])
	for p in w.players:
		out.append([p.id, snappedf(p.health, 0.01), p.reserve, p.shells, p.crackers, p.kills])
	return str(out)


func _kept() -> void:
	for start: int in [Roads.USUAL, Roads.BOARDED]:
		var w := World.new(1, 5) if start == Roads.USUAL else at(5, start, Kinds.STORM)
		w.immortal = true
		var bot := Bot.new()
		while w.night == 1:
			w.step({0: bot.order(w, w.players[0])})
			w.events.clear()
		w.wish = -1
		var data: Variant = JSON.parse_string(JSON.stringify(w.kept))
		var again := World.new(1, 999)
		again.wish_start = w.wish_start
		var fine := Keep.restore(again, data)
		# w has made its first step already, which changes nothing of all this
		expect.call(fine and told(w) == told(again) and w.boards.size() > 0, "what is kept at dawn gives the same next day (stop %d, %d barricades, %.0f in the tank)" % [w.stop(), w.boards.size(), w.fuel])
		if told(w) != told(again):
			print(told(w), "\n", told(again))
	var w := World.new(1, 6)
	w._begin_bus()
	w._get_in([w.players[0]])
	var road := World.new(1, 1)
	expect.call(Keep.restore(road, JSON.parse_string(JSON.stringify(w.kept))) and road.phase == World.WON and road.luck_ == 6 and Roads.offered(6, 1)[0].start == Roads.offered(road.luck_, road.way)[0].start, "somebody who left at the fork comes back to the fork")
	var bad := 0
	for text: String in ["null", "[]", "{}", "7", '{"luck":"x"}', '{"luck":-5,"way":0}', '{"luck":5,"way":1e300,"at":"day","night":99}', '{"luck":5,"way":3,"at":9,"night":2,"boards":[[0,1],[7,1e9,-4,[1,2,3]],"x",[0,100,900,[99999999]]],"players":[{"id":0,"health":-1e9},4]}', '{"luck":5,"way":1,"at":"day","night":2,"fuel":1e99,"planks":-7,"boards":{},"players":"no"}']:
		var one := World.new(1, 3)
		if Keep.restore(one, JSON.parse_string(text)):
			for i in 40:
				one.step({})
			bad += int(one.night < 1 or one.night > 3 or one.fuel > World.TANK or one.planks < 0 or not one.players[0].standing() or one.players[0].health < 1.0 or one.stop() > 41)
	expect.call(bad == 0, "a broken save is refused or put right")


func _book() -> void:
	var old := Book.read({"version": 1.0, "nights": 2.0, "kills": 812.0, "won": false})
	var won := Book.read({"version": 1.0, "nights": 3.0, "kills": 1500.0, "won": true})
	expect.call(old.best == {"stop": 1, "nights": 2, "back": 0, "kills": 812} and won.best.stop == 2 and won.best.nights == 0 and won.best.kills == 1500, "a save of the first version still counts")
	var order := [{"stop": 1, "nights": 3, "back": 0, "kills": 9000}, {"stop": 2, "nights": 0, "back": 2, "kills": 100}, {"stop": 2, "nights": 1, "back": 2, "kills": 100}, {"stop": 2, "nights": 1, "back": 0, "kills": 50}, {"stop": 2, "nights": 1, "back": 0, "kills": 60}]
	var wrong := 0
	for i in order.size() - 1:
		wrong += int(not Book.beats(order[i + 1], order[i]) or Book.beats(order[i], order[i + 1]))
	expect.call(wrong == 0, "the record: the stop, then the nights, then fewer times back, then kills")
	var w := World.new(1, 5)
	w.night = 2
	w._begin_day()
	w._begin_night()
	var kept := Book.once_more(w.kept, true)
	var again := World.new(1, 1)
	Keep.restore(again, kept)
	expect.call(again.back == 1 and again.night == 2 and Keep.back_to(w) == "DAY 2", "going back to a dawn counts")
	w._begin_dawn()
	expect.call(w.held() == 2 and Keep.back_to(w) == "DAY 3" and w.kept.night == 3, "from dawn on it is the next day")
	var whole := Book.read(JSON.parse_string(JSON.stringify({"version": 2, "best": order[3], "run": kept, "friends": true, "tried": true})))
	expect.call(whole.best == order[3] and whole.friends and whole.tried and Keep.place(whole.run) == "STOP 1, DAY 2", "the save comes back whole (%s)" % Keep.place(whole.run))
	expect.call(Book.read("x").best.stop == 1 and Book.read({"version": 7}).run.is_empty() and Book.read({"version": 2, "best": 4, "run": [1]}).run.is_empty(), "nonsense in the file is an empty book")


func _link() -> void:
	var far := {"stop": 3, "nights": 1, "back": 2, "kills": 40}
	var link := Page.dare(4123456789, far)
	var got := Page.dared(Page.pieces(link.get_slice("?", 1)))
	expect.call(got.luck == 4123456789 and got.stop == 3 and got.nights == 1 and got.back == 2, "a link gives the luck and how far it went (%s)" % link)
	var plain := Page.dared(Page.pieces("luck=7"))
	expect.call(plain.luck == 7 and plain.stop == 0, "luck alone is enough")
	var bad := 0
	for text: String in ["", "luck=", "luck=0", "luck=-3", "luck=abc", "luck=1e9", "luck=99999999999999999999999", "luck=%27%3Balert(1)", "beat=2.1.0", "luck=0x10"]:
		bad += int(not Page.dared(Page.pieces(text)).is_empty())
	for text: String in ["luck=5&beat=999999999.77.-4", "luck=5&beat=a.b.c", "luck=5&beat=2", "luck=5&beat=<b>.9.9", "luck=5&beat=....", "luck=5&beat=2.1.0.7.7"]:
		var d := Page.dared(Page.pieces(text))
		bad += int(d.is_empty() or d.luck != 5 or d.stop > 99 or d.stop < 0 or d.nights > 3 or d.nights < 0 or d.back < 0 or d.back > 99)
	expect.call(bad == 0, "whatever else stands in the address is nothing or put right (%d wrong)" % bad)


## The host takes a road, and a guest arrives with it, in the same room.
func _guest() -> void:
	var wire: RefCounted = load("res://test/friends.gd").new(expect, 21)
	var w: World = wire.host.world
	w.immortal = true
	var l: RefCounted = wire.join(1)
	wire.run(1.0)
	w._begin_bus()
	wire.run(0.5)
	w._get_in(w.players)
	wire.run(1.5)
	var copy: World = l.mirror.world
	var a := Roads.offered(w.luck_, w.way)
	var b := Roads.offered(copy.luck_, copy.way)
	expect.call(copy.phase == World.WON and a[0].start == b[0].start and a[1].kinds == b[1].kinds, "a guest sees the same two signs")
	w.back = 2
	w.take_road(1)
	wire.run(1.5)
	expect.call(copy.phase == World.DAY and copy.stop() == 2 and copy.start == w.start and copy.kind == w.kind and copy.day_time == w.day_time and copy.back == 2 and copy.night == 1, "and arrives with the host at stop 2, %s" % Roads.NAMES[copy.start])
	expect.call(copy.players.size() == 2 and copy.player(1).standing() and copy.cans.size() == w.cans.size() and copy.boards.size() == w.boards.size() and copy.player(1).pos.distance_to(w.player(1).pos) < 0.5, "in the same room, on its feet, with the same things lying about")
	expect.call(l.counts.get("day", 0) == 1, "and is told that a new day has begun")
	wire.host.take("g1", '{"again":true}')
	expect.call(not wire.host.again, "a guest can't end a run that still goes on")
	w.phase = World.LOST
	w.time = 2.0
	wire.host.take("g1", '{"back":true}')
	expect.call(wire.host.back and not wire.host.again, "but may ask to go back to the last dawn once it is lost")
	w._begin_day()
	wire.run(1.0)
	var alone: World = l.mirror.carry_on()
	var further := World.new(1, 1)
	expect.call(Keep.restore(further, alone.kept) and further.way == w.way and further.night == w.night, "a guest whose host has gone can go on from there too")
