extends RefCounted
## The same gilded fruit follows the cutting from the painting to Ren’s door.
const Page := preload("canvas.gd")
const Book := preload("book.gd")
const Orchard := preload("orchard.gd")
const Homeward := preload("homeward.gd")


static func pear(p: Page, at: Vector2, size: float, tint: Color) -> void:
	p.draw_set_transform(at, .09 * sin(p.clock * 1.5), Vector2.ONE * size)
	p.draw_circle(Vector2.ZERO, 47, Color(tint, .09))
	p.draw_arc(Vector2.ZERO, 47, -.9, 4.8, 64, Color(tint, .6), 1.6, true)
	p.draw_arc(Vector2(21, -26), 21, PI, 4.1, 12, p.GOLD, 3, true)
	p.draw_colored_polygon(PackedVector2Array([Vector2(2, -33), Vector2(-14, -42),
		Vector2(-32, -40), Vector2(-18, -31)]), tint)
	var skin := PackedVector2Array()
	for i in 49:
		var angle := TAU * i / 48.0
		var y := sin(angle)
		skin.append(Vector2(21 * cos(angle) * (1 + .53 * y), 31 * y + 4))
	p.draw_colored_polygon(skin, p.DARK.lerp(tint, .46))
	p.draw_polyline(skin, p.GOLD, 1.6, true)
	p.draw_arc(Vector2(1, 11), 18, 2.5, 3.4, 9, tint, 3, true)
	for side in [-1, 1]:
		p.diamond(Vector2(5 * side, 12), 4, p.GOLD)
	p.diamond(Vector2(27, -19), 5 + 2 * sin(p.clock * 3), p.IVORY)
	p.draw_set_transform(Vector2.ZERO)


static func opening(p: Page) -> void:
	p.draw_rect(Rect2(0, 0, 1280, 720), p.DARK)
	p.picture("skills/bloom", Rect2(0, 62, 1280, 533))
	p.draw_texture_rect(p.shade, Rect2(0, 163, 1280, 432), false)
	p.draw_set_transform(Vector2(746, 62), PI / 2)
	p.draw_texture_rect(p.shade, Rect2(0, 0, 533, 746), false, Color(1, 1, 1, .92))
	p.draw_set_transform(Vector2.ZERO)
	p.text("01    /    " + Book.WINGS[0].to_upper(), 60, 118, 18, p.GOLD)
	p.rule(60, 138, 347)
	p.text("A taste of summer", 57, 202, 47)
	p.text("“Do they crunch like snow?”", 61, 256, 27, p.GOLD)
	p.text("Ren points to a pear in his picture book.", 62, 306, 23)
	p.text("He was born the winter the sun went missing.", 62, 339, 23)
	p.text("Veria puts the last twig from Mum’s orchard", 62, 390, 23)
	p.text("in her coat. “I’ll bring you one.”", 62, 423, 23)
	p.center("Grow a pear in battle. Draft one before the little door on %dF." % Orchard.DOOR, 640, 486, 24, p.GOLD)
	for i in 2:
		var x := 128 + 569 * i
		var c := Book.card(Orchard.SNOW if i == 0 else Orchard.FIRE)
		var tint := p.AQUA if i == 0 else p.RED
		pear(p, Vector2(x, 559), .93, tint)
		var method := "Win without Bloom" if i == 0 else "Use Bloom"
		var effect := "%d block" % c.block if c.block else "%d damage" % c.damage
		p.text(method + "    /    " + c.name, x + 70, 550, 23, tint)
		p.text("%d energy    ·    %s    ·    %s" % [c.cost, effect, p.effect_text(c)], x + 70, 584, 21)
	p.button(Rect2(351, 627, 578, 61), "Carry the cutting into the stacks", "pick:0", p.GOLD, true)


static func status(p: Page, id: String) -> void:
	var fire := id == Orchard.FIRE
	var tint := p.RED if fire else p.AQUA
	p.box(Rect2(886, 161, 354, 47), p.PANEL, tint)
	pear(p, Vector2(911, 184), .38, tint)
	var line := "Bloom turned the pear red" if fire else "Snow pear   /   Bloom turns it red"
	p.center(line, 1083, 191, 18, tint)


static func reward(p: Page, r: Dictionary) -> void:
	var id: String = r.options.back()
	var fire := id.trim_suffix("+") == Orchard.FIRE
	var tint := p.RED if fire else p.AQUA
	var line := "The pear is warm through her coat." if fire else "Frost draws a little leaf on the skin."
	p.center(line, 640, 169, 38)
	p.center("Choose one card. Pick the pear to draw it in your next opening hand.", 640, 214, 21, p.GOLD)
	pear(p, Vector2(1077, 534), .85, tint)
	p.center("Last chance to pick a pear" if r.floor == Orchard.DOOR - 1 else "One pear per climb", 640, 525, 22, tint)
	p.center("Bring it to Ren on %dF. Give it away or keep it in every opening hand." % Orchard.DOOR, 640, 561, 20)


static func door(p: Page, r: Dictionary) -> void:
	var id := Orchard.fruit(r.deck)
	var tint := p.RED if id.trim_suffix("+") == Orchard.FIRE else p.AQUA
	p.backdrop("bonfire", .44)
	Homeward.arch(p, r.hero, Color(Book.HEROES[r.hero].color), false)
	pear(p, Vector2(375, 482), 1.5, tint)
	p.box(Rect2(500, 100, 742, 564), Color("0a1021ef"), p.GOLD)
	p.center("Two hands under the door", 871, 166, 39)
	p.center("Ren has pulled a kitchen chair up to the keyhole.", 871, 220, 22)
	p.center("“I brought my knife. I can do halves now.”", 871, 260, 25, p.GOLD)
	p.rule(572, 297, 598)
	p.center(Book.card(id).name + "    /    Choose for the rest of this climb", 871, 345, 21, tint)
	p.button(Rect2(548, 374, 646, 60), "Pass it under the door", "pick:1", p.GOLD)
	p.center("Trade the card for seeds. Every fight starts with %d poison." % Orchard.SEEDS, 871, 470, 20)
	p.button(Rect2(548, 510, 646, 60), "Promise to split it at breakfast", "pick:0", tint)
	p.center("While in your deck, the pear starts in every opening hand.", 871, 606, 20)


static func breakfast(p: Page, shared: bool) -> void:
	p.box(Rect2(31, 573, 431, 106), p.PANEL, p.GOLD)
	p.center("Under the pear tree" if shared else "Two plates on the sill", 246, 610, 22, p.GOLD)
	p.center("Ren planted his half of the seeds." if shared else "“It does crunch like snow.”", 246, 650, 21)
