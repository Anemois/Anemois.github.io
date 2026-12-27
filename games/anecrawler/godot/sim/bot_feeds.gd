class_name BotFeeds
extends RefCounted
# What a bot feeds the flame. diet: "" eats what comes, "none" nothing, or the pair it wants, as in  rime,thunder


static func dish(world: World, bot: Bot) -> Dictionary:
	var best := {}
	if bot.diet == "none" or not world.flame.burning or not world.flame.in_hand(bot.hero):
		return best
	for one in world.dishes:
		if not _wants(world, bot.diet, one.feed) or world.dungeon.room_at(one.pos) != world.dungeon.room_at(bot.hero.pos):
			continue
		# of two that are both welcome, now the one and now the other
		if best.is_empty() or (one.id + world.seed_id) % 2 == 0:
			best = one
	return best


static func _wants(world: World, diet: String, feed: String) -> bool:
	if diet == "":
		return true
	var want := diet.split(",")
	return want.count(feed) > world.flame.fed.count(feed)
