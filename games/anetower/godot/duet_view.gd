extends RefCounted
const Page := preload("canvas.gd")
const Book := preload("book.gd")
const Duet := preload("duet.gd")


static func pair(p: Page, id: String, at: Vector2, matched: int, width: int) -> void:
	var suits: Array = Duet.PARTNERS[id].pair
	p.rule(at.x - 14, at.y, 28, p.EDGE)
	for i in suits.size():
		var tone := p.AQUA if suits[i] == "Ward" else p.RED
		var x := at.x + (i - .5) * (width + 22)
		var lit := i < matched
		p.box(Rect2(x - width * .5, at.y - 16, width, 32), tone if lit else p.DARK, tone)
		p.center(suits[i], x, at.y + 6, 18, p.DARK if lit else tone)


static func invitation(p: Page, id: String, slot: int) -> void:
	var hero: Dictionary = Book.HEROES[id]
	var offer: Dictionary = Duet.PARTNERS[id]
	var tint := Color(hero.color)
	var x := 38 + slot * 614
	var mid := x + 407
	var rect := Rect2(x, 209, 590, 335)
	var focused := rect.has_point(p.pointer)
	if focused:
		rect.position.y -= 5
	var y := rect.position.y
	p.box(rect, p.DARK.lerp(tint, .11 if focused else .05), tint)
	p.draw_rect(rect.grow(-6), Color(tint, .3), false)
	var moon := Vector2(x + 129, y + 140)
	p.draw_circle(moon, 106, Color(tint, .13))
	for i in 3:
		var a := p.clock * .23 + TAU * i / 3
		p.draw_arc(moon, 106, a, a + 1.91, 40, tint, 1.5, true)
		p.diamond(moon + Vector2.from_angle(a) * 106, 4, p.GOLD)
	p.picture("heroines/" + id, Rect2(x + 6, y + 16 + sin(p.clock * 2 + slot) * 3, 246, 308))
	p.draw_texture_rect(p.shade, Rect2(x + 6, y + 209, 246, 119), false)
	p.center(hero.name, mid, y + 48, 32, tint)
	var lines: PackedStringArray = offer.note.split("\n")
	for i in lines.size():
		p.center(lines[i], mid, y + 83 + i * 25, 20)
	p.rule(mid - 115, y + 132, 230, tint)
	pair(p, id, Vector2(mid, y + 169), 0, 108)
	p.center(offer.move, mid, y + 218, 23, tint)
	p.center(Duet.description(id), mid, y + 245, 21)
	var action := "pick:%d" % slot
	p.button(Rect2(mid - 143, y + 262, 286, 48), "Invite for %d gold" % Duet.FARE, action, tint, focused)
	p.zone(rect, action)


static func table(p: Page, r: Dictionary) -> void:
	p.backdrop("atrium", .5)
	p.center("A table for two", 640, 131, 43, p.GOLD)
	p.center("%s, you brought the sun back once. This time, two letters wait beside your tea." % r.hero.capitalize(), 640, 174, 22)
	for i in 2:
		invitation(p, r.options[i], i)
	p.center("Play the two suits in order in one turn. Call your partner with A once per fight, now or on a later turn.", 640, 593, 20, p.AQUA)
	p.button(Rect2(410, 625, 460, 55), "Climb alone    /    Keep %d gold" % r.gold, "pick:2")


static func banner(p: Page, r: Dictionary) -> void:
	var id: String = r.partner
	var tint := Color(Book.HEROES[id].color)
	var ready := Duet.ready(r)
	var used: bool = r.fight.get("called", false)
	var rect := Rect2(156, 5, 430, 52)
	var hot := ready and p.zone(rect, "partner")
	p.box(rect, p.DARK.lerp(tint, .28 if hot else .1), tint if ready else p.EDGE)
	p.center(Book.HEROES[id].name, 259, 26, 19, tint)
	p.center(Duet.description(id), 259, 47, 16)
	if ready:
		p.button(Rect2(366, 11, 210, 40), "A   " + Duet.PARTNERS[id].move, "partner", tint, true, 19)
		p.zone(rect, "partner")
	elif used:
		p.center("Called this fight", 471, 38, 18, p.DIM)
	else:
		pair(p, id, Vector2(471, 31), r.fight.get("link", 0), 90)
