class_name Tips
extends RefCounted
# Says each thing once, at the moment it matters, until the player has done it.

const FOES := {
	"shade": "In the dark it has no body.  Strike it in the light.",
	"warden": "Light turns it to stone, and its bowl stays cold.  Break it in the dark.",
	"snuffer": "It drinks out of your hand.  Into a flame that stands on the floor it flies, and burns.",
	"daw": "It plucks a thrown flame out of the air.  Keep yours in your hand, or strike the thief.",
	"drinker": "It is thirsty.  Leave the flame lying, then strike its open heart.",
	"dusk": "Two of them.  Dusk bleeds only in light, Glare only in the dark.",
	"glare": "Two of them.  Dusk bleeds only in light, Glare only in the dark.",
	"bell": "Only fire opens it.  Carry the flame to all four candles.",
}
# floors whose law is worth a word when it first bites
const LAWS := {
	"hiss": "Water drowns a lying flame.  Set it down on stone.",
	"breath": "Wind is coming.  A lying flame will roll with it, through whatever stands there.",
	"ignite": "Brush burns whoever stands in it.",
	"lure": "They run to stamp it out.  Strike them, or snatch it from under the foot.",
	"gutter": "A flame on the floor dies, and your blade grows cold.  Pick it up.",
	"snatch": "The dark took the flame.  Get it back.",
	"char": "Left alone, the flame burns down its wick.  It can't grow past that.",
	"hands": "Too long in the same hands, the flame burns down its wick.  Throw it to your friend.",
}

# what the player has learned, kept in the save
var known: Array = []
var text := ""
var alpha := 0.0
var _next := ""
var _foe := ""
var _foe_t := 0.0
var _law := ""
var _law_t := 0.0
var _glad_t := 0.0
# the way back, once the wick has burnt
var _mend_t := 0.0
var _weak_t := 0
var _friend_t := 0
var _turns := 0


func learn(what: String) -> void:
	if not known.has(what):
		known.append(what)


func hear(e: Dictionary, world: World, my_id: int) -> void:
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
		"wake":
			if FOES.has(e.kind) and not known.has(e.kind):
				_foe = e.kind
				_foe_t = 7.0
				learn(e.kind)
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
	_foe_t -= dt
	_law_t -= dt
	_glad_t -= dt
	if _law_t <= 0.0:
		_mend_t -= dt
	_next = _choose(world, hero)
	if _next != text:
		alpha = move_toward(alpha, 0.0, dt * 5.0)
		if alpha == 0.0:
			text = _next
	elif text != "":
		alpha = move_toward(alpha, 1.0, dt * 4.0)


func _choose(world: World, hero: Hero) -> String:
	var flame := world.flame
	if world.over != "":
		return ""
	if hero.down and Bond.party(world):
		return _lying(world, hero)
	if hero.down:
		return "The flame lifts you up" if hero.rise > 0.0 else "Too far from the light"
	var fallen := world.here.filter(func(one: Hero) -> bool: return one.down)
	if not fallen.is_empty() and flame.burning:
		var tip := _for_the_fallen(world, hero, fallen[0])
		if tip != "":
			return tip
	if not flame.burning:
		return "The flame is out, and the cold bites.  Carry it to a burning brazier, quick"
	if not known.has("rift"):
		var split := world.dungeon.room_at(hero.pos)
		if split != null and split.task == Tasks.RIFT and not split.lit:
			return _rift(world, hero, split)
	if world.stairs_open and not known.has("stairs"):
		return "Carry the flame down the stairs" if world.ways.is_empty() else "Two ways down.  Who carries the flame chooses."
	if _glad_t > 0.0 and Bond.party(world):
		return "The flame wants fresh hands.  Throw it to your friend:  it warms you both" if flame.in_hand(hero) else "The flame wants your hands.  Right click  call for it"
	if _foe_t > 0.0:
		return FOES[_foe]
	if _law_t > 0.0:
		return LAWS[_law]
	if _mend_t > 0.0 and flame.wick < Flame.FULL:
		return "Your friend's hands mend the wick.  Throw them the flame when it longs for them." if Bond.party(world) else "What you kill with the flame in your hand mends the wick.  So do the stairs."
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
		return "Right click  throw the flame, strike with both hands, take it back"
	if Bond.party(world) and known.has("strike"):
		var near := world.here.any(func(one: Hero) -> bool: return one != hero and not one.down and one.pos.distance_to(hero.pos) < Bond.REACH)
		if fighting and near and flame.in_hand(hero) and not known.has("pass"):
			return "Right click on your friend  throw them the flame.  It burns all between you."
		if fighting and with_friend and not known.has("beckon"):
			return "You have both hands free:  hit hard.   Right click  call for the flame"
	if world.gift_for(hero) != null and not known.has("relic"):
		return "Choose one relic"
	var boss_near := world.boss != null and world.boss.awake
	if flame.state == Flame.LYING and not flame.nest and not boss_near and not known.has("take") and known.has("throw"):
		return "Right click near the flame  take it back"
	if fighting and not known.has("set") and known.has("take") and flame.in_hand(hero) and not hero.relics.has(Relics.ORBIT):
		return "E  set the flame down for two heavy blows.  Then back into your hand"
	if fighting and not known.has("dash"):
		return "Space  dash through a blow"
	var room := world.dungeon.room_at(hero.pos)
	if room != null and not room.lit and room.task == Tasks.VIGIL and not known.has("bowl"):
		return "E at the bowl  lay the flame in it, and guard it" if flame.in_hand(hero) else "The flame has to lie in this bowl.  Guard it."
	if room != null and not room.lit and room.task == Tasks.CANDLES and not known.has("candles"):
		return "Bring the flame past every candle.  All must burn at once."
	for door in world.dungeon.doors:
		if door.toll and not door.open and not known.has("toll") and world.dungeon.rooms[door.a].lit and flame.in_hand(hero) and hero.pos.distance_to(Dungeon.gate(door)) < 170.0:
			return "A sealed door.  It drinks a fifth of the flame."
	if not known.has("light2") and not with_friend and world.dungeon.room_at(hero.pos) != null and not world.dungeon.room_at(hero.pos).lit:
		return "Keep the flame at the brazier until it catches"
	return ""


# What I can do for someone who lies on the floor.
func _for_the_fallen(world: World, hero: Hero, friend: Hero) -> String:
	var flame := world.flame
	if not Bond.can_lift(world):
		return "Your friend has fallen, but the flame is too weak.  Feed it: kills, or a new brazier."
	if known.has("lift"):
		return ""
	if flame.in_hand(hero):
		if friend.rise > 0.0:
			return "Stay close.  They are getting up."
		return "Your friend has fallen.  Right click on them  throw the flame, or bring it close"
	return "Your friend has fallen.  Take the flame to them" if Bond.bearer(world) == null else ""


# What I can do while I lie there.
func _lying(world: World, hero: Hero) -> String:
	if hero.rise > 0.0:
		return "The flame lifts you up"
	if not Bond.can_lift(world):
		return "The flame is too weak to lift you.  Kills and braziers feed it."
	if not known.has("beckon2"):
		return "You have fallen.   W A S D  crawl to the light    Right click  call your friend"
	if world.is_lit(hero.pos):
		return "The light keeps the cold away.  Your friend can lift you, or throw you the flame"
	return "When the ring runs out, the cold takes a life for good.  Crawl to the light" if hero.max_hp > Bond.LEAST else "Crawl to the light.  Your friend can lift you"


# In a room with a rift: what I can do right now. The same signs are on the plates.
func _rift(world: World, hero: Hero, room: Room) -> String:
	var flame := world.flame
	var bearer := flame.in_hand(hero)
	var friend := world.here.any(func(one: Hero) -> bool: return one != hero and not one.down and world.dungeon.room_at(one.pos) == room)
	if room.turning > 0.0 or room.turns > 0 and Rift.warmth(world, room) == 0.0 and room.bank(flame.pos) != room.sun:
		if bearer:
			return "The plates change places.  Throw the flame over the rift"
		return "The plates change places.  The flame has to come to you" if friend else "The plates change places.  Fetch the flame, and throw it over the rift"
	if Rift.warmth(world, room) > 0.0:
		if Rift.watcher(world, room) != null:
			return "Hold both plates"
		return "The other plate wants somebody with empty hands" if bearer else "Stand on the cold plate, over the rift"
	if bearer:
		return "One plate wants the flame, the other a friend with empty hands" if friend else "Set the flame on the burning sign, then run round to the other plate"
	return "Stand on the cold plate, over the rift.  Your friend brings the flame to the other" if friend else ""
