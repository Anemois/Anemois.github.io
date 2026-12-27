class_name Bot
extends RefCounted
# Plays badly but tirelessly: for the tests, and for looking at the game from the page's address (?bot=1).

var hero: Hero
# goes back for the fallen
var helps := false
# throws the flame to a friend when it longs for other hands
var passes := false
# never throws it to a friend, not even by accident
var keeps := false
# "" chooses by the room; hold or throw does the same in every fight. gives_in: see bot_way.gd
var style := ""
var gives_in := true
# what it would rather feed the flame, and whether it takes the second door of every fork
var likes := ""
var turns := false
# what it feeds the flame (bot_feeds.gd)
var diet := ""
# does a room with a rift as if nobody were there to help
var lonely := false
var way := BotWay.HOLD
var _presses := 0
var _still := 0
var _was := Vector2.ZERO
var _veer := 0


func _init(who: Hero) -> void:
	hero = who


func think(world: World) -> Pad:
	var pad := Pad.new()
	var flame := world.flame
	var mine := flame.in_hand(hero) or (flame.state == Flame.ORBIT and flame.holder == hero.id)
	_presses += 1
	var beat := _presses % 24 < 3
	pad.aim = hero.pos + Vector2.RIGHT * 50.0
	if hero.down:
		pad.move = _way(world, flame.pos)
		_grip(world, pad, beat)
		if helps and _presses % 180 < 3:
			pad.buttons |= Pad.THROW
		return pad
	var room := next_room(world)
	var inside := world.dungeon.room_at(hero.pos)
	if inside != null and inside.kindle > 0.0 and inside.task == Tasks.RIFT and not inside.lit:
		# not off to a side door in the middle of it
		room = inside
	var goal := _goal(world, room)
	var leads := hero.id == flame.holder or not _up(world.heroes[flame.holder])
	if flame.state == Flame.LYING:
		# whoever is nearest fetches it
		leads = world.nearest(flame.pos) == hero
	var lost := _fallen(world) if helps else null
	if lost != null and mine and Bond.can_lift(world):
		goal = lost.pos
	way = BotWay.now(world, hero, style, gives_in)
	if leads and not mine and flame.state == Flame.LYING and not _leave_it(world):
		goal = flame.pos
		if flame.thief < 0 and hero.pos.distance_to(flame.pos) < 150.0 and beat:
			pad.buttons |= Pad.THROW
			pad.aim = flame.pos
	if BotRift.plays(world, hero, room) and not (lost != null and Bond.can_lift(world)):
		pad.move = _way(world, BotRift.play(world, self, room, pad, beat))
		_flee_fire(world, pad)
		_get_unstuck(pad)
		return pad
	var dish := BotFeeds.dish(world, self)
	if not dish.is_empty() and beat and hero.pos.distance_to(dish.pos) < Feeds.BITE - 14.0:
		pad.buttons |= Pad.USE
	if world.gift_near(hero) >= 0 and beat:
		pad.buttons |= Pad.USE
	if mine and room != null and room.task == Tasks.VIGIL and flame.burning and hero.pos.distance_to(room.brazier) < 66.0 and beat:
		pad.buttons |= Pad.USE
	var fetches := leads and not mine and flame.lies_open() and flame.burning and not _leave_it(world)
	var foe := _target(world)
	if mine and foe == null and way == BotWay.AWAY and room != null and BotWay.dark_side(world, hero) == Vector2.INF:
		goal = BotWay.far_corner(world, room)
	if foe != null:
		var gap := hero.pos.distance_to(foe.pos)
		pad.aim = foe.pos
		if fetches:
			# through the dark, and only what stands in the way is struck
			if gap < 78.0 + foe.radius and beat and absf(angle_difference(hero.pos.angle_to_point(goal), hero.pos.angle_to_point(foe.pos))) < 1.0:
				pad.buttons |= Pad.STRIKE
			elif pad.buttons & Pad.THROW:
				pad.aim = flame.pos
		elif gap < (150.0 if foe.state == "dive" else 82.0) + foe.radius:
			goal = foe.pos + foe.pos.direction_to(hero.pos) * (44.0 + foe.radius)
			if beat:
				pad.buttons |= Pad.STRIKE
		elif foe.kind == "warden" and not mine or gap < 260.0 or world.bosses.has(foe):
			goal = foe.pos
		if mine and foe.kind == "drinker" and gap < 240.0 and beat and flame.burning:
			pad.buttons |= Pad.THROW
	if mine:
		BotWay.act(world, hero, way, pad, beat, style == BotWay.THROW)
	if mine and flame.burning:
		_part_from_glare(world, pad, beat)
	if lost != null and mine and Bond.can_lift(world):
		# whoever lies there comes before any fight, but a hand's breadth away is near enough
		goal = lost.pos if hero.pos.distance_to(lost.pos) > 52.0 else hero.pos
	if mine and beat and (helps or passes):
		_pass_on(world, pad, lost)
	if keeps and mine and pad.buttons & Pad.THROW and (lost == null or not helps) and Bond.target(world, hero, pad.aim) != null:
		pad.buttons &= ~Pad.THROW
	pad.move = _way(world, goal)
	_flee_fire(world, pad)
	_get_unstuck(pad)
	if _presses % 97 == 0 and not world.stairs_open:
		pad.buttons |= Pad.DASH
	return pad


# From the floor: at the nearest ankle, unless the flame is strong and near enough to crawl to.
func _grip(world: World, pad: Pad, beat: bool) -> void:
	var party := Bond.party(world)
	if not party and Fallen.strong(world, hero) and Fallen.near_enough(world, hero):
		return
	var foe := Fallen.foe_near(world, hero)
	if foe == null:
		return
	pad.aim = foe.pos
	if not party:
		pad.move = _way(world, foe.pos) if foe.pos.distance_to(hero.pos) > 40.0 else Vector2.ZERO
	if beat and foe.pos.distance_to(hero.pos) < Fallen.REACH + foe.radius:
		pad.buttons |= Pad.STRIKE


# Glare can only be struck where the flame is not.
func _part_from_glare(world: World, pad: Pad, beat: bool) -> void:
	for foe in world.bosses:
		if foe.kind == "glare" and foe.hp > 0 and foe.lit and hero.pos.distance_to(foe.pos) < 150.0 and beat:
			var best := Vector2.ZERO
			for i in 12:
				var way := Vector2.from_angle(i * TAU / 12.0)
				var far := 0.0
				while far < Flame.RANGE and not world.dungeon.is_solid(hero.pos + way * (far + 24.0)):
					far += 24.0
				far *= 1.0 - 0.5 * way.dot(hero.pos.direction_to(foe.pos))
				if far > best.length():
					best = way * far
			pad.aim = hero.pos + best.limit_length(Flame.RANGE)
			pad.buttons |= Pad.THROW


# The nearest friend who lies on the floor.
func _fallen(world: World) -> Hero:
	var best: Hero = null
	for friend in world.here:
		if friend.down and friend != hero and (best == null or hero.pos.distance_to(friend.pos) < hero.pos.distance_to(best.pos)):
			best = friend
	return best


# To the fallen as soon as a throw can reach them, and to a friend when the flame is glad of it and something is to burn.
func _pass_on(world: World, pad: Pad, lost: Hero) -> void:
	if lost != null and helps:
		if Bond.target(world, hero, lost.pos) == lost:
			pad.aim = lost.pos
			pad.buttons = Pad.THROW
		return
	# a boss is fought with the flame where it needs to lie
	if not passes or world.flame.yearn < Bond.RIPE or world.boss != null and world.boss.awake and world.boss.hp > 0:
		return
	for friend in world.here:
		if friend == hero or Bond.target(world, hero, friend.pos) != friend:
			continue
		# what neither the flame nor the friend can use now is wasted, so wait for a better moment
		if world.flame.fuel > Flame.FULL - Bond.GULP and friend.hp >= friend.max_hp:
			continue
		var between := world.foes.any(func(foe: Foe) -> bool:
			return foe.awake and foe.kind != "warden" and Geometry2D.get_closest_point_to_segment(foe.pos, hero.pos, friend.pos).distance_to(foe.pos) < 34.0 + foe.radius)
		if friend.hp < friend.max_hp or between or _pressed(world, friend) > 0:
			pad.aim = friend.pos
			pad.buttons = Pad.THROW
			return


func _pressed(world: World, who: Hero) -> int:
	return world.foes.filter(func(foe: Foe) -> bool: return foe.hp > 0 and foe.awake and foe.kind != "daw" and foe.pos.distance_to(who.pos) < 135.0 + foe.radius).size()


# The room to do now: side rooms while the flame can pay for them.
func next_room(world: World) -> Room:
	var rooms := world.dungeon.rooms
	var best: Room = null
	for door in world.dungeon.doors:
		var room := rooms[door.b]
		if room.lit or not rooms[door.a].lit or room.shunned or door.shut:
			continue
		if best != null and best.twin == room.id and best.kind == "fight":
			# a fork: what it likes, or the first door
			if turns or room.feeds.has(likes) and not best.feeds.has(likes):
				best = room
			continue
		if room.kind == "side" and not door.open and world.flame.fuel < 66.0:
			continue
		if best == null or room.kind == "side":
			best = room
	return best if rooms[0].lit else rooms[0]


func _goal(world: World, room: Room) -> Vector2:
	var gift: Variant = world.gift_for(hero)
	if gift != null and hero.pos.distance_to(gift.pos) < 700.0:
		return gift.pos
	var dish := BotFeeds.dish(world, self)
	if not dish.is_empty():
		return dish.pos
	if not world.flame.burning:
		var best := world.dungeon.rooms[0]
		for one in world.dungeon.rooms:
			if one.lit and one.brazier.distance_to(hero.pos) < best.brazier.distance_to(hero.pos):
				best = one
		return best.brazier
	var bearer := world.heroes[world.flame.holder]
	if bearer != hero and _up(bearer):
		return bearer.pos + Vector2(40, 0)
	if world.stairs_open:
		return world.dungeon.ways[world.seed_id % world.dungeon.ways.size()]
	if room == null:
		return world.boss.pos
	if room.kind == "side":
		for door in world.dungeon.doors:
			if door.b == room.id and not door.open:
				var gate := Dungeon.gate(door)
				return gate - Vector2(door.dir) * 50.0
	if room.kind == "boss":
		if world.boss.kind == "bell" and world.boss.awake and world.boss.state != "open":
			return _candle(world, room)
		return world.boss.pos
	if room.task == Tasks.CANDLES:
		return _candle(world, room)
	return room.brazier


func _candle(world: World, room: Room) -> Vector2:
	var best := room.brazier
	var gap := INF
	for candle in Tasks.of_room(world, room.id):
		if candle.left <= 0.0 and hero.pos.distance_to(candle.pos) < gap:
			gap = hero.pos.distance_to(candle.pos)
			best = candle.pos
	return best


func _up(who: Hero) -> bool:
	return not who.down and not who.gone


# The flame does more where it lies.
func _leave_it(world: World) -> bool:
	var flame := world.flame
	if not flame.burning:
		return false
	if Tasks.nested(world, world.dungeon.room_at(flame.pos)):
		return true
	if (flame.thief < 0 or way == BotWay.AWAY) and BotWay.leaves(world, hero, way):
		return true
	if world.boss == null or world.boss.hp <= 0 or not world.boss.awake or world.dungeon.soil_at(flame.pos) == Dungeon.WATER:
		return false
	if world.boss.kind == "drinker":
		return world.boss.pos.distance_to(flame.pos) < 320.0
	for foe in world.bosses:
		if foe.kind == "glare" and foe.hp > 0 and not foe.lit and foe.pos.distance_to(hero.pos) < 200.0:
			return true
	return false


func _target(world: World) -> Foe:
	if not world.flame.burning:
		return null
	var best: Foe = null
	var mine := world.flame.in_hand(hero)
	for foe in world.foes:
		if foe.hp <= 0 or not foe.awake or hero.pos.distance_to(foe.pos) > 420.0:
			continue
		# stone can only be broken in the dark, and a daw that watches keeps away
		if foe.kind == "warden" and (foe.lit or way != BotWay.AWAY or world.flame.in_hand(hero)) or foe.kind == "daw" and foe.state in ["chase", "flee"]:
			continue
		if foe.kind == "shade" and not foe.lit or foe.kind in ["dusk", "glare", "bell"] and not foe.open():
			continue
		# with both hands free the frozen come first
		if world.dungeon.clear_line(hero.pos, foe.pos) and (best == null or _far(foe, mine) < _far(best, mine)):
			best = foe
	return best


func _far(foe: Foe, mine: bool) -> float:
	return hero.pos.distance_to(foe.pos) - (220.0 if foe.state == "frozen" and not mine else 0.0)


func _way(world: World, goal: Vector2) -> Vector2:
	if hero.pos.distance_to(goal) < 12.0:
		return Vector2.ZERO
	if world.dungeon.clear_way(hero.pos, goal) and hero.pos.distance_to(goal) < 90.0:
		return hero.pos.direction_to(goal)
	return hero.pos.direction_to(world.dungeon.toward(hero.pos, goal))


func _flee_fire(world: World, pad: Pad) -> void:
	if world.hot.is_empty():
		return
	if world.hot.has(Dungeon.index(hero.pos)):
		for i in 24:
			var p := hero.pos + Vector2.from_angle(i * TAU / 8.0) * (54.0 * (1 + i / 8))
			if not world.hot.has(Dungeon.index(p)) and not world.dungeon.is_solid(p):
				pad.move = hero.pos.direction_to(p)
				return
	elif world.hot.has(Dungeon.index(hero.pos + pad.move * 44.0)):
		pad.move = Vector2.ZERO


func _get_unstuck(pad: Pad) -> void:
	_still = _still + 1 if pad.move != Vector2.ZERO and hero.pos.distance_to(_was) < 0.6 else 0
	_was = hero.pos
	if _still > 40:
		_still = 0
		_veer = 16
	if _veer > 0:
		_veer -= 1
		pad.move = pad.move.rotated(1.7 if _presses % 200 < 100 else -1.7)
