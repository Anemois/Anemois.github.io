class_name BotRift
extends RefCounted
# How a bot does a room with a rift: with a friend each takes a bank, alone it runs round.


static func plays(world: World, hero: Hero, room: Room) -> bool:
	return room != null and room.task == Tasks.RIFT and not room.lit and world.flame.burning and world.dungeon.room_at(hero.pos) == room


# Presses what is to be pressed and says where to stand.
static func play(world: World, bot: Bot, room: Room, pad: Pad, beat: bool) -> Vector2:
	pad.buttons = 0
	var to := _place(world, bot, room, pad, beat)
	if pad.buttons != 0:
		return to
	var hero := bot.hero
	var foe := _near(world, hero)
	if foe != null:
		pad.aim = foe.pos
		if beat:
			pad.buttons |= Pad.STRIKE
	return to


static func _place(world: World, bot: Bot, room: Room, pad: Pad, beat: bool) -> Vector2:
	var hero := bot.hero
	var flame := world.flame
	# where it will be, once they have turned
	var now := room.sun if room.turning <= 0.0 else 1 - room.sun
	var sun := room.plates[now]
	var moon := room.plates[1 - now]
	var there := room.bank(hero.pos) == now
	var friend: Hero = null if bot.lonely else _friend(world, hero, room)
	if flame.state in [Flame.HELD, Flame.ORBIT] and flame.holder == hero.id:
		if there:
			if friend == null and hero.pos.distance_to(sun) < 14.0 and beat:
				if hero.relics.has(Relics.ORBIT):
					pad.aim = hero.pos + Vector2(6, 0)
					pad.buttons = Pad.THROW
				else:
					pad.buttons = Pad.USE
			return sun
		if friend != null and room.bank(friend.pos) == now:
			if beat and friend.pos.distance_to(sun) < 70.0 and Bond.target(world, hero, friend.pos) == friend and room.turning < 0.5:
				pad.aim = friend.pos
				pad.buttons = Pad.THROW
			return moon
		if friend == null:
			# over it goes, from the lip
			var lip := Vector2(room.center().x + signf(moon.x - sun.x) * 140.0, sun.y)
			if beat and hero.pos.distance_to(sun) < Flame.RANGE + 25.0:
				pad.aim = sun
				pad.buttons = Pad.THROW
			return lip
		return sun
	if flame.state == Flame.LYING:
		var lies := flame.pos.distance_to(sun) < Rift.PLATE
		var near := room.bank(flame.pos) == room.bank(hero.pos)
		# with a friend about, whoever is on its bank picks it up
		if friend == null and not lies or friend != null and (near or room.bank(friend.pos) != room.bank(flame.pos) and hero.id < friend.id):
			if flame.thief < 0 and hero.pos.distance_to(flame.pos) < 60.0 and beat:
				pad.aim = flame.pos
				pad.buttons = Pad.THROW
			return flame.pos
		return moon
	if flame.lock == hero.id and flame.state == Flame.FLYING:
		return hero.pos
	# a friend has it over there, and it is wanted here
	if there and friend != null and room.bank(flame.pos) != now:
		return sun
	return moon


static func _friend(world: World, hero: Hero, room: Room) -> Hero:
	for one in world.here:
		if one != hero and not one.down and world.dungeon.room_at(one.pos) == room:
			return one
	return null


static func _near(world: World, hero: Hero) -> Foe:
	var best: Foe = null
	var least := 84.0
	for foe in world.foes:
		var gap := foe.pos.distance_to(hero.pos) - foe.radius
		if foe.hp > 0 and foe.awake and gap < least and (foe.kind != "shade" or foe.lit) and world.dungeon.clear_line(hero.pos, foe.pos):
			least = gap
			best = foe
	return best
