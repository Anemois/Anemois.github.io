class_name Tips
extends RefCounted
# Says one thing at a time, about what is on the screen right now, until the player has read it or done it.

const FOES := {
	"husk": "It leans back before it strikes.  Step away then.",
	"shade": "No body in the dark.  Strike it in the light.",
	"warden": "Light turns it to stone.  Break it in the dark.",
	"snuffer": "Moths drink the flame.  Set it down, and they burn.",
	"daw": "It steals a thrown flame.  Strike the thief.",
	"drinker": "Leave the flame lying, then strike its open heart.",
	"dusk": "Dusk bleeds only in light, Glare only in the dark.",
	"glare": "Dusk bleeds only in light, Glare only in the dark.",
	"bell": "Only fire opens it.  Light all four candles.",
}
# what avoids exactly the blow that somebody keeps taking
const BLOWS := {
	"husk": "Arm back means a blow.  Step away from it.",
	"shade": "Its eyes flare, then it leaps.  Step aside.",
	"warden": "Walk out of the circle before the arm falls.",
}
const MANY := "Too many at once.  Back into the doorway."
# floors whose law is worth a word when it first bites
const LAWS := {
	"hiss": "Water drowns a lying flame.  Set it on stone.",
	"breath": "Wind is coming.  A lying flame will roll with it.",
	"ignite": "Brush burns whoever stands in it.",
	"lure": "They run to stamp it out.  Snatch it away.",
	"gutter": "A flame on the floor dies.  Pick it up.",
	"snatch": "The dark took the flame.  Get it back.",
	"char": "Left alone, the flame burns down its wick.",
	"hands": "In tired hands the wick burns.  Throw your friend the flame.",
}
# a line about a foe counts as read after so many seconds, and leaves again
const READ := 3.0
# this many blows of one kind within so many seconds are a habit
const HABIT := 2
const MEMORY := 25.0

# what the player has learned, kept in the save
var known: Array = []
var text := ""
var alpha := 0.0
var _next := ""
# the part of the world that is on the screen, for a hud. Without one: what is there for sure around the hero.
var view := Rect2()
# what the last run taught (lesson.gd): said once more when that danger is back
var lesson := ""
# the kind of foe spoken of, and how long each line has been read
var _foe := ""
var _read := {}
# the last blows I took: [by, when], and what they earned me
var _blows: Array[Array] = []
var _blow := ""
var _blow_t := 0.0
var _lesson_t := 0.0
# the dark has just noticed the fire in the rift
var _woken_t := 0.0
var _said := ""
var _law := ""
var _law_t := 0.0
var _glad_t := 0.0
# the way back, once the wick has burnt
var _mend_t := 0.0
var _weak_t := 0
var _friend_t := 0
var _feeds := FeedTips.new()
var _turns := 0


func learn(what: String) -> void:
	if not known.has(what):
		known.append(what)


func hear(e: Dictionary, world: World, my_id: int) -> void:
	_feeds.hear(e, self, my_id)
	match e.name:
		"take":
			if e.get("caught", false):
				learn("pass" if e.id != my_id else "caught")
			if e.id == my_id:
				learn("take")
		"saved", "lifted":
			learn("lift")
		"beckon":
			if e.id == my_id:
				learn("beckon")
				if world.heroes[my_id].down:
					learn("beckon2")
		"hit":
			if e.get("by", -1) == my_id:
				learn("strike")
		"throw":
			if e.id == my_id:
				learn("throw")
		"set":
			if e.id == my_id:
				learn("set")
		"dash":
			if e.id == my_id and known.has("strike"):
				learn("dash")
		"kill":
			# whoever fells one knows how
			if e.get("by", -1) == my_id and FOES.has(e.kind) and _read.get(e.kind, 0.0) > 0.0:
				learn(e.kind)
		"hurt":
			if e.id == my_id:
				_took(e.by, world, my_id)
		"held":
			if e.id == my_id:
				learn("grip")
		"yearn":
			_glad_t = 5.0 if not known.has("glad") else 0.0
		"glad":
			learn("glad")
			_glad_t = 0.0
		"regrow":
			if e.why == "pass" or not Bond.party(world):
				_mend_t = 0.0
		"hiss", "breath", "ignite", "snatch", "lure", "gutter", "char":
			var what: String = "hands" if e.get("why", "") == "hands" else e.name
			if e.name == "char" and not known.has("char") and not known.has("hands"):
				_mend_t = 7.0
			if not known.has(what):
				_law = what
				_law_t = 6.0
				learn(what)
		"woken":
			_woken_t = 3.5
		"shut":
			learn("fork")
		"vigil":
			learn("bowl")
		"turned":
			_turns += 1
			if _turns > 1:
				learn("rift")
		"candle":
			if e.n > 1:
				learn("candles")
		"door":
			if e.get("toll", false):
				learn("toll")
		"relic":
			if e.id == my_id:
				learn("relic")
		"lit":
			learn("light" if e.room == 0 else "light2")
		"floor":
			if world.depth > 1:
				learn("stairs")


func advance(world: World, hero: Hero, dt: float) -> void:
	_blow_t -= dt
	_lesson_t -= dt
	_woken_t -= dt
	_law_t -= dt
	_glad_t -= dt
	if _law_t <= 0.0:
		_mend_t -= dt
	_next = _choose(world, hero)
	if text != "" and _next != text and _of_foes(text) != "" and not _sees(world, hero, _of_foes(text)):
		# gone, and so is what there was to say about it
		alpha = 0.0
	if _next != text:
		alpha = move_toward(alpha, 0.0, dt * 5.0)
		if alpha == 0.0:
			text = _next
	elif text != "":
		alpha = move_toward(alpha, 1.0, dt * 4.0)
		if _foe != "" and text == FOES[_foe] and alpha > 0.9:
			_read[_foe] = _read.get(_foe, 0.0) + dt
			if _read[_foe] > READ:
				learn(_foe)


# The kind of foe that a line is about, or "".
static func _of_foes(line: String) -> String:
	for table: Dictionary in [FOES, BLOWS]:
		if table.find_key(line) != null:
			return table.find_key(line)
	return "husk" if line == MANY else ""


# A blow of a kind that keeps landing. The skilled never see these lines.
func _took(by: String, world: World, my_id: int) -> void:
	_blows.append([by, world.time])
	_blows = _blows.filter(func(one: Array) -> bool: return absf(world.time - one[1]) < MEMORY)
	var same := _blows.filter(func(one: Array) -> bool: return one[0] == by).size()
	if same < HABIT or not BLOWS.has(by):
		return
	# first how to avoid the blow, and when that does not help, where to stand
	_blow = MANY if by == "husk" and _crowd(world, world.heroes[my_id]) >= 3 and same % 2 == 1 else by
	_blow_t = 5.0


func _crowd(world: World, hero: Hero) -> int:
	return world.foes.filter(func(foe: Foe) -> bool: return foe.kind == "husk" and foe.awake and foe.hp > 0 and foe.pos.distance_to(hero.pos) < Lesson.NEAR).size()


# Is one of them awake and on the screen?
func _sees(world: World, hero: Hero, kind: String) -> bool:
	return _pressing(world, hero, [kind]) != ""


func _screen(hero: Hero) -> Rect2:
	return view if view.has_area() else Rect2(hero.pos - Vector2(395, 175), Vector2(790, 350))


# Which of these kinds on the screen matters most now: one that is about to strike, or else the nearest.
func _pressing(world: World, hero: Hero, kinds: Array) -> String:
	var frame := _screen(hero)
	var best := ""
	var least := INF
	for foe in world.foes:
		if foe.hp <= 0 or not foe.awake or not kinds.has(foe.kind) or not frame.has_point(foe.pos):
			continue
		if not Eyes.open(world, foe, hero) and not world.bosses.has(foe):
			continue
		var gap := foe.pos.distance_to(hero.pos) - (150.0 if foe.state in ["windup", "cry", "dive", "drink"] else 0.0) - (60.0 if foe.kind == _foe else 0.0)
		if gap < least:
			least = gap
			best = foe.kind
	return best


func _choose(world: World, hero: Hero) -> String:
	var flame := world.flame
	if world.over != "":
		return ""
	if hero.down and Bond.party(world):
		return _lying(world, hero)
	if hero.down:
		return _lying_alone(world, hero)
	var fallen := world.here.filter(func(one: Hero) -> bool: return one.down)
	if not fallen.is_empty() and flame.burning:
		var tip := _for_the_fallen(world, hero, fallen[0])
		if tip != "":
			return tip
	if not flame.burning:
		return "The flame is out.  Carry it to a burning bowl, quick."
	var split := world.dungeon.room_at(hero.pos)
	if split != null and split.task == Tasks.RIFT and not split.lit:
		var line := _in_rift(world, hero, split)
		if line != "":
			return line
	if world.stairs_open and not known.has("stairs"):
		return "Carry the flame down the stairs" if world.ways.is_empty() else "Two ways down.  Who carries the flame chooses."
	if _glad_t > 0.0 and Bond.party(world):
		return "The flame wants fresh hands.  Throw it to your friend:  it warms you both" if flame.in_hand(hero) else "The flame wants your hands.  Right click  call for it"
	_recall(world, hero)
	if _blow == MANY and _crowd(world, hero) < 3:
		_blow = "husk"
	if _blow_t > 0.0 and _sees(world, hero, "husk" if _blow == MANY else _blow):
		return MANY if _blow == MANY else BLOWS[_blow]
	if _lesson_t > 0.0:
		return _said
	var fed := _feeds.choose(world, hero, self)
	if fed != "":
		return fed
	# nobody can heed more than the first button at first
	if known.has("strike"):
		_foe = _pressing(world, hero, FOES.keys().filter(func(kind: String) -> bool: return not known.has(kind)))
		if _foe != "":
			return FOES[_foe]
	_foe = ""
	if _law_t > 0.0:
		return LAWS[_law]
	if _mend_t > 0.0 and flame.wick < Flame.FULL:
		return "Your friend's hands mend the wick.  Throw them the flame." if Bond.party(world) else "A kill with the flame in hand mends the wick."
	if flame.fuel < Flame.REVIVE and not known.has("weak2"):
		_weak_t += 1
		if _weak_t > 400:
			learn("weak2")
		return "The flame grows weak.  Kills feed it, new braziers fill it."
	var with_friend := flame.holder != hero.id and flame.state != Flame.LYING
	if with_friend and not known.has("friend"):
		_friend_t += 1
		if _friend_t > 400:
			learn("friend")
		return "W A S D  move.   Your friend carries the light.  Stay near it."
	# who joins later finds the first brazier burning
	if not known.has("light") and not with_friend and not world.dungeon.rooms[0].lit:
		return "W A S D  move.   Bring the flame to the cold brazier."
	var fighting := false
	for foe in world.foes:
		fighting = fighting or (foe.awake and foe.pos.distance_to(hero.pos) < 480.0)
	if fighting and not known.has("strike"):
		return "Left click  strike"
	if fighting and not known.has("throw") and flame.in_hand(hero):
		return "Right click  throw the flame, then strike with both hands"
	if Bond.party(world) and known.has("strike"):
		var near := world.here.any(func(one: Hero) -> bool: return one != hero and not one.down and one.pos.distance_to(hero.pos) < Bond.REACH)
		if fighting and near and flame.in_hand(hero) and not known.has("pass"):
			return "Right click on your friend  throw them the flame"
		if fighting and with_friend and not known.has("beckon"):
			return "Both hands free:  hit hard.   Right click  call the flame"
	if world.gift_for(hero) != null and not known.has("relic"):
		return "Choose one relic"
	var boss_near := world.boss != null and world.boss.awake
	if flame.state == Flame.LYING and not flame.nest and not boss_near and not known.has("take") and known.has("throw"):
		return "Right click near the flame  take it back"
	if fighting and not known.has("set") and known.has("take") and flame.in_hand(hero) and not hero.relics.has(Relics.ORBIT):
		return "E  set the flame down, strike twice, take it up"
	if fighting and not known.has("dash"):
		return "Space  dash through a blow"
	var room := split
	if room != null and not room.lit and room.task == Tasks.VIGIL and not known.has("bowl"):
		return "E at the bowl  lay the flame in it, and guard it" if flame.in_hand(hero) else "The flame has to lie in this bowl.  Guard it."
	if room != null and not room.lit and room.task == Tasks.CANDLES and not known.has("candles"):
		return "Bring the flame past every candle.  All must burn at once."
	if room != null and not fighting:
		for fork in world.dungeon.forks:
			if fork.state == Forks.WAITS and Forks.other_way(fork) == room.id:
				return "The flame went the other way.  Come out."
			if fork.state == Forks.OPEN and fork.from == room.id and room.lit and not known.has("fork"):
				return "Two doors, one choice:  what will it eat?"
	for door in world.dungeon.doors:
		if door.toll and not door.open and not known.has("toll") and world.dungeon.rooms[door.a].lit and flame.in_hand(hero) and hero.pos.distance_to(Dungeon.gate(door)) < 170.0:
			return "A sealed door.  It drinks a fifth of the flame."
	if not known.has("light2") and not with_friend and world.dungeon.room_at(hero.pos) != null and not world.dungeon.room_at(hero.pos).lit:
		return "Keep the flame at the brazier until it catches"
	return ""


# What the last run taught, now that its danger is back.
func _recall(world: World, hero: Hero) -> void:
	if lesson != "" and Lesson.SAID.has(lesson) and Lesson.looms(lesson, world, _screen(hero)):
		_lesson_t = 6.0
		_said = Lesson.SAID[lesson][1]
		lesson = ""


# What I can do for someone who lies on the floor.
func _for_the_fallen(world: World, hero: Hero, friend: Hero) -> String:
	var flame := world.flame
	if not Bond.can_lift(world):
		return "Your friend has fallen.  Kills feed the flame until it lifts."
	if known.has("lift"):
		return ""
	if flame.in_hand(hero):
		if friend.rise > 0.0:
			return "Stay close.  They are getting up."
		return "Right click on your fallen friend  throw them the flame"
	return "Your friend has fallen.  Take the flame to them" if Bond.bearer(world) == null else ""


# What I can do while I lie there with a friend.
func _lying(world: World, hero: Hero) -> String:
	if hero.rise > 0.0:
		return "The flame lifts you up"
	var near := Fallen.ankle(world, hero, hero.pos) != null
	if near and (not known.has("grip") or not Bond.can_lift(world)):
		return "Left click  hold its ankle, and your friend hits harder" if not known.has("grip") else "Too weak to lift you.  Left click  hold their ankles"
	if not Bond.can_lift(world):
		return "Too weak to lift you.  Kills and new bowls feed it."
	if not known.has("beckon2"):
		return "W A S D  crawl to the light    Right click  call your friend"
	if world.is_lit(hero.pos):
		return "Here the cold can't bite.  Your friend can lift you."
	return "The ring runs out.  Crawl to the light."


# And alone. There is always something to try.
func _lying_alone(world: World, hero: Hero) -> String:
	if hero.rise > 0.0:
		return "The flame lifts you up"
	var foe := Fallen.foe_near(world, hero)
	if Fallen.strong(world, hero) and (foe == null or Fallen.near_enough(world, hero)):
		return "W A S D  crawl to the flame.  Its light lifts you."
	if foe != null and foe.kind in ["shade", "warden"] and foe.lit != (foe.kind == "shade") and world.flame.burning:
		return "W A S D  crawl to the light, then strike" if foe.kind == "shade" else "Crawl out of the light, then strike its ankle"
	if foe != null:
		return "Left click  at its ankles.  A kill " + ("lights the flame." if not world.flame.burning else ("calls the flame." if Fallen.strong(world, hero) else "feeds the flame."))
	return "W A S D  crawl to a burning bowl"


# In a room with a rift. First what cannot wait, also for those who know it: a foe that comes at me, and what I do wrong.
func _in_rift(world: World, hero: Hero, room: Room) -> String:
	if lesson in ["rift", "embers"]:
		_recall(world, hero)
	if _lesson_t > 0.0 and _said in [Lesson.SAID.rift[1], Lesson.SAID.embers[1]]:
		return _said
	var stands := hero.pos.distance_to(Rift.sun(room)) < Rift.STAND or hero.pos.distance_to(Rift.moon(room)) < Rift.STAND
	if (stands or not known.has("rift")) and Rift.pressed(world, hero):
		return "Step off the plate and fight.  The fire waits." if stands else "Fight first.  The fire waits."
	if Rift.short_of(world, room, hero):
		return "One step more, onto the plate."
	if room.turning <= 0.0 and room.wrong != "" and room.wrong_t > Rift.TOLD:
		return _amiss(world, hero, room)
	if known.has("rift"):
		return ""
	if _woken_t > 0.0:
		return "The dark has seen the fire.  Foes will come."
	var line := _rift(world, hero, room)
	# it happened under their feet, and the arrows now run the other way
	return "The plates have swapped.  " + line if room.turns > 0 and room.since > 0.0 and room.since < Rift.GRACE and Rift.warmth(world, room) == 0.0 and line != "" else line


func _amiss(world: World, hero: Hero, room: Room) -> String:
	var mine := world.flame.in_hand(hero)
	match room.wrong:
		"beside":
			var near := not mine and hero.pos.distance_to(world.flame.pos) < Hero.GRAB
			return "Not there.  Right click  take it up again" if near else "Not there.  The flame must lie on orange."
		"cold":
			return "Blue wants empty hands.  Take the flame to orange." if mine or world.flame.state == Flame.LYING else "Blue wants empty hands:  yours."
		"bare":
			if hero.pos.distance_to(Rift.sun(room)) < Rift.STAND:
				return "Orange wants the flame.  Yours is the blue plate." if Bond.party(world) else "Orange wants the flame.  Bring it here."
			return "Bring the flame to orange." if mine else ""
	return ""


# What I can do right now. The same signs are on the plates, and the way to the next one lights up (view/rifts.gd).
func _rift(world: World, hero: Hero, room: Room) -> String:
	var flame := world.flame
	if room.turning > 0.0:
		return "The plates change places!"
	var bearer := flame.in_hand(hero)
	var friend := world.here.any(func(one: Hero) -> bool: return one != hero and not one.down and world.dungeon.room_at(one.pos) == room)
	var guard := Rift.watcher(world, room)
	var over := room.bank(hero.pos) != room.sun
	if Rift.warmth(world, room) > 0.0:
		if guard != null and guard != hero and not bearer and flame.state == Flame.LYING:
			return "Good.  Right click  hold it there yourself:  twice as fast"
		if guard != null:
			return "Stay.  The fire grows while you hold both."
		if bearer:
			return "Now a friend on the blue plate." if friend else "E  leave the flame here on orange"
		return "Now stand on the blue plate" if over else "Now run round to the blue plate"
	if bearer:
		if not over:
			return "Carry the flame onto the orange plate" if friend else "E on the orange plate  leave the flame there"
		return "Right click on your friend  throw the flame over" if friend else "Right click on the orange plate  throw the flame over"
	if flame.state == Flame.LYING:
		if room.bank(flame.pos) != room.bank(hero.pos):
			return "Stay.  The flame has to come over to you." if friend else "Run round and fetch the flame"
		return "Right click  take the flame" if hero.pos.distance_to(flame.pos) < Hero.GRAB + 40.0 else "Fetch the flame"
	if not friend or flame.state == Flame.FLYING:
		return ""
	return "Blue wants you, orange wants the flame" if over else ("The flame has to come over to you.  Right click  call it" if room.bank(flame.pos) != room.sun else "Run round to the blue plate")
