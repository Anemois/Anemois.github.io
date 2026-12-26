class_name Host
extends RefCounted
# The host's end: lets friends in, carries out what they report, and tells them what happens. Its world is the real one.

const GAP := 0.047
# a friend who says nothing for so long is gone
const SILENCE := 12.0


class Friend:
	var id := ""
	var hero: Hero
	# counts the floors this friend was sent, so that news from the last one can be told apart
	var floor := 0
	var orders: Array[Array] = []
	var ordered := 0
	var heard := 0
	# [time, event]
	var events: Array[Array] = []
	var quiet := 0.0


var world: World
var line: Line
var friends: Array[Friend] = []
var time := 0.0
# the length of the last message, for the notes
var size := 0
var _dungeon: Dungeon
var _since := 0.0


func _init(over: Line) -> void:
	line = over


# From now on this is the world. After starting over everyone comes along: their places begin at first.
func share(next: World, first := 1) -> void:
	world = next
	_dungeon = world.dungeon
	for i in friends.size():
		_seat(friends[i], world.heroes[first + i])


func others() -> int:
	return friends.size()


func hear(news: Array) -> void:
	match news[0]:
		"text":
			var message: Variant = Wire.read(news[2])
			if message != null:
				_read(news[1], message)
		"left":
			_drop(news[1])


func _friend(id: String) -> Friend:
	for friend in friends:
		if friend.id == id:
			return friend
	return null


func _read(id: String, message: Dictionary) -> void:
	var friend := _friend(id)
	if message.has("hi"):
		if int(message.hi) != Wire.VERSION:
			line.send(id, JSON.stringify({"no": "version"}))
		elif friend == null:
			friend = Friend.new()
			friend.id = id
			friends.append(friend)
			_seat(friend, world.welcome())
		return
	if friend == null or not message.has_all(["w", "o", "h", "r"]):
		return
	friend.quiet = 0.0
	if int(message.w) != friend.floor:
		return
	for report: Array in message.r:
		friend.heard += 1
		_carry_out(friend.hero, report)
	var hero := friend.hero
	Wire.put_hero(hero, message.h)
	hero.told = Wire.hero_pos(message.h)
	hero.told_t = 0.0
	# its life only counts once it knows what happened to it here
	if int(message.o) == friend.ordered:
		Wire.put_life(hero, message.h)


func _seat(friend: Friend, hero: Hero) -> void:
	hero.remote = true
	hero.told = hero.pos
	friend.hero = hero
	world.shared = true
	_send_floor(friend, true)


func _drop(id: String) -> void:
	var friend := _friend(id)
	if friend == null:
		return
	friends.erase(friend)
	world.farewell(friend.hero)
	world.shared = not friends.is_empty()


# ---- What friends report ----

func _carry_out(hero: Hero, report: Array) -> void:
	match report[0]:
		"hit":
			var foe := world.foe_by(int(report[1]))
			if foe != null and foe.hp > 0:
				world.by_fire = report[6]
				foe.wound(world, int(report[2]), Vector2.from_angle(report[3]), report[4], hero.id, report[5])
				world.by_fire = false
		"gift":
			for i in world.gifts.size():
				if world.gifts[i].id == int(report[1]) and world.may_take(world.gifts[i], hero):
					world.take_gift(i, hero)
					break
		"eat":
			for dish in world.dishes:
				if dish.id == int(report[1]) and world.flame.in_hand(hero):
					Feeds.eat(world, dish, hero.id)
					break
		"show":
			_show(hero, Wire.put_event(report[1]))
		_:
			_flame(hero, report[0], Vector2(report[1], report[2]), Vector2(report[3], report[4]), int(report[5]), report[6])


# Something seen on a friend's screen, for this one and the others.
func _show(hero: Hero, e: Dictionary) -> void:
	e["from"] = hero.id
	world.events.append(e)
	if e.name == "hurt" and world.flame.in_hand(hero):
		world.flame.hurt(world, Hero.HIT_COST)
	elif e.name == "beckon":
		hero.call_t = Bond.CALL_TIME
	elif e.name == "oath":
		world.flame.hurt(world, Hero.OATH)
	elif e.name == "dash" and e.get("heel", false):
		Blaze.trail(world, Vector2(e.x, e.y), e.angle, hero.id)
	elif e.name == "spit":
		world.events.pop_back()
		hero.spit(world, e.angle)


# If two grab at once, the first to be heard here has it. The other sees that as soon as the answer is back.
func _flame(hero: Hero, what: String, from: Vector2, at: Vector2, lock: int, ripe: bool) -> void:
	var flame := world.flame
	var lies := flame.state == Flame.LYING and flame.thief < 0
	var has := flame.holder == hero.id and flame.state != Flame.LYING and flame.state != Flame.FLYING
	hero.pos = from
	match what:
		"throw":
			if has:
				var there := lock >= 0 and lock < world.heroes.size() and not world.heroes[lock].gone
				flame.throw(world, hero, at, lock if there else -1, ripe)
		"take":
			if flame.state == Flame.FLYING and flame.holder == hero.id:
				# on the friend's screen it has landed already
				flame.pos = world.dungeon.slide(flame.to, Vector2.ZERO, 6.0)
				flame.land(world)
				lies = true
			elif flame.state == Flame.ROLLING and flame.holder == hero.id:
				flame.state = Flame.LYING
				lies = true
			if has or lies and flame.pos.distance_to(from) < Hero.GRAB + 60.0:
				flame.take(world, hero)
		"putt":
			if lies and flame.pos.distance_to(from) < Hero.GRAB + 60.0:
				flame.putt(world, hero, from.angle_to_point(at))
		"recall":
			if flame.state == Flame.LYING:
				flame.recall(world, hero)
		"circle":
			if has:
				flame.circle(world, hero)
		"drop":
			if has:
				flame.drop(world)
		"set":
			if has:
				flame.set_down(world, hero)


# ---- What friends are told ----

# After the steps of each frame, before the events are cleared.
func tell(dt: float) -> void:
	time += dt
	for order in world.orders:
		for friend in friends:
			if friend.hero.id == order[0]:
				friend.orders.append(order.slice(1))
				friend.ordered += 1
	world.orders.clear()
	if friends.is_empty():
		return
	for friend in friends.duplicate():
		friend.quiet += minf(dt, 1.0)
		if friend.quiet > SILENCE:
			line.kick(friend.id)
			_drop(friend.id)
	if world.dungeon != _dungeon:
		_dungeon = world.dungeon
		for friend in friends:
			_send_floor(friend, false)
	for e in world.events:
		var out := {}
		for friend in friends:
			if _for(e, friend.hero.id):
				if out.is_empty():
					out = Wire.event(e)
				friend.events.append([time, out])
	_since += dt
	if _since < GAP:
		return
	_since = minf(_since - GAP, GAP)
	var now := JSON.stringify(Wire.world_row(world, time))
	for friend in friends:
		var events := friend.events.map(func(one: Array) -> Array: return [roundi((time - one[0]) * 1000.0), one[1]])
		var text := "S%s\n%s" % [JSON.stringify({"e": events, "o": friend.orders, "k": friend.heard}), now]
		size = text.length()
		line.send(friend.id, text)
		friend.events.clear()
		friend.orders.clear()


# Not what the friend's own screen showed when it happened.
func _for(e: Dictionary, id: int) -> bool:
	if Wire.LOCAL.has(e.name):
		return false
	return not Wire.OWN.has(e.name) or e.get("from", e.get("id", -1)) != id or e.get("caught", false)


func _send_floor(friend: Friend, fresh: bool) -> void:
	friend.floor += 1
	friend.orders.clear()
	friend.events.clear()
	friend.ordered = 0
	friend.heard = 0
	friend.quiet = 0.0
	# the seed as text: it has more digits than JSON keeps
	var start := {"w": friend.floor, "you": friend.hero.id, "fresh": fresh, "n": world.heroes.size(), "seed": str(world.seed_state), "first": world.seed_id,
		"depth": world.depth, "place": world.place, "bosses": world.bosses_of, "passed": world.passed, "ways": world.ways, "crowd": world.crowd, "god": world.god}
	line.send(friend.id, "F%s\n%s" % [JSON.stringify(start), JSON.stringify(Wire.world_row(world, time, true))])


func look_away(away: bool) -> void:
	for friend in friends:
		line.send(friend.id, JSON.stringify({"away": away}))
