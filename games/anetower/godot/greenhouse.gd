extends RefCounted
## The same dial appears in the Archive doorway and on the table in combat.
const Page := preload("canvas.gd")
const Book := preload("book.gd")
const Duel := preload("duel.gd")
const Flower := preload("clockflower.gd")
const LILAC := Color("d7acff")
const BRASS := Color("bc8e57")
const DIAL := Vector2(484, 367)


static func dial(p: Page, at: Vector2, radius: float, age: int) -> void:
	var ink := p.GOLD if age == 2 else LILAC
	var pulse := sin(p.clock * 2.0)
	p.draw_circle(at, radius, p.DARK)
	p.draw_arc(at, radius, 0, TAU, 80, BRASS, 2, true)
	p.draw_arc(at, radius * .86, 0, TAU, 80, p.EDGE, 1, true)
	for i in 12:
		var d := Vector2.from_angle(TAU * i / 12)
		p.draw_line(at + d * radius * .86, at + d * radius, p.GOLD, 2, true)
		if i % 3 == 0:
			p.diamond(at + d * radius, radius * .08, p.GOLD)
	var reach := radius * (.28 + .19 * age + .03 * pulse)
	for i in 8:
		var axis := Vector2.from_angle(i * TAU / 8 + .14 * sin(p.clock + age))
		var side := axis.orthogonal() * reach * .23
		var stem := at + axis * reach * .51
		var tip := at + axis * reach
		var leaf := PackedVector2Array([at, stem + side, tip, stem - side])
		p.draw_colored_polygon(leaf, ink.lerp(p.DARK, .18 if i % 2 else .46))
		p.draw_line(at, tip, Color(p.IVORY, .62), 1, true)
	p.draw_line(at, at + Vector2.UP.rotated(age * PI / 2) * radius * .78, p.IVORY, 3, true)
	p.draw_line(at, at + Vector2.UP.rotated(p.clock * .67) * radius * .81, BRASS, 2, true)
	p.draw_circle(at, radius * .12, p.GOLD)


static func entrance(p: Page, r: Dictionary) -> void:
	p.box(Rect2(495, 120, 748, 532), Color("0a1021eb"), p.GOLD)
	p.center("11 F    /    " + Book.WINGS[r.wing].to_upper(), 869, 174, 21, p.GOLD)
	p.rule(544, 200, 650)
	p.center("The clockflower", 869, 261, 40)
	var story := "A seed ticks inside a stopped clock. It feeds on borrowed time."
	if r.hero == "veria":
		story = "Veria knows this flower. It used to open with the sun."
	p.center(story, 869, 308, 21)
	dial(p, Vector2(631, 421), 77, 2)
	p.text("Once per duel, plant a card for %d energy." % Flower.COST, 744, 377, 20, LILAC)
	p.text("Next turn, play it free.", 744, 416, 22)
	p.text("Wait one more turn to play it free", 744, 454, 21)
	p.text("and keep its upgrade if you win.", 744, 484, 21, p.GOLD)
	p.button(Rect2(550, 520, 638, 59), "Cross the stacks", "pick:0")
	p.center("Archive duels and elites only. The cat rescue and warden have their own rules.", 869, 618, 17, p.DIM)


static func select_card(p: Page, r: Dictionary) -> void:
	p.center("Plant a clockflower", 640, 137, 38, LILAC)
	p.center("Spend %d energy instead of the card’s cost. It leaves your hand without taking effect." % Flower.COST, 640, 188, 21)
	p.center("Play it free next turn or wait a second turn to play it upgraded and keep the + on victory.", 640, 227, 21, p.GOLD)
	for i in r.fight.hand.size():
		var id: String = r.fight.hand[i]
		var rect := Rect2(126 + i * 210, 273, 186, 204)
		if id.is_empty():
			p.box(rect, p.DARK)
			continue
		var action := "plant:%d" % i if Flower.plantable(id) else ""
		p.card(rect, Book.card(id), action, str(i + 1))
	p.center("Choose a card without a +    /    1–5 or tap", 640, 525, 21)
	if r.hero == "veria" and not r.has("garden"):
		p.center("Veria’s first harvest with a +    /    Ward grows in the village. Strike grows wild.", 640, 561, 20, LILAC)


static func bed(p: Page, r: Dictionary) -> void:
	var f: Dictionary = r.fight
	var flower: Dictionary = f.get("flower", {})
	if flower.has("picked"):
		if flower.picked.ends_with("+"):
			p.box(Rect2(451, 398, 378, 53), p.PANEL, p.GOLD)
			p.center("Win to keep " + Book.card(flower.picked).name, 640, 432, 21, p.GOLD)
		return
	var age := mini(2, f.turn - flower.get("turn", f.turn))
	var tone := p.GOLD if age == 2 else LILAC
	p.box(Rect2(413, 289, 454, 170), Color("0a1021ee"), tone)
	dial(p, DIAL, 50, age)
	if flower.is_empty():
		p.center("Play free next turn", 697, 328, 21)
		p.center("Wait two turns for a lasting +", 697, 362, 19, tone)
		var label := "F    Plant for %d energy" % Flower.COST
		p.button(Rect2(550, 384, 296, 53), label, "sow" if Flower.can_plant(r) else "", tone)
		return
	var id := Flower.ripe_card(f)
	var card := Duel.card_stats(r, flower.card if age == 0 else id)
	p.center(card.name + "    /    " + card.suit, 697, 325, 21, tone)
	var stats: PackedStringArray = []
	if card.damage:
		stats.append("%d dmg" % card.damage)
	if card.block:
		stats.append("%d block" % card.block)
	if card.amount:
		stats.append("+%d %s" % [card.amount, card.effect])
	if age > 0 and not card.trick.is_empty():
		stats.append("+%d %s" % [card.trick.bonus, card.trick.stat])
	p.center("   ".join(stats), 697, 354, 18)
	if age == 0:
		p.center("Play free on turn %d" % (f.turn + 1), 697, 395, 20)
		p.center("Keep the + from turn %d" % (f.turn + 2), 697, 430, 19, p.GOLD)
	else:
		p.button(Rect2(552, 368, 290, 47), "F    Play free", "harvest", tone, true)
		p.center("Wait one turn for the +" if age == 1 else "Play it. Win to keep the +", 697, 443, 18, tone)
