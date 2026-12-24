extends RefCounted
## The invitation waits in the clock face, then flies out of the fight.
const Page := preload("canvas.gd")
const Book := preload("book.gd")
const Letter := preload("letter.gd")
const WAX := Color("bf434f")
const BRASS := Color("c38650")


static func envelope(p: Page, at: Vector2, size: float, beat: float) -> void:
	for side in [-1, 1]:
		p.draw_set_transform(at, 0, Vector2(side * size, size))
		for i in 3:
			var root := Vector2(50, 17 - 11 * i)
			var reach := 68 + i * 20
			var axis := Vector2.from_angle(-.04 - i * .24 - .28 * sin(beat + .25 * i))
			var tip := root + axis * reach
			var down := Vector2(-axis.y, axis.x)
			var fold := root + axis * reach * .6 + down * 18
			p.draw_colored_polygon(PackedVector2Array([root, tip, fold, root + down * 15]),
				p.AQUA.lerp(p.IVORY, .3 * i))
			p.draw_line(root, tip, p.GOLD, 2, true)
	p.draw_set_transform(at, 0, Vector2.ONE * size)
	p.box(Rect2(-70, -40, 140, 88), Color("e4b778"), BRASS)
	p.draw_colored_polygon(PackedVector2Array([Vector2(-70, 48), Vector2(0, -7), Vector2(70, 48)]), p.GOLD)
	p.draw_colored_polygon(PackedVector2Array([Vector2(-70, -40), Vector2(0, 14), Vector2(70, -40)]), p.IVORY)
	p.draw_circle(Vector2(0, 9), 18, WAX)
	p.draw_circle(Vector2(0, 9), 14, p.GOLD, false, 1.5, true)
	p.diamond(Vector2(0, 9), 8, p.GOLD)
	p.draw_set_transform(Vector2.ZERO)


static func fork(p: Page, market: Array) -> void:
	p.backdrop("archive", .48)
	var at := Vector2(243, 349)
	p.draw_circle(at, 183, Color(p.DARK, .88))
	p.draw_arc(at, 184, 0, TAU, 120, BRASS, 4, true)
	for i in 60:
		var axis := Vector2.from_angle(i * TAU / 60)
		p.draw_line(at + axis * (150 if i % 5 == 0 else 168), at + axis * 176, p.GOLD, 2)
	for angle in [-2.4, -.94 + .09 * sin(p.clock * 3)]:
		var hand := at + Vector2.from_angle(angle) * 137
		p.draw_line(at, hand, BRASS, 6, true)
		p.diamond(hand, 9, p.GOLD)
	envelope(p, at + Vector2(0, 8 * sin(p.clock * 2)), 1.12, p.clock * 3)
	p.center("TO PAPA     /     THE ARCHIVE", 243, 576, 20, p.GOLD)
	p.box(Rect2(463, 88, 778, 589), Color("0a1021f2"), p.GOLD)
	p.center("THE CLOCKWORK ARCHIVE     /     %d F" % Letter.FLOOR, 852, 133, 19, p.GOLD)
	p.center("The last post", 852, 190, 43)
	p.center("An invitation flutters between the clock hands.", 852, 236, 22)
	p.center("“Papa, come before the candles melt. I’ll save you a seat.”", 852, 276, 22, p.GOLD)
	p.rule(564, 303, 576)
	p.center("L    /    Stamp a Strike and a Ward on separate turns by turn %d." % Letter.DEADLINE, 852, 341, 21)
	p.center("Each costs %d energy. The second sends the letter and wins." % Letter.COST, 852, 376, 20)
	p.center("Delivery upgrades your first stamp. Both cards come back.", 852, 410, 20, p.AQUA)
	p.button(Rect2(533, 438, 638, 54), "Free the letter", "pick:0")
	p.center("Delivery or a regular victory earns 16 gold and a draft.", 852, 521, 19, p.DIM)
	p.button(Rect2(533, 550, 638, 54), market[0], "pick:1", p.AQUA)
	p.center(market[1], 852, 633, 19, p.DIM)


static func shortcut(p: Page, f: Dictionary) -> void:
	var rect := Rect2(886, 161, 354, 62)
	if Letter.too_late(f):
		p.box(rect, p.PANEL, p.EDGE)
		p.center("Post closed    /    Win the duel", 1063, 199, 19, p.DIM)
		return
	var need := Letter.needed(f)
	var ready := false
	for id in f.hand:
		if Letter.accepts(f, id):
			ready = true
			break
	var line := "Strike or Ward" if need.is_empty() else need + " to send"
	if f.get("posted_turn") == f.turn:
		line = "Next turn    /    " + need
	else:
		line += "    /    %d energy" % Letter.COST
	var hot := p.zone(rect, "letter")
	var tint := p.GOLD if ready or hot else p.DIM
	p.box(rect, p.DARK.lerp(tint, .16 if hot else .04), tint)
	envelope(p, Vector2(929, 195), .21, p.clock * 3)
	p.center("L    Last post    /    Turn %d of %d" % [f.turn, Letter.DEADLINE], 1100, 185, 18, tint)
	p.center(line, 1100, 211, 18, p.AQUA if ready else p.DIM)


static func choose(p: Page, f: Dictionary) -> void:
	var need := Letter.needed(f)
	var title := "Which card gets the first stamp?"
	var hint := "Send both by turn %d to win and upgrade the first card." % Letter.DEADLINE
	if need:
		title = "Send a %s with %s" % [need, Book.card(f.stamps[0]).name]
		hint = "Stamp a %s by turn %d to deliver the letter and win." % [need, Letter.DEADLINE]
	if f.get("posted_turn") == f.turn:
		hint = "Already stamped this turn. Look for a %s next turn." % need
	elif f.energy < Letter.COST:
		hint = "Not enough energy for a stamp."
	p.center(title, 640, 134, 37, p.GOLD)
	p.center("Spend %d energy to set a card aside without playing it. One stamp per turn." % Letter.COST, 640, 182, 21)
	p.center(hint, 640, 222, 21, p.AQUA)
	for i in f.hand.size():
		var id: String = f.hand[i]
		var rect := Rect2(126 + i * 210, 262, 186, 204)
		if not id:
			p.box(rect, p.DARK)
			continue
		var action := "stamp:%d" % i if Letter.accepts(f, id) else ""
		p.card(rect, Book.card(id), action, str(i + 1))
		if action:
			var line := "Already +" if id.ends_with("+") else "Upgrade on delivery"
			p.center("Deliver now" if need else line, rect.get_center().x, 497, 17, p.GOLD)
	p.center("One Strike and one Ward. Both return to your deck after battle.", 640, 551, 20, p.DIM)


static func flight(p: Page, t: float, sending: bool) -> void:
	var u := smoothstep(0, 1, t)
	var end := Vector2(1150, -90) if sending else Vector2(929, 195)
	var at := Vector2(340, 317).lerp(end, u) + Vector2(0, -92 * sin(u * PI))
	for i in 12:
		p.diamond(at - Vector2(i * 11, 7 * sin(i + t * TAU) - 5 * i), (8 - .6 * i) * sin(PI * t), p.GOLD)
	envelope(p, at, .21 * u + .48 * sin(PI * t), t * TAU * 2)
