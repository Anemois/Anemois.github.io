class_name CastsTest
extends RefCounted
# The four rules of a throw: light makes blades bite, the further the harder, an ember lights almost nothing, and fetching
# it is the way out.

var check: Callable
var world: World
var hero: Hero


func _init(with: Callable) -> void:
	check = with


func all() -> void:
	_cools()
	_lights()
	_minds()
	_harder()
	_shares()
	_lands_true()
	_close_by()
	_ember()
	_fetch()
	_hand()
	_latch()
	_no_cheat()
	_friend()
	_recall()
	_bold()
	_shelter()
	_nothing()


# A dark room with only me in it, the flame in my hand.
func _alone(players := 1) -> void:
	world = World.new(6, players)
	Debug.enter(world, world.dungeon.rooms[1], Packs.THIEVES)
	world.foes.clear()
	world.god = true
	hero = world.heroes[0]
	hero.pos = world.dungeon.rooms[1].center() + Vector2(-170, 60)
	_go(1)
	world.events.clear()


func _go(steps: int, pad := Pad.new()) -> void:
	var pads: Array[Pad] = [pad, Pad.new()]
	for i in steps:
		world.step(pads)


func _pad(at: Vector2, buttons := 0) -> Pad:
	var pad := Pad.new()
	pad.aim = at
	pad.buttons = buttons
	return pad


func _names() -> Array:
	return world.events.map(func(e: Dictionary) -> String: return e.name)


# A foe that only stands there.
func _foe(at: Vector2, kind := "husk") -> Foe:
	var foe := world.spawn(kind, at, 1)
	foe.awake = true
	foe.go("chase")
	foe.t = -99.0
	return foe


# The flame far away from me on the floor.
func _far() -> void:
	world.flame.state = Flame.LYING
	world.flame.pos = hero.pos + Vector2(330, 0)
	world.flame.far = 1.0


func _blow(kind := "husk") -> Array:
	var foe := _foe(hero.pos + Vector2(44, 0), kind)
	hero.swing = 2
	hero.swing_dir = 0.0
	hero._strike(world, Hero.HEAVY)
	var out := [foe.max_hp - foe.hp, foe.state == "reel"]
	world.foes.erase(foe)
	return out


# In the dark a blade keeps its warmth for two seconds. Then it only shoves, until light falls on it.
func _cools() -> void:
	_alone()
	check.call(_blow() == [Hero.HEAVY[4], true], "a blade in the light does not bite")
	_far()
	_go(int(Hero.WARM * 60.0) - 6)
	check.call(_blow() == [Hero.HEAVY[4], true] and not _names().has("cooled"), "a blade cools before two seconds")
	_go(24)
	check.call(_blow() == [Hero.COLD_WOUND, false] and _names().count("cooled") == 1, "after two seconds in the dark a blade does %s" % [_blow()])
	hero.pos = world.flame.pos + Vector2(-Cast.EMBER + 12.0, 0)
	_go(8)
	check.call(_blow() == [Hero.HEAVY[4], true] and _names().has("heated"), "light does not warm a blade at once")


# Any light will do: a coal, a pool of pitch, a candle's, a friend's.
func _lights() -> void:
	for what: String in ["coal", "pitch", "friend", "shroud", "hot", "edge"]:
		_alone(2 if what == "friend" else 1)
		_far()
		match what:
			"coal":
				Blaze.lay(world, hero.pos, 9.0, 135.0, false, 0)
			"pitch":
				Feeds.pool(world, hero.pos, Feeds.POOL[0], 5.0, 0)
			"friend":
				world.flame.take(world, world.heroes[1])
				world.heroes[1].pos = hero.pos + Vector2(120, 0)
			"shroud":
				hero.relics.append(Relics.SHROUD)
			"hot":
				hero.hot_t = 9.0
			"edge":
				hero.edge_t = 9.0
		_go(180)
		check.call(hero.warm > 0.0 and not _names().has("cooled"), "a blade goes cold in spite of %s" % what)


# What can only be struck in the dark does not mind a cold blade.
func _minds() -> void:
	_alone()
	_far()
	_go(140)
	check.call(_blow("warden")[0] == Hero.HEAVY[4], "stone minds a cold blade")


# At my feet a puff, from afar a burst that fells and reaches wide. The marker is the truth.
func _harder() -> void:
	var before := -1
	for gap: float in [30.0, 120.0, 240.0, 335.0]:
		_alone()
		var at := hero.pos + Vector2(gap, 0)
		var foe := _foe(at + Vector2(0, 32))
		# rooted to the spot
		foe.go("reel")
		foe.t = -99.0
		var said := Cast.falls(world, hero.pos, at)
		_go(1, _pad(at, Pad.THROW))
		_go(44)
		var wound := foe.max_hp - foe.hp
		check.call((foe.t > -90.0 or foe.hp <= 0) == (gap > 60.0), "a throw of %.0f staggers nobody, or one at my feet does" % gap)
		check.call(world.flame.state == Flame.LYING and world.flame.pos.distance_to(said) < 3.0, "a throw of %.0f falls elsewhere than was drawn" % gap)
		check.call(wound > before or wound == 0 and gap < 60.0, "a throw of %.0f wounds for %d, a nearer one for %d" % [gap, wound, before])
		check.call(gap > 60.0 or wound == 0, "a throw at my feet wounds")
		check.call(gap < 320.0 or foe.hp <= 0, "the furthest throw leaves a husk %d lives" % foe.hp)
		before = wound
	check.call(Cast.reach(1.0) > Cast.reach(0.0) * 2.0, "a far throw reaches hardly wider")
	# a wall ends it, and with it its strength
	_alone()
	hero.pos = Vector2(world.dungeon.rooms[1].area().position.x + 90.0, hero.pos.y)
	var short := Cast.falls(world, hero.pos, hero.pos + Vector2(-350, 0))
	check.call(short.distance_to(hero.pos) < 100.0, "a throw at a wall is drawn behind it")


# The fire is shared out: all are thrown and staggered, but only the nearest gets all of it. Lightning is not shared.
func _shares() -> void:
	for fed: String in ["", Feeds.THUNDER]:
		_alone()
		if fed != "":
			world.flame.fed.assign([fed])
		var at := hero.pos + Vector2(330, 0)
		var foes: Array[Foe] = []
		for off: Vector2 in [Vector2(0, 30), Vector2(10, -44), Vector2(20, 58), Vector2(-10, -74)]:
			var foe := _foe(at + off)
			foe.max_hp = 40
			foe.hp = 40
			foe.go("reel")
			foe.t = -99.0
			foes.append(foe)
		_go(1, _pad(at, Pad.THROW))
		_go(38 if fed == "" else 160)
		var wounds := foes.map(func(foe: Foe) -> int: return 40 - foe.hp)
		check.call(foes.all(func(foe: Foe) -> bool: return foe.t > -90.0), "a full throw leaves some of them standing")
		if fed == "":
			check.call(wounds[0] == 14 and wounds[1] == 10 and wounds[2] == 7 and wounds[3] == 5, "the fire is shared out as %s" % [wounds])
		else:
			check.call(wounds.all(func(one: int) -> bool: return one == wounds[0]) and wounds[0] * 4 > 36, "lightning strikes them as %s" % [wounds])


# It comes down where the marker is, whatever the wind does. Whoever runs into the last part of its way stops it, but not
# somebody beside me.
func _lands_true() -> void:
	world = World.new(9, 1, 1, Place.BELLOWS)
	world.foes.clear()
	hero = world.heroes[0]
	while not Wind.blows(world):
		_go(1)
	var said := Cast.falls(world, hero.pos, hero.pos + Vector2(200, 0))
	world.flame.throw(world, hero, hero.pos + Vector2(200, 0))
	while world.flame.state == Flame.FLYING:
		_go(1)
	check.call(world.flame.pos.distance_to(said) < 12.0, "the wind carries a throw %.0f px off its marker" % world.flame.pos.distance_to(said))
	for case: Array in [[250.0, true], [60.0, false]]:
		_alone()
		var foe := _foe(hero.pos + Vector2(case[0], 0))
		foe.go("reel")
		foe.t = -99.0
		_go(1, _pad(hero.pos + Vector2(330, 0), Pad.THROW))
		_go(32)
		check.call((world.flame.pos.x - hero.pos.x < 270.0) == case[1] and (foe.hp <= 0) == case[1], "a husk %.0f px off, a throw of 330 lands at %.0f" % [case[0], world.flame.pos.x - hero.pos.x])


# From near by it wounds little, but it throws them back, also whoever stands between the flame and me, and it can't be had again
# at once.
func _close_by() -> void:
	_alone()
	var foes: Array[Foe] = [_foe(hero.pos + Vector2(95, 0)), _foe(hero.pos + Vector2(150, 25))]
	for foe in foes:
		foe.go("reel")
		foe.t = -99.0
	var at := hero.pos + Vector2(140, 0)
	var was := foes.map(func(foe: Foe) -> float: return foe.pos.distance_to(hero.pos))
	_go(1, _pad(at, Pad.THROW))
	_go(20, _pad(at, Pad.THROW))
	check.call(not world.flame.in_hand(hero) and world.flame.state == Flame.LYING, "a flame that has just come down can be had at once")
	_go(8)
	for i in 2:
		check.call(foes[i].hp < foes[i].max_hp and foes[i].hp > 8 and foes[i].t > -90.0 and foes[i].pos.distance_to(hero.pos) > was[i] + 18.0,
			"a throw from close by leaves a husk %d lives, %.0f px further off" % [foes[i].hp, foes[i].pos.distance_to(hero.pos) - was[i]])


# It can be found, but one stands in the dark.
func _ember() -> void:
	_alone()
	var held := world.flame.radius()
	_go(1, _pad(hero.pos + Vector2(300, 0), Pad.THROW))
	_go(20)
	check.call(world.flame.state == Flame.FLYING and world.flame.radius() < held * 0.7 and not world.is_lit(hero.pos), "the light does not leave with the flame")
	_go(30)
	check.call(is_equal_approx(world.flame.radius(), Cast.EMBER) and not hero.lit, "an ember lights %.0f px" % world.flame.radius())
	world.flame.nest = true
	check.call(is_equal_approx(world.flame.radius(), lerpf(Flame.SMALL, Flame.LARGE, sqrt(world.flame.fuel / Flame.FULL))), "a flame in a bowl is only an ember")


# One has to go there, with either button. The further it lay, the wider they are thrown back, and hardly wounded.
func _fetch() -> void:
	for button: int in [Pad.THROW, Pad.USE]:
		for power: float in [0.0, 1.0]:
			_alone()
			_far()
			world.flame.far = power
			hero.pos = world.flame.pos + Vector2(-Hero.GRAB + 4.0, 0)
			var foe := _foe(hero.pos + Vector2(0, -75))
			var from := foe.pos
			world.events.clear()
			_go(2, _pad(hero.pos, button))
			check.call(world.flame.state == Flame.JUMPING, "the flame does not jump to the hand")
			_go(28)
			check.call(world.flame.in_hand(hero) and world.flame.radius() > 200.0, "the flame can't be taken")
			check.call(_names().has("opens") == (power > 0.0) and (foe.pos.distance_to(from) > 45.0) == (power > 0.0), "the light that comes back (%.0f) throws a husk %.0f px" % [power, foe.pos.distance_to(from)])
			check.call(foe.max_hp - foe.hp <= Cast.OPEN_WOUND and (foe.state == "reel") == (power > 0.0), "it wounds for %d, %s" % [foe.max_hp - foe.hp, foe.state])


# One tap on the way there is enough: the hand stays out, nothing is said, and nothing else is kept from happening.
func _hand() -> void:
	for button: int in [Pad.THROW, Pad.USE]:
		_alone()
		_far()
		hero.pos = world.flame.pos + Vector2(-250, 0)
		var pad := _pad(world.flame.pos, button)
		pad.move = Vector2.RIGHT
		_go(1, pad)
		pad = _pad(world.flame.pos)
		pad.move = Vector2.RIGHT
		_go(20, pad)
		check.call(hero.reach_t > 0.0 and world.flame.state == Flame.LYING and not _names().has("far"), "a hand is not held out, or words come: %s" % [_names()])
		_go(50, pad)
		check.call(world.flame.in_hand(hero) and hero.reach_t == 0.0, "a hand held out does not take the flame")
	# a tap that nothing comes of ends by itself, and does not outlast the flame
	_alone()
	_far()
	hero.pos = world.flame.pos + Vector2(-200, 0)
	_go(1)
	_go(1, _pad(hero.pos, Pad.THROW))
	var pad := _pad(hero.pos + Vector2(50, 0), Pad.STRIKE)
	_go(3, pad)
	check.call(hero.swing == 2 and hero.reach_t > 0.0, "a hand that is out keeps me from striking")
	_go(int(Hero.HOLDS * 60.0))
	check.call(hero.reach_t == 0.0 and world.flame.state == Flame.LYING, "the hand stays out for ever")
	# whoever hammers the button does not throw it away with the same hand, and a moment later they can
	_alone()
	_far()
	hero.pos = world.flame.pos + Vector2(-60, 0)
	for i in 4:
		_go(2, _pad(hero.pos + Vector2(200, 0), Pad.THROW))
		_go(2)
	check.call(world.flame.in_hand(hero), "hammering throws it away again")
	_go(8)
	_go(2, _pad(hero.pos + Vector2(200, 0), Pad.THROW))
	check.call(world.flame.state == Flame.FLYING, "a throw right after is blocked")
	# too far off, and only then, it is said
	_alone()
	_far()
	hero.pos = world.flame.pos + Vector2(-Hero.REACHES - 30.0, 0)
	_go(2, _pad(hero.pos, Pad.THROW))
	check.call(hero.reach_t == 0.0 and _names().has("far"), "from too far off nothing is said")


# A tap that is over before anybody looks still reaches one pad, two taps reach two, and none lasts.
func _latch() -> void:
	var latch := Latch.new()
	latch.press(Pad.THROW)
	check.call(latch.carry(0) == Pad.THROW and latch.carry(0) == 0, "a short tap is lost, or stays")
	check.call(latch.carry(Pad.STRIKE) == Pad.STRIKE and latch.carry(Pad.STRIKE) == Pad.STRIKE, "a held button is let go")
	latch.press(Pad.STRIKE)
	check.call(latch.carry(Pad.STRIKE) == 0 and latch.carry(Pad.STRIKE) == Pad.STRIKE, "pressed anew between two pads, it looks held")


# Down at the feet, up, and down again: no wound, no stagger.
func _no_cheat() -> void:
	_alone()
	var foe := _foe(hero.pos + Vector2(40, 30))
	for i in 5:
		_go(1, _pad(hero.pos + Vector2(20, 0), Pad.THROW))
		_go(24)
		_go(1, _pad(hero.pos + Vector2(20, 0), Pad.THROW))
		_go(20)
	check.call(foe.hp == foe.max_hp and foe.state != "reel" and not _names().has("opens"), "throwing at my own feet pays: %d, %s" % [foe.hp, foe.state])


# A flame that comes down by a friend has no price: they take it, and it opens for them.
func _friend() -> void:
	_alone(2)
	var friend := world.heroes[1]
	var at := hero.pos + Vector2(320, 0)
	friend.pos = at + Vector2(0, 100)
	_go(1, _pad(at, Pad.THROW))
	_go(55)
	friend.pos = world.flame.pos + Vector2(0, 40)
	var foe := _foe(friend.pos + Vector2(60, 0))
	var pads: Array[Pad] = [Pad.new(), _pad(world.flame.pos, Pad.THROW)]
	for i in 9:
		world.step(pads)
	check.call(world.flame.in_hand(friend) and _names().has("opens") and foe.state == "reel", "a friend picks it up and nothing opens")


# The Homing Wick has to wait for a breath.
func _recall() -> void:
	_alone()
	hero.relics.append(Relics.RETURN)
	_far()
	world.flame.t = 0.0
	_go(2, _pad(hero.pos, Pad.THROW))
	check.call(world.flame.state == Flame.LYING, "the flame is called back at once")
	_go(int(Flame.RECALL * 60.0))
	_go(1, _pad(hero.pos, Pad.THROW))
	check.call(world.flame.state == Flame.RETURNING, "the flame can't be called back")


# In the dark husks run and hold back less.
func _bold() -> void:
	var near: Array[int] = []
	var first: Array[float] = []
	for dark: bool in [false, true]:
		_alone()
		if dark:
			_far()
			world.flame.pos = world.dungeon.rooms[0].center()
		for i in 5:
			var husk := world.spawn("husk", hero.pos + Vector2(230 + 20 * i, -70 + 35 * i), 1)
			husk.awake = true
			husk.go("chase")
		var struck := {}
		var at := 0.0
		for i in 150:
			_go(1)
			for foe in world.foes:
				if foe.state == "windup":
					struck[foe.id] = true
					at = i / 60.0 if at == 0.0 else at
		near.append(struck.size())
		first.append(at)
	check.call(near[1] > near[0] and first[1] > 0.0 and first[1] < 2.0, "after a throw %d husks strike instead of %d, the first after %.1f s" % [near[1], near[0], first[1]])


# Husks follow nobody into the light of a brazier: they keep away from the door, can't be struck from inside, and come again
# as soon as I step out. One that is in there already runs back out.
func _shelter() -> void:
	world = World.new(6)
	Debug.enter(world, world.dungeon.rooms[1], Packs.HUDDLE)
	world.god = true
	hero = world.heroes[0]
	var lit := world.dungeon.rooms[0]
	var own := world.dungeon.rooms[1]
	hero.pos = own.entry + own.entry.direction_to(own.center()) * 90.0
	var husks := world.foes.filter(func(foe: Foe) -> bool: return foe.room == 1)
	for foe: Foe in husks:
		foe.awake = true
		foe.go("chase")
	husks[0].pos = lit.center()
	_go(50)
	# just inside the lit room, as near to them as one can be there
	var way := lit.center().direction_to(own.entry)
	var step := own.entry
	while world.dungeon.room_at(step) != lit or world.dungeon.is_solid(step):
		step -= way * 6.0
	hero.pos = step
	_go(280)
	var hits := world.events.filter(func(e: Dictionary) -> bool: return e.name == "hurt").size()
	for foe: Foe in husks:
		check.call(world.dungeon.room_at(foe.pos) == own and (foe.pos.distance_to(hero.pos) > 150.0 or not world.dungeon.clear_line(foe.pos, hero.pos)) and own.from_entry(foe.pos) > 120.0, "a husk stands %.0f px from a hero in the light, %.0f from the door, %s" % [foe.pos.distance_to(hero.pos), own.from_entry(foe.pos), foe.state])
	world.events.clear()
	for i in 12:
		_go(20, _pad(own.entry, Pad.STRIKE))
	check.call(not _names().has("hit") and not _names().has("hurt"), "they can be struck from inside, or strike in there: %s" % [_names()])
	hero.pos = own.entry + own.entry.direction_to(own.center()) * 20.0
	world.events.clear()
	var first := 0
	for i in 200:
		_go(1)
		if first == 0 and _names().has("claw"):
			first = i
	check.call(first > 40, "whoever steps out is pinned, or left alone: %d" % first)


# With nothing there to use, E does nothing.
func _nothing() -> void:
	_alone()
	_go(2, _pad(hero.pos, Pad.USE))
	check.call(world.flame.in_hand(hero) and world.events.is_empty(), "E does something: %s" % [_names()])
