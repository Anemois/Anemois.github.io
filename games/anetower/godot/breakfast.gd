extends RefCounted
## The same spread shows today's company and the permanent album.
const Page := preload("canvas.gd")
const Book := preload("book.gd")
const Postcards := preload("postcards.gd")
const SUN := Vector2(218, 210)


static func sky(p: Page) -> void:
	for i in 64:
		var tone := Color("544670").lerp(Color("ffbe87"), smoothstep(0, 50, i))
		p.draw_rect(Rect2(0, i * 8, 1280, 8), tone)
	for i in 7:
		p.draw_circle(SUN, 126 + 19 * i, Color(p.GOLD, .08))
	p.draw_circle(SUN, 125, Color("fff0c6"))
	p.draw_arc(SUN, 142, 0, TAU, 96, p.GOLD, 2, true)
	for i in 24:
		var ray := Vector2.from_angle(i * TAU / 24 + p.clock * .024)
		p.draw_line(SUN + ray * 149, SUN + ray * (208 if i % 3 else 283), Color(p.IVORY, .32), 2)
	for j in 3:
		var hills := PackedVector2Array([Vector2(0, 500)])
		for i in 65:
			var y := 279 + j * 53 + sin(i * .25 + j * 3) * 41 + sin(i * .48) * 18
			hills.append(Vector2(i * 20, y))
		hills.append(Vector2(1280, 500))
		p.draw_colored_polygon(hills, Color("ac7080").lerp(p.DARK, j * .36))
	for i in 32:
		var t := fposmod(i * .618 + p.clock * .047, 1.0)
		p.diamond(Vector2(18 + i * 39 + sin(t * TAU) * 33, 420 - 417 * t), 4 * sin(PI * t), p.IVORY)


static func cup(p: Page, at: Vector2, tint: Color) -> void:
	p.draw_set_transform(at, 0, Vector2(1, .26))
	p.draw_circle(Vector2(0, 65), 49, Color("180f27"))
	p.draw_arc(Vector2(0, 65), 47, 0, TAU, 48, p.GOLD, 2)
	p.draw_set_transform(at, 0)
	p.draw_circle(Vector2(0, -10), 32, tint)
	p.draw_rect(Rect2(-32, -42, 64, 32), tint)
	p.diamond(Vector2(0, -6), 10, p.GOLD)
	p.draw_set_transform(at + Vector2.UP * 42, 0, Vector2(1, .28))
	p.draw_circle(Vector2.ZERO, 32, p.IVORY)
	p.draw_circle(Vector2.ZERO, 27, Color("dd8843"))
	p.draw_set_transform(Vector2.ZERO)
	for i in 12:
		var t := fposmod(p.clock * .47 + i / 12.0, 1)
		p.draw_circle(at + Vector2(7 * sin(7 * t + at.x), -45 - 70 * t), 3 + 8 * t, Color(p.IVORY, .21 * (1 - t)))


static func name_of(id: String) -> String:
	match id:
		"cat": return "Index"
		"hound": return "Bramble"
		"moth": return "Mio & Sota"
	return Book.HEROES[id].name if id in Book.HEROES else Book.ENEMIES[id][0]


static func portrait(p: Page, id: String, x: float, bottom: float, height: float) -> void:
	var hero := id in Book.HEROES
	var width := height * .8 if hero else height
	var path := "heroines/" if hero else "foes/"
	p.picture(path + id, Rect2(x - width * .5, bottom - height, width, height))


static func seats(p: Page, guests: Array, marked: int, packed: String) -> void:
	for i in guests.size():
		var id: String = guests[i]
		var x := 640 + (i - (guests.size() - 1) * .5) * 120
		var active := i == marked
		var rect := Rect2(x - 56, 495, 112, 122)
		var hot := p.zone(rect, "mark:%d" % i)
		var ink := p.GOLD if active else (p.AQUA if hot or id == packed else p.EDGE)
		p.box(rect, p.DARK.lerp(ink, .18 if active or hot else .04), ink)
		portrait(p, id, x, 585, 87)
		p.center(name_of(id), x, 607, 16, p.GOLD if active else p.IVORY)
		if id == packed:
			p.diamond(Vector2(x, 495), 8, p.AQUA)


static func show(p: Page, guests: Array, marked: int, packed: String, hero: String, album: bool) -> void:
	var id: String = guests[marked]
	var guest: Dictionary = Postcards.GUESTS[id]
	var chosen := id == packed
	sky(p)
	portrait(p, id, 250, 498 + sin(p.clock * 1.7) * 3, 495 if id in Book.HEROES else 468)
	p.draw_rect(Rect2(0, 428, 1280, 292), Color("412638"))
	p.rule(0, 430, 1280)
	cup(p, Vector2(120, 453), Color("20435a"))
	cup(p, Vector2(364, 459), Color("8b3945"))
	p.draw_rect(Rect2(0, 480, 1280, 240), p.DARK)
	p.box(Rect2(493, 31, 750, 428), Color("0c1023f5"), p.GOLD)
	var title := "POSTCARD ALBUM" if album else "THE FIRST MORNING"
	p.center(title + "    /    " + name_of(id).to_upper(), 864, 77, 20, p.GOLD)
	p.rule(535, 100, 660)
	var words: Array = guest.reply if chosen else guest.scene
	for i in 2:
		p.center(words[i], 752, 161 + 35 * i, 21)
	p.button(Rect2(551, 238, 401, 60), "Put back " + Postcards.card_name(id) if chosen else guest.action,
		"unpack" if chosen else "pack", p.AQUA if chosen else p.GOLD, not chosen)
	var card := Book.card(guest.card)
	# Keep the card and the story button as separate hit regions.
	p.card(Rect2(995, 127, 205, 191), card, "pack:card")
	var basic := Book.card(Postcards.starter(hero, id))
	p.center("Replaces one %s for %s   /   Draw on turn one of 1F" % [basic.name, hero.capitalize()], 867, 364, 20, p.AQUA)
	p.center("Pack one card for future climbs. Change it on the title screen.", 867, 410, 20, p.DIM)
	seats(p, guests, marked, packed)
	var status := "Original deck" if not packed else "Packed    /    " + Postcards.card_name(packed)
	p.text(status, 53, 677, 22, p.AQUA)
	p.button(Rect2(449, 642, 382, 55), "Use original deck", "unpack" if packed else "", p.AQUA)
	p.button(Rect2(915, 642, 312, 55), "Return to title", "back" if album else "home", p.GOLD, true)
