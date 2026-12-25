class_name Larder
extends RefCounted
# The words and signs of what the flame eats: two sockets beside the hearts, and the plate of a dish that is near.

# The dish my hero stands by, or {}.
static func near(stage: Stage) -> Dictionary:
	var hero := stage.me()
	return {} if hero.down else Feeds.dish_near(stage.world, hero.pos)


static func sockets(hud: Hud, hero: Hero) -> void:
	var fed := hud.stage.world.flame.fed
	var p := Vector2(maxf(214.0, 48.0 + hero.max_hp * 31 + 24.0), 91)
	var pop: float = 1.0 - clampf(hud.stage.feasts.meal.get("t", 9.0) / 0.9, 0.0, 1.0)
	for i in 2:
		var at := p + Vector2(i * 38, 0)
		hud.draw_circle(at, 15.0, Color(Art.INK, 0.9))
		if i < fed.size():
			var tint: Color = Feeds.COLORS[fed[i]]
			var new := pop if i == fed.size() - 1 else 0.0
			Art.disc(hud, at, 30.0 + 50.0 * new, Color(tint, 0.4 + 0.5 * new))
			hud.draw_arc(at, 15.0, 0.0, TAU, 28, tint, 2.5)
			Glyphs.feed(hud, fed[i], at, 9.5 + 9.0 * new, tint.lerp(Color.WHITE, 0.35))
		else:
			hud.draw_arc(at, 15.0, 0.0, TAU, 28, Color(Art.DIM, 0.55), 1.5)
			hud.draw_circle(at, 3.0, Color(Art.DIM, 0.4))
	if not fed.is_empty():
		Type.write(hud, Feeds.title(fed), p + Vector2(62, 7), 21, Feeds.COLORS[fed[-1]].lerp(Art.BONE, 0.35), 0.0)


static func plate(hud: Hud, dish: Dictionary) -> void:
	var world := hud.stage.world
	var middle := hud.size.x * 0.5
	var y := hud.size.y
	var tint: Color = Feeds.COLORS[dish.feed]
	if _fighting(world, hud.stage.me()):
		# no card over a fight
		Type.write(hud, "E  feed it " + Feeds.NAMES[dish.feed], Vector2(middle, y - 38), 20, tint.lerp(Color.WHITE, 0.25))
		return
	hud._plate(Vector2(middle, y - 84), Vector2(940, 134))
	var title: String = Feeds.NAMES[dish.feed]
	var wide := Type.bold.get_string_size(title, HORIZONTAL_ALIGNMENT_LEFT, -1, 32).x
	Glyphs.feed(hud, dish.feed, Vector2(middle - wide * 0.5 - 28, y - 119), 13.0, tint)
	Type.write(hud, title, Vector2(middle, y - 108), 32, tint.lerp(Color.WHITE, 0.25))
	Type.write(hud, Feeds.TEXT[dish.feed], Vector2(middle, y - 72), 22, Art.BONE)
	var out := Feeds.driven(world.flame.fed)
	var line := "E  feed it to the flame" if world.flame.in_hand(hud.stage.me()) else "Bring the flame here to feed it"
	if out != "":
		line += "    drives out " + Feeds.NAMES[out]
	elif not world.flame.fed.is_empty():
		var then := world.flame.fed.duplicate()
		then.append(dish.feed)
		line += "    makes it " + Feeds.title(then)
	Type.write(hud, line, Vector2(middle, y - 38), 20, Art.EMBER)


static func _fighting(world: World, hero: Hero) -> bool:
	return world.foes.any(func(foe: Foe) -> bool: return foe.awake and foe.hp > 0 and foe.kind != "daw" and foe.pos.distance_to(hero.pos) < 420.0)
