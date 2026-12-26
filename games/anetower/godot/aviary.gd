extends RefCounted
## The bird's clock is also the turn of the key above the new hand.
const Page := preload("canvas.gd")
const Book := preload("book.gd")
const Birthday := preload("birthday.gd")
const BRASS := Color("e89b42")
const COPPER := Color("a54d2d")


static func facet(p: Page, a: Vector2, b: Vector2, c: Vector2, tint: Color) -> void:
	p.draw_colored_polygon(PackedVector2Array([a, b, c]), tint)


static func bird(p: Page, at: Vector2, scale: float, phase: float) -> void:
	p.draw_set_transform(at, 0, Vector2.ONE * scale)
	var root := Vector2(-10, 2)
	var shoulder := Vector2(32, -4)
	var tip := Vector2(-106, -87 - 29 * sin(phase))
	var fold := Vector2(-62, tip.y * .38)
	# The rear wing rises just ahead of the near one.
	facet(p, root, Vector2(-22, -91 - 20 * sin(phase + .55)), shoulder, BRASS)
	facet(p, root, Vector2(4, -70 - 11 * sin(phase + .55)), shoulder, p.GOLD)
	facet(p, root, Vector2(-124, 57), Vector2(-55, 8), COPPER)
	facet(p, root, Vector2(-124, 57), Vector2(-45, 35), BRASS)
	facet(p, root, Vector2(-142, 23), Vector2(-67, 30), p.GOLD)
	facet(p, Vector2(-61, 17), Vector2(17, 50), Vector2(80, -33), BRASS)
	facet(p, root, Vector2(17, 50), Vector2(79, -33), p.GOLD)
	facet(p, shoulder, Vector2(62, -60), Vector2(91, -25), p.IVORY)
	facet(p, Vector2(68, -20), Vector2(91, -25), Vector2(115, -40), BRASS)
	facet(p, Vector2(-61, 17), tip, root, COPPER)
	facet(p, root, tip, shoulder, p.IVORY)
	facet(p, root, tip, fold, p.GOLD)
	facet(p, root, Vector2(-102, -45), Vector2(-43, 6), BRASS)
	p.draw_circle(Vector2(69, -37), 4.5, p.DARK)
	var hub := Vector2(14, 11)
	p.draw_circle(hub, 27, COPPER)
	p.draw_circle(hub, 24, p.DARK)
	for i in 12:
		p.diamond(hub + Vector2.from_angle(i * TAU / 12) * 20, 1.8, p.GOLD)
	p.draw_line(hub, hub + Vector2(-8, 7), p.IVORY, 2.5, true)
	p.draw_line(hub, hub + Vector2.from_angle(phase * .5) * 17, p.AQUA, 2.5, true)
	p.diamond(hub, 3, p.GOLD)
	p.draw_set_transform(Vector2.ZERO)


static func portrait(p: Page, at: Vector2) -> void:
	p.draw_circle(at, 173, Color(p.DARK, .8))
	p.draw_arc(at, 173, 0, TAU, 120, p.GOLD, 2, true)
	p.draw_arc(at, 162, 0, TAU, 120, BRASS, 1, true)
	for i in 60:
		var d := Vector2.from_angle(i * TAU / 60)
		p.draw_line(at + d * (142 if i % 5 == 0 else 154), at + d * 162, p.GOLD, 2, true)
	for i in 8:
		var wick := at + Vector2.from_angle(PI * .5 + (i - 3.5) * .24) * 147
		var size := 9 + 2 * sin(i + 5 * p.clock)
		p.draw_circle(wick, size * 2.5, Color(BRASS, .16))
		p.draw_rect(Rect2(wick.x - 4, wick.y + 7, 8, 29), p.GOLD)
		p.diamond(wick, size, BRASS)
		p.diamond(wick, size * .55, p.IVORY)
	bird(p, at + Vector2(7, 9 + 6 * sin(p.clock * 2)), 1.08, p.clock * 3)


static func meet(p: Page, r: Dictionary, rooms: Dictionary) -> void:
	p.backdrop("archive", .38)
	portrait(p, Vector2(237, 343))
	p.center("T H E   B R A S S   B I R D", 237, 589, 18, p.GOLD)
	p.box(Rect2(461, 95, 778, 580), Color("0a1021ef"), p.GOLD)
	p.center("THE CLOCKWORK ARCHIVE     /     %d F" % Birthday.FLOOR, 850, 142, 19, p.GOLD)
	p.center("Eight candles", 850, 203, 43)
	var line := "The Archivist’s daughter sends a message in a brass bird."
	if r.has("invitation"):
		line = "The brass bird wears your %s stamp. The girl writes again." % Book.card(r.invitation).name
	p.center(line, 850, 247, 21, p.DIM)
	p.center("“Papa, I’m eight today. I saved you an hour.”", 850, 290, 26, p.GOLD)
	p.rule(565, 320, 570)
	p.center("B    /    Borrow her hour once in battle for a fresh hand and +%d energy." % Birthday.ENERGY, 850, 364, 20)
	p.center("Carry it to %dF instead to light the first lantern of peace." % Birthday.GATE, 850, 399, 20, p.AQUA)
	for i in r.options.size():
		var room: Array = rooms[r.options[i]]
		var y: int = 438 + i * 112
		p.button(Rect2(531, y, 638, 54), room[0], "pick:%d" % i, p.GOLD if i == 0 else p.AQUA)
		p.center(room[1], 850, y + 83, 19, p.DIM)


static func choose(p: Page, r: Dictionary) -> void:
	p.draw_rect(Rect2(0, 0, 1280, 720), Color("030613cc"))
	p.box(Rect2(66, 92, 1148, 536), p.PANEL, p.GOLD)
	portrait(p, Vector2(295, 342))
	p.center("Whose hour is it?", 837, 169, 39)
	p.center(r.hero.capitalize() + "    /    " + Birthday.REPLIES[r.hero], 837, 222, 20, p.GOLD)
	p.rule(595, 257, 484)
	p.button(Rect2(546, 294, 582, 58), "1    Borrow the hour", "borrow")
	p.center("Discard your hand, draw a new one and gain %d energy." % Birthday.ENERGY, 837, 386, 20)
	p.center("Same turn. The Archivist will need all three offerings.", 837, 417, 19, p.DIM)
	p.button(Rect2(546, 461, 582, 58), "B    Keep carrying it", "back", p.AQUA)
	p.center("Arrive at %dF with the hour to start with one lantern lit." % Birthday.GATE, 837, 556, 20, p.AQUA)


static func flight(p: Page, t: float, contact: float) -> void:
	var u := smoothstep(.0, 1.0, t)
	var at := Vector2(150 + 1020 * u, 363 + 112 * sin(PI * u))
	for i in 14:
		var tail := at - Vector2(10 * i, 14 * sin(i * 2.4 + t * 5))
		p.diamond(tail, (7 - i * .45) * sin(PI * t), p.GOLD)
	bird(p, at, .64 * sin(PI * t), t * TAU * 3)
	var glow := 1.0 - smoothstep(0, .28, absf(t - contact))
	p.draw_rect(Rect2(229, 504, 861, 185), Color(p.GOLD, glow * .38))
